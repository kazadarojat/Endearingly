#!/usr/bin/env node
// Uji ketahanan M1: sesi campuran dengan backend SQLite nyata, pengukuran heap setelah pemanasan,
// dan verifikasi memori setelah backend dimulai ulang. Default 8 jam (perangkat acuan).
import {spawn, spawnSync} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {mkdtempSync, rmSync} from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {isDeepStrictEqual} from 'node:util';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SECRET = 'sk-soak-rahasia-jangan-bocor-1234567890';

function parseArgs(argv) {
  const o = {minutes: 480, seconds: null, warmup: null, sample: 30, tickMs: 1000, timeoutMs: 15000,
    maxGrowthMb: 24, keep: false, db: null, python: process.env.RINGLY_PYTHON || process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3'), help: false};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') { o.help = true; continue; }
    if (a === '--keep') { o.keep = true; continue; }
    const val = () => {
      if (i + 1 >= argv.length) throw new Error('Nilai untuk ' + a + ' tidak ada');
      return argv[++i];
    };
    if (a === '--minutes') o.minutes = Number(val());
    else if (a === '--seconds') o.seconds = Number(val());
    else if (a === '--warmup') o.warmup = Number(val());
    else if (a === '--sample') o.sample = Number(val());
    else if (a === '--tick-ms') o.tickMs = Number(val());
    else if (a === '--timeout-ms') o.timeoutMs = Number(val());
    else if (a === '--max-growth-mb') o.maxGrowthMb = Number(val());
    else if (a === '--db') o.db = val();
    else if (a === '--python') o.python = val();
    else throw new Error('Argumen tidak dikenal: ' + a);
  }
  for (const [name, v] of [['minutes', o.minutes], ['sample', o.sample], ['tick-ms', o.tickMs], ['timeout-ms', o.timeoutMs], ['max-growth-mb', o.maxGrowthMb]]) {
    if (!(v > 0)) throw new Error('--' + name + ' harus > 0');
  }
  if (o.seconds !== null && !(o.seconds > 0)) throw new Error('--seconds harus > 0');
  if (o.warmup !== null && !(o.warmup >= 0)) throw new Error('--warmup harus >= 0');
  return o;
}

const opts = parseArgs(process.argv.slice(2));
if (opts.help) {
  console.log(`Pemakaian: node tests/soak/run.mjs [opsi]
  --seconds N         durasi uji (mengalahkan --minutes)
  --minutes N         durasi uji, default 480 (8 jam)
  --warmup N          detik pemanasan sebelum mengukur heap, default min(60, 10% durasi)
  --sample N          interval sampel heap dalam detik, default 30
  --tick-ms N         jeda target antarsiklus, default 1000
  --timeout-ms N      batas satu tugas sebelum dianggap menggantung, default 15000
  --max-growth-mb N   batas pertumbuhan heap berkelanjutan setelah pemanasan, default 24
  --db PATH           lokasi SQLite uji (default: direktori sementara)
  --keep              pertahankan direktori sementara untuk inspeksi
  --python PATH       eksekutif Python (default: RINGLY_PYTHON/PYTHON/python)`);
  process.exit(0);
}
if (typeof globalThis.gc !== 'function' && !process.env.RINGLY_SOAK_REEXEC) {
  const r = spawnSync(process.execPath, ['--expose-gc', fileURLToPath(import.meta.url), ...process.argv.slice(2)], {
    stdio: 'inherit',
    env: {...process.env, RINGLY_SOAK_REEXEC: '1', ELECTRON_RUN_AS_NODE: process.env.ELECTRON_RUN_AS_NODE ?? '1'},
    windowsHide: true,
  });
  process.exit(r.status ?? 1);
}

const durationSeconds = opts.seconds ?? opts.minutes * 60;
const warmupSeconds = opts.warmup ?? Math.min(60, Math.max(0, durationSeconds * 0.1));
if (warmupSeconds >= durationSeconds) throw new Error('--warmup harus lebih pendek dari durasi uji');
const tempDir = opts.db ? null : mkdtempSync(path.join(os.tmpdir(), 'ringly-soak-'));
const dbPath = opts.db || path.join(tempDir, 'ringly.sqlite3');
const token = randomBytes(16).toString('hex');
const asliFetch = globalThis.fetch.bind(globalThis);

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const flush = () => new Promise(resolve => setImmediate(resolve));
function check(cond, message) { if (!cond) throw new Error(message); }
async function withTimeout(promise, ms, label) {
  let timer;
  const habis = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const e = new Error('Tugas menggantung: ' + label);
      e.kode = 'HANG';
      reject(e);
    }, ms);
  });
  try { return await Promise.race([promise, habis]); } finally { clearTimeout(timer); }
}

function streamPalsu() {
  const track = {stopped: false, stop() { this.stopped = true; }};
  return {track, getTracks: () => [track]};
}

function pilihPort() {
  return withTimeout(new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const {port} = srv.address();
      srv.close(err => err ? reject(err) : resolve(port));
    });
  }), 5000, 'pilih port lokal');
}

let child = null, baseUrl = '', childExited = true, childExitInfo = null, stopping = false;
let backendStderr = '';
let port = 0;

