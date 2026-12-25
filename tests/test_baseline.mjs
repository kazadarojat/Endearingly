import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as perasaan from '../perasaan.js';
import {jawab} from '../otak.js';
import {pemotong, tulisUcapan} from '../stt.js';
import {buatMikrofon} from '../indera.js';
import {buatPercakapan} from '../percakapan.js';
import * as pengamatan from '../pengamatan.js';
import * as pendamping from '../pendamping.js';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
function section(start, end) {
  const from = html.indexOf(start), to = html.indexOf(end, from);
  assert.ok(from >= 0 && to > from, 'UI section must exist');
  return html.slice(from, to);
}

function runtime() {
  const element = () => ({value: '', textContent: '', hidden: false, className: '', children: [],
    scrollHeight: 0, scrollTop: 0, clientHeight: 0,
    getContext() { return {drawImage() {}}; },
    toDataURL() { return 'data:image/jpeg;base64,QQ=='; },
    append(...children) { this.children.push(...children); },
    replaceChildren(...children) { this.children = children; },
    focus() { this.focused = true; }});
  const nodes = new Map();
  const saved = [], played = [], speech = [];
  const state = {izin: {agent: false, proaktif: false}, persona: {nama: 'Ringly', sifat: 'hangat'}, emosi: perasaan.awal(),
    izinData: {kamera: true, mikrofon: true, simpan: true, cloudTeks: true, cloudKamera: false, kenali: false}};
  const sandbox = {
    S: {awake: false, talking: false, busy: false, history: [], model: null, rec: null},
    M: {mulaiRespon: 0}, perasaan, rasa: state.emosi, rasaAktif: state.emosi,
    memoriSiap: true, profilPengguna: null, cfg: null, otak: null, agent: null, penghenti: null,
    AbortController, AbortSignal, performance, setTimeout, clearTimeout,
    $: id => {
      if (!nodes.has(id)) nodes.set(id, element());
      return nodes.get(id);
    },
    note: text => { sandbox.status = text; },
    say: text => { sandbox.reply = text; },
    feel: () => null, setEmo: () => {}, stopAudio: () => {}, micState: () => {},
    tampilMemori: () => {}, tampilModelPengguna: () => {}, memoStatus: text => { sandbox.memoryStatus = text; },
    ubahRasa: async text => { sandbox.rasa = perasaan.ubah(sandbox.rasa, text); state.emosi = sandbox.rasa; },
    konteksOtak: () => '{}', suasanaOtak: () => ['senang'],
    konteksMultimodal: () => ({}), bingkai: () => null, persetujuanTool: async () => false,
    simpleReply: () => 'Halo, aku menemanimu.',
    tunda: async () => {}, voicesReady: async () => {}, bestVoice: () => null,
    bersihUcap: text => text.replace(/[^\p{Script=Latin}0-9\s.,!?:;'%-]/gu, '').replace(/\s+/g, ' ').trim(),
    NADA_SUASANA: {},
    loadSupertonic: async () => ({synth: async text => ({blob: text, rate: 1})}),
    playBlob: async text => { played.push(text); },
    SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } },
    speechSynthesis: {cancel: () => {}, speak: utterance => { speech.push(utterance.text); queueMicrotask(() => utterance.onend()); }},
    window: {}, catat: () => {}, startMeter: () => {},
    video: {}, mata: null, navigator: {mediaDevices: {getUserMedia: async () => { throw new Error('Permission denied'); }}},
    document: {body: {classList: {add: () => {}}}, createElement: element},
    startHearing: async () => {}, findModel: async () => null, tampilOtakAktif: () => {},
    loadDetector: async () => { throw new Error('Detector must not load without camera'); },
    jedaTerakhir: 0, proaktifTerakhir: 0,
    ingatan: {siap: () => true, keadaan: () => structuredClone(state),
      catatPesan: async (role, content) => { saved.push({role, content}); },
      tambahFakta: async text => { sandbox.fact = text; return true; },
      profil: async () => ({interaksi: saved.filter(row => row.role === 'user').length}),
      aktivitas: async () => {}},
    fetch: async () => { throw new TypeError('network unavailable'); },
    fakeKebijakan: {
      boleh: k => !!state.izinData[k],
      periksa: (sumber, tujuan) => {
        if (tujuan === 'simpan') return state.izinData.simpan;
        if (tujuan === 'ambil') return sumber === 'kamera' ? state.izinData.kamera : sumber === 'mikrofon' ? state.izinData.mikrofon : sumber === 'teks';
        if (tujuan === 'cloud') return sumber === 'kamera' ? state.izinData.kamera && state.izinData.cloudKamera
          : sumber === 'teks' ? state.izinData.cloudTeks : sumber === 'mikrofon' ? state.izinData.mikrofon && state.izinData.cloudTeks : false;
        return false;
      },
      ubah(perubahan) { Object.assign(state.izinData, perubahan); },
      semua: () => ({...state.izinData})},
    fakeKamera: {modul: null, detektor: null, matikan() {},
      mulai: async () => { throw new Error('Permission denied'); },
      muatPenglihatan: async () => { throw new Error('Detector must not load without camera'); }},
    fakeMikrofon: {setupRecognition: () => false, lanjutDengar() {}, jedaBicara() {}, matikan() {},
      mulai: async () => {}},
    buatPercakapan, __pengamatan: pengamatan, __pendamping: pendamping,
  };
  sandbox.$('svoice').value = 'F1';
  for (const id of ['spd', 'pit', 'vol']) sandbox.$(id).value = '1';
  const context = vm.createContext(sandbox);
  for (const source of [
    section('function potongKalimat(', '// keras-lembut suara yang sedang diputar'),
    section('let turn = 0;', '// STT lokal (Qwen3-ASR)'),
    section('let riwayatChat =', '// ---- otak API luar'),
    section('function bingkai(', '// orkestrasi percakapan'),
    section('function hentikan(', '/* ---------- penglihatan ---------- */'),
    section('function kirimPesan(', "$('full').onclick ="),
    section('async function openCamera(', 'let mata = null'),
    section("$('start').onclick =", '// sekali saja:'),
  ]) vm.runInContext(source, context);
  vm.runInContext('kebijakan = fakeKebijakan; kamera = fakeKamera; mikrofon = fakeMikrofon; modulPengamatan = __pengamatan; pendamping = __pendamping; S.aktivitas = pendamping.aktivitasAwal();', context);
  vm.runInContext(`percakapan = buatPercakapan({
    S, M, $, note, say, feel, setEmo, tunda, speak, listen, ubahRasa, simpleReply,
    suasanaOtak, konteksMultimodal, konteksOtak, bingkai, bisaCloudKamera, persetujuanTool,
    catatRiwayat, tampilMemori, tampilModelPengguna, memoStatus, micState,
    mulaiBicara, selesaiBicara, antreanTeks, ucapkan, potongKalimat,
    hentikanSuara: () => { speechSynthesis.cancel(); stopAudio(); },
    otak: () => otak, cfg: () => cfg, ingatan: () => ingatan, agent: () => agent,
    perasaan: () => perasaan, rasaAktif: () => rasaAktif, boleh,
    siapMemori: () => memoriSiap,
    giliran: () => turn, giliranBaru: () => ++turn,
    perbaruiProfil: async () => { if (ingatan?.siap()) profilPengguna = await ingatan.profil().catch(() => profilPengguna); },
  });`, context);
  return {sandbox, nodes, saved, played, speech, state,
    restoreChat: messages => { sandbox.restoredMessages = messages; vm.runInContext('riwayatChat = restoredMessages; tampilChat();', context); },
    flush: () => new Promise(resolve => setImmediate(resolve))};
}

