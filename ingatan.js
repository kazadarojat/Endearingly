// Ingatan Ringly: catatan tentang pengguna dan riwayat obrolan, tersimpan di browser ini.
// Bisa diekspor ke file JSON dan diimpor kembali.
const KUNCI = 'ingatan1';
const VERSI = 1;
const JENIS = 'ringly-memori';
const BATAS_FAKTA = 40;
const BATAS_PESAN = 60;
const BATAS_RIWAYAT_KONTEKS = 12;
const BATAS_PANJANG_FAKTA = 200;

let data = kosong();
function kosong() { return {versi: VERSI, fakta: [], riwayat: []}; }

function rapikanFakta(daftar) {
  const hasil = [];
  for (const f of daftar) {
    if (typeof f !== 'string') continue;
    const teks = f.replace(/\s+/g, ' ').trim().slice(0, BATAS_PANJANG_FAKTA);
    if (teks && !hasil.some(x => x.toLowerCase() === teks.toLowerCase())) hasil.push(teks);
  }
  return hasil.slice(-BATAS_FAKTA);
}

function rapikanPesan(daftar) {
  return daftar
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .map(m => ({role: m.role, content: m.content.trim(), waktu: typeof m.waktu === 'number' ? m.waktu : Date.now()}))
    .slice(-BATAS_PESAN);
}

function simpanKe() {
  try { localStorage.setItem(KUNCI, JSON.stringify(data)); } catch {}
}

export function muat() {
  try {
    const j = JSON.parse(localStorage.getItem(KUNCI) || 'null');
    if (j && Array.isArray(j.fakta) && Array.isArray(j.riwayat)) {
      data = {versi: VERSI, fakta: rapikanFakta(j.fakta), riwayat: rapikanPesan(j.riwayat)};
    } else data = kosong();
  } catch { data = kosong(); }
  return data;
}

export const fakta = () => [...data.fakta];
export const jumlah = () => ({fakta: data.fakta.length, pesan: data.riwayat.length});

// riwayat terakhir untuk konteks model
export function riwayat() {
  return data.riwayat.slice(-BATAS_RIWAYAT_KONTEKS).map(({role, content}) => ({role, content}));
}

export function catatPesan(role, content) {
  if ((role !== 'user' && role !== 'assistant') || typeof content !== 'string' || !content.trim()) return;
  data.riwayat.push({role, content: content.trim(), waktu: Date.now()});
  if (data.riwayat.length > BATAS_PESAN) data.riwayat = data.riwayat.slice(-BATAS_PESAN);
  simpanKe();
}

export function tambahFakta(teks) {
  if (typeof teks !== 'string') return false;
  const bersih = teks.replace(/\s+/g, ' ').trim().slice(0, BATAS_PANJANG_FAKTA);
  if (!bersih) return false;
  if (data.fakta.some(f => f.toLowerCase() === bersih.toLowerCase())) return false;
  data.fakta.push(bersih);
  if (data.fakta.length > BATAS_FAKTA) data.fakta = data.fakta.slice(-BATAS_FAKTA);
  simpanKe();
  return true;
}

export function hapusFakta(i) {
  if (i < 0 || i >= data.fakta.length) return false;
  data.fakta.splice(i, 1);
  simpanKe();
  return true;
}

export function bersihkan() {
  data = kosong();
  simpanKe();
}

// teks konteks yang disisipkan ke prompt sistem
export function konteks() {
  if (!data.fakta.length) return '';
  return 'Hal yang sudah kamu ingat tentang pengguna: ' + data.fakta.join('; ') + '. Pakai kalau relevan, jangan dibacakan seperti daftar.';
}

export function ekspor() {
  return JSON.stringify({
    aplikasi: 'Endearingly',
    jenis: JENIS,
    versi: VERSI,
    diekspor: new Date().toISOString(),
    fakta: data.fakta,
    riwayat: data.riwayat,
  }, null, 2);
}

// Mengganti seluruh memori dengan isi file ekspor. Melempar Error kalau file tidak valid.
export function impor(teks) {
  let j;
  try { j = JSON.parse(teks); } catch { throw new Error('file bukan JSON yang valid'); }
  if (!j || j.jenis !== JENIS || !Array.isArray(j.fakta) || !Array.isArray(j.riwayat)) throw new Error('bukan file memori Ringly');
  const baru = {versi: VERSI, fakta: rapikanFakta(j.fakta), riwayat: rapikanPesan(j.riwayat)};
  if (!baru.fakta.length && !baru.riwayat.length) throw new Error('memori di file kosong');
  data = baru;
  simpanKe();
  return {fakta: data.fakta.length, pesan: data.riwayat.length};
}
