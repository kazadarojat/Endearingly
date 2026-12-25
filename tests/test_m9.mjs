import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {buatMikrofon, bargeInDideteksi, AMBANG_BARGE_IN, DURASI_BARGE_IN} from '../indera.js';
import {poseRingly} from '../ringly2d.js';
import {poseDari} from '../live3d.js';
import {normalisasiVisual} from '../tampilan.js';
import * as viseme from '../viseme.js';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const kodeKendali = (() => {
  const from = html.indexOf('// ---- kendali percakapan (M9) ----');
  const to = html.indexOf('// ---- akhir kendali percakapan ----', from);
  assert.ok(from >= 0 && to > from, 'blok kendali percakapan M9 harus ada');
  return html.slice(from, to);
})();
function section(start, end) {
  const from = html.indexOf(start), to = html.indexOf(end, from);
  assert.ok(from >= 0 && to > from, 'bagian UI harus ada: ' + start);
  return html.slice(from, to);
}

/* ---------- viseme ---------- */

test('M9 viseme maps vowels to mouth shapes and honors silence/end of speech', () => {
  assert.deepEqual([...viseme.VOKAL], ['a', 'i', 'u', 'e', 'o']);
  assert.deepEqual(viseme.bobotVokal('Halo, dunia!'), {a: 2, i: 1, u: 1, e: 0, o: 1});
  assert.deepEqual(viseme.bobotVokal(''), {a: 0, i: 0, u: 0, e: 0, o: 0});

  const urut = viseme.urutanViseme('Halo dunia!');
  assert.equal(urut.length, 5);
  assert.ok(urut.every((u, i) => viseme.VOKAL.includes(u.vokal) && u.selesai > u.mulai && (i === 0 || u.mulai >= urut[i - 1].selesai)));
  assert.deepEqual(viseme.urutanViseme(''), []);
  assert.deepEqual(viseme.urutanViseme('bcd'), []);

  const a = viseme.bentukMulut('Halo', .8, {ms: urut[0].mulai});
  assert.equal(a.vokal, 'a');
  assert.equal(a.bentuk, 'a');
  assert.ok(Math.abs(a.buka - .8) < 1e-9);
  assert.equal(a.lebar, .7);
  assert.ok(a.bulat > 0 && a.bulat < .2);
  assert.equal(viseme.bentukMulut('Halo', .8, {ms: 0}).bentuk, 'netral');
  assert.equal(viseme.bentukMulut('Halo', .8, {ms: urut.at(-1).selesai + 500}), null);
  assert.equal(viseme.bentukMulut('Halo', .02, {ms: 100}), null);
  assert.equal(viseme.bentukMulut('', .8, {ms: 0}), null);

  const i = viseme.bentukMulut('ini', 1, {ms: 1});
  assert.equal(i.vokal, 'i');
  assert.equal(i.lebar, 1);
  assert.equal(i.bulat, 0);
  assert.ok(i.faktor > .4 && i.faktor < .6);
  const u = viseme.bentukMulut('ibu', 1, {ms: viseme.urutanViseme('ibu')[0].mulai});
  assert.equal(u.vokal, 'i');
  const u2 = viseme.bentukMulut('ubur', 1, {ms: 1});
  assert.equal(u2.vokal, 'u');
  assert.equal(u2.bulat, 1);
  assert.ok(u2.buka < a.buka, 'vokal bulat membuka mulut lebih kecil dari vokal lebar');

  assert.deepEqual(viseme.vrmViseme({vokal: 'a', buka: .8}), {aa: .8, ih: 0, ou: 0});
  assert.deepEqual(viseme.vrmViseme({vokal: 'i', buka: .5}), {aa: 0, ih: .5, ou: 0});
  assert.deepEqual(viseme.vrmViseme({vokal: 'u', buka: .6}), {aa: 0, ih: 0, ou: .6});
  assert.ok(viseme.vrmViseme({vokal: 'o', buka: .6}).ou > 0 && viseme.vrmViseme({vokal: 'o', buka: .6}).aa === 0);
  assert.deepEqual(viseme.vrmViseme(null), {aa: 0, ih: 0, ou: 0});
  assert.equal(globalThis.RinglyViseme, viseme.RinglyViseme, 'peta viseme tersedia untuk skrip klasik');
});

