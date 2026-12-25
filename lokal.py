import argparse
import base64
import hmac
import json
import os
import re
import secrets
import sqlite3
import time
from contextlib import contextmanager
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import live_agent


MAX_BODY = 64 * 1024 * 1024
MAX_BACKUP = 5
MAX_KENANGAN = 30
MAX_GAMBAR = 4 * 1024 * 1024
PNG_MAGIC = b"\x89PNG\r\n\x1a\n"
SUMBER_FAKTA = ("ingat", "manual", "agent", "impor")
DEFAULT_PERSONA = {"nama": "Ringly", "sifat": "hangat, ceria, sedikit jahil, perhatian"}
EMOTIONS = ("senang", "marah", "takut", "bingung", "sedih", "jijik")
DEFAULT_EMOTION = {"nilai": {"senang": 40, "marah": 8, "takut": 10, "bingung": 18, "sedih": 16, "jijik": 8},
                   "reaktivitas": 1, "inersia": 0.45, "waktu": 0, "riwayat": []}


def text(value, limit=200):
    if not isinstance(value, str) or not value.strip() or len(value) > limit:
        raise ValueError("Teks kosong atau terlalu panjang")
    return " ".join(value.split())


def emotion_values(value):
    if not isinstance(value, dict) or set(value) != set(EMOTIONS):
        raise ValueError("Enam emosi harus tersedia")
    if any(type(v) is not int or not 0 <= v <= 100 for v in value.values()) or sum(value.values()) != 100:
        raise ValueError("Total emosi harus 100 persen")
    return {k: value[k] for k in EMOTIONS}


def tanggal(value):
    if not isinstance(value, str) or len(value) != 10:
        raise ValueError("Tanggal jurnal tidak valid")
    try:
        datetime.strptime(value, "%Y-%m-%d")
    except ValueError:
        raise ValueError("Tanggal jurnal tidak valid")
    return value


def emotion_number(value, low, high):
    if type(value) not in (int, float) or not low <= value <= high:
        raise ValueError("Nilai emosi tidak valid")
    return value


def clean_emotion(value):
    if not isinstance(value, dict) or not isinstance(value.get("riwayat"), list):
        raise ValueError("Keadaan emosi tidak valid")
    history = []
    for row in value["riwayat"][-30:]:
        if not isinstance(row, dict) or row.get("sumber") not in ("percakapan", "sentuhan"):
            raise ValueError("Riwayat emosi tidak valid")
        history.append({"nilai": emotion_values(row.get("nilai")), "waktu": emotion_number(row.get("waktu"), 0, 4102444800000),
                        "sumber": row["sumber"], "intensitas": emotion_number(row.get("intensitas"), 0, 100),
                        "alasan": text(row.get("alasan"), 300), "narasi": text(row.get("narasi"), 300)})
    return {"nilai": emotion_values(value.get("nilai")), "reaktivitas": emotion_number(value.get("reaktivitas"), 0.25, 2),
            "inersia": emotion_number(value.get("inersia"), 0, 0.9), "waktu": emotion_number(value.get("waktu"), 0, 4102444800000),
            "riwayat": history}


def dokumen(value, limit=20000):
    if not isinstance(value, str):
        raise ValueError("Dokumen tidak valid")
    bersih = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", value.replace("\r\n", "\n").replace("\r", "\n")).strip()
    if not bersih:
        raise ValueError("Dokumen kosong")
    if len(bersih) > limit:
        raise ValueError("Dokumen terlalu panjang (maksimal %d karakter)" % limit)
    return bersih


def potong_dokumen(teks, ukuran=800, maks_chunk=200):
    paragraf = [p.strip() for p in re.split(r"\n{2,}", teks) if p.strip()]
    hasil, kini = [], ""
    for p in paragraf:
        if len(p) > ukuran:
            if kini:
                hasil.append(kini)
                kini = ""
            for i in range(0, len(p), ukuran):
                hasil.append(p[i:i + ukuran])
                if len(hasil) >= maks_chunk:
                    return hasil[:maks_chunk]
            continue
        calon = (kini + "\n\n" + p).strip() if kini else p
        if len(calon) > ukuran and kini:
            hasil.append(kini)
            kini = p
        else:
            kini = calon
        if len(hasil) >= maks_chunk:
            return hasil[:maks_chunk]
    if kini and len(hasil) < maks_chunk:
        hasil.append(kini)
    return hasil[:maks_chunk] or [teks[:ukuran]]


def token_kb(teks):
    return [t for t in re.findall(r"\w+", str(teks).casefold(), re.UNICODE) if len(t) >= 2][:20]


