/* Kamus ucapan lokal untuk Ringly.
   Gagasan paritas dari OpenAmika (MIT, MekaHime Inc.) tentang koreksi STT dan pembersihan teks TTS;
   ditulis ulang secara independen tanpa menyalin kamus, prompt, atau aset proyek tersebut.
   Modul murni; tanpa jaringan, DOM, atau kamera. Aturan bawaan kosong. */

export const KUNCI_UCAPAN = 'ringly-ucapan-v1';
export const BAWAAN_UCAPAN = Object.freeze({
  aktif: true,
  aturanStt: Object.freeze([]),
  aturanTts: Object.freeze([]),
  jagaKapital: Object.freeze([]),
});

const MAKS_ATURAN = 60, MAKS_FRASA = 80, MAKS_KAPITAL = 30, MAKS_KATA_KAPITAL = 24;

function teksBersih(nilai, maks) {
  return String(nilai ?? '')
    .normalize('NFKC')
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maks);
}

function kunciAturan(dari) {
  return dari.toLocaleLowerCase();
}

function bersihkanDaftarAturan(nilai) {
  const sumber = Array.isArray(nilai) ? nilai : [];
  const keluar = [], terpakai = new Set();
  for (const baris of sumber) {
    if (!baris || typeof baris !== 'object') continue;
    const dari = teksBersih(baris.dari, MAKS_FRASA);
    const ke = teksBersih(baris.ke, MAKS_FRASA);
    if (!dari || !ke) continue;
    if (dari.toLocaleLowerCase() === ke.toLocaleLowerCase()) continue;
    const kunci = kunciAturan(dari);
    if (terpakai.has(kunci)) continue;
    terpakai.add(kunci);
    keluar.push({dari, ke});
    if (keluar.length >= MAKS_ATURAN) break;
  }
  return keluar;
}

function bersihkanKapital(nilai) {
  const mentah = Array.isArray(nilai) ? nilai : (typeof nilai === 'string' ? nilai.split(/[\n,;]+/) : []);
  const keluar = [], terpakai = new Set();
  for (const item of mentah) {
    const kata = teksBersih(item, MAKS_KATA_KAPITAL);
    if (!kata) continue;
    const kunci = kata.toLocaleLowerCase();
    if (terpakai.has(kunci)) continue;
    terpakai.add(kunci);
    keluar.push(kata);
    if (keluar.length >= MAKS_KAPITAL) break;
  }
  return keluar;
}

/** Membaca aturan baris "dari = ke" atau "dari => ke"; abaikan baris kosong dan komentar #. */
export function parseAturan(teks) {
  const keluar = [];
  for (const mentah of String(teks ?? '').split(/\r?\n/)) {
    const baris = mentah.trim();
    if (!baris || baris.startsWith('#')) continue;
    const cocok = baris.match(/^(.+?)\s*(?:=>|=)\s*(.+?)$/);
    if (!cocok) continue;
    const dari = teksBersih(cocok[1], MAKS_FRASA);
    const ke = teksBersih(cocok[2], MAKS_FRASA);
    if (dari && ke) keluar.push({dari, ke});
  }
  return bersihkanDaftarAturan(keluar);
}

/** Menulis aturan kembali sebagai teks baris "dari = ke". */
export function tulisAturan(daftar) {
  return bersihkanDaftarAturan(daftar).map(a => a.dari + ' = ' + a.ke).join('\n');
}

export function bersihkanKamus(nilai) {
  const o = nilai && typeof nilai === 'object' ? nilai : {};
  return {
    aktif: o.aktif !== false,
    aturanStt: bersihkanDaftarAturan(o.aturanStt),
    aturanTts: bersihkanDaftarAturan(o.aturanTts),
    jagaKapital: bersihkanKapital(o.jagaKapital),
  };
}

export function muatKamus(penyimpanan) {
  try {
    const gudang = penyimpanan ?? globalThis.localStorage;
    const mentah = gudang?.getItem?.(KUNCI_UCAPAN);
    if (!mentah) return bersihkanKamus(null);
    return bersihkanKamus(JSON.parse(mentah));
  } catch {
    return bersihkanKamus(null);
  }
}

export function simpanKamus(nilai, penyimpanan) {
  const bersih = bersihkanKamus(nilai);
  try {
    const gudang = penyimpanan ?? globalThis.localStorage;
    gudang?.setItem?.(KUNCI_UCAPAN, JSON.stringify(bersih));
  } catch {}
  return bersih;
}

function polaRegex(dari) {
  const bagian = dari.split(' ').filter(Boolean).map(teks => teks.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!bagian.length) return null;
  const awal = /^[\p{L}\p{N}]/u.test(dari) ? '(?<![\\p{L}\\p{N}])' : '';
  const akhir = /[\p{L}\p{N}]$/u.test(dari) ? '(?![\\p{L}\\p{N}])' : '';
  return {sumber: awal + bagian.join('\\s+') + akhir, kunci: kunciAturan(dari)};
}

/** Mengganti kata sekali jalan berdasarkan aturan; aturan terpanjang lebih dulu; tanpa ekspansi $. */
export function gantiKata(teks, aturan) {
  const asli = String(teks ?? '');
  const daftar = bersihkanDaftarAturan(aturan);
  if (!daftar.length || !asli) return asli;
  const peta = new Map();
  for (const a of daftar) peta.set(kunciAturan(a.dari), a.ke);
  const pola = daftar
    .map(a => ({dari: a.dari, ...polaRegex(a.dari)}))
    .filter(p => p.sumber)
    .sort((a, b) => b.dari.length - a.dari.length);
  if (!pola.length) return asli;
  try {
    const re = new RegExp(pola.map(p => p.sumber).join('|'), 'giu');
    return asli.replace(re, cocok => {
      const kunci = cocok.toLocaleLowerCase().replace(/\s+/g, ' ');
      return peta.get(kunci) ?? cocok;
    });
  } catch {
    return asli;
  }
}