test('M9 renderers apply viseme factors/shapes without changing default mouth output', () => {
  const dasar = {mood: 'santai', status: 'berbicara', t: 1000, tenang: true, mulut: .9};
  assert.equal(poseRingly(dasar).mouthOpen, .9, 'tanpa viseme perilaku lama tidak berubah');
  const lebar = poseRingly({...dasar, viseme: {vokal: 'i', faktor: .52, lebar: 1, bulat: 0, buka: .468}});
  assert.ok(Math.abs(lebar.mouthOpen - .468) < 1e-9);
  assert.equal(lebar.mulutLebar, 1);
  assert.equal(lebar.mulutBulat, 0);
  const bulat = poseRingly({...dasar, viseme: {vokal: 'u', faktor: .58, lebar: .12, bulat: 1, buka: .522}});
  assert.ok(Math.abs(bulat.mouthOpen - .522) < 1e-9);
  assert.equal(bulat.mulutBulat, 1);
  assert.deepEqual(poseRingly({...dasar, status: 'mendengarkan', viseme: {vokal: 'a', faktor: 1, lebar: 1, bulat: 0, buka: .9}}),
    poseRingly({...dasar, status: 'mendengarkan'}), 'viseme hanya berlaku saat berbicara');

  const vrmDasar = {mood: 'santai', status: 'berbicara', t: 0, tenang: true, mulut: .8};
  const tanpa = poseDari(vrmDasar);
  assert.equal(tanpa.aa, .8);
  assert.equal(tanpa.ih, 0);
  assert.equal(tanpa.ou, 0);
  const vrmU = poseDari({...vrmDasar, viseme: {vokal: 'u', faktor: .58, lebar: .12, bulat: 1, buka: .464}});
  assert.ok(Math.abs(vrmU.aa - .464) < 1e-9);
  assert.ok(Math.abs(vrmU.ou - .464) < 1e-9);
  assert.equal(vrmU.ih, 0);
  const vrmI = poseDari({...vrmDasar, viseme: {vokal: 'i', faktor: .52, lebar: 1, bulat: 0, buka: .416}});
  assert.ok(Math.abs(vrmI.ih - .416) < 1e-9);
  assert.equal(vrmI.ou, 0);
  assert.deepEqual(poseDari({...vrmDasar, status: 'mendengarkan', viseme: {vokal: 'u', faktor: .58, buka: .464}}),
    poseDari({...vrmDasar, status: 'mendengarkan'}), 'viseme VRM hanya saat berbicara');

  assert.equal('viseme' in normalisasiVisual(dasar), false, 'tanpa viseme bentuk normalisasi lama tetap persis');
  const n = normalisasiVisual({...dasar, viseme: {vokal: 'e', faktor: .7, lebar: .8, bulat: .1, buka: .6}});
  assert.deepEqual(n.viseme, {vokal: 'e', faktor: .7, lebar: .8, bulat: .1, buka: .6});
  assert.deepEqual(normalisasiVisual({...dasar, viseme: {vokal: 'z', faktor: 'x'}}).viseme,
    {vokal: null, faktor: 1, lebar: .5, bulat: 0, buka: 0});
});

test('M9 draw loop forwards the active viseme and clears it when there is no speech text', () => {
  const calls = [], raf = [];
  const renderer = {nama: 'live2d', gambar(g, w, h, o) { calls.push(o); }};
  const sandbox = {
    S: {awake: true, face: null, listening: false, talking: true, busy: false, loading: false,
      ucapTeks: 'Halo', ucapMulai: 50},
    cv: {clientWidth: 480, clientHeight: 360, width: 0, height: 0},
    g: {textAlign: '', textBaseline: ''},
    M: {wajah: 0},
    MOODS: {},
    renderer,
    modulTampilan: {buatKaomoji: () => renderer},
    mood: () => 'santai', statusWajah: () => 'berbicara', gesturWajah: () => 'bicara',
    bukaMulut: () => .8, kurangiGerak: false, ex: 0, ey: 0, gayaChibi: {},
    tampilMode: () => {}, note: () => {},
    requestAnimationFrame: fn => raf.push(fn),
    RinglyViseme: viseme.RinglyViseme,
  };
  const context = vm.createContext(sandbox);
  const kode = section('let drawTerakhir = 0;', "import('/monitor.js')")
    .replace(/\nrequestAnimationFrame\(draw\);\s*$/, '\n');
  vm.runInContext(kode, context);
  const draw = vm.runInContext('draw', context);

  draw(100);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].viseme.vokal, 'a');
  assert.ok(Math.abs(calls[0].viseme.buka - .8) < 1e-9);
  assert.equal(calls[0].mulut, .8);

  sandbox.S.ucapTeks = '';
  draw(200);
  assert.equal(calls[1].viseme, null);
  sandbox.S.ucapTeks = 'ini';
  sandbox.S.ucapMulai = 190;
  draw(210);
  assert.equal(calls[2].viseme.vokal, 'i');
  assert.ok(Math.abs(calls[2].viseme.buka - (.8 * .52)) < 1e-9);
});

