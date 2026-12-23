import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MASA_BERLAKU, buatPengamatan, statusPengamatan, segar, untukKonteks, pengamatanKosong,
  pengamatanKamera, pengamatanMikrofon, pengamatanTeks, petunjukTeks, gabungkanPengamatan,
} from '../pengamatan.js';

const NOW = 100000;
const kam = (ekspresi, opsi = {}) => pengamatanKamera({
  ekspresi: ekspresi ? {label: ekspresi, keyakinan: 0.9, jenis: 'label sensor sementara, bukan fakta perasaan'} : null,
  kualitas: {cahaya: 'baik', status: 'diketahui'},
  orang: 1, benda: [], gerak: [],
}, {waktu: opsi.waktu ?? NOW, berlakuMs: opsi.berlakuMs ?? MASA_BERLAKU.kamera});
const fiturSuara = (o = {}) => ({
  kualitas: {cukup: o.cukup ?? true, jenis: o.jenis || 'ucapan', alasan: []},
  teks: o.teks || 'halo',
  fitur: {
    energi: {tersedia: o.energi !== null, label: o.energi ?? 'sedang', db: -20},
    tempo: o.tempo === null ? {tersedia: false, label: null, onsetsPerDetik: null} : {tersedia: true, label: o.tempo || 'sedang', onsetsPerDetik: 4},
    jeda: {tersedia: true, jumlah: o.terputus ? 1 : 0, terpanjangMs: o.terputus ? 900 : 0, rasioHening: 0.1, terputus: !!o.terputus},
    intonasi: o.intonasi ? {tersedia: true, arah: o.intonasi, rentangSemiton: 4} : {tersedia: false, arah: null, rentangSemiton: null},
  },
  emosi: null,
  batas: 'Fitur akustik, bukan emosi; volume keras tidak otomatis berarti marah.',
});
const suara = (o = {}) => pengamatanMikrofon(fiturSuara(o), {waktu: o.waktu ?? NOW, berlakuMs: o.berlakuMs ?? MASA_BERLAKU.mikrofon});
const gabung = (o = {}) => gabungkanPengamatan({sekarang: NOW, ...o});

test('M2 2.1 observations carry source, time, validity, quality, status and only real confidence', () => {
  const p = buatPengamatan({sumber: 'kamera', waktu: NOW, berlakuMs: 4000, kualitas: {status: 'diketahui'}, data: {orang: 1}});
  assert.equal(p.sumber, 'kamera');
  assert.equal(p.waktu, NOW);
  assert.equal(p.berlakuMs, 4000);
  assert.equal(p.tersedia, true);
  assert.equal(p.status, 'tersedia');
  assert.deepEqual(p.kualitas, {status: 'diketahui'});
  assert.equal(p.keyakinan, null, 'sensor tanpa keyakinan tidak diberi angka buatan');
  assert.equal(statusPengamatan(p, NOW + 4000), 'tersedia');
  assert.equal(statusPengamatan(p, NOW + 4001), 'kedaluwarsa');
  assert.equal(segar(p, NOW + 4001), false);

  assert.equal(buatPengamatan({sumber: 'sensor', waktu: NOW, data: {x: 1}, keyakinan: 'tinggi'}).keyakinan, null);
  assert.equal(buatPengamatan({sumber: 'sensor', waktu: NOW, data: {x: 1}, keyakinan: NaN}).keyakinan, null);
  assert.equal(buatPengamatan({sumber: 'sensor', waktu: NOW, data: {x: 1}, keyakinan: 0.7}).keyakinan, 0.7);
  assert.equal(buatPengamatan({sumber: 'sensor', waktu: NOW, data: {x: 1}, keyakinan: 2}).keyakinan, 1);
  assert.equal(buatPengamatan({sumber: 'sensor', waktu: NOW, data: {x: 1}, keyakinan: -1}).keyakinan, 0);

  const tanpaData = buatPengamatan({sumber: 'kamera', waktu: NOW, tersedia: false, data: {orang: 1}});
  assert.equal(tanpaData.tersedia, false);
  assert.equal(tanpaData.status, 'tidak tersedia');
  assert.equal(tanpaData.data, null);
  assert.equal(statusPengamatan(tanpaData, NOW), 'tidak tersedia');
  assert.equal(statusPengamatan(p, NOW - 5000), 'tidak tersedia', 'waktu masa depan jauh dianggap tidak tersedia');
  assert.equal(pengamatanTeks('  halo  ').data.teks, 'halo');
  assert.equal(pengamatanTeks('').status, 'tidak tersedia');
  assert.equal(pengamatanKosong('kamera').tersedia, false);
  assert.equal(pengamatanKosong('kamera').keyakinan, null);
});

