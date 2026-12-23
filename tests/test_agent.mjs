import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';
import {sesiTools} from '../otak.js';
import {jalankan, TOOLS, bolehProaktif, konteksGabungan} from '../agent.js';

const cfg = penyedia => ({penyedia, model: 'test-model', alamat: '', kunci: 'test-only', gambar: false});
const call = (name, args = {}) => ({name, args});
const plan = call('create_plan', {tujuan: 'Simpan kesukaan', langkah: ['Catat kopi']});
const fact = call('remember_fact', {teks: 'Suka kopi'});
const history = [{role: 'user', content: 'Ingat aku suka kopi'}];

function response(provider, calls, text = '') {
  if (provider === 'anthropic') return {content: [{type: 'text', text}, ...calls.map((c, i) => ({type: 'tool_use', id: 'call-' + i, name: c.name, input: c.args}))]};
  if (provider === 'gemini') return {candidates: [{content: {role: 'model', parts: [{text}, ...calls.map((c, i) => ({thoughtSignature: 'signature-' + i, functionCall: {id: 'call-' + i, name: c.name, args: c.args}}))]}}]};
  return {choices: [{message: {role: 'assistant', content: text, tool_calls: calls.map((c, i) => ({id: 'call-' + i, type: 'function', function: {name: c.name, arguments: JSON.stringify(c.args)}}))}}]};
}

function transport(provider, rounds) {
  const requests = [];
  globalThis.fetch = async (url, options) => {
    requests.push({url, body: JSON.parse(options.body)});
    assert.ok(rounds.length, 'unexpected model retry');
    return {ok: true, json: async () => response(provider, ...rounds.shift())};
  };
  return requests;
}

function memory() {
  const state = {izin: {agent: true, proaktif: false}, persona: {nama: 'Ringly', sifat: 'hangat'}, fakta: [], preferensi: {}, pengalaman: []};
  const actions = [];
  return {state, actions, keadaan: () => structuredClone(state), mulaiTugas: async () => 1,
    tambahFakta: async t => {state.fakta.push(t); return true;},
    preferensi: async (k, v) => {state.preferensi[k] = v;},
    pengalaman: async t => {state.pengalaman.push(t);},
    profil: async () => ({interaksi: 1}), cari: async () => ({fakta: [], pengalaman: []}),
    catatTindakan: async (id, tool, success, result) => actions.push({tool, success, result}),
    evaluasi: async (id, terhenti = false) => ({status: !terhenti && actions.length && actions.every(a => a.success) ? 'ditinjau' : 'belum_selesai', tindakan: actions})};
}

function run(memori, setuju = async () => true, signal = new AbortController().signal) {
  return jalankan(cfg('openai'), {memori, konteks: {}, riwayat: history, suasana: ['senang'], signal, setuju, onStatus: () => {}});
}

for (const provider of ['anthropic', 'gemini', 'openai']) test(provider + ' preserves native tool protocol', async () => {
  const requests = transport(provider, [[[call('read_context')]], [[], '[senang] Hai.']]);
  const session = await sesiTools(cfg(provider), {riwayat: history, system: 'test-system'});
  const signal = new AbortController().signal;
  assert.equal((await session.langkah(TOOLS, signal, async () => ({ok: true, result: {interaksi: 1}}))).selesai, false);
  assert.equal((await session.langkah(TOOLS, signal, async () => {})).teks, '[senang] Hai.');
  const body = requests[1].body;
  if (provider === 'anthropic') {
    assert.equal(body.messages.at(-1).content[0].type, 'tool_result');
    assert.equal(body.messages.at(-1).content[0].tool_use_id, 'call-0');
  } else if (provider === 'gemini') {
    assert.equal(body.contents.at(-2).parts[1].thoughtSignature, 'signature-0');
    assert.equal(body.contents.at(-1).parts[0].functionResponse.id, 'call-0');
  } else {
    assert.equal(body.messages.at(-1).role, 'tool');
    assert.equal(body.messages.at(-1).tool_call_id, 'call-0');
  }
});

test('approved plan, writes, read tools and evaluation', async () => {
  transport('openai', [[[plan, fact, call('set_preference', {key: 'minuman', value: 'kopi'}), call('summarize_experience', {teks: 'Memilih kopi'}), call('read_context'), call('search_memory', {query: 'kopi'})]], [[], '[senang] Tersimpan.']]);
  const m = memory(), approvals = [];
  const result = await run(m, async name => {approvals.push(name); return true;});
  assert.deepEqual(m.state.fakta, ['Suka kopi']);
  assert.equal(m.state.preferensi.minuman, 'kopi');
  assert.equal(m.state.pengalaman.length, 1);
  assert.equal(approvals.length, 4);
  assert.equal(result.evaluasi.status, 'ditinjau');
  assert.equal(result.teks, 'Tersimpan.');
});

test('denied action is not prompted or executed again', async () => {
  transport('openai', [[[plan, fact, fact]], [[], '[senang] Tidak kusimpan.']]);
  const m = memory(), approvals = [];
  const result = await run(m, async name => {approvals.push(name); return name === 'create_plan';});
  assert.deepEqual(approvals, ['create_plan', 'remember_fact']);
  assert.equal(m.state.fakta.length, 0);
  assert.equal(result.evaluasi.status, 'belum_selesai');
  assert.ok(m.actions.every(a => !a.success));
});