async function startBackend() {
  port = await pilihPort();
  baseUrl = `http://127.0.0.1:${port}/api/local`;
  childExited = false;
  childExitInfo = null;
  stopping = false;
  const c = spawn(opts.python, [path.join(root, 'lokal.py'), '--port', String(port), '--db', dbPath], {
    env: {...process.env, RINGLY_LOCAL_TOKEN: token},
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  child = c;
  c.stdout.on('data', chunk => { backendStderr = (backendStderr + String(chunk)).slice(-4000); });
  c.stderr.on('data', chunk => { backendStderr = (backendStderr + String(chunk)).slice(-4000); });
  c.once('exit', (code, signal) => {
    childExited = true;
    childExitInfo = {code, signal};
    if (c === child) child = null;
    if (!stopping) runtimeErrors.push('Backend lokal keluar tak terduga: code=' + code + ' signal=' + signal);
  });
  const batas = Date.now() + 10000;
  let terakhir;
  while (Date.now() < batas) {
    if (childExited) throw new Error('Backend lokal gagal mulai: ' + JSON.stringify(childExitInfo) + ' ' + backendStderr.slice(-500));
    try {
      const r = await asliFetch(baseUrl, {method: 'POST',
        headers: {'content-type': 'application/json', 'X-Ringly-Local': '1', 'X-Ringly-Token': token},
        body: JSON.stringify({op: 'state', args: {}}), signal: AbortSignal.timeout(1500)});
      if (r.ok) return;
      terakhir = new Error('HTTP ' + r.status);
    } catch (e) { terakhir = e; }
    await sleep(60);
  }
  throw new Error('Backend lokal tidak siap dalam 10 dtk: ' + (terakhir?.message || backendStderr.slice(-500)));
}

async function stopBackend() {
  const c = child;
  child = null;
  if (!c || childExited) return;
  stopping = true;
  const keluar = new Promise(resolve => {
    if (childExited) return resolve();
    c.once('exit', resolve);
  });
  try { c.kill(); } catch {}
  const selesai = await Promise.race([keluar.then(() => true), sleep(3000).then(() => false)]);
  if (!selesai) {
    try { c.kill('SIGKILL'); } catch {}
    await Promise.race([keluar, sleep(1000)]);
  }
  stopping = false;
}

function pasangLingkunganBrowser() {
  const storage = new Map();
  globalThis.localStorage = {
    getItem: k => storage.has(String(k)) ? storage.get(String(k)) : null,
    setItem: (k, v) => storage.set(String(k), String(v)),
    removeItem: k => storage.delete(String(k)),
    clear: () => storage.clear(),
  };
  globalThis.fetch = async (url, options = {}) => {
    const s = String(url);
    if (s === '/api/local') {
      const headers = {...(options.headers || {}), 'X-Ringly-Token': token};
      return asliFetch(baseUrl, {...options, headers});
    }
    if (s.startsWith('http://localhost:11434/')) throw new Error('Ollama dimatikan saat soak');
    return asliFetch(url, options);
  };
  if (!globalThis.DOMPoint) globalThis.DOMPoint = class { constructor(x = 0, y = 0) { this.x = x; this.y = y; } };
  const media = {
    async getUserMedia(constraints) {
      if (constraints && constraints.video) {
        media.videoRequests++;
        media.lastVideo = streamPalsu();
        return media.lastVideo;
      }
      media.audioRequests++;
      media.lastAudio = streamPalsu();
      return media.lastAudio;
    },
    videoRequests: 0, audioRequests: 0, lastVideo: null, lastAudio: null,
  };
  Object.defineProperty(globalThis, 'navigator', {value: {mediaDevices: media}, configurable: true});
  return media;
}

const runtimeErrors = [];
let countersRef = null;
const ringkasCounters = c => c ? ({...c, recentNotes: undefined, lastNote: undefined, lastAssistant: undefined, memoryStatus: undefined}) : {};
process.on('uncaughtException', err => { if (runtimeErrors.length < 10) runtimeErrors.push('uncaught: ' + (err?.stack || err)); });
process.on('unhandledRejection', err => { if (runtimeErrors.length < 10) runtimeErrors.push('unhandled: ' + (err?.stack || err)); });

const summary = {
  ok: false,
  durationSeconds,
  warmupSeconds,
  tickMs: opts.tickMs,
  iterations: 0,
  scenarios: {},
  counters: {},
  memory: null,
  restart: null,
  errors: [],
};

async function main() {
  const media = pasangLingkunganBrowser();
  await startBackend();

  const keb = await import(pathToFileURL(path.join(root, 'kebijakan.js')).href);
  let ingatan = await import(pathToFileURL(path.join(root, 'ingatan.js')).href);
  const perasaan = await import(pathToFileURL(path.join(root, 'perasaan.js')).href);
  const {buatPercakapan} = await import(pathToFileURL(path.join(root, 'percakapan.js')).href);
  const {buatKamera, buatMikrofon} = await import(pathToFileURL(path.join(root, 'indera.js')).href);
  const {buatKaomoji, muatChibi} = await import(pathToFileURL(path.join(root, 'tampilan.js')).href);

  keb.muatUlang();
  keb.ubah({...keb.BAWAAN});
  await ingatan.muat();
  check(ingatan.siap(), 'ingatan tidak siap setelah muat');
  localStorage.setItem('otak1', JSON.stringify({penyedia: 'openai', kunci: SECRET, model: 'uji', alamat: '', gambar: false}));
  await ingatan.tambahFakta('Suka kopi');
  await ingatan.persona('Ringly', 'hangat, perhatian');
  await ingatan.preferensi('gaya', 'hangat');
  await ingatan.aktivitas('sesi', 'Uji ketahanan dimulai');
  await ingatan.simpanEmosi(perasaan.awal());
  let rasa = ingatan.keadaan().emosi;
  let expectedEmotion = structuredClone(rasa);
  let expectedPref = 'hangat';
  const expected = {fact: 'Suka kopi', persona: {nama: 'Ringly', sifat: 'hangat, perhatian'}, lastPersisted: null};

  const counters = {
    notesCount: 0, noteSeq: 0, recentNotes: [], lastNote: '', lastAssistant: '', memoryStatus: '',
    cloudCalls: 0, localFallback: 0, agentCalls: 0, speaks: 0, ucaps: 0, queuePushed: 0, queueClosed: 0,
    queueCanceled: 0, saves: {user: 0, assistant: 0}, factsAdded: 0, emotionWrites: 0, profileReads: 0,
    tempTurns: 0, errorSurfaced: 0, recoveries: 0, permissionDeniedWrites: 0, cameraFrames: 0,
    cameraObservations: 0, chibiFrames: 0, renderFrames: 0, detectorStops: 0, secretLeaks: 0,
  };
  countersRef = counters;
  function catatNote(teks) {
    const s = String(teks ?? '');
    if (s.includes(SECRET)) counters.secretLeaks++;
    counters.notesCount++;
    counters.noteSeq++;
    counters.lastNote = s;
    counters.recentNotes.push({seq: counters.noteSeq, text: s});
    if (counters.recentNotes.length > 100) counters.recentNotes.shift();
  }
  const markNotes = () => counters.noteSeq;
  const notesSince = mark => counters.recentNotes.filter(n => n.seq > mark).map(n => n.text);
  function memoSstatus(teks) {
    const s = String(teks ?? '');
    if (s.includes(SECRET)) counters.secretLeaks++;
    counters.memoryStatus = s;
  }

  const S = {awake: true, listening: false, capturing: false, transcribing: false, talking: false, busy: false,
    loading: false, history: [], model: null, kameraDiCloud: null};
  const M = {mulaiRespon: 0};
  const nodes = new Map();
  const $ = id => {
    if (!nodes.has(id)) nodes.set(id, {textContent: '', hidden: false, className: '', value: '', style: {}});
    return nodes.get(id);
  };
  const video = {srcObject: null, readyState: 4, videoWidth: 640, videoHeight: 480, async play() {}};
  const kanvas = {getContext: () => ({drawImage() {}}), toDataURL: () => 'data:image/jpeg;base64,QQ=='};
  let turn = 0;
  let cfg = {gambar: false};
  const provider = {mode: 'ok', nextText: null, ingat: [], pending: null};
  const agentUji = {mode: 'ok', async jalankan() {
    counters.agentCalls++;
    if (agentUji.mode === 'fail') throw new Error('agent uji gagal');
    return {teks: 'Tindakan selesai.', emosi: null};
  }, konteksGabungan: k => k};
  const otakUji = {
    siap: () => true,
    async jawab(c, opsi) {
      counters.cloudCalls++;
      if (provider.mode === 'fail') throw new Error('provider uji gagal');
      if (provider.mode === 'slow') {
        return new Promise(resolve => {
          provider.pending = {resolve, opsi};
          opsi.signal?.addEventListener('abort', () => { provider.aborted = (provider.aborted || 0) + 1; });
        });
      }
      const teks = provider.nextText || 'Halo dari cloud.';
      opsi.onTeks?.(teks, teks, 'senang');
      return {teks, emosi: 'senang', ingat: provider.ingat};
    },
  };
  const ingatanProxy = {};
  for (const k of Object.keys(ingatan)) {
    ingatanProxy[k] = typeof ingatan[k] === 'function' ? ingatan[k].bind(ingatan) : ingatan[k];
  }
  for (const k of ['muat', 'siap', 'keadaan', 'fakta', 'jumlah', 'riwayat', 'konteks', 'lokal', 'cari', 'bersihkan', 'impor', 'ekspor', 'hapusFakta', 'pengalaman', 'aktivitas', 'izin', 'resetEmosi', 'persona', 'preferensi']) {
    if (typeof ingatan[k] === 'function') ingatanProxy[k] = (...a) => ingatan[k](...a);
  }
  ingatanProxy.catatPesan = async (role, content) => {
    const r = await ingatan.catatPesan(role, content);
    counters.saves[role]++;
    expected.lastPersisted = {role, content};
    return r;
  };
  ingatanProxy.tambahFakta = async teks => {
    const r = await ingatan.tambahFakta(teks);
    if (r) counters.factsAdded++;
    return r;
  };
  ingatanProxy.simpanEmosi = async data => {
    const r = await ingatan.simpanEmosi(data);
    counters.emotionWrites++;
    return r;
  };
  ingatanProxy.profil = async () => {
    counters.profileReads++;
    return ingatan.profil();
  };

  function antreanTeks() {
    return {
      iterator: () => ({}),
      dorong: () => { counters.queuePushed++; },
      tutup: () => { counters.queueClosed++; },
      batal: () => { counters.queueCanceled++; },
    };
  }
  let profilPengguna = null;
  const env = {
    S, M, $,
    note: catatNote,
    say: () => { counters.speaks++; },
    feel: () => null,
    setEmo: () => {},
    tunda: async () => {},
    speak: async () => { counters.speaks++; },
    listen: () => {},
    ubahRasa: async teks => {
      rasa = perasaan.ubah(rasa, teks);
      if (keb.boleh('simpan') && ingatan.siap()) {
        await ingatanProxy.simpanEmosi(rasa);
        expectedEmotion = structuredClone(rasa);
      }
    },
    simpleReply: () => { counters.localFallback++; return 'Halo, aku menemanimu.'; },
    suasanaOtak: () => ['senang', 'sedih'],
    konteksOtak: () => JSON.stringify(perasaan.konteks(rasa)),
    konteksMultimodal: () => ({
      kamera: {aktif: false, ringkasan: 'kamera tidak aktif'},
      suara: {mendengarkan: !!S.listening, menangkap: !!S.capturing, transkripsi: null, waktu: null},
      percakapan: S.history,
      memori: ingatan.keadaan(),
      profil: profilPengguna,
      emosi: perasaan.konteks(rasa),
    }),
    bingkai: () => (keb.periksa('kamera', 'cloud') && cfg?.gambar && S.stream ? 'BASE64' : null),
    bisaCloudKamera: () => keb.periksa('kamera', 'cloud') && !!cfg?.gambar && keb.boleh('kamera'),
    persetujuanTool: async () => false,
    catatRiwayat: async (role, content) => {
      S.history.push({role, content});
      if (S.history.length > 12) S.history = S.history.slice(-12);
      if (role === 'assistant') counters.lastAssistant = content;
      if (ingatan.siap() && keb.boleh('simpan')) {
        try { await ingatanProxy.catatPesan(role, content); }
        catch (e) { memoSstatus('Pesan belum tersimpan: ' + e.message); }
      } else if (ingatan.siap()) {
        counters.tempTurns++;
        memoSstatus('Izin menyimpan lokal mati: obrolan ini hanya sementara.');
      }
    },
    tampilMemori: () => {},
    tampilModelPengguna: () => {},
    memoStatus: memoSstatus,
    micState: () => {},
    mulaiBicara: () => { S.talking = true; },
    selesaiBicara: (emo, mine) => { if (mine === turn) S.talking = false; },
    antreanTeks,
    ucapkan: async () => { counters.ucaps++; },
    potongKalimat: (s, akhir) => [s, ''],
    hentikanSuara: () => {},
    otak: () => otakUji,
    cfg: () => cfg,
    ingatan: () => ingatanProxy,
    agent: () => agentUji,
    perasaan: () => perasaan,
    rasaAktif: () => rasa,
    boleh: (sumber, tujuan) => tujuan === undefined ? keb.boleh(sumber) : keb.periksa(sumber, tujuan),
    siapMemori: () => ingatan.siap(),
    giliran: () => turn,
    giliranBaru: () => ++turn,
    perbaruiProfil: async () => {
      try { profilPengguna = await ingatanProxy.profil(); } catch {}
    },
  };
  const percakapan = buatPercakapan(env);

  const fakeEyes = {
    async muat() {
      return {async detect() { return {face: [], body: [], hand: [], gesture: [], object: []}; },
        stop() { counters.detectorStops++; }};
    },
    gambar() { counters.cameraFrames++; },
    rangkum: () => ({orang: 0, benda: [], gerak: []}),
    kalimat: () => 'Tidak ada orang',
    rinci: () => 'rinci',
  };
  const SC = {awake: true, listening: false, capturing: false, transcribing: false};
  const kamera = buatKamera({video, kanvas, state: SC, boleh: k => keb.boleh(k),
    saatPengamatan: () => { counters.cameraObservations++; },
    saatStatus: t => catatNote(t),
    imporEyes: async () => fakeEyes});
  const sttUji = {
    async siap() { await Promise.resolve(); return true; },
    pemotong: () => ({masuk() {}, ulang() {}, get menangkap() { return false; }, sejauhIni: () => null}),
    async mulaiRekam() {
      const stream = streamPalsu();
      const ctx = {closed: false, async close() { this.closed = true; }};
      const node = {disconnected: false, disconnect() { this.disconnected = true; }};
      sttUji.last = {stream, ctx, node};
      return {stream, ctx, node};
    },
    async tulisUcapan() { return ''; },
  };
  const mikrofon = buatMikrofon({state: SC, el: $, boleh: k => keb.boleh(k), catat: () => {}, dengar: () => {},
    berubah: () => {}, note: catatNote, stt: sttUji, recognition: false, mediaDevices: media});
  const kaomoji = buatKaomoji({
    tidur: {f: ['(－_－) zzZ'], c: '#8899aa', ms: 1000},
    santai: {f: ['(´｡• ᵕ •｡`)'], c: '#ffffff', ms: 1000},
    senang: {f: ['(≧▽≦)'], c: '#ffd166', ms: 900, move: 'pantul'},
    sedih: {f: ['(´；ω；`)'], c: '#99aacc', ms: 1200},
  });
  const chibi = await muatChibi(() => import(pathToFileURL(path.join(root, 'chibi.js')).href));

  function fakeCtx() {
    const grad = {addColorStop() {}};
    const mat = {a: 1, b: 0, c: 0, d: 1, e: 0, f: 0, inverse() { return this; }, transformPoint(p) { return p; }, multiply() { return this; }};
    const target = {
      fillStyle: '', strokeStyle: '', shadowColor: '', shadowBlur: 0, globalAlpha: 1,
      textAlign: '', textBaseline: '', lineJoin: '', lineCap: '', lineWidth: 1, font: '',
      measureText(t) { return {width: String(t).length * 10}; },
      fillText() { counters.renderFrames++; },
      strokeText() { counters.renderFrames++; },
      createRadialGradient() { return grad; },
      createLinearGradient() { return grad; },
      getTransform() { return mat; },
      save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
      beginPath() {}, closePath() {}, fill() {}, stroke() {},
      ellipse() {}, arc() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {}, bezierCurveTo() {},
      rect() {}, clearRect() {}, drawImage() {},
    };
    return new Proxy(target, {
      get(t, p) { if (p in t) return t[p]; return () => {}; },
      set(t, p, v) { t[p] = v; return true; },
    });
  }
  const ctxGambar = fakeCtx();

  function resetScenario() {
    keb.ubah({...keb.BAWAAN});
    cfg = {gambar: false};
    provider.mode = 'ok';
    provider.nextText = null;
    provider.ingat = [];
    provider.pending = null;
    agentUji.mode = 'ok';
    S.stream = null;
    S.kameraDiCloud = null;
    S.busy = false;
    S.talking = false;
    S.loading = false;
    video.readyState = 4;
    video.videoWidth = 640;
    video.videoHeight = 480;
  }

  const scenarios = [
    {name: 'chat-cloud-ok', async run(i) {
      resetScenario();
      provider.ingat = i % 5 === 0 ? ['Fakta uji ' + (i % 5)] : [];
      const before = {cloud: counters.cloudCalls, user: counters.saves.user, asst: counters.saves.assistant};
      await percakapan.hear('Halo sesi ' + i);
      check(!S.busy && !S.talking, 'chat-cloud-ok tidak kembali diam');
      check(counters.cloudCalls === before.cloud + 1, 'provider cloud tidak dipanggil tepat sekali');
      check(counters.saves.user === before.user + 1 && counters.saves.assistant === before.asst + 1, 'giliran cloud tidak tersimpan lengkap');
      check(counters.lastAssistant.includes('Halo dari cloud'), 'balasan cloud tidak tersimpan');
      check(S.history.length <= 12, 'konteks percakapan tumbuh tak terbatas');
    }},
    {name: 'chat-cloud-fail-recover', async run(i) {
      resetScenario();
      provider.mode = 'fail';
      const mark = markNotes();
      await percakapan.hear('Gagal ' + i);
      const notes = notesSince(mark).join('\n');
      check(/Otak API gagal/.test(notes), 'galat provider tidak ditampilkan');
      check(/pakai jawaban lokal/.test(notes), 'pilihan jawaban lokal tidak ditampilkan');
      check(counters.lastAssistant.includes('Halo, aku menemanimu'), 'fallback lokal tidak tersimpan');
      check(!S.busy && !S.talking, 'fallback lokal tidak kembali diam');
      counters.errorSurfaced++;
      provider.mode = 'ok';
      provider.nextText = 'Pulih dari cloud.';
      const beforeCloud = counters.cloudCalls;
      const mark2 = markNotes();
      await percakapan.hear('Pulih ' + i);
      check(counters.cloudCalls === beforeCloud + 1, 'provider tidak dipulihkan setelah galat');
      check(counters.lastAssistant.includes('Pulih dari cloud'), 'balasan pemulihan tidak tersimpan');
      check(!notesSince(mark2).some(n => /gagal/i.test(n)), 'galat masih muncul setelah pemulihan');
      check(!S.busy && !S.talking, 'pemulihan tidak kembali diam');
      counters.recoveries++;
    }},
    {name: 'chat-cloud-denied-local', async run(i) {
      resetScenario();
      keb.ubah({cloudTeks: false});
      const beforeCloud = counters.cloudCalls;
      const before = {user: counters.saves.user, asst: counters.saves.assistant};
      const mark = markNotes();
      await percakapan.hear('Rahasia lokal ' + i);
      check(counters.cloudCalls === beforeCloud, 'provider dipanggil walau izin teks cloud mati');
      check(/Izin kirim teks ke cloud mati/.test(notesSince(mark).join('\n')), 'izin teks cloud mati tidak dilaporkan');
      check(counters.saves.user === before.user + 1 && counters.saves.assistant === before.asst + 1, 'fallback lokal tanpa cloud tidak tersimpan lengkap');
      check(counters.lastAssistant.includes('Halo, aku menemanimu'), 'fallback lokal tanpa cloud tidak dipakai');
      check(!S.busy && !S.talking, 'fallback tanpa cloud tidak kembali diam');
      keb.ubah({cloudTeks: true});
    }},
    {name: 'storage-revoked-recover', async run(i) {
      resetScenario();
      keb.ubah({simpan: false});
      const before = {user: counters.saves.user, asst: counters.saves.assistant};
      const mark = markNotes();
      await percakapan.hear('Sementara ' + i);
      check(counters.saves.user === before.user && counters.saves.assistant === before.asst, 'menulis SQLite saat izin simpan mati');
      check(/Izin menyimpan lokal mati/.test(counters.memoryStatus), 'status obrolan sementara tidak ditampilkan');
      check(S.history.length <= 12 && S.history.at(-1)?.role === 'assistant', 'obrolan sementara tidak tercatat di konteks');
      let ditolak = false;
      try { await ingatan.catatPesan('user', 'Ditolak ' + i); }
      catch (e) { ditolak = e.kode === 'IZIN_SIMPAN'; }
      check(ditolak, 'operasi tulis tidak ditolak dengan IZIN_SIMPAN');
      counters.permissionDeniedWrites++;
      keb.ubah({simpan: true});
      const mark2 = markNotes();
      const pulih = 'Pulih simpan ' + i;
      await ingatanProxy.catatPesan('user', pulih);
      check(ingatan.keadaan().riwayat.at(-1)?.content === pulih, 'tulis lokal gagal setelah izin simpan dipulihkan');
      check(notesSince(mark2).length === 0, 'pemulihan simpan memunculkan galat');
      counters.recoveries++;
    }},
    {name: 'agent-gated-recover', async run(i) {
      resetScenario();
      await ingatan.izin(true, false);
      check(ingatan.keadaan().izin.agent === true, 'izin agent gagal diaktifkan');
      const beforeA = counters.agentCalls;
      keb.ubah({cloudTeks: false});
      let mark = markNotes();
      await percakapan.hear('Agent tanpa cloud ' + i);
      check(counters.agentCalls === beforeA, 'agent berjalan walau teks cloud dimatikan');
      check(/Izin kirim teks ke cloud dimatikan/.test(notesSince(mark).join('\n')), 'galat izin cloud agent tidak ditampilkan');
      check(!S.busy && !S.talking, 'agent terblokir izin tidak kembali diam');
      keb.ubah({cloudTeks: true, simpan: false});
      mark = markNotes();
      await percakapan.hear('Agent tanpa simpan ' + i);
      check(counters.agentCalls === beforeA, 'agent berjalan walau izin simpan mati');
      check(/Mode agent membutuhkan izin menyimpan lokal/.test(notesSince(mark).join('\n')), 'galat izin simpan agent tidak ditampilkan');
      check(!S.busy && !S.talking, 'agent tanpa simpan tidak kembali diam');
      keb.ubah({simpan: true});
      const beforeAsst = counters.saves.assistant;
      await percakapan.hear('Agent jalan ' + i);
      check(counters.agentCalls === beforeA + 1, 'agent tidak berjalan setelah izin dipulihkan');
      check(counters.saves.assistant === beforeAsst + 1 && counters.lastAssistant.includes('Tindakan selesai'), 'hasil agent tidak tersimpan');
      check(!S.busy && !S.talking, 'agent selesai tidak kembali diam');
      counters.recoveries++;
      await ingatan.izin(false, false);
      check(ingatan.keadaan().izin.agent === false, 'izin agent gagal dinonaktifkan');
    }},
    {name: 'sensors-recover', async run() {
      resetScenario();
      const menolak = async (fn, pola, label) => {
        let err = null;
        try { await fn(); } catch (e) { err = e; }
        check(err && pola.test(err.message), label);
      };
      const awalVideo = media.videoRequests;
      const stream = await kamera.mulai();
      check(kamera.aktif && video.srcObject === stream && SC.stream === stream, 'kamera tidak aktif setelah mulai');
      check(media.videoRequests === awalVideo + 1, 'kamera meminta stream lebih dari sekali');
      await kamera.muatPenglihatan();
      check(kamera.detektor && SC.detector === kamera.detektor, 'detektor penglihatan tidak terpasang');
      await sleep(70);
      await kamera.lihat();
      await flush();
      check(SC.sight && counters.cameraObservations > 0, 'penglihatan tidak menghasilkan ringkasan');
      check(counters.cameraFrames > 0, 'loop gambar kamera tidak berjalan');
      kamera.matikan();
      check(!kamera.aktif && stream.track.stopped && video.srcObject === null && SC.stream === null, 'kamera tidak berhenti independen');
      check(SC.detector === null && SC.sight === null, 'penglihatan tidak ikut dibersihkan saat kamera berhenti');

      keb.ubah({kamera: false});
      const tetapVideo = media.videoRequests;
      await menolak(() => kamera.mulai(), /Izin kamera dimatikan/, 'kamera tetap mengambil data saat izin mati');
      await menolak(() => kamera.muatPenglihatan(), /Izin kamera dimatikan/, 'penglihatan tetap dimuat saat izin kamera mati');
      check(media.videoRequests === tetapVideo, 'getUserMedia dipanggil saat izin kamera mati');
      keb.ubah({kamera: true});
      const pulihStream = await kamera.mulai();
      check(kamera.aktif && pulihStream.track.stopped === false, 'kamera tidak pulih setelah izin dipulihkan');
      pulihStream.track.stop();
      kamera.matikan();
      counters.recoveries++;

      const awalAudio = media.audioRequests;
      await mikrofon.mulai();
      check(mikrofon.aktif && SC.listening === false, 'mikrofon lokal tidak aktif');
      const sMic = sttUji.last;
      mikrofon.matikan();
      check(!mikrofon.aktif && sMic.stream.track.stopped && sMic.node.disconnected && sMic.ctx.closed, 'mikrofon tidak melepas sumber daya saat berhenti');
      check(SC.listening === false && SC.capturing === false && SC.transcribing === false, 'status mikrofon tidak direset');

      keb.ubah({mikrofon: false});
      const tetapAudio = media.audioRequests;
      await mikrofon.mulai();
      check(SC.micError === 'izin' && !mikrofon.aktif, 'mikrofon tetap aktif saat izin mati');
      check(media.audioRequests === tetapAudio, 'mikrofon meminta stream saat izin mati');
      check($('micstate').textContent.includes('Mikrofon dimatikan oleh izin'), 'status mikrofon izin mati tidak tampil');
      keb.ubah({mikrofon: true});
      await mikrofon.mulai();
      check(mikrofon.aktif, 'mikrofon tidak pulih setelah izin dipulihkan');
      mikrofon.matikan();
      counters.recoveries++;
    }},
    {name: 'revoke-inflight-camera', async run(i) {
      resetScenario();
      keb.ubah({cloudKamera: true});
      cfg = {gambar: true};
      S.stream = {palsu: true};
      provider.mode = 'slow';
      const before = {user: counters.saves.user, asst: counters.saves.assistant};
      const mark = markNotes();
      const pending = percakapan.hear('Lihat kamera ' + i);
      for (let n = 0; n < 600 && !(S.busy && S.kameraDiCloud && provider.pending); n++) await sleep(10);
      check(S.busy && S.kameraDiCloud && provider.pending, 'permintaan kamera cloud tidak mulai');
      keb.ubah({cloudKamera: false});
      if (S.busy && S.kameraDiCloud) percakapan.hentikan();
      check(S.kameraDiCloud === null, 'penanda kamera cloud tidak dibersihkan saat izin dicabut');
      check(!S.busy && !S.talking, 'permintaan kamera cloud tidak dihentikan saat izin dicabut');
      const tertunda = provider.pending;
      provider.pending = null;
      tertunda.resolve({teks: 'Jawaban kamera terlambat.', emosi: null, ingat: []});
      await pending;
      await flush();
      check(counters.saves.user === before.user + 1, 'giliran pengguna saat permintaan berjalan hilang');
      check(counters.saves.assistant === before.asst, 'jawaban terlambat tetap disimpan setelah izin dicabut');
      check(/Dihentikan/.test(notesSince(mark).join('\n')), 'pemberitahuan penghentian tidak tampil');
      check(!S.busy && !S.talking, 'status setelah jawaban terlambat tidak diam');
      counters.errorSurfaced++;

      provider.mode = 'ok';
      provider.nextText = 'Kamera aman kembali.';
      S.stream = null;
      cfg = {gambar: false};
      keb.ubah({cloudKamera: true});
      await percakapan.hear('Pulih kamera ' + i);
      check(counters.lastAssistant.includes('Kamera aman kembali'), 'percakapan tidak pulih setelah izin kamera dipulihkan');
      check(!S.busy && !S.talking, 'pemulihan kamera tidak kembali diam');
      counters.recoveries++;
    }},
    {name: 'memory-export', async run(i) {
      resetScenario();
      await ingatan.tambahFakta('Fakta uji ' + (i % 5));
      await ingatan.pengalaman('Ringkasan sesi ' + (i % 10));
      await ingatan.aktivitas('sesi', 'Aktivitas ' + (i % 20));
      const cari = await ingatan.cari('Fakta');
      check(Array.isArray(cari.fakta), 'pencarian memori tidak mengembalikan daftar');
      const pref = 'hangat-' + (i % 3);
      await ingatan.preferensi('gaya', pref);
      expectedPref = pref;
      const teks = await ingatan.ekspor();
      check(!teks.includes(SECRET), 'API key bocor di ekspor memori');
      check(!teks.includes('"otak1"'), 'konfigurasi otak lokal bocor di ekspor');
      const parsed = JSON.parse(teks);
      check(parsed.jenis === 'ringly-memori', 'jenis ekspor salah');
      check(!('izin' in parsed) && !('tugas' in parsed), 'ekspor memuat izin atau tugas');
      check(ingatan.keadaan().fakta.includes(expected.fact), 'fakta dasar hilang dari memori');
      check(counters.secretLeaks === 0, 'API key muncul di log atau status');
    }},
    {name: 'renderer-frames', async run(i) {
      resetScenario();
      const moods = ['santai', 'senang', 'tidur', 'sedih'];
      const before = counters.renderFrames;
      kaomoji.gambar(ctxGambar, 480, 360, {mood: moods[i % moods.length], t: i * 23});
      kaomoji.gambar(ctxGambar, 480, 360, {mood: moods[(i + 1) % moods.length], t: i * 23 + 140});
      const hit = kaomoji.kena(240, 180, 480, 360);
      check(hit && hit.zona, 'hit test kaomoji gagal');
      kaomoji.pegang(hit, 240, 180);
      kaomoji.lepas();
      chibi.gambar(ctxGambar, 480, 360, {mood: moods[i % moods.length], t: i * 19, gaya: {}});
      counters.chibiFrames++;
      check(counters.renderFrames > before, 'renderer tidak menggambar apa pun');
      if (i % 11 === 0) { kaomoji.hentikan(); chibi.hentikan(); }
    }},
  ];

  const mulai = Date.now();
  const durMs = durationSeconds * 1000;
  const warmupMs = warmupSeconds * 1000;
  const sampleMs = opts.sample * 1000;
  const heapSamples = [];
  let nextSample = warmupMs;
  const catatHeap = elapsed => {
    if (typeof globalThis.gc === 'function') { globalThis.gc(); globalThis.gc(); }
    heapSamples.push({t: elapsed / 1000, heap: process.memoryUsage().heapUsed});
  };
  const cekRuntime = () => { if (runtimeErrors.length) throw new Error(runtimeErrors[0]); };

  let iter = 0;
  while (true) {
    const elapsed = Date.now() - mulai;
    if (elapsed >= durMs) break;
    cekRuntime();
    const sc = scenarios[iter % scenarios.length];
    const t0 = Date.now();
    await withTimeout(Promise.resolve().then(() => sc.run(iter)), opts.timeoutMs, sc.name + ' #' + iter);
    summary.iterations++;
    summary.scenarios[sc.name] = (summary.scenarios[sc.name] || 0) + 1;
    iter++;
    const kini = Date.now() - mulai;
    if (kini >= warmupMs && (heapSamples.length === 0 || kini >= nextSample)) {
      catatHeap(kini);
      while (nextSample <= kini) nextSample += sampleMs;
    }
    const sisa = durMs - (Date.now() - mulai);
    if (sisa > 0) {
      const jeda = Math.max(0, opts.tickMs - (Date.now() - t0));
      await sleep(Math.min(jeda, sisa));
    }
  }
  const elapsedAkhir = Date.now() - mulai;
  if (elapsedAkhir >= warmupMs) {
    if (!heapSamples.length) catatHeap(elapsedAkhir);
    else if (heapSamples.length === 1) catatHeap(Math.max(elapsedAkhir, heapSamples[0].t * 1000 + 1));
    else if (elapsedAkhir - heapSamples.at(-1).t * 1000 > 50) catatHeap(elapsedAkhir);
  }
  check(heapSamples.length >= 2, 'sampel heap setelah pemanasan kurang dari dua');

  const hs = heapSamples;
  const meanT = hs.reduce((a, s) => a + s.t, 0) / hs.length;
  const meanH = hs.reduce((a, s) => a + s.heap, 0) / hs.length;
  let num = 0, den = 0;
  for (const s of hs) { num += (s.t - meanT) * (s.heap - meanH); den += (s.t - meanT) ** 2; }
  const slope = den ? num / den : 0;
  const span = Math.max(0.001, hs.at(-1).t - hs[0].t);
  const netGrowth = hs.at(-1).heap - hs[0].heap;
  const trendGrowth = slope > 0 ? slope * span : 0;
  const peak = Math.max(...hs.map(s => s.heap));
  const trough = Math.min(...hs.map(s => s.heap));
  const maxGrowth = opts.maxGrowthMb * 1024 * 1024;
  summary.memory = {
    warmupSeconds,
    samples: hs.length,
    postSeconds: Number(span.toFixed(2)),
    firstHeapMB: Number((hs[0].heap / 1048576).toFixed(2)),
    lastHeapMB: Number((hs.at(-1).heap / 1048576).toFixed(2)),
    peakHeapMB: Number((peak / 1048576).toFixed(2)),
    troughHeapMB: Number((trough / 1048576).toFixed(2)),
    netGrowthMB: Number((netGrowth / 1048576).toFixed(3)),
    trendGrowthMB: Number((trendGrowth / 1048576).toFixed(3)),
    slopeMBPerHour: Number((slope * 3600 / 1048576).toFixed(3)),
    maxGrowthMB: opts.maxGrowthMb,
  };
  check(netGrowth <= maxGrowth, 'pertumbuhan heap bersih melebihi batas: ' + summary.memory.netGrowthMB + ' MB');
  check(trendGrowth <= maxGrowth, 'tren pertumbuhan heap berkelanjutan melebihi batas: ' + summary.memory.trendGrowthMB + ' MB');
  check(counters.secretLeaks === 0, 'API key muncul di log atau status');
  check(counters.errorSurfaced > 0 && counters.recoveries > 0, 'skenario galat/pemulihan tidak pernah berjalan');

  summary.counters = ringkasCounters(counters);
  check(expected.lastPersisted, 'tidak ada pesan yang tersimpan sebelum restart');

  // Restart backend pada DB yang sama lalu muat modul ingatan yang benar-benar baru.
  await withTimeout(stopBackend(), 8000, 'stop backend sebelum restart');
  await withTimeout(startBackend(), 12000, 'start ulang backend');
  const fresh = await import(pathToFileURL(path.join(root, 'ingatan.js')).href + '?restart=' + Date.now());
  await withTimeout(fresh.muat(), opts.timeoutMs, 'muat ulang ingatan setelah restart');
  const state = fresh.keadaan();
  const restart = {};
  const verify = (name, cond, detail) => {
    restart[name] = !!cond;
    check(cond, 'verifikasi restart gagal: ' + name + (detail ? ' (' + detail + ')' : ''));
  };
  verify('siap', fresh.siap());
  verify('faktaDasar', state.fakta.includes(expected.fact));
  verify('faktaUji', state.fakta.some(f => /^Fakta uji /.test(f)));
  verify('preferensi', state.preferensi.gaya === expectedPref, JSON.stringify(state.preferensi));
  verify('persona', isDeepStrictEqual(state.persona, expected.persona), JSON.stringify(state.persona));
  verify('emosi', isDeepStrictEqual(state.emosi, expectedEmotion), 'emosi tersimpan berbeda');
  const last = state.riwayat.at(-1);
  verify('pesanTerakhir', last && last.role === expected.lastPersisted.role && last.content === expected.lastPersisted.content,
    JSON.stringify(last));
  verify('riwayatTerbatas', state.riwayat.length <= 1000);
  verify('aktivitasTerbatas', state.aktivitas.length <= 500);
  verify('pengalamanTerbatas', state.pengalaman.length <= 30);
  const bukanRahasia = !JSON.stringify(state).includes(SECRET);
  verify('tanpaApiKey', bukanRahasia);
  const ekspor = await fresh.ekspor();
  const parsedEkspor = JSON.parse(ekspor);
  verify('eksporTanpaApiKey', !ekspor.includes(SECRET));
  verify('eksporTanpaIzinTugas', !('izin' in parsedEkspor) && !('tugas' in parsedEkspor));
  const baru = 'Tulis setelah restart ' + Date.now();
  await fresh.catatPesan('user', baru);
  verify('tulisSetelahRestart', fresh.keadaan().riwayat.at(-1)?.content === baru);
  summary.restart = restart;

  summary.ok = true;
  return 0;
}

let exitCode = 1;
try {
  exitCode = await main();
} catch (err) {
  summary.ok = false;
  summary.errors.push({message: err?.message || String(err), stack: opts.keep ? err?.stack : undefined});
  if (countersRef) summary.counters = ringkasCounters(countersRef);
  if (summary.restart === null) summary.restart = {ok: false};
  if (child && !childExited) {
    summary.errorBackendTail = backendStderr.slice(-500) || undefined;
  }
  exitCode = 1;
} finally {
  try { await withTimeout(stopBackend(), 8000, 'cleanup backend'); } catch (e) { summary.errors.push({message: 'cleanup: ' + e.message}); exitCode = 1; }
  if (tempDir && !opts.keep) {
    try { rmSync(tempDir, {recursive: true, force: true}); } catch {}
  } else if (tempDir && opts.keep) {
    summary.db = dbPath;
  }
}
console.log(JSON.stringify(summary, null, 2));
process.exit(exitCode);
