import assert from 'node:assert/strict';
import {test} from 'node:test';
import {buatKamera, buatMikrofon} from '../indera.js';
import {buatPengamatan, pengamatanMikrofon} from '../pengamatan.js';
import {siap} from '../stt.js';
import {muat} from '../eyes.js';

const flush = () => new Promise(resolve => setImmediate(resolve));
const tidur = ms => new Promise(resolve => setTimeout(resolve, ms));

function streamPalsu() {
  const track = {stopped: false, stop() { this.stopped = true; }};
  return {track, getTracks: () => [track]};
}

function kameraPalsu({izin = {kamera: true}, eyes = null, getUserMedia = null, daftarKenalan = null} = {}) {
  const S = {};
  const video = {srcObject: null, readyState: 4, videoWidth: 640, videoHeight: 480, async play() { this.played = true; }};
  const kanvas = {getContext: () => ({})};
  if (!globalThis.navigator?.mediaDevices) {
    Object.defineProperty(globalThis, 'navigator', {value: {mediaDevices: {}}, configurable: true});
  }
  const original = globalThis.navigator.mediaDevices.getUserMedia;
  let gUM = getUserMedia;
  if (gUM) globalThis.navigator.mediaDevices.getUserMedia = (...a) => gUM(...a);
  let impor = 0;
  const kamera = buatKamera({
    video, kanvas, state: S, boleh: k => izin[k] !== false,
    saatPengamatan: (...a) => { S.diamati = a; },
    saatStatus: pesan => { S.status = pesan; },
    imporEyes: async () => { impor++; return eyes; },
    daftarKenalan: daftarKenalan || (() => []),
  });
  const restore = () => {
    if (gUM) globalThis.navigator.mediaDevices.getUserMedia = original;
  };
  return {kamera, S, video, izin, get impor() { return impor; }, restore};
}

test('camera permission refusal prevents capture and vision loading', async () => {
  const h = kameraPalsu({izin: {kamera: false}});
  let diminta = 0;
  globalThis.navigator.mediaDevices.getUserMedia = async () => { diminta++; return streamPalsu(); };
  try {
    await assert.rejects(h.kamera.mulai(), /Izin kamera dimatikan/);
    await assert.rejects(h.kamera.muatPenglihatan(), /Izin kamera dimatikan/);
    assert.equal(diminta, 0);
    assert.equal(h.impor, 0);
    assert.equal(h.kamera.aktif, false);
  } finally { h.restore(); }
});

test('camera stop is independent: tracks stop, video detaches and vision detector stops', async () => {
  const s = streamPalsu();
  let detectorStop = 0;
  const detektor = {async detect() { return {face: [], body: [], hand: [], gesture: [], object: []}; }, stop() { detectorStop++; }};
  const eyes = {
    async muat() { return detektor; },
    gambar() {},
    rangkum: () => ({orang: 1, benda: [], gerak: []}),
    kalimat: () => '1 orang',
    rinci: () => 'rinci',
  };
  const h = kameraPalsu({eyes, getUserMedia: async () => s});
  try {
    assert.equal(await h.kamera.mulai('cam1'), s);
    assert.equal(h.kamera.aktif, true);
    assert.equal(h.video.srcObject, s);
    assert.equal(h.S.stream, s);
    await h.kamera.muatPenglihatan();
    assert.equal(h.S.detector, detektor);
    await h.kamera.lihat();
    await flush();
    assert.equal(h.S.sight.orang, 1);
    h.kamera.matikan();
    assert.equal(s.track.stopped, true);
    assert.equal(h.kamera.aktif, false);
    assert.equal(h.kamera.stream, null);
    assert.equal(h.video.srcObject, null);
    assert.equal(h.S.detector, null);
    assert.equal(h.S.sight, null);
    assert.equal(detectorStop, 1);
    const sebelum = h.S.diamati;
    await h.kamera.lihat();
    assert.equal(h.S.diamati, sebelum);
  } finally { h.kamera.matikan(); h.restore(); }
});