test('M0 UI stores both turns, updates emotion and finishes speech', async () => {
  const {sandbox, saved, played, state, flush} = runtime();
  await sandbox.hear('Halo, aku Nomi.');
  await flush();
  assert.deepEqual(saved.map(row => row.role), ['user', 'assistant']);
  assert.equal(state.emosi.riwayat.length, 1);
  assert.equal(played.length, 1);
  assert.equal(sandbox.S.busy, false);
  assert.equal(sandbox.S.talking, false);
  assert.match(sandbox.reply, /^Ringly:/);
});

test('M0 UI retains unsent text while memory is still initializing', () => {
  const {sandbox, nodes} = runtime();
  sandbox.memoriSiap = false;
  const input = nodes.get('text');
  input.value = 'Pesan yang belum boleh hilang';
  input.onkeydown({key: 'Enter', target: input, preventDefault: () => {}});
  assert.equal(input.value, 'Pesan yang belum boleh hilang');
  assert.equal(sandbox.S.history.length, 0);
  assert.match(sandbox.status, /pemuatan memori/);
});

test('send button submits once and renders both chat participants', async () => {
  const {nodes, saved, flush} = runtime();
  const input = nodes.get('text');
  input.value = '  Halo Ringly  ';
  await nodes.get('kirim').onclick();
  await flush();
  assert.equal(input.value, '');
  assert.equal(input.focused, true);
  assert.deepEqual(saved.map(row => row.role), ['user', 'assistant']);
  const rows = nodes.get('chat').children;
  assert.deepEqual(rows.map(row => row.className), ['user', 'assistant']);
  assert.match(rows[0].children[0].textContent, /^Kamu/);
  assert.match(rows[1].children[0].textContent, /^Ringly/);
  assert.equal(rows[0].children[1].textContent, 'Halo Ringly');
  assert.equal(nodes.get('chatkosong').hidden, true);
  await nodes.get('kirim').onclick();
  assert.equal(saved.length, 2);
});