/* ---------- rewind / rewrite / replay ---------- */

function ingatanPalsu(rows) {
  const db = {riwayat: rows.map(x => ({...x}))};
  const panggilan = [];
  return {
    db, panggilan,
    siap: () => true,
    keadaan: () => ({izin: {agent: false}, riwayat: db.riwayat}),
    potongRiwayat: async n => {
      panggilan.push(['potong', n]);
      const hapus = db.riwayat.slice(n);
      db.riwayat = db.riwayat.slice(0, n);
      return hapus.length;
    },
    hapusBalasanTerakhir: async () => {
      panggilan.push(['hapusBalasan']);
      if (!db.riwayat.length || db.riwayat.at(-1).role !== 'assistant') return 0;
      db.riwayat.pop();
      return 1;
    },
  };
}

function buatKendali({riwayatChat = [], history = null, jawabanTerakhir = null, ingatan = ingatanPalsu([]),
  confirm = () => true, speak = null, hear = null} = {}) {
  const status = {textContent: ''};
  const calls = {tampil: 0, speak: [], hear: []};
  const sandbox = {
    S: {talking: false, busy: false, jawabanTerakhir,
      history: history ?? riwayatChat.map(({role, content}) => ({role, content}))},
    riwayatChat: riwayatChat.map(x => ({...x})),
    memoriSiap: true,
    ingatan,
    confirm,
    $: id => id === 'kendalistatus' ? status : {},
    tampilChat: () => { calls.tampil++; },
    potongKalimat: (teks, akhir) => [String(teks).split('|').filter(Boolean), ''],
    speak: async (teks, emo, opsi) => { calls.speak.push([teks, emo, opsi]); if (speak) await speak(teks, emo, opsi); },
    hear: async (teks, obs, opsi) => { calls.hear.push([teks, obs, opsi]); if (hear) await hear(teks, obs, opsi); },
    perasaan: {ekspresi: () => 'kalem'},
    rasaAktif: {},
  };
  const context = vm.createContext(sandbox);
  vm.runInContext(kodeKendali, context);
  return {sandbox, calls, status, context,
    mundurKe: vm.runInContext('mundurKe', context),
    tulisUlang: vm.runInContext('tulisUlangBalasan', context),
    putarUlang: vm.runInContext('putarUlangKalimat', context),
    catatJawaban: vm.runInContext('catatJawaban', context)};
}

const percakapanAwal = [
  {role: 'user', content: 'Halo'},
  {role: 'assistant', content: 'Hai'},
  {role: 'user', content: 'Apa kabar?'},
  {role: 'assistant', content: 'Baik'},
];

test('M9 rewind asks confirmation, cuts chat and SQLite together, and clears session answer', async () => {
  const ing = ingatanPalsu(percakapanAwal);
  const k = buatKendali({riwayatChat: percakapanAwal, ingatan: ing, confirm: () => false,
    jawabanTerakhir: {teks: 'Baik', emo: 'senang'}});
  const batal = await k.mundurKe(0);
  assert.match(batal, /dibatalkan/);
  assert.equal(k.sandbox.riwayatChat.length, 4);
  assert.equal(ing.panggilan.length, 0);

  k.sandbox.confirm = () => true;
  const hasil = await k.mundurKe(0);
  assert.match(hasil, /3 pesan dihapus/);
  assert.deepEqual(ing.panggilan, [['potong', 1]]);
  assert.deepEqual(k.sandbox.riwayatChat.map(x => x.content), ['Halo']);
  assert.deepEqual(ing.db.riwayat.map(x => x.content), ['Halo']);
  assert.deepEqual(k.sandbox.S.history.map(x => x.content), ['Halo']);
  assert.equal(k.sandbox.S.jawabanTerakhir, null);
  assert.equal(k.calls.tampil, 1);
  assert.equal(k.status.textContent, hasil);

  const salah = await k.mundurKe(99);
  assert.match(salah, /tidak ditemukan/);
  k.sandbox.S.talking = true;
  const sibuk = await k.mundurKe(0);
  assert.match(sibuk, /Hentikan dulu/);
  assert.equal(ing.panggilan.length, 1);
  k.sandbox.S.talking = false;
  const terakhir = await buatKendali({riwayatChat: [{role: 'user', content: 'Halo'}], ingatan: ingatanPalsu([{role: 'user', content: 'Halo'}])}).mundurKe(0);
  assert.match(terakhir, /tidak ada yang dihapus/);
});

