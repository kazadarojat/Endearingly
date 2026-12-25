import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {normalisasiVisual, buatKaomoji, muatChibi, GESTUR_VISUAL} from '../tampilan.js';
import * as chibi from '../chibi.js';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
function section(start, end) {
  const from = html.indexOf(start), to = html.indexOf(end, from);
  assert.ok(from >= 0 && to > from, 'UI section must exist: ' + start);
  return html.slice(from, to);
}

/* ---------- kontrak renderer ---------- */

test('M4 4.1 visual contract normalizes values, status and gestures', () => {
  assert.deepEqual(normalisasiVisual(), {
    mood: 'santai', status: 'siap', t: 0, ex: 0, ey: 0, mulut: 0, gestur: 'diam', tenang: false,
  });
  assert.deepEqual(normalisasiVisual({mood: '', status: 'ngawur', t: NaN, ex: 9, ey: -9, mulut: 7, gestur: 'terbang', tenang: 1}), {
    mood: 'santai', status: 'siap', t: 0, ex: 1, ey: -1, mulut: 1, gestur: 'diam', tenang: true,
  });
  assert.equal(normalisasiVisual({mood: 'tidur'}).status, 'tidur');
  assert.equal(normalisasiVisual({status: 'mendengarkan'}).gestur, 'dengar');
  assert.equal(normalisasiVisual({status: 'berpikir'}).gestur, 'pikir');
  assert.equal(normalisasiVisual({status: 'berbicara'}).gestur, 'bicara');
  assert.equal(normalisasiVisual({status: 'siap', mood: 'sapa'}).gestur, 'lambai');
  assert.equal(normalisasiVisual({mood: 'tidur', ex: Infinity, ey: -Infinity, mulut: -2, tenang: 0}).ex, 0);
  assert.equal(normalisasiVisual({mulut: -2}).mulut, 0);
  assert.equal(normalisasiVisual({tenang: 0}).tenang, false);

  // pose baru: pemetaan mood -> gestur hanya berlaku saat siap; status tetap diutamakan
  const poseMood = {
    sapa: 'lambai', hormat: 'hormat', berdoa: 'doa', tunduk: 'tunduk', menunjuk: 'tunjuk', menari: 'tari',
    menghibur: 'tepuk', genit: 'hati', merajuk: 'tutupmuka', kedinginan: 'tutupmuka', kegerahan: 'buka', berbisik: 'buka',
  };
  for (const [mood, gestur] of Object.entries(poseMood)) {
    assert.equal(normalisasiVisual({mood}).gestur, gestur, `mood ${mood} memakai pose ${gestur}`);
    assert.equal(normalisasiVisual({mood, status: 'berbicara'}).gestur, 'bicara', 'status bicara mengalahkan pose mood');
    assert.equal(normalisasiVisual({mood, status: 'berpikir'}).gestur, 'pikir');
    assert.equal(normalisasiVisual({mood, status: 'mendengarkan'}).gestur, 'dengar');
    assert.equal(normalisasiVisual({mood, status: 'tidur'}).gestur, 'diam');
  }
  assert.equal(normalisasiVisual({mood: 'santai'}).gestur, 'diam');
  assert.equal(normalisasiVisual({mood: 'hormat', gestur: 'terbang'}).gestur, 'hormat', 'gestur tak dikenal kembali ke bawaan mood');
  assert.equal(GESTUR_VISUAL.length, 15);
  for (const g of ['tepuk', 'hormat', 'tunduk', 'doa', 'tunjuk', 'hati', 'buka', 'tari', 'tutupmuka', 'mohon']) {
    assert.ok(GESTUR_VISUAL.includes(g), 'gestur visual ' + g + ' tersedia');
  }
});

/* ---------- Kaomoji ---------- */

function ctxCatat() {
  const calls = [];
  let depth = 0;
  return {
    calls, fillStyle: '', shadowColor: '', shadowBlur: 0, globalAlpha: 1, textAlign: '', textBaseline: '',
    measureText: t => ({width: String(t).length * 10}),
    fillText(t, x, y) { calls.push({op: 'fillText', text: String(t), x, y, alpha: this.globalAlpha, depth}); },
    save() { depth++; calls.push({op: 'save'}); },
    restore() { depth--; calls.push({op: 'restore'}); },
    translate(x, y) { calls.push({op: 'translate', x, y}); },
    rotate(a) { calls.push({op: 'rotate', a}); },
    scale(x, y) { calls.push({op: 'scale', x, y}); },
  };
}
const teksWajah = g => g.calls.filter(c => c.op === 'fillText' && c.depth > 0).map(c => c.text);