test('camera requests face embeddings only with local recognition permission', async () => {
  const s = streamPalsu();
  const panggilan = [];
  const daftar = [{nama: 'Budi', templat: []}];
  let opsiRangkum = null;
  let embed = null;
  const detektor = {
    async detect(video, opsi) {
      panggilan.push(opsi);
      return {face: [{box: [100, 80, 200, 220], score: 0.95, ...(opsi?.embedding && embed ? {embedding: embed} : {})}],
        body: [], hand: [], gesture: [], object: []};
    },
    stop() {},
  };
  const eyes = {
    async muat() { return detektor; },
    gambar() {},
    rangkum(h, opsi) {
      opsiRangkum = opsi;
      return {orang: 1, kotak: h.face[0].box, wajah: {jumlah: 1, terlihat: true}, wajahTerlihat: true,
        banyakOrang: false, kualitas: {cahaya: 'baik'},
        dikenal: opsi?.kenali && h.face[0].embedding ? {nama: 'Budi', skor: 0.7} : null, benda: [], gerak: []};
    },
    kalimat: () => '1 orang',
    rinci: () => 'rinci',
  };
  const h = kameraPalsu({izin: {kamera: true, kenali: false}, eyes, getUserMedia: async () => s, daftarKenalan: () => daftar});
  try {
    await h.kamera.mulai();
    await h.kamera.muatPenglihatan();
    await h.kamera.lihat();
    assert.deepEqual(panggilan.at(-1), {embedding: false});
    assert.equal(opsiRangkum, undefined);
    assert.equal(h.kamera.potret().ok, false);

    h.izin.kenali = true;
    embed = Array.from({length: 64}, (_, i) => i === 0 ? 7.6 : 0);
    await h.kamera.lihat();
    assert.deepEqual(panggilan.at(-1), {embedding: true});
    assert.equal(opsiRangkum.kenali, true);
    assert.deepEqual(opsiRangkum.daftarKenalan, daftar);
    const potret = h.kamera.potret();
    assert.equal(potret.ok, true);
    assert.deepEqual(potret.embedding, embed);
    assert.equal(h.S.sight.dikenal, null, 'tracker still requires sustained evidence');

    h.S.sight.dikenal = {nama: 'Budi'};
    h.kamera.lupakanWajah();
    assert.equal(h.S.sight.dikenal, null);
    assert.equal(h.kamera.potret().ok, false, 'embedding is dropped after revocation');
    h.kamera.matikan();
    assert.equal(h.izin.kenali, true);
    assert.equal(h.S.sight, null);
  } finally { h.kamera.matikan(); h.restore(); }
});

test('camera permission revocation during capture and detection discards results', async () => {
  let selesaiStream;
  const s = streamPalsu();
  const h = kameraPalsu({eyes: null, getUserMedia: () => new Promise(resolve => { selesaiStream = resolve; })});
  try {
    const mulai = h.kamera.mulai();
    await flush();
    h.izin.kamera = false;
    h.kamera.matikan();
    selesaiStream(s);
    await assert.rejects(mulai, /Izin kamera dimatikan/);
    assert.equal(s.track.stopped, true);
    assert.equal(h.S.stream ?? null, null);
  } finally { h.restore(); }

  let lepasDeteksi;
  const stream = streamPalsu();
  const detektor = {
    detect: () => new Promise(resolve => { lepasDeteksi = resolve; }),
    stop() { this.dihentikan = true; },
  };
  const eyes = {async muat() { return detektor; }, gambar() {}, rangkum: h2 => h2, kalimat: () => 'x', rinci: () => 'x'};
  const h2 = kameraPalsu({eyes, getUserMedia: async () => stream});
  try {
    await h2.kamera.mulai();
    await h2.kamera.muatPenglihatan();
    const lihat = h2.kamera.lihat();
    await flush();
    h2.izin.kamera = false;
    h2.kamera.matikan();
    lepasDeteksi({face: [{}]});
    await lihat;
    assert.equal(h2.S.sight, null);
    assert.equal(h2.S.diamati, undefined);
    assert.equal(detektor.dihentikan, true);
  } finally { h2.kamera.matikan(); h2.restore(); }
});

test('camera revocation while vision module is loading stops the newly loaded detector', async () => {
  const s = streamPalsu();
  let lepasMuat;
  const detektor = {stop() { this.dihentikan = true; }, async detect() {}};
  const eyes = {muat: () => new Promise(resolve => { lepasMuat = resolve; }), gambar() {}, rangkum: x => x, kalimat: () => '', rinci: () => ''};
  const h = kameraPalsu({eyes, getUserMedia: async () => s});
  try {
    await h.kamera.mulai();
    const muat = h.kamera.muatPenglihatan();
    await flush();
    h.izin.kamera = false;
    h.kamera.matikan();
    lepasMuat(detektor);
    await assert.rejects(muat, /Izin kamera dimatikan/);
    assert.equal(detektor.dihentikan, true);
    assert.equal(h.S.detector, null);
  } finally { h.kamera.matikan(); h.restore(); }
});

function micPalsu({izin = {mikrofon: true}, stt = null, recognition = null, getUserMedia = null, analisis = null, sekarang = null, luar = null} = {}) {
  const S = {awake: true};
  const elements = new Map();
  const el = id => { if (!elements.has(id)) elements.set(id, {textContent: '', style: {}}); return elements.get(id); };
  const catat = [];
  const didengar = [];
  const notes = [];
  const original = globalThis.navigator?.mediaDevices;
  Object.defineProperty(globalThis, 'navigator', {value: {mediaDevices: {}}, configurable: true});
  if (getUserMedia) globalThis.navigator.mediaDevices.getUserMedia = (...a) => getUserMedia(...a);
  const AudioContext = class {
    constructor() { this.closed = false; this.destination = {}; }
    createAnalyser() { return {fftSize: 2048, getFloatTimeDomainData() {}}; }
    createMediaStreamSource() { return {connect() {}}; }
    async close() { this.closed = true; }
  };
  const opsi = {
    state: S, el, boleh: k => izin[k] !== false,
    catat: (...a) => catat.push(a), dengar: (...a) => didengar.push(a),
    berubah: () => {}, note: t => notes.push(t),
    stt, recognition, mediaDevices: globalThis.navigator.mediaDevices, AudioContext,
  };
  if (analisis) opsi.analisis = analisis;
  if (sekarang) opsi.sekarang = sekarang;
  if (luar) opsi.luar = luar;
  const mic = buatMikrofon(opsi);
  const restore = () => { if (original) Object.defineProperty(globalThis, 'navigator', {value: {mediaDevices: original}, configurable: true}); };
  return {mic, S, el, catat, didengar, notes, izin, restore};
}

