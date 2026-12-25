import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {buatKaomoji, muatChibi} from '../tampilan.js';

const MOODS = {
  tidur: {f: ['(－_－) zzZ'], c: '#8899aa', ms: 1000},
  santai: {f: ['(´｡• ᵕ •｡`)'], c: '#ffffff', ms: 1000},
  senang: {f: ['(≧▽≦)'], c: '#ffd166', ms: 900, move: 'pantul'},
  kedip: {f: ['(-_-)'], c: '#ffffff', ms: 200},
};

function ctxPalsu() {
  const calls = [];
  let depth = 0;
  const g = {
    calls, fillStyle: '', shadowColor: '', shadowBlur: 0, globalAlpha: 1, textAlign: '', textBaseline: '',
    measureText: t => ({width: String(t).length * 10}),
    fillText(t, x, y) { calls.push({op: 'fillText', text: String(t), x, y, alpha: this.globalAlpha, depth}); },
    save() { depth++; calls.push({op: 'save'}); },
    restore() { depth--; calls.push({op: 'restore'}); },
    translate(x, y) { calls.push({op: 'translate', x, y}); },
    rotate(a) { calls.push({op: 'rotate', a}); },
    scale(x, y) { calls.push({op: 'scale', x, y}); },
  };
  return g;
}
const teksWajah = g => g.calls.filter(c => c.op === 'fillText' && c.depth > 0);

test('kaomoji renderer draws, animates, hit-tests and resets', () => {
  const r = buatKaomoji(MOODS);
  const g = ctxPalsu();
  r.gambar(g, 400, 400, {mood: 'senang', t: 0});
  r.gambar(g, 400, 400, {mood: 'senang', t: 500});
  assert.equal(r.nama, 'kaomoji');
  assert.ok(g.calls.filter(c => c.op === 'fillText').some(c => c.text.includes('senang') || c.text.includes('≧') || c.text.includes('(')));
  assert.ok(g.calls.some(c => c.op === 'scale' && c.x > 1));
  assert.deepEqual(r.kena(200, 180, 400, 400), {zona: 'hidung'});
  assert.deepEqual(r.kena(280, 180, 400, 400), {zona: 'pipi'});
  assert.deepEqual(r.kena(200, 128, 400, 400), {zona: 'kepala'});
  assert.equal(r.kena(0, 0, 400, 400), null);
  r.hentikan();
  const g2 = ctxPalsu();
  r.gambar(g2, 400, 400, {mood: 'tidak-ada', t: 100});
  assert.ok(g2.calls.some(c => c.op === 'fillText' && c.text.includes('´')));
  assert.doesNotThrow(() => r.pegang());
  assert.doesNotThrow(() => r.lepas());
});

test('kaomoji crossfades moods and snaps blinking without stuck alpha', () => {
  const r = buatKaomoji(MOODS);
  const g = ctxPalsu();
  r.gambar(g, 400, 400, {mood: 'santai', t: 0});
  r.gambar(g, 400, 400, {mood: 'santai', t: 100});
  const alphas = teksWajah(g).map(c => c.alpha);
  assert.ok(alphas.some(a => a > 0 && a < 1));
  g.calls.length = 0;
  r.gambar(g, 400, 400, {mood: 'kedip', t: 200});
  const kedipAlphas = teksWajah(g).map(c => c.alpha);
  assert.ok(kedipAlphas.length > 0);
  assert.ok(kedipAlphas.every(a => a === 0 || a === 1));
});

test('chibi adapter delegates drawing, touch and cleanup with cached module', async () => {
  const calls = [];
  const modul = {
    PILIHAN: {rambut: {label: 'Rambut'}}, BAWAAN: {rambut: '#000'},
    gambar(g, w, h, o) { calls.push(['gambar', w, h, o.mood, o.gaya]); },
    kena(x, y) { calls.push(['kena', x, y]); return {zona: 'kepala'}; },
    pegang(hit, x, y) { calls.push(['pegang', hit.zona, x, y]); },
    lepas() { calls.push(['lepas']); },
  };
  let impor = 0;
  const a = await muatChibi(async () => { impor++; return modul; });
  assert.equal(impor, 1);
  assert.equal(a.nama, 'chibi');
  assert.deepEqual(a.pilihan, modul.PILIHAN);
  assert.deepEqual(a.bawaan, modul.BAWAAN);
  a.gambar({}, 300, 200, {mood: 'santai', t: 1});
  a.gambar({}, 300, 200, {mood: 'senang', t: 2, gaya: {rambut: '#f00'}});
  assert.deepEqual(calls[0], ['gambar', 300, 200, 'santai', {}]);
  assert.deepEqual(calls[1], ['gambar', 300, 200, 'senang', {rambut: '#f00'}]);
  assert.deepEqual(a.kena(10, 20), {zona: 'kepala'});
  a.pegang({zona: 'kepala'}, 10, 20);
  a.lepas();
  a.hentikan();
  assert.deepEqual(calls.slice(2), [['kena', 10, 20], ['pegang', 'kepala', 10, 20], ['lepas'], ['lepas']]);
  const b = await muatChibi(() => { throw new Error('tidak boleh impor ulang'); });
  assert.equal(b.nama, 'chibi');
  assert.equal(impor, 1);
});

test('renderer module has no dependency on memory, permission, sensor or conversation modules', () => {
  const sumber = readFileSync(new URL('../tampilan.js', import.meta.url), 'utf8');
  assert.doesNotMatch(sumber, /from\s+['"]\.\/(ingatan|kebijakan|agent|percakapan|otak|indera|stt)/);
  assert.doesNotMatch(sumber, /import\s*\(\s*['"]\/(ingatan|kebijakan|agent|percakapan|otak|indera|stt)/);
  assert.doesNotMatch(sumber, /\b(localStorage|fetch|ingatan|kebijakan)\b/);
  const chibi = readFileSync(new URL('../chibi.js', import.meta.url), 'utf8');
  assert.doesNotMatch(chibi, /^\s*import\s/m);
});

test('UI draw loop only depends on renderer contract and falls back safely', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const awal = html.indexOf('function gambarFrame(t, hitung = true) {'), akhir = html.indexOf('requestAnimationFrame(draw);', awal);
  assert.ok(awal > 0 && akhir > awal);
  const draw = html.slice(awal, akhir);
  assert.match(draw, /renderer\?\.gambar\?\./);
  assert.doesNotMatch(draw, /ingatan|rasaAktif|kebijakan|boleh\(/);
  assert.match(draw, /kembali ke Kaomoji|Tampilan gagal/);
});
