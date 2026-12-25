import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as chibi from '../chibi.js';
import * as live2d from '../live2d.js';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const hiyori = readFileSync(new URL('../hiyori.js', import.meta.url), 'utf8');
const polos = v => JSON.parse(JSON.stringify(v));
const dekat = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;

function section(start, end) {
  const from = html.indexOf(start), to = html.indexOf(end, from);
  assert.ok(from >= 0 && to > from, 'UI section must exist: ' + start);
  return html.slice(from, to);
}

function ctxChibi(log = []) {
  const identitas = () => ({a: 1, b: 0, c: 0, d: 1, e: 0, f: 0});
  let cur = identitas();
  const stack = [];
  const salin = () => {
    const m = {...cur};
    return {
      ...m,
      transformPoint(p) { return {x: m.a * p.x + m.c * p.y + m.e, y: m.b * p.x + m.d * p.y + m.f}; },
      inverse() {
        const det = m.a * m.d - m.b * m.c;
        const ia = m.d / det, ib = -m.b / det, ic = -m.c / det, id = m.a / det;
        const ie = -(ia * m.e + ic * m.f), jf = -(ib * m.e + id * m.f);
        return {transformPoint(p) { return {x: ia * p.x + ic * p.y + ie, y: ib * p.x + id * p.y + jf}; }};
      },
    };
  };
  const grad = {addColorStop() {}};
  const target = {
    fillStyle: '', strokeStyle: '', shadowColor: '', shadowBlur: 0, globalAlpha: 1,
    lineWidth: 1, lineJoin: '', lineCap: '', font: '', textAlign: '', textBaseline: '',
    measureText(t) { return {width: String(t).length * 10}; },
    createRadialGradient() { return grad; },
    createLinearGradient() { return grad; },
    save() { stack.push({...cur}); log.push(['save']); },
    restore() { cur = stack.pop() || identitas(); log.push(['restore']); },
    translate(x, y) { cur.e += cur.a * x + cur.c * y; cur.f += cur.b * x + cur.d * y; log.push(['translate', x, y]); },
    scale(x, y) { cur.a *= x; cur.b *= x; cur.c *= y; cur.d *= y; log.push(['scale', x, y]); },
    rotate(a) {
      const c = Math.cos(a), s = Math.sin(a), {a: aa, b: bb, c: cc, d: dd} = cur;
      cur.a = aa * c + cc * s; cur.b = bb * c + dd * s;
      cur.c = -aa * s + cc * c; cur.d = -bb * s + dd * c;
      log.push(['rotate', a]);
    },
    getTransform() { return salin(); },
  };
  return new Proxy(target, {
    get(t, p) { return p in t ? t[p] : (...args) => { log.push([p, ...args]); }; },
    set(t, p, v) { t[p] = v; return true; },
  });
}

function ctxLive(log = []) {
  const grad = {addColorStop() {}};
  const target = {
    fillStyle: '', strokeStyle: '', shadowColor: '', shadowBlur: 0, globalAlpha: 1,
    textAlign: '', textBaseline: '', lineJoin: '', lineCap: '', lineWidth: 1, font: '',
    measureText(t) { return {width: String(t).length * 10}; },
    createRadialGradient() { return grad; },
    createLinearGradient() { return grad; },
  };
  return new Proxy(target, {
    get(t, p) { return p in t ? t[p] : (...args) => { log.push([p, ...args]); }; },
    set(t, p, v) { t[p] = v; return true; },
  });
}

const ada = (log, op, x, y, eps = 1e-7) => log.some(c => c[0] === op && (x === undefined || Math.abs(c[1] - x) < eps) && (y === undefined || Math.abs(c[2] - y) < eps));

test('Chibi head and body drag lean with the pointer and spring back on release', () => {
  const w = 762, h = 754;
  const opsi = {mood: 'santai', status: 'siap', gestur: 'diam', t: 1000, tenang: true, ex: 0, ey: 0};
  const gambar = log => chibi.gambar(ctxChibi(log), w, h, {...opsi, tata: {x: 0, y: 0, skala: 1}});

  chibi.hentikan();
  const netral = [];
  gambar(netral);

  chibi.hentikan();
  const kepala = [];
  chibi.pegang({zona: 'kepala'}, 100, 100);
  chibi.pegang({zona: 'kepala'}, 220, 150);
  gambar(kepala);
  assert.ok(ada(kepala, 'rotate', .34), 'kepala ikut miring mengikuti seretan');
  assert.ok(ada(kepala, 'translate', 16, 50 / 120 * 10), 'kepala ikut bergeser mengikuti seretan');
  chibi.lepas();
  const pulih = [];
  gambar(pulih);
  assert.deepEqual(pulih, netral, 'kepala kembali ke posisi diam setelah dilepas');

  chibi.hentikan();
  const badan = [];
  chibi.pegang({zona: 'wajah'}, 100, 100);
  chibi.pegang({zona: 'wajah'}, 220, 130);
  gambar(badan);
  assert.ok(ada(badan, 'rotate', .14), 'badan ikut miring mengikuti seretan');
  assert.ok(ada(badan, 'translate', 12, 30 / 120 * 6), 'badan ikut bergeser mengikuti seretan');
  chibi.lepas();
  const balik = [];
  gambar(balik);
  assert.deepEqual(balik, netral, 'badan kembali ke posisi diam setelah dilepas');
  chibi.hentikan();
});

