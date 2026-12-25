import assert from 'node:assert/strict';
import {test, beforeEach} from 'node:test';
import * as keb from '../kebijakan.js';
import * as ingatan from '../ingatan.js';
import {jawab, sesiTools} from '../otak.js';

const store = new Map();
globalThis.localStorage = {
  getItem: k => store.has(k) ? store.get(k) : null,
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: k => store.delete(k),
};

beforeEach(() => {
  store.clear();
  keb.muatUlang();
  keb.ubah({...keb.BAWAAN});
});

const stateAwal = {
  versi: 2, fakta: ['Suka kopi'], riwayat: [], preferensi: {}, persona: {nama: 'Ringly', sifat: 'hangat'},
  izin: {agent: false, proaktif: false}, emosi: undefined, pengalaman: [], aktivitas: [], tugas: [],
};

test('permission defaults separate capture, cloud, storage and action', () => {
  assert.deepEqual(keb.semua(), {kamera: true, mikrofon: true, simpan: true, cloudTeks: true, cloudSuara: false, cloudKamera: false, kenali: false, layar: false, cloudLayar: false});
  assert.equal(keb.periksa('kamera', 'ambil'), true);
  assert.equal(keb.periksa('kamera', 'cloud'), false);
  assert.equal(keb.periksa('mikrofon', 'cloud'), false, 'audio mentah ke cloud butuh izin cloudSuara terpisah');
  assert.equal(keb.periksa('teks', 'cloud'), true);
  keb.ubah({cloudSuara: true});
  assert.equal(keb.periksa('mikrofon', 'cloud'), true);
  assert.equal(keb.periksa('teks', 'cloud'), true);
  keb.ubah({cloudSuara: false});
  assert.equal(keb.periksa('teks', 'simpan'), true);
  assert.equal(keb.periksa('kamera', 'tindakan'), false);
  assert.equal(keb.periksa('teks', 'tindakan'), false);
  assert.equal(keb.periksa('tidak-ada', 'cloud'), false);
  assert.equal(keb.boleh('kenali'), false);
});

test('local face recognition permission is separate and never grants cloud access', () => {
  keb.ubah({kenali: true, cloudSuara: true});
  assert.equal(keb.boleh('kenali'), true);
  assert.equal(keb.periksa('kamera', 'cloud'), false);
  assert.equal(keb.periksa('kamera', 'ambil'), true);
  assert.equal(keb.periksa('mikrofon', 'cloud'), true);
  keb.ubah({kamera: false, kenali: true});
  assert.equal(keb.boleh('kenali'), true);
  assert.equal(keb.periksa('kamera', 'ambil'), false);
  keb.ubah({kenali: false});
  assert.equal(keb.boleh('kenali'), false);
});

test('camera and microphone capture permissions gate every cloud path', () => {
  const matriks = keb.matriks;
  assert.equal(matriks({kamera: false, mikrofon: true, cloudTeks: true, cloudSuara: true, cloudKamera: true, simpan: true}, 'kamera', 'cloud'), false);
  assert.equal(matriks({kamera: true, mikrofon: false, cloudTeks: true, cloudSuara: true, cloudKamera: true, simpan: true}, 'mikrofon', 'cloud'), false);
  assert.equal(matriks({kamera: true, mikrofon: true, cloudTeks: false, cloudSuara: true, cloudKamera: true, simpan: true}, 'mikrofon', 'cloud'), false);
  assert.equal(matriks({kamera: true, mikrofon: true, cloudTeks: true, cloudSuara: false, cloudKamera: true, simpan: true}, 'mikrofon', 'cloud'), false, 'cloudSuara wajib untuk audio mentah');
  assert.equal(matriks({kamera: true, mikrofon: true, cloudTeks: false, cloudSuara: true, cloudKamera: true, simpan: true}, 'teks', 'cloud'), false);
  assert.equal(matriks({kamera: true, mikrofon: true, cloudTeks: true, cloudSuara: true, cloudKamera: false, simpan: true}, 'kamera', 'cloud'), false);
  assert.equal(matriks({kamera: true, mikrofon: true, cloudTeks: true, cloudSuara: true, cloudKamera: true, simpan: true}, 'kamera', 'cloud'), true);
  assert.equal(matriks({kamera: true, mikrofon: true, cloudTeks: true, cloudSuara: true, cloudKamera: true, simpan: true}, 'mikrofon', 'cloud'), true);
  for (const sumber of ['kamera', 'mikrofon', 'teks']) {
    assert.equal(matriks({kamera: true, mikrofon: true, cloudTeks: true, cloudSuara: true, cloudKamera: true, simpan: false}, sumber, 'simpan'), false);
    assert.equal(matriks({kamera: true, mikrofon: true, cloudTeks: true, cloudSuara: true, cloudKamera: true, simpan: true}, sumber, 'simpan'), true);
  }
});

