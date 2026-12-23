import test from 'node:test';
import assert from 'node:assert/strict';
import {analisisSuara, LAJU} from '../suara.js';

function ucapan({jumlah = 4, siklus = 0.28, nada = 0.2, amp = 0.1, f0 = 140, f0Akhir = f0} = {}) {
  const total = (jumlah - 1) * siklus + nada;
  const keluar = new Float32Array(Math.ceil(total * LAJU));
  for (let k = 0; k < jumlah; k++) {
    const mulaiDetik = k * siklus;
    const awal = Math.round(mulaiDetik * LAJU), panjang = Math.round(nada * LAJU);
    const f0k = f0 + (f0Akhir - f0) * (mulaiDetik + nada / 2) / total;
    for (let i = 0; i < panjang && awal + i < keluar.length; i++) {
      const env = Math.sin(Math.PI * i / Math.max(1, panjang - 1)) ** 2;
      keluar[awal + i] += amp * env * Math.sin(2 * Math.PI * f0k * (i / LAJU));
    }
  }
  return keluar;
}

function bising(panjang = 24000, amp = 0.12) {
  const keluar = new Float32Array(panjang);
  let s = 123456789;
  for (let i = 0; i < panjang; i++) {
    s = (1664525 * s + 1013904223) >>> 0;
    keluar[i] = ((s / 0xffffffff) * 2 - 1) * amp;
  }
  return keluar;
}

function musik(panjang = 24000) {
  const keluar = new Float32Array(panjang);
  for (let i = 0; i < panjang; i++) {
    const t = i / LAJU;
    keluar[i] = 0.1 * (Math.sin(2 * Math.PI * 220 * t) + Math.sin(2 * Math.PI * 440 * t) + Math.sin(2 * Math.PI * 660 * t));
  }
  return keluar;
}

test('M2 2.1 suara observation carries source, time, quality, validity, status and no invented confidence', () => {
  const obs = analisisSuara(ucapan({jumlah: 5, siklus: 0.28, nada: 0.2, amp: 0.15}), {teks: 'halo', waktu: 1000});
  assert.equal(obs.sumber, 'mikrofon');
  assert.equal(obs.waktu, 1000);
  assert.equal(obs.berlakuMs, 30000);
  assert.equal(obs.tersedia, true);
  assert.equal(obs.status, 'tersedia');
  assert.ok(obs.kualitas && typeof obs.kualitas.cukup === 'boolean');
  assert.equal(obs.keyakinan, null);
  assert.equal(obs.data.teks, 'halo');
  assert.equal(obs.data.emosi, null);
  assert.match(obs.data.batas, /bukan emosi/i);
});

test('M2 2.2 soft, medium and loud speech are distinguishable, and loud is not anger', () => {
  const pelan = analisisSuara(ucapan({amp: 0.03}));
  const sedang = analisisSuara(ucapan({amp: 0.15}));
  const keras = analisisSuara(ucapan({amp: 0.5}));
  assert.equal(pelan.data.fitur.energi.label, 'pelan');
  assert.equal(sedang.data.fitur.energi.label, 'sedang');
  assert.equal(keras.data.fitur.energi.label, 'keras');
  assert.ok(keras.data.fitur.energi.db > sedang.data.fitur.energi.db);
  assert.ok(sedang.data.fitur.energi.db > pelan.data.fitur.energi.db);
  assert.equal(keras.data.emosi, null);
  assert.equal(keras.keyakinan, null);
  assert.doesNotMatch(JSON.stringify(keras.data.fitur), /marah/i);
});