test('M4 4.2 Kaomoji distinguishes listening, thinking and speaking, and closes its mouth when silent', () => {
  const moods = {
    tidur: {f: ['(－_－) zzZ'], c: '#8899aa', ms: 1000},
    santai: {f: ['(´｡• ᵕ •｡`)'], c: '#ffffff', ms: 1000},
    bicara: {f: ['OPEN-1', 'OPEN-2'], diam: 'CLOSED', c: '#6ef3ff', ms: 100, deco: '★'},
  };
  const r = buatKaomoji(moods);
  const hangat = ctxCatat();
  r.gambar(hangat, 400, 400, {mood: 'santai', status: 'siap', t: 0});
  for (const status of ['mendengarkan', 'berpikir', 'berbicara']) {
    const g = ctxCatat();
    r.gambar(g, 400, 400, {mood: 'santai', status, t: 500, mulut: 0});
    const caption = g.calls.find(c => c.op === 'fillText' && c.depth > 0 && c.text === status);
    assert.ok(caption && caption.alpha > 0, 'status ' + status + ' harus tampil sebagai teks');
  }
  const siap = ctxCatat();
  r.gambar(siap, 400, 400, {mood: 'santai', status: 'siap', t: 500});
  assert.ok(!teksWajah(siap).includes('mendengarkan'));
  assert.ok(!teksWajah(siap).includes('berpikir'));
  assert.ok(!teksWajah(siap).includes('berbicara'));

  const b = buatKaomoji(moods);
  const pemanasan = ctxCatat();
  b.gambar(pemanasan, 400, 400, {mood: 'bicara', status: 'siap', t: 0});
  const hening = ctxCatat();
  b.gambar(hening, 400, 400, {mood: 'bicara', status: 'berbicara', t: 500, mulut: 0});
  assert.ok(teksWajah(hening).includes('CLOSED'));
  assert.ok(!teksWajah(hening).some(t => t.startsWith('OPEN')));
  const hampirHening = ctxCatat();
  b.gambar(hampirHening, 400, 400, {mood: 'bicara', status: 'berbicara', t: 500, mulut: .06});
  assert.ok(teksWajah(hampirHening).includes('CLOSED'));
  const bersuara = ctxCatat();
  b.gambar(bersuara, 400, 400, {mood: 'bicara', status: 'berbicara', t: 500, mulut: .8});
  assert.ok(teksWajah(bersuara).some(t => t.startsWith('OPEN')));
  assert.ok(!teksWajah(bersuara).includes('CLOSED'));

  // di luar status bicara, nilai mulut tidak membuka frame bicara
  const c1 = buatKaomoji(moods), c2 = buatKaomoji(moods);
  const p1 = ctxCatat(), p2 = ctxCatat();
  c1.gambar(p1, 400, 400, {mood: 'bicara', status: 'siap', t: 0});
  c2.gambar(p2, 400, 400, {mood: 'bicara', status: 'siap', t: 0});
  const k1 = ctxCatat(), k2 = ctxCatat();
  c1.gambar(k1, 400, 400, {mood: 'bicara', status: 'siap', t: 500, mulut: 0});
  c2.gambar(k2, 400, 400, {mood: 'bicara', status: 'siap', t: 500, mulut: 1});
  assert.deepEqual(k1.calls, k2.calls);
});

test('M4 4.3 Kaomoji reduced motion is static but keeps status and mouth state', () => {
  const moods = {
    tidur: {f: ['(－_－) zzZ'], c: '#8899aa', ms: 1000},
    santai: {f: ['(´｡• ᵕ •｡`)'], c: '#ffffff', ms: 1000, deco: '★'},
    bicara: {f: ['OPEN-1', 'OPEN-2'], diam: 'CLOSED', c: '#6ef3ff', ms: 100, deco: '★'},
  };
  const r = buatKaomoji(moods);
  r.gambar(ctxCatat(), 400, 400, {mood: 'santai', status: 'siap', t: 0, tenang: true});
  const g1 = ctxCatat(), g2 = ctxCatat();
  r.gambar(g1, 400, 400, {mood: 'santai', status: 'mendengarkan', t: 1000, tenang: true, ex: .3});
  r.gambar(g2, 400, 400, {mood: 'santai', status: 'mendengarkan', t: 9000, tenang: true, ex: .3});
  assert.deepEqual(g1.calls, g2.calls, 'dengan kurangi gerak, waktu tidak mengubah gambar');
  assert.ok(!g1.calls.some(c => c.op === 'fillText' && c.text === '★'), 'hiasan dekoratif tidak digambar saat kurangi gerak');
  assert.ok(teksWajah(g1).includes('mendengarkan'));

  const bergerak = buatKaomoji(moods);
  bergerak.gambar(ctxCatat(), 400, 400, {mood: 'santai', status: 'siap', t: 0});
  const m1 = ctxCatat(), m2 = ctxCatat();
  bergerak.gambar(m1, 400, 400, {mood: 'santai', status: 'mendengarkan', t: 1000, ex: .3});
  bergerak.gambar(m2, 400, 400, {mood: 'santai', status: 'mendengarkan', t: 9000, ex: .3});
  assert.notDeepEqual(m1.calls, m2.calls);
  assert.ok(m1.calls.some(c => c.op === 'fillText' && c.text === '★'));

  const tenang = buatKaomoji(moods);
  tenang.gambar(ctxCatat(), 400, 400, {mood: 'bicara', status: 'siap', t: 0, tenang: true});
  const t1 = ctxCatat(), t2 = ctxCatat();
  tenang.gambar(t1, 400, 400, {mood: 'bicara', status: 'berbicara', t: 1000, tenang: true, mulut: .8});
  tenang.gambar(t2, 400, 400, {mood: 'bicara', status: 'berbicara', t: 9000, tenang: true, mulut: .8});
  assert.deepEqual(t1.calls, t2.calls);
  assert.ok(teksWajah(t1).includes('OPEN-1'));
  const t3 = ctxCatat();
  tenang.gambar(t3, 400, 400, {mood: 'bicara', status: 'berbicara', t: 1000, tenang: true, mulut: 0});
  assert.ok(teksWajah(t3).includes('CLOSED'));
});

/* ---------- Chibi ---------- */

function ctxChibi(catatan = null) {
  const grad = {addColorStop() {}};
  const mat = {a: 1, b: 0, c: 0, d: 1, e: 0, f: 0, inverse() { return this; }, transformPoint(p) { return p; }, multiply() { return this; }};
  const target = {
    fillStyle: '', strokeStyle: '', shadowColor: '', shadowBlur: 0, globalAlpha: 1,
    textAlign: '', textBaseline: '', lineJoin: '', lineCap: '', lineWidth: 1, font: '',
    measureText(t) { return {width: String(t).length * 10}; },
    createRadialGradient() { return grad; },
    createLinearGradient() { return grad; },
    getTransform() { return mat; },
  };
  return new Proxy(target, {
    get(t, p) {
      if (p in t) return t[p];
      return (...args) => { if (catatan && typeof p === 'string') catatan.push([p, ...args]); };
    },
    set(t, p, v) {
      t[p] = v;
      if (catatan && typeof p === 'string' && p !== 'fillStyle' && p !== 'strokeStyle') catatan.push(['set', p, v]);
      return true;
    },
  });
}
function gambarChibi(catatan, opsi) {
  const g = ctxChibi(catatan);
  chibi.hentikan();
  chibi.gambar(g, 480, 360, opsi);
  return catatan;
}

