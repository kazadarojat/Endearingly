import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {buatKaomoji} from '../tampilan.js';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const server = readFileSync(new URL('../server.ps1', import.meta.url), 'utf8');
const gitignore = readFileSync(new URL('../.gitignore', import.meta.url), 'utf8');

function section(start, end) {
  const from = html.indexOf(start), to = html.indexOf(end, from);
  assert.ok(from >= 0 && to > from, 'UI section must exist: ' + start);
  return html.slice(from, to);
}

test('M5 5.1 proprietary asset folders stay ignored and the optional /live2d/ route is guarded', () => {
  assert.match(gitignore, /^live2d\/core\/$/m);
  assert.match(gitignore, /^live2d\/models\/$/m);
  const from = server.indexOf("if ($path.StartsWith('/live2d/'))");
  const to = server.indexOf("if ($path -match '^/[A-Za-z0-9_-]+\\.js$')", from);
  assert.ok(from >= 0 && to > from, 'rute /live2d/ harus ada');
  const route = server.slice(from, to);
  assert.match(route, /\$live2dRoot/, 'rute memakai root live2d lokal');
  assert.match(route, /GetFullPath\(/, 'path dinormalisasi sebelum dibaca');
  assert.match(route, /StartsWith\(\$live2dRoot \+ '\\', \[StringComparison\]::OrdinalIgnoreCase\)/, 'path traversal ditolak');
  assert.match(route, /\.ContainsKey\(\$ext\)/, 'ekstensi dibatasi allowlist MIME');
  assert.match(route, /Test-Path -LiteralPath \$file -PathType Leaf/, 'hanya file biasa yang dilayani');
  assert.match(route, /StatusCode = 404/);
});

function tombolMode(nama) {
  return {
    dataset: nama ? {mode: nama} : {}, disabled: false, attrs: {}, aktif: false,
    classList: {toggle(k, on) { if (k === 'aktif') this._tbl.aktif = !!on; }},
    setAttribute(k, v) { this.attrs[k] = v; },
    focus() { this.focused = true; },
    click() { this.clicked = (this.clicked || 0) + 1; },
  };
}
function tombolDenganClass(nama) {
  const b = tombolMode(nama);
  b.classList._tbl = b;
  return b;
}

function buatKonteksMode() {
  const store = new Map();
  const log = [];
  let dibuat = 0;
  const rangkai = nama => ({nama, dibuat: ++dibuat, dilepas: false, hentikan() { this.dilepas = true; log.push('hentikan:' + nama); }});
  const modul = {
    muatChibi: async () => rangkai('chibi'),
    muatLive2d: async () => rangkai('live2d'),
    buatKaomoji: () => rangkai('kaomoji'),
  };
  const grup = {children: [tombolDenganClass('chibi'), tombolDenganClass('kaomoji'), tombolDenganClass('live2d'), tombolDenganClass(null)], addEventListener() {}};
  const panel = {hidden: false};
  const sandbox = {
    S: {mode: 'chibi', memori: {fakta: ['kopi']}, persona: {nama: 'Ringly', sifat: 'hangat'}, izin: {simpan: true, mikrofon: true}},
    MOODS: {santai: {f: ['(・_・)']}},
    renderer: null,
    modulTampilan: modul,
    siapTampilan: Promise.resolve(modul),
    localStorage: {getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v))},
    $: id => id === 'mode' ? grup : id === 'panelgaya' ? panel : {},
    isiPanelGaya() {},
    note() {},
  };
  const context = vm.createContext(sandbox);
  vm.runInContext(section('let modeGen = 0;', 'function navigasiGrup('), context);
  return {sandbox, grup, store, log, pilihMode: vm.runInContext('pilihMode', context)};
}

