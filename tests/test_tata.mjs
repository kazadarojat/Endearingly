import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {buatKaomoji} from '../tampilan.js';
import * as chibi from '../chibi.js';
import * as live2d from '../live2d.js';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const hiyori = readFileSync(new URL('../hiyori.js', import.meta.url), 'utf8');
const polos = v => JSON.parse(JSON.stringify(v));

if (typeof globalThis.DOMPoint === 'undefined') {
  globalThis.DOMPoint = class DOMPoint {
    constructor(x = 0, y = 0) { this.x = x; this.y = y; }
  };
}

const MOODS = {
  tidur: {f: ['(－_－) zzZ'], c: '#8899aa', ms: 1000},
  santai: {f: ['(´｡• ᵕ •｡`)'], c: '#ffffff', ms: 1000},
  senang: {f: ['(≧▽≦)'], c: '#ffd166', ms: 900, move: 'pantul'},
};

function ctxKaomoji() {
  const calls = [];
  let depth = 0;
  return {
    calls, fillStyle: '', shadowColor: '', shadowBlur: 0, globalAlpha: 1, textAlign: '', textBaseline: '',
    measureText: t => ({width: String(t).length * 10}),
    fillText() {},
    save() { depth++; calls.push({op: 'save', depth}); },
    restore() { calls.push({op: 'restore', depth}); depth--; },
    translate(x, y) { calls.push({op: 'translate', x, y, depth}); },
    rotate(a) { calls.push({op: 'rotate', a, depth}); },
    scale(x, y) { calls.push({op: 'scale', x, y, depth}); },
  };
}

function ctxChibiLacak(log = null) {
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
    save() { stack.push({...cur}); log?.push(['save']); },
    restore() { cur = stack.pop() || identitas(); log?.push(['restore']); },
    translate(x, y) { cur.e += cur.a * x + cur.c * y; cur.f += cur.b * x + cur.d * y; log?.push(['translate', x, y]); },
    scale(x, y) { cur.a *= x; cur.b *= x; cur.c *= y; cur.d *= y; log?.push(['scale', x, y]); },
    rotate(a) {
      const c = Math.cos(a), s = Math.sin(a), {a: aa, b: bb, c: cc, d: dd} = cur;
      cur.a = aa * c + cc * s; cur.b = bb * c + dd * s;
      cur.c = -aa * s + cc * c; cur.d = -bb * s + dd * c;
      log?.push(['rotate', a]);
    },
    getTransform() { return salin(); },
  };
  return new Proxy(target, {
    get(t, p) { return p in t ? t[p] : (...args) => { log?.push([p, ...args]); }; },
    set(t, p, v) { t[p] = v; return true; },
  });
}

function ctxLive(log = null) {
  const grad = {addColorStop() {}};
  const target = {
    fillStyle: '', strokeStyle: '', shadowColor: '', shadowBlur: 0, globalAlpha: 1,
    textAlign: '', textBaseline: '', lineJoin: '', lineCap: '', lineWidth: 1, font: '',
    measureText(t) { return {width: String(t).length * 10}; },
    createRadialGradient() { return grad; },
    createLinearGradient() { return grad; },
  };
  return new Proxy(target, {
    get(t, p) { return p in t ? t[p] : (...args) => { log?.push([p, ...args]); }; },
    set(t, p, v) { t[p] = v; return true; },
  });
}

test('Kaomoji position and scale move drawing and hit zones together', () => {
  const r = buatKaomoji(MOODS);
  const g = ctxKaomoji();
  r.gambar(g, 400, 400, {mood: 'santai', t: 10, tenang: true, tata: {x: 25, y: 10, skala: 1.5}});
  const tr = g.calls.find(c => c.op === 'translate' && c.depth === 1);
  const sc = g.calls.find(c => c.op === 'scale' && c.depth === 1);
  assert.deepEqual({x: tr.x, y: tr.y}, {x: 400 / 2 + 100, y: 400 * .45 - 40});
  assert.deepEqual({x: sc.x, y: sc.y}, {x: 1.5, y: 1.5});
  assert.deepEqual(r.kena(300, 140, 400, 400), {zona: 'hidung'});

  r.gambar(g, 400, 400, {mood: 'santai', t: 10, tenang: true, tata: {x: 50, y: 0, skala: 1}});
  assert.deepEqual(r.kena(400, 180, 400, 400), {zona: 'hidung'});
  assert.equal(r.kena(200, 180, 400, 400), null, 'posisi lama tidak lagi tersentuh setelah karakter digeser');

  const g2 = ctxKaomoji();
  r.gambar(g2, 400, 400, {mood: 'santai', t: 10, tenang: true, tata: {x: 999, y: -999, skala: 99}});
  const tr2 = g2.calls.find(c => c.op === 'translate' && c.depth === 1);
  const sc2 = g2.calls.find(c => c.op === 'scale' && c.depth === 1);
  assert.deepEqual({x: tr2.x, y: tr2.y}, {x: 400, y: 380});
  assert.deepEqual({x: sc2.x, y: sc2.y}, {x: 2, y: 2});
  assert.deepEqual(r.kena(400, 380, 400, 400), {zona: 'hidung'});
});