test('Live2D vector rig head and body drag move drawing and return after release', () => {
  const w = 480, h = 360, s = Math.max(.05, Math.min(w / 620, h / 840));
  const ox = w / 2, oy = h * .5 - 182 * s;
  const opsi = {mood: 'santai', status: 'siap', gestur: 'diam', t: 1000, tenang: true, ex: 0, ey: 0};

  live2d.hentikan();
  const netral = [];
  live2d.gambar(ctxLive(netral), w, h, opsi);

  const kepala = [];
  live2d.pegang({zona: 'kepala'}, ox, oy);
  live2d.pegang({zona: 'kepala'}, ox + 110 * s, oy + 55 * s);
  live2d.gambar(ctxLive(kepala), w, h, opsi);
  assert.ok(ada(kepala, 'rotate', .3), 'kepala Live2D vektor ikut miring');
  assert.ok(ada(kepala, 'translate', 20, 7), 'kepala Live2D vektor ikut bergeser');
  live2d.lepas();
  const pulih = [];
  live2d.gambar(ctxLive(pulih), w, h, opsi);
  assert.deepEqual(pulih, netral, 'kepala Live2D vektor kembali diam setelah dilepas');

  live2d.hentikan();
  const netralBadan = [];
  live2d.gambar(ctxLive(netralBadan), w, h, opsi);
  const badan = [];
  live2d.pegang({zona: 'bahu'}, ox, oy);
  live2d.pegang({zona: 'bahu'}, ox + 110 * s, oy + 55 * s);
  live2d.gambar(ctxLive(badan), w, h, opsi);
  assert.ok(ada(badan, 'rotate', .12), 'badan Live2D vektor ikut miring');
  assert.ok(ada(badan, 'translate', 16, 4), 'badan Live2D vektor ikut bergeser');
  live2d.lepas();
  const balik = [];
  live2d.gambar(ctxLive(balik), w, h, opsi);
  assert.deepEqual(balik, netralBadan, 'badan Live2D vektor kembali diam setelah dilepas');
  live2d.hentikan();
});

test('Hiyori drag mapping stays bounded, signs follow pointer and non-body zones do not pull', () => {
  const awal = hiyori.indexOf('const batas =');
  const akhir = hiyori.indexOf('function muatSkrip(');
  const awalTarik = hiyori.indexOf('function tarikDari(');
  const akhirTarik = hiyori.indexOf('export async function muatHiyori(', awalTarik);
  assert.ok(awal > 0 && akhir > awal && awalTarik > 0 && akhirTarik > awalTarik);
  const sandbox = {};
  vm.runInContext(hiyori.slice(awal, akhir) + '\n' + hiyori.slice(awalTarik, akhirTarik) + '\nglobalThis.__tarik = tarikDari;', vm.createContext(sandbox));
  const tarik = sandbox.__tarik;

  assert.deepEqual(polos(tarik('kepala', 1, .5)), {bagian: 'kepala', k: {x: 14, y: -6, putar: 15}, b: {x: 0, y: 0, putar: 0}});
  assert.deepEqual(polos(tarik('pita', -.5, -2)), {bagian: 'kepala', k: {x: -7, y: 12, putar: -7.5}, b: {x: 0, y: 0, putar: 0}});
  assert.deepEqual(polos(tarik('pipi', 99, 99)), {bagian: 'kepala', k: {x: 14, y: -12, putar: 15}, b: {x: 0, y: 0, putar: 0}});
  assert.deepEqual(polos(tarik('bahu', .5, -.5)), {bagian: 'badan', k: {x: 1.5, y: 1.5, putar: 1.5}, b: {x: 3.5, y: 3, putar: 4.5}});
  for (const zona of ['tangan', 'jaga', 'tidak-ada']) {
    assert.deepEqual(polos(tarik(zona, 1, 1)), {bagian: null, k: {x: 0, y: 0, putar: 0}, b: {x: 0, y: 0, putar: 0}});
  }
  assert.match(hiyori, /hit\.zona !== 'tangan'/);
});