test('microphone permission refusal prevents capture and recognition', async () => {
  class Recognition { start() { throw new Error('tidak boleh mulai'); } abort() {} }
  const stt = {siap: async () => { throw new Error('tidak boleh dipanggil'); }, pemotong: () => ({}), mulaiRekam: async () => ({}), tulisUcapan: async () => ''};
  let diminta = 0;
  const h = micPalsu({izin: {mikrofon: false}, stt, recognition: Recognition, getUserMedia: async () => { diminta++; return streamPalsu(); }});
  try {
    await h.mic.mulai();
    assert.equal(diminta, 0);
    assert.equal(h.S.micError, 'izin');
    assert.equal(h.mic.aktif, false);
    assert.equal(h.el('micstate').textContent, 'Mikrofon dimatikan oleh izin');
  } finally { h.restore(); }
});

test('local microphone stop aborts recognition and releases recorder resources', async () => {
  const node = {disconnect() { this.disconnected = true; }};
  const ctx = {closed: false, async close() { this.closed = true; }};
  const s = streamPalsu();
  const stt = {
    siap: async () => true,
    pemotong: () => ({masuk() {}, ulang() {}, get menangkap() { return false; }, sejauhIni: () => null}),
    async mulaiRekam() { return {stream: s, ctx, node}; },
    tulisUcapan: async () => '',
  };
  const h = micPalsu({stt, recognition: false});
  try {
    await h.mic.mulai();
    assert.ok(h.mic.rekam);
    assert.equal(h.mic.aktif, true);
    h.mic.matikan();
    assert.equal(s.track.stopped, true);
    assert.equal(node.disconnected, true);
    assert.equal(ctx.closed, true);
    assert.equal(h.mic.rekam, null);
    assert.equal(h.S.listening, false);
    assert.equal(h.S.capturing, false);
    assert.equal(h.S.transcribing, false);
    await h.mic.mulai();
    assert.ok(h.mic.rekam);
  } finally { h.mic.matikan(); h.restore(); }
});

test('microphone revocation during setup discards late stream and recorder', async () => {
  let selesaiSiap;
  const stt = {
    siap: () => new Promise(resolve => { selesaiSiap = resolve; }),
    pemotong: () => ({masuk() {}, ulang() {}, get menangkap() { return false; }, sejauhIni: () => null}),
    mulaiRekam: async () => { throw new Error('tidak boleh mulai'); },
    tulisUcapan: async () => '',
  };
  const h = micPalsu({stt});
  try {
    const mulai = h.mic.mulai();
    await flush();
    h.izin.mikrofon = false;
    h.mic.matikan();
    selesaiSiap(true);
    await mulai;
    assert.equal(h.mic.rekam, null);
    assert.equal(h.mic.aktif, false);
    assert.equal(h.S.sttWait, null);
  } finally { h.restore(); }

  let selesaiRekam;
  const s = streamPalsu();
  const ctx = {closed: false, async close() { this.closed = true; }};
  const stt2 = {
    siap: async () => true,
    pemotong: () => ({masuk() {}, ulang() {}, get menangkap() { return false; }, sejauhIni: () => null}),
    mulaiRekam: () => new Promise(resolve => { selesaiRekam = resolve; }),
    tulisUcapan: async () => '',
  };
  const h2 = micPalsu({stt: stt2});
  try {
    const mulai = h2.mic.mulai();
    await flush(); await flush();
    h2.izin.mikrofon = false;
    h2.mic.matikan();
    selesaiRekam({stream: s, ctx, node: {disconnect() {}}});
    await mulai;
    assert.equal(s.track.stopped, true);
    assert.equal(ctx.closed, true);
    assert.equal(h2.mic.rekam, null);
  } finally { h2.restore(); }
});

test('recognition fallback meter stops on revocation and never restarts when forbidden', async () => {
  const dimulai = [];
  class Recognition {
    constructor() { this.aborted = false; }
    start() { dimulai.push(this); }
    abort() { this.aborted = true; }
  }
  const s = streamPalsu();
  const stt = {siap: async () => false};
  const h = micPalsu({stt, recognition: Recognition, getUserMedia: async () => s});
  try {
    await h.mic.mulai();
    await flush();
    assert.ok(h.mic.rec);
    assert.ok(h.mic.meter);
    assert.equal(h.mic.meter.stream, s);
    h.mic.rec.onstart();
    assert.equal(h.S.listening, true);
    h.mic.rec.onend();
    await tidur(430);
    assert.ok(dimulai.length >= 2);
    h.izin.mikrofon = false;
    h.mic.matikan();
    assert.equal(h.mic.rec.aborted, true);
    assert.equal(s.track.stopped, true);
    const jumlah = dimulai.length;
    h.mic.rec.onend();
    await tidur(450);
    assert.equal(dimulai.length, jumlah);
    assert.equal(h.S.listening, false);
  } finally { h.mic.matikan(); h.restore(); }
});

