import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {rangkum, kalimat, rinci} from '../eyes.js';
import {buatPelacakVisual} from '../pengamatan.js';

const wajah = (x, emosi = 'happy', score = 0.9, opsi = {}) => ({
  box: [x, 10, opsi.lebar ?? 100, 120], score: 0.98, age: 27, gender: 'female', genderScore: 0.95,
  emotion: [{emotion: emosi, score}],
  sudut: {yaw: opsi.yaw ?? 0, pitch: opsi.pitch ?? 0, roll: opsi.roll ?? 0},
  pandang: {bearing: opsi.bearing ?? 0, strength: 0.8},
  mesh: [],
});
const hasil = opsi => ({
  face: opsi.face || [], body: opsi.body || [], hand: opsi.hand || [], gesture: opsi.gesture || [], object: opsi.object || [],
  cahaya: opsi.cahaya,
});

test('M2 2.3 single-face summary is cautious: tentative label, no age/identity fields', () => {
  const r = rangkum(hasil({face: [wajah(10)], cahaya: 0.6}));
  assert.equal(r.orang, 1);
  assert.equal(r.wajah.jumlah, 1);
  assert.equal(r.banyakOrang, false);
  assert.equal(r.kualitas.cahaya, 'baik');
  assert.equal(r.ekspresi.label, 'senang');
  assert.equal(r.ekspresi.keyakinan, 0.9);
  assert.match(r.ekspresi.jenis, /bukan fakta perasaan/);
  assert.equal(r.keyakinan, null);
  assert.equal('umur' in r, false);
  assert.equal('emosi' in r, false);
  const teks = kalimat(r);
  assert.match(teks, /label ekspresi teramati: senang/);
  assert.match(teks, /bukan fakta perasaan/);
  assert.doesNotMatch(teks, /tahun|identitas/i);
  assert.match(rinci(hasil({face: [wajah(10)], cahaya: 0.6})), /bukan identitas atau fakta keadaan batin/);
});

test('M2 2.3 poor lighting and multiple people suppress expression labels', () => {
  const gelap = rangkum(hasil({face: [wajah(10)], cahaya: 0.05}));
  assert.equal(gelap.kualitas.cahaya, 'gelap');
  assert.equal(gelap.ekspresi, null);
  assert.match(kalimat(gelap), /pencahayaan gelap; ekspresi tidak ditafsirkan/);
  assert.doesNotMatch(kalimat(gelap), /label ekspresi teramati/);

  const redup = rangkum(hasil({face: [wajah(10)], cahaya: 0.18}));
  assert.equal(redup.kualitas.cahaya, 'redup');
  assert.equal(redup.ekspresi, null);

  const dua = rangkum(hasil({face: [wajah(0, 'happy', 0.95, {lebar: 200}), wajah(300, 'sad', 0.95, {lebar: 90})], cahaya: 0.6}));
  assert.equal(dua.orang, 2);
  assert.equal(dua.banyakOrang, true);
  assert.equal(dua.ekspresi, null);
  assert.equal(dua.tatapan, null);
  assert.equal(dua.pose, null);
  assert.match(kalimat(dua), /beberapa orang; ekspresi tidak ditafsirkan/);
  assert.doesNotMatch(kalimat(dua), /label ekspresi teramati/);
});

test('M2 2.3 missing face and empty frames are handled without inventing a person', () => {
  const tanpaWajah = rangkum(hasil({face: [], body: [{score: 0.9, keypoints: []}], cahaya: 0.5}));
  assert.equal(tanpaWajah.orang, 1);
  assert.equal(tanpaWajah.wajahTerlihat, false);
  assert.equal(tanpaWajah.ekspresi, null);
  assert.equal(tanpaWajah.tatapan, null);
  assert.match(kalimat(tanpaWajah), /wajah tidak terlihat/);
  const kosong = rangkum({face: [], body: [], hand: [], gesture: [], object: []});
  assert.equal(kosong.orang, 0);
  assert.equal(kalimat(kosong), 'tidak melihat siapa-siapa');
  assert.equal(rangkum(null).orang, 0);
});

const v = (nilai, idx = 0) => Array.from({length: 64}, (_, i) => i === idx ? nilai : 0);
const wajahKenal = (embedding, opsi = {}) => ({...wajah(10, 'happy', 0.9), embedding, ...opsi});