test('Chibi position and scale transform the drawing and inverse-mapped hit zones', () => {
  const w = 762, h = 754, dasar = Math.min(w / 340, h / 500);
  const log = [];
  chibi.hentikan();
  chibi.gambar(ctxChibiLacak(log), w, h, {mood: 'santai', t: 0, tenang: true, ex: 0, ey: 0, tata: {x: 20, y: 10, skala: 1.3}});
  assert.deepEqual(log[0], ['save']);
  assert.ok(Math.abs(log[1][1] - (w / 2 + .2 * w)) < 1e-9);
  assert.ok(Math.abs(log[1][2] - (h * .5 - .1 * h)) < 1e-9);
  assert.ok(Math.abs(log[2][1] - dasar * 1.3) < 1e-9);
  assert.ok(Math.abs(log[2][2] - dasar * 1.3) < 1e-9);

  const log2 = [];
  chibi.hentikan();
  chibi.gambar(ctxChibiLacak(log2), w, h, {mood: 'santai', t: 0, tenang: true, ex: 0, ey: 0, tata: {x: 999, y: -999, skala: 99}});
  assert.deepEqual(log2[1], ['translate', w, h]);
  assert.deepEqual(log2[2], ['scale', dasar * 2, dasar * 2]);

  const pusatY = h * .5 - 131.4 * dasar;
  chibi.hentikan();
  chibi.gambar(ctxChibiLacak(), w, h, {mood: 'santai', t: 0, tenang: true, ex: 0, ey: 0, tata: {x: 0, y: 0, skala: 1}});
  assert.deepEqual(chibi.kena(w / 2, pusatY), {zona: 'wajah'});
  assert.deepEqual(chibi.kena(w / 2, pusatY - 32 * dasar), {zona: 'kepala'});

  chibi.gambar(ctxChibiLacak(), w, h, {mood: 'santai', t: 0, tenang: true, ex: 0, ey: 0, tata: {x: 30, y: 0, skala: 1}});
  assert.deepEqual(chibi.kena(w / 2 + .3 * w, pusatY), {zona: 'wajah'});
  assert.equal(chibi.kena(w / 2, pusatY), null, 'zona sentuh lama ikut berpindah');

  const dasar2 = dasar * 1.4;
  const pusatY2 = h * .5 - 131.4 * dasar2;
  const titikTepi = [w / 2 + 170, pusatY2];
  chibi.gambar(ctxChibiLacak(), w, h, {mood: 'santai', t: 0, tenang: true, ex: 0, ey: 0, tata: {x: 0, y: 0, skala: 1.4}});
  assert.notEqual(chibi.kena(...titikTepi), null);
  chibi.gambar(ctxChibiLacak(), w, h, {mood: 'santai', t: 0, tenang: true, ex: 0, ey: 0, tata: {x: 0, y: 0, skala: 1}});
  assert.equal(chibi.kena(...titikTepi), null, 'batas wajah membesar mengikuti skala');
  chibi.hentikan();
});