test('Enter uses the same send path and composing Enter does not send', async () => {
  const {nodes, saved, flush} = runtime();
  const input = nodes.get('text');
  input.value = 'Halo';
  let prevented = false;
  input.onkeydown({key: 'Enter', isComposing: true, preventDefault: () => { prevented = true; }});
  assert.equal(saved.length, 0);
  assert.equal(input.value, 'Halo');
  assert.equal(prevented, false);
  await input.onkeydown({key: 'Enter', isComposing: false, preventDefault: () => { prevented = true; }});
  await flush();
  assert.equal(prevented, true);
  assert.equal(saved.length, 2);
});

test('send button preserves input until memory initialization finishes', () => {
  const {sandbox, nodes} = runtime();
  sandbox.memoriSiap = false;
  nodes.get('text').value = 'Jangan hilang';
  nodes.get('kirim').onclick();
  assert.equal(nodes.get('text').value, 'Jangan hilang');
  assert.equal(sandbox.S.history.length, 0);
});

test('chat restores older messages independently of the 12-turn model context', () => {
  const {nodes, sandbox, restoreChat} = runtime();
  const messages = Array.from({length: 30}, (_, i) => ({role: i % 2 ? 'assistant' : 'user', content: 'Pesan ' + i, waktu: 1000 + i}));
  restoreChat(messages);
  assert.equal(nodes.get('chat').children.length, 30);
  assert.equal(nodes.get('chat').children[0].children[1].textContent, 'Pesan 0');
  assert.equal(sandbox.S.history.length, 0);
  restoreChat([]);
  assert.equal(nodes.get('chat').children.length, 0);
  assert.equal(nodes.get('chatkosong').hidden, false);
});

test('chat does not jump to the newest reply while reading older messages', () => {
  const {sandbox, restoreChat} = runtime();
  const box = sandbox.$('chat');
  box.scrollHeight = 1000; box.clientHeight = 200; box.scrollTop = 100;
  restoreChat([{role: 'assistant', content: 'Balasan', waktu: 1000}]);
  assert.equal(box.scrollTop, 100);
  box.scrollTop = 790;
  restoreChat([{role: 'assistant', content: 'Balasan berikutnya', waktu: 2000}]);
  assert.equal(box.scrollTop, 1000);
});

test('chat displays HTML-like input as text and retains long messages', async () => {
  const {sandbox, nodes, flush} = runtime();
  const text = '<img src=x onerror=alert(1)>\n' + 'a'.repeat(2000);
  await sandbox.hear(text);
  await flush();
  const row = nodes.get('chat').children[0];
  assert.equal(row.children[1].textContent, text);
  assert.equal(row.children[1].children.length, 0);
});

test('chat keeps at most 1000 messages without expanding model context', async () => {
  const {sandbox, nodes, restoreChat, flush} = runtime();
  restoreChat(Array.from({length: 1000}, (_, i) => ({role: 'user', content: 'Pesan ' + i, waktu: i})));
  await sandbox.hear('Pesan baru');
  await flush();
  assert.equal(nodes.get('chat').children.length, 1000);
  assert.equal(nodes.get('chat').children[0].children[1].textContent, 'Pesan 2');
  assert.equal(sandbox.S.history.length, 2);
});

test('M0 empty messages do not start a conversation', async () => {
  const {sandbox, saved} = runtime();
  await sandbox.hear('   ');
  assert.equal(saved.length, 0);
  assert.equal(sandbox.S.busy, false);
});

test('M0 unavailable SQLite still permits a temporary conversation', async () => {
  const {sandbox, saved, flush} = runtime();
  sandbox.ingatan.siap = () => false;
  sandbox.ingatan.keadaan = () => null;
  await sandbox.hear('Halo');
  await flush();
  assert.equal(saved.length, 0);
  assert.equal(sandbox.S.history.length, 2);
  assert.equal(sandbox.S.busy, false);
  assert.equal(sandbox.S.talking, false);
});

test('M0 a failed SQLite write is reported without blocking the reply', async () => {
  const {sandbox, flush} = runtime();
  sandbox.ingatan.catatPesan = async () => { throw new Error('SQLite unavailable'); };
  await sandbox.hear('Halo');
  await flush();
  assert.match(sandbox.memoryStatus, /belum tersimpan/);
  assert.equal(sandbox.S.history.length, 2);
  assert.equal(sandbox.S.busy, false);
  assert.equal(sandbox.S.talking, false);
});

test('M0 cloud provider failure falls back without duplicate turns', async () => {
  const {sandbox, saved, flush} = runtime();
  sandbox.cfg = {gambar: false};
  sandbox.otak = {siap: () => true, jawab: async () => { throw new Error('provider unavailable'); }};
  await sandbox.hear('Halo');
  await flush();
  assert.match(sandbox.status, /Otak API gagal/);
  assert.deepEqual(saved.map(row => row.role), ['user', 'assistant']);
  assert.equal(sandbox.S.busy, false);
  assert.equal(sandbox.S.talking, false);
});

test('M0 failed Ollama requests fall back to a local reply', async () => {
  const {sandbox, saved, flush} = runtime();
  sandbox.S.model = 'unavailable-model';
  await sandbox.hear('Halo');
  await flush();
  assert.equal(saved.at(-1).content, 'Halo, aku menemanimu.');
  assert.equal(sandbox.S.busy, false);
});