test('identity summary is opt-in, local, and cautious about bias conditions', () => {
  const daftar = [{nama: 'Budi', templat: [v(0)]}];
  const hasilKenal = wajahKenal(v(7.6));
  assert.equal(rangkum(hasil({face: [hasilKenal], cahaya: 0.6}), {daftarKenalan: daftar}).dikenal, null, 'permission flag is required');
  const cocok = rangkum(hasil({face: [hasilKenal], cahaya: 0.6}), {kenali: true, daftarKenalan: daftar});
  assert.equal(cocok.dikenal.nama, 'Budi');
  assert.equal(cocok.dikenal.skor, 0.7);
  assert.match(cocok.dikenal.jenis, /lokal/);
  const teks = kalimat(cocok);
  assert.match(teks, /orang yang dikenal: Budi/);
  assert.match(teks, /kecocokan lokal/);
  assert.doesNotMatch(teks, /identitas/i);
  assert.equal(rinci(hasil({face: [hasilKenal], cahaya: 0.6})).includes('Budi'), false);
  assert.equal(rinci(hasil({face: [hasilKenal], cahaya: 0.6})).includes('7.6'), false);

  assert.equal(rangkum(hasil({face: [wajahKenal(v(12))], cahaya: 0.6}), {kenali: true, daftarKenalan: daftar}).dikenal, null);
  assert.equal(rangkum(hasil({face: [hasilKenal], cahaya: 0.05}), {kenali: true, daftarKenalan: daftar}).dikenal, null);
  assert.equal(rangkum(hasil({face: [hasilKenal], cahaya: 0.18}), {kenali: true, daftarKenalan: daftar}).dikenal, null);
  const ganda = rangkum(hasil({face: [wajahKenal(v(7.6), {box: [0, 10, 200, 120]}), wajah(300, 'sad', 0.95, {lebar: 90})], cahaya: 0.6}),
    {kenali: true, daftarKenalan: daftar});
  assert.equal(ganda.dikenal, null);
  assert.match(kalimat(ganda), /beberapa orang; ekspresi tidak ditafsirkan/);
  assert.equal(rangkum(hasil({face: [wajahKenal(v(7.6), {box: [0, 10, 40, 40]})], cahaya: 0.6}), {kenali: true, daftarKenalan: daftar}).dikenal, null);
  const ambigu = [{nama: 'A', templat: [v(0, 0)]}, {nama: 'B', templat: [v(12, 0)]}];
  assert.equal(rangkum(hasil({face: [wajahKenal(v(6))], cahaya: 0.6}), {kenali: true, daftarKenalan: ambigu}).dikenal, null);
});

test('identity needs sustained single-face evidence and clears on doubt', () => {
  const daftar = [{nama: 'Budi', templat: [v(0)]}];
  const p = buatPelacakVisual({lamaIdentitasMs: 800});
  const frame = (t, opsi = {}) => p.perbarui(rangkum(hasil({
    face: opsi.face === undefined ? [wajahKenal(opsi.embedding || v(7.6))] : opsi.face,
    cahaya: opsi.cahaya ?? 0.6,
  }), {kenali: opsi.kenali !== false, daftarKenalan: daftar}), t);
  let r = frame(0);
  assert.equal(r.dikenal, null);
  r = frame(400);
  assert.equal(r.dikenal, null);
  r = frame(800);
  assert.equal(r.dikenal.nama, 'Budi');
  assert.equal(r.dikenal.sementara, true);
  assert.equal(r.temporal.lamaIdentitasMs, 800);
  r = frame(900, {embedding: v(12)});
  assert.equal(r.dikenal, null, 'a non-matching frame clears the name immediately');
  r = frame(1900);
  assert.equal(r.dikenal, null);
  r = frame(2700);
  assert.equal(r.dikenal.nama, 'Budi');
  r = frame(2800, {face: [wajahKenal(v(7.6)), wajah(300, 'sad', 0.95, {lebar: 90})]});
  assert.equal(r.dikenal, null, 'a second person clears the name');
  r = frame(2900, {kenali: false});
  assert.equal(r.dikenal, null);

  const ringkas = nama => ({orang: 1, wajah: {jumlah: 1, terlihat: true}, wajahTerlihat: true, banyakOrang: false,
    kualitas: {cahaya: 'baik'}, dikenal: nama ? {nama, skor: 0.7} : null, benda: [], gerak: []});
  const p2 = buatPelacakVisual({lamaIdentitasMs: 800});
  assert.equal(p2.perbarui(ringkas('Budi'), 0).dikenal, null);
  assert.equal(p2.perbarui(ringkas('Budi'), 800).dikenal.nama, 'Budi');
  assert.equal(p2.perbarui(ringkas('Sari'), 900).dikenal, null, 'changing name needs fresh evidence');
  assert.equal(p2.perbarui(ringkas('Sari'), 1700).dikenal.nama, 'Sari');
  assert.equal(p2.perbarui({...ringkas('Sari'), banyakOrang: true, wajah: {jumlah: 2, terlihat: true}}, 1800).dikenal, null);
  p2.lupakanIdentitas();
  assert.equal(p2.perbarui(ringkas(null), 1900).dikenal, null);
});

