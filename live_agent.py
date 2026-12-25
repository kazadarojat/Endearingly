"""Tool Live Agent yang berjalan di proses Python lokal.

Modul ini sengaja hanya memakai pustaka standar. Semua operasi berisiko tinggi
(terminal, desktop, browser) tidak dijalankan otomatis: pemanggil harus sudah
memeriksa izin Agent dan persetujuan pengguna di sisi aplikasi. Di sini tetap
ada batas pertahanan berlapis: workspace terkurung, URL divalidasi, output
dibatasi, dan perintah berbahaya ditolak.
"""

import base64
import ctypes
import html
import ipaddress
import json
import os
import re
import socket
import struct
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import zipfile
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit


MAX_TEKS = 12000
MAX_RESPONS = 256 * 1024
MAX_FILE = 64 * 1024
MAX_ARTEFAK = 8 * 1024 * 1024
BATAS_WAKTU_HTTP = 12
BATAS_WAKTU_TERMINAL = 8
BATAS_WAKTU_BROWSER = 8
HOST_TERLARANG = {"metadata.google.internal", "metadata", "169.254.169.254", "100.100.100.200", "0.0.0.0"}
METODE_HTTP = {"GET", "POST", "PUT", "PATCH", "DELETE", "HEAD"}
SALURAN_JEMBATAN = {"im", "live", "ext", "a2a"}


