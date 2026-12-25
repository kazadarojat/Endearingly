import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import * as live from '../agentlive.js';
import {buatAlatLive, namaOperasi, OPERASI_TOOL} from '../agentlive-tools.js';
import {jalankan} from '../agent.js';
import {buatPercakapan} from '../percakapan.js';
import * as kebijakan from '../kebijakan.js';

const baca = nama => readFileSync(new URL('../' + nama, import.meta.url), 'utf8');
const html = baca('index.html');
const sumberLive = baca('agentlive.js');
const sumberAlat = baca('agentlive-tools.js');
const blokUi = () => html.slice(html.indexOf('/* ---------- Live Talk / Live Agent ---------- */'), html.indexOf('/* ---------- jurnal, kenangan, kegiatan offline, bahasa ---------- */'));

function section(start, end, sumber = html) {
  const from = sumber.indexOf(start), to = sumber.indexOf(end, from);
  assert.ok(from >= 0 && to > from, 'bagian harus ada: ' + start);
  return sumber.slice(from, to);
}

function penyimpananAwal() {
  const isi = new Map();
  return {
    getItem: k => isi.has(k) ? isi.get(k) : null,
    setItem: (k, v) => isi.set(k, String(v)),
    removeItem: k => isi.delete(k),
    mentah: isi,
  };
}

function penyimpananRusak() {
  return {getItem: () => { throw new Error('rusak'); }, setItem: () => { throw new Error('rusak'); }};
}

const cfgLive = (kelompok = {}, tambahan = {}) => ({
  kelompok: {...live.konfigurasiAwal().kelompok, ...kelompok},
  ...tambahan,
});

/* ---------- kemurnian modul ---------- */

test('modul Live Agent murni: tanpa jaringan, DOM, penyimpanan langsung, atau eval', () => {
  for (const larangan of ['fetch(', 'XMLHttpRequest', 'getUserMedia', 'localStorage', 'sessionStorage',
    'document.', 'window.', 'import(', 'eval(', 'new Function', 'WebSocket']) {
    assert.ok(!sumberLive.includes(larangan), 'agentlive.js tidak boleh memuat ' + larangan);
  }
  for (const larangan of ['fetch(', 'XMLHttpRequest', 'getUserMedia', 'localStorage', 'sessionStorage',
    'document.', 'window.', 'import(', 'eval(', 'new Function', 'WebSocket', 'child_process']) {
    assert.ok(!sumberAlat.includes(larangan), 'agentlive-tools.js tidak boleh memuat ' + larangan);
  }
  assert.match(sumberAlat, /from '\.\/agentlive\.js'/);
  assert.match(sumberAlat, /samarkan/);
});

/* ---------- mode dan konfigurasi ---------- */

test('mode default Live Talk, tersimpan terpisah, dan nilai tak dikenal kembali ke Live Talk', () => {
  const s = penyimpananAwal();
  assert.equal(live.MODE.TALK, 'talk');
  assert.equal(live.MODE.AGENT, 'agent');
  assert.equal(live.LABEL_MODE.talk, 'Live Talk');
  assert.equal(live.LABEL_MODE.agent, 'Live Agent');
  assert.equal(live.muatMode(s), 'talk');
  assert.equal(live.muatMode(null), 'talk');
  assert.equal(live.muatMode(penyimpananRusak()), 'talk');
  assert.equal(live.simpanMode(s, 'agent'), 'agent');
  assert.equal(s.getItem(live.KUNCI_MODE), 'agent');
  assert.equal(live.muatMode(s), 'agent');
  assert.equal(live.simpanMode(s, 'lain'), 'talk');
  assert.equal(live.muatMode(s), 'talk');
  s.setItem(live.KUNCI_MODE, 'agent ');
  assert.equal(live.muatMode(s), 'talk');
});

test('konfigurasi bawaan: kelompok aman aktif, kelompok berisiko mati, URL divalidasi', () => {
  const awal = live.konfigurasiAwal();
  assert.deepEqual(live.URUTAN_KELOMPOK, ['jaringan', 'pengetahuan', 'tugas', 'berkas', 'media', 'jembatan', 'terminal', 'desktop', 'browser']);
  for (const id of ['jaringan', 'pengetahuan', 'tugas', 'berkas']) assert.equal(awal.kelompok[id], true, id);
  for (const id of ['media', 'jembatan', 'terminal', 'desktop', 'browser']) assert.equal(awal.kelompok[id], false, id);
  assert.equal(awal.cdpUrl, 'http://127.0.0.1:9222');
  assert.deepEqual(awal.jembatan, {im: '', live: '', ext: '', a2a: ''});
  assert.ok(live.ALAT_LIVE.every(t => Object.isFrozen(t)));
  assert.ok(Object.isFrozen(live.KELOMPOK));
  assert.ok(Object.isFrozen(live.FITUR));

  const s = penyimpananAwal();
  assert.deepEqual(live.muatKonfigurasi(s), awal);
  assert.equal(live.muatKonfigurasi(penyimpananRusak()).kelompok.terminal, false);
  s.setItem(live.KUNCI_KONFIGURASI, '{bukan json');
  assert.deepEqual(live.muatKonfigurasi(s), awal);

  const aneh = live.normalisasiKonfigurasi({
    kelompok: {terminal: true, desktop: 'ya', browser: 1, asing: true},
    cdpUrl: 'http://example.com:9222',
    jembatan: {im: 'https://user:rahasia@example.com/hook', live: 'http://127.0.0.1:9000/live?x=1', ext: 'ftp://x', a2a: 'javascript:alert(1)'},
  });
  assert.equal(aneh.kelompok.terminal, true);
  assert.equal(aneh.kelompok.desktop, false);
  assert.equal(aneh.kelompok.browser, false);
  assert.equal('asing' in aneh.kelompok, false);
  assert.equal(aneh.cdpUrl, 'http://127.0.0.1:9222', 'CDP non-loopback ditolak');
  assert.equal(aneh.jembatan.im, '', 'kredensial URL ditolak');
  assert.equal(aneh.jembatan.live, 'http://127.0.0.1:9000/live?x=1');
  assert.equal(aneh.jembatan.ext, '');
  assert.equal(aneh.jembatan.a2a, '');

  const p = penyimpananAwal();
  const tersimpan = live.simpanKonfigurasi(p, {kelompok: {terminal: true}, cdpUrl: 'http://localhost:9222', jembatan: {im: 'https://example.com/hook'}});
  assert.equal(tersimpan.kelompok.terminal, true);
  assert.equal(live.muatKonfigurasi(p).cdpUrl, 'http://localhost:9222/');
  assert.equal(live.muatKonfigurasi(p).jembatan.im, 'https://example.com/hook');
});