test('M4 4.2 Chibi gestures distinguish listening, thinking and speaking; mouth only opens while speaking', () => {
  const dasar = {mood: 'santai', t: 1000, tenang: true, ex: 0, ey: 0};
  const dengar = gambarChibi([], {...dasar, status: 'mendengarkan', gestur: 'dengar', mulut: 0});
  const pikir = gambarChibi([], {...dasar, status: 'berpikir', gestur: 'pikir', mulut: 0});
  const bicara = gambarChibi([], {...dasar, status: 'berbicara', gestur: 'bicara', mulut: .7});
  const diam = gambarChibi([], {...dasar, status: 'siap', gestur: 'diam', mulut: 0});
  assert.notDeepEqual(dengar, pikir);
  assert.notDeepEqual(pikir, bicara);
  assert.notDeepEqual(diam, dengar);

  const hening = gambarChibi([], {...dasar, status: 'berbicara', gestur: 'diam', mulut: 0});
  const diamBermulut = gambarChibi([], {...dasar, status: 'siap', gestur: 'diam', mulut: .9});
  assert.deepEqual(hening, diamBermulut, 'mulut tertutup saat suara berhenti dan tidak membuka di luar bicara');
  const terbuka = gambarChibi([], {...dasar, status: 'berbicara', gestur: 'diam', mulut: .9});
  assert.notDeepEqual(hening, terbuka);

  const poseKhas = ['lambai', 'tepuk', 'hormat', 'tunduk', 'doa', 'tunjuk', 'hati', 'buka', 'tari', 'tutupmuka', 'mohon'];
  const hasil = poseKhas.map(g => gambarChibi([], {...dasar, gestur: g, mulut: 0}));
  hasil.forEach((catatan, i) => assert.ok(catatan.length > 100, 'pose ' + poseKhas[i] + ' menggambar tubuh lengkap'));
  assert.equal(new Set(hasil.map(c => JSON.stringify(c))).size, poseKhas.length, 'setiap pose punya siluet berbeda');
  const beku = poseKhas.map(g => gambarChibi([], {...dasar, gestur: g, t: 9000, tenang: true}));
  assert.deepEqual(beku, hasil, 'pose beku saat kurangi gerak');
  assert.notDeepEqual(
    gambarChibi([], {...dasar, gestur: 'tari', tenang: false, t: 1000}),
    gambarChibi([], {...dasar, gestur: 'tari', tenang: false, t: 1600}), 'pose menari bergerak saat gerak aktif');

  // semua mood baru dapat digambar dan tidak bergerak saat kurangi gerak
  for (const mood of ['menang', 'hormat', 'berdoa', 'tunduk', 'kedinginan', 'kegerahan', 'berbisik', 'merajuk', 'menunjuk', 'menari', 'genit', 'menghibur']) {
    const a = gambarChibi([], {mood, status: 'siap', t: 1000, tenang: true});
    const b = gambarChibi([], {mood, status: 'siap', t: 9000, tenang: true});
    assert.ok(a.length > 100, 'mood ' + mood + ' menggambar chibi lengkap');
    assert.deepEqual(a, b, 'mood ' + mood + ' beku saat kurangi gerak');
  }
});

test('M4 4.3 Chibi drawing is deterministic and freezes motion while keeping gaze, gesture and mouth', () => {
  const opsi = {mood: 'senang', status: 'berbicara', gestur: 'bicara', t: 1000, ex: .4, ey: -.2, mulut: .7};
  const a = gambarChibi([], opsi);
  const b = gambarChibi([], opsi);
  assert.deepEqual(a, b);

  const beku1 = gambarChibi([], {...opsi, tenang: true});
  const beku2 = gambarChibi([], {...opsi, t: 9000, tenang: true});
  assert.deepEqual(beku1, beku2);
  const bergerak = gambarChibi([], {...opsi, tenang: false});
  const bergerak2 = gambarChibi([], {...opsi, t: 9000, tenang: false});
  assert.notDeepEqual(bergerak, bergerak2);

  // selama kurangi gerak, pandangan dan gestur tetap mengikuti keadaan
  const lihatKiri = gambarChibi([], {...opsi, tenang: true, ex: -.8, ey: .2});
  assert.notDeepEqual(beku1, lihatKiri);
  const menoleh = gambarChibi([], {...opsi, tenang: true, gestur: 'pikir'});
  assert.notDeepEqual(beku1, menoleh);
});

/* ---------- bukaMulut ---------- */

function buatKonteksMulut() {
  const sandbox = {
    S: {talking: true, loading: false},
    gelombang: new Float32Array(512),
    analis: null, player: null, speechSynthesis: {speaking: false, paused: false}, kurangiGerak: false,
  };
  const context = vm.createContext(sandbox);
  vm.runInContext(section('function bukaMulut(t){', 'async function playBlob'), context);
  return {sandbox, bukaMulut: vm.runInContext('bukaMulut', context)};
}

test('M4 4.2 mouth amplitude drops to zero when audio or speech has stopped', () => {
  const {sandbox, bukaMulut} = buatKonteksMulut();
  sandbox.S.talking = false;
  assert.equal(bukaMulut(90), 0);
  sandbox.S.talking = true;
  sandbox.S.loading = true;
  assert.equal(bukaMulut(90), 0);
  sandbox.S.loading = false;
  assert.equal(bukaMulut(90), 0);
  sandbox.player = {paused: true, ended: false};
  assert.equal(bukaMulut(90), 0);
  sandbox.player = {paused: false, ended: true};
  assert.equal(bukaMulut(90), 0);
  sandbox.speechSynthesis.speaking = true;
  assert.ok(bukaMulut(90) > 0);
  sandbox.speechSynthesis.paused = true;
  assert.equal(bukaMulut(90), 0);
  sandbox.speechSynthesis.paused = false;
  sandbox.kurangiGerak = true;
  assert.equal(bukaMulut(90), .35);
  sandbox.kurangiGerak = false;

  sandbox.analis = {getFloatTimeDomainData(a) { a.fill(.05); }};
  sandbox.player = {paused: false, ended: false};
  assert.ok(Math.abs(bukaMulut(100) - .3) < 1e-6);
  sandbox.analis.getFloatTimeDomainData = a => a.fill(1);
  assert.equal(bukaMulut(100), 1);
  delete sandbox.speechSynthesis;
  sandbox.analis = null;
  sandbox.player = null;
  assert.equal(bukaMulut(90), 0);
});

