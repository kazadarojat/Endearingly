import test from 'node:test';
import assert from 'node:assert/strict';
import {tawaranRutin, titikTelunjuk, DIAM_MS, EKSPRESI, BUSANA} from '../teman.js';

const pukul = (j, m = 0) => new Date(2026, 11, 25, j, m).getTime();

test('rutinitas mengikuti jam dan tidak diulang dalam sehari', () => {
  assert.equal(tawaranRutin(pukul(7)).nama, 'pagi');
  assert.equal(tawaranRutin(pukul(12, 30)).nama, 'makansiang');
  assert.equal(tawaranRutin(pukul(23)).nama, 'tidur');
  assert.equal(tawaranRutin(pukul(1)).nama, 'tidur');
  assert.equal(tawaranRutin(pukul(7), {selesai: ['pagi']}), null);
});

test('lama diam diajak bicara, tetapi tidak saat pengguna tidak ada', () => {
  assert.equal(tawaranRutin(pukul(10, 45), {diamMs: DIAM_MS}).kunci, 'rutin:diam');
  assert.equal(tawaranRutin(pukul(10, 45), {diamMs: DIAM_MS - 1}), null);
  assert.equal(tawaranRutin(pukul(7), {hadir: false}), null);
});

test('telunjuk dicerminkan dan dibatasi ke kanvas', () => {
  const titik = Array.from({length: 21}, () => [0, 0, 0]);
  titik[8] = [0, 240, 0];
  const t = titikTelunjuk({hand: [{score: .9, keypoints: titik}]}, 640, 480, 1000, 800);
  assert.deepEqual(t, {x: 1000, y: 400});
  assert.equal(titikTelunjuk({hand: [{score: .2, keypoints: titik}]}, 640, 480, 1000, 800), null);
  assert.equal(titikTelunjuk(null, 640, 480, 1000, 800), null);
});

test('ekspresi netral tidak memicu ajakan; busana tidak mengganti model atasan', () => {
  assert.equal(EKSPRESI.biasa, undefined);
  for (const {gaya} of Object.values(BUSANA)) assert.equal(gaya.atasan, undefined);
});