test('M2 2.1 stale camera and old transcript are not passed as current conditions', () => {
  const lama = kam('senang', {waktu: NOW - 10000});
  assert.equal(statusPengamatan(lama, NOW), 'kedaluwarsa');
  const konteks = untukKonteks(lama, NOW);
  assert.equal(konteks.segar, false);
  assert.equal(konteks.tersedia, false);
  assert.equal(konteks.status, 'kedaluwarsa');
  assert.equal(konteks.data, null, 'data kamera kedaluwarsa tidak boleh dipakai sebagai kondisi terkini');
  assert.match(konteks.alasan, /batas kesegaran/);

  const suaraLama = suara({teks: 'halo lama', waktu: NOW - MASA_BERLAKU.mikrofon - 1});
  assert.equal(segar(suaraLama, NOW), false);
  assert.equal(untukKonteks(suaraLama, NOW).data, null);
  const suaraSegar = suara({teks: 'halo baru'});
  assert.equal(segar(suaraSegar, NOW), true);
  assert.equal(untukKonteks(suaraSegar, NOW).data.teks, 'halo baru');

  const teks = pengamatanTeks('halo', {waktu: NOW});
  assert.equal(statusPengamatan(teks, NOW + MASA_BERLAKU.teks), 'tersedia');
  assert.equal(statusPengamatan(teks, NOW + MASA_BERLAKU.teks + 1), 'kedaluwarsa');
});

test('M2 2.4 text cues distinguish first-person state, negation, correction and mixed valence', () => {
  assert.equal(petunjukTeks('Aku senang banget hari ini').label, 'senang');
  assert.equal(petunjukTeks('Aku sedih banget').label, 'sedih');
  const negasi = petunjukTeks('Bukan, aku tidak sedih');
  assert.equal(negasi.koreksi, true);
  assert.deepEqual(negasi.negasi, ['sedih']);
  assert.equal(negasi.label, null);
  const koreksi = petunjukTeks('Bukan, aku tidak sedih, aku cuma capek');
  assert.equal(koreksi.koreksi, true);
  assert.equal(koreksi.label, 'lelah');
  assert.ok(koreksi.negasi.includes('sedih'));
  assert.equal(petunjukTeks('Aku senang tapi juga sedih').valensi, 'campur');
  assert.equal(petunjukTeks('Aku senang tapi juga sedih').label, null);
  assert.equal(petunjukTeks('Dia yang sedih, bukan aku').label, null, 'bukan pernyataan orang pertama');
  assert.equal(petunjukTeks('').tersedia, false);
  assert.equal(petunjukTeks('Biasa aja').tersedia, true);
});