test('M2 2.3 temporal tracker requires sustained gaze, pose, gesture, expression and tracks scene changes', () => {
  const p = buatPelacakVisual({lamaStabilMs: 500, lamaGerakMs: 500, lamaEkspresiMs: 1000, jendelaBendaMs: 4000});
  const bingkai = (waktu, opsi = {}) => {
    const r = rangkum(hasil({
      face: opsi.face === undefined ? [wajah(10, opsi.emosi || 'happy', 0.9, {bearing: opsi.bearing ?? 0, yaw: opsi.yaw ?? 0})] : opsi.face,
      gesture: opsi.gesture || [], object: opsi.object || [], cahaya: opsi.cahaya ?? 0.6,
    }));
    return p.perbarui(r, waktu);
  };
  let r = bingkai(0, {bearing: -0.5, yaw: 0.5, gesture: [{gesture: 'raise left hand'}], object: [{label: 'cup'}]});
  assert.equal(r.temporal.bingkai, 1);
  assert.equal(r.tatapan.arah, null, 'satu bingkai belum cukup untuk arah tatapan');
  assert.equal(r.pose.nama, null, 'satu bingkai belum cukup untuk pose');
  assert.deepEqual(r.gerak, [], 'satu bingkai belum cukup untuk gestur');
  assert.equal(r.ekspresi, null, 'satu bingkai belum cukup untuk label ekspresi');
  assert.deepEqual(r.benda, ['gelas']);
  assert.equal(r.adegan.perubahan, 0);

  bingkai(200, {bearing: -0.5, yaw: 0.5, gesture: [{gesture: 'raise left hand'}], object: [{label: 'cup'}]});
  r = bingkai(600, {bearing: -0.5, yaw: 0.5, gesture: [{gesture: 'raise left hand'}], object: [{label: 'cup'}]});
  assert.equal(r.tatapan.arah, 'kiri');
  assert.equal(r.pose.nama, 'kepala menoleh kanan');
  assert.deepEqual(r.gerak, ['tangan diangkat']);
  assert.equal(r.ekspresi, null, 'ekspresi belum bertahan 1 detik');
  r = bingkai(1100, {bearing: -0.5, yaw: 0.5, gesture: [{gesture: 'raise left hand'}], object: [{label: 'cup'}]});
  assert.equal(r.ekspresi.label, 'senang');
  assert.equal(r.ekspresi.keyakinan, 0.9);
  assert.match(r.ekspresi.jenis, /bukan fakta perasaan/);

  r = bingkai(1300, {emosi: 'sad', bearing: 0.5, yaw: -0.5, object: [{label: 'book'}]});
  assert.equal(r.tatapan.arah, 'kiri', 'arah baru belum stabil');
  assert.equal(r.pose.nama, 'kepala menoleh kanan', 'pose baru belum stabil');
  assert.deepEqual(r.gerak, [], 'gestur harus bertahan');
  assert.equal(r.ekspresi, null, 'label ekspresi tidak boleh terbawa saat berubah');
  assert.ok(r.benda.includes('gelas') && r.benda.includes('buku'));
  assert.ok(r.adegan.perubahan >= 1);
  r = bingkai(1900, {emosi: 'sad', bearing: 0.5, yaw: -0.5, object: [{label: 'book'}]});
  assert.equal(r.tatapan.arah, 'kanan');
  assert.equal(r.tatapan.perubahan, 1);
  assert.equal(r.pose.nama, 'kepala menoleh kiri');
  assert.equal(r.pose.perubahan, 1);

  // ekspresi baru butuh 1 detik, bukan satu bingkai
  assert.equal(r.ekspresi, null);
  r = bingkai(2400, {emosi: 'sad', bearing: 0.5, yaw: -0.5, object: [{label: 'book'}]});
  assert.equal(r.ekspresi.label, 'sedih');

  // wajah hilang dan benda menua setelah jendela waktu
  r = bingkai(4000, {face: [], object: []});
  assert.equal(r.wajahTerlihat, false);
  assert.equal(r.ekspresi, null);
  r = bingkai(6500, {face: [], object: []});
  assert.equal(r.tatapan.arah, null);
  assert.deepEqual(r.benda, []);
  assert.ok(r.temporal.adeganPerubahan >= 2);
});

test('M2 2.3 tracker tolerates minimal summary shapes from tests/soak', () => {
  const p = buatPelacakVisual();
  const r = p.perbarui({orang: 0, benda: [], gerak: []}, 1000);
  assert.equal(r.orang, 0);
  assert.deepEqual(r.gerak, []);
  assert.deepEqual(r.benda, []);
  assert.equal(r.ekspresi, null);
  const p2 = buatPelacakVisual();
  let r2 = p2.perbarui({orang: 1}, 0);
  assert.equal(r2.orang, 1);
  r2 = p2.perbarui({orang: 1}, 100);
  assert.equal(r2.orang, 1);
});

test('face embeddings cross the worker boundary only with permission and are fresh when recognizing', () => {
  const worker = readFileSync(new URL('../eyes-worker.js', import.meta.url), 'utf8');
  const main = readFileSync(new URL('../eyes.js', import.meta.url), 'utf8');
  assert.match(main, /emb:\s*!!opsi\.embedding/);
  assert.match(worker, /data\.emb && Array\.isArray\(f\.embedding\) \? \{embedding/);
  assert.doesNotMatch(worker, /embedding:\s*f\.embedding\b/);
  assert.match(worker, /description\.skipTime = data\.emb \? 0 : 5000/);
  assert.match(worker, /description\.skipFrames = data\.emb \? 0 : 99/);
  assert.doesNotMatch(worker, /console\./);
});