test('STT readiness waits with an abortable signal', async t => {
  let n = 0;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    n++;
    return new Promise((resolve, reject) => {
      options.signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), {name: 'AbortError'})));
    });
  });
  const ctl = new AbortController();
  const menunggu = siap(60000, ctl.signal);
  await flush();
  ctl.abort();
  assert.equal(await menunggu, false);
  assert.equal(n, 1);
});

test('M2 camera loop wraps each frame in temporal observation and suppresses single-frame labels', async () => {
  const s = streamPalsu();
  const bingkai = [];
  let i = 0;
  const detektor = {
    async detect() {
      i++;
      return {face: [{}], body: [], hand: [], gesture: [], object: []};
    },
    stop() {},
  };
  const eyes = {
    async muat() { return detektor; },
    gambar() {},
    rangkum: () => ({
      orang: 1, wajah: {jumlah: 1, terlihat: true}, wajahTerlihat: true,
      ekspresi: {label: 'senang', keyakinan: 0.9, jenis: 'label sensor sementara, bukan fakta perasaan'},
      tatapan: 'kiri', pose: 'kepala menoleh kanan', gerak: ['tangan diangkat'], benda: ['gelas'],
      kualitas: {cahaya: 'baik', status: 'diketahui'},
    }),
    kalimat: () => '1 orang',
    rinci: () => 'rinci',
  };
  const h = kameraPalsu({eyes, getUserMedia: async () => s});
  try {
    await h.kamera.mulai();
    await h.kamera.muatPenglihatan();
    await h.kamera.lihat();
    let sight = h.S.sight;
    assert.equal(sight.temporal.bingkai, 1);
    assert.equal(sight.tatapan.arah, null, 'satu bingkai belum menstabilkan arah tatapan');
    assert.equal(sight.pose.nama, null, 'satu bingkai belum menstabilkan pose');
    assert.deepEqual(sight.gerak, [], 'satu bingkai belum menstabilkan gestur');
    assert.equal(sight.ekspresi, null, 'satu bingkai belum menstabilkan label ekspresi');
    assert.ok(sight.benda.includes('gelas'));
    assert.equal(h.S.sightAt > 0, true);
    await h.kamera.lihat();
    sight = h.S.sight;
    assert.equal(sight.temporal.bingkai, 2);
    assert.equal(sight.ekspresi, null);
    h.kamera.matikan();
    assert.equal(h.S.sight, null);
    assert.equal(h.S.sightAt, 0);
  } finally { h.kamera.matikan(); h.restore(); }
});

test('M2 local microphone speech carries acoustic observation and timestamp', async () => {
  let proses, opsiAnalisis;
  const samples = new Float32Array(16000);
  const stt = {
    siap: async () => true,
    pemotong: cb => {
      proses = cb;
      return {masuk() {}, ulang() {}, get menangkap() { return false; }, sejauhIni: () => null};
    },
    mulaiRekam: async () => ({}),
    tulisUcapan: async () => '  Halo Ringly  ',
  };
  const waktu = 10000;
  const analisis = (data, opsi) => {
    assert.equal(data, samples);
    opsiAnalisis = opsi;
    return pengamatanMikrofon({
      teks: null,
      kualitas: {cukup: true, jenis: 'ucapan'},
      fitur: {energi: {tersedia: true, label: 'sedang', db: -20}, tempo: {tersedia: true, label: 'sedang'}, jeda: {tersedia: true, terputus: false}, intonasi: {tersedia: false, arah: null}},
      emosi: null,
    }, {waktu: opsi.waktu, berlakuMs: opsi.berlakuMs});
  };
  const h = micPalsu({stt, recognition: false, analisis, sekarang: () => waktu});
  try {
    await h.mic.mulai();
    assert.equal(typeof proses, 'function');
    await proses(samples);
    assert.equal(opsiAnalisis.teks, null);
    assert.equal(opsiAnalisis.waktu, waktu);
    const obs = h.S.pengamatanSuara;
    assert.equal(obs.sumber, 'mikrofon');
    assert.equal(obs.waktu, waktu);
    assert.equal(obs.berlakuMs, 30000);
    assert.equal(obs.tersedia, true);
    assert.equal(obs.status, 'tersedia');
    assert.equal(obs.keyakinan, null);
    assert.equal(obs.data.teks, 'Halo Ringly');
    assert.equal(obs.data.fitur.energi.label, 'sedang');
    assert.equal(obs.data.emosi, null);
    assert.equal(h.S.ucapan, 'Halo Ringly');
    assert.equal(h.S.ucapanAt, waktu);
    assert.equal(h.S.transcribing, false);
    assert.equal(h.didengar.length, 1);
    assert.equal(h.didengar[0][0], 'Halo Ringly');
    assert.equal(h.didengar[0][1], obs);
  } finally { h.mic.matikan(); h.restore(); }
});