test('M0 failed agent does not replay tools or fall back automatically', async () => {
  const {sandbox, saved, state} = runtime();
  state.izin.agent = true;
  sandbox.cfg = {gambar: false};
  sandbox.otak = {siap: () => true};
  let calls = 0;
  sandbox.agent = {jalankan: async () => { calls++; throw new Error('provider unavailable'); }};
  await sandbox.hear('Catat kopi');
  assert.equal(calls, 1);
  assert.equal(saved.length, 1);
  assert.match(sandbox.status, /Tidak mengulang tindakan/);
  assert.equal(sandbox.S.busy, false);
  assert.equal(sandbox.S.talking, false);
});

test('M0 Supertonic failure falls back to browser speech and becomes idle', async () => {
  const {sandbox, speech} = runtime();
  sandbox.loadSupertonic = async () => { throw new Error('TTS assets unavailable'); };
  await sandbox.speak('Halo.');
  assert.deepEqual(speech, ['Halo.']);
  assert.match(sandbox.status, /pakai suara Edge/);
  assert.equal(sandbox.S.talking, false);
});

test('M0 browser speech errors do not leave the app talking', async () => {
  const {sandbox} = runtime();
  sandbox.loadSupertonic = async () => { throw new Error('TTS unavailable'); };
  sandbox.speechSynthesis.speak = utterance => queueMicrotask(() => utterance.onerror());
  await sandbox.speak('Halo.');
  assert.equal(sandbox.S.talking, false);
  assert.equal(sandbox.S.loading, false);
});

test('M0 stop aborts a pending provider and ignores its late answer', async () => {
  const {sandbox, saved, flush} = runtime();
  sandbox.cfg = {gambar: false};
  let finish;
  sandbox.otak = {siap: () => true, jawab: () => new Promise(resolve => { finish = resolve; })};
  const pending = sandbox.hear('Halo');
  await flush();
  sandbox.hentikan();
  finish({teks: 'Jawaban terlambat', emosi: null, ingat: []});
  await pending;
  await flush();
  assert.equal(saved.length, 1);
  assert.equal(sandbox.S.busy, false);
  assert.equal(sandbox.S.talking, false);
});

test('M0 microphone permission denial disables browser recognition', () => {
  class FakeRec { start() {} abort() {} }
  const S = {awake: true}, notes = [];
  const noop = () => {};
  const mic = buatMikrofon({state: S, el: () => ({style: {}, textContent: ''}), boleh: () => true,
    catat: noop, dengar: noop, note: text => notes.push(text), recognition: FakeRec});
  assert.equal(mic.setupRecognition(), true);
  const rec = S.rec;
  rec.onerror({error: 'not-allowed'});
  rec.onend();
  mic.matikan();
  assert.equal(S.rec, null);
  assert.equal(S.listening, false);
  assert.match(notes.join(' '), /not-allowed/);
});

test('M0 camera permission denial does not prevent typed chat', async () => {
  const {sandbox, nodes, saved, flush} = runtime();
  await nodes.get('start').onclick();
  await flush();
  assert.match(sandbox.status, /kamera\/penglihatan gagal: Permission denied/);
  assert.equal(sandbox.S.awake, true);
  await sandbox.hear('Halo');
  await flush();
  assert.deepEqual(saved.map(row => row.role), ['user', 'assistant']);
  assert.equal(sandbox.S.busy, false);
});