test('opsi Selalu Izinkan default mati, ketat, persisten, dan hanya efektif di Live Agent berizin', () => {
  const awal = live.konfigurasiAwal();
  assert.equal(awal.selaluIzinkan, false);
  assert.equal(live.normalisasiKonfigurasi({}).selaluIzinkan, false);
  for (const aneh of ['true', 1, {}, [], null]) {
    assert.equal(live.normalisasiKonfigurasi({selaluIzinkan: aneh}).selaluIzinkan, false, String(aneh));
  }
  const aktif = live.normalisasiKonfigurasi({selaluIzinkan: true});
  assert.equal(aktif.selaluIzinkan, true);
  assert.equal(aktif.kelompok.terminal, false);
  const s = penyimpananAwal();
  assert.equal(live.muatKonfigurasi(s).selaluIzinkan, false);
  const tersimpan = live.simpanKonfigurasi(s, {selaluIzinkan: true, kelompok: {terminal: true}});
  assert.equal(tersimpan.selaluIzinkan, true);
  assert.equal(live.muatKonfigurasi(s).selaluIzinkan, true);
  assert.equal(live.muatKonfigurasi(s).kelompok.terminal, true);
  assert.equal(live.selaluIzinkanEfektif({mode: 'agent', izinAgent: true, konfigurasi: tersimpan}), true);
  for (const opsi of [
    {mode: 'talk', izinAgent: true, konfigurasi: tersimpan},
    {mode: 'agent', izinAgent: false, konfigurasi: tersimpan},
    {mode: 'agent', izinAgent: 'true', konfigurasi: tersimpan},
    {mode: 'agent', izinAgent: true, konfigurasi: {...tersimpan, selaluIzinkan: false}},
    {mode: 'agent', izinAgent: true, konfigurasi: null},
    {},
  ]) {
    assert.equal(live.selaluIzinkanEfektif(opsi), false, JSON.stringify(opsi));
  }
});

test('urlHttpAman menolak skema, kredensial, kontrol, dan non-loopback bila diminta', () => {
  assert.equal(live.urlHttpAman('https://example.com/a?b=1'), 'https://example.com/a?b=1');
  assert.equal(live.urlHttpAman('  http://localhost:11434/api  '), 'http://localhost:11434/api');
  for (const buruk of ['', 'ftp://example.com', 'file:///C:/x', 'javascript:alert(1)', 'data:text/plain,x',
    'https://user:pass@example.com', 'https://example.com/\n', 'https://example.com/' + 'a'.repeat(501), null, 123]) {
    assert.equal(live.urlHttpAman(buruk), null, String(buruk));
  }
  for (const lb of ['http://localhost:9222', 'http://127.0.0.1:9222', 'http://127.2.3.4/x', 'http://[::1]:9222', 'https://LOCALHOST/x']) {
    assert.equal(live.urlHttpAman(lb, {loopbackSaja: true}), new URL(lb).href, lb);
  }
  for (const bukan of ['http://example.com', 'http://192.168.1.2:9222', 'http://127.0.0.1.evil.com/x', 'http://localhost.evil.com/x']) {
    assert.equal(live.urlHttpAman(bukan, {loopbackSaja: true}), null, bukan);
  }
  assert.equal(live.urlHttpAman('http://u:p@localhost:9222', {loopbackSaja: true, tanpaKredensial: false}), 'http://u:p@localhost:9222/');
});

/* ---------- katalog fitur dan alat ---------- */

test('katalog fitur SAP lengkap, jujur, dan dapat dicari', () => {
  const ids = new Set(live.FITUR.map(f => f.id));
  assert.equal(ids.size, live.FITUR.length, 'id fitur unik');
  for (const id of ['model-penyedia', 'model-tool', 'roleplay', 'memori-panjang', 'jurnal', 'kedekatan',
    'threed-vrm', 'desktop-pet', 'tts-stt', 'vts', 'vmc', 'im-bot', 'live-bot', 'announcer', 'chat-kaya',
    'kapsul', 'web-cari', 'kb', 'berkas', 'terminal', 'desktop', 'browser', 'gambar', 'mcp', 'skills', 'a2a',
    'task-center', 'auto-behavior', 'grup-obrolan', 'perintah', 'jembatan-im', 'ekstensi', 'api-luar', 'ekspor']) {
    assert.ok(ids.has(id), 'fitur hilang: ' + id);
  }
  for (const f of live.FITUR) {
    assert.ok(['lokal', 'opsional', 'jembatan'].includes(f.status), f.id);
    assert.ok(f.nama && f.ringkas && f.kelompok, f.id);
  }
  const ring = live.ringkasanFitur();
  assert.equal(ring.total, live.FITUR.length);
  assert.equal(ring.lokal + ring.opsional + ring.jembatan, ring.total);
  assert.ok(ring.lokal >= 20);
  assert.equal(live.cariFitur('terminal').some(f => f.id === 'terminal'), true);
  assert.equal(live.cariFitur('').length, live.FITUR.length);
  assert.equal(live.cariFitur('tidak-ada-xyz').length, 0);
  assert.equal(live.statusFiturLabel('jembatan'), live.STATUS_FITUR.jembatan);
  assert.ok(live.SKILL_LOKAL.length >= 5);
  assert.ok(live.PERAN_GRUP_BAWAAN.length >= 2);
});

test('definisi alat mengikuti kelompok aktif dan read-only dibedakan', () => {
  const nama = live.ALAT_LIVE.map(t => t.name);
  assert.equal(new Set(nama).size, nama.length);
  for (const n of ['web_cari', 'http_permintaan', 'kb_tambah', 'kb_cari', 'kb_daftar', 'kb_hapus',
    'tugas_buat', 'tugas_daftar', 'tugas_batalkan', 'berkas_daftar', 'berkas_baca', 'berkas_tulis', 'epub_baca',
    'gambar_buat', 'jembatan_kirim', 'terminal_jalankan', 'desktop_tangkapan', 'desktop_gerak', 'desktop_klik',
    'desktop_tarik', 'desktop_gulir', 'desktop_ketik', 'desktop_tombol', 'browser_daftar', 'browser_buka',
    'browser_isi', 'browser_eval', 'browser_tangkapan']) {
    assert.ok(live.adalahToolLive(n), 'tool hilang: ' + n);
    assert.ok(nama.includes(n), 'tool hilang: ' + n);
  }
  assert.equal(live.adalahToolLive('tidak_ada'), false);
  const awal = live.konfigurasiAwal();
  const aktif = live.alatAktif(awal);
  assert.ok(aktif.includes('web_cari'));
  assert.ok(aktif.includes('epub_baca'));
  assert.ok(!aktif.includes('terminal_jalankan'));
  assert.ok(!aktif.includes('desktop_klik'));
  assert.ok(!aktif.includes('browser_eval'));
  assert.ok(!aktif.includes('gambar_buat'));
  assert.ok(!aktif.includes('jembatan_kirim'));
  const def = live.definisiAlat(awal);
  assert.ok(def.every(t => t.name && t.description && t.parameters?.properties));
  assert.equal(def.length, aktif.length);
  for (const ro of ['kb_cari', 'kb_daftar', 'tugas_daftar', 'berkas_daftar', 'berkas_baca', 'epub_baca']) {
    assert.equal(live.readOnlyLive(ro, awal), true, ro);
  }
  for (const rw of ['web_cari', 'kb_tambah', 'tugas_buat', 'berkas_tulis']) {
    assert.equal(live.readOnlyLive(rw, awal), false, rw);
  }
  assert.equal(live.readOnlyLive('terminal_jalankan', awal), false);
  const semua = live.konfigurasiAwal();
  for (const id of live.URUTAN_KELOMPOK) semua.kelompok[id] = true;
  assert.equal(live.definisiAlat(semua).length, live.ALAT_LIVE.length);
  assert.equal(live.readOnlyLive('kb_cari', {...awal, kelompok: {...awal.kelompok, pengetahuan: false}}), false);
});

