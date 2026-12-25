// Jurnal lokal: ringkasan harian deterministik tanpa model atau jaringan.
export const MAKS_TEKS = 4000;
export const CATATAN = 'Catatan: ringkasan disusun lokal tanpa memanggil model; kamera dan suara mentah tidak disimpan. Ringkasan ini bukan diagnosis, bukan fakta permanen, dan bisa kamu sunting atau hapus.';

const LABEL_AKTIVITAS = {obrolan: 'obrolan', sesi: 'sesi', proaktif: 'sapaan proaktif', tool: 'tindakan alat'};

function rapikan(teks, batas) {
  const s = typeof teks === 'string' ? teks.trim().replace(/\s+/g, ' ') : '';
  if (s.length <= batas) return s;
  return s.slice(0, Math.max(0, batas - 1)).trimEnd() + '…';
}

function duaDigit(n) { return String(n).padStart(2, '0'); }

export function tanggalHari(waktu = Date.now()) {
  const d = waktu instanceof Date ? waktu : new Date(waktu);
  if (Number.isNaN(d.getTime())) throw new Error('Waktu tidak valid');
  return d.getFullYear() + '-' + duaDigit(d.getMonth() + 1) + '-' + duaDigit(d.getDate());
}

export function hariValid(hari) {
  if (typeof hari !== 'string') return false;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(hari);
  if (!m) return false;
  const tahun = Number(m[1]), bulan = Number(m[2]), tanggal = Number(m[3]);
  if (tahun < 1000 || bulan < 1 || bulan > 12 || tanggal < 1 || tanggal > 31) return false;
  const d = new Date(0);
  d.setUTCFullYear(tahun, bulan - 1, tanggal);
  d.setUTCHours(0, 0, 0, 0);
  return d.getUTCFullYear() === tahun && d.getUTCMonth() === bulan - 1 && d.getUTCDate() === tanggal;
}

export function hariSama(waktu, hari) {
  if (!waktu || !hariValid(hari)) return false;
  try { return tanggalHari(waktu) === hari; } catch { return false; }
}

export function ringkasLokal({hari, sekarang = Date.now(), faktaInfo = [], pengalamanInfo = [], aktivitas = [], riwayat = []} = {}) {
  const tanggal = hari ?? tanggalHari(sekarang);
  if (!hariValid(tanggal)) throw new Error('Tanggal jurnal tidak valid');
  const diHari = x => !!x && hariSama(x.waktu, tanggal);
  const pesan = Array.isArray(riwayat) ? riwayat.filter(diHari) : [];
  const pengguna = pesan.filter(x => x.role === 'user');
  const balasan = pesan.filter(x => x.role === 'assistant');
  const topik = [...new Set(pengguna.map(x => rapikan(x.content, 120)).filter(Boolean))].slice(0, 3);
  const fakta = (Array.isArray(faktaInfo) ? faktaInfo.filter(diHari) : [])
    .map(x => rapikan(x.teks, 140)).filter(Boolean).slice(0, 6);
  const pengalaman = (Array.isArray(pengalamanInfo) ? pengalamanInfo.filter(diHari) : [])
    .map(x => rapikan(x.teks, 160)).filter(Boolean).slice(0, 4);
  const hitung = new Map();
  for (const a of Array.isArray(aktivitas) ? aktivitas : []) {
    if (!diHari(a)) continue;
    const jenis = typeof a.jenis === 'string' && a.jenis.trim() ? a.jenis.trim().slice(0, 30) : 'lain';
    hitung.set(jenis, (hitung.get(jenis) || 0) + 1);
  }
  const urutan = [...Object.keys(LABEL_AKTIVITAS), ...[...hitung.keys()].filter(k => !(k in LABEL_AKTIVITAS)).sort()];
  const aktivitasTeks = urutan.filter(k => hitung.get(k)).map(k => hitung.get(k) + ' ' + (LABEL_AKTIVITAS[k] || k));

  const bagian = ['Jurnal ' + tanggal + '.'];
  if (pesan.length) {
    let baris = 'Percakapan: ' + pesan.length + ' pesan tercatat (' + pengguna.length + ' dari pengguna, ' + balasan.length + ' balasan Ringly).';
    if (topik.length) baris += ' Topik pengguna: ' + topik.map(t => '"' + t + '"').join(', ') + '.';
    bagian.push(baris);
  }
  if (fakta.length) bagian.push('Fakta baru yang tersimpan: ' + fakta.join('; ') + '.');
  if (pengalaman.length) bagian.push('Ringkasan pengalaman: ' + pengalaman.join('; ') + '.');
  if (aktivitasTeks.length) bagian.push('Aktivitas: ' + aktivitasTeks.join(', ') + '.');
  if (bagian.length === 1) bagian.push('Belum ada percakapan, fakta, pengalaman, atau aktivitas tercatat untuk hari ini. Kamu tetap bisa menulis atau menyunting jurnal ini.');
  bagian.push(CATATAN);

  let teks = bagian.join('\n\n');
  if (teks.length > MAKS_TEKS) teks = teks.slice(0, MAKS_TEKS - 1) + '…';
  return teks;
}

export function ringkasDariKeadaan(keadaan = {}, {hari, sekarang = Date.now()} = {}) {
  const s = keadaan && typeof keadaan === 'object' ? keadaan : {};
  return ringkasLokal({hari: hari ?? tanggalHari(sekarang), sekarang, faktaInfo: s.faktaInfo,
    pengalamanInfo: s.pengalamanInfo, aktivitas: s.aktivitas, riwayat: s.riwayat});
}