test('denied plan cannot be proposed again or permit writes', async () => {
  transport('openai', [[[plan, plan, fact]], [[], '[senang] Rencana ditolak.']]);
  const m = memory(); let approvals = 0;
  await run(m, async () => {approvals++; return false;});
  assert.equal(approvals, 1);
  assert.equal(m.state.fakta.length, 0);
});

test('unknown tool and invalid arguments are audited', async () => {
  transport('openai', [[[plan, call('shell', {command: 'not executed'}), call('remember_fact', {teks: 'kopi', extra: 'invalid'})]], [[], '[senang] Tools ditolak.']]);
  const m = memory();
  const result = await run(m);
  assert.equal(m.state.fakta.length, 0);
  assert.equal(m.actions.length, 2);
  assert.ok(m.actions.every(a => !a.success));
  assert.equal(result.evaluasi.status, 'belum_selesai');
});

test('abort during consent never writes', async () => {
  transport('openai', [[[plan, fact]]]);
  const m = memory(), controller = new AbortController();
  await assert.rejects(run(m, async name => {if (name === 'remember_fact') controller.abort(); return true;}, controller.signal), {name: 'AbortError'});
  assert.equal(m.state.fakta.length, 0);
});

test('permission revocation during consent never writes', async () => {
  transport('openai', [[[plan, fact]]]);
  const m = memory();
  await assert.rejects(run(m, async name => {if (name === 'remember_fact') m.state.izin.agent = false; return true;}), /Izin agent dicabut/);
  assert.equal(m.state.fakta.length, 0);
});

test('write requires a previously approved plan', async () => {
  transport('openai', [[[fact]], [[], '[senang] Belum disimpan.']]);
  const m = memory(); let approvals = 0;
  await run(m, async () => {approvals++; return true;});
  assert.equal(approvals, 0);
  assert.equal(m.state.fakta.length, 0);
});

test('provider failure does not replay accepted writes', async () => {
  let count = 0;
  globalThis.fetch = async () => {
    if (++count === 1) return {ok: true, json: async () => response('openai', [plan, fact])};
    throw new Error('provider unavailable');
  };
  const m = memory();
  await assert.rejects(run(m), /provider unavailable/);
  assert.equal(count, 2);
  assert.deepEqual(m.state.fakta, ['Suka kopi']);
});

test('six tools per model response limit', async () => {
  transport('openai', [[Array.from({length: 7}, () => call('read_context'))]]);
  await assert.rejects(run(memory()), /Batas tool calling/);
});

test('ten actions and five rounds limit', async () => {
  const read = call('read_context');
  const requests = transport('openai', [[Array(6).fill(read)], [Array(6).fill(read)], [[read]], [[read]], [[read]]]);
  await assert.rejects(run(memory()), /Batas tool calling/);
  assert.equal(requests.length, 5);
  assert.equal(requests.at(-1).body.tools, undefined);
});

test('malformed native tool arguments make evaluation incomplete', async () => {
  let count = 0;
  globalThis.fetch = async () => {
    if (++count === 1) return {ok: true, json: async () => response('openai', [plan, fact])};
    if (count === 2) return {ok: true, json: async () => ({choices: [{message: {role: 'assistant', content: '', tool_calls: [{id: 'bad', type: 'function', function: {name: 'remember_fact', arguments: 'not JSON'}}]}}]})};
    return {ok: true, json: async () => response('openai', [], '[senang] Ada argumen tidak valid.')};
  };
  const m = memory();
  const result = await run(m);
  assert.deepEqual(m.state.fakta, ['Suka kopi']);
  assert.equal(result.evaluasi.status, 'belum_selesai');
});

test('proactive requires permission, cooldown and idle visible session', () => {
  const base = {izin: true, awake: true, busy: false, talking: false, hidden: false, terakhir: 0, sekarang: 300000};
  assert.equal(bolehProaktif(base), true);
  for (const overrides of [{izin: false}, {awake: false}, {busy: true}, {talking: true}, {hidden: true}, {sekarang: 299999}]) assert.equal(bolehProaktif({...base, ...overrides}), false);
});

test('multimodal context has bounded history and no raw media', () => {
  const fusi = {status: 'ragu', ragu: true, dugaan: null};
  const result = konteksGabungan({kamera: {ringkasan: 'cangkir'}, suara: {transkrip: 'halo'}, fusi, percakapan: Array(30).fill({role: 'user', content: 'halo'}), memori: {pengalaman: Array(20).fill('kopi'), aktivitas: Array(30).fill('pesan')}, profil: {interaksi: 1}, sekarang: 0});
  assert.equal(result.percakapan.length, 12);
  assert.equal(result.memori.pengalaman.length, 5);
  assert.equal(result.aktivitas.length, 8);
  assert.equal(result.kamera.ringkasan, 'cangkir');
  assert.equal(result.suara.transkrip, 'halo');
  assert.equal(result.fusi, fusi);
  assert.match(result.batas, /bukan fakta keadaan batin/i);
  assert.match(result.batas, /Koreksi pengguna mengalahkan dugaan sensor/);
});

test('main inline UI script parses', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1);
  new Script(scripts[0][1]);
});