/* ---------- status, mood, dan kurangi gerak di index ---------- */

function buatKonteksVisual({simpan = {}, sistemTenang = false, sekarang = 1000000} = {}) {
  const store = new Map(Object.entries(simpan));
  const classes = [];
  const listeners = {};
  let now = sekarang;
  const kotak = {checked: false, onchange: null};
  const sandbox = {
    S: {awake: true, preview: null, surprisedUntil: 0, happyUntil: 0, emo: null, emoUntil: 0,
      lastSeen: sekarang, lastHeard: sekarang, face: null, aktivitas: null,
      loading: false, talking: false, busy: false, transcribing: false, listening: false, capturing: false},
    perasaan: {ekspresi: () => null}, rasaAktif: {},
    document: {body: {classList: {toggle: (nama, aktif) => classes.push([nama, !!aktif])}}},
    $: id => id === 'kurangigerak' ? kotak : {},
    localStorage: {
      getItem: k => store.has(k) ? store.get(k) : null,
      setItem: (k, v) => store.set(k, String(v)),
    },
    matchMedia: () => ({
      get matches() { return sistemTenang; },
      addEventListener: (jenis, fn) => { listeners[jenis] = fn; },
    }),
    Date: {now: () => now},
  };
  const context = vm.createContext(sandbox);
  vm.runInContext(section('const MOODS = {', 'function feel('), context);
  vm.runInContext(section('let ex = 0, ey = 0;', '// --- renderer:'), context);
  const run = kode => vm.runInContext(kode, context);
  return {sandbox, store, classes, listeners, kotak, run, setNow: v => { now = v; }};
}

test('M4 4.2 turn status is deterministic and distinguishes listening, thinking and speaking', () => {
  const {sandbox, run} = buatKonteksVisual();
  const S = sandbox.S;
  const status = () => run('statusWajah()');
  const gestur = () => { const st = status(); return run(`gesturWajah(${JSON.stringify(st)}, 'santai')`); };
  assert.equal(status(), 'siap');
  assert.equal(gestur(), 'diam');
  for (const [mood, g] of Object.entries({
    sapa: 'lambai', hormat: 'hormat', berdoa: 'doa', tunduk: 'tunduk', menunjuk: 'tunjuk', menari: 'tari',
    menghibur: 'tepuk', genit: 'hati', merajuk: 'tutupmuka', kedinginan: 'tutupmuka', kegerahan: 'buka', berbisik: 'buka',
  })) {
    assert.equal(run(`gesturWajah('siap', ${JSON.stringify(mood)})`), g, 'gesturWajah untuk ' + mood);
    assert.equal(run(`gesturWajah('berpikir', ${JSON.stringify(mood)})`), 'pikir', 'status berpikir menang atas pose mood');
    assert.equal(run(`gesturWajah('berbicara', ${JSON.stringify(mood)})`), 'bicara');
  }
  assert.equal(run(`gesturWajah('siap', 'santai')`), 'diam');
  assert.equal(run(`gesturWajah('tidur', 'menari')`), 'diam');

  S.listening = true;
  assert.equal(status(), 'mendengarkan');
  assert.equal(gestur(), 'dengar');
  S.listening = false;
  S.capturing = true;
  assert.equal(status(), 'mendengarkan');
  S.capturing = false;

  S.busy = true;
  assert.equal(status(), 'berpikir');
  assert.equal(gestur(), 'pikir');
  S.transcribing = true;
  assert.equal(status(), 'berpikir');
  S.busy = false; S.transcribing = false;

  S.talking = true; S.busy = true;
  assert.equal(status(), 'berbicara');
  assert.equal(gestur(), 'bicara');
  S.loading = true;
  assert.equal(status(), 'berpikir');
  S.loading = false;
  S.talking = false; S.busy = false;

  S.awake = false;
  assert.equal(status(), 'tidur');
  S.awake = true;
  S.listening = true;
  S.talking = true;
  assert.equal(status(), 'berbicara');
});

test('M4 4.2 expression follows the activity and response, not a random pick', () => {
  const {sandbox, run} = buatKonteksVisual();
  const S = sandbox.S;
  S.lastSeen = S.lastHeard = 1000000;
  assert.equal(run('mood(18000)'), 'kalem');
  assert.equal(run('mood(30000)'), 'nyanyi');
  assert.equal(run('mood(18000)'), 'kalem');
  assert.doesNotMatch(section('function statusWajah(){', '// --- renderer:'), /Math\.random/);

  S.aktivitas = {jenis: 'diam'};
  assert.equal(run('mood(30000)'), 'santai');
  S.aktivitas = {jenis: 'fokus'};
  assert.equal(run('mood(30000)'), 'kalem');
  S.aktivitas = null;

  S.listening = true;
  assert.equal(run('mood(0)'), 'kedip');
  assert.equal(run('mood(500)'), 'santai');
  S.emo = 'senang'; S.emoUntil = 1000000 + 5000;
  assert.equal(run('mood(500)'), 'senang', 'emosi respons tetap terlihat saat mendengarkan');
  S.emo = null; S.emoUntil = 0;
  S.listening = false;

  S.busy = true;
  assert.equal(run('mood(500)'), 'mikir');
  S.talking = true; S.emo = 'sedih'; S.emoUntil = 1000000 + 5000;
  assert.equal(run('mood(500)'), 'sedih', 'ekspresi saat berbicara tidak bertentangan dengan emosi jawaban');
  S.emo = null; S.emoUntil = 0;
  assert.equal(run('mood(500)'), 'bicara');
  S.talking = false; S.busy = false;

  S.surprisedUntil = 1000000 + 1000;
  assert.equal(run('mood(500)'), 'malu');
  S.surprisedUntil = 0;
  S.happyUntil = 1000000 + 1000;
  assert.equal(run('mood(500)'), 'sapa');
  S.happyUntil = 0;
  S.preview = 'manja';
  assert.equal(run('mood(500)'), 'manja');
  S.preview = null;
  S.awake = false;
  assert.equal(run('mood(500)'), 'tidur');
});