def clean_state(value):
    if not isinstance(value, dict) or value.get("jenis") != "ringly-memori":
        raise ValueError("Bukan ekspor memori Ringly")
    if value.get("versi", 1) not in (1, 2):
        raise ValueError("Versi memori tidak didukung")
    facts, messages = value.get("fakta"), value.get("riwayat")
    if not isinstance(facts, list) or not isinstance(messages, list):
        raise ValueError("Fakta dan riwayat harus berupa daftar")
    facts = list(dict.fromkeys(text(f) for f in facts))[-100:]
    clean_messages = []
    for m in messages[-1000:]:
        if not isinstance(m, dict) or m.get("role") not in ("user", "assistant"):
            raise ValueError("Pesan tidak valid")
        stamp = m.get("waktu", time.time() * 1000)
        if type(stamp) not in (int, float) or not 0 <= stamp <= 4102444800000:
            raise ValueError("Waktu pesan tidak valid")
        clean_messages.append({"role": m["role"], "content": text(m.get("content"), 16000), "waktu": stamp})
    prefs = value.get("preferensi", {})
    if not isinstance(prefs, dict) or len(prefs) > 50:
        raise ValueError("Preferensi tidak valid")
    prefs = {text(k, 60): text(v, 300) for k, v in prefs.items()}
    persona = value.get("persona", DEFAULT_PERSONA)
    if not isinstance(persona, dict):
        raise ValueError("Persona tidak valid")
    persona = {"nama": text(persona.get("nama"), 40), "sifat": text(persona.get("sifat"), 300)}
    summaries = value.get("pengalaman", [])
    if not isinstance(summaries, list):
        raise ValueError("Ringkasan tidak valid")
    summaries = [text(s, 2000) for s in summaries[-30:]]
    activities = value.get("aktivitas", [])
    if not isinstance(activities, list):
        raise ValueError("Aktivitas tidak valid")
    clean_activities = []
    for a in activities[-500:]:
        if not isinstance(a, dict) or a.get("jenis") not in ("obrolan", "proaktif", "tool", "sesi"):
            raise ValueError("Jenis aktivitas tidak valid")
        stamp = a.get("waktu")
        if type(stamp) not in (int, float) or not 0 <= stamp <= 4102444800000:
            raise ValueError("Waktu aktivitas tidak valid")
        clean_activities.append({"jenis": a["jenis"], "teks": text(a.get("teks"), 500), "waktu": stamp})
    return {"fakta": facts, "riwayat": clean_messages, "preferensi": prefs, "persona": persona,
            "pengalaman": summaries, "aktivitas": clean_activities, "emosi": clean_emotion(value.get("emosi", DEFAULT_EMOTION))}