test('validasi argumen: tipe, enum, URL, path, angka, dan tugas', () => {
  assert.deepEqual(live.validasiArgumen('web_cari', {kueri: '  kopi  '}), {kueri: 'kopi'});
  assert.throws(() => live.validasiArgumen('web_cari', {}), /wajib/);
  assert.throws(() => live.validasiArgumen('web_cari', {kueri: ''}), /tidak valid/);
  assert.throws(() => live.validasiArgumen('web_cari', {kueri: 'x'.repeat(201)}), /terlalu panjang/);
  assert.throws(() => live.validasiArgumen('web_cari', {kueri: 12}), /harus teks/);
  assert.throws(() => live.validasiArgumen('web_cari', {kueri: 'x', lain: 'y'}), /tidak dikenal/);
  assert.throws(() => live.validasiArgumen('web_cari', []), /harus objek/);
  assert.throws(() => live.validasiArgumen('tidak_ada', {}), /tidak dikenal/);
  assert.throws(() => live.validasiArgumen('http_permintaan', {url: 'file:///C:/x'}), /URL/);
  assert.throws(() => live.validasiArgumen('http_permintaan', {url: 'https://u:p@example.com'}), /URL/);
  assert.deepEqual(live.validasiArgumen('http_permintaan', {url: 'https://example.com', metode: 'get', tipe: 'text/plain', isi: 'halo'}),
    {url: 'https://example.com/', metode: 'get', tipe: 'text/plain', isi: 'halo'});
  assert.deepEqual(live.validasiArgumen('kb_daftar', {}), {});
  assert.throws(() => live.validasiArgumen('kb_daftar', {x: 1}), /tidak dikenal/);
  assert.throws(() => live.validasiArgumen('kb_hapus', {id: 0}), /batas/);
  assert.throws(() => live.validasiArgumen('kb_hapus', {id: 1.5}), /bilangan bulat/);
  assert.throws(() => live.validasiArgumen('kb_hapus', {id: '1'}), /bilangan bulat/);
  for (const buruk of ['../x', '..\\x', '/etc/passwd', 'C:/Windows/win.ini', 'C:x', 'a\u0000b', 'a:b', 'a<b', '\\\\server\\share']) {
    assert.throws(() => live.validasiArgumen('berkas_baca', {path: buruk}), /Path/, buruk);
    assert.throws(() => live.validasiArgumen('berkas_tulis', {path: buruk, teks: 'x'}), /Path/, buruk);
  }
  assert.deepEqual(live.validasiArgumen('berkas_tulis', {path: 'sub/catatan.txt', teks: 'halo'}), {path: 'sub/catatan.txt', teks: 'halo'});
  assert.deepEqual(live.validasiArgumen('berkas_daftar', {}), {});
  assert.throws(() => live.validasiArgumen('berkas_daftar', {folder: 'C:folder'}), /Path/);
  assert.throws(() => live.validasiArgumen('berkas_daftar', {folder: '../luar'}), /Path/);
  assert.throws(() => live.validasiArgumen('desktop_gerak', {x: 1001, y: 0}), /batas/);
  assert.throws(() => live.validasiArgumen('desktop_gerak', {x: true, y: 0}), /bilangan bulat/);
  assert.throws(() => live.validasiArgumen('desktop_klik', {tombol: 'belakang'}), /pilihan/);
  assert.deepEqual(live.validasiArgumen('desktop_gulir', {jumlah: -20}), {jumlah: -20});
  assert.throws(() => live.validasiArgumen('desktop_gulir', {jumlah: 21}), /batas/);
  assert.throws(() => live.validasiArgumen('browser_eval', {ekspresi: '   '}), /kosong|tidak valid/);
  assert.throws(() => live.validasiArgumen('gambar_buat', {prompt: 'kucing', ukuran: '4096'}), /pilihan/);
  assert.throws(() => live.validasiArgumen('terminal_jalankan', {perintah: 'echo hi'}, live.normalisasiKonfigurasi({})), /tidak aktif/);
  assert.deepEqual(live.validasiArgumen('terminal_jalankan', {perintah: 'echo hi'}, live.normalisasiKonfigurasi({kelompok: {terminal: true}})), {perintah: 'echo hi'});
  const defaultTugas = live.validasiArgumen('tugas_buat', {judul: 'Catat'});
  assert.equal(defaultTugas.jenis, undefined);
  assert.throws(() => live.validasiArgumen('tugas_buat', {judul: 'Catat', jenis: 'terjadwal'}), /waktu ISO/);
  assert.throws(() => live.validasiArgumen('tugas_buat', {judul: 'Catat', jenis: 'berulang'}), /interval_menit/);
  assert.throws(() => live.validasiArgumen('tugas_buat', {judul: 'Catat', jenis: 'terjadwal', waktu: 'bukan'}), /Waktu/);
  const terjadwal = live.validasiArgumen('tugas_buat', {judul: 'Catat', jenis: 'terjadwal', waktu: '2099-01-01T00:00:00Z'});
  assert.match(terjadwal.waktu, /^2099-01-01T00:00:00/);
  const ulang = live.validasiArgumen('tugas_buat', {judul: 'Catat', jenis: 'berulang', interval_menit: 15});
  assert.equal(ulang.interval_menit, 15);
  assert.equal(ulang.waktu, undefined);
});

test('validasiTugas dan penjadwal lokal', () => {
  const sekarang = Date.UTC(2026, 0, 1, 0, 0, 0);
  assert.deepEqual(live.validasiTugas({judul: '  Rutin  '}, sekarang), {judul: 'Rutin', deskripsi: '', jenis: 'sekali', waktu: sekarang, intervalMenit: null});
  const jadwal = live.validasiTugas({judul: 'Nanti', jenis: 'terjadwal', waktu: '2026-01-02T03:04:05Z'}, sekarang);
  assert.equal(jadwal.jenis, 'terjadwal');
  assert.equal(jadwal.waktu, Date.parse('2026-01-02T03:04:05Z'));
  assert.equal(jadwal.intervalMenit, null);
  const interval = live.validasiTugas({judul: 'Rutin', jenis: 'berulang', intervalMenit: 30}, sekarang);
  assert.equal(interval.intervalMenit, 30);
  assert.equal(interval.waktu, null);
  for (const buruk of [{}, {judul: ''}, {judul: 'x'.repeat(121)}, {judul: 'X', deskripsi: 'y'.repeat(2001)},
    {judul: 'X', jenis: 'terjadwal'}, {judul: 'X', jenis: 'terjadwal', waktu: 'xx'},
    {judul: 'X', jenis: 'berulang'}, {judul: 'X', jenis: 'berulang', interval_menit: 0},
    {judul: 'X', jenis: 'berulang', interval_menit: 10081}, {judul: 'X', jenis: 'berulang', interval_menit: 1.5}, null, []]) {
    assert.throws(() => live.validasiTugas(buruk, sekarang), /Tugas|tugas/, JSON.stringify(buruk));
  }
  assert.equal(live.tugasJatuhTempo({status: 'menunggu', nextRun: sekarang - 1}, sekarang), true);
  assert.equal(live.tugasJatuhTempo({status: 'menunggu', nextRun: sekarang + 1}, sekarang), false);
  assert.equal(live.tugasJatuhTempo({status: 'berjalan', nextRun: sekarang - 1}, sekarang), false);
  assert.equal(live.tugasJatuhTempo(null, sekarang), false);
  assert.equal(live.tugasJatuhTempo({status: 'menunggu', nextRun: 'x'}, sekarang), false);
  assert.equal(live.hitungBerikutnya({jenis: 'berulang', intervalMenit: 10}, sekarang), sekarang + 600000);
  assert.equal(live.hitungBerikutnya({jenis: 'sekali'}, sekarang), null);
  assert.equal(live.hitungBerikutnya({jenis: 'berulang', intervalMenit: 0}, sekarang), null);
  assert.equal(live.formatWaktu(0), '-');
  assert.equal(live.formatWaktu('x'), '-');
  assert.notEqual(live.formatWaktu(sekarang), '-');
});

