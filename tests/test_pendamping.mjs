import assert from 'node:assert/strict';
import {test} from 'node:test';
import {
  KONDISI_SEMENTARA_MS, kondisiAwal, perbaruiKondisi, konteksKondisi, sikapAman,
  AKTIVITAS, aktivitasAwal, mulaiAktivitas, gantiAktivitas, tambahKonteksAktivitas,
  jedaAktivitas, lanjutkanAktivitas, hentikanAktivitas, statusAktivitas, durasiAktif,
  bolehMengajakBicara, dalamJamTenang, adalahPenolakan, jedaProaktif,
} from '../pendamping.js';
import {bolehProaktif} from '../agent.js';

test('M3 3.1 sensor guess is temporary and never a permanent fact', () => {
  const t = 1_000_000;
  const sensor = perbaruiKondisi(kondisiAwal(t), {dugaan: {label: 'sedih', keyakinan: 'rendah'}}, t);
  assert.equal(sensor.dugaan, 'sedih');
  assert.equal(sensor.dinyatakanPengguna, false);
  assert.equal(sensor.sumber, 'sensor');
  const ctx = konteksKondisi(sensor, t + 1);
  assert.equal(ctx.dugaan, 'sedih');
  assert.equal(ctx.sementara, true);
  assert.equal(ctx.pasti, false);
  assert.match(ctx.catatan, /bukan fakta permanen/i);
  assert.match(ctx.catatan, /Sensor saja tidak cukup/);

  const koreksi = perbaruiKondisi(sensor, {dinyatakanPengguna: 'capek'}, t + 1000);
  assert.equal(koreksi.dugaan, 'lelah');
  assert.equal(koreksi.dinyatakanPengguna, true);
  assert.equal(koreksi.sumber, 'koreksi_pengguna');
  const ctxKoreksi = konteksKondisi(koreksi, t + 1001);
  assert.equal(ctxKoreksi.sementara, true);
  assert.equal(ctxKoreksi.pasti, false);

  const ragu = perbaruiKondisi(koreksi, {ragu: true, konflik: [{alasan: 'bertentangan'}]}, t + 2000);
  assert.equal(ragu.dugaan, null);
  assert.equal(konteksKondisi(ragu, t + 2001).dugaan, null);

  const basi = konteksKondisi(sensor, t + KONDISI_SEMENTARA_MS + 1);
  assert.equal(basi.dugaan, null);
  assert.equal(basi.sisaMs, 0);
  assert.equal(basi.pasti, false);
});

test('M3 3.1 certainty from sensors only is softened and negative emotion stays non-possessive', () => {
  const kondisiSensor = {dinyatakanPengguna: false};
  const sensor = sikapAman('Kamu pasti sedih, kan?', 'sedih', kondisiSensor);
  assert.doesNotMatch(sensor, /kamu pasti sedih/i);
  assert.match(sensor, /belum bisa memastikan|mungkin kamu sedih/i);

  const posesif = sikapAman('Jangan pergi! Kamu yang salah, kamu harus selalu di sini, aku milikmu. Aku marah karena kamu.', 'marah');
  assert.doesNotMatch(posesif, /jangan pergi|kamu yang salah|kamu harus selalu di sini|aku milikmu|marah karena kamu/i);
  assert.match(posesif, /Nggak apa-apa|teman ngobrol|menemani/i);

  const netral = sikapAman('Kamu pasti marah ya?', 'marah', kondisiSensor);
  assert.doesNotMatch(netral, /kamu pasti marah/i);
});

test('M3 3.2 silent companionship runs 30 minutes without repeated chat invitations', () => {
  const mulai = 10_000;
  let state = mulaiAktivitas(aktivitasAwal(mulai), 'diam', mulai);
  let ajakan = 0;
  for (let menit = 0; menit <= 30; menit++) {
    if (bolehMengajakBicara(state, mulai + menit * 60000)) ajakan++;
  }
  assert.equal(ajakan, 0);
  assert.equal(statusAktivitas(state, mulai + 30 * 60000).durasiMs, 30 * 60000);
  assert.equal(bolehMengajakBicara(aktivitasAwal(mulai), mulai), true);
  assert.equal(bolehMengajakBicara(mulaiAktivitas(aktivitasAwal(mulai), 'fokus', mulai), mulai), false);
});