test('M2 stale speech transcription is dropped instead of treated as new speech', async () => {
  let proses, lepas;
  const stt = {
    siap: async () => true,
    pemotong: cb => {
      proses = cb;
      return {masuk() {}, ulang() {}, get menangkap() { return false; }, sejauhIni: () => null};
    },
    mulaiRekam: async () => ({}),
    tulisUcapan: () => new Promise(resolve => { lepas = resolve; }),
  };
  let waktu = 10000;
  const analisis = (data, opsi) => buatPengamatan({
    sumber: 'mikrofon', waktu: opsi.waktu, berlakuMs: opsi.berlakuMs, tersedia: true,
    kualitas: {cukup: true, jenis: 'ucapan'}, keyakinan: null,
    data: {teks: null, fitur: {energi: {tersedia: true, label: 'sedang'}}, emosi: null},
  });
  const h = micPalsu({stt, recognition: false, analisis, sekarang: () => waktu});
  try {
    await h.mic.mulai();
    const janji = proses(new Float32Array(16000));
    await flush();
    waktu += 30001;
    lepas('Halo lama sekali');
    await janji;
    assert.equal(h.didengar.length, 0, 'transkripsi kedaluwarsa tidak boleh dianggap ucapan baru');
    assert.equal(h.S.pengamatanSuara, undefined);
    assert.equal(h.S.ucapan, undefined);
    assert.equal(h.S.ucapanAt, undefined);
    assert.equal(h.S.transcribing, false);
    assert.equal(h.el('heard').textContent, '');
    assert.match(h.notes.join('\n'), /Transkripsi lama diabaikan; tidak dianggap ucapan baru/);
  } finally { h.mic.matikan(); h.restore(); }
});

test('M2 acoustic analysis failure falls back to transcription without fabricated confidence', async () => {
  let proses;
  const stt = {
    siap: async () => true,
    pemotong: cb => {
      proses = cb;
      return {masuk() {}, ulang() {}, get menangkap() { return false; }, sejauhIni: () => null};
    },
    mulaiRekam: async () => ({}),
    tulisUcapan: async () => 'Halo cadangan',
  };
  const analisis = () => { throw new Error('analyzer rusak'); };
  const h = micPalsu({stt, recognition: false, analisis, sekarang: () => 20000});
  try {
    await h.mic.mulai();
    await proses(new Float32Array(16000));
    assert.match(h.notes.join('\n'), /Analisis suara: analyzer rusak/);
    const obs = h.S.pengamatanSuara;
    assert.equal(obs.sumber, 'mikrofon');
    assert.equal(obs.tersedia, true);
    assert.equal(obs.status, 'tersedia');
    assert.equal(obs.waktu, 20000);
    assert.equal(obs.berlakuMs, 30000);
    assert.equal(obs.keyakinan, null);
    assert.equal(obs.kualitas.cukup, false);
    assert.equal(obs.data.teks, 'Halo cadangan');
    assert.equal(obs.data.fitur, null);
    assert.equal(obs.data.emosi, null);
    assert.equal(h.didengar.length, 1);
    assert.equal(h.didengar[0][1], obs);
  } finally { h.mic.matikan(); h.restore(); }
});

test('M2 browser recognition observation keeps real confidence or null and no acoustic features', () => {
  class Recognition { constructor() { this.aborted = false; } start() {} abort() { this.aborted = true; } }
  const h = micPalsu({recognition: Recognition});
  try {
    assert.equal(h.mic.setupRecognition(), true);
    h.mic.rec.onresult({results: [Object.assign([{transcript: 'Halo', confidence: 0.72}], {isFinal: true})]});
    assert.equal(h.didengar.length, 1);
    let [teks, obs] = h.didengar[0];
    assert.equal(teks, 'Halo');
    assert.equal(obs.sumber, 'mikrofon');
    assert.equal(obs.berlakuMs, 30000);
    assert.equal(obs.tersedia, true);
    assert.equal(obs.status, 'tersedia');
    assert.equal(obs.keyakinan, 0.72);
    assert.equal(obs.kualitas.jenis, 'pengenalan_browser');
    assert.equal(obs.kualitas.cukup, false);
    assert.equal(obs.data.teks, 'Halo');
    assert.equal(obs.data.fitur, null);
    assert.equal(obs.data.emosi, null);
    assert.equal(h.S.pengamatanSuara, obs);

    h.mic.rec.onresult({results: [Object.assign([{transcript: 'Tanpa angka'}], {isFinal: true})]});
    [, obs] = h.didengar[1];
    assert.equal(obs.keyakinan, null, 'tanpa confidence tidak diberi angka buatan');
    assert.equal(obs.data.teks, 'Tanpa angka');
    h.mic.matikan();
    assert.equal(h.mic.rec.aborted, true);
  } finally { h.mic.matikan(); h.restore(); }
});

