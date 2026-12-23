import assert from 'node:assert/strict';
import {test} from 'node:test';
import {buatPercakapan} from '../percakapan.js';

const flush = () => new Promise(resolve => setImmediate(resolve));

function lingkungan(opsi = {}) {
  const izin = {simpan: true, cloudTeks: true, ...(opsi.izin || {})};
  const S = {history: [], busy: false, talking: false, loading: false, model: opsi.model ?? null};
  const M = {mulaiRespon: 0};
  let turn = 0;
  const panggilan = {saved: [], notes: [], say: [], fakta: [], suara: [], mulaiBicara: 0,
    selesaiBicara: [], hentikanSuara: 0, listen: 0, mic: 0, profil: 0, dorong: [], batal: 0, tutup: 0, ucapkan: 0};
  const elemen = new Map();
  const $ = id => { if (!elemen.has(id)) elemen.set(id, {textContent: ''}); return elemen.get(id); };
  const memori = opsi.memori || {
    siap: () => opsi.memoriSiap ?? true,
    keadaan: () => ({izin: {agent: opsi.agentIzin ?? false}, persona: {nama: 'Ringly'}}),
    async tambahFakta(teks) { panggilan.fakta.push(teks); return true; },
  };
  const agent = opsi.agent || {async jalankan() { panggilan.agent = (panggilan.agent || 0) + 1; }};
  const env = {
    S, M, $,
    note: t => panggilan.notes.push(t),
    say: t => panggilan.say.push(t),
    feel: () => null,
    setEmo: () => {},
    tunda: async () => {},
    speak: async (teks, emosi) => { panggilan.suara.push([teks, emosi]); },
    listen: () => { panggilan.listen++; },
    ubahRasa: async () => {},
    simpleReply: t => 'Balasan sederhana: ' + t,
    suasanaOtak: () => ['senang', 'sedih'],
    konteksOtak: () => '{}',
    konteksMultimodal: () => ({kamera: {}}),
    bingkai: () => opsi.gambar ?? null,
    bisaCloudKamera: () => opsi.cloudKamera ?? false,
    persetujuanTool: async () => false,
    catatRiwayat: async (role, content) => {
      panggilan.saved.push({role, content});
      S.history.push({role, content});
      S.history = S.history.slice(-12);
    },
    tampilMemori: () => {},
    tampilModelPengguna: () => { panggilan.profil++; },
    memoStatus: () => panggilan.memo = (panggilan.memo || 0) + 1,
    micState: () => { panggilan.mic++; },
    mulaiBicara: () => { panggilan.mulaiBicara++; S.talking = true; },
    selesaiBicara: (emo, mine) => { panggilan.selesaiBicara.push([emo, mine]); S.talking = false; },
    antreanTeks: () => ({
      iterator: () => ({}),
      dorong: kalimat => panggilan.dorong.push(kalimat),
      tutup: () => { panggilan.tutup++; },
      batal: () => { panggilan.batal++; },
    }),
    ucapkan: async () => { panggilan.ucapkan++; },
    potongKalimat: (s, akhir) => [s, ''],
    hentikanSuara: () => { panggilan.hentikanSuara++; },
    otak: () => opsi.otak ?? null,
    cfg: () => opsi.cfg ?? null,
    ingatan: () => memori,
    agent: () => agent,
    perasaan: () => null,
    rasaAktif: () => null,
    boleh: (sumber, tujuan) => {
      if (tujuan === undefined) return sumber === 'simpan' ? izin.simpan : true;
      if (tujuan === 'simpan') return izin.simpan;
      if (tujuan === 'cloud') return sumber === 'teks' ? izin.cloudTeks : false;
      return true;
    },
    siapMemori: () => true,
    giliran: () => turn,
    giliranBaru: () => ++turn,
    perbaruiProfil: async () => {},
  };
  return {percakapan: buatPercakapan(env), env, S, M, panggilan, memori, izin, agent};
}

