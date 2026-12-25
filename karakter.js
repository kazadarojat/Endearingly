// Karakter unggahan (3D: VRM/FBX/ZIP, Live2D: ZIP). Semua berkas dibaca dan disimpan
// di browser ini saja (IndexedDB); tidak ada yang dikirim ke server mana pun.

const KUNCI_AKTIF = 'karakterAktif';
const MB = 1024 * 1024;
export const BATAS = Object.freeze({berkas: 300 * MB, total: 700 * MB, jumlah: 3000});
const GAMBAR = /\.(png|jpe?g|webp|bmp|gif)$/i;
const PAKAI = {
  '3d': /\.(vrm|fbx|png|jpe?g|webp|bmp|gif)$/i,
  live2d: /\.(json|moc3|moc|png|jpe?g|webp)$/i,
};
const MIME = {png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', bmp: 'image/bmp', gif: 'image/gif', json: 'application/json'};
const ekstensi = nama => (/\.([a-z0-9]+)$/i.exec(nama)?.[1] || '').toLowerCase();
const namaDasar = p => p.split('/').pop();
const keBlob = (u8, nama) => new Blob([u8], {type: MIME[ekstensi(nama)] || 'application/octet-stream'});

/* ---------- ZIP ---------- */

function namaZip(byte, utf8) {
  try { return new TextDecoder('utf-8', {fatal: true}).decode(byte); } catch {}
  // ZIP lama dari Tiongkok/Jepang tidak memakai UTF-8
  for (const sandi of utf8 ? [] : ['gbk', 'shift_jis']) {
    try { return new TextDecoder(sandi, {fatal: true}).decode(byte); } catch {}
  }
  return new TextDecoder().decode(byte);
}

async function kembangkan(data, method, batas) {
  if (method === 0) return data.slice();
  const pembaca = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  const potongan = [];
  let total = 0;
  for (;;) {
    const {done, value} = await pembaca.read();
    if (done) break;
    total += value.length;
    if (total > batas) { await pembaca.cancel().catch(() => {}); throw new Error('Isi ZIP terlalu besar setelah dibuka.'); }
    potongan.push(value);
  }
  const hasil = new Uint8Array(total);
  let posisi = 0;
  for (const p of potongan) { hasil.set(p, posisi); posisi += p.length; }
  return hasil;
}

/** Membaca ZIP menjadi Map path → Uint8Array; hanya berkas yang cocok dengan `saring`. */
export async function bacaZip(u8, saring = /./) {
  const rusak = () => new Error('Berkas ZIP tidak valid atau terpotong.');
  if (u8.length < 22) throw rusak();
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let akhir = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 22 - 65535); i--) if (dv.getUint32(i, true) === 0x06054b50) { akhir = i; break; }
  if (akhir < 0) throw rusak();
  const jumlah = dv.getUint16(akhir + 10, true);
  let p = dv.getUint32(akhir + 16, true);
  if (jumlah === 0xffff || p === 0xffffffff) throw new Error('ZIP64 belum didukung; buat ulang ZIP dengan isi lebih kecil.');
  const hasil = new Map();
  let total = 0;
  for (let n = 0; n < jumlah; n++) {
    if (p + 46 > u8.length || dv.getUint32(p, true) !== 0x02014b50) throw rusak();
    const tanda = dv.getUint16(p + 8, true), method = dv.getUint16(p + 10, true), kecil = dv.getUint32(p + 20, true);
    const pNama = dv.getUint16(p + 28, true), lokal = dv.getUint32(p + 42, true);
    const nama = namaZip(u8.subarray(p + 46, p + 46 + pNama), !!(tanda & 0x800)).replace(/\\/g, '/');
    p += 46 + pNama + dv.getUint16(p + 30, true) + dv.getUint16(p + 32, true);
    if (nama.endsWith('/') || nama.startsWith('__MACOSX/') || namaDasar(nama).startsWith('._') || !saring.test(nama)) continue;
    if (nama.startsWith('/') || nama.split('/').includes('..')) throw new Error('Path di dalam ZIP tidak aman.');
    if (tanda & 1) throw new Error('ZIP berkata sandi tidak didukung.');
    if (method !== 0 && method !== 8) throw new Error('Kompresi ZIP ini tidak didukung; buat ulang sebagai ZIP biasa.');
    if (hasil.size >= BATAS.jumlah) throw new Error('Terlalu banyak berkas di dalam ZIP.');
    if (lokal + 30 > u8.length || dv.getUint32(lokal, true) !== 0x04034b50) throw rusak();
    const mulai = lokal + 30 + dv.getUint16(lokal + 26, true) + dv.getUint16(lokal + 28, true);
    if (mulai + kecil > u8.length) throw rusak();
    const isi = await kembangkan(u8.subarray(mulai, mulai + kecil), method, Math.min(BATAS.berkas, BATAS.total - total));
    total += isi.length;
    hasil.set(nama, isi);
  }
  return hasil;
}