test('M9 rewrite removes the last assistant reply once and replays only the user turn', async () => {
  const ing = ingatanPalsu(percakapanAwal);
  const k = buatKendali({riwayatChat: percakapanAwal, ingatan: ing});
  const hasil = await k.tulisUlang();
  assert.match(hasil, /selesai ditulis ulang/);
  assert.deepEqual(ing.panggilan, [['hapusBalasan']]);
  assert.deepEqual(k.calls.hear.map(([t, o, p]) => ({t, obs: o, ulang: p?.ulang})),
    [{t: 'Apa kabar?', obs: null, ulang: true}]);
  assert.deepEqual(k.sandbox.riwayatChat.map(x => x.role), ['user', 'assistant', 'user']);
  assert.deepEqual(ing.db.riwayat.map(x => x.content), ['Halo', 'Hai', 'Apa kabar?']);
  assert.deepEqual(k.sandbox.S.history.map(x => x.content), ['Halo', 'Hai', 'Apa kabar?']);
  assert.equal(k.calls.tampil, 1);
  assert.equal(k.status.textContent, hasil);

  const tanpaBalasan = buatKendali({riwayatChat: [{role: 'user', content: 'Halo'}], ingatan: ingatanPalsu([{role: 'user', content: 'Halo'}])});
  assert.match(await tanpaBalasan.tulisUlang(), /Belum ada balasan/);
  assert.equal(tanpaBalasan.calls.hear.length, 0);

  const agentIng = ingatanPalsu(percakapanAwal);
  agentIng.keadaan = () => ({izin: {agent: true}, riwayat: agentIng.db.riwayat});
  const agent = buatKendali({riwayatChat: percakapanAwal, ingatan: agentIng});
  assert.match(await agent.tulisUlang(), /mode agent/);
  assert.equal(agentIng.panggilan.length, 0);
  assert.equal(agent.calls.hear.length, 0);

  const gagalHapus = ingatanPalsu(percakapanAwal);
  gagalHapus.hapusBalasanTerakhir = async () => { throw new Error('SQLite sibuk'); };
  const gagal = buatKendali({riwayatChat: percakapanAwal, ingatan: gagalHapus});
  assert.match(await gagal.tulisUlang(), /Gagal menghapus.*SQLite sibuk/);
  assert.equal(gagal.sandbox.riwayatChat.length, 4);
  assert.equal(gagal.calls.hear.length, 0);

  const belumTersimpan = ingatanPalsu(percakapanAwal);
  belumTersimpan.hapusBalasanTerakhir = async () => 0;
  const ditolak = buatKendali({riwayatChat: percakapanAwal, ingatan: belumTersimpan});
  assert.match(await ditolak.tulisUlang(), /dibatalkan/);
  assert.equal(ditolak.sandbox.riwayatChat.length, 4);
  assert.equal(ditolak.calls.hear.length, 0);
});

test('M9 replay re-speaks the last sentence with a chosen emotion without calling the model', async () => {
  const teks = 'Kalimat satu.|Kalimat dua.';
  const k = buatKendali({jawabanTerakhir: {teks, emo: 'senang'}});
  const speakRingkas = () => k.calls.speak.map(([t, e, p]) => ({t, e, ulang: p?.ulang}));
  let hasil = await k.putarUlang('marah');
  assert.deepEqual(speakRingkas(), [{t: 'Kalimat dua.', e: 'marah', ulang: true}]);
  assert.equal(k.sandbox.S.jawabanTerakhir.teks, teks, 'jawaban terakhir tidak ditimpa oleh putar ulang');
  assert.equal(k.sandbox.S.jawabanTerakhir.emo, 'senang');
  assert.match(hasil, /selesai diputar ulang/);
  assert.equal(k.calls.hear.length, 0, 'putar ulang tidak memanggil otak/percakapan');

  await k.putarUlang('');
  assert.deepEqual(speakRingkas().at(-1), {t: 'Kalimat dua.', e: 'senang', ulang: true});

  const kosong = buatKendali();
  assert.match(await kosong.putarUlang('marah'), /Belum ada jawaban/);
  assert.equal(kosong.calls.speak.length, 0);

  k.sandbox.S.talking = true;
  assert.match(await k.putarUlang('marah'), /Hentikan dulu/);
  assert.equal(k.calls.speak.length, 2);

  k.catatJawaban('Jawaban baru.', 'kalem');
  assert.equal(k.sandbox.S.jawabanTerakhir.teks, 'Jawaban baru.');
  k.catatJawaban('', 'marah');
  assert.equal(k.sandbox.S.jawabanTerakhir.teks, 'Jawaban baru.');
});

