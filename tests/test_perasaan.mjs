import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as perasaan from '../perasaan.js';
import {DIMENSI, DASAR, normalisasi, awal, intensitas, pulih, dominan, ubah, ekspresi, konteks, balasan} from '../perasaan.js';
import {sistem} from '../otak.js';
import {konteksGabungan} from '../agent.js';

function valid(state) {
  assert.deepEqual(Object.keys(state.nilai), DIMENSI);
  assert.equal(Object.values(state.nilai).reduce((a, b) => a + b, 0), 100);
  assert.ok(Object.values(state.nilai).every(v => Number.isInteger(v) && v >= 0 && v <= 100));
}

test('six emotions always normalize to exactly 100', () => {
  for (const raw of [{}, {senang: NaN, marah: Infinity, takut: -10}, Object.fromEntries(DIMENSI.map(k => [k, 1])), {senang: 1e308, marah: 1e308}]) {
    const nilai = normalisasi(raw);
    valid({nilai});
  }
  assert.deepEqual(normalisasi({}), DASAR);
});

test('intensity detects emphasis, not a diagnosis', () => {
  assert.equal(intensitas('').skor, 0);
  assert.ok(intensitas('AKU SANGAT TAKUT!!!').skor > intensitas('halo').skor);
  assert.equal(intensitas('AKU SANGAT TAKUT!!!').label, 'ekstrem');
});

for (const [key, text] of Object.entries({senang: 'Makasih, aku sayang kamu banget!', marah: 'KAMU BODOH!!!', takut: 'AKU SANGAT TAKUT!!!', bingung: 'KENAPA?? APA MAKSUDNYA??', sedih: 'AKU SANGAT SEDIH!!!', jijik: 'Jijik, bau dan jorok sekali!!!'})) test(key + ' reacts to conversation', () => {
  const initial = awal(1000), next = ubah(initial, text, null, 1000);
  valid(next);
  assert.ok(next.nilai[key] > initial.nilai[key]);
  assert.equal(next.riwayat.length, 1);
  assert.equal(next.riwayat[0].sumber, 'percakapan');
  assert.ok(!next.riwayat[0].alasan.includes(text));
});

test('inertia resists sudden changes and reactivity increases them', () => {
  const base = awal(1000);
  const stable = ubah({...base, inersia: 0.9}, 'AKU SANGAT SEDIH!!!', null, 1000);
  const reactive = ubah({...base, inersia: 0, reaktivitas: 2}, 'AKU SANGAT SEDIH!!!', null, 1000);
  assert.ok(stable.nilai.sedih < reactive.nilai.sedih);
  assert.ok(stable.nilai.sedih > base.nilai.sedih);
});

test('time restores baseline without accumulating guilt or loneliness', () => {
  const state = ubah(awal(1000), 'AKU SANGAT SEDIH!!!', null, 1000);
  const before = structuredClone(state), restored = pulih(state, 86401000);
  assert.deepEqual(restored.nilai, DASAR);
  assert.deepEqual(state, before);
  assert.equal(restored.riwayat.length, state.riwayat.length);
});

test('negation does not force an opposite emotional cue', () => {
  const state = ubah(awal(1000), 'aku tidak sedih', null, 1000);
  assert.equal(state.riwayat[0].alasan, 'percakapan netral');
  assert.deepEqual(state.nilai, DASAR);
});

test('friendly touches and boundaries change simulated state', () => {
  const positive = ubah(awal(1000), '', 'elus', 1000);
  const boundary = ubah(awal(1000), '', 'jaga', 1000);
  assert.ok(positive.nilai.senang > DASAR.senang);
  assert.ok(boundary.nilai.marah > DASAR.marah);
  assert.equal(boundary.riwayat[0].sumber, 'sentuhan');
});

test('history is bounded and inputs are not copied into narration', () => {
  let state = awal(1000);
  for (let i = 0; i < 80; i++) state = ubah(state, 'teks pribadi 123', null, 1000 + i);
  assert.equal(state.riwayat.length, 30);
  assert.ok(!JSON.stringify(state).includes('teks pribadi'));
  valid(state);
});