test('Live2D vector rig position and scale change view and hit mapping', () => {
  const w = 480, h = 360, opsi = {mood: 'santai', status: 'siap', gestur: 'diam', t: 1000, tenang: true};
  const s0 = Math.max(.05, Math.min(w / 620, h / 840));
  const s = s0 * 1.2;
  const ox = w / 2 + .2 * w;
  const oy = h * .5 - 182 * s - .1 * h;

  const log = [];
  live2d.hentikan();
  live2d.gambar(ctxLive(log), w, h, {...opsi, tata: {x: 20, y: 10, skala: 1.2}});
  assert.deepEqual(log.find(c => c[0] === 'translate'), ['translate', ox, oy]);
  assert.deepEqual(log.find(c => c[0] === 'scale'), ['scale', s, s]);
  assert.deepEqual(live2d.kena(ox, oy - 60 * s, w, h, 0, 0), {zona: 'kepala'});
  assert.deepEqual(live2d.kena(ox - 80 * s, oy + 330 * s, w, h, 0, 0), {zona: 'tangan', sisi: -1});
  const ox0 = w / 2, oy0 = h * .5 - 182 * s0;
  assert.equal(live2d.kena(ox0, oy0 - 60 * s0, w, h, 0, 0), null, 'koordinat lama tidak lagi mengenai karakter');
  live2d.hentikan();

  const a = [], b = [];
  live2d.gambar(ctxLive(a), w, h, {...opsi, tata: {x: 999, y: -999, skala: 99}});
  live2d.hentikan();
  live2d.gambar(ctxLive(b), w, h, {...opsi, tata: {x: 50, y: -50, skala: 2}});
  assert.deepEqual(a, b, 'nilai tata di luar batas dipotong ke batas aman');
  live2d.hentikan();
});

test('Hiyori camera and hit mapping honor per-mode position and scale', () => {
  const awal = hiyori.indexOf('const batas =');
  const akhir = hiyori.indexOf('function muatSkrip(');
  const awalKamera = hiyori.indexOf('function kameraDi(');
  const akhirKamera = hiyori.indexOf('export async function muatHiyori(', awalKamera);
  assert.ok(awal > 0 && akhir > awal && awalKamera > 0 && akhirKamera > awalKamera);
  const sandbox = {};
  const kode = hiyori.slice(awal, akhir) + '\n' + hiyori.slice(awalKamera, akhirKamera)
    + '\nglobalThis.__kamera = {kameraDi, kenaDi, tataDari};';
  vm.runInContext(kode, vm.createContext(sandbox));
  const {kameraDi, kenaDi, tataDari} = sandbox.__kamera;
  const w = 762, h = 754, W = 2976, H = 4175;
  const dasar = Math.min(h * 1.47 / H, w * .95 / W);

  const k0 = kameraDi(w, h, W, H, 0, 0);
  assert.equal(k0.s, dasar);
  assert.equal(k0.cx, w / 2);
  assert.equal(k0.cy, h * .34 + (H / 2 - H * .2) * dasar);

  const t = {x: -15, y: 10, skala: .85};
  const k1 = kameraDi(w, h, W, H, 0, 0, t);
  assert.ok(Math.abs(k1.s - dasar * .85) < 1e-9);
  assert.ok(Math.abs(k1.cx - (w / 2 - .15 * w)) < 1e-9);
  assert.ok(Math.abs(k1.cy - (h * .34 + (H / 2 - H * .2) * (dasar * .85) - .1 * h)) < 1e-9);

  const layar = (k, nx, ny) => [k.cx + (nx - .5) * W * k.s, k.cy + (ny - .5) * H * k.s];
  const [hx, hy] = layar(k0, .67, .54);
  assert.deepEqual(polos(kenaDi(hx, hy, w, h, 0, 0, {W, H, tata: t})), null, 'titik lama tidak lagi mengenai karakter');
  const [nx, ny] = layar(k1, .67, .54);
  assert.deepEqual(polos(kenaDi(nx, ny, w, h, 0, 0, {W, H, tata: t})), {zona: 'tangan', sisi: 1});
  assert.deepEqual(polos(tataDari({x: 999, y: -999, skala: 99})), {x: 50, y: -50, skala: 2});
  assert.deepEqual(polos(tataDari(null)), {x: 0, y: 0, skala: 1});
});