test('M4 4.3 reduced motion follows system preference, remembers manual choice and disables blinking', () => {
  const online = buatKonteksVisual();
  assert.equal(online.run('kurangiGerak'), false);
  assert.deepEqual(online.classes[0], ['tenang', false]);
  online.run('aturGerak(true)');
  assert.equal(online.run('kurangiGerak'), true);
  assert.equal(online.store.get('kurangiGerak'), '1');
  assert.equal(online.kotak.checked, true);
  assert.deepEqual(online.classes.at(-1), ['tenang', true]);
  online.sandbox.S.listening = true;
  assert.equal(online.run('mood(0)'), 'santai', 'kedip dimatikan saat kurangi gerak');
  online.run('aturGerak(false)');
  assert.equal(online.store.get('kurangiGerak'), '0');

  const sistem = buatKonteksVisual({sistemTenang: true});
  assert.equal(sistem.run('kurangiGerak'), true);
  assert.deepEqual(sistem.classes[0], ['tenang', true]);
  sistem.listeners.change({matches: false});
  assert.equal(sistem.run('kurangiGerak'), false);
  assert.equal(sistem.store.has('kurangiGerak'), false);

  const manual = buatKonteksVisual({simpan: {kurangiGerak: '1'}, sistemTenang: false});
  assert.equal(manual.run('kurangiGerak'), true);
  manual.listeners.change({matches: false});
  assert.equal(manual.run('kurangiGerak'), true, 'pilihan manual tidak ditimpa perubahan sistem');
});

/* ---------- pergantian mode, kegagalan renderer, dan keyboard ---------- */

function tombolMode(nama, disabled = false) {
  return {
    dataset: nama ? {mode: nama} : {}, disabled, attrs: {}, aktif: false,
    classList: {toggle(k, on) { if (k === 'aktif') this._tbl.aktif = !!on; }},
    setAttribute(k, v) { this.attrs[k] = v; },
    focus() { this.focused = true; },
    click() { this.clicked = (this.clicked || 0) + 1; },
  };
}
function tombolDenganClass(nama, disabled = false) {
  const b = tombolMode(nama, disabled);
  b.classList._tbl = b;
  return b;
}

function buatKonteksMode({renderer = null, modul, siapTampilan = null, simpan = {}} = {}) {
  const store = new Map(Object.entries(simpan));
  const grup = {children: [tombolDenganClass('chibi'), tombolDenganClass('kaomoji'), tombolDenganClass('live2d'), tombolDenganClass(null)], addEventListener() {}};
  const panel = {hidden: false};
  const notes = [], panelGaya = [];
  const sandbox = {
    S: {mode: 'chibi', memori: {fakta: ['kopi']}, persona: {nama: 'Ringly', sifat: 'hangat'}, izin: {simpan: true, mikrofon: true}},
    MOODS: {santai: {f: ['(・_・)']}},
    renderer,
    modulTampilan: modul,
    siapTampilan: siapTampilan || Promise.resolve(modul),
    localStorage: {
      getItem: k => store.has(k) ? store.get(k) : null,
      setItem: (k, v) => store.set(k, String(v)),
    },
    $: id => id === 'mode' ? grup : id === 'panelgaya' ? panel : {},
    isiPanelGaya: () => panelGaya.push('isi'),
    note: teks => notes.push(teks),
  };
  const context = vm.createContext(sandbox);
  vm.runInContext(section('let modeGen = 0;', 'function navigasiGrup('), context);
  return {sandbox, grup, panel, store, notes, panelGaya, pilihMode: vm.runInContext('pilihMode', context)};
}

test('M4 4.1 switching renderer releases the old mode and does not touch memory, persona or permissions', async () => {
  const log = [];
  const lama = {nama: 'kaomoji', hentikan() { log.push('hentikan:lama'); }};
  const chibiBaru = {nama: 'chibi', pilihan: {rambut: {label: 'Model rambut'}}, bawaan: {rambut: 'panjang'}, hentikan() { log.push('hentikan:chibi'); }};
  const kaomojiBaru = {nama: 'kaomoji', hentikan() { log.push('hentikan:kaomoji'); }};
  const modul = {
    muatChibi: async () => { log.push('muat:chibi'); return chibiBaru; },
    buatKaomoji: () => { log.push('buat:kaomoji'); return kaomojiBaru; },
  };
  const h = buatKonteksMode({renderer: lama, modul});
  const sebelum = structuredClone({memori: h.sandbox.S.memori, persona: h.sandbox.S.persona, izin: h.sandbox.S.izin});

  await h.pilihMode('chibi');
  assert.equal(h.sandbox.renderer, chibiBaru);
  assert.equal(h.sandbox.S.mode, 'chibi');
  assert.deepEqual(log, ['hentikan:lama', 'muat:chibi']);
  assert.equal(h.panel.hidden, false);
  assert.equal(h.panelGaya.length, 1);
  assert.equal(h.grup.children[0].attrs['aria-pressed'], 'true');
  assert.equal(h.grup.children[1].attrs['aria-pressed'], 'false');
  assert.equal(h.store.get('mode2'), 'chibi');

  await h.pilihMode('kaomoji');
  assert.equal(h.sandbox.renderer, kaomojiBaru);
  assert.equal(h.sandbox.S.mode, 'kaomoji');
  assert.deepEqual(log, ['hentikan:lama', 'muat:chibi', 'hentikan:chibi', 'buat:kaomoji']);
  assert.equal(h.panel.hidden, true);
  assert.equal(h.grup.children[0].attrs['aria-pressed'], 'false');
  assert.equal(h.grup.children[1].attrs['aria-pressed'], 'true');
  assert.equal(h.store.get('mode2'), 'kaomoji');
  assert.deepEqual({memori: h.sandbox.S.memori, persona: h.sandbox.S.persona, izin: h.sandbox.S.izin}, sebelum);

  // renderer yang gagal dibersihkan tidak menghalangi mode baru
  const rusak = {nama: 'kaomoji', hentikan() { throw new Error('gagal bersih'); }};
  const h2 = buatKonteksMode({renderer: rusak, modul});
  await h2.pilihMode('chibi');
  assert.equal(h2.sandbox.renderer, chibiBaru);
});

