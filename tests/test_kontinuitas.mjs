import assert from 'node:assert/strict';
import {test} from 'node:test';

function backend() {
  const state = {versi: 2, fakta: [], riwayat: [], preferensi: {}, persona: {nama: 'Ringly', sifat: 'hangat'},
    izin: {agent: false, proaktif: false}, pengalaman: [], aktivitas: [], tugas: [], emosi: {nilai: {}}};
  globalThis.localStorage = {getItem: () => null, setItem: () => {}, removeItem: () => {}};
  globalThis.fetch = async (url, options) => {
    const {op, args} = JSON.parse(options.body);
    let result = null;
    if (op === 'fact_add') {
      if (!state.fakta.some(f => f.toLowerCase() === args.teks.toLowerCase())) { state.fakta.push(args.teks); result = true; } else result = false;
    } else if (op === 'fact_delete') {
      const i = state.fakta.findIndex(f => f.toLowerCase() === args.teks.toLowerCase());
      if (i >= 0) { state.fakta.splice(i, 1); result = true; } else result = false;
    } else if (op === 'preference') state.preferensi[args.key] = args.value;
    else if (op === 'preference_delete') { result = args.key in state.preferensi; delete state.preferensi[args.key]; }
    else if (op === 'summary') { state.pengalaman.push(args.teks); state.pengalaman = state.pengalaman.slice(-30); }
    else if (op === 'message') state.riwayat.push({role: args.role, content: args.content, waktu: Date.now()});
    else if (op === 'activity') state.aktivitas.push({jenis: args.jenis, teks: args.teks, waktu: Date.now()});
    else if (op === 'permissions') state.izin = {agent: args.agent, proaktif: args.proaktif};
    else if (op === 'persona') state.persona = {nama: args.nama, sifat: args.sifat};
    else if (op === 'import' || op === 'migrate') {
      for (const key of ['fakta', 'riwayat', 'preferensi', 'persona', 'pengalaman', 'emosi']) if (args.data?.[key] !== undefined) state[key] = structuredClone(args.data[key]);
      result = true;
    } else if (op === 'reset') {
      state.fakta = []; state.riwayat = []; state.preferensi = {}; state.pengalaman = []; state.aktivitas = [];
      state.persona = {nama: 'Ringly', sifat: 'hangat'}; state.izin = {agent: false, proaktif: false};
    } else if (op === 'search') {
      const q = String(args.query || '').toLowerCase();
      result = {fakta: state.fakta.filter(f => f.toLowerCase().includes(q)),
        pengalaman: state.pengalaman.filter(p => p.toLowerCase().includes(q))};
    } else if (op === 'profile') result = {interaksi: 0, hariAktif: 0, jamAktif: []};
    return {ok: true, json: async () => ({state: structuredClone(state), result})};
  };
  return state;
}

test('M3 3.4 memory cache reflects deletion, correction, relevance and reset', async () => {
  const state = backend();
  const ingatan = await import('../ingatan.js');
  await ingatan.muat();

  assert.equal(await ingatan.tambahFakta('Suka kopi'), true);
  assert.equal((await ingatan.keadaan()).fakta[0], 'Suka kopi');
  await ingatan.preferensi('minuman', 'kopi');
  await ingatan.preferensi('minuman', 'teh');
  assert.equal((await ingatan.keadaan()).preferensi.minuman, 'teh');
  await ingatan.pengalaman('Membeli kopi pagi');
  await ingatan.pengalaman('Berlatih gitar');

  const relevan = ingatan.pengalamanRelevan('kopi');
  assert.deepEqual(relevan, ['Membeli kopi pagi']);
  assert.deepEqual(ingatan.pengalamanRelevan('gitar'), ['Berlatih gitar']);
  assert.deepEqual(ingatan.pengalamanRelevan('cuaca'), []);
  const ctxKopi = JSON.parse(ingatan.konteks('kopi'));
  assert.deepEqual(ctxKopi.pengalaman, ['Membeli kopi pagi']);
  assert.equal(ctxKopi.preferensi.minuman, 'teh');
  const ctxUmum = JSON.parse(ingatan.konteks(''));
  assert.deepEqual(ctxUmum.pengalaman, []);

  assert.equal(await ingatan.hapusPreferensi('minuman'), true);
  assert.deepEqual((await ingatan.keadaan()).preferensi, {});
  assert.equal(JSON.parse(ingatan.konteks('kopi')).preferensi.minuman, undefined);

  assert.equal(await ingatan.hapusFakta(0), true);
  assert.deepEqual((await ingatan.keadaan()).fakta, []);
  assert.deepEqual(JSON.parse(ingatan.konteks('kopi')).fakta, []);
  assert.equal(ingatan.konteks('kopi').includes('Suka kopi'), false);

  await ingatan.bersihkan();
  assert.deepEqual(ingatan.fakta(), []);
  assert.deepEqual((await ingatan.keadaan()).preferensi, {});
  assert.equal(ingatan.konteks('kopi').includes('Suka kopi'), false);
  assert.equal(JSON.parse(ingatan.konteks('kopi')).pengalaman.length, 0);
  assert.ok(state.fakta.length === 0);
});

test('M3 3.4 import and reset keep cache aligned with the store', async () => {
  const state = backend();
  const ingatan = await import('../ingatan.js');
  await ingatan.muat();

  await ingatan.tambahFakta('Lama');
  await ingatan.preferensi('minuman', 'kopi');
  const exported = JSON.parse(await ingatan.ekspor());
  exported.fakta = ['Baru'];
  exported.preferensi = {minuman: 'teh'};
  await ingatan.impor(JSON.stringify(exported));
  const setelahImpor = await ingatan.keadaan();
  assert.deepEqual(setelahImpor.fakta, ['Baru']);
  assert.equal(setelahImpor.preferensi.minuman, 'teh');
  assert.equal(ingatan.konteks('').includes('Lama'), false);

  await ingatan.bersihkan();
  assert.deepEqual(ingatan.fakta(), []);
  assert.equal(ingatan.konteks('').includes('Baru'), false);
});