test('cloud permission off skips provider and falls back to local reply', async () => {
  let cloud = 0;
  const otak = {siap: () => true, async jawab() { cloud++; return {teks: 'cloud', emosi: null, ingat: []}; }};
  const h = lingkungan({cfg: {gambar: false}, otak, izin: {cloudTeks: false}});
  await h.percakapan.hear('Halo');
  assert.equal(cloud, 0);
  assert.deepEqual(h.panggilan.saved.map(x => x.role), ['user', 'assistant']);
  assert.equal(h.panggilan.saved[1].content, 'Balasan sederhana: Halo');
  assert.match(h.panggilan.notes.join('\n'), /Izin kirim teks ke cloud mati/);
  assert.equal(h.panggilan.suara.length, 1);
  assert.equal(h.S.busy, false);
});

test('streamed cloud reply queues sentences, updates emotion and respects storage permission for facts', async () => {
  const otak = {
    siap: () => true,
    async jawab(cfg, {onTeks, gambar}) {
      assert.equal(gambar, 'BASE64');
      onTeks('Halo. ', 'Halo. ', 'senang');
      return {teks: 'Halo. Dunia.', emosi: 'senang', ingat: ['Suka kopi']};
    },
  };
  const h = lingkungan({cfg: {gambar: true}, otak, cloudKamera: true, gambar: 'BASE64'});
  await h.percakapan.hear('Hai');
  assert.ok(h.panggilan.dorong.includes('Halo. '));
  assert.equal(h.panggilan.ucapkan, 1);
  assert.deepEqual(h.panggilan.fakta, ['Suka kopi']);
  assert.deepEqual(h.panggilan.selesaiBicara.map(x => x[0]), ['senang']);
  assert.equal(h.S.busy, false);
  assert.equal(h.S.talking, false);
  assert.equal(h.S.kameraDiCloud, null);

  const h2 = lingkungan({cfg: {gambar: false}, otak, izin: {simpan: false}});
  await h2.percakapan.hear('Hai');
  assert.deepEqual(h2.panggilan.fakta, []);
});

test('agent mode requires cloud text and local storage permission', async () => {
  const cfg = {gambar: false};
  const otak = {siap: () => true};
  let calls = 0;
  const agent = {async jalankan() { calls++; }};
  const h = lingkungan({cfg, otak, agent, agentIzin: true, izin: {cloudTeks: false}});
  await h.percakapan.hear('Catat kopi');
  assert.equal(calls, 0);
  assert.match(h.panggilan.notes.join('\n'), /Izin kirim teks ke cloud dimatikan/);
  assert.equal(h.S.busy, false);
  assert.equal(h.S.talking, false);

  const h2 = lingkungan({cfg, otak, agent, agentIzin: true, izin: {simpan: false}});
  await h2.percakapan.hear('Catat kopi');
  assert.equal(calls, 0);
  assert.match(h2.panggilan.notes.join('\n'), /Mode agent membutuhkan izin menyimpan lokal/);
  assert.equal(h2.S.busy, false);
});

test('failed agent is not replayed through another path', async () => {
  let dijalankan = 0;
  const h = lingkungan({
    cfg: {gambar: false}, otak: {siap: () => true}, agentIzin: true,
    agent: {async jalankan() { dijalankan++; throw new Error('provider down'); }},
  });
  await h.percakapan.hear('Catat kopi');
  assert.equal(dijalankan, 1);
  assert.deepEqual(h.panggilan.saved.map(x => x.role), ['user']);
  assert.match(h.panggilan.notes.join('\n'), /Tidak mengulang tindakan/);
  assert.equal(h.panggilan.suara.length, 0);
  assert.equal(h.S.busy, false);
  assert.equal(h.S.talking, false);
});