test('Draw loop lets the pointer guide gaze and a temporary greeting gesture override status', () => {
  const calls = [], raf = [];
  const sandbox = {
    S: {awake: true, face: {x: -.5, y: .5}, previewGestur: null, sorot: {x: .8, y: -.5}, mode: 'chibi', tata: {chibi: {x: 0, y: 0, skala: 1}}},
    cv: {clientWidth: 480, clientHeight: 360, width: 0, height: 0},
    g: {textAlign: '', textBaseline: ''},
    M: {wajah: 0},
    renderer: {gambar(g, w, h, o) { calls.push(o); }, hentikan() {}},
    mood: () => 'santai', statusWajah: () => 'siap', gesturWajah: () => 'dengar',
    bukaMulut: () => 0, kurangiGerak: false, ex: 0, ey: 0, gayaChibi: {},
    requestAnimationFrame: fn => raf.push(fn),
    note() {}, tampilMode() {},
  };
  const kode = section('let drawTerakhir = 0;', "import('/monitor.js')").replace(/\nrequestAnimationFrame\(draw\);\s*$/, '\n');
  vm.runInContext(kode, vm.createContext(sandbox));
  const draw = vm.runInContext('draw', vm.createContext(sandbox));

  draw(1000);
  assert.ok(dekat(calls[0].ex, .1, 1e-9), 'pandangan kursor ke kanan');
  assert.ok(dekat(calls[0].ey, -.0625, 1e-9), 'pandangan kursor ke atas');

  sandbox.S.sorot = null;
  draw(1100);
  assert.ok(calls[1].ex < .1 && calls[1].ey > -.0625, 'tanpa kursor pandangan kembali ke wajah kamera');

  sandbox.S.talking = true;
  sandbox.S.gesturPaksa = {nama: 'lambai', sampai: Date.now() + 10000};
  draw(1200);
  assert.equal(calls[2].gestur, 'lambai');
  sandbox.S.gesturPaksa = {nama: 'lambai', sampai: Date.now() - 1};
  draw(1300);
  assert.equal(calls[3].gestur, 'dengar', 'gestur sementara kembali ke gestur status setelah kedaluwarsa');
  assert.equal(raf.length, 4);
});