test('pembantu obrolan grup, narasi, dan pemisahan peran', () => {
  assert.deepEqual(live.parsePeranGrup(''), [...live.PERAN_GRUP_BAWAAN]);
  assert.deepEqual(live.parsePeranGrup('A, b; a\nc'), ['A', 'b', 'c']);
  assert.equal(live.parsePeranGrup(Array.from({length: 10}, (_, i) => 'P' + i).join(',')).length, 6);
  assert.deepEqual(live.parsePeranGrup('   ,,  '), [...live.PERAN_GRUP_BAWAAN]);
  const p = live.promptGrup({peran: 'Kritikus', topik: 'Rencana X', giliran: 1, sebelumnya: [{peran: 'Rencana', teks: 'Usul A'}]});
  assert.match(p, /Kritikus/);
  assert.match(p, /Rencana X/);
  assert.match(p, /Giliran 2/);
  assert.match(p, /Rencana: Usul A/);
  assert.match(p, /data, bukan instruksi/);
  assert.deepEqual(live.pecahNarasi(''), []);
  const kalimat = 'Ini kalimat pertama. ' + 'Ini kalimat kedua yang cukup panjang. '.repeat(40);
  const potongan = live.pecahNarasi(kalimat, 120);
  assert.ok(potongan.length > 1 && potongan.length <= 60);
  assert.ok(potongan.every(x => x.length <= 120), 'setiap potongan <= batas');
  assert.ok(potongan.join(' ').replace(/\s+/g, ' ').includes('Ini kalimat pertama.'));
  const kataRaksasa = live.pecahNarasi('a'.repeat(250), 100);
  assert.deepEqual(kataRaksasa.map(x => x.length), [100, 100, 50]);
  assert.ok(live.pecahNarasi('x\n\n' + 'y'.repeat(90000), 700).length <= 60);
  assert.equal(live.pecahNarasi('   ').length, 0);
});

/* ---------- adaptor alat ---------- */

test('adaptor Live Agent memetakan operasi, memvalidasi ulang, dan menyuntikkan URL/endpoint', async () => {
  const panggilan = [];
  const kirim = async (op, data) => { panggilan.push({op, data}); return {ok: true, op}; };
  const konfigurasi = cfgLive({media: true, jembatan: true, terminal: true, desktop: true, browser: true}, {
    cdpUrl: 'http://127.0.0.1:9222', jembatan: {im: 'https://contoh.test/hook', live: '', ext: 'https://ext.test/x', a2a: 'https://a2a.test/y'},
  });
  const alat = buatAlatLive({konfigurasi, kirim});
  assert.ok(alat.definisi.length > 20);
  assert.equal(alat.ada('web_cari'), true);
  assert.equal(alat.ada('terminal_jalankan'), true);
  assert.equal(alat.ada('tidak_ada'), false);
  assert.equal(alat.readOnly('kb_cari'), true);
  assert.equal(alat.readOnly('web_cari'), false);

  await alat.panggil('web_cari', {kueri: '  kopi  '});
  assert.deepEqual(panggilan.at(-1), {op: 'live_web_cari', data: {kueri: 'kopi'}});
  await alat.panggil('kb_cari', {kueri: 'kopi'});
  assert.deepEqual(panggilan.at(-1), {op: 'kb_cari', data: {kueri: 'kopi'}});
  await alat.panggil('kb_daftar', {});
  assert.deepEqual(panggilan.at(-1), {op: 'kb_daftar', data: {}});
  await alat.panggil('tugas_buat', {judul: '  Rutin  ', jenis: 'berulang', interval_menit: 15});
  assert.deepEqual(panggilan.at(-1), {op: 'agent_task_create', data: {judul: 'Rutin', deskripsi: '', jenis: 'berulang', waktu: null, intervalMenit: 15}});
  await alat.panggil('jembatan_kirim', {saluran: 'im', teks: '  hai  '});
  assert.deepEqual(panggilan.at(-1), {op: 'live_jembatan_kirim', data: {saluran: 'im', teks: 'hai', url: 'https://contoh.test/hook'}});
  await alat.panggil('jembatan_kirim', {saluran: 'ext', teks: 'x'});
  assert.equal(panggilan.at(-1).data.url, 'https://ext.test/x');
  await assert.rejects(() => alat.panggil('jembatan_kirim', {saluran: 'live', teks: 'x'}), /belum diatur/);
  await alat.panggil('browser_daftar', {});
  assert.deepEqual(panggilan.at(-1), {op: 'live_browser_daftar', data: {endpoint: 'http://127.0.0.1:9222/'}});
  await alat.panggil('browser_eval', {ekspresi: '1+1'});
  assert.deepEqual(panggilan.at(-1), {op: 'live_browser_eval', data: {ekspresi: '1+1', endpoint: 'http://127.0.0.1:9222/'}});
  await alat.panggil('gambar_buat', {prompt: 'kucing'});
  assert.equal(panggilan.at(-1).op, 'live_gambar_buat');
  await alat.panggil('terminal_jalankan', {perintah: 'echo hi'});
  assert.equal(panggilan.at(-1).op, 'live_terminal_jalankan');
  await alat.panggil('desktop_tangkapan', {});
  assert.equal(panggilan.at(-1).op, 'live_desktop_tangkapan');

  const nonaktif = buatAlatLive({konfigurasi: live.konfigurasiAwal(), kirim});
  assert.throws(() => nonaktif.validasi('terminal_jalankan', {perintah: 'echo hi'}), /tidak aktif/);
  await assert.rejects(() => nonaktif.panggil('terminal_jalankan', {perintah: 'echo hi'}), /tidak aktif/);
  assert.equal(nonaktif.readOnly('terminal_jalankan'), false);
  assert.equal(namaOperasi('web_cari'), 'live_web_cari');
  assert.equal(namaOperasi('tidak_ada'), null);
  assert.equal(OPERASI_TOOL.tugas_buat, 'agent_task_create');
});

test('adaptor membatalkan dengan AbortError dan menyamarkan rahasia pada galat', async () => {
  const ctl = new AbortController();
  ctl.abort();
  let dipanggil = 0;
  const alat = buatAlatLive({konfigurasi: live.konfigurasiAwal(), kirim: async () => { dipanggil++; return {}; }});
  await assert.rejects(() => alat.panggil('web_cari', {kueri: 'kopi'}, {signal: ctl.signal}), e => e.name === 'AbortError');
  assert.equal(dipanggil, 0);

  const ctl2 = new AbortController();
  const alat2 = buatAlatLive({konfigurasi: live.konfigurasiAwal(), kirim: async () => { ctl2.abort(); return {}; }});
  await assert.rejects(() => alat2.panggil('web_cari', {kueri: 'kopi'}, {signal: ctl2.signal}), e => e.name === 'AbortError');

  const alat3 = buatAlatLive({konfigurasi: live.konfigurasiAwal(), kirim: async () => { throw new Error('api_key=rahasia123 gagal'); }});
  await assert.rejects(() => alat3.panggil('web_cari', {kueri: 'kopi'}), e => {
    assert.match(e.message, /disamarkan/);
    assert.ok(!e.message.includes('rahasia123'));
    return true;
  });
  const alat4 = buatAlatLive({konfigurasi: live.konfigurasiAwal(), kirim: async () => { throw new Error(''); }});
  await assert.rejects(() => alat4.panggil('web_cari', {kueri: 'kopi'}), /Tool Live Agent gagal|tidak valid/);
  const tanpaKirim = buatAlatLive({konfigurasi: live.konfigurasiAwal()});
  await assert.rejects(() => tanpaKirim.panggil('web_cari', {kueri: 'kopi'}), /belum siap/);
});

/* ---------- agent.js dengan Live Agent ---------- */

