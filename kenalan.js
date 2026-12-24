// Pendaftaran orang untuk pengenalan wajah lokal (opsional, hanya di browser ini).
// Data berupa vektor ciri wajah, bukan gambar; tidak pernah dikirim ke cloud atau ikut ekspor memori.
export const KUNCI = 'ringly-kenalan-v1';
export const MAKS_ORANG = 20;
export const MAKS_TEMPLAT = 3;
export const AMBANG = 0.55;
export const SELISIH = 0.04;
const DIM_MIN = 64;
const DIM_MAKS = 2048;
const ORDE = 2;
const PENGALI = 25;
const MIN_NORMAL = 0.2;
const MAKS_NORMAL = 0.8;

function gudang() {
  return typeof localStorage === 'undefined' ? null : localStorage;
}

export function rapiNama(nama) {
  if (typeof nama !== 'string') return null;
  const bersih = nama.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!bersih || bersih.length > 30) return null;
  return bersih;
}

export function rapikanEmbedding(nilai) {
  if (!Array.isArray(nilai) || nilai.length < DIM_MIN || nilai.length > DIM_MAKS) return null;
  if (!nilai.every(v => typeof v === 'number' && Number.isFinite(v))) return null;
  return nilai.map(v => Math.round(v * 100000) / 100000);
}

// Rumus kemiripan mengikuti @vladmandic/human (MIT), src/face/match.ts.
export function kemiripan(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length || a.length < DIM_MIN) return 0;
  let jumlah = 0;
  for (let i = 0; i < a.length; i++) {
    const selisih = a[i] - b[i];
    jumlah += selisih * selisih;
  }
  const jarak = Math.round(100 * PENGALI * jumlah) / 100;
  if (jarak === 0) return 1;
  const akar = Math.sqrt(jarak);
  const normal = (1 - akar / 100 - MIN_NORMAL) / (MAKS_NORMAL - MIN_NORMAL);
  return Math.round(100 * Math.max(0, Math.min(1, normal))) / 100;
}

function bersihkanOrang(data) {
  const sumber = Array.isArray(data) ? data : Array.isArray(data?.orang) ? data.orang : [];
  const hasil = [];
  const namaTerpakai = new Set();
  for (const item of sumber) {
    if (hasil.length >= MAKS_ORANG) break;
    const nama = rapiNama(item?.nama);
    if (!nama || namaTerpakai.has(nama.toLowerCase())) continue;
    const templat = (Array.isArray(item?.templat) ? item.templat : [])
      .map(rapikanEmbedding).filter(Boolean).slice(-MAKS_TEMPLAT);
    if (!templat.length) continue;
    namaTerpakai.add(nama.toLowerCase());
    hasil.push({nama, templat});
  }
  return hasil;
}

export function muat() {
  try {
    const mentah = JSON.parse(gudang()?.getItem(KUNCI) || '{}');
    return bersihkanOrang(mentah);
  } catch { return []; }
}

export function simpan(daftar) {
  const g = gudang();
  if (!g) throw new Error('Penyimpanan browser tidak tersedia; data wajah tidak disimpan.');
  const bersih = bersihkanOrang(daftar);
  try {
    g.setItem(KUNCI, JSON.stringify({versi: 1, orang: bersih}));
  } catch {
    throw new Error('Gagal menyimpan data wajah di browser ini.');
  }
  return bersih;
}

export function hapusSemua() {
  const g = gudang();
  if (!g) throw new Error('Penyimpanan browser tidak tersedia; data wajah tidak bisa dihapus.');
  try {
    g.removeItem(KUNCI);
  } catch {
    throw new Error('Gagal menghapus data wajah di browser ini.');
  }
}

export function tambah(daftar, nama, embedding) {
  const hasil = bersihkanOrang(daftar);
  const namaRapi = rapiNama(nama);
  if (!namaRapi) throw new Error('Nama harus 1–30 karakter.');
  const ciri = rapikanEmbedding(embedding);
  if (!ciri) throw new Error('Ciri wajah tidak valid; coba tangkap ulang.');
  const kunci = namaRapi.toLowerCase();
  const i = hasil.findIndex(o => o.nama.toLowerCase() === kunci);
  if (i >= 0) {
    const templat = [...hasil[i].templat, ciri].slice(-MAKS_TEMPLAT);
    hasil[i] = {nama: namaRapi, templat};
  } else {
    if (hasil.length >= MAKS_ORANG) throw new Error(`Maksimal ${MAKS_ORANG} orang yang didaftarkan.`);
    hasil.push({nama: namaRapi, templat: [ciri]});
  }
  return hasil;
}

export function hapus(daftar, nama) {
  const kunci = typeof nama === 'string' ? nama.trim().toLowerCase() : '';
  if (!kunci) return bersihkanOrang(daftar);
  return bersihkanOrang(daftar).filter(o => o.nama.toLowerCase() !== kunci);
}

export function cocokkan(embedding, daftar, opsi = {}) {
  const ciri = rapikanEmbedding(embedding);
  if (!ciri) return null;
  const ambang = typeof opsi.ambang === 'number' && Number.isFinite(opsi.ambang) ? opsi.ambang : AMBANG;
  const selisihMin = typeof opsi.selisih === 'number' && Number.isFinite(opsi.selisih) ? opsi.selisih : SELISIH;
  const skor = [];
  for (const orang of bersihkanOrang(daftar)) {
    let terbaik = 0;
    for (const templat of orang.templat) {
      if (templat.length !== ciri.length) continue;
      terbaik = Math.max(terbaik, kemiripan(ciri, templat));
    }
    if (terbaik > 0) skor.push({nama: orang.nama, skor: terbaik});
  }
  if (!skor.length) return null;
  skor.sort((a, b) => b.skor - a.skor);
  const [pertama, kedua] = skor;
  if (pertama.skor < ambang) return null;
  if (kedua && pertama.skor - kedua.skor < selisihMin) return null;
  return {nama: pertama.nama, skor: pertama.skor};
}