test('Pointer controls drive gaze, hover feedback, background/right-drag pan, wheel zoom and double-tap greeting', () => {
  const store = new Map();
  let hit = null, pegang = 0, lepas = 0;
  const emos = [], suara = [], catatan = [];
  const el = id => ({id, value: '', textContent: '', onclick: null, oninput: null});
  const els = Object.fromEntries(['posisimode', 'posisix', 'posisiy', 'posisiskala', 'posisixv', 'posisiyv', 'posisiskalav', 'posisireset'].map(id => [id, el(id)]));
  const cv = {
    clientWidth: 400, clientHeight: 300, style: {},
    setPointerCapture() {},
  };
  const sandbox = {
    S: {awake: true, mode: 'chibi', lastSeen: 0, lastHeard: 0},
    cv, ex: 0, ey: 0, rasaSentuhTerakhir: 0,
    localStorage: {getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v))},
    $: id => els[id] || {},
    renderer: {kena: () => hit, pegang() { pegang++; }, lepas() { lepas++; }},
    note: t => catatan.push(t), setEmo: (nama) => emos.push(nama), ubahRasa: () => {},
    speak: (t, suasana) => suara.push([t, suasana]), pick: a => a[0],
  };
  const context = vm.createContext(sandbox);
  vm.runInContext(section('let modeGen = 0;', 'function navigasiGrup('), context);
  vm.runInContext(section('/* ---------- sentuhan ---------- */', '/* ---------- tombol ---------- */'), context);
  vm.runInContext('isiPanelPosisi()', context);

  hit = {zona: 'kepala'};
  cv.onpointermove({offsetX: 360, offsetY: 60});
  assert.ok(dekat(sandbox.S.sorot.x, 160 / 168, 1e-9));
  assert.ok(dekat(sandbox.S.sorot.y, -90 / 126, 1e-9));
  assert.equal(cv.style.cursor, 'grab');
  hit = {zona: 'jaga'};
  cv.onpointermove({offsetX: 360, offsetY: 60});
  assert.equal(cv.style.cursor, 'not-allowed');
  hit = null;
  cv.onpointermove({offsetX: 200, offsetY: 150});
  assert.equal(cv.style.cursor, 'move');
  cv.onpointerleave();
  assert.equal(sandbox.S.sorot, null, 'kursor keluar kanvas mematikan arah pandang');

  hit = null;
  cv.onpointerdown({pointerType: 'mouse', button: 0, pointerId: 1, offsetX: 100, offsetY: 100});
  cv.onpointermove({offsetX: 200, offsetY: 150});
  cv.onpointerup({type: 'pointerup', pointerType: 'mouse', button: 0, pointerId: 1, offsetX: 200, offsetY: 150});
  assert.ok(dekat(sandbox.S.tata.chibi.x, 25, 1e-9));
  assert.ok(dekat(sandbox.S.tata.chibi.y, -50 / 300 * 100, 1e-9));
  assert.equal(pegang, 0, 'seret di latar tidak memicu reaksi tubuh');
  assert.ok(dekat(JSON.parse(store.get('tata1')).chibi.x, 25, 1e-9));
  assert.equal(els.posisixv.textContent, '+25%');

  hit = {zona: 'kepala'};
  cv.onpointerdown({pointerType: 'mouse', button: 2, pointerId: 2, offsetX: 200, offsetY: 150});
  assert.equal(pegang, 0, 'klik kanan di atas karakter dipakai untuk memindahkan, bukan menggenggam');
  cv.onpointermove({offsetX: 160, offsetY: 150});
  cv.onpointerup({type: 'pointerup', pointerType: 'mouse', button: 2, pointerId: 2, offsetX: 160, offsetY: 150});
  assert.ok(dekat(sandbox.S.tata.chibi.x, 15, 1e-9));
  let dicegah = false;
  cv.oncontextmenu({preventDefault() { dicegah = true; }});
  assert.equal(dicegah, true);

  cv.onwheel({deltaY: -120, deltaMode: 0, preventDefault() {}});
  assert.equal(sandbox.S.tata.chibi.skala, 1.15);
  cv.onwheel({deltaY: -99999, deltaMode: 0, preventDefault() {}});
  assert.equal(sandbox.S.tata.chibi.skala, 2);
  cv.onwheel({deltaY: 99999, deltaMode: 0, preventDefault() {}});
  assert.equal(sandbox.S.tata.chibi.skala, .5);
  assert.equal(JSON.parse(store.get('tata1')).chibi.skala, .5);
  assert.equal(els.posisiskalav.textContent, '50%');

  const tekan = () => {
    cv.onpointerdown({pointerType: 'mouse', button: 0, pointerId: 3, offsetX: 200, offsetY: 150});
    cv.onpointerup({type: 'pointerup', pointerType: 'mouse', button: 0, pointerId: 3, offsetX: 200, offsetY: 150});
  };
  tekan();
  assert.equal(sandbox.S.gesturPaksa ?? null, null);
  tekan();
  assert.equal(sandbox.S.gesturPaksa.nama, 'lambai');
  assert.ok(sandbox.S.gesturPaksa.sampai > Date.now());
  assert.ok(emos.includes('sapa'));
  assert.deepEqual(suara.at(-1), ['Halo! Aku di sini.', 'sapa']);
  assert.ok(pegang >= 2 && lepas >= 2);

  sandbox.S.gesturPaksa = null;
  hit = {zona: 'jaga'};
  tekan();
  tekan();
  assert.equal(sandbox.S.gesturPaksa, null, 'area pribadi tidak pernah memicu sapaan ganda');
  assert.ok(suara.some(([t, suasana]) => suasana === 'jaga' && /jangan pegang/.test(t)));
});