test('M4 4.1 Live2D mode switches, hides Chibi styling, persists and falls back cleanly', async () => {
  const log = [];
  const lama = {nama: 'kaomoji', hentikan() { log.push('hentikan:lama'); }};
  const live2dBaru = {nama: 'live2d', hentikan() { log.push('hentikan:live2d'); }};
  const kaomojiBaru = {nama: 'kaomoji', hentikan() { log.push('hentikan:kaomoji'); }};
  const modul = {
    muatChibi: async () => { throw new Error('tidak dipakai'); },
    muatLive2d: async () => { log.push('muat:live2d'); return live2dBaru; },
    buatKaomoji: () => { log.push('buat:kaomoji'); return kaomojiBaru; },
  };
  const h = buatKonteksMode({renderer: lama, modul});
  await h.pilihMode('live2d');
  assert.equal(h.sandbox.renderer, live2dBaru);
  assert.equal(h.sandbox.S.mode, 'live2d');
  assert.deepEqual(log, ['hentikan:lama', 'muat:live2d']);
  assert.equal(h.panel.hidden, true);
  assert.equal(h.grup.children[0].attrs['aria-pressed'], 'false');
  assert.equal(h.grup.children[1].attrs['aria-pressed'], 'false');
  assert.equal(h.grup.children[2].attrs['aria-pressed'], 'true');
  assert.equal(h.store.get('mode2'), 'live2d');

  await h.pilihMode('kaomoji');
  assert.equal(h.sandbox.renderer, kaomojiBaru);
  assert.deepEqual(log, ['hentikan:lama', 'muat:live2d', 'hentikan:live2d', 'buat:kaomoji']);
  assert.equal(h.grup.children[2].attrs['aria-pressed'], 'false');
  assert.equal(h.grup.children[1].attrs['aria-pressed'], 'true');

  const cadangan = {nama: 'kaomoji', hentikan() {}};
  const gagal = buatKonteksMode({
    renderer: lama,
    modul: {muatLive2d: async () => { throw new Error('rig rusak'); }, buatKaomoji: () => cadangan},
  });
  await gagal.pilihMode('live2d');
  assert.equal(gagal.sandbox.renderer, cadangan);
  assert.equal(gagal.sandbox.S.mode, 'kaomoji');
  assert.ok(gagal.notes.some(n => /Mode Live2D gagal dimuat: rig rusak/.test(n) && /kembali ke Kaomoji/.test(n)));
  assert.equal(gagal.store.get('mode2'), 'kaomoji');
  assert.equal(gagal.grup.children[2].attrs['aria-pressed'], 'false');
  assert.equal(gagal.grup.children[1].attrs['aria-pressed'], 'true');

  let selesai;
  const ditunda = new Promise(resolve => { selesai = resolve; });
  const live2dBasi = {nama: 'live2d', hentikan() { log.push('hentikan:basi'); }};
  const kaomojiKini = {nama: 'kaomoji', hentikan() { log.push('hentikan:kini'); }};
  const balapan = buatKonteksMode({
    renderer: null,
    modul: {muatLive2d: () => ditunda, buatKaomoji: () => kaomojiKini},
  });
  const live2dTertunda = balapan.pilihMode('live2d');
  await balapan.pilihMode('kaomoji');
  selesai(live2dBasi);
  await live2dTertunda;
  assert.ok(log.includes('hentikan:basi'));
  assert.equal(balapan.sandbox.renderer, kaomojiKini);
  assert.equal(balapan.sandbox.S.mode, 'kaomoji');
  assert.equal(balapan.store.get('mode2'), 'kaomoji');
});

test('M4 4.1 renderer failure falls back to Kaomoji and stale loads are cleaned up', async () => {
  const log = [];
  const lama = {nama: 'kaomoji', hentikan() { log.push('hentikan:lama'); }};
  const cadangan = {nama: 'kaomoji', hentikan() { log.push('hentikan:cadangan'); }};
  const gagal = buatKonteksMode({
    renderer: lama,
    modul: {muatChibi: async () => { throw new Error('chibi berat'); }, buatKaomoji: () => cadangan},
  });
  await gagal.pilihMode('chibi');
  assert.equal(gagal.sandbox.renderer, cadangan);
  assert.equal(gagal.sandbox.S.mode, 'kaomoji');
  assert.ok(gagal.notes.some(n => /kembali ke Kaomoji/.test(n)));
  assert.equal(gagal.panel.hidden, true);
  assert.equal(gagal.store.get('mode2'), 'kaomoji');
  assert.equal(gagal.grup.children[1].attrs['aria-pressed'], 'true');

  let selesai;
  const ditunda = new Promise(resolve => { selesai = resolve; });
  const chibiBasi = {nama: 'chibi', hentikan() { log.push('hentikan:basi'); }};
  const kaomojiKini = {nama: 'kaomoji', hentikan() { log.push('hentikan:kini'); }};
  const balapan = buatKonteksMode({
    renderer: null,
    modul: {muatChibi: () => ditunda, buatKaomoji: () => kaomojiKini},
  });
  const chibiTertunda = balapan.pilihMode('chibi');
  const kaomojiCepat = balapan.pilihMode('kaomoji');
  await kaomojiCepat;
  selesai(chibiBasi);
  await chibiTertunda;
  assert.ok(log.includes('hentikan:basi'));
  assert.equal(balapan.sandbox.renderer, kaomojiKini);
  assert.equal(balapan.sandbox.S.mode, 'kaomoji');
  assert.equal(balapan.store.get('mode2'), 'kaomoji');
  assert.equal(balapan.grup.children[0].attrs['aria-pressed'], 'false');
  assert.equal(balapan.grup.children[1].attrs['aria-pressed'], 'true');
});