/* ---------- pemeriksaan isi ---------- */

export function periksaVrm(u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (u8.length < 20 || dv.getUint32(0, true) !== 0x46546c67) throw new Error('Berkas VRM tidak valid.');
  let json;
  try { json = JSON.parse(new TextDecoder().decode(u8.subarray(20, 20 + dv.getUint32(12, true)))); } catch { throw new Error('Isi VRM rusak.'); }
  const e = json.extensions || {};
  if (!e.VRM && !e.VRMC_vrm) throw new Error('Berkas ini glTF biasa, bukan VRM (tidak ada data tulang karakter).');
  return e.VRMC_vrm?.meta?.name || e.VRM?.meta?.title || '';
}

export function periksaFbx(u8) {
  const awal = new TextDecoder('latin1').decode(u8.subarray(0, 4096));
  if (!awal.startsWith('Kaydara FBX Binary') && !/FBXHeaderExtension|; FBX/.test(awal)) throw new Error('Berkas FBX tidak valid.');
  const versi = awal.startsWith('Kaydara') ? new DataView(u8.buffer, u8.byteOffset, u8.byteLength).getUint32(23, true) : +(/FBXVersion:\s*(\d+)/.exec(awal)?.[1] || 7000);
  if (versi < 7000) throw new Error('FBX versi lama (' + versi + '). Ekspor ulang sebagai FBX 2011 atau lebih baru.');
}

const selesaikan = (dasar, rujukan) => {
  const hasil = [];
  for (const s of (dasar + rujukan).replace(/\\/g, '/').split('/')) { if (s === '..') hasil.pop(); else if (s && s !== '.') hasil.push(s); }
  return hasil.join('/');
};

/** Merapikan paket Live2D: rujukan dicocokkan dengan isi ZIP lalu diberi nama sederhana. */
export function rapikanLive2d(isi) {
  const daftar = [...isi.keys()];
  const utama = daftar.filter(n => /model3\.json$/i.test(n)).sort((a, b) => a.split('/').length - b.split('/').length || a.length - b.length)[0];
  if (!utama) {
    if (daftar.some(n => /\.moc$|model\.json$/i.test(n))) throw new Error('Model ini Cubism 2 (versi lama). Yang didukung Cubism 3 ke atas (.model3.json dan .moc3).');
    throw new Error('Tidak ada berkas .model3.json di dalam ZIP. Pakai folder "runtime" hasil ekspor Live2D.');
  }
  const dasar = utama.includes('/') ? utama.slice(0, utama.lastIndexOf('/') + 1) : '';
  const cari = r => {
    if (typeof r !== 'string' || !r) return null;
    const p = selesaikan(dasar, r), kecil = p.toLowerCase();
    if (isi.has(p)) return p;
    return daftar.find(n => n.toLowerCase() === kecil) || daftar.find(n => namaDasar(n).toLowerCase() === namaDasar(kecil)) || null;
  };
  let model;
  try { model = JSON.parse(new TextDecoder().decode(isi.get(utama)).replace(/^\uFEFF/, '')); } catch { throw new Error('Berkas .model3.json rusak.'); }
  const r = model.FileReferences || {}, baru = {}, berkas = new Map();
  const salin = (rujukan, nama) => { const p = cari(rujukan); if (!p) return null; berkas.set(nama, isi.get(p)); return nama; };
  if (!(baru.Moc = salin(r.Moc, 'model.moc3'))) throw new Error('Berkas .moc3 tidak ditemukan di dalam ZIP.');
  baru.Textures = (r.Textures || []).map((t, i) => {
    const nama = salin(t, `tekstur${i}.${ekstensi(String(t)) || 'png'}`);
    if (!nama) throw new Error('Tekstur Live2D tidak ditemukan: ' + namaDasar(String(t)));
    return nama;
  });
  if (!baru.Textures.length) throw new Error('Model Live2D ini tidak punya tekstur.');
  for (const [k, nama] of [['Physics', 'fisika.physics3.json'], ['Pose', 'pose.pose3.json']]) { const n = salin(r[k], nama); if (n) baru[k] = n; }
  const gerak = {};
  let no = 0;
  for (const [grup, isiGrup] of Object.entries(r.Motions || {})) {
    const ada = (Array.isArray(isiGrup) ? isiGrup : []).map(m => {
      const File = salin(m?.File, `gerak${no++}.motion3.json`);
      if (!File) return null;
      const {Sound, ...sisa} = m;
      return {...sisa, File};
    }).filter(Boolean);
    if (ada.length) gerak[grup] = ada;
  }
  if (Object.keys(gerak).length) baru.Motions = gerak;
  berkas.set('model.model3.json', new TextEncoder().encode(JSON.stringify({...model, FileReferences: baru})));
  return {utama: 'model.model3.json', berkas, nama: namaDasar(utama).replace(/\.?model3\.json$/i, '')};
}