test('M0 implemented display modes are selectable', () => {
  const mode = section('<nav id="mode"', '</nav>');
  assert.deepEqual([...mode.matchAll(/data-mode="([^"]+)"/g)].map(match => match[1]), ['chibi', 'kaomoji', 'live2d', '3d', 'nyata']);
  assert.match(mode, /<button type="button" data-mode="live2d" aria-pressed="false" title="Avatar Live2D Ringly">Live2D<\/button>/);
  assert.match(mode, /<button type="button" data-mode="3d" aria-pressed="false" title="Avatar 3D VRM">3D<\/button>/);
  assert.match(mode, /<button type="button" data-mode="nyata" aria-pressed="false" title="Potret nyata \(prototipe eksperimen AI\)">Nyata<\/button>/);
});

test('camera person recognition UI is opt-in and clearly local-only', () => {
  const panel = section('<details id="panelkenalan"', '</details>');
  assert.match(panel, /<input id="izinkenali" type="checkbox">/);
  assert.match(panel, /<input id="kenalanama" maxlength="30"/);
  assert.match(panel, /<button id="kenaldaftar" type="button">/);
  assert.match(panel, /<button id="kenalhapus" type="button">/);
  assert.match(panel, /<p id="kenalsiap" aria-live="polite"><\/p>/);
  assert.match(panel, /<p id="kenalstatus" role="status" aria-live="polite"><\/p>/);
  assert.match(panel, /tidak ikut ekspor memori dan tidak dikirim ke cloud/);
  assert.match(panel, /bukan gambar/);
  assert.match(html, /\['izinkenali', 'kenali'\]/);
  assert.match(html, /daftarKenalan: \(\) => daftarKenalan/);
});

test('M0 VAD emits speech after silence but ignores short taps', () => {
  const clips = [], vad = pemotong(samples => clips.push(samples));
  const sound = new Float32Array(2048).fill(0.1), silence = new Float32Array(2048);
  for (let i = 0; i < 2; i++) vad.masuk(sound);
  for (let i = 0; i < 8; i++) vad.masuk(silence);
  assert.equal(clips.length, 0);
  for (let i = 0; i < 5; i++) vad.masuk(sound);
  assert.equal(vad.menangkap, true);
  for (let i = 0; i < 8; i++) vad.masuk(silence);
  assert.equal(clips.length, 1);
  assert.equal(vad.menangkap, false);
  assert.ok(clips[0] instanceof Float32Array);
});

test('M0 STT sends 16 kHz WAV and extracts the transcription', async t => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.match(url, /\/v1\/chat\/completions$/);
    const audio = JSON.parse(options.body).messages[0].content[0].input_audio;
    assert.equal(audio.format, 'wav');
    const wav = Buffer.from(audio.data, 'base64');
    assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
    assert.equal(wav.readUInt32LE(24), 16000);
    return new Response(JSON.stringify({choices: [{message: {content: 'language Indonesian<asr_text>Halo Ringly'}}]}));
  });
  assert.equal(await tulisUcapan(new Float32Array(1600)), 'Halo Ringly');
});

test('M0 STT server failure returns a visible error', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response('', {status: 503}));
  await assert.rejects(tulisUcapan(new Float32Array(1600)), /STT 503/);
});

for (const status of [401, 429, 503]) test('M0 provider HTTP ' + status + ' returns a bounded error', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({error: {message: 'test failure'}}), {status}));
  await assert.rejects(jawab({penyedia: 'openai', kunci: 'test-only', model: 'test-model', alamat: '', gambar: false},
    {riwayat: [{role: 'user', content: 'Halo'}], gambar: null, suasana: ['senang'], konteks: '{}'}),
    error => error.message.length <= 300 && /API key|kuota|server penyedia/.test(error.message));
});

test('M0 streamed replies strip expression and memory tags', async t => {
  const chunks = ['[sen', 'ang] Halo.', ' Aku menemanimu. [ingat: Suka kopi]'];
  const stream = chunks.map(content => 'data: ' + JSON.stringify({choices: [{delta: {content}}]}) + '\n\n').join('') + 'data: [DONE]\n\n';
  t.mock.method(globalThis, 'fetch', async () => new Response(stream));
  const deltas = [];
  const result = await jawab({penyedia: 'openai', kunci: 'test-only', model: 'test-model', alamat: '', gambar: false},
    {riwayat: [{role: 'user', content: 'Halo'}], gambar: null, suasana: ['senang'], konteks: '{}', onTeks: delta => deltas.push(delta)});
  assert.equal(result.teks, 'Halo. Aku menemanimu.');
  assert.equal(result.emosi, 'senang');
  assert.deepEqual(result.ingat, ['Suka kopi']);
  assert.ok(!deltas.join('').includes('[ingat:'));
});

test('M1 camera capture, camera cloud and microphone permissions stay separate', () => {
  const {sandbox, state} = runtime();
  sandbox.video = {readyState: 4, videoWidth: 640, videoHeight: 480};
  sandbox.S.stream = {};
  sandbox.S.listening = true;
  sandbox.S.ucapan = 'rahasia';
  sandbox.S.ucapanAt = Date.now();
  assert.equal(sandbox.bingkai(), null);
  let k = sandbox.konteksMultimodal();
  assert.equal(k.kamera.aktif, false);
  assert.equal(k.kamera.waktu, null);
  assert.equal(k.kamera.status, 'tidak tersedia', 'pengamatan kamera kosong tetap membawa format bersama');
  assert.equal(k.kamera.tersedia, false);
  assert.equal(k.kamera.keyakinan, null);
  assert.match(k.kamera.ringkasan, /izin kamera ke cloud mati/);
  assert.equal(k.suara.sumber, 'mikrofon');
  assert.equal(k.suara.transkripsi, 'rahasia');
  assert.equal(k.suara.keyakinan, null);
  assert.equal(k.suara.fitur, null);
  state.izinData.mikrofon = false;
  k = sandbox.konteksMultimodal();
  assert.equal(k.suara.mendengarkan, false);
  assert.equal(k.suara.menangkap, false);
  assert.equal(k.suara.transkripsi, null);
  assert.equal(k.suara.waktu, null);
  assert.equal(k.suara.fitur, null);
  assert.equal(k.suara.tersedia, false);
  assert.equal(k.suara.status, 'tidak tersedia');
  assert.equal(k.suara.sumber, 'mikrofon');
  assert.equal(k.suara.keyakinan, null);
  state.izinData.mikrofon = true;
  state.izinData.cloudKamera = true;
  sandbox.cfg = {gambar: true};
  assert.equal(sandbox.bingkai(), 'QQ==');
  k = sandbox.konteksMultimodal();
  assert.equal(k.kamera.aktif, true);
  k = sandbox.konteksMultimodal();
  state.izinData.kamera = false;
  assert.equal(sandbox.bingkai(), null);
  k = sandbox.konteksMultimodal();
  assert.equal(k.kamera.aktif, false);
  assert.equal(k.kamera.waktu, null);
});