test('M2 2.4 fusion tests at least 20 scenarios and never claims certainty under conflict', () => {
  const hasil = {};
  const simpan = (nama, nilai) => { hasil[nama] = nilai; return nilai; };

  // 1 teks positif setuju kamera dan suara
  const s1 = simpan('positif_setuju', gabung({teks: 'Aku senang banget hari ini', kamera: kam('senang'), suara: suara()}));
  assert.equal(s1.status, 'dinyatakan_pengguna');
  assert.equal(s1.dugaan.label, 'senang');
  assert.equal(s1.dugaan.keyakinan, 'sedang');
  assert.equal(s1.pasti, false);
  assert.deepEqual(s1.konflik, []);

  // 2 teks positif dengan suara pelan
  const s2 = simpan('positif_suara_pelan', gabung({teks: 'Aku senang banget hari ini', kamera: kam('senang'), suara: suara({energi: 'pelan'})}));
  assert.equal(s2.status, 'ragu');
  assert.equal(s2.ragu, true);
  assert.equal(s2.dugaan, null);
  assert.equal(s2.pasti, false);
  assert.ok(s2.konflik.length >= 1);
  assert.match(s2.konflik.join(' '), /pelan|lambat|terputus/);

  // 3 teks positif vs wajah sedih
  const s3 = simpan('positif_wajah_sedih', gabung({teks: 'Aku senang banget hari ini', kamera: kam('sedih'), suara: suara()}));
  assert.equal(s3.status, 'ragu');
  assert.equal(s3.dugaan, null);
  assert.equal(s3.ragu, true);
  assert.equal(s3.pasti, false);

  // 4 teks sedih vs wajah senang
  const s4 = simpan('sedih_wajah_senang', gabung({teks: 'Aku sedih banget', kamera: kam('senang'), suara: suara()}));
  assert.equal(s4.status, 'ragu');
  assert.equal(s4.dugaan, null);
  assert.equal(s4.pasti, false);

  // 5 teks sedih setuju kamera
  const s5 = simpan('sedih_setuju', gabung({teks: 'Aku sedih banget', kamera: kam('sedih'), suara: suara()}));
  assert.equal(s5.status, 'dinyatakan_pengguna');
  assert.equal(s5.dugaan.label, 'sedih');
  assert.deepEqual(s5.konflik, []);

  // 6 kamera saja tidak menyimpulkan keadaan batin
  const s6 = simpan('kamera_saja', gabung({kamera: kam('sedih'), teks: null}));
  assert.equal(s6.status, 'tidak diketahui');
  assert.equal(s6.dugaan, null);
  assert.equal(s6.ekspresiTeramati, 'sedih');
  assert.match(s6.catatan, /sementara|bukan fakta/i);
  assert.equal(s6.pasti, false);

  // 7 kamera tanpa pengguna (kosong)
  const s7 = simpan('tanpa_pengguna', gabung({kamera: pengamatanKamera({orang: 0, ekspresi: null, kualitas: {cahaya: 'tidak diketahui'}}, {waktu: NOW})}));
  assert.equal(s7.status, 'tidak diketahui');
  assert.equal(s7.ekspresiTeramati, null);
  assert.equal(s7.dugaan, null);

  // 8 wajah tertutup / label kamera tidak ada
  const s8 = simpan('wajah_tertutup', gabung({teks: 'Aku senang banget', kamera: pengamatanKamera({orang: 1, wajahTerlihat: false, ekspresi: null, kualitas: {cahaya: 'baik'}}, {waktu: NOW})}));
  assert.equal(s8.status, 'dinyatakan_pengguna');
  assert.equal(s8.dugaan.label, 'senang');
  assert.deepEqual(s8.konflik, []);

  // 9 kamera gelap tidak memberi label ekspresi
  const s9 = simpan('kamera_gelap', gabung({teks: 'Aku senang banget', kamera: kam(null)}));
  assert.equal(s9.ekspresiTeramati, null);
  assert.equal(s9.status, 'dinyatakan_pengguna');
  assert.deepEqual(s9.konflik, []);

  // 10 koreksi pengguna mengalahkan sensor
  const s10 = simpan('koreksi_mengalahkan', gabung({teks: 'Bukan, aku tidak sedih, aku cuma capek', kamera: kam('sedih')}));
  assert.equal(s10.koreksi, true);
  assert.equal(s10.status, 'dinyatakan_pengguna');
  assert.equal(s10.dinyatakanPengguna, 'lelah');
  assert.equal(s10.dugaan.sumber, 'koreksi_pengguna');
  assert.equal(s10.dugaan.keyakinan, 'sedang');
  assert.equal(s10.ekspresiTeramati, null);
  assert.equal(s10.pasti, false);
  assert.match(s10.catatan, /Koreksi pengguna mengalahkan/);

  // 11 koreksi negasi murni
  const s11 = simpan('koreksi_negasi', gabung({teks: 'Bukan, aku tidak sedih', kamera: kam('sedih')}));
  assert.equal(s11.koreksi, true);
  assert.equal(s11.status, 'tidak diketahui');
  assert.equal(s11.dugaan, null);
  assert.equal(s11.ekspresiTeramati, null);

  // 12 parameter koreksi eksplisit
  const s12 = simpan('koreksi_eksplisit', gabung({teks: 'Aku sedih banget', kamera: kam('sedih'), koreksi: 'Bukan, sebenarnya aku senang'}));
  assert.equal(s12.koreksi, true);
  assert.equal(s12.dinyatakanPengguna, 'senang');
  assert.equal(s12.dugaan.sumber, 'koreksi_pengguna');
  assert.equal(s12.konflik.length, 0);

  // 13 sensor mati semua, teks tetap didampingi
  const s13 = simpan('semua_sensor_mati', gabung({
    teks: 'Aku lagi sedih banget',
    kamera: pengamatanKamera(null, {waktu: NOW}), suara: pengamatanMikrofon(null, {waktu: NOW}),
  }));
  assert.equal(s13.sensor.kamera, 'tidak tersedia');
  assert.equal(s13.sensor.mikrofon, 'tidak tersedia');
  assert.equal(s13.status, 'dinyatakan_pengguna');
  assert.equal(s13.dugaan.label, 'sedih');
  assert.equal(s13.fiturSuara, null);
  assert.equal(s13.ekspresiTeramati, null);
  assert.match(s13.batas, /Kamera atau mikrofon mati tidak menghalangi obrolan teks/);

  // 14 kamera kedaluwarsa tidak dipakai
  const s14 = simpan('kamera_kedaluwarsa', gabung({teks: 'Aku senang banget', kamera: kam('sedih', {waktu: NOW - 5000})}));
  assert.equal(s14.sensor.kamera, 'kedaluwarsa');
  assert.equal(s14.ekspresiTeramati, null);
  assert.deepEqual(s14.konflik, []);
  assert.equal(s14.status, 'dinyatakan_pengguna');

  // 15 transkripsi/suara kedaluwarsa tidak dipakai
  const s15 = simpan('suara_kedaluwarsa', gabung({teks: 'Aku senang banget', suara: suara({energi: 'pelan', waktu: NOW - 40000})}));
  assert.equal(s15.sensor.mikrofon, 'kedaluwarsa');
  assert.equal(s15.fiturSuara, null);
  assert.deepEqual(s15.konflik, []);
  assert.equal(s15.status, 'dinyatakan_pengguna');

  // 16 suara keras saja bukan emosi, bukan marah
  const s16 = simpan('suara_keras_saja', gabung({teks: null, suara: suara({energi: 'keras'})}));
  assert.equal(s16.status, 'tidak diketahui');
  assert.equal(s16.dugaan, null);
  assert.equal(s16.fiturSuara.energi.label, 'keras');
  assert.equal(s16.dugaan, null);
  assert.doesNotMatch(JSON.stringify(s16.fiturSuara), /marah/i);

  // 17 suara keras dengan pernyataan sedih dianggap bertentangan
  const s17 = simpan('keras_vs_sedih', gabung({teks: 'Aku sedih banget', suara: suara({energi: 'keras'})}));
  assert.equal(s17.status, 'ragu');
  assert.equal(s17.dugaan, null);
  assert.equal(s17.pasti, false);

  // 18 suara keras dengan teks marah bukan kesimpulan sensor
  const s18 = simpan('keras_dan_marah', gabung({teks: 'Aku marah banget', suara: suara({energi: 'keras'})}));
  assert.equal(s18.status, 'dinyatakan_pengguna');
  assert.equal(s18.dugaan.sumber, 'pernyataan_pengguna');
  assert.equal(s18.pasti, false);

  // 19 kebisingan/musik tidak dianggap emosi
  const s19 = simpan('musik_bising', gabung({teks: 'Aku senang banget', suara: suara({cukup: false, jenis: 'musik'})}));
  assert.equal(s19.fiturSuara, null);
  assert.equal(s19.status, 'dinyatakan_pengguna');
  assert.deepEqual(s19.konflik, []);
  assert.equal(s19.bukti.suara.cukup, false);

  // 20 intonasi naik dengan suara cepat vs pernyataan sedih
  const s20 = simpan('cepat_vs_sedih', gabung({teks: 'Aku sedih banget', suara: suara({tempo: 'cepat', intonasi: 'naik'})}));
  assert.equal(s20.status, 'ragu');
  assert.equal(s20.dugaan, null);

  // 21 fitur parsial (tanpa tempo/intonasi) tetap mendeteksi konflik energi
  const s21 = simpan('fitur_parsial', gabung({teks: 'Aku senang banget', suara: suara({energi: 'pelan', tempo: null})}));
  assert.equal(s21.status, 'ragu');
  assert.equal(s21.fiturSuara.energi.label, 'pelan');
  assert.equal(s21.fiturSuara.tempo, null);
  assert.equal(s21.fiturSuara.intonasi, null);

  // 22 suara pelan netral tanpa teks tidak memicu konflik
  const s22 = simpan('pelan_netral', gabung({kamera: kam('senang'), suara: suara({energi: 'pelan'})}));
  assert.equal(s22.status, 'tidak diketahui');
  assert.equal(s22.dugaan, null);
  assert.deepEqual(s22.konflik, []);

  // 23 suara terputus dengan teks positif
  const s23 = simpan('terputus_positif', gabung({teks: 'Aku senang banget', suara: suara({terputus: true})}));
  assert.equal(s23.status, 'ragu');
  assert.equal(s23.dugaan, null);
  assert.equal(s23.pasti, false);

  // 24 pernyataan pengguna lemah: "cuma capek" tanpa kata koreksi
  const s24 = simpan('cuma_lelah', gabung({teks: 'Aku cuma capek', kamera: kam('sedih')}));
  assert.equal(s24.koreksi, false);
  assert.equal(s24.status, 'ragu');
  assert.equal(s24.dinyatakanPengguna, 'lelah');
  assert.equal(s24.ekspresiTeramati, 'sedih');
  assert.ok(s24.konflik.length >= 1, 'pernyataan lelah berbeda dari label kamera sedih');
  assert.equal(s24.dugaan, null);
  assert.equal(s24.pasti, false);

  // 25 teks campur aduk tidak disimpulkan pasti
  const s25 = simpan('campur', gabung({teks: 'Aku senang tapi juga sedih', kamera: kam('senang'), suara: suara()}));
  assert.equal(s25.dugaan, null);
  assert.equal(s25.pasti, false);
  assert.equal(s25.bukti.teks.valensi, 'campur');

  // 26 tanpa bukti apapun
  const s26 = simpan('tanpa_bukti', gabung({teks: null}));
  assert.equal(s26.status, 'tidak diketahui');
  assert.equal(s26.dugaan, null);
  assert.equal(s26.pasti, false);
  assert.match(s26.catatan, /Tidak ada bukti/);

  // minimal 20 skenario
  assert.ok(Object.keys(hasil).length >= 20);
  for (const [nama, r] of Object.entries(hasil)) {
    assert.equal(r.pasti, false, nama + ' tidak boleh mengklaim pasti');
    if (r.dugaan) assert.ok(['sedang', 'rendah'].includes(r.dugaan.keyakinan), nama + ' keyakinan dugaan tidak boleh tinggi');
    if (r.status === 'ragu') assert.equal(r.dugaan, null, nama + ' ragus tidak boleh punya dugaan');
    assert.match(r.batas, /bukan fakta/i, nama + ' wajib membawa batas');
  }
});