test('M4 4.1 draw loop forwards the visual contract and keeps conversation running on renderer error', () => {
  const calls = [], notes = [], modes = [], raf = [], fallbackCalls = [];
  const fallback = {nama: 'kaomoji', gambar(g, w, h, o) { fallbackCalls.push({w, h, o}); }};
  const hilang = [];
  const awal = {nama: 'chibi', gambar(g, w, h, o) { calls.push({w, h, o}); }, hentikan() { calls.push('hentikan'); }};
  const sandbox = {
    S: {awake: true, face: null, listening: true, talking: false, busy: false, loading: false},
    cv: {clientWidth: 480, clientHeight: 360, width: 0, height: 0},
    g: {textAlign: '', textBaseline: ''},
    M: {wajah: 0},
    MOODS: {},
    renderer: awal,
    modulTampilan: {buatKaomoji: () => fallback},
    mood: () => 'santai', statusWajah: () => 'mendengarkan', gesturWajah: () => 'dengar',
    bukaMulut: () => .42, kurangiGerak: false, ex: 0, ey: 0, gayaChibi: {rambut: 'bob'},
    tampilMode: nama => modes.push(nama), note: teks => notes.push(teks),
    requestAnimationFrame: fn => raf.push(fn),
  };
  const context = vm.createContext(sandbox);
  const kode = section('let drawTerakhir = 0;', "import('/monitor.js')")
    .replace(/\nrequestAnimationFrame\(draw\);\s*$/, '\n');
  vm.runInContext(kode, context);
  const draw = vm.runInContext('draw', context);

  draw(1000);
  assert.equal(calls.length, 1);
  const tampil = calls[0];
  assert.equal(tampil.w, 480);
  assert.equal(tampil.h, 360);
  assert.equal(tampil.o.mood, 'santai');
  assert.equal(tampil.o.status, 'mendengarkan');
  assert.equal(tampil.o.gestur, 'dengar');
  assert.equal(tampil.o.t, 1000);
  assert.equal(tampil.o.mulut, .42);
  assert.equal(tampil.o.tenang, false);
  assert.deepEqual(tampil.o.gaya, {rambut: 'bob'});
  assert.equal(sandbox.M.wajah, 1);
  assert.equal(raf.length, 1);

  sandbox.kurangiGerak = true;
  draw(1010);
  assert.equal(calls.length, 1, 'bingkai terlalu rapat ditahan saat kurangi gerak');
  assert.equal(sandbox.M.wajah, 1);
  raf[1](1100);
  assert.equal(calls.length, 2);
  assert.equal(calls[1].o.t, 1100);
  assert.equal(calls[1].o.tenang, true);
  assert.equal(sandbox.M.wajah, 2);

  const rusak = {nama: 'chibi', gambar() { throw new Error('kanvas rusak'); }, hentikan() { hilang.push('bersih'); }};
  sandbox.renderer = rusak;
  assert.doesNotThrow(() => draw(2000));
  assert.deepEqual(hilang, ['bersih']);
  assert.equal(sandbox.renderer, fallback);
  assert.equal(fallbackCalls.length, 0);
  assert.deepEqual(modes, ['kaomoji']);
  assert.equal(sandbox.S.awake, true);
  assert.equal(sandbox.S.listening, true);
  assert.ok(notes.some(n => /Tampilan gagal/.test(n) && /percakapan tetap berjalan/.test(n)));
  draw(2100);
  assert.equal(fallbackCalls.length, 1);
  assert.equal(fallbackCalls[0].o.status, 'mendengarkan');
  assert.equal(notes.filter(n => /Tampilan gagal/.test(n)).length, 1);

  sandbox.renderer = null;
  draw(3000);
  assert.equal(fallbackCalls.length, 2);
});

