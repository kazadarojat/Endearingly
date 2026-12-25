// Perintah pintas percakapan lokal. Modul murni: tanpa jaringan, penyimpanan,
// tool OS, atau evaluasi kode. Perintah risiko otonom ditolak secara eksplisit.

export const ALIAS = Object.freeze({
  bantuan: Object.freeze(['bantuan', 'help', '?']),
  baru: Object.freeze(['baru', 'new', 'reset', 'restart']),
  henti: Object.freeze(['henti', 'stop', 'berhenti']),
  ulang: Object.freeze(['ulang', 'retry', 'tulisulang']),
  putar: Object.freeze(['putar', 'replay']),
  persona: Object.freeze(['persona', 'personality', 'gaya']),
  peran: Object.freeze(['peran', 'role']),
  bahasa: Object.freeze(['bahasa', 'language']),
  model: Object.freeze(['model', 'otak']),
  keterampilan: Object.freeze(['keterampilan', 'skills', 'skill']),
  ingat: Object.freeze(['ingat', 'remember']),
  kedekatan: Object.freeze(['kedekatan', 'closeness']),
});

export const PERINTAH = Object.freeze([
  Object.freeze({nama: 'bantuan', argumen: '', ringkas: 'Daftar perintah pintas lokal'}),
  Object.freeze({nama: 'baru', argumen: '', ringkas: 'Mulai percakapan baru; hapus riwayat chat saja dengan konfirmasi'}),
  Object.freeze({nama: 'henti', argumen: '', ringkas: 'Hentikan jawaban atau suara yang sedang berjalan'}),
  Object.freeze({nama: 'ulang', argumen: '', ringkas: 'Tulis ulang balasan terakhir'}),
  Object.freeze({nama: 'putar', argumen: '', ringkas: 'Putar ulang kalimat terakhir tanpa memanggil otak'}),
  Object.freeze({nama: 'persona', argumen: '[gaya]', ringkas: 'Lihat atau ganti template gaya'}),
  Object.freeze({nama: 'peran', argumen: '[teks|hapus]', ringkas: 'Lihat, atur, atau hapus peran sementara'}),
  Object.freeze({nama: 'bahasa', argumen: '[kode]', ringkas: 'Lihat atau atur bahasa balasan'}),
  Object.freeze({nama: 'model', argumen: '[nama]', ringkas: 'Lihat model aktif atau ganti nama model penyedia aktif'}),
  Object.freeze({nama: 'keterampilan', argumen: '', ringkas: 'Lihat kemampuan lokal dan template gaya'}),
  Object.freeze({nama: 'ingat', argumen: '<catatan>', ringkas: 'Simpan satu catatan ke memori lokal'}),
  Object.freeze({nama: 'kedekatan', argumen: '', ringkas: 'Lihat kedekatan simulasi dari statistik lokal'}),
]);

export const DITOLAK = Object.freeze({
  yolo: 'Mode otonom penuh tidak disediakan di Ringly.',
  goal: 'Mode tujuan otonom tidak disediakan di Ringly.',
  cowork: 'Mode kolaborasi multi-agent tidak disediakan di Ringly.',
  plan: 'Mode rencana khusus agent tidak disediakan di chat.',
  read: 'Mode baca-saja agent tidak disediakan di chat.',
  edit: 'Mode edit otomatis tidak disediakan di Ringly.',
  sub: 'Langganan pesan bot IM tidak tersedia.',
  unsub: 'Langganan pesan bot IM tidak tersedia.',
  id: 'ID sesi hanya untuk bot IM dan tidak tersedia di sini.',
});

const POLA = /^\/([A-Za-z0-9?_-]+)(?:[ \t\r\n]+([\s\S]*))?$/;
const BATAS_ARG = 800;

function argumenAman(nilai) {
  return String(nilai || '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .trim()
    .slice(0, BATAS_ARG);
}

export function parse(masukan) {
  if (typeof masukan !== 'string') return {jenis: 'teks', teks: ''};
  const teks = masukan.trim();
  if (!teks.startsWith('/')) return {jenis: 'teks', teks};
  const cocok = POLA.exec(teks);
  if (!cocok) return {jenis: 'teks', teks};
  const kunci = cocok[1].toLowerCase();
  const arg = argumenAman(cocok[2] || '');
  if (Object.hasOwn(DITOLAK, kunci)) {
    return {jenis: 'ditolak', nama: kunci, arg, alasan: DITOLAK[kunci], mentah: teks};
  }
  for (const [nama, daftar] of Object.entries(ALIAS)) {
    if (daftar.includes(kunci)) return {jenis: 'perintah', nama, arg, mentah: teks};
  }
  return {jenis: 'tidakDikenal', nama: kunci, arg, mentah: teks};
}

export function teksBantuan() {
  const baris = ['Perintah pintas lokal (tanpa tool OS; izin dan data tidak berubah):'];
  for (const p of PERINTAH) {
    const pakai = '/' + p.nama + (p.argumen ? ' ' + p.argumen : '');
    baris.push(pakai + ' — ' + p.ringkas);
  }
  baris.push('Tool otonom/terminal/IM di Live Agent tidak diaktifkan secara bawaan; pilih Live Agent dan aktifkan izin Agent untuk memakainya. Ketik /keterampilan untuk ringkasan.');
  return baris.join('\n');
}

export function teksKeterampilan({templat = [], kartu = null} = {}) {
  const gaya = Array.isArray(templat)
    ? templat.map(t => {
      if (!t || typeof t !== 'object') return '';
      const id = String(t.id || '').replace(/[^a-z0-9_-]/gi, '').slice(0, 24);
      const nama = String(t.nama || '').replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 40);
      return id && nama ? id + ' (' + nama + ')' : '';
    }).filter(Boolean).join(', ')
    : '';
  const baris = [
    'Kemampuan Ringly (Live Talk lokal; Live Agent opsional dengan izin dan persetujuan):',
    '- Gaya percakapan: ' + (gaya || 'Ringly bawaan') + '. Pakai /persona <id> atau /peran <teks>.',
  ];
  if (typeof kartu === 'string' && kartu.trim()) {
    baris.push('- Kartu karakter aktif: ' + kartu.replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 60) + ' (data tidak tepercaya).');
  }
  baris.push(
    '- Ingatan lokal SQLite: /ingat <catatan>, catatan/preferensi/pengalaman di panel Yang Ringly ingat; jurnal dan kenangan opt-in.',
    '- Agent & MCP: hanya di Live Agent dengan izin Agent aktif dan setiap rencana/tindakan perlu persetujuan; MCP mati secara bawaan.',
    '- Live Agent: kelompok jaringan, pengetahuan, tugas, berkas, media, jembatan, terminal, desktop, dan browser; kelompok berisiko mati bawaan. Jembatan IM/eksternal perlu URL yang kamu isi sendiri dan bukan koneksi otomatis.',
    '- Pusat tugas: tugas sekali, terjadwal, dan berulang; penjadwal opt-in hanya berjalan selama aplikasi terbuka dan tetap meminta persetujuan.',
    '- Kamera, mikrofon, layar: izin terpisah dan opt-in; baca layar hanya satu bingkai per klik dan tidak menyimpan gambar.',
    '- Suara: TTS lokal/opsional dan STT lokal/opsional; audio mentah tidak disimpan.',
  );
  return baris.join('\n');
}