test('M9 speak stores the last answer once and replay does not overwrite it', async () => {
  const sandbox = {
    turn: 0,
    S: {jawabanTerakhir: null},
    amankanTeks: t => t,
    say: () => {},
    perasaan: {ekspresi: () => 'kalem'},
    rasaAktif: {},
    feel: () => null,
    mulaiBicara: () => {},
    ucapkan: async () => {},
    iteratorDaftar: daftar => { let i = 0; return {async next() { return i < daftar.length ? {done: false, value: daftar[i++]} : {done: true}; }}; },
    potongKalimat: s => [s ? [s] : [], ''],
    note: () => {},
    selesaiBicara: () => {},
  };
  const context = vm.createContext(sandbox);
  vm.runInContext(section('async function speak(', 'function listen(){'), context);
  const speak = vm.runInContext('speak', context);
  await speak('Halo.');
  assert.equal(sandbox.S.jawabanTerakhir.teks, 'Halo.');
  assert.equal(sandbox.S.jawabanTerakhir.emo, 'kalem');
  assert.ok(sandbox.S.jawabanTerakhir.waktu > 0);
  const tersimpan = sandbox.S.jawabanTerakhir;
  await speak('Ulang.', 'marah', {ulang: true});
  assert.deepEqual(sandbox.S.jawabanTerakhir, tersimpan, 'opsi ulang tidak menimpa jawaban terakhir');
  await speak('Jawaban baru.', 'senang');
  assert.equal(sandbox.S.jawabanTerakhir.teks, 'Jawaban baru.');
  assert.equal(sandbox.S.jawabanTerakhir.emo, 'senang');
});

/* ---------- barge-in ---------- */

test('M9 barge-in detection is off by default, needs AEC, and triggers after sustained speech', () => {
  assert.equal(AMBANG_BARGE_IN, .09);
  assert.equal(DURASI_BARGE_IN, .35);
  assert.deepEqual(bargeInDideteksi({rms: 1, mode: 'antre', talking: true, aec: true, dt: .5}),
    {akumulasi: 0, sela: false, aecKurang: false});
  assert.deepEqual(bargeInDideteksi({rms: 1, mode: 'henti', talking: false, aec: true, dt: .5}),
    {akumulasi: 0, sela: false, aecKurang: false});
  const tanpaAec = bargeInDideteksi({rms: 1, mode: 'henti', talking: true, aec: false, dt: .5});
  assert.equal(tanpaAec.sela, false);
  assert.equal(tanpaAec.aecKurang, true);
  assert.equal(tanpaAec.akumulasi, 0);

  let akumulasi = 0, sela = false, kapan = -1;
  for (let i = 0; i < 10 && !sela; i++) {
    const r = bargeInDideteksi({rms: AMBANG_BARGE_IN + .05, mode: 'henti', talking: true, aec: true, akumulasi, dt: .1});
    akumulasi = r.akumulasi;
    if (r.sela) { sela = true; kapan = i + 1; }
  }
  assert.equal(sela, true);
  assert.equal(kapan, 4);
  assert.equal(akumulasi, 0, 'akumulasi direset setelah selaan dipicu');

  const turun = bargeInDideteksi({rms: 0, mode: 'henti', talking: true, aec: true, akumulasi: .2, dt: .1});
  assert.equal(turun.sela, false);
  assert.ok(turun.akumulasi < .2 && turun.akumulasi >= 0);
});

function micBargeIn({mode = 'henti', echoCancellation = true} = {}) {
  const S = {awake: true, talking: false, busy: false};
  const el = () => ({textContent: '', style: {}});
  const notes = [];
  let potong = null;
  let saat = 0;
  const stt = {
    siap: async () => true,
    pemotong: () => ({masuk() {}, ulang() {}, get menangkap() { return false; }, sejauhIni: () => null}),
    mulaiRekam: async cb => {
      potong = cb;
      return {stream: {getAudioTracks: () => [{getSettings: () => ({echoCancellation})}]},
        ctx: {close() {}}, node: {disconnect() {}}};
    },
    tulisUcapan: async () => '',
  };
  let modeKini = mode;
  const mic = buatMikrofon({state: S, el, boleh: () => true, catat: () => {}, dengar: () => {},
    note: t => notes.push(t), stt, modeBargeIn: () => modeKini,
    saatBargeIn: () => { saat++; S.talking = false; }});
  return {mic, S, notes, potong: () => potong, jumlahSaat: () => saat, ubahMode: m => { modeKini = m; }};
}

