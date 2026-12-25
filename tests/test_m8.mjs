import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';

function backend() {
  let nextId = 1;
  const state = {versi: 2, fakta: [], faktaInfo: [], riwayat: [], preferensi: {}, persona: {nama: 'Ringly', sifat: 'hangat'},
    izin: {agent: false, proaktif: false}, pengalaman: [], pengalamanInfo: [], aktivitas: [], tugas: [], emosi: {nilai: {}}, jurnal: [], kenangan: []};
  const now = () => 1700000000000 + nextId;
  const panggilan = [];
  globalThis.localStorage = {getItem: () => null, setItem: () => {}, removeItem: () => {}};
  globalThis.fetch = async (url, options) => {
    const {op, args} = JSON.parse(options.body);
    panggilan.push(op);
    let result = null;
    if (op === 'state') result = null;
    else if (op === 'fact_add') {
      if (!state.fakta.some(f => f.toLowerCase() === args.teks.toLowerCase())) {
        state.fakta.push(args.teks);
        state.faktaInfo.push({teks: args.teks, sumber: args.sumber || 'manual', waktu: now()});
        result = true;
      } else result = false;
    } else if (op === 'fact_edit') {
      const i = state.fakta.findIndex(f => f.toLowerCase() === args.lama.toLowerCase());
      if (i < 0) result = false;
      else {
        const j = state.fakta.findIndex((f, k) => k !== i && f.toLowerCase() === args.baru.toLowerCase());
        state.faktaInfo[i].teks = args.baru; state.faktaInfo[i].waktu = now();
        if (j >= 0) { state.fakta.splice(i, 1); state.faktaInfo.splice(i, 1); }
        else state.fakta[i] = args.baru;
        result = true;
      }
    } else if (op === 'fact_delete') {
      const i = state.fakta.findIndex(f => f.toLowerCase() === args.teks.toLowerCase());
      if (i >= 0) { state.fakta.splice(i, 1); state.faktaInfo.splice(i, 1); result = true; } else result = false;
    } else if (op === 'preference') state.preferensi[args.key] = args.value;
    else if (op === 'preference_edit') {
      if (!(args.lama in state.preferensi)) result = false;
      else {
        state.preferensi[args.baru] = args.value;
        if (args.lama !== args.baru) delete state.preferensi[args.lama];
        result = true;
      }
    } else if (op === 'preference_delete') { result = args.key in state.preferensi; delete state.preferensi[args.key]; }
    else if (op === 'summary') { state.pengalaman.push(args.teks); state.pengalamanInfo.push({teks: args.teks, waktu: now()}); }
    else if (op === 'summary_edit') {
      if (!Number.isInteger(args.indeks) || args.indeks < 0 || args.indeks >= state.pengalaman.length) result = false;
      else { state.pengalaman[args.indeks] = args.teks; state.pengalamanInfo[args.indeks].teks = args.teks; state.pengalamanInfo[args.indeks].waktu = now(); result = true; }
    } else if (op === 'summary_delete') {
      if (!Number.isInteger(args.indeks) || args.indeks < 0 || args.indeks >= state.pengalaman.length) result = false;
      else { state.pengalaman.splice(args.indeks, 1); state.pengalamanInfo.splice(args.indeks, 1); result = true; }
    } else if (op === 'message') state.riwayat.push({role: args.role, content: args.content, waktu: Date.now()});
    else if (op === 'riwayat_potong') {
      const hapus = state.riwayat.slice(args.jumlah);
      state.riwayat = state.riwayat.slice(0, args.jumlah);
      result = hapus.length;
    } else if (op === 'permissions') state.izin = {agent: args.agent, proaktif: args.proaktif};
    else if (op === 'persona') state.persona = {nama: args.nama, sifat: args.sifat};
    else if (op === 'reset') {
      state.fakta = []; state.faktaInfo = []; state.riwayat = []; state.preferensi = {}; state.pengalaman = []; state.pengalamanInfo = [];
      state.aktivitas = []; state.persona = {nama: 'Ringly', sifat: 'hangat'}; state.izin = {agent: false, proaktif: false};
      state.emosi = {nilai: {}};
      result = {cadangan: 'ringly-uji.sqlite3'};
    } else if (op === 'profile') result = {interaksi: 0, hariAktif: 0, jamAktif: []};
    return {ok: true, json: async () => ({state: structuredClone(state), result})};
  };
  return {state, panggilan};
}