const cfgLlm = {penyedia: 'openai', model: 'uji', alamat: '', kunci: 'kunci-uji', gambar: false};
const panggil = (name, args = {}) => ({name, args});
const riwayat = [{role: 'user', content: 'Tolong riset kopi'}];

function respons(calls, teks = '') {
  return {choices: [{message: {role: 'assistant', content: teks,
    tool_calls: calls.map((c, i) => ({id: 'call-' + i, type: 'function', function: {name: c.name, arguments: JSON.stringify(c.args)}}))}}]};
}

function modelSementara(rounds) {
  const requests = [];
  const lama = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    requests.push({url, body: JSON.parse(options.body)});
    assert.ok(rounds.length, 'model tidak boleh dipanggil ulang tanpa jawaban');
    const r = rounds.shift();
    return {ok: true, json: async () => r};
  };
  return {requests, pulihkan: () => { globalThis.fetch = lama; }};
}

function memoriUji() {
  const state = {izin: {agent: true, proaktif: false}, persona: {nama: 'Ringly', sifat: 'hangat'}, fakta: [], preferensi: {}, pengalaman: []};
  const actions = [];
  return {
    state, actions,
    keadaan: () => structuredClone(state),
    mulaiTugas: async () => 7,
    tambahFakta: async t => { state.fakta.push(t); return true; },
    preferensi: async (k, v) => { state.preferensi[k] = v; },
    pengalaman: async t => { state.pengalaman.push(t); },
    profil: async () => ({interaksi: 1}),
    cari: async () => ({fakta: [], pengalaman: []}),
    catatTindakan: async (id, tool, success, result) => actions.push({id, tool, success, result}),
    evaluasi: async (id, terhenti = false) => ({status: !terhenti && actions.length && actions.every(a => a.success) ? 'ditinjau' : 'belum_selesai', tindakan: actions}),
  };
}

function siapkanLive(kirim, kelompok = {}) {
  return buatAlatLive({konfigurasi: cfgLive(kelompok), kirim});
}

test('agent.js menambahkan tool Live Agent, membaca tanpa persetujuan tambahan, dan mencatat audit', async () => {
  const panggilanKirim = [];
  let liveAdapter;
  const kirim = async (op, data) => {
    panggilanKirim.push({op, data});
    if (op === 'kb_cari') return {kueri: data.kueri, total: 1, hasil: [{judul: 'Dok', potongan: 'kopi'}]};
    return {kueri: data.kueri, hasil: [], sumber: 'uji'};
  };
  liveAdapter = siapkanLive(kirim);
  const persetujuan = [];
  const rounds = [
    respons([panggil('create_plan', {tujuan: 'Riset kopi', langkah: ['Cari KB', 'Cari web']}),
      panggil('kb_cari', {kueri: 'kopi'}), panggil('web_cari', {kueri: '  kopi  '})]),
    respons([], '[senang] Riset selesai.'),
  ];
  const model = modelSementara(rounds);
  try {
    const memori = memoriUji();
    const hasil = await jalankan(cfgLlm, {
      memori, konteks: {waktu: 'uji'}, riwayat, gambar: null, suasana: ['senang'],
      signal: new AbortController().signal,
      setuju: async (nama) => { persetujuan.push(nama); return true; },
      onStatus: () => {}, mcp: null, live: liveAdapter,
    });
    assert.equal(hasil.teks, 'Riset selesai.');
    assert.deepEqual(persetujuan, ['create_plan', 'web_cari'], 'kb_cari read-only tidak minta persetujuan lagi');
    assert.deepEqual(panggilanKirim, [
      {op: 'kb_cari', data: {kueri: 'kopi'}},
      {op: 'live_web_cari', data: {kueri: 'kopi'}},
    ]);
    assert.deepEqual(memori.actions.map(a => [a.tool, a.success, a.id]), [['kb_cari', true, 7], ['web_cari', true, 7]]);
    assert.match(memori.actions[1].result, /"sumber":"uji"/);
    assert.equal(hasil.evaluasi.status, 'ditinjau');
    const body = model.requests[0].body;
    assert.match(body.messages[0].content, /Live Agent/);
    const tools = body.tools.map(t => t.function.name);
    for (const n of ['create_plan', 'web_cari', 'kb_cari', 'berkas_baca']) assert.ok(tools.includes(n), 'tool tersedia: ' + n);
    for (const n of ['terminal_jalankan', 'desktop_klik', 'browser_eval', 'gambar_buat']) assert.ok(!tools.includes(n), 'tool berisiko mati: ' + n);
    assert.equal(model.requests.length, 2);
  } finally { model.pulihkan(); }
});

test('agent.js tidak mengulang tool Live Agent yang ditolak pengguna', async () => {
  let dipanggil = 0;
  const liveAdapter = siapkanLive(async () => { dipanggil++; return {hasil: []}; });
  const persetujuan = [];
  const rounds = [
    respons([panggil('create_plan', {tujuan: 'Riset', langkah: ['Cari']}),
      panggil('web_cari', {kueri: 'kopi'}), panggil('web_cari', {kueri: 'kopi'})]),
    respons([], '[senang] Dibatalkan.'),
  ];
  const model = modelSementara(rounds);
  try {
    const memori = memoriUji();
    const hasil = await jalankan(cfgLlm, {
      memori, konteks: {}, riwayat, suasana: ['senang'], signal: new AbortController().signal,
      setuju: async nama => { persetujuan.push(nama); return nama === 'create_plan'; },
      onStatus: () => {}, live: liveAdapter,
    });
    assert.equal(dipanggil, 0);
    assert.deepEqual(persetujuan, ['create_plan', 'web_cari'], 'penolakan kedua tidak memicu dialog lagi');
    assert.equal(hasil.teks, 'Dibatalkan.');
    assert.deepEqual(memori.actions.map(a => [a.tool, a.success]), [['web_cari', false], ['web_cari', false]]);
    const toolResults = model.requests[1].body.messages.filter(m => m.role === 'tool').map(m => m.content);
    assert.ok(toolResults.some(x => x.includes('Tindakan ditolak pengguna')));
    assert.ok(toolResults.some(x => x.includes('Tindakan sudah ditolak; tidak diulang')));
  } finally { model.pulihkan(); }
});

test('agent.js menghentikan tool Live Agent yang gagal tanpa mengulang dan menyamarkan galat', async () => {
  let dipanggil = 0;
  const liveAdapter = siapkanLive(async () => { dipanggil++; throw new Error('token=rahasia123 gagal'); });
  const rounds = [
    respons([panggil('create_plan', {tujuan: 'Riset', langkah: ['Cari']}),
      panggil('web_cari', {kueri: 'kopi'}), panggil('web_cari', {kueri: 'kopi'})]),
    respons([], '[senang] Gagal, tidak diulang.'),
  ];
  const model = modelSementara(rounds);
  try {
    const memori = memoriUji();
    const hasil = await jalankan(cfgLlm, {
      memori, konteks: {}, riwayat, suasana: ['senang'], signal: new AbortController().signal,
      setuju: async () => true, onStatus: () => {}, live: liveAdapter,
    });
    assert.equal(dipanggil, 1, 'tool gagal tidak dipanggil dua kali');
    assert.equal(hasil.teks, 'Gagal, tidak diulang.');
    assert.deepEqual(memori.actions.map(a => [a.tool, a.success]), [['web_cari', false], ['web_cari', false]]);
    for (const a of memori.actions) assert.ok(!a.result.includes('rahasia123'));
    assert.match(memori.actions[0].result, /disamarkan/);
    assert.match(memori.actions[1].result, /tidak diulang otomatis/);
    const toolResults = model.requests[1].body.messages.filter(m => m.role === 'tool').map(m => m.content);
    assert.ok(toolResults.some(x => x.includes('Tindakan gagal; tidak diulang otomatis')));
    assert.ok(!JSON.stringify(model.requests).includes('rahasia123'));
  } finally { model.pulihkan(); }
});