test('3D pointer drag rotates the avatar 360 degrees, wraps at the range edge and saves only on release', () => {
  const store = new Map();
  const emos = [];
  const el = id => ({id, value: '', textContent: '', onclick: null, oninput: null, hidden: false, attrs: {},
    setAttribute(k, v) { this.attrs[k] = v; }});
  const els = Object.fromEntries(['posisimode', 'posisix', 'posisiy', 'posisiskala', 'posisixv', 'posisiyv', 'posisiskalav', 'posisireset',
    'posisi3d', 'posisiputar', 'posisiputarv', 'posisiputarpenuh'].map(id => [id, el(id)]));
  els.posisix.value = '0'; els.posisiy.value = '0'; els.posisiskala.value = '100'; els.posisiputar.value = '0';
  const cv = {clientWidth: 400, clientHeight: 300, style: {}, setPointerCapture() {}};
  const sandbox = {
    S: {awake: true, mode: '3d', lastSeen: 0, lastHeard: 0},
    cv, ex: 0, ey: 0, rasaSentuhTerakhir: 0,
    localStorage: {getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v))},
    $: id => els[id] || {},
    renderer: {kena: () => ({zona: 'kepala'}), pegang() {}, lepas() {}},
    note: () => {}, setEmo: nama => emos.push(nama), ubahRasa: () => {}, speak: () => {}, pick: a => a[0],
  };
  const context = vm.createContext(sandbox);
  vm.runInContext(section('let modeGen = 0;', 'function navigasiGrup('), context);
  vm.runInContext(section('/* ---------- sentuhan ---------- */', '/* ---------- tombol ---------- */'), context);
  vm.runInContext('isiPanelPosisi()', context);
  sandbox.S.putar3dJalan = true;

  cv.onpointerdown({pointerType: 'mouse', button: 0, pointerId: 1, offsetX: 100, offsetY: 100});
  assert.equal(sandbox.S.putar3dJalan, false, 'memulai putaran manual menghentikan putaran otomatis');
  cv.onpointermove({pointerType: 'mouse', offsetX: 200, offsetY: 100});
  assert.equal(store.has('putar3d'), false, 'sudut belum disimpan selama seret');
  assert.equal(sandbox.S.putar3d, 90, 'geser seperempat lebar kanvas = 90 derajat');
  assert.equal(els.posisiputarv.textContent, '90°');
  cv.onpointerup({type: 'pointerup', pointerType: 'mouse', button: 0, pointerId: 1, offsetX: 200, offsetY: 100});
  assert.equal(JSON.parse(store.get('putar3d')), 90);
  assert.ok(emos.includes('kepala') || emos.length > 0);
  assert.ok(!sandbox.S.gesturPaksa, 'seret untuk memutar tidak dihitung ketuk ganda');

  cv.onpointerdown({pointerType: 'mouse', button: 0, pointerId: 2, offsetX: 300, offsetY: 100});
  cv.onpointermove({pointerType: 'mouse', offsetX: 100, offsetY: 100});
  assert.equal(sandbox.S.putar3d, 270, 'putaran negatif dibungkus ke rentang 0..360');
  cv.onpointerup({type: 'pointerup', pointerType: 'mouse', button: 0, pointerId: 2, offsetX: 100, offsetY: 100});
  assert.equal(JSON.parse(store.get('putar3d')), 270);
  assert.equal(els.posisiputarv.textContent, '270°');

  cv.onpointerdown({pointerType: 'mouse', button: 0, pointerId: 3, offsetX: 200, offsetY: 100});
  cv.onpointermove({pointerType: 'mouse', offsetX: 201, offsetY: 100});
  cv.onpointerup({type: 'pointerup', pointerType: 'mouse', button: 0, pointerId: 3, offsetX: 201, offsetY: 100});
  assert.equal(sandbox.S.putar3d, 270, 'gerakan kecil di bawah ambang tidak mengubah sudut');
});