/** Memeriksa File pilihan pengguna dan mengubahnya menjadi catatan karakter siap simpan. */
export async function siapkanKarakter(files, jenis) {
  const semua = [...(files || [])];
  if (!semua.length) throw new Error('Belum ada berkas yang dipilih.');
  const isi = new Map();
  let total = 0, asal = '';
  for (const f of semua) {
    if (f.size > BATAS.berkas) throw new Error(`${f.name} terlalu besar (maksimal ${BATAS.berkas / MB} MB).`);
    total += f.size;
    if (total > BATAS.total) throw new Error('Total berkas terlalu besar.');
    const ext = ekstensi(f.name);
    if (['rar', '7z'].includes(ext)) throw new Error('Arsip ' + ext.toUpperCase() + ' tidak didukung; ubah dulu menjadi ZIP.');
    if (ext === 'zip') {
      asal ||= f.name;
      for (const [n, d] of await bacaZip(new Uint8Array(await f.arrayBuffer()), PAKAI[jenis])) isi.set(n, d);
    } else if (PAKAI[jenis].test(f.name)) {
      if (!GAMBAR.test(f.name)) asal = f.name;
      isi.set(f.name, new Uint8Array(await f.arrayBuffer()));
    } else throw new Error('Jenis berkas tidak didukung: ' + f.name);
  }
  let hasil;
  if (jenis === 'live2d') hasil = {format: 'live2d', ...rapikanLive2d(isi)};
  else {
    const terbesar = ext => [...isi.keys()].filter(n => ekstensi(n) === ext).sort((a, b) => isi.get(b).length - isi.get(a).length)[0];
    const vrm = terbesar('vrm'), fbx = terbesar('fbx');
    if (vrm) {
      const judul = periksaVrm(isi.get(vrm));
      hasil = {format: 'vrm', utama: vrm, berkas: new Map([[vrm, isi.get(vrm)]]), nama: judul || namaDasar(vrm).replace(/\.vrm$/i, '')};
    } else if (fbx) {
      periksaFbx(isi.get(fbx));
      hasil = {format: 'fbx', utama: fbx, berkas: new Map([...isi].filter(([n]) => n === fbx || GAMBAR.test(n))), nama: namaDasar(fbx).replace(/\.fbx$/i, '')};
    } else throw new Error('Tidak ada berkas .vrm atau .fbx' + (asal ? ' di dalam ' + asal : '') + '.');
  }
  const berkas = {};
  let ukuran = 0;
  for (const [n, d] of hasil.berkas) { berkas[n] = keBlob(d, n); ukuran += d.length; }
  return {
    id: jenis + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    jenis, format: hasil.format, utama: hasil.utama, berkas, ukuran,
    nama: String(hasil.nama || asal || 'Karakter').trim().slice(0, 60) || 'Karakter', dibuat: Date.now(),
  };
}

/* ---------- penyimpanan ---------- */