test('push-to-talk holds raw audio, bypasses VAD and transcribes on release', async () => {
  let proses, kirimData;
  const diproses = [];
  const potong = {masuk: 0, ulang: 0, get menangkap() { return false; }, sejauhIni: () => null};
  const stt = {
    siap: async () => true,
    pemotong: cb => { proses = cb; return {masuk() { potong.masuk++; }, ulang() { potong.ulang++; }, get menangkap() { return false; }, sejauhIni: () => null}; },
    mulaiRekam: async cb => { kirimData = cb; return {}; },
    tulisUcapan: async data => { diproses.push(data); return 'Halo tahan'; },
  };
  const analisis = (data, opsi) => buatPengamatan({
    sumber: 'mikrofon', waktu: opsi.waktu, berlakuMs: opsi.berlakuMs, tersedia: true,
    kualitas: {cukup: true, jenis: 'ucapan'}, keyakinan: null,
    data: {teks: null, fitur: {}, emosi: null},
  });
  const h = micPalsu({stt, recognition: false, analisis, sekarang: () => 20000});
  try {
    await h.mic.mulai();
    assert.ok(h.mic.rekam);
    assert.equal(h.mic.mulaiPTT(), true);
    assert.equal(h.S.pttAktif, true);
    assert.equal(h.S.listening, true);
    assert.equal(h.S.capturing, true);
    for (let i = 0; i < 3; i++) kirimData(new Float32Array(1600).fill(0.2));
    assert.equal(potong.masuk, 0, 'VAD dilewati selama tahan bicara');
    assert.equal(h.mic.mulaiPTT(), false, 'tidak bisa mulai dua kali saat masih menahan');
    assert.equal(await h.mic.selesaiPTT(), true);
    assert.equal(diproses.length, 1);
    assert.equal(diproses[0].length, 4800);
    assert.equal(diproses[0][0], Math.fround(0.2));
    assert.equal(h.didengar.length, 1);
    assert.equal(h.didengar[0][0], 'Halo tahan');
    assert.equal(h.S.ucapan, 'Halo tahan');
    assert.equal(h.S.pttAktif, false);
    assert.equal(h.S.capturing, false);
    assert.equal(h.S.transcribing, false);

    assert.equal(h.mic.mulaiPTT(), true);
    assert.equal(potong.ulang >= 2, true, 'buffer diulang saat tahan dimulai');
    kirimData(new Float32Array(1600).fill(0.2));
    assert.equal(await h.mic.selesaiPTT(), false);
    assert.equal(diproses.length, 1, 'tahanan terlalu singkat tidak ditranskripsi');
    assert.match(h.notes.join('\n'), /terlalu singkat/);
    assert.equal(h.S.pttAktif, false);
    assert.equal(h.S.capturing, false);

    h.S.talking = true;
    assert.equal(h.mic.mulaiPTT(), false);
    h.S.talking = false;
    h.S.busy = true;
    assert.equal(h.mic.mulaiPTT(), false);
    h.S.busy = false;
    h.izin.mikrofon = false;
    assert.equal(h.mic.mulaiPTT(), false);
    h.izin.mikrofon = true;
    h.S.awake = false;
    assert.equal(h.mic.mulaiPTT(), false);
    h.S.awake = true;
    h.mic.matikan();
    assert.equal(h.S.pttAktif, false);
    assert.equal(h.mic.mulaiPTT(), false, 'mikrofon yang dihentikan tidak bisa tahan bicara');
  } finally { h.mic.matikan(); h.restore(); }
});

test('push-to-talk can turn the microphone on by holding when it is not started yet', async () => {
  let kirimData, siapCount = 0;
  const stt = {
    siap: async () => { siapCount++; return true; },
    pemotong: () => ({masuk() {}, ulang() {}, get menangkap() { return false; }, sejauhIni: () => null}),
    mulaiRekam: async cb => { kirimData = cb; return {}; },
    tulisUcapan: async data => { assert.equal(data.length, 3200); return 'Halo nyalakan'; },
  };
  const analisis = (data, opsi) => buatPengamatan({
    sumber: 'mikrofon', waktu: opsi.waktu, berlakuMs: opsi.berlakuMs, tersedia: true,
    kualitas: {cukup: true, jenis: 'ucapan'}, keyakinan: null,
    data: {teks: null, fitur: {}, emosi: null},
  });
  const h = micPalsu({stt, recognition: false, analisis, sekarang: () => 20000});
  try {
    assert.equal(h.mic.aktif, false);
    assert.equal(await h.mic.pastikanSiap(), true, 'tahan bicara menyalakan mikrofon yang belum mulai');
    assert.equal(siapCount, 1);
    assert.equal(h.mic.aktif, true);
    assert.equal(h.mic.mulaiPTT(), true);
    kirimData(new Float32Array(1600).fill(0.2));
    kirimData(new Float32Array(1600).fill(0.2));
    assert.equal(await h.mic.selesaiPTT(), true);
    assert.equal(h.didengar.length, 1);
    assert.equal(h.didengar[0][0], 'Halo nyalakan');

    h.mic.matikan();
    assert.equal(h.mic.aktif, false);
    assert.equal(await h.mic.pastikanSiap(), true, 'tahan bicara dapat menyalakan ulang mikrofon');
    assert.equal(siapCount, 2);
    assert.equal(h.mic.mulaiPTT(), true);
  } finally { h.mic.matikan(); h.restore(); }
});