test('M2 2.2 slow, normal and fast speech are distinguishable', () => {
  const lambat = analisisSuara(ucapan({jumlah: 4, siklus: 0.65, nada: 0.22}));
  const sedang = analisisSuara(ucapan({jumlah: 5, siklus: 0.28, nada: 0.2}));
  const cepat = analisisSuara(ucapan({jumlah: 7, siklus: 0.16, nada: 0.11}));
  assert.equal(lambat.data.fitur.tempo.tersedia, true);
  assert.equal(sedang.data.fitur.tempo.tersedia, true);
  assert.equal(cepat.data.fitur.tempo.tersedia, true);
  assert.equal(lambat.data.fitur.tempo.label, 'lambat');
  assert.equal(sedang.data.fitur.tempo.label, 'sedang');
  assert.equal(cepat.data.fitur.tempo.label, 'cepat');
  assert.ok(cepat.data.fitur.tempo.onsetsPerDetik > sedang.data.fitur.tempo.onsetsPerDetik);
  assert.ok(sedang.data.fitur.tempo.onsetsPerDetik > lambat.data.fitur.tempo.onsetsPerDetik);
});

test('M2 2.2 fragmented speech shows pauses while connected speech does not', () => {
  const terputus = analisisSuara(ucapan({jumlah: 2, siklus: 1.15, nada: 0.2}));
  const tersambung = analisisSuara(ucapan({jumlah: 6, siklus: 0.22, nada: 0.18}));
  assert.equal(terputus.data.fitur.jeda.terputus, true);
  assert.ok(terputus.data.fitur.jeda.terpanjangMs >= 500);
  assert.ok(terputus.data.fitur.jeda.jumlah >= 1);
  assert.equal(tersambung.data.fitur.jeda.terputus, false);
});

test('M2 2.2 intonation direction is extracted only when recording quality is adequate', () => {
  const naik = analisisSuara(ucapan({jumlah: 8, siklus: 0.16, nada: 0.12, f0: 130, f0Akhir: 220}));
  const turun = analisisSuara(ucapan({jumlah: 8, siklus: 0.16, nada: 0.12, f0: 220, f0Akhir: 130}));
  const datar = analisisSuara(ucapan({jumlah: 8, siklus: 0.16, nada: 0.12, f0: 150}));
  assert.equal(naik.data.fitur.intonasi.tersedia, true);
  assert.equal(naik.data.fitur.intonasi.arah, 'naik');
  assert.equal(turun.data.fitur.intonasi.arah, 'turun');
  assert.equal(datar.data.fitur.intonasi.arah, 'datar');
  const pendek = analisisSuara(ucapan({jumlah: 1, siklus: 0.2, nada: 0.1}));
  assert.equal(pendek.data.fitur.intonasi.tersedia, false);
  assert.equal(pendek.data.fitur.intonasi.arah, null);
});

test('M2 2.2 noise and music are not treated as user emotion', () => {
  for (const sampel of [bising(), musik()]) {
    const obs = analisisSuara(sampel);
    assert.equal(obs.tersedia, true);
    assert.equal(obs.kualitas.cukup, false);
    assert.notEqual(obs.kualitas.jenis, 'ucapan');
    assert.equal(obs.data.emosi, null);
    assert.equal(obs.keyakinan, null);
    assert.equal(obs.data.fitur.intonasi.tersedia, false);
    assert.ok(obs.kualitas.alasan.length > 0);
  }
});

test('M2 2.2 partial indicators still return features when some indicators are unavailable', () => {
  const singkat = analisisSuara(ucapan({jumlah: 1, siklus: 0.3, nada: 0.2, amp: 0.15}));
  assert.equal(singkat.tersedia, true);
  assert.equal(singkat.data.fitur.energi.tersedia, true);
  assert.equal(singkat.data.fitur.energi.label, 'sedang');
  assert.equal(singkat.data.fitur.intonasi.tersedia, false);
  assert.ok(singkat.data.fitur.tempo === null || typeof singkat.data.fitur.tempo === 'object');
  assert.equal(singkat.keyakinan, null);
});

test('M2 2.1 empty audio returns unavailable observation without fabricating confidence', () => {
  const kosong = analisisSuara(new Float32Array(0));
  assert.equal(kosong.tersedia, false);
  assert.equal(kosong.status, 'tidak tersedia');
  assert.equal(kosong.data, null);
  assert.equal(kosong.keyakinan, null);
  assert.equal(kosong.kualitas.cukup, false);
  assert.ok(kosong.sumber === 'mikrofon' && kosong.berlakuMs === 30000 && kosong.waktu !== undefined);
});
