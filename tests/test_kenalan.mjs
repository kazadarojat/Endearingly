import assert from 'node:assert/strict';
import {test, beforeEach} from 'node:test';
import {readFileSync} from 'node:fs';
import * as kenalan from '../kenalan.js';

const store = new Map();
let gagalTulis = false;
let gagalHapus = false;
globalThis.localStorage = {
  getItem: k => store.has(k) ? store.get(k) : null,
  setItem: (k, v) => { if (gagalTulis) throw new Error('quota'); store.set(k, String(v)); },
  removeItem: k => { if (gagalHapus) throw new Error('blocked'); store.delete(k); },
};

beforeEach(() => {
  store.clear();
  gagalTulis = false;
  gagalHapus = false;
});

const v = (nilai, idx = 0) => Array.from({length: 64}, (_, i) => i === idx ? nilai : 0);

test('face embedding validation rejects invalid vectors and limits size', () => {
  assert.deepEqual(kenalan.rapikanEmbedding(v(1.234567)), v(1.23457));
  assert.equal(kenalan.rapikanEmbedding('bukan array'), null);
  assert.equal(kenalan.rapikanEmbedding(Array(63).fill(0)), null);
  assert.equal(kenalan.rapikanEmbedding(Array(2049).fill(0)), null);
  assert.equal(kenalan.rapikanEmbedding([...v(0).slice(1), NaN]), null);
  assert.equal(kenalan.rapikanEmbedding([...v(0).slice(1), Infinity]), null);
  assert.equal(kenalan.rapikanEmbedding([...v(0).slice(1), '1']), null);
});

test('name validation trims, rejects empty or too long names', () => {
  assert.equal(kenalan.rapiNama('  Budi   Santoso  '), 'Budi Santoso');
  assert.equal(kenalan.rapiNama('\u0000Budi\n'), 'Budi');
  assert.equal(kenalan.rapiNama(''), null);
  assert.equal(kenalan.rapiNama('   '), null);
  assert.equal(kenalan.rapiNama('x'.repeat(31)), null);
  assert.equal(kenalan.rapiNama(123), null);
});

test('similarity follows the local Human normalization and threshold', () => {
  assert.equal(kenalan.kemiripan(v(0), v(0)), 1);
  assert.equal(kenalan.kemiripan(v(0), v(7.6)), 0.7);
  assert.equal(kenalan.kemiripan(v(0), v(9.4)), 0.55);
  assert.equal(kenalan.kemiripan(v(0), v(12)), 0.33);
  assert.equal(kenalan.kemiripan(v(0), v(16, 1)), 0);
  assert.equal(kenalan.kemiripan([], v(0)), 0);
});

test('enrollment requires explicit data, adds templates and enforces limits', () => {
  assert.throws(() => kenalan.tambah([], '', v(0)), /Nama harus/);
  assert.throws(() => kenalan.tambah([], 'Budi', Array(3).fill(0)), /Ciri wajah tidak valid/);
  const awal = [{nama: 'Sari', templat: [v(0, 5)]}];
  const satu = kenalan.tambah(awal, 'Budi', v(0, 0));
  assert.equal(awal.length, 1, 'input list must not be mutated');
  assert.deepEqual(satu.map(o => o.nama), ['Sari', 'Budi']);
  let daftar = satu;
  for (let i = 1; i <= 4; i++) daftar = kenalan.tambah(daftar, 'budi', v(i, i));
  assert.equal(daftar.filter(o => o.nama.toLowerCase() === 'budi').length, 1);
  const budi = daftar.find(o => o.nama.toLowerCase() === 'budi');
  assert.equal(budi.nama, 'budi');
  assert.equal(budi.templat.length, kenalan.MAKS_TEMPLAT);
  assert.deepEqual(budi.templat, [v(2, 2), v(3, 3), v(4, 4)]);
  let banyak = [];
  for (let i = 0; i < kenalan.MAKS_ORANG; i++) banyak = kenalan.tambah(banyak, 'Orang ' + i, v(0, i % 64));
  assert.equal(banyak.length, kenalan.MAKS_ORANG);
  assert.throws(() => kenalan.tambah(banyak, 'Orang baru', v(0)), /Maksimal 20/);
});