test('push-to-talk lazy start keeps permission, awake and busy gates', async () => {
  let siapCount = 0, rekamCount = 0;
  const stt = {
    siap: async () => { siapCount++; return true; },
    pemotong: () => ({masuk() {}, ulang() {}, get menangkap() { return false; }, sejauhIni: () => null}),
    mulaiRekam: async () => { rekamCount++; return {}; },
    tulisUcapan: async () => '',
  };
  const h = micPalsu({stt, recognition: false});
  try {
    h.izin.mikrofon = false;
    assert.equal(await h.mic.pastikanSiap(), false);
    assert.equal(h.mic.aktif, false);
    assert.equal(siapCount + rekamCount, 0, 'izin mati tidak memulai mikrofon');
    h.izin.mikrofon = true;
    h.S.awake = false;
    assert.equal(await h.mic.pastikanSiap(), false);
    assert.equal(h.mic.aktif, false);
    assert.equal(siapCount + rekamCount, 0, 'belum bangun tidak memulai mikrofon');
    h.S.awake = true;
    h.S.talking = true;
    assert.equal(await h.mic.pastikanSiap(), false);
    assert.equal(siapCount + rekamCount, 0, 'sedang bicara tidak memulai mikrofon');
    h.S.talking = false;
    assert.equal(await h.mic.pastikanSiap(), true);
    assert.equal(siapCount, 1);
    assert.equal(rekamCount, 1);
    assert.equal(await h.mic.pastikanSiap(), true);
    assert.equal(siapCount, 1, 'mikrofon yang sudah siap tidak dimulai ulang');
  } finally { h.mic.matikan(); h.restore(); }
});

test('push-to-talk waits for an in-flight microphone start without starting audio twice', async () => {
  let siapSelesai, siapCount = 0, rekamCount = 0;
  const stt = {
    siap: () => { siapCount++; return new Promise(resolve => { siapSelesai = resolve; }); },
    pemotong: () => ({masuk() {}, ulang() {}, get menangkap() { return false; }, sejauhIni: () => null}),
    mulaiRekam: async () => { rekamCount++; return {}; },
    tulisUcapan: async () => '',
  };
  const h = micPalsu({stt, recognition: false});
  try {
    const mulai = h.mic.mulai();
    await flush();
    assert.equal(siapCount, 1);
    const siap = h.mic.pastikanSiap();
    const status = await Promise.race([siap, new Promise(resolve => setImmediate(() => resolve('menunggu')))]);
    assert.equal(status, 'menunggu', 'tahan bicara menunggu proses mulai yang sedang berjalan');
    siapSelesai(true);
    await mulai;
    assert.equal(await siap, true);
    assert.equal(siapCount, 1);
    assert.equal(rekamCount, 1, 'hanya satu perekam yang dimulai');
    assert.equal(h.mic.mulaiPTT(), true);
  } finally { h.mic.matikan(); h.restore(); }
});

test('push-to-talk waits for the newest microphone start when an earlier start is superseded', async () => {
  const resolvers = [];
  let rekamCount = 0;
  const stt = {
    siap: () => new Promise(resolve => resolvers.push(resolve)),
    pemotong: () => ({masuk() {}, ulang() {}, get menangkap() { return false; }, sejauhIni: () => null}),
    mulaiRekam: async () => { rekamCount++; return {}; },
    tulisUcapan: async () => '',
  };
  const h = micPalsu({stt, recognition: false});
  try {
    const pertama = h.mic.mulai();
    await flush();
    const siap = h.mic.pastikanSiap();
    const kedua = h.mic.mulai();
    assert.notEqual(kedua, pertama, 'mulai berikutnya tetap memulai ulang mikrofon');
    resolvers[0](true);
    await flush();
    resolvers[1](true);
    await kedua;
    assert.equal(await siap, true);
    assert.equal(rekamCount, 1, 'hanya start terbaru yang memasang perekam');
    assert.equal(h.mic.mulaiPTT(), true);
  } finally { h.mic.matikan(); h.restore(); }
});

test('push-to-talk lazy start falls back to Edge recognition when local STT is unavailable', async () => {
  class Recognition { constructor() { this.started = 0; this.aborted = false; } start() { this.started++; } abort() { this.aborted = true; } }
  const s = streamPalsu();
  const stt = {siap: async () => false};
  const h = micPalsu({stt, recognition: Recognition, getUserMedia: async () => s});
  try {
    assert.equal(await h.mic.pastikanSiap(), true);
    assert.ok(h.mic.rec);
    assert.equal(h.mic.mulaiPTT(), true);
    assert.equal(h.S.pttAktif, true);
    assert.equal(await h.mic.selesaiPTT(), true);
  } finally { h.mic.matikan(); h.restore(); }
});

