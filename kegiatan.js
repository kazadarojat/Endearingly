// Kegiatan kecil sepenuhnya offline: kartu renungan, harapan, dan pujian dari jurnal.
export const CATATAN_KARTU = 'Kartu renungan acak untuk refleksi diri, bukan ramalan, bukan perjudian, dan bukan nasihat medis atau keuangan.';
export const CATATAN_HARAPAN = 'Harapan acak untuk menyemangati hari; bukan ramalan atau janji.';
export const CATATAN_PUJIAN = 'Pujian ini dihasilkan lokal dari jurnalmu; tidak dikirim ke mana pun, bukan penilaian medis, dan bukan diagnosis.';

export const KARTU = [
  {id: 'fajar', judul: 'Fajar', teks: 'Hari baru tidak menuntut semuanya selesai sekaligus.', ajakan: 'Pilih satu langkah kecil yang bisa kamu rawat hari ini.'},
  {id: 'jendela', judul: 'Jendela', teks: 'Ada jeda kecil antara peristiwa dan cara kita menanggapinya.', ajakan: 'Beri dirimu satu tarikan napas sebelum menjawab.'},
  {id: 'ombak', judul: 'Ombak', teks: 'Perasaan datang dan pergi; kamu tidak harus menyelesaikannya dalam sekali waktu.', ajakan: 'Catat satu hal yang sedang terasa berat, lalu satu hal yang masih bisa kamu kendalikan.'},
  {id: 'benang', judul: 'Benang', teks: 'Hal-hal besar sering tersusun dari kebiasaan kecil yang berulang.', ajakan: 'Rawat satu kebiasaan kecil yang membuatmu merasa lebih tenang.'},
  {id: 'lonceng', judul: 'Lonceng', teks: 'Berhenti sejenak bukan berarti tertinggal.', ajakan: 'Ambil istirahat singkat tanpa merasa harus mengisi waktunya.'},
  {id: 'taman', judul: 'Taman', teks: 'Tidak semua yang tumbuh terlihat setiap hari.', ajakan: 'Kenali satu kemajuan kecil yang belum sempat kamu hargai.'},
  {id: 'bintang', judul: 'Bintang', teks: 'Arah yang jelas lebih membantu daripada terang yang menyilaukan.', ajakan: 'Tentukan satu hal yang paling ingin kamu selesaikan besok.'},
  {id: 'jembatan', judul: 'Jembatan', teks: 'Kamu tidak perlu melintasi semuanya sendirian.', ajakan: 'Pertimbangkan bantuan atau teman ngobrol yang aman untuk kamu hubungi.'},
];

export const HARAPAN = [
  'Semoga hari ini ada jeda yang cukup untukmu bernapas.',
  'Semoga satu hal kecil berjalan lebih mudah dari yang kamu duga.',
  'Semoga kamu menemukan alasan kecil untuk tersenyum hari ini.',
  'Semoga energi yang kamu keluarkan hari ini terasa layak dan dihargai.',
  'Semoga kamu tetap lembut kepada diri sendiri saat segalanya terasa lambat.',
  'Semoga ada obrolan hangat atau waktu tenang yang menemanimu nanti.',
  'Semoga hal yang membuatmu cemas hari ini terasa sedikit lebih ringan setelah diceritakan.',
  'Semoga malam ini kamu bisa beristirahat tanpa merasa menuntut terlalu banyak dari diri sendiri.',
];

export const PUJIAN = [
  'Kamu sudah melakukan hal baik dengan merawat harimu dan mencatatnya.',
  'Terima kasih sudah meluangkan waktu untuk memperhatikan dirimu.',
  'Merawat diri lewat catatan kecil adalah langkah yang pantas dihargai.',
  'Kamu tidak harus sempurna untuk tetap layak mendapat apresiasi.',
  'Terus menjaga ruang untuk dirimu sendiri adalah usaha yang berarti.',
];

function rapikan(teks, batas) {
  const s = typeof teks === 'string' ? teks.trim().replace(/\s+/g, ' ') : '';
  if (s.length <= batas) return s;
  return s.slice(0, Math.max(0, batas - 1)).trimEnd() + '…';
}

export function pilihanAcak(daftar, acak = Math.random) {
  if (!Array.isArray(daftar) || !daftar.length) throw new Error('Daftar pilihan kosong');
  const nilai = typeof acak === 'function' ? Number(acak()) : 0;
  const r = Number.isFinite(nilai) ? Math.min(Math.max(nilai, 0), 0.999999999) : 0;
  return daftar[Math.floor(r * daftar.length)];
}

export function tarikTarot(acak = Math.random) {
  const k = pilihanAcak(KARTU, acak);
  return {jenis: 'kartu-renungan', id: k.id, judul: k.judul, teks: k.teks, ajakan: k.ajakan,
    sumber: 'lokal', catatan: CATATAN_KARTU};
}

export function tarikHarapan(acak = Math.random) {
  const teks = pilihanAcak(HARAPAN, acak);
  return {jenis: 'harapan', judul: 'Harapan kecil', teks, sumber: 'lokal', catatan: CATATAN_HARAPAN};
}

export function pujianDariJurnal(jurnal = [], acak = Math.random) {
  const daftar = (Array.isArray(jurnal) ? jurnal : []).map(j => ({...j, teks: rapikan(j?.teks, 400)}))
    .filter(j => j.teks);
  if (!daftar.length) {
    return {jenis: 'pujian', judul: 'Pujian kecil', teks: pilihanAcak(PUJIAN, acak), sumber: 'umum',
      catatan: CATATAN_PUJIAN};
  }
  const entri = pilihanAcak(daftar, acak);
  const kalimat = entri.teks.split(/(?<=[.!?])\s+/)[0] || entri.teks;
  const kutipan = rapikan(kalimat, 140);
  const pujian = pilihanAcak(PUJIAN, acak);
  return {jenis: 'pujian', judul: 'Pujian dari jurnal', teks: pujian + ' Kamu sempat menulis: "' + kutipan + '"',
    kutipan, hari: entri.hari || null, sumber: 'jurnal', catatan: CATATAN_PUJIAN};
}