test('3D drag release glides with damping, saves when settled, and cancels on input or reduced motion', () => {
  const store = new Map();
  const el = id => ({id, value: '', textContent: '', onclick: null, oninput: null, hidden: false, attrs: {},
    setAttribute(k, v) { this.attrs[k] = v; }});
  const els = Object.fromEntries(['posisimode', 'posisix', 'posisiy', 'posisiskala', 'posisixv', 'posisiyv', 'posisiskalav', 'posisireset',
    'posisi3d', 'posisiputar', 'posisiputarv', 'posisiputarpenuh'].map(id => [id, el(id)]));
  els.posisix.value = '0'; els.posisiy.value = '0'; els.posisiskala.value = '100'; els.posisiputar.value = '0';
  const cv = {clientWidth: 400, clientHeight: 300, style: {}, setPointerCapture() {}};
  const sandbox = {
    S: {awake: true, mode: '3d', lastSeen: 0, lastHeard: 0},
    cv, ex: 0, ey: 0, rasaSentuhTerakhir: 0,
    localStorage: {getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v))},
    $: id => els[id] || {},
    renderer: {kena: () => ({zona: 'kepala'}), pegang() {}, lepas() {}},
    note: () => {}, setEmo: () => {}, ubahRasa: () => {}, speak: () => {}, pick: a => a[0],
  };
  const context = vm.createContext(sandbox);
  vm.runInContext(section('let modeGen = 0;', 'function navigasiGrup('), context);
  vm.runInContext(section('/* ---------- sentuhan ---------- */', '/* ---------- tombol ---------- */'), context);
  vm.runInContext('isiPanelPosisi()', context);
  const maju = t => vm.runInContext('majuPutar3d(' + t + ')', context);
  const seretCepat = (id, t0, x0, x1) => {
    cv.onpointerdown({pointerType: 'mouse', button: 0, pointerId: id, offsetX: x0, offsetY: 100, timeStamp: t0});
    cv.onpointermove({pointerType: 'mouse', offsetX: (x0 + x1) / 2, offsetY: 100, timeStamp: t0 + 50});
    cv.onpointermove({pointerType: 'mouse', offsetX: x1, offsetY: 100, timeStamp: t0 + 100});
    cv.onpointerup({type: 'pointerup', pointerType: 'mouse', button: 0, pointerId: id, offsetX: x1, offsetY: 100, timeStamp: t0 + 120});
  };

  seretCepat(1, 1000, 100, 300);
  assert.equal(sandbox.S.putar3d, 180);
  assert.equal(JSON.parse(store.get('putar3d')), 180, 'sudut saat dilepas langsung disimpan');
  assert.equal(maju(2000), 180, 'frame pertama hanya menyiapkan jam inersia');
  let t = 2000;
  for (let i = 0; i < 60; i++) { t += 50; maju(t); }
  const akhir = sandbox.S.putar3d;
  assert.ok(akhir > 230 && akhir < 360, 'lemparan seret melanjutkan putaran lalu berhenti melambat: ' + akhir);
  assert.ok(Math.abs(JSON.parse(store.get('putar3d')) - akhir) < 1e-9, 'sudut akhir disimpan setelah inersia berhenti');
  assert.equal(maju(t + 1000), akhir, 'setelah berhenti sudut tidak bergerak lagi');

  seretCepat(2, 5000, 100, 300);
  const lepas = sandbox.S.putar3d, simpanAwal = JSON.parse(store.get('putar3d'));
  assert.ok(Math.abs(simpanAwal - lepas) < 1e-9);
  maju(6000);
  const meluncur = maju(6050);
  assert.notEqual(meluncur, lepas, 'inersia sedang berjalan sebelum disentuh lagi');
  cv.onpointerdown({pointerType: 'mouse', button: 0, pointerId: 3, offsetX: 100, offsetY: 100, timeStamp: 6100});
  const saatTahan = sandbox.S.putar3d;
  assert.ok(Math.abs(JSON.parse(store.get('putar3d')) - saatTahan) < 1e-9, 'menyentuh avatar menyimpan sudut inersia saat itu');
  cv.onpointerup({type: 'pointerup', pointerType: 'mouse', button: 0, pointerId: 3, offsetX: 100, offsetY: 100, timeStamp: 6120});
  assert.equal(maju(7000), saatTahan);
  assert.equal(maju(7050), saatTahan, 'sentuhan baru menghentikan inersia lama');

  seretCepat(4, 8000, 100, 300);
  maju(9000);
  const sebelumSlider = sandbox.S.putar3d;
  maju(9050);
  assert.notEqual(sandbox.S.putar3d, sebelumSlider);
  els.posisiputar.value = '45';
  els.posisiputar.oninput();
  assert.equal(sandbox.S.putar3d, 45);
  assert.equal(JSON.parse(store.get('putar3d')), 45);
  assert.equal(maju(10000), 45);
  assert.equal(maju(10050), 45, 'slider menghentikan inersia');

  vm.runInContext('kurangiGerak = true', context);
  seretCepat(5, 11000, 100, 300);
  const tanpaGlide = sandbox.S.putar3d;
  assert.equal(JSON.parse(store.get('putar3d')), tanpaGlide);
  assert.equal(maju(12000), tanpaGlide);
  assert.equal(maju(12050), tanpaGlide, 'kurangi gerak mematikan lemparan inersia');
});