test('M5 5.4 repeated three-mode switching releases every old renderer and leaves memory, persona and permissions intact', async () => {
  const h = buatKonteksMode();
  const sebelum = structuredClone({memori: h.sandbox.S.memori, persona: h.sandbox.S.persona, izin: h.sandbox.S.izin});
  const urutan = ['chibi', 'live2d', 'kaomoji', 'live2d'];
  const semuaRenderer = [];
  let jumlah = 0;
  for (let putaran = 0; putaran < 6; putaran++) {
    for (const nama of urutan) {
      await h.pilihMode(nama);
      jumlah++;
      const aktif = h.sandbox.renderer;
      assert.equal(aktif.nama, nama);
      assert.equal(h.sandbox.S.mode, nama);
      assert.equal(h.store.get('mode2'), nama);
      if (!semuaRenderer.includes(aktif)) semuaRenderer.push(aktif);
      for (const lama of semuaRenderer) if (lama !== aktif) assert.equal(lama.dilepas, true, `renderer lama ${lama.nama} harus dilepas`);
      assert.equal(h.grup.children.find(b => b.dataset.mode === nama).attrs['aria-pressed'], 'true');
      assert.equal(h.grup.children[2].attrs['aria-pressed'], String(nama === 'live2d'));
    }
  }
  assert.equal(jumlah, 24);
  assert.equal(semuaRenderer.length, 24, 'setiap pemuatan membuat renderer baru tanpa memakai ulang yang sudah dilepas');
  assert.equal(semuaRenderer.filter(r => !r.dilepas).length, 1, 'hanya renderer aktif yang belum dilepas');
  assert.equal(h.log.length, 23, 'setiap pergantian setelah renderer pertama melepas renderer lama');
  assert.deepEqual({memori: h.sandbox.S.memori, persona: h.sandbox.S.persona, izin: h.sandbox.S.izin}, sebelum);
});

function ctxKaomoji() {
  const grad = {addColorStop() {}};
  return new Proxy({
    fillStyle: '', strokeStyle: '', shadowColor: '', shadowBlur: 0, globalAlpha: 1,
    textAlign: '', textBaseline: '', lineJoin: '', lineCap: '', lineWidth: 1, font: '',
    measureText(t) { return {width: String(t).length * 10}; },
    createRadialGradient() { return grad; },
    createLinearGradient() { return grad; },
  }, {
    get(t, p) { return p in t ? t[p] : () => {}; },
    set(t, p, v) { t[p] = v; return true; },
  });
}

test('M5 5.5 Kaomoji sustains at least 30 FPS with status, mouth and decorations active (CPU benchmark)', t => {
  const moods = {
    santai: {f: ['(´｡• ᵕ •｡`)'], c: '#ffffff', ms: 1000, deco: '✧'},
    senang: {f: ['ヽ(・∀・)ﾉ', '(≧▽≦)'], c: '#ffd36e', ms: 900, deco: '★'},
    sedih: {f: ['(｡•́︿•̀｡)'], c: '#8fb8ff', ms: 1400, move: 'miring'},
    bicara: {f: ['(・o・)', '(・ω・)'], diam: '(・_・)', c: '#6ef3ff', ms: 500, deco: '♪'},
  };
  const r = buatKaomoji(moods);
  const g = ctxKaomoji();
  for (let i = 0; i < 30; i++) r.gambar(g, 480, 360, {mood: 'santai', status: 'siap', t: i * 16});
  const frames = 300;
  const daftarMood = ['santai', 'senang', 'sedih', 'bicara'];
  const daftarStatus = ['siap', 'mendengarkan', 'berpikir', 'berbicara'];
  const mulai = performance.now();
  for (let i = 0; i < frames; i++) {
    const status = daftarStatus[i % daftarStatus.length];
    r.gambar(g, 480, 360, {
      mood: daftarMood[i % daftarMood.length], status, t: i * 16.67,
      ex: Math.sin(i / 12) * .6, ey: Math.cos(i / 17) * .3, mulut: (Math.sin(i / 3) + 1) / 2,
    });
  }
  const ms = performance.now() - mulai;
  const fps = frames / (ms / 1000);
  t.diagnostic(`Kaomoji ${frames} bingkai dalam ${ms.toFixed(1)} ms = ${fps.toFixed(0)} FPS (benchmark CPU)`);
  assert.ok(fps >= 30, `Kaomoji hanya ${fps.toFixed(1)} FPS; minimum 30 FPS`);
});