test('M2 multimodal context honours freshness, sensor-off text companionship and conflict fusion', () => {
  const {sandbox, state} = runtime();
  state.izinData.cloudKamera = true;
  sandbox.video = {readyState: 4, videoWidth: 640, videoHeight: 480};
  sandbox.S.stream = {};
  const now = Date.now();
  sandbox.fakeKamera.modul = {kalimat: s => `terlihat ${s.orang} orang`};
  sandbox.S.sight = {
    orang: 1, wajah: {jumlah: 1, terlihat: true}, wajahTerlihat: true,
    ekspresi: {label: 'senang', keyakinan: 0.9, jenis: 'label sensor sementara, bukan fakta perasaan'},
    tatapan: {arah: 'depan'}, pose: {nama: 'kepala di tengah'}, benda: [], gerak: [],
    kualitas: {cahaya: 'baik', status: 'diketahui'},
  };
  sandbox.S.sightAt = now;
  let k = sandbox.konteksMultimodal();
  assert.equal(k.kamera.segar, true);
  assert.equal(k.kamera.status, 'tersedia');
  assert.equal(k.kamera.keyakinan, null);
  assert.equal(k.kamera.data.orang, 1);
  assert.match(k.kamera.ringkasan, /terlihat 1 orang/);

  sandbox.S.sightAt = now - 10000;
  k = sandbox.konteksMultimodal();
  assert.equal(k.kamera.segar, false);
  assert.equal(k.kamera.tersedia, false);
  assert.equal(k.kamera.status, 'kedaluwarsa');
  assert.equal(k.kamera.data, null);
  assert.equal(k.kamera.keyakinan, null);
  assert.match(k.kamera.ringkasan, /Tidak ada pengamatan kamera terkini/);
  assert.doesNotMatch(k.kamera.ringkasan, /terlihat 1 orang/);

  sandbox.S.pengamatanSuara = pengamatan.pengamatanMikrofon({
    teks: 'halo lama', kualitas: {cukup: true, jenis: 'ucapan'},
    fitur: {energi: {tersedia: true, label: 'pelan'}, tempo: null, jeda: null, intonasi: null},
  }, {waktu: now - 40000});
  sandbox.S.ucapan = 'halo lama';
  sandbox.S.ucapanAt = now - 40000;
  k = sandbox.konteksMultimodal();
  assert.equal(k.suara.segar, false);
  assert.equal(k.suara.status, 'kedaluwarsa');
  assert.equal(k.suara.transkripsi, null);
  assert.equal(k.suara.fitur, null);
  assert.equal(k.suara.tersedia, false);

  // kamera dan mikrofon mati: pendampingan berbasis teks tetap berjalan
  state.izinData.kamera = false;
  state.izinData.mikrofon = false;
  sandbox.S.history = [{role: 'user', content: 'Aku sedih banget'}];
  sandbox.S.pengamatanSuara = null;
  sandbox.S.ucapan = null;
  sandbox.S.ucapanAt = 0;
  k = sandbox.konteksMultimodal();
  assert.equal(k.kamera.status, 'tidak tersedia');
  assert.equal(k.suara.status, 'tidak tersedia');
  assert.match(k.kamera.ringkasan, /izin kamera ke cloud mati/);
  assert.equal(k.fusi.status, 'dinyatakan_pengguna');
  assert.equal(k.fusi.dinyatakanPengguna, 'sedih');
  assert.equal(k.fusi.pasti, false);

  // teks positif dengan suara pelan segar: jangan menyimpulkan pasti
  state.izinData.mikrofon = true;
  sandbox.S.history = [{role: 'user', content: 'Aku senang banget'}];
  sandbox.S.pengamatanSuara = pengamatan.pengamatanMikrofon({
    teks: 'aku senang', kualitas: {cukup: true, jenis: 'ucapan'},
    fitur: {energi: {tersedia: true, label: 'pelan'}, tempo: {tersedia: true, label: 'sedang'}, jeda: {tersedia: true, terputus: false}, intonasi: {tersedia: false, arah: null}},
  }, {waktu: now});
  k = sandbox.konteksMultimodal();
  assert.equal(k.suara.segar, true);
  assert.equal(k.suara.status, 'tersedia');
  assert.equal(k.suara.fitur.energi.label, 'pelan');
  assert.equal(k.suara.transkripsi, 'aku senang');
  assert.equal(k.fusi.status, 'ragu');
  assert.equal(k.fusi.dugaan, null);
  assert.ok(k.fusi.konflik.length >= 1);
  assert.equal(k.fusi.pasti, false);

  // ringkasan lokal tidak memakai penglihatan kedaluwarsa
  const lokal = vm.createContext({
    S: sandbox.S, perasaan: null, rasa: null, rasaAktif: null,
    kamera: sandbox.fakeKamera, mata: null, modulPengamatan: pengamatan,
  });
  vm.runInContext(section('const pick =', 'async function findModel('), lokal);
  sandbox.S.sightAt = now;
  assert.match(vm.runInContext("simpleReply('kelihatan apa?')", lokal), /terlihat 1 orang/);
  sandbox.S.sightAt = now - 10000;
  assert.equal(vm.runInContext("simpleReply('kelihatan apa?')", lokal), 'Mataku belum siap.');
});