test('M9 local microphone barge-in stays silent without AEC and interrupts only in henti mode', async () => {
  const tanpaAec = micBargeIn({mode: 'henti', echoCancellation: false});
  await tanpaAec.mic.mulai();
  tanpaAec.S.talking = true;
  const keras = new Float32Array(320).fill(.2);
  for (let i = 0; i < 25; i++) tanpaAec.potong()(keras);
  assert.equal(tanpaAec.jumlahSaat(), 0, 'tanpa AEC mikrofon tidak memicu selaan');
  assert.ok(tanpaAec.notes.some(n => /echo cancellation/.test(n)), 'catatan jujur saat AEC tidak tersedia');
  tanpaAec.mic.matikan();

  const siap = micBargeIn({mode: 'henti', echoCancellation: true});
  await siap.mic.mulai();
  siap.S.talking = true;
  for (let i = 0; i < 10; i++) siap.potong()(keras);
  assert.equal(siap.jumlahSaat(), 0, 'suara singkat (0,2 dtk) belum memicu selaan');
  assert.equal(siap.S.talking, true);
  for (let i = 0; i < 9; i++) siap.potong()(keras);
  assert.equal(siap.jumlahSaat(), 1, 'suara bertahan memicu selaan satu kali');
  assert.equal(siap.S.talking, false);
  assert.equal(siap.notes.some(n => /echo cancellation/.test(n)), false);
  for (let i = 0; i < 10; i++) siap.potong()(keras);
  assert.equal(siap.jumlahSaat(), 1, 'tidak memicu berulang setelah berhenti bicara');

  siap.ubahMode('antre');
  siap.S.talking = true;
  for (let i = 0; i < 25; i++) siap.potong()(keras);
  assert.equal(siap.jumlahSaat(), 1, 'mode antre bawaan tidak menyela');
  siap.mic.matikan();
});

/* ---------- UI ---------- */

test('M9 chat control UI, viseme module and barge-in setting are wired with safe defaults', () => {
  for (const bagian of ['id="panelkendali"', 'id="tulisulang"', 'id="putarulang"', 'id="putarulangemo"',
    'id="kendalistatus"', 'id="bargein"', '<option value="antre">Biarkan Ringly selesai dulu (bawaan)</option>',
    '<option value="henti">Hentikan Ringly saat aku mulai bicara</option>',
    '<script type="module" src="/viseme.js"></script>', 'Selaan hanya mungkin dengan STT lokal dan echo cancellation browser']) {
    assert.ok(html.includes(bagian), 'elemen M9 hilang: ' + bagian);
  }
  assert.ok(html.includes("$('tulisulang').onclick = () => tulisUlangBalasan();"));
  assert.ok(html.includes("$('putarulang').onclick = () => putarUlangKalimat($('putarulangemo')?.value || '');"));
  assert.ok(html.includes("sel.value = modeBargeIn;"));
  assert.ok(html.includes("modeBargeIn = pilihan.includes(tersimpan) ? tersimpan : 'antre';"));
  assert.ok(html.includes('modeBargeIn: () => modeBargeIn,'));
  assert.ok(html.includes('saatBargeIn: () => { if (S.talking || S.busy) hentikan(); },'));
  assert.ok(html.includes('globalThis.RinglyViseme?.bentukMulut?.('));
  assert.ok(html.includes('S.ucapTeks = kini.teks; S.ucapMulai = performance.now();'));
  assert.ok(html.includes('S.ucapTeks = teks; S.ucapMulai = performance.now();'));
  assert.ok(html.includes('mundur.onclick = () => { mundurKe(i); };'));
  assert.ok(html.includes('if (!opsi.ulang) S.jawabanTerakhir ='));
  assert.ok(html.includes('catatJawaban,'));
  // perilaku bawaan tetap: seluruh balasan tidak diblokir saat selaan antre
  assert.ok(html.indexOf("if (pendamping && tawaranProaktifAktif && pendamping.alahPenolakan?.(t))") < 0);
  assert.ok(html.includes("const ulang = !!opsi?.ulang;"));
});