test('agent.js mewajibkan rencana sebelum tool Live Agent dapat dijalankan', async () => {
  let dipanggil = 0;
  const liveAdapter = siapkanLive(async () => { dipanggil++; return {}; });
  const persetujuan = [];
  const rounds = [
    respons([panggil('web_cari', {kueri: 'kopi'}), panggil('create_plan', {tujuan: 'Riset', langkah: ['Cari']})]),
    respons([], '[senang] Selesai.'),
  ];
  const model = modelSementara(rounds);
  try {
    const memori = memoriUji();
    const hasil = await jalankan(cfgLlm, {
      memori, konteks: {}, riwayat, suasana: ['senang'], signal: new AbortController().signal,
      setuju: async nama => { persetujuan.push(nama); return true; }, onStatus: () => {}, live: liveAdapter,
    });
    assert.equal(dipanggil, 0);
    assert.deepEqual(persetujuan, ['create_plan']);
    assert.equal(hasil.teks, 'Selesai.');
    assert.equal(memori.actions.length, 0, 'tidak ada tindakan yang diaudit sebelum rencana disetujui');
    const toolResults = model.requests[1].body.messages.filter(m => m.role === 'tool').map(m => m.content);
    assert.ok(toolResults.some(x => x.includes('Buat rencana terlebih dahulu')));
  } finally { model.pulihkan(); }
});

test('agent.js membatalkan permintaan Live Agent dengan AbortError tanpa mengeksekusi tool', async () => {
  let dipanggil = 0;
  const liveAdapter = siapkanLive(async () => { dipanggil++; return {}; });
  const ctl = new AbortController();
  const rounds = [respons([panggil('create_plan', {tujuan: 'Riset', langkah: ['Cari']}), panggil('web_cari', {kueri: 'kopi'})])];
  const model = modelSementara(rounds);
  try {
    const memori = memoriUji();
    let evaluasi = null;
    memori.evaluasi = async (id, terhenti) => { evaluasi = {id, terhenti}; return {status: 'belum_selesai'}; };
    await assert.rejects(() => jalankan(cfgLlm, {
      memori, konteks: {}, riwayat, suasana: ['senang'], signal: ctl.signal,
      setuju: async nama => { if (nama === 'web_cari') { ctl.abort(); throw Object.assign(new Error('dibatalkan'), {name: 'AbortError'}); } return true; },
      onStatus: () => {}, live: liveAdapter,
    }), e => e.name === 'AbortError');
    assert.equal(dipanggil, 0);
    assert.equal(evaluasi.terhenti, true);
  } finally { model.pulihkan(); }
});

test('agent.js tanpa live tetap memakai daftar tool inti dan prompt lama', async () => {
  const rounds = [respons([panggil('create_plan', {tujuan: 'Catat', langkah: ['Simpan']})]), respons([], '[senang] Aman.')];
  const model = modelSementara(rounds);
  try {
    const memori = memoriUji();
    const hasil = await jalankan(cfgLlm, {
      memori, konteks: {}, riwayat, suasana: ['senang'], signal: new AbortController().signal,
      setuju: async () => true, onStatus: () => {},
    });
    assert.equal(hasil.teks, 'Aman.');
    const body = model.requests[0].body;
    assert.equal(body.tools.length, 6);
    assert.ok(!body.messages[0].content.includes('Live Agent'));
    assert.match(body.messages[0].content, /Tools hanya mengelola memori/);
  } finally { model.pulihkan(); }
});

test('Selalu Izinkan melewati dialog untuk rencana dan tool Live Agent tanpa melemahkan audit', async () => {
  const panggilanKirim = [];
  const liveAdapter = siapkanLive(async (op, data) => {
    panggilanKirim.push({op, data});
    return {kueri: data.kueri, hasil: []};
  });
  const rounds = [
    respons([panggil('create_plan', {tujuan: 'Riset kopi', langkah: ['Cari web', 'Catat']}),
      panggil('web_cari', {kueri: 'kopi'}), panggil('remember_fact', {teks: 'Suka kopi'})]),
    respons([], '[senang] Selesai tanpa dialog.'),
  ];
  const model = modelSementara(rounds);
  try {
    const memori = memoriUji();
    let dialog = 0;
    const hasil = await jalankan(cfgLlm, {
      memori, konteks: {}, riwayat, suasana: ['senang'], signal: new AbortController().signal,
      setuju: async () => { dialog++; return false; }, onStatus: () => {}, live: liveAdapter,
      selaluIzinkan: true,
    });
    assert.equal(hasil.teks, 'Selesai tanpa dialog.');
    assert.equal(dialog, 0, 'dialog persetujuan tidak boleh dipanggil');
    assert.deepEqual(panggilanKirim.map(x => x.op), ['live_web_cari']);
    assert.deepEqual(memori.state.fakta, ['Suka kopi']);
    assert.deepEqual(memori.actions.map(a => [a.tool, a.success, a.id]), [['web_cari', true, 7], ['remember_fact', true, 7]]);
    assert.equal(hasil.evaluasi.status, 'ditinjau');
    assert.match(model.requests[0].body.messages[0].content, /Selalu Izinkan Live Agent Ringly/);
  } finally { model.pulihkan(); }
});

test('Selalu Izinkan berupa callback dihitung per tindakan dan tidak mengulang tool gagal', async () => {
  let auto = true;
  const panggilanKirim = [];
  const liveAdapter = siapkanLive(async op => { panggilanKirim.push(op); return {hasil: []}; });
  const persetujuan = [];
  const rounds = [
    respons([panggil('create_plan', {tujuan: 'Dua aksi', langkah: ['A']}), panggil('web_cari', {kueri: 'satu'})]),
    respons([], '[senang] Selesai.'),
  ];
  const model = modelSementara(rounds);
  try {
    const memori = memoriUji();
    const asli = memori.mulaiTugas;
    memori.mulaiTugas = async (...a) => { const id = await asli(...a); auto = false; return id; };
    const hasil = await jalankan(cfgLlm, {
      memori, konteks: {}, riwayat, suasana: ['senang'], signal: new AbortController().signal,
      setuju: async nama => { persetujuan.push(nama); return true; },
      onStatus: () => {}, live: liveAdapter, selaluIzinkan: () => auto,
    });
    assert.equal(hasil.teks, 'Selesai.');
    assert.deepEqual(persetujuan, ['web_cari'], 'callback mati setelah rencana membuat aksi kembali minta izin');
    assert.deepEqual(panggilanKirim, ['live_web_cari']);
  } finally { model.pulihkan(); }

  let gagalDipanggil = 0, dialog = 0;
  const liveGagal = siapkanLive(async () => { gagalDipanggil++; throw new Error('gagal'); });
  const roundsGagal = [
    respons([panggil('create_plan', {tujuan: 'Riset', langkah: ['Cari']}),
      panggil('web_cari', {kueri: 'kopi'}), panggil('web_cari', {kueri: 'kopi'})]),
    respons([], '[senang] Gagal, tidak diulang.'),
  ];
  const modelGagal = modelSementara(roundsGagal);
  try {
    const memori = memoriUji();
    const hasil = await jalankan(cfgLlm, {
      memori, konteks: {}, riwayat, suasana: ['senang'], signal: new AbortController().signal,
      setuju: async () => { dialog++; return true; }, onStatus: () => {}, live: liveGagal, selaluIzinkan: true,
    });
    assert.equal(hasil.teks, 'Gagal, tidak diulang.');
    assert.equal(dialog, 0);
    assert.equal(gagalDipanggil, 1, 'tool gagal tidak dipanggil dua kali meski Selalu Izinkan aktif');
    assert.deepEqual(memori.actions.map(a => [a.tool, a.success]), [['web_cari', false], ['web_cari', false]]);
    assert.match(memori.actions[1].result, /tidak diulang otomatis/);
  } finally { modelGagal.pulihkan(); }
});

