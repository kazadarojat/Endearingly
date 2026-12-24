// Izin data Ringly: memisahkan izin mengambil data, mengirim ke cloud, dan menyimpan di lokal.
// Izin tindakan (agent/proaktif) tetap berada di memori SQLite dan diperiksa agent.js.
export const BAWAAN = {kamera: true, mikrofon: true, simpan: true, cloudTeks: true, cloudKamera: false, kenali: false};
export const KUNCI = 'ringly-izin-data-v1';

function gudang() {
  return typeof localStorage === 'undefined' ? null : localStorage;
}

function bersihkan(nilai) {
  return Object.fromEntries(Object.entries(nilai || {}).filter(([k, v]) => k in BAWAAN && typeof v === 'boolean'));
}

export function baca() {
  try { return {...BAWAAN, ...bersihkan(JSON.parse(gudang()?.getItem(KUNCI) || '{}'))}; }
  catch { return {...BAWAAN}; }
}

let izin = baca();

export function muatUlang() {
  izin = baca();
  return semua();
}

export function semua() {
  return {...izin};
}

export function boleh(kunci) {
  return !!izin[kunci];
}

// Matriks sumber × tujuan:
// sumber: kamera | mikrofon | teks
// tujuan: ambil | cloud | simpan | tindakan
export function matriks(i, sumber, tujuan) {
  if (tujuan === 'simpan') return !!i.simpan;
  if (tujuan === 'tindakan') return false; // izin agent/proaktif ada di memori lokal, bukan di sini
  if (tujuan === 'ambil') {
    if (sumber === 'kamera') return !!i.kamera;
    if (sumber === 'mikrofon') return !!i.mikrofon;
    if (sumber === 'teks') return true; // mengetik adalah tindakan sadar pengguna
    return false;
  }
  if (tujuan === 'cloud') {
    if (sumber === 'kamera') return !!i.kamera && !!i.cloudKamera;
    if (sumber === 'mikrofon') return !!i.mikrofon && !!i.cloudTeks;
    if (sumber === 'teks') return !!i.cloudTeks;
    return false;
  }
  return false;
}

export function periksa(sumber, tujuan) {
  return matriks(izin, sumber, tujuan);
}

export function ubah(perubahan) {
  izin = {...izin, ...bersihkan(perubahan)};
  try { gudang()?.setItem(KUNCI, JSON.stringify(izin)); } catch {}
  return semua();
}