test('stop aborts in-flight cloud request and ignores late answer', async () => {
  let selesai, sinyal, dipanggil = 0;
  const otak = {
    siap: () => true,
    jawab(cfg, opsi) {
      dipanggil++;
      sinyal = opsi.signal;
      return new Promise(resolve => { selesai = resolve; });
    },
  };
  const h = lingkungan({cfg: {gambar: false}, otak, cloudKamera: true, gambar: 'BASE64'});
  const menunggu = h.percakapan.hear('Halo');
  for (let i = 0; i < 10 && !sinyal; i++) await flush();
  assert.equal(dipanggil, 1);
  assert.ok(h.S.kameraDiCloud);
  h.percakapan.hentikan();
  assert.equal(sinyal.aborted, true);
  assert.equal(h.S.kameraDiCloud, null);
  selesai({teks: 'Jawaban terlambat', emosi: null, ingat: []});
  await menunggu;
  await flush();
  assert.deepEqual(h.panggilan.saved.map(x => x.role), ['user']);
  assert.equal(h.S.busy, false);
  assert.equal(h.S.talking, false);
  assert.ok(h.panggilan.hentikanSuara >= 1);
  assert.ok(h.panggilan.notes.includes('Dihentikan.'));
});

test('local fallback records both turns and speaks without a model', async () => {
  const h = lingkungan();
  await h.percakapan.hear('Halo');
  assert.deepEqual(h.panggilan.saved.map(x => x.role), ['user', 'assistant']);
  assert.deepEqual(h.panggilan.suara, [['Balasan sederhana: Halo', undefined]]);
  assert.equal(h.S.busy, false);
});

test('M2 stale microphone transcript is ignored without starting a turn', async () => {
  const h = lingkungan();
  const lama = {sumber: 'mikrofon', waktu: Date.now() - 40000, berlakuMs: 30000, tersedia: true, status: 'tersedia',
    kualitas: {cukup: true}, keyakinan: null, data: {teks: 'Halo lama'}};
  await h.percakapan.hear('Halo lama', lama);
  assert.equal(h.panggilan.saved.length, 0);
  assert.equal(h.panggilan.say.length, 0);
  assert.equal(h.panggilan.suara.length, 0);
  assert.equal(h.S.busy, false);
  assert.equal(h.S.pengamatanSuara, undefined);
  assert.equal(h.S.ucapan, undefined);
  assert.equal(h.S.ucapanAt, undefined);
  assert.match(h.panggilan.notes.join('\n'), /Transkripsi lama diabaikan; tidak dianggap ucapan baru/);
});

test('M2 fresh microphone transcript is stored as the current speech observation', async () => {
  const h = lingkungan();
  const obs = {sumber: 'mikrofon', waktu: Date.now(), berlakuMs: 30000, tersedia: true, status: 'tersedia',
    kualitas: {cukup: true, jenis: 'ucapan'}, keyakinan: null,
    data: {teks: 'Halo', fitur: {energi: {tersedia: true, label: 'sedang'}}, emosi: null}};
  await h.percakapan.hear('Halo', obs);
  assert.deepEqual(h.panggilan.saved.map(x => x.role), ['user', 'assistant']);
  assert.equal(h.S.pengamatanSuara, obs);
  assert.equal(h.S.ucapan, 'Halo');
  assert.equal(h.S.ucapanAt, obs.waktu);
  assert.equal(h.panggilan.suara.length, 1);
});

test('M2 typed input clears old microphone speech state', async () => {
  const h = lingkungan();
  h.S.pengamatanSuara = {sumber: 'mikrofon', waktu: Date.now(), data: {teks: 'ucapan lama'}};
  h.S.ucapan = 'ucapan lama';
  h.S.ucapanAt = Date.now();
  await h.percakapan.hear('Halo lewat ketikan');
  assert.equal(h.S.pengamatanSuara, null);
  assert.equal(h.S.ucapan, null);
  assert.equal(h.S.ucapanAt, 0);
  assert.deepEqual(h.panggilan.saved.map(x => x.role), ['user', 'assistant']);
  assert.equal(h.S.busy, false);
});