test('3D Shift+drag orbits the camera without rotating the avatar and persists on release', () => {
  const store = new Map();
  const emos = [];
  let pegang = 0;
  const el = id => ({id, value: '', textContent: '', onclick: null, oninput: null, hidden: false, attrs: {},
    setAttribute(k, v) { this.attrs[k] = v; }});
  const els = Object.fromEntries(['posisimode', 'posisix', 'posisiy', 'posisiskala', 'posisixv', 'posisiyv', 'posisiskalav', 'posisireset',
    'posisi3d', 'posisiputar', 'posisiputarv', 'posisiputarpenuh',
    'posisiorbityaw', 'posisiorbityawv', 'posisiorbitpitch', 'posisiorbitpitchv'].map(id => [id, el(id)]));
  els.posisix.value = '0'; els.posisiy.value = '0'; els.posisiskala.value = '100';
  els.posisiputar.value = '0'; els.posisiorbityaw.value = '0'; els.posisiorbitpitch.value = '0';
  const cv = {clientWidth: 400, clientHeight: 300, style: {}, setPointerCapture() {}};
  const sandbox = {
    S: {awake: true, mode: '3d', lastSeen: 0, lastHeard: 0},
    cv, ex: 0, ey: 0, rasaSentuhTerakhir: 0,
    localStorage: {getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v))},
    $: id => els[id] || {},
    renderer: {kena: () => ({zona: 'kepala'}), pegang() { pegang++; }, lepas() {}},
    note: () => {}, setEmo: nama => emos.push(nama), ubahRasa: () => {}, speak: () => {}, pick: a => a[0],
  };
  const context = vm.createContext(sandbox);
  vm.runInContext(section('let modeGen = 0;', 'function navigasiGrup('), context);
  vm.runInContext(section('/* ---------- sentuhan ---------- */', '/* ---------- tombol ---------- */'), context);
  vm.runInContext('isiPanelPosisi()', context);

  cv.onpointerdown({pointerType: 'mouse', button: 0, pointerId: 1, offsetX: 100, offsetY: 100, shiftKey: true});
  assert.equal(cv.style.cursor, 'crosshair');
  cv.onpointermove({pointerType: 'mouse', offsetX: 200, offsetY: 70, shiftKey: true});
  assert.deepEqual({...sandbox.S.orbit3d}, {yaw: 45, pitch: 9}, 'geseran pertama mengorbit sebagian');
  cv.onpointermove({pointerType: 'mouse', offsetX: 300, offsetY: 40, shiftKey: true});
  assert.deepEqual({...sandbox.S.orbit3d}, {yaw: 90, pitch: 18}, 'seret horizontal memutar yaw, vertikal memiringkan pitch dan terakumulasi');
  assert.equal(sandbox.S.putar3d, 0, 'orbit tidak memutar badan avatar');
  assert.equal(pegang, 0, 'orbit bukan sentuhan tubuh');
  assert.equal(emos.length, 0, 'orbit tidak memicu reaksi kepala');
  assert.equal(store.has('orbit3d'), false, 'orbit belum disimpan selama seret');
  assert.equal(els.posisiorbityawv.textContent, '90°');
  assert.equal(els.posisiorbitpitchv.textContent, '18°');
  cv.onpointerup({type: 'pointerup', pointerType: 'mouse', button: 0, pointerId: 1, offsetX: 300, offsetY: 40});
  assert.deepEqual(JSON.parse(store.get('orbit3d')), {yaw: 90, pitch: 18});
  assert.ok(!sandbox.S.gesturPaksa, 'orbit tidak dihitung ketuk ganda');

  cv.onpointerdown({pointerType: 'mouse', button: 0, pointerId: 2, offsetX: 200, offsetY: 150, shiftKey: true});
  cv.onpointermove({pointerType: 'mouse', offsetX: -2000, offsetY: 5000, shiftKey: true});
  assert.deepEqual({...sandbox.S.orbit3d}, {yaw: -180, pitch: -20}, 'orbit dibatasi ke rentang aman');
  cv.onpointerup({type: 'pointerup', pointerType: 'mouse', button: 0, pointerId: 2, offsetX: -2000, offsetY: 5000});
  assert.deepEqual(JSON.parse(store.get('orbit3d')), {yaw: -180, pitch: -20});
});

