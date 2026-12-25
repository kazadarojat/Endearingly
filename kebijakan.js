// Izin data Ringly: memisahkan izin mengambil data, mengirim ke cloud, dan menyimpan di lokal.
// Izin tindakan (agent/proaktif) tetap berada di memori SQLite dan diperiksa agent.js.
// layar/cloudLayar dan cloudSuara sengaja mati secara bawaan: baca layar dan kirim audio mentah
// ke cloud harus opt-in eksplisit per pengguna.
export const BAWAAN = {kamera: true, mikrofon: true, simpan: true, cloudTeks: true, cloudSuara: false, cloudKamera: false, kenali: false, layar: false, cloudLayar: false};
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
// sumber: kamera | mikrofon | teks | layar
// tujuan: ambil | cloud | simpan | tindakan
export function matriks(i, sumber, tujuan) {
  if (tujuan === 'simpan') return !!i.simpan;
  if (tujuan === 'tindakan') return false; // izin agent/proaktif ada di memori lokal, bukan di sini
  if (tujuan === 'ambil') {
    if (sumber === 'kamera') return !!i.kamera;
    if (sumber === 'mikrofon') return !!i.mikrofon;
    if (sumber === 'teks') return true; // mengetik adalah tindakan sadar pengguna
    if (sumber === 'layar') return !!i.layar;
    return false;
  }
  if (tujuan === 'cloud') {
    if (sumber === 'kamera') return !!i.kamera && !!i.cloudKamera;
    if (sumber === 'mikrofon') return !!i.mikrofon && !!i.cloudTeks && !!i.cloudSuara;
    if (sumber === 'teks') return !!i.cloudTeks;
    if (sumber === 'layar') return !!i.layar && !!i.cloudLayar;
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