test('M3 user condition stays temporary and activity context travels with the conversation', () => {
  const {sandbox, state} = runtime();
  const t = Date.now();
  sandbox.S.history = [{role: 'user', content: 'Aku sedih banget'}];
  sandbox.S.aktivitas = pendamping.mulaiAktivitas(pendamping.tambahKonteksAktivitas(pendamping.aktivitasAwal(t), 'obrolan kopi'), 'diam', t);
  const k = sandbox.konteksMultimodal();
  assert.equal(k.kondisiPengguna.dugaan, 'sedih');
  assert.equal(k.kondisiPengguna.dinyatakanPengguna, true);
  assert.equal(k.kondisiPengguna.sementara, true);
  assert.equal(k.kondisiPengguna.pasti, false);
  assert.match(k.kondisiPengguna.catatan, /bukan fakta permanen/i);
  assert.equal(k.aktivitas.jenis, 'diam');
  assert.equal(k.aktivitas.status, 'berjalan');
  assert.deepEqual(k.aktivitas.konteks, ['obrolan kopi']);
  assert.equal(Object.hasOwn(state, 'kondisiPengguna'), false);
  const pindah = pendamping.mulaiAktivitas(sandbox.S.aktivitas, 'fokus', t + 60000);
  assert.deepEqual(pindah.konteks, ['obrolan kopi']);
  assert.equal(pindah.riwayat.length, 2);
  assert.equal(pindah.riwayat.at(-1).jenis, 'diam');
});

test('M1 cloud text permission off forces local fallback without calling provider', async () => {  const {sandbox, saved, state, flush} = runtime();
  state.izinData.cloudTeks = false;
  sandbox.cfg = {gambar: false};
  let cloud = 0;
  sandbox.otak = {siap: () => true, jawab: async () => { cloud++; return {teks: 'cloud', emosi: null, ingat: []}; }};
  await sandbox.hear('Halo');
  await flush();
  assert.equal(cloud, 0);
  assert.deepEqual(saved.map(row => row.role), ['user', 'assistant']);
  assert.equal(saved[1].content, 'Halo, aku menemanimu.');
  assert.match(sandbox.status, /Izin kirim teks ke cloud mati/);
  assert.equal(sandbox.S.busy, false);
});

test('M1 storage permission off keeps temporary chat without SQLite writes', async () => {
  const {sandbox, saved, state, flush} = runtime();
  state.izinData.simpan = false;
  await sandbox.hear('Halo');
  await flush();
  assert.equal(saved.length, 0);
  assert.equal(sandbox.S.history.length, 2);
  assert.match(sandbox.memoryStatus, /Izin menyimpan lokal mati/);
  assert.equal(sandbox.S.busy, false);
  assert.equal(sandbox.S.talking, false);
});

test('M1 agent mode stops before provider when cloud text or storage is revoked', async () => {
  const {sandbox, state} = runtime();
  state.izin.agent = true;
  sandbox.cfg = {gambar: false};
  sandbox.otak = {siap: () => true};
  let calls = 0;
  sandbox.agent = {jalankan: async () => { calls++; }};
  state.izinData.cloudTeks = false;
  await sandbox.hear('Catat kopi');
  assert.equal(calls, 0);
  assert.match(sandbox.status, /Izin kirim teks ke cloud dimatikan/);
  assert.equal(sandbox.S.busy, false);
  state.izinData.cloudTeks = true;
  state.izinData.simpan = false;
  await sandbox.hear('Catat kopi');
  assert.equal(calls, 0);
  assert.match(sandbox.status, /Mode agent membutuhkan izin menyimpan lokal/);
  assert.equal(sandbox.S.busy, false);
  assert.equal(sandbox.S.talking, false);
});