test('3D two-finger pinch zooms and pans, saves on release, and stays out of other modes', () => {
  const store = new Map();
  const emos = [];
  let lepas = 0;
  const el = id => ({id, value: '', textContent: '', onclick: null, oninput: null, hidden: false, attrs: {},
    setAttribute(k, v) { this.attrs[k] = v; }});
  const els = Object.fromEntries(['posisimode', 'posisix', 'posisiy', 'posisiskala', 'posisixv', 'posisiyv', 'posisiskalav', 'posisireset',
    'posisi3d', 'posisiputar', 'posisiputarv', 'posisiputarpenuh',
    'posisiorbityaw', 'posisiorbityawv', 'posisiorbitpitch', 'posisiorbitpitchv'].map(id => [id, el(id)]));
  els.posisix.value = '0'; els.posisiy.value = '0'; els.posisiskala.value = '100';
  const cv = {clientWidth: 400, clientHeight: 300, style: {}, setPointerCapture() {}};
  const sandbox = {
    S: {awake: true, mode: '3d', lastSeen: 0, lastHeard: 0},
    cv, ex: 0, ey: 0, rasaSentuhTerakhir: 0,
    localStorage: {getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v))},
    $: id => els[id] || {},
    renderer: {kena: () => ({zona: 'kepala'}), pegang() {}, lepas() { lepas++; }},
    note: () => {}, setEmo: nama => emos.push(nama), ubahRasa: () => {}, speak: () => {}, pick: a => a[0],
  };
  const context = vm.createContext(sandbox);
  vm.runInContext(section('let modeGen = 0;', 'function navigasiGrup('), context);
  vm.runInContext(section('/* ---------- sentuhan ---------- */', '/* ---------- tombol ---------- */'), context);
  vm.runInContext('isiPanelPosisi()', context);

  cv.onpointerdown({pointerType: 'touch', pointerId: 10, offsetX: 100, offsetY: 100});
  cv.onpointerdown({pointerType: 'touch', pointerId: 11, offsetX: 300, offsetY: 200});
  assert.equal(lepas, 1, 'jari kedua membatalkan genggaman satu jari');
  cv.onpointermove({pointerType: 'touch', pointerId: 10, offsetX: 50, offsetY: 100});
  cv.onpointermove({pointerType: 'touch', pointerId: 11, offsetX: 350, offsetY: 200});
  const tZoom = sandbox.S.tata['3d'];
  assert.ok(Math.abs(tZoom.skala - Math.SQRT2) < 1e-9, 'jarak jari melebar akar 2 memperbesar karakter akar 2');
  assert.ok(Math.abs(tZoom.x) < 1e-9 && Math.abs(tZoom.y) < 1e-9, 'titik tengah tetap tidak menggeser');
  assert.equal(els.posisiskalav.textContent, '141%');
  assert.equal(store.has('tata1'), false, 'tata belum disimpan selama cubit');

  cv.onpointermove({pointerType: 'touch', pointerId: 10, offsetX: 90, offsetY: 70});
  cv.onpointermove({pointerType: 'touch', pointerId: 11, offsetX: 390, offsetY: 170});
  const tGeser = sandbox.S.tata['3d'];
  assert.ok(Math.abs(tGeser.skala - Math.SQRT2) < 1e-9, 'menggeser dua jari menjaga skala');
  assert.ok(Math.abs(tGeser.x - 10) < 1e-9, 'titik tengah bergeser kanan 10%');
  assert.ok(Math.abs(tGeser.y - 10) < 1e-9, 'titik tengah bergeser atas 10%');
  assert.equal(els.posisixv.textContent, '+10%');
  assert.equal(els.posisiyv.textContent, '+10%');

  cv.onpointerup({type: 'pointerup', pointerType: 'touch', pointerId: 10, offsetX: 90, offsetY: 70});
  const simpan = JSON.parse(store.get('tata1'))['3d'];
  assert.ok(Math.abs(simpan.skala - Math.SQRT2) < 1e-9 && Math.abs(simpan.x - 10) < 1e-9 && Math.abs(simpan.y - 10) < 1e-9,
    'cubit menyimpan tata 3D saat jari dilepas');
  cv.onpointerup({type: 'pointerup', pointerType: 'touch', pointerId: 11, offsetX: 390, offsetY: 170});
  assert.ok(!sandbox.S.gesturPaksa, 'cubit tidak dihitung ketuk ganda');
  assert.equal(sandbox.S.putar3d, 0, 'cubit tidak memutar avatar');

  cv.onpointerdown({pointerType: 'touch', pointerId: 20, offsetX: 200, offsetY: 150});
  cv.onpointerdown({pointerType: 'touch', pointerId: 21, offsetX: 210, offsetY: 150});
  cv.onpointermove({pointerType: 'touch', pointerId: 21, offsetX: 390, offsetY: 150});
  assert.equal(sandbox.S.tata['3d'].skala, 2, 'cubit melebar ekstrem dipotong ke skala maksimum 2x');
  cv.onpointerup({type: 'pointercancel', pointerType: 'touch', pointerId: 20, offsetX: 200, offsetY: 150});
  cv.onpointerup({type: 'pointercancel', pointerType: 'touch', pointerId: 21, offsetX: 390, offsetY: 150});

  const chibi = {x: 5, y: 5, skala: 1};
  sandbox.S.mode = 'chibi';
  sandbox.S.tata.chibi = {...chibi};
  cv.onpointerdown({pointerType: 'touch', pointerId: 30, offsetX: 100, offsetY: 100});
  cv.onpointerdown({pointerType: 'touch', pointerId: 31, offsetX: 300, offsetY: 200});
  cv.onpointermove({pointerType: 'touch', pointerId: 30, offsetX: 50, offsetY: 100});
  cv.onpointermove({pointerType: 'touch', pointerId: 31, offsetX: 350, offsetY: 200});
  assert.deepEqual(sandbox.S.tata.chibi, chibi, 'cubit dua jari tidak aktif di luar mode 3D');
  cv.onpointerup({type: 'pointerup', pointerType: 'touch', pointerId: 30, offsetX: 50, offsetY: 100});
  cv.onpointerup({type: 'pointerup', pointerType: 'touch', pointerId: 31, offsetX: 350, offsetY: 200});
});