test('dominant emotions map to existing character expressions', () => {
  for (const key of DIMENSI) {
    const state = {...awal(0), nilai: normalisasi({[key]: 100})};
    assert.equal(dominan(state), key);
    assert.ok(['senang', 'ngambek', 'takut', 'bingung', 'sedih', 'kecewa'].includes(ekspresi(state)));
  }
});

function uiQueue(opsi = {}) {
  const source = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const nodes = new Map();
  const sandbox = {perasaan, rasa: awal(), antreanRasa: Promise.resolve(), confirm: () => true, setInterval: () => {},
    boleh: opsi.boleh || (() => true),
    $: id => { if (!nodes.has(id)) nodes.set(id, {value: '', textContent: ''}); return nodes.get(id); },
    tampilRasa: () => {}, tampilMemori: () => {}, tampilModelPengguna: () => {}, memoStatus: () => {}};
  let state = awal();
  sandbox.ingatan = {siap: () => true, keadaan: () => ({emosi: state}),
    simpanEmosi: async value => { await new Promise(resolve => setImmediate(resolve)); state = structuredClone(value); },
    resetEmosi: async () => { await new Promise(resolve => setImmediate(resolve)); state = awal(); }};
  sandbox.muatRasa = () => { sandbox.rasa = structuredClone(state); };
  const context = vm.createContext(sandbox);
  vm.runInContext(source.slice(source.indexOf('function urutkanRasa('), source.indexOf('/* ---------- memori ---------- */')), context);
  vm.runInContext(source.slice(source.indexOf('function aksiMemori('), source.indexOf('function tampilMemori(')), context);
  return {sandbox, nodes, state: () => state};
}

test('UI queue orders stimulus, emotion reset and the next stimulus', async () => {
  const {sandbox, nodes, state} = uiQueue();
  const first = sandbox.ubahRasa('AKU SANGAT SEDIH!!!');
  const reset = nodes.get('rasareset').onclick();
  const next = sandbox.ubahRasa('Makasih, aku sayang kamu!');
  await Promise.all([first, reset, next]);
  assert.equal(state().riwayat.length, 1);
  assert.ok(state().nilai.senang > DASAR.senang);
  assert.ok(state().nilai.sedih < DASAR.sedih);
});

test('UI queue keeps full memory replacement and dynamics in sequence', async () => {
  const {sandbox, nodes, state} = uiQueue();
  nodes.get('rasareaktivitas').value = '2';
  nodes.get('rasainersia').value = '0';
  const stimulus = sandbox.ubahRasa('AKU SANGAT SEDIH!!!');
  const replacement = sandbox.aksiMemori(() => sandbox.ingatan.resetEmosi(), 'Reset');
  const settings = nodes.get('rasasimpan').onclick();
  const next = sandbox.ubahRasa('KAMU BODOH!!!');
  await Promise.all([stimulus, replacement, settings, next]);
  assert.equal(state().riwayat.length, 1);
  assert.equal(state().reaktivitas, 2);
  assert.equal(state().inersia, 0);
  assert.equal(dominan(state()), 'marah');
});

test('emotion stays in memory without a SQLite write when storage permission is off', async () => {
  const {sandbox, nodes, state} = uiQueue({boleh: () => false});
  const before = structuredClone(state());
  await sandbox.ubahRasa('AKU SANGAT SEDIH!!!');
  assert.ok(sandbox.rasa.nilai.sedih > before.nilai.sedih);
  assert.deepEqual(state(), before);
  assert.match(nodes.get('rasastatus').textContent, /izin menyimpan lokal dimatikan/);
});

test('context and replies label feelings as simulation', () => {
  const state = awal(1000), emotion = konteks(state, 1000);
  assert.match(emotion.jenis, /simulasi/);
  assert.match(balasan(state), /simulasi/);
  assert.ok(!('izin' in emotion));
  const combined = konteksGabungan({kamera: {}, suara: {}, percakapan: [], memori: {}, profil: {}, emosi: emotion, sekarang: 1000});
  assert.deepEqual(combined.emosi, emotion);
  assert.match(sistem(['senang'], JSON.stringify(combined)), /bukan diagnosis pengguna/);
  assert.match(sistem(['senang'], JSON.stringify(combined)), /emosi bukan izin/);
});