function gudang() {
  return new Promise((ok, gagal) => {
    const r = indexedDB.open('ringly-karakter', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('karakter', {keyPath: 'id'});
    r.onsuccess = () => ok(r.result);
    r.onerror = () => gagal(r.error || new Error('Penyimpanan browser tidak tersedia.'));
  });
}
async function operasi(mode, kerja) {
  const db = await gudang();
  try {
    return await new Promise((ok, gagal) => {
      const tx = db.transaction('karakter', mode), r = kerja(tx.objectStore('karakter'));
      tx.oncomplete = () => ok(r.result);
      tx.onabort = tx.onerror = () => gagal(tx.error?.name === 'QuotaExceededError' ? new Error('Ruang penyimpanan browser tidak cukup.') : tx.error || new Error('Gagal menyimpan karakter.'));
    });
  } finally { db.close(); }
}
export const simpanKarakter = k => operasi('readwrite', s => s.put(k));
export const ambilKarakter = id => operasi('readonly', s => s.get(id));
export const daftarKarakter = async jenis => ((await operasi('readonly', s => s.getAll())) || []).filter(k => !jenis || k.jenis === jenis).sort((a, b) => a.dibuat - b.dibuat);

function bacaAktif() { try { return JSON.parse(localStorage.getItem(KUNCI_AKTIF)) || {}; } catch { return {}; } }
export const idAktif = jenis => bacaAktif()[jenis] || null;
export function aturAktif(jenis, id) { localStorage.setItem(KUNCI_AKTIF, JSON.stringify({...bacaAktif(), [jenis]: id || null})); }
export async function ambilAktif(jenis) {
  const id = idAktif(jenis);
  if (!id) return null;
  const k = await ambilKarakter(id);
  if (!k) aturAktif(jenis, null);
  return k || null;
}
export async function hapusKarakter(k) {
  await operasi('readwrite', s => s.delete(k.id));
  if (idAktif(k.jenis) === k.id) aturAktif(k.jenis, null);
}

/* ---------- panel ---------- */

/** `pakai(jenis)` memuat ulang mode dan mengembalikan pesan gagal atau null. */
export function pasangPanel({wadah, pakai, konfirmasi = t => confirm(t)}) {
  const el = (tag, isi = {}) => Object.assign(document.createElement(tag), isi);
  const status = el('p', {className: 'petunjuk-kecil'});
  status.setAttribute('role', 'status');
  const bagian = {};
  let sibuk = false;
  const kerja = async (teks, isi) => {
    if (sibuk) return;
    sibuk = true; status.textContent = teks;
    try { status.textContent = (await isi()) || ''; }
    catch (e) { status.textContent = 'Gagal: ' + e.message; }
    sibuk = false;
    await segarkan().catch(() => {});
  };
  const pilih = (jenis, k) => kerja('Memuat karakter…', async () => {
    aturAktif(jenis, k?.id);
    const pesan = await pakai(jenis);
    return pesan || `${k ? k.nama : 'Karakter bawaan'} dipakai.`;
  });
  const unggah = (jenis, files) => kerja('Membaca berkas…', async () => {
    const k = await siapkanKarakter(files, jenis);
    await simpanKarakter(k);
    try { await navigator.storage?.persist?.(); } catch {}
    aturAktif(jenis, k.id);
    status.textContent = 'Memuat ' + k.nama + '…';
    return (await pakai(jenis)) || `${k.nama} siap dipakai.`;
  });
  async function segarkan() {
    for (const [jenis, b] of Object.entries(bagian)) {
      const daftar = await daftarKarakter(jenis), aktif = idAktif(jenis);
      b.replaceChildren(...[null, ...daftar].map(k => {
        const baris = el('div', {className: 'karakter-baris'});
        const tombol = el('button', {type: 'button', textContent: k ? `${k.nama} · ${k.format === 'live2d' ? 'Live2D' : k.format.toUpperCase()} ${(k.ukuran / MB).toFixed(1)} MB` : 'Bawaan'});
        tombol.setAttribute('aria-pressed', String((k?.id || null) === aktif));
        tombol.onclick = () => pilih(jenis, k);
        baris.append(tombol);
        if (k) {
          const hapus = el('button', {type: 'button', textContent: 'Hapus', title: 'Hapus ' + k.nama + ' dari browser ini'});
          hapus.onclick = () => konfirmasi(`Hapus karakter "${k.nama}" dari browser ini?`) && kerja('Menghapus…', async () => {
            const dipakai = idAktif(jenis) === k.id;
            await hapusKarakter(k);
            return (dipakai && await pakai(jenis)) || k.nama + ' dihapus.';
          });
          baris.append(hapus);
        }
        return baris;
      }));
    }
  }
  const isi = [];
  for (const [jenis, judul, terima, petunjuk] of [
    ['3d', 'Karakter 3D', '.vrm,.fbx,.zip,.png,.jpg,.jpeg,.webp', 'VRM paling lengkap: ekspresi, bibir, dan pose. FBX bisa dipilih bersama gambar teksturnya, atau semuanya dalam satu ZIP.'],
    ['live2d', 'Karakter Live2D', '.zip', 'ZIP berisi .model3.json, .moc3, dan tekstur (Cubism 3 ke atas).'],
  ]) {
    const masukan = el('input', {type: 'file', accept: terima, multiple: jenis === '3d', hidden: true});
    masukan.onchange = () => { const f = [...masukan.files]; masukan.value = ''; if (f.length) unggah(jenis, f); };
    const tombol = el('button', {type: 'button', textContent: 'Unggah ' + judul.toLowerCase().replace('live2d', 'Live2D').replace('3d', '3D')});
    tombol.onclick = () => masukan.click();
    const kotak = el('div', {className: 'karakter-jenis'});
    kotak.ondragover = e => e.preventDefault();
    kotak.ondrop = e => { e.preventDefault(); if (e.dataTransfer?.files?.length) unggah(jenis, e.dataTransfer.files); };
    bagian[jenis] = el('div');
    kotak.append(el('strong', {textContent: judul}), bagian[jenis], tombol, masukan, el('p', {className: 'petunjuk-kecil', textContent: petunjuk}));
    isi.push(kotak);
  }
  wadah.replaceChildren(...isi, status, el('p', {className: 'petunjuk-kecil', textContent: 'Berkas hanya disimpan di browser ini. Pastikan lisensi karakternya mengizinkan kamu memakainya.'}));
  segarkan().catch(e => { status.textContent = 'Daftar karakter tidak bisa dibaca: ' + e.message; });
  return {segarkan, unggah};
}