class Store:
    def __init__(self, path):
        self.path = str(path)
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        with self.connect() as db:
            db.executescript("""
                PRAGMA journal_mode=WAL;
                CREATE TABLE IF NOT EXISTS facts (id INTEGER PRIMARY KEY, text TEXT NOT NULL, key TEXT UNIQUE NOT NULL, source TEXT NOT NULL DEFAULT 'manual', stamp REAL NOT NULL DEFAULT 0);
                CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY, role TEXT NOT NULL, content TEXT NOT NULL, stamp REAL NOT NULL);
                CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
                CREATE TABLE IF NOT EXISTS summaries (id INTEGER PRIMARY KEY, text TEXT NOT NULL, stamp REAL NOT NULL DEFAULT 0);
                CREATE TABLE IF NOT EXISTS activities (id INTEGER PRIMARY KEY, kind TEXT NOT NULL, text TEXT NOT NULL, stamp REAL NOT NULL);
                CREATE TABLE IF NOT EXISTS tasks (id INTEGER PRIMARY KEY, goal TEXT NOT NULL, plan TEXT NOT NULL, status TEXT NOT NULL, evaluation TEXT NOT NULL);
                CREATE TABLE IF NOT EXISTS actions (id INTEGER PRIMARY KEY, task INTEGER NOT NULL, tool TEXT NOT NULL, success INTEGER NOT NULL, result TEXT NOT NULL);
                CREATE TABLE IF NOT EXISTS journals (id INTEGER PRIMARY KEY, day TEXT UNIQUE NOT NULL, text TEXT NOT NULL, stamp REAL NOT NULL);
                CREATE TABLE IF NOT EXISTS keepsakes (id INTEGER PRIMARY KEY, name TEXT NOT NULL, file TEXT NOT NULL, size INTEGER NOT NULL, stamp REAL NOT NULL);
                CREATE TABLE IF NOT EXISTS agent_tasks (id INTEGER PRIMARY KEY, title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', kind TEXT NOT NULL, run_at REAL, interval_minutes INTEGER, status TEXT NOT NULL, next_run REAL, last_run REAL, runs INTEGER NOT NULL DEFAULT 0, result TEXT NOT NULL DEFAULT '', error TEXT NOT NULL DEFAULT '', created REAL NOT NULL, updated REAL NOT NULL);
                CREATE TABLE IF NOT EXISTS kb_docs (id INTEGER PRIMARY KEY, title TEXT NOT NULL, content TEXT NOT NULL, created REAL NOT NULL, updated REAL NOT NULL);
                CREATE TABLE IF NOT EXISTS kb_chunks (id INTEGER PRIMARY KEY, doc_id INTEGER NOT NULL, idx INTEGER NOT NULL, text TEXT NOT NULL);
                CREATE INDEX IF NOT EXISTS idx_kb_chunks_doc ON kb_chunks(doc_id);
                CREATE INDEX IF NOT EXISTS idx_agent_tasks_status ON agent_tasks(status, next_run);
            """)
            columns = {r["name"] for r in db.execute("PRAGMA table_info(facts)")}
            if "source" not in columns:
                db.execute("ALTER TABLE facts ADD COLUMN source TEXT NOT NULL DEFAULT 'manual'")
            if "stamp" not in columns:
                db.execute("ALTER TABLE facts ADD COLUMN stamp REAL NOT NULL DEFAULT 0")
            db.execute("UPDATE facts SET stamp=? WHERE stamp=0", (time.time() * 1000,))
            summary_columns = {r["name"] for r in db.execute("PRAGMA table_info(summaries)")}
            if "stamp" not in summary_columns:
                db.execute("ALTER TABLE summaries ADD COLUMN stamp REAL NOT NULL DEFAULT 0")
            db.execute("UPDATE summaries SET stamp=? WHERE stamp=0", (time.time() * 1000,))
            db.execute("PRAGMA user_version=3")

    @contextmanager
    def connect(self):
        db = sqlite3.connect(self.path, timeout=5)
        db.row_factory = sqlite3.Row
        try:
            with db:
                yield db
        finally:
            db.close()

    def snapshot(self, db):
        settings = {r["key"]: json.loads(r["value"]) for r in db.execute("SELECT * FROM settings")}
        facts = [dict(r) for r in db.execute("SELECT * FROM facts ORDER BY id")]
        summaries = [dict(r) for r in db.execute("SELECT * FROM summaries ORDER BY id")]
        return {"versi": 2, "fakta": [r["text"] for r in facts],
                "faktaInfo": [{"teks": r["text"], "sumber": r["source"], "waktu": r["stamp"]} for r in facts],
                "riwayat": [{"role": r["role"], "content": r["content"], "waktu": r["stamp"]}
                            for r in db.execute("SELECT * FROM messages ORDER BY id")],
                "preferensi": settings.get("preferensi", {}), "persona": settings.get("persona", DEFAULT_PERSONA),
                "izin": settings.get("izin", {"agent": False, "proaktif": False}),
                "emosi": settings.get("emosi", DEFAULT_EMOTION),
                "pengalaman": [r["text"] for r in summaries],
                "pengalamanInfo": [{"teks": r["text"], "waktu": r["stamp"]} for r in summaries],
                "aktivitas": [{"jenis": r["kind"], "teks": r["text"], "waktu": r["stamp"]}
                              for r in db.execute("SELECT * FROM activities ORDER BY id")],
                "tugas": [dict(r) for r in db.execute("SELECT * FROM tasks ORDER BY id DESC LIMIT 20")],
                "jurnal": [{"id": r["id"], "hari": r["day"], "teks": r["text"], "waktu": r["stamp"]}
                           for r in db.execute("SELECT * FROM journals ORDER BY day DESC, id DESC LIMIT 120")],
                "kenangan": self.keepsakes(db),
                "tugasAgent": self.agent_tasks(db),
                "pengetahuan": [{"id": r["id"], "judul": r["title"], "ukuran": len(r["content"]), "waktu": r["updated"]}
                                for r in db.execute("SELECT id,title,content,updated FROM kb_docs ORDER BY updated DESC, id DESC LIMIT 200")]}

    def setting(self, db, key, value):
        db.execute("INSERT INTO settings VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
                   (key, json.dumps(value, ensure_ascii=False)))

    def trim(self, db, table, limit):
        db.execute(f"DELETE FROM {table} WHERE id NOT IN (SELECT id FROM {table} ORDER BY id DESC LIMIT ?)", (limit,))

    def activity(self, db, kind, content):
        db.execute("INSERT INTO activities(kind,text,stamp) VALUES (?,?,?)", (kind, content, time.time() * 1000))
        self.trim(db, "activities", 500)

    def replace(self, db, state):
        for table in ("facts", "messages", "summaries", "activities", "actions", "tasks", "journals",
                      "agent_tasks", "kb_chunks", "kb_docs"):
            db.execute(f"DELETE FROM {table}")
        db.execute("DELETE FROM settings")
        now = time.time() * 1000
        for f in state["fakta"]:
            db.execute("INSERT OR IGNORE INTO facts(text,key,source,stamp) VALUES (?,?,?,?)",
                       (f, f.casefold(), "impor", now))
        for m in state["riwayat"]:
            db.execute("INSERT INTO messages(role,content,stamp) VALUES (?,?,?)", (m["role"], m["content"], m["waktu"]))
        for s in state["pengalaman"]:
            db.execute("INSERT INTO summaries(text,stamp) VALUES (?,?)", (s, now))
        for a in state["aktivitas"]:
            db.execute("INSERT INTO activities(kind,text,stamp) VALUES (?,?,?)", (a["jenis"], a["teks"], a["waktu"]))
        self.setting(db, "preferensi", state["preferensi"])
        self.setting(db, "persona", state["persona"])
        self.setting(db, "emosi", state.get("emosi", DEFAULT_EMOTION))

    def profile(self, db):
        cutoff = (time.time() - 30 * 86400) * 1000
        stamps = [r[0] for r in db.execute("SELECT stamp FROM messages WHERE role='user' AND stamp >= ?", (cutoff,))]
        hours = {}
        for stamp in stamps:
            hour = datetime.fromtimestamp(stamp / 1000).strftime("%H")
            hours[hour] = hours.get(hour, 0) + 1
        return {"sumber": "hanya waktu interaksi lokal 30 hari terakhir; bukan prediksi kesehatan atau kepribadian",
                "interaksi": len(stamps), "hariAktif": len({datetime.fromtimestamp(s / 1000).date() for s in stamps}),
                "jamAktif": sorted(hours.items(), key=lambda x: (-x[1], x[0]))[:3]}

    def keepsakes(self, db):
        return [{"id": r["id"], "nama": r["name"], "file": r["file"], "ukuran": r["size"], "waktu": r["stamp"]}
                for r in db.execute("SELECT * FROM keepsakes ORDER BY id DESC LIMIT 100")]

    def agent_task_satu(self, db, ident):
        r = db.execute("SELECT * FROM agent_tasks WHERE id=?", (ident,)).fetchone()
        if not r:
            return None
        return {"id": r["id"], "judul": r["title"], "deskripsi": r["description"], "jenis": r["kind"],
                "waktu": r["run_at"], "intervalMenit": r["interval_minutes"], "status": r["status"],
                "nextRun": r["next_run"], "lastRun": r["last_run"], "runs": r["runs"],
                "hasil": r["result"], "galat": r["error"], "dibuat": r["created"], "diperbarui": r["updated"]}

    def agent_tasks(self, db, limit=100):
        return [self.agent_task_satu(db, r["id"]) for r in
                db.execute("SELECT id FROM agent_tasks ORDER BY id DESC LIMIT ?", (limit,))]

    def backup(self, awalan="ringly"):
        folder = Path(self.path).parent / "backups"
        base = awalan + "-" + datetime.now().strftime("%Y%m%d-%H%M%S-%f")[:-3]
        name = base + ".sqlite3"
        try:
            folder.mkdir(parents=True, exist_ok=True)
            target = folder / name
            while target.exists():
                name = base + "-" + secrets.token_hex(2) + ".sqlite3"
                target = folder / name
            source = sqlite3.connect(self.path, timeout=5)
            dest = sqlite3.connect(target)
            try:
                source.backup(dest)
            finally:
                dest.close()
                source.close()
            old = sorted(folder.glob(awalan + "-*.sqlite3"), key=lambda p: p.name)[:-MAX_BACKUP]
            for item in old:
                try:
                    item.unlink(missing_ok=True)
                except OSError:
                    pass
        except OSError as error:
            raise sqlite3.OperationalError("Cadangan memori gagal dibuat") from error
        return name

    def dispatch(self, op, args):
        if not isinstance(args, dict):
            raise ValueError("Argumen harus berupa objek")
        if isinstance(op, str) and op.startswith("live_"):
            with self.connect() as db:
                if not self.snapshot(db)["izin"]["agent"]:
                    raise ValueError("Mode agent belum diizinkan")
            result = live_agent.dispatch(op, args)
            with self.connect() as db:
                return {"state": self.snapshot(db), "result": result}
        if op == "backup":
            # awalan terpisah supaya rotasi harian tidak menghapus cadangan sebelum reset
            nama = self.backup("harian")
            with self.connect() as db:
                return {"state": self.snapshot(db), "result": {"cadangan": nama}}
        cadangan = self.backup() if op == "reset" else None
        with self.connect() as db:
            db.execute("BEGIN IMMEDIATE")
            result = None
            if op == "state":
                pass
            elif op in ("import", "migrate"):
                state = clean_state(args.get("data"))
                used = any(db.execute(f"SELECT 1 FROM {t} LIMIT 1").fetchone() for t in ("facts", "messages", "settings", "summaries", "activities", "tasks"))
                if op == "import" or not used:
                    self.replace(db, state)
                    result = True
                else:
                    result = False
            elif op == "fact_add":
                f = text(args.get("teks"))
                sumber = args.get("sumber", "manual")
                if sumber not in SUMBER_FAKTA:
                    raise ValueError("Sumber catatan tidak valid")
                result = db.execute("INSERT OR IGNORE INTO facts(text,key,source,stamp) VALUES (?,?,?,?)",
                                    (f, f.casefold(), sumber, time.time() * 1000)).rowcount > 0
                self.trim(db, "facts", 100)
            elif op == "fact_edit":
                lama, baru = text(args.get("lama")), text(args.get("baru"))
                row = db.execute("SELECT id FROM facts WHERE key=?", (lama.casefold(),)).fetchone()
                if not row:
                    result = False
                else:
                    stamp = time.time() * 1000
                    lain = db.execute("SELECT id FROM facts WHERE key=? AND id<>?", (baru.casefold(), row["id"])).fetchone()
                    if lain:
                        db.execute("DELETE FROM facts WHERE id=?", (row["id"],))
                        db.execute("UPDATE facts SET text=?, key=?, stamp=? WHERE id=?",
                                   (baru, baru.casefold(), stamp, lain["id"]))
                    else:
                        db.execute("UPDATE facts SET text=?, key=?, stamp=? WHERE id=?",
                                   (baru, baru.casefold(), stamp, row["id"]))
                    result = True
            elif op == "fact_delete":
                f = text(args.get("teks"))
                result = db.execute("DELETE FROM facts WHERE key=?", (f.casefold(),)).rowcount > 0
            elif op == "message":
                role, content = args.get("role"), text(args.get("content"), 16000)
                if role not in ("user", "assistant"):
                    raise ValueError("Peran pesan tidak valid")
                db.execute("INSERT INTO messages(role,content,stamp) VALUES (?,?,?)", (role, content, time.time() * 1000))
                self.trim(db, "messages", 1000)
                if role == "user":
                    self.activity(db, "obrolan", "Pesan pengguna")
            elif op == "preference":
                key, value = text(args.get("key"), 60), text(args.get("value"), 300)
                prefs = self.snapshot(db)["preferensi"]
                if key not in prefs and len(prefs) >= 50:
                    raise ValueError("Batas 50 preferensi tercapai")
                prefs[key] = value
                self.setting(db, "preferensi", prefs)
            elif op == "preference_edit":
                lama = text(args.get("lama"), 60)
                key, value = text(args.get("baru"), 60), text(args.get("value"), 300)
                prefs = self.snapshot(db)["preferensi"]
                if lama not in prefs:
                    result = False
                elif key != lama and key not in prefs and len(prefs) >= 50:
                    raise ValueError("Batas 50 preferensi tercapai")
                else:
                    prefs[key] = value
                    if key != lama:
                        prefs.pop(lama, None)
                    self.setting(db, "preferensi", prefs)
                    result = True
            elif op == "preference_delete":
                key = text(args.get("key"), 60)
                prefs = self.snapshot(db)["preferensi"]
                result = key in prefs
                prefs.pop(key, None)
                self.setting(db, "preferensi", prefs)
            elif op == "persona":
                self.setting(db, "persona", {"nama": text(args.get("nama"), 40), "sifat": text(args.get("sifat"), 300)})
            elif op == "emotion":
                self.setting(db, "emosi", clean_emotion(args.get("data")))
            elif op == "emotion_reset":
                self.setting(db, "emosi", DEFAULT_EMOTION)
            elif op == "summary":
                db.execute("INSERT INTO summaries(text,stamp) VALUES (?,?)",
                           (text(args.get("teks"), 2000), time.time() * 1000))
                self.trim(db, "summaries", 30)
            elif op in ("summary_edit", "summary_delete"):
                indeks = args.get("indeks")
                rows = [r["id"] for r in db.execute("SELECT id FROM summaries ORDER BY id")]
                if type(indeks) is not int or not 0 <= indeks < len(rows):
                    result = False
                elif op == "summary_edit":
                    teks = text(args.get("teks"), 2000)
                    db.execute("UPDATE summaries SET text=?, stamp=? WHERE id=?",
                               (teks, time.time() * 1000, rows[indeks]))
                    result = True
                else:
                    db.execute("DELETE FROM summaries WHERE id=?", (rows[indeks],))
                    result = True
            elif op == "riwayat_potong":
                jumlah = args.get("jumlah")
                if type(jumlah) is not int or not 0 <= jumlah <= 1000:
                    raise ValueError("Jumlah riwayat tidak valid")
                rows = [r["id"] for r in db.execute("SELECT id FROM messages ORDER BY id")]
                hapus = rows[jumlah:]
                for mulai in range(0, len(hapus), 500):
                    bagian = hapus[mulai:mulai + 500]
                    db.execute("DELETE FROM messages WHERE id IN (%s)" % ",".join("?" * len(bagian)), bagian)
                result = len(hapus)
            elif op == "riwayat_ganti":
                pesan = args.get("pesan")
                if not isinstance(pesan, list) or len(pesan) > 1000:
                    raise ValueError("Riwayat tidak valid")
                stamp = time.time() * 1000
                bersih = []
                for m in pesan:
                    if not isinstance(m, dict) or m.get("role") not in ("user", "assistant"):
                        raise ValueError("Peran pesan tidak valid")
                    isi = text(m.get("content"), 16000)
                    if not isi:
                        raise ValueError("Isi pesan kosong")
                    bersih.append((m["role"], isi, stamp))
                db.execute("DELETE FROM messages")
                db.executemany("INSERT INTO messages(role,content,stamp) VALUES (?,?,?)", bersih)
                result = len(bersih)
            elif op == "journal_add":
                day = tanggal(args.get("hari"))
                teks = text(args.get("teks"), 4000)
                stamp = time.time() * 1000
                row = db.execute("SELECT id FROM journals WHERE day=?", (day,)).fetchone()
                if row:
                    db.execute("UPDATE journals SET text=?, stamp=? WHERE id=?", (teks, stamp, row["id"]))
                    result = row["id"]
                else:
                    result = db.execute("INSERT INTO journals(day,text,stamp) VALUES (?,?,?)", (day, teks, stamp)).lastrowid
                self.trim(db, "journals", 120)
            elif op == "journal_edit":
                ident, teks = args.get("id"), text(args.get("teks"), 4000)
                if type(ident) is not int:
                    raise ValueError("Jurnal tidak valid")
                result = db.execute("UPDATE journals SET text=?, stamp=? WHERE id=?",
                                    (teks, time.time() * 1000, ident)).rowcount > 0
            elif op == "journal_delete":
                ident = args.get("id")
                if type(ident) is not int:
                    raise ValueError("Jurnal tidak valid")
                result = db.execute("DELETE FROM journals WHERE id=?", (ident,)).rowcount > 0
            elif op == "keepsake_save":
                nama = text(args.get("nama", "Kenangan"), 80)
                data = args.get("data")
                if not isinstance(data, str) or len(data) > MAX_GAMBAR * 2:
                    raise ValueError("Gambar kenangan tidak valid")
                try:
                    isi = base64.b64decode(data, validate=True)
                except Exception:
                    raise ValueError("Gambar kenangan tidak valid")
                if len(isi) > MAX_GAMBAR or not isi.startswith(PNG_MAGIC):
                    raise ValueError("Hanya PNG maksimal 4 MB yang diizinkan")
                folder = Path(self.path).parent / "kenangan"
                try:
                    folder.mkdir(parents=True, exist_ok=True)
                    stamp = time.time() * 1000
                    file = f"{int(stamp)}-{secrets.token_hex(3)}.png"
                    (folder / file).write_bytes(isi)
                except OSError as error:
                    raise sqlite3.OperationalError("Folder kenangan tidak tersedia") from error
                result = db.execute("INSERT INTO keepsakes(name,file,size,stamp) VALUES (?,?,?,?)",
                                    (nama, file, len(isi), stamp)).lastrowid
                lama = [dict(r) for r in db.execute("SELECT * FROM keepsakes ORDER BY id DESC LIMIT -1 OFFSET ?",
                                                   (MAX_KENANGAN,))]
                for row in lama:
                    try:
                        (folder / row["file"]).unlink(missing_ok=True)
                    except OSError:
                        pass
                    db.execute("DELETE FROM keepsakes WHERE id=?", (row["id"],))
            elif op == "keepsake_list":
                result = self.keepsakes(db)
            elif op == "keepsake_delete":
                ident = args.get("id")
                if type(ident) is not int:
                    raise ValueError("Kenangan tidak valid")
                row = db.execute("SELECT * FROM keepsakes WHERE id=?", (ident,)).fetchone()
                if not row:
                    result = False
                else:
                    try:
                        (Path(self.path).parent / "kenangan" / row["file"]).unlink(missing_ok=True)
                    except OSError:
                        pass
                    db.execute("DELETE FROM keepsakes WHERE id=?", (ident,))
                    result = True
            elif op == "permissions":
                if type(args.get("agent")) is not bool or type(args.get("proaktif")) is not bool:
                    raise ValueError("Izin tidak valid")
                self.setting(db, "izin", {"agent": args["agent"], "proaktif": args["proaktif"]})
                if not args["agent"]:
                    db.execute("UPDATE tasks SET status='belum_selesai',evaluation=? WHERE status='berjalan'",
                               (json.dumps({"status": "belum_selesai", "catatan": "Izin agent dicabut"}),))
            elif op == "activity":
                if args.get("jenis") not in ("sesi", "proaktif"):
                    raise ValueError("Jenis aktivitas tidak diizinkan")
                self.activity(db, args["jenis"], text(args.get("teks"), 500))
            elif op == "search":
                query = text(args.get("query"), 200).casefold()
                result = {"fakta": [r[0] for r in db.execute("SELECT text FROM facts") if query in r[0].casefold()][:10],
                          "pengalaman": [r[0] for r in db.execute("SELECT text FROM summaries ORDER BY id DESC") if query in r[0].casefold()][:5]}
            elif op == "profile":
                result = self.profile(db)
            elif op in ("task_start", "task_action", "task_finish"):
                if not self.snapshot(db)["izin"]["agent"]:
                    raise ValueError("Mode agent belum diizinkan")
                if op == "task_start":
                    goal, plan = text(args.get("tujuan"), 300), args.get("langkah")
                    if not isinstance(plan, list) or not 1 <= len(plan) <= 6:
                        raise ValueError("Rencana harus memiliki 1 sampai 6 langkah")
                    plan = [text(p, 300) for p in plan]
                    result = db.execute("INSERT INTO tasks(goal,plan,status,evaluation) VALUES (?,?,'berjalan','')", (goal, json.dumps(plan, ensure_ascii=False))).lastrowid
                else:
                    task = args.get("id")
                    if type(task) is not int or not db.execute("SELECT 1 FROM tasks WHERE id=? AND status='berjalan'", (task,)).fetchone():
                        raise ValueError("Tugas aktif tidak ditemukan")
                    if op == "task_action":
                        tool = text(args.get("tool"), 60)
                        if type(args.get("sukses")) is not bool:
                            raise ValueError("Hasil tindakan tidak valid")
                        db.execute("INSERT INTO actions(task,tool,success,result) VALUES (?,?,?,?)", (task, tool, args["sukses"], text(args.get("hasil"), 2000)))
                        self.activity(db, "tool", tool + (": berhasil" if args["sukses"] else ": gagal/ditolak"))
                    else:
                        actions = [dict(r) for r in db.execute("SELECT tool,success,result FROM actions WHERE task=? ORDER BY id", (task,))]
                        if type(args.get("terhenti", False)) is not bool:
                            raise ValueError("Status tugas tidak valid")
                        status = "ditinjau" if not args.get("terhenti", False) and actions and all(a["success"] for a in actions) else "belum_selesai"
                        result = {"status": status, "tindakan": actions, "catatan": "Keberhasilan tool bukan bukti semua tujuan tercapai; tinjau hasil terhadap rencana."}
                        db.execute("UPDATE tasks SET status=?,evaluation=? WHERE id=?", (status, json.dumps(result, ensure_ascii=False), task))
            elif op in ("kb_tambah", "kb_hapus", "agent_task_create", "agent_task_cancel",
                        "agent_task_delete", "agent_task_klaim", "agent_task_selesai"):
                if not self.snapshot(db)["izin"]["agent"]:
                    raise ValueError("Mode agent belum diizinkan")
                if op == "kb_tambah":
                    judul, isi = text(args.get("judul"), 120), dokumen(args.get("teks"), 20000)
                    now = time.time() * 1000
                    ident = db.execute("INSERT INTO kb_docs(title,content,created,updated) VALUES (?,?,?,?)",
                                       (judul, isi, now, now)).lastrowid
                    chunks = potong_dokumen(isi)
                    db.executemany("INSERT INTO kb_chunks(doc_id,idx,text) VALUES (?,?,?)",
                                   [(ident, i, c) for i, c in enumerate(chunks)])
                    lama = [r["id"] for r in db.execute("SELECT id FROM kb_docs ORDER BY updated DESC, id DESC LIMIT -1 OFFSET 200")]
                    for doc_id in lama:
                        db.execute("DELETE FROM kb_chunks WHERE doc_id=?", (doc_id,))
                        db.execute("DELETE FROM kb_docs WHERE id=?", (doc_id,))
                    result = {"id": ident, "chunks": len(chunks)}
                elif op == "kb_hapus":
                    ident = args.get("id")
                    if type(ident) is not int:
                        raise ValueError("ID dokumen tidak valid")
                    db.execute("DELETE FROM kb_chunks WHERE doc_id=?", (ident,))
                    result = db.execute("DELETE FROM kb_docs WHERE id=?", (ident,)).rowcount > 0
                elif op == "agent_task_create":
                    judul = text(args.get("judul"), 120)
                    deskripsi = dokumen(args.get("deskripsi", ""), 2000) if args.get("deskripsi") not in (None, "") else ""
                    jenis = args.get("jenis", "sekali")
                    if jenis not in ("sekali", "terjadwal", "berulang"):
                        raise ValueError("Jenis tugas harus sekali, terjadwal, atau berulang")
                    now = time.time() * 1000
                    interval = None
                    if jenis == "terjadwal":
                        waktu = args.get("waktu")
                        if isinstance(waktu, str):
                            try:
                                waktu = datetime.fromisoformat(waktu.replace("Z", "+00:00")).timestamp() * 1000
                            except ValueError:
                                raise ValueError("Waktu tugas terjadwal tidak valid")
                        if type(waktu) not in (int, float) or waktu <= 0:
                            raise ValueError("Waktu tugas terjadwal tidak valid")
                        run_at, next_run = float(waktu), float(waktu)
                    elif jenis == "berulang":
                        interval = args.get("intervalMenit", args.get("interval_menit"))
                        if type(interval) is not int or not 1 <= interval <= 10080:
                            raise ValueError("Interval tugas harus 1–10080 menit")
                        run_at = now + interval * 60000
                        next_run = run_at
                    else:
                        run_at, next_run = now, now
                    ident = db.execute(
                        "INSERT INTO agent_tasks(title,description,kind,run_at,interval_minutes,status,next_run,last_run,runs,result,error,created,updated) "
                        "VALUES (?,?,?,?,?,'menunggu',?,NULL,0,'','',?,?)",
                        (judul, deskripsi, jenis, run_at, interval, next_run, now, now)).lastrowid
                    for row in [dict(r) for r in db.execute("SELECT id,status FROM agent_tasks ORDER BY id DESC LIMIT -1 OFFSET 300")]:
                        if row["status"] in ("selesai", "gagal", "dibatalkan"):
                            db.execute("DELETE FROM agent_tasks WHERE id=?", (row["id"],))
                    result = ident
                elif op == "agent_task_cancel":
                    ident = args.get("id")
                    if type(ident) is not int:
                        raise ValueError("ID tugas tidak valid")
                    now = time.time() * 1000
                    result = db.execute("UPDATE agent_tasks SET status='dibatalkan', next_run=NULL, updated=? WHERE id=? AND status IN ('menunggu','berjalan')",
                                        (now, ident)).rowcount > 0
                elif op == "agent_task_delete":
                    ident = args.get("id")
                    if type(ident) is not int:
                        raise ValueError("ID tugas tidak valid")
                    result = db.execute("DELETE FROM agent_tasks WHERE id=?", (ident,)).rowcount > 0
                elif op == "agent_task_klaim":
                    ident = args.get("id")
                    if type(ident) is not int:
                        raise ValueError("ID tugas tidak valid")
                    now = time.time() * 1000
                    row = db.execute("SELECT * FROM agent_tasks WHERE id=? AND status='menunggu'", (ident,)).fetchone()
                    paksa = args.get("paksa") is True
                    if not row or (not paksa and (row["next_run"] is None or row["next_run"] > now + 1000)):
                        result = None
                    else:
                        ubah = db.execute("UPDATE agent_tasks SET status='berjalan', last_run=?, updated=?, error='' WHERE id=? AND status='menunggu'",
                                          (now, now, ident)).rowcount > 0
                        result = self.agent_task_satu(db, ident) if ubah else None
                else:
                    ident, sukses = args.get("id"), args.get("sukses")
                    if type(ident) is not int or type(sukses) is not bool:
                        raise ValueError("Hasil tugas tidak valid")
                    row = db.execute("SELECT * FROM agent_tasks WHERE id=?", (ident,)).fetchone()
                    if not row:
                        result = None
                    elif row["status"] == "dibatalkan":
                        result = self.agent_task_satu(db, ident)
                    else:
                        now = time.time() * 1000
                        hasil = dokumen(args.get("hasil", ""), 4000) if args.get("hasil") else ""
                        galat = dokumen(args.get("galat", ""), 1000) if args.get("galat") else ""
                        if row["kind"] == "berulang" and row["interval_minutes"]:
                            status, next_run = "menunggu", now + row["interval_minutes"] * 60000
                        else:
                            status, next_run = ("selesai" if sukses else "gagal"), None
                        db.execute(
                            "UPDATE agent_tasks SET status=?, next_run=?, last_run=?, runs=runs+1, result=?, error=?, updated=? WHERE id=?",
                            (status, next_run, now, hasil or row["result"], "" if sukses else galat, now, ident))
                        result = self.agent_task_satu(db, ident)
            elif op == "kb_daftar":
                result = [{"id": r["id"], "judul": r["title"], "ukuran": len(r["content"]), "waktu": r["updated"]}
                          for r in db.execute("SELECT id,title,content,updated FROM kb_docs ORDER BY updated DESC, id DESC LIMIT 200")]
            elif op == "kb_cari":
                kueri = text(args.get("kueri"), 200)
                tokens = token_kb(kueri)
                if not tokens:
                    raise ValueError("Kata kunci pencarian tidak valid")
                rows = db.execute(
                    "SELECT c.id AS cid, c.text AS potongan, d.id AS did, d.title AS judul "
                    "FROM kb_chunks c JOIN kb_docs d ON d.id=c.doc_id ORDER BY c.id DESC LIMIT 5000").fetchall()
                skor_rows = []
                for r in rows:
                    isi_low = r["potongan"].casefold()
                    judul_low = r["judul"].casefold()
                    skor = sum(isi_low.count(t) + judul_low.count(t) * 2 for t in tokens)
                    if not skor:
                        continue
                    posisi = min((isi_low.find(t) for t in tokens if t in isi_low), default=0)
                    awal = max(0, posisi - 100)
                    potongan = r["potongan"][awal:awal + 600]
                    if awal > 0:
                        potongan = "…" + potongan
                    if awal + 600 < len(r["potongan"]):
                        potongan += "…"
                    skor_rows.append((skor, r["did"], r["judul"], potongan))
                skor_rows.sort(key=lambda x: (-x[0], x[1]))
                result = {"kueri": kueri, "total": len(skor_rows),
                          "hasil": [{"id": did, "judul": judul, "potongan": potongan, "skor": skor}
                                    for skor, did, judul, potongan in skor_rows[:5]]}
            elif op == "agent_task_list":
                result = self.agent_tasks(db)
            elif op == "reset":
                self.replace(db, {"fakta": [], "riwayat": [], "preferensi": {}, "persona": DEFAULT_PERSONA, "pengalaman": [], "aktivitas": []})
                result = {"cadangan": cadangan}
            else:
                raise ValueError("Operasi tidak diizinkan")
            return {"state": self.snapshot(db), "result": result}


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def reply(self, status, data):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        if self.path != "/api/local" or not hmac.compare_digest(self.headers.get("X-Ringly-Token", "").encode("utf-8"), self.server.token.encode("utf-8")):
            return self.reply(403, {"error": "Akses ditolak"})
        if self.headers.get("Content-Type", "").split(";")[0] != "application/json":
            return self.reply(415, {"error": "Gunakan JSON"})
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= MAX_BODY:
                return self.reply(413, {"error": "Data terlalu besar"})
            data = json.loads(self.rfile.read(length))
            if not isinstance(data, dict):
                raise ValueError("Permintaan tidak valid")
            return self.reply(200, self.server.store.dispatch(data.get("op"), data.get("args", {})))
        except (ValueError, TypeError, KeyError):
            return self.reply(400, {"error": "Data tidak valid atau operasi tidak diizinkan"})
        except sqlite3.Error:
            return self.reply(503, {"error": "Database lokal tidak tersedia"})
        except Exception:
            return self.reply(500, {"error": "Tool live gagal dijalankan"})


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=8767)
    parser.add_argument("--db", default=str(Path(__file__).parent / "data" / "ringly.sqlite3"))
    args = parser.parse_args()
    token = os.environ.get("RINGLY_LOCAL_TOKEN", "")
    if not token:
        raise SystemExit("RINGLY_LOCAL_TOKEN wajib disetel oleh launcher")
    server = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    server.token = token
    server.store = Store(args.db)
    server.serve_forever()


if __name__ == "__main__":
    main()