const AKRONIM = new Set([
  'API', 'URL', 'URI', 'HTML', 'CSS', 'JS', 'JSON', 'XML', 'HTTP', 'HTTPS', 'SQL', 'LLM', 'AI', 'UI', 'UX', 'ID',
  'TTS', 'STT', 'ASR', 'OCR', 'GPU', 'CPU', 'RAM', 'ROM', 'USB', 'WIFI', 'LAN', 'IP', 'DNS', 'SSD', 'HDD',
  'PDF', 'PNG', 'JPG', 'JPEG', 'WEBP', 'GIF', 'SVG', 'MP3', 'MP4', 'WAV', 'OGG', 'ZIP', 'RAR', 'CSV', 'TXT', 'DOC', 'DOCX',
  'CCTV', 'SIM', 'ATM', 'NIK', 'NPWP', 'BPJS', 'QRIS', 'GPS', 'VPN', 'SSH', 'OTP', 'PIN', 'PLN', 'PDAM', 'BUMN', 'UMKM',
  'PNS', 'TNI', 'POLRI', 'NKRI', 'WHO', 'UN', 'ASEAN', 'FIFA', 'UEFA', 'NBA', 'CEO', 'CTO', 'HRD', 'PT', 'CV', 'RI',
  'OK', 'TV', 'AC', 'PC', 'HP', 'SMS', 'MMS', 'OTW', 'LOL', 'ASAP', 'FYI', 'CMIIW', 'IMO', 'TBH',
]);

function titikKalimat(cocok, posisi, semua) {
  const kiri = semua.slice(0, posisi).split(/\s/).pop() || '';
  const kanan = ((semua.slice(posisi + 1).match(/^[^\s]*/) || [''])[0]).replace(/[.,!?;:]+$/, '');
  const gabung = kiri + '.' + kanan;
  if (/:\/\/|@|^www\./i.test(gabung)) return '.';
  if (/^[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+$/u.test(gabung) && !/\p{Lu}/u.test(kanan)) return '.';
  return '. ';
}

function rapikanTanda(teks) {
  return teks
    .replace(/(\d)\s*[–—]\s*(\d)/g, '$1-$2')
    .replace(/[–—]/g, ', ')
    .replace(/\u2026+/g, '.')
    .replace(/\.{3,}/g, '.')
    .replace(/[，、]/g, ', ')
    .replace(/。/g, '. ')
    .replace(/[！]/g, '! ')
    .replace(/[？]/g, '? ')
    .replace(/[；：]/g, ': ')
    .replace(/\s+,/g, ',')
    .replace(/,\s*,+/g, ',')
    .replace(/,{2,}/g, ',')
    .replace(/,\s*\./g, '.')
    .replace(/([.!?])(?:\s*[.!?])+/g, '$1')
    .replace(/,(\s*[.!?])/g, '$1')
    .replace(/,\s*([.!?])/g, '$1')
    .replace(/,+/g, ',')
    .replace(/,\s*(?=[^\d\s])/g, ', ')
    .replace(/([!?;:])(?=[\p{L}\p{N}])/gu, '$1 ')
    .replace(/\.(?=[\p{L}])/gu, titikKalimat)
    .replace(/\s+/g, ' ')
    .replace(/^[\s,;:]+/, '')
    .replace(/[\s,;:]+$/, '')
    .trim();
}

/** Pembersihan teks yang akan diucapkan TTS: tanda baca, elipsis, pisahan, dan kapital berteriak. */
export function rapikanSuara(teks, jagaKapital = []) {
  const asli = String(teks ?? '');
  if (!asli) return asli;
  const tetap = new Set(AKRONIM);
  for (const kata of bersihkanKapital(jagaKapital)) {
    if (kata === kata.toUpperCase()) tetap.add(kata);
  }
  let hasil = rapikanTanda(asli);
  hasil = hasil.replace(/(?<![\p{L}\p{N}])(\p{Lu}{3,})(?![\p{L}\p{N}])/gu, (cocok, mulai) => {
    if (tetap.has(cocok)) return cocok;
    if (/\d/.test(cocok)) return cocok;
    return cocok.toLocaleLowerCase('id-ID');
  });
  hasil = hasil.replace(/\s+/g, ' ').replace(/^[\s,;:]+/, '').replace(/[\s,;:]+$/, '').trim();
  return hasil;
}

/** Koreksi transkrip mikrofon sebelum diproses, ditampilkan, atau disimpan ke riwayat. */
export function untukOtak(teks, setelan) {
  const asli = String(teks ?? '');
  const s = bersihkanKamus(setelan);
  if (!s.aktif || !s.aturanStt.length) return asli;
  return gantiKata(asli, s.aturanStt);
}

/** Menyiapkan teks untuk TTS saja; tidak mengubah tampilan obrolan atau riwayat. */
export function untukSuara(teks, setelan) {
  const asli = String(teks ?? '');
  const s = bersihkanKamus(setelan);
  if (!s.aktif) return asli;
  const diganti = s.aturanTts.length ? gantiKata(asli, s.aturanTts) : asli;
  return rapikanSuara(diganti, s.jagaKapital);
}