test('M8.1 ingatan exposes per-item edits, source-aware facts, context preview and backup result', async () => {
  const {state, panggilan} = backend();
  const ingatan = await import('../ingatan.js');
  await ingatan.muat();

  assert.equal(await ingatan.tambahFakta('Suka kopi', 'ingat'), true);
  assert.equal(await ingatan.tambahFakta('Suka teh', 'agent'), true);
  assert.deepEqual(ingatan.faktaInfo().map(x => [x.teks, x.sumber]), [['Suka kopi', 'ingat'], ['Suka teh', 'agent']]);
  assert.ok(ingatan.faktaInfo().every(x => x.waktu > 0));

  assert.equal(await ingatan.ubahFakta(0, 'Suka kopi susu'), true);
  assert.deepEqual(ingatan.fakta(), ['Suka kopi susu', 'Suka teh']);
  assert.equal(ingatan.faktaInfo()[0].sumber, 'ingat');
  assert.equal(await ingatan.hapusFakta(1), true);
  assert.deepEqual(ingatan.fakta(), ['Suka kopi susu']);

  await ingatan.preferensi('minuman', 'kopi');
  assert.equal(await ingatan.ubahPreferensi('minuman', 'favorit', 'teh'), true);
  assert.deepEqual((await ingatan.keadaan()).preferensi, {favorit: 'teh'});
  assert.equal(await ingatan.ubahPreferensi('tidak-ada', 'x', 'y'), false);

  await ingatan.pengalaman('Hari pertama');
  await ingatan.pengalaman('Hari kedua');
  assert.equal(await ingatan.ubahPengalaman(1, 'Hari kedua diedit'), true);
  assert.equal(ingatan.pengalamanInfo()[1].teks, 'Hari kedua diedit');
  assert.equal(await ingatan.hapusPengalaman(0), true);
  assert.deepEqual((await ingatan.keadaan()).pengalaman, ['Hari kedua diedit']);

  const pratinjau = ingatan.pratinjauKonteks('kopi');
  assert.deepEqual(pratinjau.fakta, ['Suka kopi susu']);
  assert.deepEqual(pratinjau.preferensi, {favorit: 'teh'});
  assert.equal(typeof ingatan.konteks('kopi'), 'string');

  await ingatan.catatPesan('user', 'Halo');
  await ingatan.catatPesan('assistant', 'Hai');
  await ingatan.catatPesan('user', 'Apa kabar?');
  await ingatan.catatPesan('assistant', 'Baik');
  assert.equal(await ingatan.hapusBalasanTerakhir(), 1);
  assert.deepEqual(ingatan.riwayatLengkap().map(x => x.role), ['user', 'assistant', 'user']);
  assert.equal(await ingatan.potongRiwayat(1), 2);
  assert.equal(ingatan.riwayatLengkap().length, 1);
  assert.equal(await ingatan.hapusBalasanTerakhir(), 0);

  const ekspor = JSON.parse(await ingatan.ekspor());
  assert.equal('faktaInfo' in ekspor, false);
  assert.equal('pengalamanInfo' in ekspor, false);
  assert.equal('jurnal' in ekspor, false);
  assert.equal('kenangan' in ekspor, false);

  const hasil = await ingatan.bersihkan();
  assert.deepEqual(hasil, {cadangan: 'ringly-uji.sqlite3'});
  assert.ok(panggilan.includes('fact_edit') && panggilan.includes('preference_edit') && panggilan.includes('summary_edit') && panggilan.includes('riwayat_potong'));
  assert.equal(state.fakta.length, 0);
});

test('M8.2/M8.3 memory panel renders edit, delete, source markers, preview and backup notice', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const bagian of ['id="memopratinjau"', 'id="memopratinjauisi"', 'Yang Ringly ingat', 'Pratinjau konteks ke otak']) {
    assert.ok(html.includes(bagian), 'elemen pratinjau/panel memori hilang: ' + bagian);
  }
  assert.ok(html.includes('ingatan.faktaInfo?.()'));
  assert.ok(html.includes('ingatan.ubahFakta(i'));
  assert.ok(html.includes('ingatan.ubahPreferensi(k'));
  assert.ok(html.includes('ingatan.ubahPengalaman(i'));
  assert.ok(html.includes('ingatan.hapusPengalaman(i'));
  assert.ok(html.includes('ingatan.pratinjauKonteks?.('));
  assert.ok(html.includes('Cadangan otomatis: backups/'));
  assert.ok(html.includes('SUMBER_LABEL'));
  // batas section yang dipakai test lain tetap utuh
  assert.ok(html.indexOf('function aksiMemori(') < html.indexOf('function tampilMemori('));
  // izin default tidak berubah oleh fitur edit/hapus memori
  assert.ok(html.includes("if (!confirm('Hapus seluruh memori"));
});