test('push-to-talk uses the cloud STT adapter without local readiness or preview calls', async () => {
  let kirimData;
  let siapLokal = 0, lokal = 0, preview = 0;
  const potong = {masuk() {}, ulang() {}, get menangkap() { return false; }, sejauhIni: () => null};
  const stt = {
    siap: async () => { siapLokal++; return true; },
    pemotong: () => potong,
    mulaiRekam: async cb => { kirimData = cb; return {}; },
    tulisUcapan: async (data, signal) => { if (signal) preview++; else lokal++; return 'lokal'; },
  };
  const panggilan = [];
  const luar = {
    dipilih: () => true, aktif: () => true, alasan: () => '',
    transkripsi: async (samples, signal) => { panggilan.push({samples, signal}); return '  Halo dari awan  '; },
  };
  const analisis = (data, opsi) => buatPengamatan({
    sumber: 'mikrofon', waktu: opsi.waktu, berlakuMs: opsi.berlakuMs, tersedia: true,
    kualitas: {cukup: true, jenis: 'ucapan'}, keyakinan: null,
    data: {teks: null, fitur: {}, emosi: null},
  });
  const h = micPalsu({stt, recognition: false, analisis, sekarang: () => 20000, luar});
  try {
    await h.mic.mulai();
    assert.equal(siapLokal, 0, 'jalur cloud tidak menunggu STT lokal');
    assert.equal(h.mic.mulaiPTT(), true);
    kirimData(new Float32Array(2400).fill(0.1));
    kirimData(new Float32Array(2400).fill(0.3));
    assert.equal(preview + lokal, 0);
    assert.equal(await h.mic.selesaiPTT(), true);
    assert.equal(panggilan.length, 1);
    assert.equal(panggilan[0].samples.length, 4800);
    assert.equal(panggilan[0].samples[0], Math.fround(0.1));
    assert.equal(panggilan[0].samples[4800 - 1], Math.fround(0.3));
    assert.equal(lokal + preview, 0, 'audio hanya lewat adapter cloud');
    assert.equal(h.didengar.length, 1);
    assert.equal(h.didengar[0][0], 'Halo dari awan');
    assert.equal(h.S.ucapan, 'Halo dari awan');
  } finally { h.mic.matikan(); h.restore(); }
});

test('cloud STT failure falls back to Edge recognition and keeps local path when cloud is inactive', async () => {
  class Recognition { constructor() { this.aborted = false; this.started = 0; } start() { this.started++; } abort() { this.aborted = true; } }
  const catat = [];
  const stt = {
    siap: async () => false,
    pemotong: () => ({masuk() {}, ulang() {}, get menangkap() { return false; }, sejauhIni: () => null}),
    mulaiRekam: async () => { throw new Error('mikrofon sibuk'); },
    tulisUcapan: async () => '',
  };
  const luar = {dipilih: () => true, aktif: () => true, alasan: () => '', transkripsi: async () => 'x'};
  const h = micPalsu({stt, recognition: Recognition, luar});
  try {
    await h.mic.mulai();
    await flush();
    assert.match(h.notes.join('\n'), /STT cloud gagal \(mikrofon sibuk\), pakai pendengaran Edge/);
    assert.ok(h.mic.rec);
  } finally { h.mic.matikan(); h.restore(); }

  const h2 = micPalsu({stt, recognition: Recognition,
    luar: {dipilih: () => true, aktif: () => false, alasan: () => 'Kunci API Groq belum diisi.', transkripsi: async () => 'x'}});
  try {
    await h2.mic.mulai();
    await flush();
    assert.match(h2.notes.join('\n'), /STT cloud tidak aktif: Kunci API Groq belum diisi\.; memakai STT lokal\/Edge/);
    assert.ok(h2.mic.rec);
    assert.ok(h2.mic.rec.started >= 1, 'pendengaran Edge menggantikan cloud yang tidak siap');
    catat.push(...h2.didengar);
  } finally { h2.mic.matikan(); h2.restore(); }
});

test('vision worker exposes stop and rejects detections after stop', async t => {
  const instances = [];
  const lama = globalThis.Worker;
  globalThis.Worker = class {
    constructor() { this.terminated = false; instances.push(this); }
    postMessage(msg) {
      if (msg.muat) queueMicrotask(() => this.onmessage({data: {ok: true}}));
      else queueMicrotask(() => this.onmessage({data: {hasil: {face: [], body: [], hand: [], gesture: [], object: []}}}));
    }
    terminate() { this.terminated = true; }
  };
  t.after(() => { if (lama === undefined) delete globalThis.Worker; else globalThis.Worker = lama; });
  const detektor = await muat();
  assert.equal(instances.length, 1);
  detektor.stop();
  assert.equal(instances[0].terminated, true);
  await assert.rejects(detektor.detect({}), /penglihatan sudah dihentikan/);
});