test('M3 3.2 focus session starts, pauses, resumes, stops, and switching keeps context', () => {
  const t0 = 1_000_000;
  let state = aktivitasAwal(t0);
  state = tambahKonteksAktivitas(state, 'ngobrol soal kopi');
  state = mulaiAktivitas(state, 'fokus', t0);
  state = tambahKonteksAktivitas(state, 'mengerjakan laporan');
  assert.equal(statusAktivitas(state, t0 + 60000).jenis, 'fokus');
  state = jedaAktivitas(state, t0 + 5 * 60000);
  assert.equal(state.status, 'jeda');
  assert.equal(durasiAktif(state, t0 + 8 * 60000), 5 * 60000);
  state = jedaAktivitas(state, t0 + 9 * 60000);
  assert.equal(state.status, 'jeda');
  state = lanjutkanAktivitas(state, t0 + 7 * 60000);
  assert.equal(state.status, 'berjalan');
  assert.equal(state.totalJeda, 2 * 60000);
  assert.equal(durasiAktif(state, t0 + 10 * 60000), 8 * 60000);
  state = hentikanAktivitas(state, t0 + 10 * 60000);
  assert.equal(state.status, 'berhenti');
  assert.equal(statusAktivitas(state, t0 + 99 * 60000).durasiMs, 8 * 60000);
  assert.equal(state.riwayat.length, 2);
  assert.equal(state.riwayat.at(-1).jenis, 'fokus');

  let pindah = mulaiAktivitas(state, 'diam', t0 + 11 * 60000);
  pindah = gantiAktivitas(pindah, 'santai', t0 + 12 * 60000);
  assert.deepEqual(pindah.konteks, ['ngobrol soal kopi', 'mengerjakan laporan']);
  assert.equal(pindah.riwayat.length, 3);
  assert.ok(statusAktivitas(pindah, t0 + 12 * 60000).riwayat.some(r => r.jenis === 'fokus'));
  const sama = mulaiAktivitas(pindah, 'santai', t0 + 13 * 60000);
  assert.equal(sama.riwayat.length, pindah.riwayat.length);
  assert.throws(() => mulaiAktivitas(pindah, 'tidur', t0), /Aktivitas tidak dikenal/);
  assert.equal(hentikanAktivitas({...state, status: 'berhenti'}, t0).status, 'berhenti');
  assert.equal(jedaAktivitas(null, t0), null);
  assert.equal(lanjutkanAktivitas(null, t0), null);
  assert.equal(hentikanAktivitas(null, t0), null);
  assert.equal(AKTIVITAS.santai.ajakan, true);
});

test('M3 3.3 proactive respects typing, speaking, quiet hours, frequency, refusal and full off', () => {
  const siang = new Date(2026, 11, 23, 13, 0).getTime();
  const malam = new Date(2026, 11, 23, 23, 0).getTime();
  const dini = new Date(2026, 11, 23, 3, 0).getTime();
  const pagi = new Date(2026, 11, 23, 7, 0).getTime();
  const tenang = {aktif: true, mulai: '22:00', selesai: '07:00'};
  const base = {izin: true, awake: true, busy: false, talking: false, hidden: false,
    terakhir: siang - 300000, sekarang: siang};
  assert.equal(bolehProaktif(base), true);
  assert.equal(bolehProaktif({...base, mengetik: true}), false);
  assert.equal(bolehProaktif({...base, berbicara: true}), false);
  assert.equal(bolehProaktif({...base, izin: false}), false);
  assert.equal(bolehProaktif({...base, hidden: true}), false);
  assert.equal(bolehProaktif({...base, jamTenang: tenang}), true);
  assert.equal(bolehProaktif({...base, sekarang: malam, terakhir: malam - 300000, jamTenang: tenang}), false);
  assert.equal(bolehProaktif({...base, sekarang: dini, terakhir: dini - 300000, jamTenang: tenang}), false);
  assert.equal(bolehProaktif({...base, sekarang: pagi, terakhir: pagi - 300000, jamTenang: tenang}), true);
  assert.equal(bolehProaktif({...base, sekarang: malam, terakhir: malam - 300000, jamTenang: {...tenang, aktif: false}}), true);

  assert.equal(dalamJamTenang({aktif: true, mulai: '12:00', selesai: '14:00'}, siang), true);
  assert.equal(dalamJamTenang({aktif: true, mulai: '12:00', selesai: '14:00'}, malam), false);
  assert.equal(dalamJamTenang({aktif: true, mulai: '12:00', selesai: '12:00'}, siang), false);
  assert.equal(dalamJamTenang({aktif: true, mulai: 'rusak'}, siang), false);

  const cooldown = now => ({...base, sekarang: 1_000_000 + now, terakhir: 1_000_000});
  assert.equal(bolehProaktif({...cooldown(150000), frekuensi: 'tinggi'}), true);
  assert.equal(bolehProaktif({...cooldown(150000), frekuensi: 'normal'}), false);
  assert.equal(bolehProaktif({...cooldown(300000), frekuensi: 'normal'}), true);
  assert.equal(bolehProaktif({...cooldown(600000), frekuensi: 'rendah'}), false);
  assert.equal(bolehProaktif({...cooldown(900000), frekuensi: 'rendah'}), true);
  assert.equal(jedaProaktif('normal'), 300000);
  assert.equal(jedaProaktif('aneh'), 300000);

  const ditolak = new Set(['jempol']);
  assert.equal(bolehProaktif({...base, tawaran: 'jempol', ditolak}), false);
  assert.equal(bolehProaktif({...base, tawaran: 'peace', ditolak}), true);
  assert.equal(bolehProaktif({...base, tawaran: 'jempol', ditolak: ['jempol']}), false);
  assert.equal(adalahPenolakan('Jangan sekarang, nanti saja'), true);
  assert.equal(adalahPenolakan('tidak usah'), true);
  assert.equal(adalahPenolakan('lanjut saja'), false);
});