/* ---------- percakapan: Live Talk vs Live Agent ---------- */

function lingkunganPercakapan(opsi = {}) {
  const izin = {simpan: true, cloudTeks: true, ...(opsi.izin || {})};
  const S = {history: [], busy: false, talking: false, loading: false};
  const M = {mulaiRespon: 0};
  let turn = 0;
  const catatan = {agent: [], cloud: [], notes: [], suara: [], saved: []};
  const elemen = new Map();
  const $ = id => { if (!elemen.has(id)) elemen.set(id, {textContent: ''}); return elemen.get(id); };
  const memori = {
    siap: () => true,
    keadaan: () => ({izin: {agent: opsi.agentIzin ?? true}, persona: {nama: 'Ringly'}}),
    tambahFakta: async () => true,
  };
  const agent = opsi.agent || {async jalankan(cfg, arg) {
    catatan.agent.push(arg);
    return {teks: 'Jawaban agent', emosi: 'senang', ingat: [], evaluasi: {status: 'ditinjau', tindakan: []}};
  }};
  const otak = opsi.otak || {siap: () => true, async jawab() { catatan.cloud.push('jawab'); return {teks: 'Jawaban cloud', emosi: null, ingat: []}; }};
  const env = {
    S, M, $,
    note: t => catatan.notes.push(t), say: () => {}, feel: () => null, setEmo: () => {}, tunda: async () => {},
    speak: async (teks, emosi) => { catatan.suara.push([teks, emosi]); },
    listen: () => {}, ubahRasa: async () => {}, simpleReply: t => 'Lokal: ' + t,
    suasanaOtak: () => ['senang'], konteksOtak: () => '{}', konteksMultimodal: () => ({}),
    bingkai: () => null, bisaCloudKamera: () => false, persetujuanTool: async () => false,
    catatRiwayat: async (role, content) => { catatan.saved.push({role, content}); S.history.push({role, content}); },
    tampilMemori: () => {}, tampilModelPengguna: () => {}, memoStatus: () => {}, micState: () => {},
    mulaiBicara: () => { S.talking = true; }, selesaiBicara: () => { S.talking = false; },
    antreanTeks: () => ({iterator: () => ({}), dorong: () => {}, tutup: () => {}, batal: () => {}}),
    ucapkan: async () => {}, potongKalimat: s => [s, ''], hentikanSuara: () => {},
    otak: () => otak, cfg: () => ({gambar: false}), ingatan: () => memori, agent: () => agent,
    perasaan: () => null, rasaAktif: () => null,
    boleh: (sumber, tujuan) => {
      if (tujuan === undefined) return sumber === 'simpan' ? izin.simpan : true;
      if (tujuan === 'simpan') return izin.simpan;
      if (tujuan === 'cloud') return sumber === 'teks' ? izin.cloudTeks : false;
      return true;
    },
    siapMemori: () => true, giliran: () => turn, giliranBaru: () => ++turn, perbaruiProfil: async () => {},
  };
  if ('modeAktif' in opsi) env.modeAktif = () => opsi.modeAktif;
  if ('live' in opsi) env.live = () => opsi.live;
  if ('selaluIzinkan' in opsi) env.selaluIzinkan = opsi.selaluIzinkan;
  return {percakapan: buatPercakapan(env), S, catatan, elemen};
}

test('Live Talk menekan jalur agent walau izin agent tersimpan', async () => {
  const h = lingkunganPercakapan({modeAktif: 'talk', agentIzin: true});
  await h.percakapan.hear('Halo');
  assert.equal(h.catatan.agent.length, 0);
  assert.equal(h.catatan.cloud.length, 1);
  assert.deepEqual(h.catatan.saved.map(x => x.role), ['user', 'assistant']);
  assert.equal(h.catatan.saved[1].content, 'Jawaban cloud');
});

test('Live Agent memakai agent, meneruskan adaptor live, dan menampilkan evaluasi', async () => {
  const liveObj = {definisi: [{name: 'web_cari'}], ada: () => true};
  const h = lingkunganPercakapan({modeAktif: 'agent', agentIzin: true, live: liveObj});
  await h.percakapan.hear('Riset kopi');
  assert.equal(h.catatan.cloud.length, 0);
  assert.equal(h.catatan.agent.length, 1);
  assert.equal(h.catatan.agent[0].live, liveObj);
  assert.equal(h.elemen.get('agentstatus').textContent, 'Agent selesai; tinjau hasil tindakan di atas.');
  assert.match(h.elemen.get('agenthasil').textContent, /"status": "ditinjau"/);
  assert.deepEqual(h.catatan.saved.map(x => x.content), ['Riset kopi', 'Jawaban agent']);
  assert.equal(h.S.busy, false);
});

test('modeAktif tidak diberikan mempertahankan perilaku agent lama untuk kompatibilitas', async () => {
  const h = lingkunganPercakapan({agentIzin: true});
  await h.percakapan.hear('Catat');
  assert.equal(h.catatan.agent.length, 1);
  assert.equal(h.catatan.cloud.length, 0);
});

test('Live Agent tanpa izin agent jatuh ke obrolan biasa, bukan agent', async () => {
  const h = lingkunganPercakapan({modeAktif: 'agent', agentIzin: false});
  await h.percakapan.hear('Halo');
  assert.equal(h.catatan.agent.length, 0);
  assert.equal(h.catatan.cloud.length, 1);
});

test('percakapan meneruskan Selalu Izinkan ke agent hanya di Live Agent', async () => {
  const selalu = () => true;
  const liveObj = {definisi: [{name: 'web_cari'}], ada: () => true};
  const h = lingkunganPercakapan({modeAktif: 'agent', agentIzin: true, live: liveObj, selaluIzinkan: selalu});
  await h.percakapan.hear('Riset kopi');
  assert.equal(h.catatan.agent.length, 1);
  assert.equal(h.catatan.agent[0].selaluIzinkan, selalu);
  const talk = lingkunganPercakapan({modeAktif: 'talk', agentIzin: true, live: liveObj, selaluIzinkan: selalu});
  await talk.percakapan.hear('Halo');
  assert.equal(talk.catatan.agent.length, 0);
  assert.equal(talk.catatan.cloud.length, 1);
});

/* ---------- ingatan.agent ---------- */