test('UI position panel clamps, persists per mode, restores after reload and resets selectively', () => {
  assert.match(html, /id="posisix"[^>]*min="-50"[^>]*max="50"/);
  assert.match(html, /id="posisiy"[^>]*min="-50"[^>]*max="50"/);
  assert.match(html, /id="posisiskala"[^>]*min="50"[^>]*max="200"/);
  assert.match(html, /id="posisiputar"[^>]*min="0"[^>]*max="360"/);
  assert.match(html, /id="posisiputarpenuh"[^>]*>Putar 360°/);
  assert.match(html, /id="posisiorbityaw"[^>]*min="-180"[^>]*max="180"/);
  assert.match(html, /id="posisiorbitpitch"[^>]*min="-20"[^>]*max="50"/);
  assert.match(html, /id="posisi3d"[^>]*hidden/);
  const from = html.indexOf('let modeGen = 0;'), to = html.indexOf('function navigasiGrup(', from);
  assert.ok(from > 0 && to > from);
  const potongan = html.slice(from, to);

  function buatKonteks(simpanan = {}, opsi = {}) {
    const store = new Map(Object.entries(simpanan));
    const buatEl = id => ({id, value: '', textContent: '', onclick: null, oninput: null, hidden: false, attrs: {},
      setAttribute(k, v) { this.attrs[k] = v; }});
    const els = Object.fromEntries(['posisimode', 'posisix', 'posisiy', 'posisiskala', 'posisixv', 'posisiyv', 'posisiskalav', 'posisireset',
      'posisi3d', 'posisiputar', 'posisiputarv', 'posisiputarpenuh',
      'posisiorbityaw', 'posisiorbityawv', 'posisiorbitpitch', 'posisiorbitpitchv']
      .map(id => [id, buatEl(id)]));
    els.posisix.value = '0'; els.posisiy.value = '0'; els.posisiskala.value = '100';
    els.posisiputar.value = '0'; els.posisiputarv.textContent = '0°'; els.posisiputarpenuh.textContent = 'Putar 360°';
    els.posisiorbityaw.value = '0'; els.posisiorbityawv.textContent = '0°';
    els.posisiorbitpitch.value = '0'; els.posisiorbitpitchv.textContent = '0°';
    els.posisi3d.hidden = true;
    const tombol = ['chibi', 'kaomoji', 'live2d', '3d', 'nyata'].map(mode => ({
      dataset: {mode}, attrs: {},
      classList: {toggle() {}},
      setAttribute(k, v) { this.attrs[k] = v; },
    }));
    const grup = {children: tombol};
    const panelgaya = {hidden: false};
    const sandbox = {
      S: {mode: 'chibi'},
      localStorage: {getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v))},
      $: id => id === 'mode' ? grup : id === 'panelgaya' ? panelgaya : (els[id] || {}),
    };
    if (opsi.gambarSekarang) sandbox.gambarSekarang = opsi.gambarSekarang;
    const context = vm.createContext(sandbox);
    vm.runInContext(potongan, context);
    return {sandbox, els, grup, panelgaya, store, api: vm.runInContext('({tampilMode, isiPanelPosisi, tataMode, majuPutar3d})', context)};
  }

  const h = buatKonteks();
  h.api.tampilMode('chibi');
  assert.equal(h.els.posisimode.textContent, 'Chibi');
  assert.equal(h.els.posisi3d.hidden, true, 'kontrol rotasi tersembunyi di luar mode 3D');
  assert.deepEqual([h.els.posisix.value, h.els.posisiy.value, h.els.posisiskala.value], [0, 0, 100]);
  assert.deepEqual([h.els.posisixv.textContent, h.els.posisiyv.textContent, h.els.posisiskalav.textContent], ['0%', '0%', '100%']);

  h.els.posisix.value = 25; h.els.posisiy.value = -10; h.els.posisiskala.value = 140;
  h.els.posisix.oninput();
  assert.deepEqual(polos(h.sandbox.S.tata.chibi), {x: 25, y: -10, skala: 1.4});
  assert.deepEqual([h.els.posisixv.textContent, h.els.posisiyv.textContent, h.els.posisiskalav.textContent], ['+25%', '-10%', '140%']);
  assert.deepEqual(JSON.parse(h.store.get('tata1')).kaomoji, {x: 0, y: 0, skala: 1});

  h.api.tampilMode('kaomoji');
  assert.equal(h.els.posisimode.textContent, 'Kaomoji');
  assert.deepEqual([h.els.posisix.value, h.els.posisiy.value, h.els.posisiskala.value], [0, 0, 100]);
  h.els.posisix.value = 999; h.els.posisiy.value = -999; h.els.posisiskala.value = 999;
  h.els.posisiskala.oninput();
  assert.deepEqual(polos(h.sandbox.S.tata.kaomoji), {x: 50, y: -50, skala: 2});
  assert.deepEqual([h.els.posisix.value, h.els.posisiy.value, h.els.posisiskala.value], [50, -50, 200]);
  assert.deepEqual([h.els.posisixv.textContent, h.els.posisiyv.textContent, h.els.posisiskalav.textContent], ['+50%', '-50%', '200%']);

  h.api.tampilMode('chibi');
  assert.deepEqual([h.els.posisix.value, h.els.posisiy.value, h.els.posisiskala.value], [25, -10, 140]);
  assert.equal(h.grup.children[0].attrs['aria-pressed'], 'true');
  assert.equal(h.grup.children[1].attrs['aria-pressed'], 'false');

  const muatUlang = buatKonteks(Object.fromEntries(h.store));
  muatUlang.api.tampilMode('chibi');
  assert.deepEqual([muatUlang.els.posisix.value, muatUlang.els.posisiy.value, muatUlang.els.posisiskala.value], [25, -10, 140]);
  muatUlang.els.posisireset.onclick();
  assert.deepEqual(polos(muatUlang.sandbox.S.tata.chibi), {x: 0, y: 0, skala: 1});
  assert.deepEqual(JSON.parse(muatUlang.store.get('tata1')).kaomoji, {x: 50, y: -50, skala: 2}, 'reset hanya mengubah mode aktif');
  assert.deepEqual([muatUlang.els.posisix.value, muatUlang.els.posisiy.value, muatUlang.els.posisiskala.value], [0, 0, 100]);

  const rusak = buatKonteks({tata1: '{"chibi":{"x":"25","y":null,"skala":9},"live2d":5}', putar3d: 'bukan json'});
  assert.deepEqual(polos(rusak.sandbox.S.tata), {
    chibi: {x: 0, y: 0, skala: 2}, kaomoji: {x: 0, y: 0, skala: 1}, live2d: {x: 0, y: 0, skala: 1}, '3d': {x: 0, y: 0, skala: 1}, nyata: {x: 0, y: 0, skala: 1},
  });
  assert.equal(rusak.sandbox.S.putar3d, 0);
  assert.deepEqual({...rusak.sandbox.S.orbit3d}, {yaw: 0, pitch: 0});
  const bukanJson = buatKonteks({tata1: 'bukan json', putar3d: '-90', orbit3d: 'bukan json'});
  assert.deepEqual(polos(bukanJson.sandbox.S.tata.chibi), {x: 0, y: 0, skala: 1});
  assert.equal(bukanJson.sandbox.S.putar3d, 270, 'sudut rotasi 3D dinormalisasi ke 0..360');
  assert.deepEqual({...bukanJson.sandbox.S.orbit3d}, {yaw: 0, pitch: 0}, 'orbit rusak kembali ke netral');
  const orbitLiar = buatKonteks({orbit3d: '{"yaw":999,"pitch":-999}'});
  assert.deepEqual({...orbitLiar.sandbox.S.orbit3d}, {yaw: 180, pitch: -20}, 'orbit liar dipotong ke batas aman');

  const tiga = buatKonteks();
  tiga.api.tampilMode('3d');
  assert.equal(tiga.els.posisimode.textContent, '3D');
  assert.equal(tiga.els.posisi3d.hidden, false, 'kontrol rotasi hanya tampil di mode 3D');
  assert.deepEqual([tiga.els.posisix.value, tiga.els.posisiy.value, tiga.els.posisiskala.value], [0, 0, 100]);
  tiga.els.posisix.value = 10; tiga.els.posisiy.value = 20; tiga.els.posisiskala.value = 150;
  tiga.els.posisix.oninput();
  assert.deepEqual(polos(tiga.sandbox.S.tata['3d']), {x: 10, y: 20, skala: 1.5});
  assert.equal(tiga.grup.children[3].attrs['aria-pressed'], 'true');

  tiga.els.posisiputar.value = '90';
  tiga.els.posisiputar.oninput();
  assert.equal(tiga.sandbox.S.putar3d, 90);
  assert.equal(tiga.els.posisiputarv.textContent, '90°');
  assert.equal(JSON.parse(tiga.store.get('putar3d')), 90);
  tiga.els.posisiorbityaw.value = '-65';
  tiga.els.posisiorbityaw.oninput();
  tiga.els.posisiorbitpitch.value = '120';
  tiga.els.posisiorbitpitch.oninput();
  assert.deepEqual({...tiga.sandbox.S.orbit3d}, {yaw: -65, pitch: 50}, 'slider orbit memotong pitch ke 50°');
  assert.equal(tiga.els.posisiorbityawv.textContent, '-65°');
  assert.equal(tiga.els.posisiorbitpitch.value, 50);
  assert.equal(tiga.els.posisiorbitpitchv.textContent, '50°');
  assert.deepEqual(JSON.parse(tiga.store.get('orbit3d')), {yaw: -65, pitch: 50});
  assert.equal(tiga.els.posisiputarpenuh.textContent, 'Putar 360°');
  tiga.els.posisiputarpenuh.onclick();
  assert.equal(tiga.sandbox.S.putar3dJalan, true);
  assert.equal(tiga.els.posisiputarpenuh.textContent, 'Hentikan putaran');
  assert.equal(tiga.els.posisiputarpenuh.attrs['aria-pressed'], 'true');
  assert.equal(tiga.api.majuPutar3d(1000), 90);
  const sudutJalan = tiga.api.majuPutar3d(1100);
  assert.ok(sudutJalan > 90 && sudutJalan < 100, 'putaran 360° berjalan bertahap mengikuti waktu');
  tiga.els.posisiputarpenuh.onclick();
  assert.equal(tiga.sandbox.S.putar3dJalan, false);
  assert.equal(tiga.els.posisiputarpenuh.textContent, 'Putar 360°');
  const sudutSimpan = JSON.parse(tiga.store.get('putar3d'));
  assert.ok(sudutSimpan > 90 && sudutSimpan < 100);

  const tigaUlang = buatKonteks(Object.fromEntries(tiga.store));
  tigaUlang.api.tampilMode('3d');
  assert.deepEqual([tigaUlang.els.posisix.value, tigaUlang.els.posisiy.value, tigaUlang.els.posisiskala.value], [10, 20, 150]);
  assert.equal(Number(tigaUlang.els.posisiputar.value), Math.round(sudutSimpan));
  assert.equal(tigaUlang.els.posisiputarv.textContent, Math.round(sudutSimpan) + '°');
  assert.equal(Number(tigaUlang.els.posisiorbityaw.value), -65);
  assert.equal(tigaUlang.els.posisiorbityawv.textContent, '-65°');
  assert.equal(Number(tigaUlang.els.posisiorbitpitch.value), 50);
  assert.equal(tigaUlang.els.posisiorbitpitchv.textContent, '50°');
  assert.equal(tigaUlang.els.posisi3d.hidden, false);
  tigaUlang.els.posisiputarpenuh.onclick();
  assert.equal(tigaUlang.sandbox.S.putar3dJalan, true);
  tigaUlang.api.tampilMode('chibi');
  assert.equal(tigaUlang.sandbox.S.putar3dJalan, false, 'pindah mode menghentikan putaran otomatis');
  tigaUlang.api.tampilMode('3d');
  tigaUlang.els.posisireset.onclick();
  assert.equal(tigaUlang.sandbox.S.putar3d, 0);
  assert.equal(JSON.parse(tigaUlang.store.get('putar3d')), 0);
  assert.deepEqual({...tigaUlang.sandbox.S.orbit3d}, {yaw: 0, pitch: 0});
  assert.deepEqual(JSON.parse(tigaUlang.store.get('orbit3d')), {yaw: 0, pitch: 0});
  assert.equal(Number(tigaUlang.els.posisiorbityaw.value), 0);
  assert.equal(tigaUlang.els.posisiorbitpitchv.textContent, '0°');
  assert.deepEqual(polos(tigaUlang.sandbox.S.tata['3d']), {x: 0, y: 0, skala: 1});

  const potret = buatKonteks();
  potret.api.tampilMode('nyata');
  assert.equal(potret.els.posisimode.textContent, 'Nyata');
  potret.els.posisix.value = -15; potret.els.posisiy.value = 5; potret.els.posisiskala.value = 120;
  potret.els.posisiskala.oninput();
  assert.deepEqual(polos(potret.sandbox.S.tata.nyata), {x: -15, y: 5, skala: 1.2});
  assert.equal(potret.grup.children[4].attrs['aria-pressed'], 'true');

  let digambar = 0;
  const segera = buatKonteks({}, {gambarSekarang: () => { digambar++; }});
  segera.api.tampilMode('3d');
  segera.els.posisiputar.value = '45';
  segera.els.posisiputar.oninput();
  assert.equal(digambar, 1, 'slider rotasi memicu gambar langsung tanpa menunggu rAF');
  segera.els.posisiorbityaw.value = '30';
  segera.els.posisiorbityaw.oninput();
  assert.equal(digambar, 2, 'slider orbit kamera memicu gambar langsung tanpa menunggu rAF');
  segera.els.posisireset.onclick();
  assert.equal(digambar, 3, 'reset 3D juga memicu gambar langsung');
  segera.api.tampilMode('chibi');
  segera.els.posisireset.onclick();
  assert.equal(digambar, 3, 'reset di luar mode 3D tidak memicu gambar 3D');
});