test('M4 4.3 mode and tab buttons support arrow, Home and End keyboard navigation', () => {
  const tombol = (nama, disabled = false) => ({
    dataset: nama ? {mode: nama} : {}, disabled, focused: false, clicked: 0,
    focus() { this.focused = true; }, click() { this.clicked++; },
  });
  const a = tombol('chibi'), b = tombol('kaomoji'), mati = {dataset: {mode: 'x'}, disabled: true}, kosong = tombol(null);
  const grup = {children: [a, b, mati, kosong]};
  const sandbox = {document: {activeElement: a}};
  const context = vm.createContext(sandbox);
  vm.runInContext(section('function navigasiGrup(', "$('mode').addEventListener"), context);
  const navigasi = vm.runInContext('navigasiGrup', context);
  let dicegah = 0;
  const tekan = (dari, key) => {
    sandbox.document.activeElement = dari;
    navigasi(grup, 'mode', {key, preventDefault() { dicegah++; }});
  };
  tekan(a, 'ArrowRight');
  assert.equal(a.focused, false);
  assert.equal(b.focused, true);
  assert.equal(b.clicked, 1);
  assert.equal(dicegah, 1);
  tekan(b, 'ArrowRight');
  assert.equal(a.focused, true);
  assert.equal(a.clicked, 1);
  tekan(b, 'Home');
  assert.equal(a.focused, true);
  tekan(a, 'End');
  assert.equal(b.focused, true);
  tekan(a, 'Enter');
  assert.equal(a.focused, true,'tombol Enter tidak dicegat, biar tombol native yang bekerja');
  assert.equal(dicegah, 4);

  assert.match(html, /\$\('mode'\)\.addEventListener\?\.\('keydown'/);
  assert.match(html, /\$\('tab'\)\.addEventListener\?\.\('keydown'/);
});

/* ---------- aksesibilitas dan ketahanan renderer ---------- */

test('M4 4.3 accessibility markup, focus styles and reduced-motion control are wired', () => {
  assert.match(html, /prefers-reduced-motion:\s*reduce/);
  assert.match(html, /body\.tenang \*\{animation-duration:\.001ms/);
  assert.match(html, /button:focus-visible[^{]*\{[^}]*outline:2px solid/);
  assert.match(html, /<canvas id="c" role="img" aria-label="Wajah Ringly">/);
  assert.match(html, /<nav id="tab" role="tablist"/);
  assert.match(html, /<nav id="mode" aria-label="Mode tampilan">/);
  assert.match(html, /<p id="status" role="status" aria-live="polite">/);
  assert.match(html, /<p id="micstate" role="status" aria-live="polite">/);
  assert.match(html, /<button type="button" data-mode="chibi" aria-pressed="false">Chibi<\/button>/);
  assert.match(html, /<button type="button" data-mode="kaomoji" aria-pressed="false">Kaomoji<\/button>/);
  assert.match(html, /<button type="button" data-mode="live2d" aria-pressed="false" title="Avatar Live2D Ringly">Live2D<\/button>/);
  assert.match(html, /<label>Kurangi animasi <input id="kurangigerak" type="checkbox"><\/label>/);
  assert.match(html, /\$\('kurangigerak'\)\.onchange = e => aturGerak\(e\.target\.checked\)/);
  for (const id of ['start', 'kirim', 'stop', 'full']) {
    assert.match(html, new RegExp('<button id="' + id + '"[^>]*>'), 'kontrol utama ' + id + ' memakai elemen button');
  }
  assert.match(html, /<button id="bangun"[^>]*>Bangunkan<\/button>/, 'tombol bangun selalu tampil di header saat Ringly tidur');
  assert.match(html, /\$\('bangun'\)\.onclick = \(\) => \$\('start'\)\.click\(\);/, 'tombol bangun memakai alur bangun yang sama dengan tombol mulai');
  assert.match(html, /body\.awake #bangun\{display:none\}/, 'tombol bangun disembunyikan setelah Ringly bangun');
  assert.match(html, /if \(!S\.awake\) \{ \$\('start'\)\.click\(\); return; \}/, 'sentuhan saat tidur membangunkan Ringly');
  assert.match(html, /\/\/ langsung bangun saat halaman dibuka[^\n]*\n\$\('start'\)\.click\(\);/, 'Ringly bangun otomatis saat halaman dibuka');
  assert.match(html, /if \(navigator\.userActivation\?\.hasBeenActive !== false\) speak\(/, 'sapaan tidak memutar suara tanpa gestur pengguna');
  assert.match(html, /<details id="panelposisi">/, 'panel posisi terlipat agar panel emosi tidak terpotong');
  assert.match(html, /\$\('text'\)\.onkeydown = e => \{[^}]*e\.key !== 'Enter'/);
});

test('M4 4.3 Kaomoji stays available when the heavy Chibi renderer cannot be loaded', async () => {
  await assert.rejects(muatChibi(async () => { throw new Error('chibi tidak tersedia'); }), /chibi tidak tersedia/);
  const r = buatKaomoji({santai: {f: ['(・_・)'], c: '#fff'}});
  const g = ctxCatat();
  assert.doesNotThrow(() => r.gambar(g, 400, 400, {mood: 'santai', status: 'mendengarkan', t: 0}));
  assert.ok(teksWajah(g).includes('・_・'));
  assert.ok(teksWajah(g).includes('mendengarkan'));

  const bersih = {hentikan: 0};
  const modul = {
    PILIHAN: {}, BAWAAN: {},
    gambar() {}, kena() { return null; }, pegang() {}, lepas() {},
    hentikan() { bersih.hentikan++; },
  };
  const adapter = await muatChibi(async () => modul);
  adapter.hentikan();
  assert.equal(bersih.hentikan, 1, 'adapter memanggil hentikan milik chibi');
  const terulang = await muatChibi(() => { throw new Error('module cache tidak boleh dimuat ulang'); });
  assert.equal(terulang.nama, 'chibi');
});

test('M4 4.3 Chibi renderer sustains at least 30 FPS with main features active (CPU benchmark)', t => {
  const g = ctxChibi();
  const moods = ['santai', 'senang', 'sedih', 'marah', 'mikir', 'bicara', 'malu', 'kaget', 'nyanyi', 'penasaran'];
  const status = [
    {status: 'mendengarkan', gestur: 'dengar'},
    {status: 'berpikir', gestur: 'pikir'},
    {status: 'berbicara', gestur: 'bicara'},
    {status: 'siap', gestur: 'lambai'},
    {status: 'tidur', gestur: 'diam'},
  ];
  chibi.hentikan();
  for (let i = 0; i < 30; i++) {
    chibi.gambar(g, 480, 360, {mood: 'santai', status: 'siap', gestur: 'diam', t: i * 16, ex: .2, ey: -.1, mulut: 0});
  }
  const frames = 300;
  const mulai = performance.now();
  for (let i = 0; i < frames; i++) {
    const s = status[i % status.length];
    chibi.gambar(g, 480, 360, {
      mood: moods[i % moods.length], status: s.status, gestur: s.gestur,
      t: i * 16.67, ex: Math.sin(i / 12) * .6, ey: Math.cos(i / 17) * .3,
      mulut: (Math.sin(i / 3) + 1) / 2, gaya: i % 2 ? {latar: 'langit', rambut: 'kembar'} : {rambut: 'panjang'},
    });
  }
  const ms = performance.now() - mulai;
  const fps = frames / (ms / 1000);
  t.diagnostic(`Chibi ${frames} bingkai dalam ${ms.toFixed(1)} ms = ${fps.toFixed(0)} FPS (benchmark CPU)`);
  assert.ok(fps >= 30, `Chibi hanya ${fps.toFixed(1)} FPS; minimum 30 FPS`);
});