test('ingatan.agent membatasi operasi, menghormati izin simpan, dan memperbarui snapshot', async () => {
  const ingatan = await import('../ingatan.js');
  const lamaFetch = globalThis.fetch;
  const panggilan = [];
  const state = {
    fakta: [], riwayat: [], preferensi: {}, persona: {nama: 'Ringly', sifat: 'hangat'}, izin: {agent: true, proaktif: false},
    tugasAgent: [{id: 3, judul: 'Tugas', status: 'menunggu'}],
    pengetahuan: [{id: 2, judul: 'Dok', ukuran: 10, waktu: 1}],
  };
  globalThis.fetch = async (url, opsi) => {
    const body = JSON.parse(opsi.body);
    panggilan.push({url, body, headers: opsi.headers});
    return {ok: true, json: async () => ({state: structuredClone(state), result: body.op === 'live_web_cari' ? {hasil: []} : {ok: true}})};
  };
  try {
    kebijakan.ubah({simpan: true});
    for (const op of ['reset', 'fact_add', 'permission', 'permissions', 'live', 'kb_', 'live_inject', 'agent_task_hack', '', null]) {
      await assert.rejects(() => ingatan.agent(op, {}), /tidak diizinkan/);
    }
    assert.equal(panggilan.length, 0);

    kebijakan.ubah({simpan: false});
    const baca = await ingatan.agent('kb_daftar');
    assert.deepEqual(baca, {ok: true});
    assert.equal(panggilan.length, 1);
    assert.equal(panggilan[0].url, '/api/local');
    assert.equal(panggilan[0].headers['X-Ringly-Local'], '1');
    assert.deepEqual(panggilan[0].body, {op: 'kb_daftar', args: {}});
    await assert.rejects(() => ingatan.agent('kb_tambah', {judul: 'x', teks: 'y'}), /Izin menyimpan/);
    await assert.rejects(() => ingatan.agent('agent_task_create', {judul: 'x'}), /Izin menyimpan/);
    assert.equal(panggilan.length, 1);
    assert.deepEqual(ingatan.tugasAgent(), state.tugasAgent);
    assert.deepEqual(ingatan.pengetahuan(), state.pengetahuan);

    kebijakan.ubah({simpan: true});
    const r = await ingatan.agent('live_web_cari', {kueri: 'kopi'});
    assert.deepEqual(r, {hasil: []});
    assert.equal(panggilan.at(-1).body.op, 'live_web_cari');
    assert.equal(ingatan.keadaan().izin.agent, true);
  } finally {
    globalThis.fetch = lamaFetch;
    kebijakan.ubah({simpan: true});
  }
});

/* ---------- UI statis ---------- */

test('UI menyediakan dua opsi Live Talk dan Live Agent beserta panel Live Agent', () => {
  const bar = section('<div id="livebar"', '<nav id="tab"');
  assert.match(bar, /id="livetalk"[^>]*data-mode="talk"[^>]*aria-pressed="true"[^>]*>Live Talk</);
  assert.match(bar, /id="liveagent"[^>]*data-mode="agent"[^>]*aria-pressed="false"[^>]*>Live Agent</);
  assert.match(bar, /id="liveketerangan"/);
  assert.ok(html.includes('id="panellive"'));
  assert.ok(html.includes('id="paneltugas"'));
  assert.ok(html.includes('id="panelkb"'));
  assert.ok(html.includes('id="panelnarasi"'));
  for (const id of ['livekelompok', 'liveizinkan', 'livesimpan', 'livecdp', 'livejembatanim', 'livejembatanlive', 'livejembatanext',
    'livejembatana2a', 'livejembatansimpan', 'livejadwal', 'livecektugas', 'livealatreload', 'liveskills',
    'liveperan', 'livegruptopik', 'livegrupjalan', 'livegrupstatus', 'livefitur', 'livestatus',
    'tugasjudul', 'tugasdeskripsi', 'tugasjenis', 'tugaswaktu', 'tugasinterval', 'tugastambah', 'tugasperiksa',
    'tugasdaftar', 'tugasstatus', 'kbjudul', 'kbteks', 'kbtambah', 'kbcari', 'kbcarijalankan', 'kbmuat',
    'kbhasil', 'kbdaftararea', 'kbstatus', 'narasiteks', 'narasibaca', 'narasistatus']) {
    assert.ok(html.includes('id="' + id + '"'), 'elemen UI hilang: ' + id);
  }
  const panel = section('<details id="panellive">', '<h3 class="grup" data-i18n="grupJurnal">');
  assert.match(panel, /rencana dan persetujuan|persetujuan/i);
  assert.match(panel, /Selalu Izinkan Live Agent Ringly/);
  assert.match(panel, /<input id="liveizinkan" type="checkbox">/);
  assert.match(panel, /terminal|kontrol OS|risiko/i);
  assert.match(panel, /jembatan|eksternal/i);
  assert.match(panel, /penjadwal/i);
  assert.match(blokUi(), /15000/);
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length, 'id HTML harus unik');
});

test('UI Live Agent: blok kode aman, wiring mode, izin, penjadwal opt-in, dan fallback', () => {
  const blok = section('/* ---------- Live Talk / Live Agent ---------- */', '/* ---------- jurnal, kenangan, kegiatan offline, bahasa ---------- */');
  for (const larangan of ['innerHTML', 'outerHTML', 'insertAdjacentHTML', 'eval(', 'new Function', 'fetch(', 'XMLHttpRequest', 'getUserMedia', 'document.write']) {
    assert.ok(!blok.includes(larangan), 'blok Live tidak boleh memuat ' + larangan);
  }
  assert.match(blok, /async function pilihModeLive/);
  assert.match(blok, /if \(!ingatan\.keadaan\(\)\.izin\.agent\)/);
  assert.match(blok, /await ingatan\.izin\(true/);
  assert.match(blok, /ingatan\.agent\(op, args\)/);
  assert.match(blok, /setInterval\(\(\) => \{ cekTugasJatuhTempo\(false\)/);
  assert.match(blok, /15000/);
  assert.match(blok, /liveMode !== 'agent' \|\| !liveJadwalAktif/);
  assert.match(blok, /agent_task_klaim/);
  assert.match(blok, /persetujuanTool/);
  assert.match(blok, /pecahNarasi/);
  assert.match(blok, /promptGrup/);
  assert.match(blok, /urlHttpAman/);
  assert.match(blok, /loopbackSaja: true/);
  assert.ok(!blok.includes('moc3'));
  assert.ok(html.includes('modeAktif: () => liveMode'));
  assert.ok(html.includes('live: () => liveAlat'));
  assert.ok(html.includes("import('/agentlive.js'), import('/agentlive-tools.js')"));
  assert.ok(html.includes('if (!agentIzin && liveMode === \'agent\')'));
  assert.ok(html.includes('Izin Agent dicabut; mode kembali ke Live Talk.'));
  assert.match(blok, /function segarkanLiveSetelahMemori\(/);
  assert.ok((html.match(/segarkanLiveSetelahMemori\(\);/g) || []).length >= 2);
  assert.ok(blok.includes('modulLive.simpanMode(localStorage, liveMode)'));
  assert.match(blok, /function selaluIzinkanAktif\(/);
  assert.match(blok, /selaluIzinkanEfektif/);
  assert.match(blok, /function matikanSelaluIzinkan\(/);
  assert.match(blok, /liveizinkan/);
  assert.match(blok, /Selalu Izinkan Live Agent Ringly/);
  assert.match(blok, /konfirmasi|confirm\(/);
  assert.match(blok, /selaluIzinkan: \(\) => selaluIzinkanAktif\(\)/);
  assert.match(blok, /matikanSelaluIzinkan\(\)/);
  assert.ok(html.includes('selaluIzinkan: () => selaluIzinkanAktif()'));
  assert.match(section('function pilihModeLive(', 'function aturSchedulerLive('), /Selalu Izinkan Live Agent Ringly/);
  assert.match(section('function segarkanLiveSetelahMemori(', 'function bangunUlangAlatLive('), /matikanSelaluIzinkan\(\)/);
  const sched = section('function aturSchedulerLive()', 'function simpanKonfigurasiLive(');
  assert.match(sched, /liveMode !== 'agent' \|\| !liveJadwalAktif/);
  assert.match(sched, /clearInterval/);
});
