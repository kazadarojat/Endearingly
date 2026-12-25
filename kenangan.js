// Kenang-kenangan: validasi tangkapan kanvas PNG untuk disimpan lokal dengan persetujuan.
export const MAKS_BYTE = 4 * 1024 * 1024;
export const MAKS_NAMA = 80;
export const AWALAN_PNG = 'data:image/png;base64,';
const MAGIC_PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const POLA_BASE64 = /^[A-Za-z0-9+/]*={0,2}$/;

const duaDigit = n => String(n).padStart(2, '0');

export function formatUkuran(bytes) {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return Math.round(bytes) + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

export function ukuranBase64(base64) {
  if (typeof base64 !== 'string' || !base64.length || base64.length % 4 !== 0 || !POLA_BASE64.test(base64)) {
    throw new Error('Data gambar bukan base64 yang valid');
  }
  const pad = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  const ukuran = (base64.length * 3) / 4 - pad;
  if (!Number.isInteger(ukuran) || ukuran <= 0) throw new Error('Data gambar bukan base64 yang valid');
  return ukuran;
}

export function pisahkanDataUrl(dataUrl) {
  if (typeof dataUrl !== 'string') throw new Error('Data gambar tidak valid');
  const teks = dataUrl.trim();
  if (!teks.startsWith(AWALAN_PNG)) throw new Error('Hanya gambar PNG yang didukung');
  const base64 = teks.slice(AWALAN_PNG.length);
  if (!base64) throw new Error('Data gambar kosong');
  if (base64.length > MAKS_BYTE * 2) throw new Error('Gambar terlalu besar (maksimal 4 MB)');
  const ukuran = ukuranBase64(base64);
  if (ukuran > MAKS_BYTE) throw new Error('Gambar terlalu besar (maksimal 4 MB)');
  let kepala;
  try { kepala = atob(base64.slice(0, 16)); } catch { throw new Error('Data gambar bukan base64 yang valid'); }
  if (kepala.length < MAGIC_PNG.length) throw new Error('Gambar PNG tidak lengkap');
  for (let i = 0; i < MAGIC_PNG.length; i++) {
    if (kepala.charCodeAt(i) !== MAGIC_PNG[i]) throw new Error('Isi gambar bukan PNG yang valid');
  }
  return {base64, ukuran};
}

export function namaKenangan(teks, sekarang = Date.now()) {
  const nama = typeof teks === 'string' ? teks.trim().replace(/\s+/g, ' ') : '';
  if (nama.length > MAKS_NAMA) throw new Error('Nama kenangan terlalu panjang (maksimal 80 karakter)');
  if (nama) return nama;
  const d = sekarang instanceof Date ? sekarang : new Date(sekarang);
  const waktu = Number.isNaN(d.getTime()) ? new Date() : d;
  return 'Kenangan ' + waktu.getFullYear() + '-' + duaDigit(waktu.getMonth() + 1) + '-' + duaDigit(waktu.getDate()) +
    ' ' + duaDigit(waktu.getHours()) + '.' + duaDigit(waktu.getMinutes());
}

export function tangkapKanvas(canvas) {
  if (!canvas || typeof canvas.toDataURL !== 'function' || !(canvas.width > 0) || !(canvas.height > 0)) {
    throw new Error('Kanvas karakter belum siap');
  }
  let dataUrl;
  try { dataUrl = canvas.toDataURL('image/png'); }
  catch (e) { throw new Error('Gagal mengambil tangkapan kanvas: ' + (e?.message || e)); }
  return pisahkanDataUrl(dataUrl);
}

export function siapkanDariKanvas(canvas, {nama = '', sekarang = Date.now()} = {}) {
  const namaAman = namaKenangan(nama, sekarang);
  const {base64, ukuran} = tangkapKanvas(canvas);
  return {nama: namaAman, base64, ukuran};
}