test('permission changes persist, reject unknown keys and recover from corrupt storage', () => {
  keb.ubah({cloudKamera: true, kamera: false, tidakDikenal: true, simpan: 'ya'});
  assert.deepEqual(keb.semua(), {kamera: false, mikrofon: true, simpan: true, cloudTeks: true, cloudSuara: false, cloudKamera: true, kenali: false, layar: false, cloudLayar: false});
  assert.match(store.get(keb.KUNCI), /"cloudKamera":true/);
  keb.ubah({kenali: true});
  assert.match(store.get(keb.KUNCI), /"kenali":true/);
  keb.muatUlang();
  assert.equal(keb.periksa('kamera', 'cloud'), false);
  assert.equal(keb.boleh('kenali'), true);
  store.set(keb.KUNCI, '{rusak');
  assert.deepEqual(keb.muatUlang(), keb.BAWAAN);
});

test('local write operations are blocked when storage permission is revoked', async t => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls++;
    const body = JSON.parse(options.body);
    if (body.op === 'state') return new Response(JSON.stringify({state: stateAwal, result: null}));
    assert.equal(body.op, 'message');
    return new Response(JSON.stringify({state: {...stateAwal, riwayat: [{role: 'user', content: 'Halo', waktu: 1}]}, result: true}));
  });
  await ingatan.muat();
  const sebelum = calls;
  keb.ubah({simpan: false});
  await assert.rejects(ingatan.catatPesan('user', 'Tidak boleh tersimpan'), e => e.kode === 'IZIN_SIMPAN');
  assert.equal(calls, sebelum);
  keb.ubah({simpan: true});
  await ingatan.catatPesan('user', 'Halo');
  assert.equal(calls, sebelum + 1);
});

test('exports and logs never include the API key', async t => {
  const kunci = 'sk-rahasia-sekali-1234567890';
  localStorage.setItem('otak1', JSON.stringify({penyedia: 'openai', kunci, model: 'test', alamat: '', gambar: false}));
  const state = {...stateAwal, izin: {agent: true, proaktif: true}, tugas: [{id: 1, goal: 'rahasia'}]};
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({state, result: true})));
  await ingatan.muat();
  const teks = await ingatan.ekspor();
  assert.ok(!teks.includes(kunci));
  assert.ok(!teks.includes('"otak1"'));
  const hasil = JSON.parse(teks);
  assert.equal(hasil.jenis, 'ringly-memori');
  assert.ok(!('izin' in hasil));
  assert.ok(!('tugas' in hasil));
});

for (const jalur of ['jawab', 'tools']) test('provider errors redact API key from ' + jalur, async t => {
  const kunci = 'sk-rahasia-sekali-1234567890';
  t.mock.method(globalThis, 'fetch', async () => new Response(
    JSON.stringify({error: {message: 'Incorrect API key provided: ' + kunci}}), {status: 401}));
  const cfg = {penyedia: 'openai', kunci, model: 'test', alamat: '', gambar: false};
  if (jalur === 'jawab') {
    await assert.rejects(jawab(cfg, {riwayat: [{role: 'user', content: 'Halo'}], gambar: null, suasana: ['senang'], konteks: '{}'}),
      e => !e.message.includes(kunci) && e.message.includes('[disamarkan]') && e.message.length <= 300);
  } else {
    const sesi = await sesiTools(cfg, {riwayat: [{role: 'user', content: 'Halo'}], gambar: null, system: 'test'});
    await assert.rejects(sesi.langkah([], new AbortController().signal, async () => ({ok: false})),
      e => !e.message.includes(kunci) && e.message.includes('[disamarkan]') && e.message.length <= 300);
  }
});

test('provider transport errors redact an echoed API key', async t => {
  const kunci = 'sk-rahasia-sekali-1234567890';
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('proxy menolak header ' + kunci); });
  await assert.rejects(jawab({penyedia: 'openai', kunci, model: 'test', alamat: '', gambar: false},
    {riwayat: [{role: 'user', content: 'Halo'}], gambar: null, suasana: ['senang'], konteks: '{}'}),
    e => !e.message.includes(kunci) && e.message.includes('[disamarkan]'));
});