class _RedirectAman(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not url_aman(newurl):
            raise ValueError("Pengalihan ke URL yang tidak diizinkan ditolak")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def _root_workspace():
    return Path(os.environ.get("RINGLY_AGENT_WORKSPACE") or (Path(__file__).resolve().parent / "data" / "agent-workspace")).resolve()


def _root_artefak():
    return Path(os.environ.get("RINGLY_AGENT_ARTIFACTS") or (Path(__file__).resolve().parent / "data" / "agent-artifacts")).resolve()


def _ip_terlarang(host):
    try:
        ip = ipaddress.ip_address(host)
    except ValueError:
        return False
    return ip.is_link_local or ip.is_unspecified or ip.is_multicast


def _host_loopback(host):
    if not isinstance(host, str):
        return False
    if host.lower() == "localhost":
        return True
    try:
        return ipaddress.ip_address(host).is_loopback
    except ValueError:
        return False


def url_aman(url, loopback=False):
    if not isinstance(url, str):
        return None
    if len(url) > 500 or any(ord(c) < 32 or ord(c) == 127 for c in url):
        return None
    teks = url.strip()
    if not teks or len(teks) > 500:
        return None
    try:
        u = urlsplit(teks)
    except ValueError:
        return None
    if u.scheme not in ("http", "https") or not u.hostname:
        return None
    if u.username is not None or u.password is not None:
        return None
    host = u.hostname.lower()
    if host in HOST_TERLARANG or _ip_terlarang(host):
        return None
    if loopback and not _host_loopback(host):
        return None
    return teks


def _teks(nilai, maks=2000, wajib=True):
    if not isinstance(nilai, str):
        raise ValueError("Teks tidak valid")
    bersih = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", nilai.replace("\r\n", "\n").replace("\r", "\n")).strip()
    if wajib and not bersih:
        raise ValueError("Teks kosong")
    if len(bersih) > maks:
        raise ValueError("Teks terlalu panjang (maksimal %d karakter)" % maks)
    return bersih


def _angka(nilai, minimum, maksimum, nama="angka"):
    if type(nilai) is not int or not minimum <= nilai <= maksimum:
        raise ValueError("%s harus bilangan bulat %d–%d" % (nama, minimum, maksimum))
    return nilai


def _relatif_aman(rel):
    return len(rel) <= 240 and not any(c in rel for c in '<>:"|?*') and not any(ord(c) < 32 or ord(c) == 127 for c in rel)


def _folder_workspace(folder=None):
    root = _root_workspace()
    rel = "." if folder in (None, "") else _teks(folder, 240)
    if not _relatif_aman(rel):
        raise ValueError("Nama folder tidak valid")
    p = Path(rel)
    if p.is_absolute() or re.match(r"^[A-Za-z]:", rel) or rel.startswith("\\"):
        raise ValueError("Folder harus relatif di dalam workspace")
    root.mkdir(parents=True, exist_ok=True)
    calon = (root / p).resolve()
    if calon != root and root not in calon.parents:
        raise ValueError("Folder di luar workspace ditolak")
    if not calon.is_dir():
        raise ValueError("Folder tidak ditemukan di workspace")
    return calon


def _path_workspace(path, tulis=False):
    rel = _teks(path, 240)
    if not _relatif_aman(rel):
        raise ValueError("Nama berkas tidak valid")
    p = Path(rel)
    if p.is_absolute() or re.match(r"^[A-Za-z]:", rel) or rel.startswith("\\"):
        raise ValueError("Path harus relatif di dalam workspace")
    root = _root_workspace()
    root.mkdir(parents=True, exist_ok=True)
    calon = (root / p).resolve()
    if calon != root and root not in calon.parents:
        raise ValueError("Path di luar workspace ditolak")
    if calon == root:
        raise ValueError("Path harus menunjuk berkas")
    if tulis:
        calon.parent.mkdir(parents=True, exist_ok=True)
    return calon, rel


def _potong(nilai, maks=MAX_TEKS):
    teks = str(nilai or "")
    return teks[:maks], len(teks) > maks


def _buka(req, timeout=BATAS_WAKTU_HTTP, maks=MAX_RESPONS):
    opener = urllib.request.build_opener(_RedirectAman)
    try:
        with opener.open(req, timeout=timeout) as res:
            status = getattr(res, "status", 200)
            tipe = res.headers.get_content_type() if res.headers else "application/octet-stream"
            charset = res.headers.get_content_charset() if res.headers else None
            data = res.read(maks + 1)
            return status, tipe, charset or "utf-8", data
    except urllib.error.HTTPError as err:
        tipe = err.headers.get_content_type() if err.headers else "application/octet-stream"
        charset = err.headers.get_content_charset() if err.headers else None
        data = err.read(maks + 1)
        return err.code, tipe, charset or "utf-8", data
    except (urllib.error.URLError, TimeoutError, OSError, ValueError) as err:
        alasan = getattr(err, "reason", err)
        raise ValueError("Permintaan jaringan gagal: " + str(alasan)[:200])


def _dekode(data, charset="utf-8"):
    try:
        return data.decode(charset, errors="replace")
    except LookupError:
        return data.decode("utf-8", errors="replace")


def _http_permintaan(args):
    url = url_aman(args.get("url"))
    if not url:
        raise ValueError("URL harus http/https tanpa kredensial dan bukan alamat metadata/link-local")
    metode = str(args.get("metode") or "GET").upper().strip()
    if metode not in METODE_HTTP:
        raise ValueError("Metode HTTP tidak diizinkan")
    isi = args.get("isi")
    data = None
    headers = {"User-Agent": "Ringly-Live-Agent/1", "Accept": "*/*"}
    if isi is not None:
        data = _teks(isi, 20000, wajib=False).encode("utf-8") if isinstance(isi, str) else None
        if data is None:
            raise ValueError("Isi permintaan harus teks")
        tipe = args.get("tipe") or "text/plain; charset=utf-8"
        if not isinstance(tipe, str) or len(tipe) > 80 or any(c in tipe for c in "\r\n"):
            raise ValueError("Tipe konten tidak valid")
        headers["Content-Type"] = tipe
    req = urllib.request.Request(url, data=data, headers=headers, method=metode)
    status, tipe, charset, raw = _buka(req, BATAS_WAKTU_HTTP, MAX_RESPONS)
    terpotong = len(raw) > MAX_RESPONS
    raw = raw[:MAX_RESPONS]
    teks = ""
    if not tipe.startswith(("image/", "audio/", "video/", "application/octet-stream")):
        teks, potong2 = _potong(_dekode(raw, charset), MAX_TEKS)
        terpotong = terpotong or potong2
    return {"status": status, "tipe": tipe, "teks": teks, "terpotong": terpotong, "bytes": len(raw)}


class _DDGParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.hasil = []
        self._cur = None
        self._mode = None

    def handle_starttag(self, tag, attrs):
        if tag != "a":
            return
        kelas = (dict(attrs).get("class") or "").split()
        href = dict(attrs).get("href") or ""
        if "result__a" in kelas or "result-link" in kelas:
            url = href
            if "uddg=" in href:
                try:
                    qs = urllib.parse.parse_qs(urlsplit(href).query)
                    url = (qs.get("uddg") or [href])[0]
                except Exception:
                    url = href
            if url.startswith("//"):
                url = "https:" + url
            if not url.startswith(("http://", "https://")):
                return
            self._cur = {"judul": "", "url": url, "ringkas": ""}
            self.hasil.append(self._cur)
            self._mode = "judul"
        elif ("result__snippet" in kelas or "result-snippet" in kelas) and self.hasil:
            self._cur = self.hasil[-1]
            self._mode = "ringkas"

    def handle_data(self, data):
        if not self._cur or not self._mode:
            return
        self._cur[self._mode] += data

    def handle_endtag(self, tag):
        if tag in ("a", "td", "div", "span") and self._mode:
            self._mode = None


def _rapikan_hasil(parser):
    hasil = []
    for item in parser.hasil:
        judul = re.sub(r"\s+", " ", html.unescape(item["judul"])).strip()[:200]
        ringkas = re.sub(r"\s+", " ", html.unescape(item["ringkas"])).strip()[:300]
        url = url_aman(item["url"])
        if judul and url:
            hasil.append({"judul": judul, "url": url, "ringkas": ringkas})
        if len(hasil) >= 5:
            break
    return hasil


def _web_cari(args):
    kueri = _teks(args.get("kueri"), 200)
    alamat = [
        "https://html.duckduckgo.com/html/?q=" + urllib.parse.quote_plus(kueri),
        "https://lite.duckduckgo.com/lite/?q=" + urllib.parse.quote_plus(kueri),
    ]
    catatan = ""
    for url in alamat:
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Ringly-Live-Agent/1"})
            status, _, charset, raw = _buka(req, BATAS_WAKTU_HTTP, 400 * 1024)
            if status >= 400:
                catatan = "HTTP " + str(status)
                continue
            parser = _DDGParser()
            parser.feed(_dekode(raw[:400 * 1024], charset))
            hasil = _rapikan_hasil(parser)
            if hasil:
                return {"kueri": kueri, "hasil": hasil, "sumber": "DuckDuckGo HTML"}
            catatan = "tidak ada hasil yang bisa dibaca"
        except ValueError as err:
            catatan = str(err)[:160]
    return {"kueri": kueri, "hasil": [], "sumber": "DuckDuckGo HTML", "catatan": catatan or "tidak ada hasil"}


def _berkas_daftar(args):
    folder = _folder_workspace(args.get("folder"))
    root = _root_workspace()
    hasil = []
    for item in sorted(folder.iterdir(), key=lambda p: p.name.lower()):
        if len(hasil) >= 200:
            break
        try:
            resolved = item.resolve()
            if resolved != root and root not in resolved.parents:
                continue
            jenis = "folder" if item.is_dir() else "berkas"
            ukuran = item.stat().st_size if item.is_file() else 0
            hasil.append({"nama": item.name, "jenis": jenis, "ukuran": ukuran,
                          "path": str(item.relative_to(root)).replace("\\", "/")})
        except OSError:
            continue
    return {"folder": str(folder.relative_to(root)).replace("\\", "/") or ".", "isi": hasil}


def _berkas_baca(args):
    target, rel = _path_workspace(args.get("path"))
    if not target.is_file():
        raise ValueError("Berkas tidak ditemukan di workspace")
    raw = target.read_bytes()[:MAX_FILE + 1]
    terpotong = len(raw) > MAX_FILE
    raw = raw[:MAX_FILE]
    if b"\x00" in raw[:1024]:
        raise ValueError("Berkas biner tidak didukung; gunakan epub_baca untuk EPUB")
    teks, potong2 = _potong(raw.decode("utf-8", errors="replace"), MAX_TEKS)
    return {"path": rel.replace("\\", "/"), "teks": teks, "bytes": len(raw), "terpotong": terpotong or potong2}


def _berkas_tulis(args):
    teks = _teks(args.get("teks"), MAX_FILE, wajib=False)
    data = teks.encode("utf-8")
    if len(data) > MAX_FILE:
        raise ValueError("Isi berkas melebihi 64 KB")
    target, rel = _path_workspace(args.get("path"), tulis=True)
    target.write_bytes(data)
    return {"path": rel.replace("\\", "/"), "bytes": len(data), "ditulis": True}


class _TeksHTML(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.bagian = []
        self._lewati = 0

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style", "head"):
            self._lewati += 1
        elif tag in ("p", "div", "br", "li", "h1", "h2", "h3", "h4", "section", "article", "tr"):
            self.bagian.append("\n")

    def handle_endtag(self, tag):
        if tag in ("script", "style", "head") and self._lewati:
            self._lewati -= 1
        elif tag in ("p", "div", "li", "h1", "h2", "h3", "h4", "section", "article"):
            self.bagian.append("\n")

    def handle_data(self, data):
        if not self._lewati:
            self.bagian.append(data)


def _epub_baca(args):
    target, rel = _path_workspace(args.get("path"))
    if not target.is_file():
        raise ValueError("Berkas EPUB tidak ditemukan di workspace")
    if target.stat().st_size > 40 * 1024 * 1024:
        raise ValueError("Berkas EPUB terlalu besar")
    if not zipfile.is_zipfile(target):
        raise ValueError("Berkas bukan EPUB/ZIP yang valid")
    potongan = []
    judul = ""
    bagian = 0
    with zipfile.ZipFile(target) as zf:
        for info in zf.infolist():
            if info.is_dir():
                continue
            nama = info.filename.lower()
            if not nama.endswith((".xhtml", ".html", ".htm")):
                continue
            if info.file_size > 2 * 1024 * 1024:
                continue
            mentah = zf.read(info).decode("utf-8", errors="replace")
            if not judul:
                m = re.search(r"<title[^>]*>(.*?)</title>", mentah, re.I | re.S)
                if m:
                    judul = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", m.group(1)))).strip()[:160]
            parser = _TeksHTML()
            parser.feed(mentah)
            teks = re.sub(r"[ \t]+", " ", "".join(parser.bagian))
            teks = re.sub(r"\n{3,}", "\n\n", teks).strip()
            if teks:
                potongan.append(teks)
                bagian += 1
            if sum(len(x) for x in potongan) >= 200000:
                break
    hasil = "\n\n".join(potongan)
    teks, terpotong = _potong(hasil, 200000)
    return {"path": rel.replace("\\", "/"), "judul": judul or rel, "bagian": bagian, "teks": teks, "terpotong": terpotong}


_POLA_BAHAYA = [
    r"\brm\s+(?:-[a-z]*[rf][a-z]*\s+)+(?:/|~|\$home|/etc|/usr|/var)(?:\s|$)",
    r"\brm\s+-[a-z]*[rf][a-z]*\s+/\s*$",
    r"\b(?:mkfs(?:\.\w+)?|fdisk|diskpart|bcdedit|vssadmin\s+delete|cipher\s+/w|shutdown|reboot|poweroff|halt)\b",
    r"\bformat\s+[a-z]:",
    r"\breg\s+delete\b",
    r"\b(?:remove-item|rd|rmdir|del)\b[^\n]*(?:-recurse|-r\b|-s\b)[^\n]*(?:[a-z]:\\|/|\$env:userprofile|~)",
    r"\bdel\s+/[fsq]+\s+[a-z]:\\",
    r"\b(?:curl|wget|invoke-webrequest|iwr)\b[^\n]*\|\s*(?:sh|bash|iex|invoke-expression|powershell|pwsh)\b",
    r"\b(?:iex|invoke-expression)\b",
    r"\b(?:powershell|pwsh)\b[^\n]*-e(?:nc|ncod(?:edcommand)?)?\b",
    r"\(\)\s*\{\s*:\s*\|\s*:\s*&\s*\}\s*;\s*:",
    r"\bdd\s+if=/dev/",
    r"\bchmod\s+-R\s+777\s+/\s*$",
    r"\bgit\s+push\b[^\n]*--force",
]


def perintah_diblokir(perintah):
    teks = re.sub(r"\s+", " ", str(perintah or "")).strip().lower()
    if not teks:
        return True
    return any(re.search(pola, teks, re.I | re.M) for pola in _POLA_BAHAYA)


def _matikan_proses(proc):
    try:
        proc.kill()
    except Exception:
        pass
    if os.name == "nt":
        try:
            subprocess.run(["taskkill", "/F", "/T", "/PID", str(proc.pid)], capture_output=True,
                           timeout=3, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
        except Exception:
            pass
    else:
        try:
            os.killpg(os.getpgid(proc.pid), 9)
        except Exception:
            pass


def _terminal_jalankan(args):
    perintah = _teks(args.get("perintah"), 1000)
    if perintah_diblokir(perintah):
        raise ValueError("Perintah ditolak oleh pengaman terminal: terdeteksi pola berbahaya")
    cwd = _folder_workspace(args.get("folder"))
    kwargs = {"cwd": str(cwd), "stdout": subprocess.PIPE, "stderr": subprocess.PIPE,
              "stdin": subprocess.DEVNULL, "shell": True, "text": False}
    if os.name == "nt":
        kwargs["creationflags"] = getattr(subprocess, "CREATE_NO_WINDOW", 0)
    else:
        kwargs["start_new_session"] = True
    proc = subprocess.Popen(perintah, **kwargs)
    try:
        out, err = proc.communicate(timeout=BATAS_WAKTU_TERMINAL)
    except subprocess.TimeoutExpired:
        _matikan_proses(proc)
        try:
            proc.communicate(timeout=2)
        except Exception:
            pass
        raise ValueError("Perintah melewati batas waktu %d detik dan dihentikan" % BATAS_WAKTU_TERMINAL)
    stdout, p1 = _potong(out.decode(errors="replace"), MAX_TEKS)
    stderr, p2 = _potong(err.decode(errors="replace"), 4000)
    return {"exit": proc.returncode, "stdout": stdout, "stderr": stderr, "terpotong": p1 or p2}


def _user32():
    if sys.platform != "win32":
        raise ValueError("Kontrol desktop hanya tersedia di Windows")
    return ctypes.WinDLL("user32", use_last_error=True)


def _layar_ukuran():
    u = _user32()
    u.GetSystemMetrics.argtypes = [ctypes.c_int]
    u.GetSystemMetrics.restype = ctypes.c_int
    w, h = int(u.GetSystemMetrics(0)), int(u.GetSystemMetrics(1))
    if w <= 0 or h <= 0:
        raise ValueError("Ukuran layar tidak terbaca")
    return w, h


def _piksel(x, y):
    _angka(x, 0, 1000, "x")
    _angka(y, 0, 1000, "y")
    w, h = _layar_ukuran()
    return int(round(x * (w - 1) / 1000)), int(round(y * (h - 1) / 1000))


def _gerak_ke(x, y):
    px, py = _piksel(x, y)
    if not _user32().SetCursorPos(px, py):
        raise ValueError("Gagal menggerakkan kursor")
    return px, py


def _tombol_mouse(nama):
    nama = nama or "kiri"
    peta = {"kiri": (0x0002, 0x0004), "kanan": (0x0008, 0x0010), "tengah": (0x0020, 0x0040)}
    if nama not in peta:
        raise ValueError("Tombol mouse harus kiri, kanan, atau tengah")
    return peta[nama]


def _mouse_event(flags, data=0):
    u = _user32()
    u.mouse_event.argtypes = [ctypes.c_ulong, ctypes.c_ulong, ctypes.c_ulong, ctypes.c_ulong, ctypes.c_size_t]
    u.mouse_event.restype = None
    u.mouse_event(flags, 0, 0, ctypes.c_uint(data).value, 0)


def _desktop_tangkapan(args=None):
    if sys.platform != "win32":
        raise ValueError("Tangkapan layar desktop hanya tersedia di Windows")
    folder = _root_artefak()
    folder.mkdir(parents=True, exist_ok=True)
    nama = "layar-%d-%s.png" % (int(time.time() * 1000), os.urandom(3).hex())
    target = folder / nama
    target_ps = str(target).replace("'", "''")
    skrip = (
        "Add-Type -AssemblyName System.Windows.Forms;"
        "Add-Type -AssemblyName System.Drawing;"
        "$b=[System.Windows.Forms.Screen]::PrimaryScreen.Bounds;"
        "$bmp=New-Object System.Drawing.Bitmap $b.Width,$b.Height;"
        "$g=[System.Drawing.Graphics]::FromImage($bmp);"
        "$g.CopyFromScreen($b.Location,[System.Drawing.Point]::Empty,$b.Size);"
        "$bmp.Save('" + target_ps + "',[System.Drawing.Imaging.ImageFormat]::Png);"
        "$g.Dispose();$bmp.Dispose();"
        "Write-Output \"$($b.Width) $($b.Height)\""
    )
    try:
        hasil = subprocess.run(
            ["powershell", "-NoProfile", "-NonInteractive", "-STA", "-Command", skrip],
            capture_output=True, timeout=12, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0)
        )
    except (OSError, subprocess.TimeoutExpired) as err:
        raise ValueError("Tangkapan layar gagal: " + str(err)[:160])
    if hasil.returncode != 0 or not target.is_file():
        pesan = hasil.stderr.decode(errors="replace").strip()[:200] or "PowerShell gagal"
        raise ValueError("Tangkapan layar gagal: " + pesan)
    ukuran = hasil.stdout.decode(errors="replace").strip().split()
    lebar, tinggi = 0, 0
    if len(ukuran) >= 2:
        try:
            lebar, tinggi = int(ukuran[0]), int(ukuran[1])
        except ValueError:
            pass
    return {"file": nama, "lebar": lebar, "tinggi": tinggi, "bytes": target.stat().st_size}


def _desktop_gerak(args):
    px, py = _gerak_ke(args.get("x"), args.get("y"))
    return {"x": args["x"], "y": args["y"], "piksel": [px, py]}


def _desktop_klik(args):
    if ("x" in args) != ("y" in args):
        raise ValueError("x dan y harus diberikan bersamaan")
    if "x" in args:
        _gerak_ke(args["x"], args["y"])
    turun, naik = _tombol_mouse(args.get("tombol"))
    klik = args.get("klik", 1)
    _angka(klik, 1, 2, "klik")
    for _ in range(klik):
        _mouse_event(turun)
        _mouse_event(naik)
        time.sleep(0.03)
    return {"tombol": args.get("tombol") or "kiri", "klik": klik}


def _desktop_tarik(args):
    x1, y1 = _piksel(args.get("x1"), args.get("y1"))
    x2, y2 = _piksel(args.get("x2"), args.get("y2"))
    turun, naik = _tombol_mouse(args.get("tombol"))
    u = _user32()
    u.SetCursorPos(x1, y1)
    _mouse_event(turun)
    try:
        for i in range(1, 13):
            u.SetCursorPos(int(x1 + (x2 - x1) * i / 12), int(y1 + (y2 - y1) * i / 12))
            time.sleep(0.01)
    finally:
        _mouse_event(naik)
    return {"dari": [args["x1"], args["y1"]], "ke": [args["x2"], args["y2"]]}


def _desktop_gulir(args):
    jumlah = args.get("jumlah", 0)
    _angka(jumlah, -20, 20, "jumlah")
    if ("x" in args) != ("y" in args):
        raise ValueError("x dan y harus diberikan bersamaan")
    if "x" in args:
        _gerak_ke(args["x"], args["y"])
    for _ in range(abs(jumlah)):
        _mouse_event(0x0800, 120 if jumlah > 0 else -120)
        time.sleep(0.01)
    return {"jumlah": jumlah}


def _keybd(vk, naik=False):
    u = _user32()
    u.keybd_event.argtypes = [ctypes.c_ubyte, ctypes.c_ubyte, ctypes.c_ulong, ctypes.c_size_t]
    u.keybd_event.restype = None
    u.keybd_event(vk, 0, 0x0002 if naik else 0, 0)


def _unicode_send(teks):
    if sys.platform != "win32":
        raise ValueError("Kontrol desktop hanya tersedia di Windows")
    u = _user32()
    ULONG_PTR = ctypes.c_size_t

    class KEYBDINPUT(ctypes.Structure):
        _fields_ = [("wVk", ctypes.c_ushort), ("wScan", ctypes.c_ushort), ("dwFlags", ctypes.c_ulong),
                    ("time", ctypes.c_ulong), ("dwExtraInfo", ULONG_PTR)]

    class MOUSEINPUT(ctypes.Structure):
        _fields_ = [("dx", ctypes.c_long), ("dy", ctypes.c_long), ("mouseData", ctypes.c_ulong),
                    ("dwFlags", ctypes.c_ulong), ("time", ctypes.c_ulong), ("dwExtraInfo", ULONG_PTR)]

    class INPUTUNION(ctypes.Union):
        _fields_ = [("ki", KEYBDINPUT), ("mi", MOUSEINPUT)]

    class INPUT(ctypes.Structure):
        _fields_ = [("type", ctypes.c_ulong), ("u", INPUTUNION)]

    u.SendInput.argtypes = [ctypes.c_uint, ctypes.POINTER(INPUT), ctypes.c_int]
    u.SendInput.restype = ctypes.c_uint

    def kirim(vk=0, scan=0, flags=0):
        inp = INPUT()
        inp.type = 1
        inp.u.ki = KEYBDINPUT(vk, scan, flags, 0, 0)
        if u.SendInput(1, ctypes.byref(inp), ctypes.sizeof(INPUT)) != 1:
            raise ValueError("SendInput ditolak sistem")

    for ch in teks:
        if ch == "\n":
            kirim(0x0D, 0, 0)
            kirim(0x0D, 0, 0x0002)
        elif ch == "\t":
            kirim(0x09, 0, 0)
            kirim(0x09, 0, 0x0002)
        elif ch == "\r":
            continue
        else:
            kirim(0, ord(ch), 0x0004)
            kirim(0, ord(ch), 0x0004 | 0x0002)


def _desktop_ketik(args):
    teks = _teks(args.get("teks"), 2000)
    _unicode_send(teks)
    return {"karakter": len(teks)}


PETA_TOMBOL = {
    "enter": 0x0D, "return": 0x0D, "esc": 0x1B, "escape": 0x1B, "tab": 0x09, "space": 0x20,
    "backspace": 0x08, "delete": 0x2E, "del": 0x2E, "insert": 0x2D, "home": 0x24, "end": 0x23,
    "pageup": 0x21, "pagedown": 0x22, "up": 0x26, "down": 0x28, "left": 0x25, "right": 0x27,
    "arrowup": 0x26, "arrowdown": 0x28, "arrowleft": 0x25, "arrowright": 0x27,
    "ctrl": 0x11, "control": 0x11, "shift": 0x10, "alt": 0x12, "win": 0x5B, "meta": 0x5B,
    "printscreen": 0x2C, "capslock": 0x14, "numlock": 0x90, "scrolllock": 0x91,
    **{"f%d" % i: 0x6F + i for i in range(1, 13)},
}


def _vk_tombol(nama):
    k = (nama or "").strip().lower()
    if not k:
        raise ValueError("Nama tombol kosong")
    if k in PETA_TOMBOL:
        return PETA_TOMBOL[k], 0
    if len(k) == 1:
        u = _user32()
        u.VkKeyScanW.argtypes = [ctypes.c_wchar]
        u.VkKeyScanW.restype = ctypes.c_short
        hasil = int(u.VkKeyScanW(k))
        if hasil == -1:
            raise ValueError("Karakter tombol tidak dikenal: " + k)
        vk = hasil & 0xFF
        mod = (hasil >> 8) & 0xFF
        return vk, mod
    raise ValueError("Nama tombol tidak dikenal: " + k[:20])


def _desktop_tombol(args):
    teks = _teks(args.get("tombol"), 60).lower()
    bagian = [b.strip() for b in teks.split("+") if b.strip()]
    if not bagian or len(bagian) > 5:
        raise ValueError("Kombinasi tombol tidak valid")
    vk_utama, mod = _vk_tombol(bagian[-1])
    tahan = []
    for nama in bagian[:-1]:
        vk_mod, _ = _vk_tombol(nama)
        if vk_mod not in (0x10, 0x11, 0x12, 0x5B):
            raise ValueError("Modifier harus ctrl, shift, alt, atau win")
        tahan.append(vk_mod)
    if mod & 1 and 0x10 not in tahan:
        tahan.append(0x10)
    if mod & 2 and 0x11 not in tahan:
        tahan.append(0x11)
    if mod & 4 and 0x12 not in tahan:
        tahan.append(0x12)
    for vk in tahan:
        _keybd(vk)
    try:
        _keybd(vk_utama)
        _keybd(vk_utama, True)
    finally:
        for vk in reversed(tahan):
            _keybd(vk, True)
    return {"tombol": teks}


def _endpoint_cdp(args):
    endpoint = url_aman(args.get("endpoint") or "http://127.0.0.1:9222", loopback=True)
    if not endpoint:
        raise ValueError("Endpoint CDP harus http/https loopback (127.0.0.1/localhost/::1)")
    return endpoint.rstrip("/")


def _cdp_json(endpoint, path, method="GET"):
    req = urllib.request.Request(endpoint + path, method=method, headers={"Accept": "application/json"})
    status, tipe, charset, raw = _buka(req, 5, 512 * 1024)
    if status >= 400:
        raise ValueError("Browser CDP menjawab HTTP %d; pastikan browser dijalankan dengan --remote-debugging-port" % status)
    try:
        return json.loads(_dekode(raw, charset))
    except Exception:
        raise ValueError("Jawaban CDP bukan JSON yang valid")


def _cdp_targets(endpoint):
    data = _cdp_json(endpoint, "/json/list")
    if not isinstance(data, list):
        raise ValueError("Daftar tab CDP tidak valid")
    hasil = []
    for t in data:
        if not isinstance(t, dict) or t.get("type") != "page":
            continue
        ws = t.get("webSocketDebuggerUrl")
        try:
            bagian_ws = urlsplit(ws) if isinstance(ws, str) else None
        except ValueError:
            bagian_ws = None
        if not bagian_ws or bagian_ws.scheme != "ws" or not _host_loopback(bagian_ws.hostname or ""):
            continue
        hasil.append({"id": str(t.get("id") or "")[:80], "judul": str(t.get("title") or "")[:200],
                      "url": str(t.get("url") or "")[:500], "ws": ws})
        if len(hasil) >= 40:
            break
    return hasil


def _cdp_pilih(endpoint, ident=None):
    targets = _cdp_targets(endpoint)
    if not targets:
        raise ValueError("Tidak ada tab browser yang bisa dikendalikan lewat CDP")
    if ident:
        for t in targets:
            if t["id"] == ident:
                return t
        raise ValueError("Tab browser dengan id tersebut tidak ditemukan")
    return targets[0]


class _WS:
    def __init__(self, sock, sisa=b""):
        self.sock = sock
        self.buf = sisa

    def _tepat(self, n):
        while len(self.buf) < n:
            bagian = self.sock.recv(max(4096, n - len(self.buf)))
            if not bagian:
                raise ValueError("Koneksi WebSocket CDP ditutup")
            self.buf += bagian
        hasil, self.buf = self.buf[:n], self.buf[n:]
        return hasil

    def kirim(self, teks):
        data = teks.encode("utf-8")
        mask = os.urandom(4)
        kepala = bytearray([0x81])
        n = len(data)
        if n < 126:
            kepala.append(0x80 | n)
        elif n < 65536:
            kepala.append(0x80 | 126)
            kepala.extend(struct.pack(">H", n))
        else:
            kepala.append(0x80 | 127)
            kepala.extend(struct.pack(">Q", n))
        kepala.extend(mask)
        hasil = bytes(b ^ mask[i % 4] for i, b in enumerate(data))
        self.sock.sendall(bytes(kepala) + hasil)

    def terima(self):
        bagian = []
        while True:
            b1, b2 = self._tepat(2)
            fin, opcode = b1 & 0x80, b1 & 0x0F
            masked, panjang = b2 & 0x80, b2 & 0x7F
            if panjang == 126:
                panjang = struct.unpack(">H", self._tepat(2))[0]
            elif panjang == 127:
                panjang = struct.unpack(">Q", self._tepat(8))[0]
            if panjang > 4 * 1024 * 1024:
                raise ValueError("Bingkai WebSocket CDP terlalu besar")
            mask = self._tepat(4) if masked else b""
            data = self._tepat(panjang)
            if masked:
                data = bytes(b ^ mask[i % 4] for i, b in enumerate(data))
            if opcode == 0x8:
                raise ValueError("Koneksi WebSocket CDP ditutup browser")
            if opcode == 0x9:
                self._pong(data)
                continue
            if opcode == 0xA:
                continue
            if opcode in (0x1, 0x2, 0x0):
                bagian.append(data)
                if fin:
                    return b"".join(bagian).decode("utf-8", errors="replace")
            else:
                continue

    def _pong(self, data):
        mask = os.urandom(4)
        kepala = bytearray([0x8A])
        if len(data) < 126:
            kepala.append(0x80 | len(data))
        else:
            kepala.append(0x80 | 126)
            kepala.extend(struct.pack(">H", len(data)))
        kepala.extend(mask)
        self.sock.sendall(bytes(kepala) + bytes(b ^ mask[i % 4] for i, b in enumerate(data)))


def _ws_buka(url):
    if not isinstance(url, str) or len(url) > 500:
        raise ValueError("WebSocket CDP tidak valid")
    u = urlsplit(url)
    if u.scheme != "ws" or not u.hostname or not _host_loopback(u.hostname):
        raise ValueError("Hanya WebSocket ws:// loopback yang didukung")
    host, port = u.hostname, u.port or 80
    path = u.path or "/"
    if u.query:
        path += "?" + u.query
    sock = socket.create_connection((host, port), timeout=BATAS_WAKTU_BROWSER)
    try:
        sock.settimeout(BATAS_WAKTU_BROWSER)
        kunci = base64.b64encode(os.urandom(16)).decode("ascii")
        permintaan = (
            "GET %s HTTP/1.1\r\nHost: %s:%d\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
            "Sec-WebSocket-Key: %s\r\nSec-WebSocket-Version: 13\r\n\r\n" % (path, host, port, kunci)
        )
        sock.sendall(permintaan.encode("ascii"))
        buf = b""
        while b"\r\n\r\n" not in buf:
            bagian = sock.recv(4096)
            if not bagian:
                raise ValueError("Handshake WebSocket CDP gagal")
            buf += bagian
            if len(buf) > 32768:
                raise ValueError("Handshake WebSocket CDP terlalu besar")
        kepala, sisa = buf.split(b"\r\n\r\n", 1)
        if not kepala.startswith(b"HTTP/1.1 101") and not kepala.startswith(b"HTTP/1.0 101"):
            raise ValueError("Browser CDP menolak WebSocket; jalankan Chrome dengan --remote-allow-origins")
        return _WS(sock, sisa)
    except Exception:
        try:
            sock.close()
        except Exception:
            pass
        raise


def _cdp_panggil(ws_url, method, params):
    ws = _ws_buka(ws_url)
    try:
        ws.kirim(json.dumps({"id": 1, "method": method, "params": params}, ensure_ascii=False))
        for _ in range(100):
            mentah = ws.terima()
            try:
                msg = json.loads(mentah)
            except Exception:
                continue
            if not isinstance(msg, dict) or msg.get("id") != 1:
                continue
            if "error" in msg:
                pesan = msg["error"].get("message") if isinstance(msg["error"], dict) else str(msg["error"])
                raise ValueError("CDP error: " + str(pesan)[:240])
            return msg.get("result", {})
        raise ValueError("CDP tidak menjawab dalam batas pesan")
    finally:
        try:
            ws.sock.close()
        except Exception:
            pass


def _browser_daftar(args):
    endpoint = _endpoint_cdp(args)
    targets = _cdp_targets(endpoint)
    return {"endpoint": endpoint, "tab": [{"id": t["id"], "judul": t["judul"], "url": t["url"]} for t in targets]}


def _browser_buka(args):
    endpoint = _endpoint_cdp(args)
    url = url_aman(args.get("url"))
    if not url:
        raise ValueError("URL browser harus http/https tanpa kredensial")
    path = "/json/new?" + urllib.parse.quote(url, safe="")
    try:
        hasil = _cdp_json(endpoint, path, method="PUT")
    except ValueError:
        hasil = _cdp_json(endpoint, path, method="GET")
    if not isinstance(hasil, dict):
        raise ValueError("Jawaban pembukaan tab tidak valid")
    return {"id": str(hasil.get("id") or "")[:80], "judul": str(hasil.get("title") or "")[:200],
            "url": str(hasil.get("url") or url)[:500]}


def _browser_isi(args):
    endpoint = _endpoint_cdp(args)
    target = _cdp_pilih(endpoint, args.get("id"))
    hasil = _cdp_panggil(target["ws"], "Runtime.evaluate", {
        "expression": "(() => ({title: document.title, url: location.href, text: document.body ? document.body.innerText : ''}))()",
        "returnByValue": True, "awaitPromise": True,
    })
    nilai = hasil.get("result", {}).get("value") if isinstance(hasil, dict) else None
    if not isinstance(nilai, dict):
        raise ValueError("Halaman tidak mengembalikan teks yang bisa dibaca")
    teks, terpotong = _potong(nilai.get("text") or "", MAX_TEKS)
    return {"id": target["id"], "judul": str(nilai.get("title") or target["judul"])[:200],
            "url": str(nilai.get("url") or target["url"])[:500], "teks": teks, "terpotong": terpotong}


def _browser_eval(args):
    endpoint = _endpoint_cdp(args)
    ekspresi = _teks(args.get("ekspresi"), 4000)
    target = _cdp_pilih(endpoint, args.get("id"))
    hasil = _cdp_panggil(target["ws"], "Runtime.evaluate", {
        "expression": ekspresi, "returnByValue": True, "awaitPromise": True, "userGesture": True,
    })
    if not isinstance(hasil, dict):
        raise ValueError("Jawaban evaluasi CDP tidak valid")
    if hasil.get("exceptionDetails"):
        detail = hasil["exceptionDetails"]
        pesan = detail.get("exception", {}).get("description") or detail.get("text") or "exception"
        raise ValueError("Ekspresi gagal: " + str(pesan)[:300])
    nilai = hasil.get("result", {})
    if isinstance(nilai, dict) and nilai.get("type") == "undefined":
        keluaran = "undefined"
    elif isinstance(nilai, dict) and "value" in nilai:
        v = nilai["value"]
        keluaran = v if isinstance(v, str) else json.dumps(v, ensure_ascii=False)
    else:
        keluaran = str(nilai.get("description") or "") if isinstance(nilai, dict) else ""
    teks, terpotong = _potong(keluaran, MAX_TEKS)
    return {"id": target["id"], "url": target["url"], "hasil": teks, "terpotong": terpotong}


def _browser_tangkapan(args):
    endpoint = _endpoint_cdp(args)
    target = _cdp_pilih(endpoint, args.get("id"))
    hasil = _cdp_panggil(target["ws"], "Page.captureScreenshot", {"format": "png"})
    data64 = hasil.get("data") if isinstance(hasil, dict) else None
    if not isinstance(data64, str):
        raise ValueError("CDP tidak mengembalikan gambar")
    try:
        data = base64.b64decode(data64, validate=True)
    except Exception:
        raise ValueError("Gambar tangkapan tidak valid")
    if not data.startswith(b"\x89PNG\r\n\x1a\n") or len(data) > MAX_ARTEFAK:
        raise ValueError("Gambar tangkapan tidak valid atau terlalu besar")
    folder = _root_artefak()
    folder.mkdir(parents=True, exist_ok=True)
    nama = "browser-%d-%s.png" % (int(time.time() * 1000), os.urandom(3).hex())
    (folder / nama).write_bytes(data)
    return {"file": nama, "bytes": len(data), "id": target["id"], "url": target["url"]}


def _gambar_buat(args):
    prompt = _teks(args.get("prompt"), 500)
    ukuran = str(args.get("ukuran") or "768")
    if ukuran not in ("512", "768", "1024"):
        raise ValueError("Ukuran gambar harus 512, 768, atau 1024")
    url = "https://image.pollinations.ai/prompt/" + urllib.parse.quote(prompt, safe="") + "?width=" + ukuran + "&height=" + ukuran + "&nologo=true"
    if not url_aman(url):
        raise ValueError("URL layanan gambar tidak valid")
    req = urllib.request.Request(url, headers={"User-Agent": "Ringly-Live-Agent/1"})
    status, tipe, _, data = _buka(req, 45, MAX_ARTEFAK)
    if status >= 400:
        raise ValueError("Layanan gambar menjawab HTTP %d" % status)
    if not tipe.startswith("image/"):
        raise ValueError("Layanan gambar tidak mengembalikan gambar (" + tipe[:40] + ")")
    if len(data) > MAX_ARTEFAK:
        raise ValueError("Gambar terlalu besar")
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        ext = "png"
    elif data.startswith(b"\xff\xd8\xff"):
        ext = "jpg"
    elif data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        ext = "webp"
    else:
        raise ValueError("Format gambar tidak dikenali")
    folder = _root_artefak()
    folder.mkdir(parents=True, exist_ok=True)
    nama = "gambar-%d-%s.%s" % (int(time.time() * 1000), os.urandom(3).hex(), ext)
    (folder / nama).write_bytes(data)
    return {"file": nama, "bytes": len(data), "ukuran": int(ukuran), "sumber": "Pollinations", "format": ext}


def _jembatan_kirim(args):
    saluran = _teks(args.get("saluran"), 8).lower()
    if saluran not in SALURAN_JEMBATAN:
        raise ValueError("Saluran jembatan harus im, live, ext, atau a2a")
    url = url_aman(args.get("url"))
    if not url:
        raise ValueError("Jembatan " + saluran + " belum diatur ke URL http/https yang valid")
    teks = _teks(args.get("teks"), 2000)
    isi = json.dumps({"sumber": "ringly", "saluran": saluran, "teks": teks,
                      "waktu": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())}, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(url, data=isi, method="POST", headers={
        "Content-Type": "application/json; charset=utf-8", "User-Agent": "Ringly-Live-Agent/1"})
    status, _, charset, raw = _buka(req, BATAS_WAKTU_HTTP, 4096)
    respons, _ = _potong(_dekode(raw[:4096], charset), 1000)
    return {"saluran": saluran, "status": status, "terkirim": 200 <= status < 300, "respons": respons}


_OPERASI = {
    "live_web_cari": _web_cari,
    "live_http_permintaan": _http_permintaan,
    "live_berkas_daftar": _berkas_daftar,
    "live_berkas_baca": _berkas_baca,
    "live_berkas_tulis": _berkas_tulis,
    "live_epub_baca": _epub_baca,
    "live_terminal_jalankan": _terminal_jalankan,
    "live_desktop_tangkapan": _desktop_tangkapan,
    "live_desktop_gerak": _desktop_gerak,
    "live_desktop_klik": _desktop_klik,
    "live_desktop_tarik": _desktop_tarik,
    "live_desktop_gulir": _desktop_gulir,
    "live_desktop_ketik": _desktop_ketik,
    "live_desktop_tombol": _desktop_tombol,
    "live_browser_daftar": _browser_daftar,
    "live_browser_buka": _browser_buka,
    "live_browser_isi": _browser_isi,
    "live_browser_eval": _browser_eval,
    "live_browser_tangkapan": _browser_tangkapan,
    "live_gambar_buat": _gambar_buat,
    "live_jembatan_kirim": _jembatan_kirim,
}


def operasi_tersedia():
    return tuple(sorted(_OPERASI))


def dispatch(op, args=None):
    if not isinstance(op, str) or op not in _OPERASI:
        raise ValueError("Operasi live tidak diizinkan")
    if args is None:
        args = {}
    if not isinstance(args, dict):
        raise ValueError("Argumen live harus objek")
    if len(json.dumps(args, ensure_ascii=False).encode("utf-8")) > 128 * 1024:
        raise ValueError("Argumen live terlalu besar")
    return _OPERASI[op](args)