test('M1 permission revocations stop sensors and in-flight cloud work in the UI wiring', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const awal = html.indexOf('async function terapkanIzin('), akhir = html.indexOf('const siapKebijakan', awal);
  assert.ok(awal > 0 && akhir > awal);
  const blok = html.slice(awal, akhir);
  assert.match(blok, /kunci === 'kamera' && !nilai[\s\S]*kamera\?\.matikan\(\)/);
  assert.match(blok, /kunci === 'mikrofon' && !nilai[\s\S]*mikrofon\?\.matikan\(\)/);
  assert.match(blok, /cloudTeks' \|\| kunci === 'cloudKamera'[\s\S]*hentikan\(\)/);
  assert.match(blok, /S\.kameraDiCloud[\s\S]*hentikan\(\)/);
  assert.match(blok, /kunci === 'simpan' && !nilai[\s\S]*obrolan berjalan sementara/);
});

test('M1 errors expose recovery actions and keep conversation running', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /<button id="ulangkamera" type="button" hidden>Coba kamera lagi<\/button>/);
  assert.match(html, /<button id="ulangmik" type="button" hidden>Coba mikrofon lagi<\/button>/);
  assert.match(html, /\$\('ulangkamera'\)\.onclick = \(\) => cobaKamera\(\);/);
  assert.match(html, /\$\('ulangmik'\)\.onclick = \(\) => \{ S\.micError = null;[\s\S]*startHearing\(\); \};/);
  assert.match(html, /Tampilan gagal:[\s\S]*percakapan tetap berjalan/);
  const percakapan = readFileSync(new URL('../percakapan.js', import.meta.url), 'utf8');
  assert.match(percakapan, /Agent berhenti; tinjau hasil sebelum mencoba lagi/);
});


test('UI push-to-talk starts a microphone that is not running yet and cancels cleanly on early release', async () => {
  const handlers = {};
  const classes = new Set();
  const tombol = {
    textContent: 'Tahan untuk bicara', aria: {}, focused: false,
    setAttribute(k, v) { this.aria[k] = v; },
    classList: {toggle(k, aktif) { if (aktif) classes.add(k); else classes.delete(k); }},
    addEventListener(t, fn) { (handlers[t] ||= []).push(fn); },
    setPointerCapture() {}, focus() { tombol.focused = true; },
  };
  const catatan = [];
  let siapSelesai, siapCount = 0, mulaiPtt = 0, selesaiPtt = 0;
  const sandbox = {
    $: id => id === 'ptt' ? tombol : null,
    S: {awake: true, talking: false, busy: false, transcribing: false, pttAktif: false},
    note: text => catatan.push(text),
    micState: () => {},
    siapIndera: Promise.resolve(),
    mikrofon: {
      pastikanSiap: () => { siapCount++; return new Promise(resolve => { siapSelesai = resolve; }); },
      mulaiPTT: () => { mulaiPtt++; sandbox.S.pttAktif = true; return true; },
      selesaiPTT: async () => { selesaiPtt++; sandbox.S.pttAktif = false; return true; },
    },
  };
  const context = vm.createContext(sandbox);
  vm.runInContext(section('let pttUI = false,', '// sekali saja:') + '\nglobalThis.__ptt = {mulaiTahanBicara, selesaiTahanBicara};', context);
  const flush = () => new Promise(resolve => setImmediate(resolve));

  handlers.pointerdown[0]({pointerType: 'mouse', button: 0, pointerId: 1, preventDefault() {}});
  await flush();
  assert.equal(siapCount, 1, 'menahan tombol menyiapkan mikrofon');
  assert.equal(mulaiPtt, 0);
  assert.equal(tombol.focused, true);
  assert.equal(tombol.aria['aria-pressed'], 'true');
  assert.equal(classes.has('aktif'), true);
  assert.equal(tombol.textContent, 'Menyiapkan mikrofon…');
  siapSelesai(true);
  await flush(); await flush();
  assert.equal(mulaiPtt, 1);
  assert.equal(sandbox.S.pttAktif, true);
  assert.equal(tombol.textContent, 'Lepaskan untuk mengirim…');
  handlers.pointerup[0]();
  await flush(); await flush();
  assert.equal(selesaiPtt, 1);
  assert.equal(sandbox.S.pttAktif, false);
  assert.equal(tombol.aria['aria-pressed'], 'false');
  assert.equal(classes.has('aktif'), false);
  assert.equal(tombol.textContent, 'Tahan untuk bicara');

  sandbox.__ptt.mulaiTahanBicara();
  await flush();
  assert.equal(siapCount, 2);
  sandbox.__ptt.selesaiTahanBicara();
  await flush();
  assert.equal(selesaiPtt, 2);
  siapSelesai(true);
  await flush(); await flush();
  assert.equal(mulaiPtt, 1, 'melepas tombol sebelum siap tidak mulai merekam');
  assert.equal(sandbox.S.pttAktif, false);
  assert.equal(tombol.textContent, 'Tahan untuk bicara');

  sandbox.S.awake = false;
  sandbox.__ptt.mulaiTahanBicara();
  await flush();
  assert.match(catatan.at(-1), /Bangunkan Ringly/);
  assert.equal(siapCount, 2, 'belum bangun tidak menyiapkan mikrofon');
});