test('matching returns a name only above threshold with a clear margin', () => {
  const daftar = kenalan.tambah([], 'Budi', v(0));
  assert.deepEqual(kenalan.cocokkan(v(7.6), daftar), {nama: 'Budi', skor: 0.7});
  assert.deepEqual(kenalan.cocokkan(v(9.4), daftar), {nama: 'Budi', skor: 0.55});
  assert.equal(kenalan.cocokkan(v(12), daftar), null, 'below threshold is unknown');
  assert.equal(kenalan.cocokkan([], daftar), null);
  assert.equal(kenalan.cocokkan(v(0), []), null);
  const ambigu = [...kenalan.tambah([], 'A', v(0, 0)), ...kenalan.tambah([], 'B', v(12, 0))];
  assert.equal(kenalan.cocokkan(v(6, 0), ambigu), null, 'two similar people must not be guessed');
  const multi = [...kenalan.tambah([], 'Budi', v(12, 0)), ...kenalan.tambah([], 'Sari', v(0, 3))];
  assert.deepEqual(kenalan.cocokkan(v(7.6, 1), multi), {nama: 'Sari', skor: 0.7});
});

test('persistence keeps only name and numeric templates, never images', () => {
  let daftar = kenalan.tambah([], 'Budi', v(7.6, 0));
  daftar = kenalan.tambah(daftar, 'Sari', v(3, 1));
  const tersimpan = kenalan.simpan([{...daftar[0], gambar: 'data:image/jpeg;base64,AAAA'}, daftar[1], {nama: 'Rusak', templat: []}]);
  assert.deepEqual(tersimpan.map(o => o.nama), ['Budi', 'Sari']);
  const mentah = JSON.parse(store.get(kenalan.KUNCI));
  assert.deepEqual(Object.keys(mentah).sort(), ['orang', 'versi']);
  for (const orang of mentah.orang) assert.deepEqual(Object.keys(orang).sort(), ['nama', 'templat']);
  assert.doesNotMatch(JSON.stringify(mentah), /image|base64|gambar|foto/i);
  assert.deepEqual(kenalan.muat(), tersimpan);
  const hilang = kenalan.hapus(tersimpan, 'budi');
  assert.deepEqual(hilang.map(o => o.nama), ['Sari']);
  kenalan.simpan(hilang);
  assert.deepEqual(kenalan.muat().map(o => o.nama), ['Sari']);
  kenalan.hapusSemua();
  assert.equal(store.has(kenalan.KUNCI), false);
  assert.deepEqual(kenalan.muat(), []);
});

test('corrupt or failing storage never crashes the sensor', () => {
  store.set(kenalan.KUNCI, '{rusak');
  assert.deepEqual(kenalan.muat(), []);
  store.set(kenalan.KUNCI, JSON.stringify({orang: [{nama: '', templat: [v(0)]}, {nama: 'X', templat: ['rusak']}]}));
  assert.deepEqual(kenalan.muat(), []);
  gagalTulis = true;
  assert.throws(() => kenalan.simpan(kenalan.tambah([], 'Budi', v(0))), /Gagal menyimpan data wajah/);
  gagalTulis = false;
  store.set(kenalan.KUNCI, JSON.stringify({versi: 1, orang: [{nama: 'Budi', templat: [v(0)]}]}));
  gagalHapus = true;
  assert.throws(() => kenalan.hapusSemua(), /Gagal menghapus data wajah/);
  assert.equal(store.has(kenalan.KUNCI), true, 'failed clear must not claim deletion');
});

test('face registry never talks to the network and never logs face data', () => {
  const sumber = readFileSync(new URL('../kenalan.js', import.meta.url), 'utf8');
  assert.doesNotMatch(sumber, /\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|indexedDB/);
  assert.doesNotMatch(sumber, /console\./);
});
