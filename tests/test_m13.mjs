import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as jurnal from '../jurnal.js';
import * as kegiatan from '../kegiatan.js';
import * as kenangan from '../kenangan.js';
import * as i18n from '../i18n.js';
import {buatPercakapan} from '../percakapan.js';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const baca = nama => readFileSync(new URL('../' + nama, import.meta.url), 'utf8');
const tunggu = () => new Promise(resolve => setImmediate(resolve));

function storagePalsu() {
  const data = new Map();
  return {data, getItem: k => data.has(k) ? data.get(k) : null,
    setItem: (k, v) => data.set(k, String(v)), removeItem: k => data.delete(k)};
}

function elemen(gagal = () => true) {
  const panggilan = [];
  const state = {
    jurnal: [{id: 1, hari: '2026-12-24', teks: 'Hari sebelumnya', waktu: 1700000000000}],
    kenangan: [{id: 1, nama: 'Senyum', file: '1-abcdef.png', ukuran: 120, waktu: 1700000000000}],
  };
  let nextId = 10, now = 1700000000000;
  const ingatan = {
    siap: () => true,
    muat: async () => state,
    keadaan: () => structuredClone({fakta: [], faktaInfo: [], riwayat: [], pengalaman: [], pengalamanInfo: [], aktivitas: [],
      persona: {nama: 'Ringly', sifat: 'hangat'}, izin: {agent: false, proaktif: false}}),
    ekspor: async pilihan => JSON.stringify({aplikasi: 'Endearingly', jenis: 'ringly-memori',
      ...(pilihan?.sertakanJurnal ? {jurnal: state.jurnal} : {}),
      ...(pilihan?.sertakanKenangan ? {kenangan: state.kenangan} : {})}),
    jurnal: () => state.jurnal.map(x => ({...x})),
    kenangan: () => state.kenangan.map(x => ({...x})),
    simpanJurnal: async (hari, teks) => {
      panggilan.push(['journal_add', hari, teks]);
      if (!gagal()) throw new Error('Izin menyimpan lokal dimatikan');
      const ada = state.jurnal.find(x => x.hari === hari);
      if (ada) { ada.teks = teks; ada.waktu = now; return true; }
      state.jurnal.push({id: nextId++, hari, teks, waktu: now}); return true;
    },
    ubahJurnal: async (id, teks) => {
      panggilan.push(['journal_edit', id, teks]);
      if (!gagal()) throw new Error('Izin menyimpan lokal dimatikan');
      const ada = state.jurnal.find(x => x.id === id);
      if (!ada) return false;
      ada.teks = teks; ada.waktu = now; return true;
    },
    hapusJurnal: async id => {
      panggilan.push(['journal_delete', id]);
      const i = state.jurnal.findIndex(x => x.id === id);
      if (i < 0) return false;
      state.jurnal.splice(i, 1); return true;
    },
    simpanKenangan: async (nama, base64) => {
      panggilan.push(['keepsake_save', nama, base64]);
      if (!gagal()) throw new Error('Izin menyimpan lokal dimatikan');
      state.kenangan.unshift({id: nextId++, nama, file: nextId + '-fedcba.png', ukuran: 120, waktu: now}); return true;
    },
    hapusKenangan: async id => {
      panggilan.push(['keepsake_delete', id]);
      const i = state.kenangan.findIndex(x => x.id === id);
      if (i < 0) return false;
      state.kenangan.splice(i, 1); return true;
    },
  };
  return {ingatan, state, panggilan};
}

function konteksUi({ingatan, boleh = () => true} = {}) {
  class El {
    constructor(tag) { this.tagName = tag; this.children = []; this.attrs = {}; this.className = '';
      this.textContent = ''; this.value = ''; this.checked = false; this.disabled = false; this.hidden = false;
      this.src = ''; this.alt = ''; this.title = ''; this.type = ''; }
    setAttribute(k, v) { this.attrs[k] = v; }
    getAttribute(k) { return this.attrs[k] ?? null; }
    append(...xs) { this.children.push(...xs); }
    appendChild(x) { this.children.push(x); return x; }
    replaceChildren(...xs) { this.children = [...xs]; }
  }
  const ids = new Map(), controls = [];
  const $ = id => { if (!ids.has(id)) { const e = new El('div'); e.id = id; ids.set(id, e); controls.push(e); } return ids.get(id); };
  const initial = ['jurnallist', 'jurnalstatus', 'jurnalaktif', 'kenangandaftar', 'kenanganstatus', 'kenangannama', 'kegiatankartu'];
  for (const id of initial) $(id);
  const document = {createElement: tag => new El(tag), querySelectorAll: () => []};
  const storage = storagePalsu();
  const jurnalCtl = new El('input'), kenanganCtl = new El('button');
  const sandbox = {
    ingatan, memoriSiap: true, boleh, document, $, localStorage: storage,
    urutkanRasa: fn => Promise.resolve().then(fn),
    labelWaktu: () => '24 Des 10.00',
    confirm: () => true, prompt: () => null, console,
  };
  const ctx = vm.createContext(sandbox);
  const awal = html.indexOf('let modulJurnal = null, modulKegiatan = null');
  const akhir = html.indexOf("siapJurnal = import('/jurnal.js')", awal);
  assert.ok(awal > 0 && akhir > awal);
  new vm.Script(html.slice(awal, akhir)).runInContext(ctx);
  return {ctx, sandbox, $, ids, storage, jurnalCtl, kenanganCtl};
}

function teksDari(n, kumpul = []) {
  if (!n || typeof n === 'string') { if (typeof n === 'string') kumpul.push(n); return kumpul; }
  if (n.textContent) kumpul.push(n.textContent);
  if (n.src) kumpul.push(n.src);
  if (n.alt) kumpul.push(n.alt);
  for (const c of n.children || []) teksDari(c, kumpul);
  return kumpul;
}
const semuaTeks = n => teksDari(n).join(' | ');
const semuaNode = (n, out = []) => {
  if (!n || typeof n === 'string') return out;
  out.push(n);
  for (const c of n.children || []) semuaNode(c, out);
  return out;
};

test('M13 1 ingatan exports exclude journal and keepsakes unless explicitly selected; wrappers save and delete', async () => {
  const state = {versi: 2, fakta: ['Suka kopi'], faktaInfo: [{teks: 'Suka kopi', sumber: 'manual', waktu: 1}],
    riwayat: [], preferensi: {minuman: 'kopi'}, persona: {nama: 'Ringly', sifat: 'hangat'},
    izin: {agent: true, proaktif: true}, pengalaman: [], pengalamanInfo: [], aktivitas: [],
    tugas: [{id: 1}], emosi: {nilai: {}}, jurnal: [{id: 3, hari: '2026-12-25', teks: 'Hari tenang', waktu: 1700000000000}],
    kenangan: [{id: 7, nama: 'Senyum', file: '1700000000000-abcdef.png', ukuran: 120, waktu: 1700000000000}]};
  let nextId = 20;
  const panggilan = [];
  const realFetch = globalThis.fetch;
  globalThis.localStorage = storagePalsu();
  globalThis.fetch = async (url, options) => {
    const {op, args} = JSON.parse(options.body);
    panggilan.push([op, args]);
    let result = null;
    if (op === 'journal_add') {
      const ada = state.jurnal.find(x => x.hari === args.hari);
      if (ada) { ada.teks = args.teks; ada.waktu = ++nextId; } else state.jurnal.unshift({id: nextId++, hari: args.hari, teks: args.teks, waktu: nextId});
      result = true;
    } else if (op === 'journal_edit') {
      const ada = state.jurnal.find(x => x.id === args.id);
      if (ada) { ada.teks = args.teks; result = true; } else result = false;
    } else if (op === 'journal_delete') {
      const i = state.jurnal.findIndex(x => x.id === args.id);
      if (i >= 0) { state.jurnal.splice(i, 1); result = true; } else result = false;
    } else if (op === 'keepsake_save') {
      state.kenangan.unshift({id: nextId++, nama: args.nama, file: nextId + '-abcdef.png', ukuran: 10, waktu: nextId}); result = true;
    } else if (op === 'keepsake_delete') {
      const i = state.kenangan.findIndex(x => x.id === args.id);
      if (i >= 0) { state.kenangan.splice(i, 1); result = true; } else result = false;
    }
    return {ok: true, json: async () => ({state: structuredClone(state), result})};
  };
  try {
    const ingatan = await import('../ingatan.js');
    await ingatan.muat();
    const dasar = JSON.parse(await ingatan.ekspor());
    assert.equal('jurnal' in dasar, false);
    assert.equal('kenangan' in dasar, false);
    assert.equal('izin' in dasar, false);
    assert.equal('tugas' in dasar, false);
    assert.equal('faktaInfo' in dasar, false);
    assert.equal('pengalamanInfo' in dasar, false);
    assert.deepEqual(dasar.fakta, ['Suka kopi']);

    const denganJurnal = JSON.parse(await ingatan.ekspor({sertakanJurnal: true}));
    assert.deepEqual(denganJurnal.jurnal.map(x => x.hari), ['2026-12-25']);
    assert.equal('kenangan' in denganJurnal, false);
    const denganKenangan = JSON.parse(await ingatan.ekspor({sertakanKenangan: true}));
    assert.equal('jurnal' in denganKenangan, false);
    assert.deepEqual(denganKenangan.kenangan.map(x => x.nama), ['Senyum']);
    const keduanya = JSON.parse(await ingatan.ekspor({sertakanJurnal: true, sertakanKenangan: true}));
    assert.equal(keduanya.jurnal.length, 1);
    assert.equal(keduanya.kenangan.length, 1);
    const bukanBoolean = JSON.parse(await ingatan.ekspor({sertakanJurnal: 'ya'}));
    assert.equal('jurnal' in bukanBoolean, false);

    assert.equal(await ingatan.simpanJurnal('2026-12-25', 'Hari tenang versi baru'), true);
    assert.equal(ingatan.jurnal()[0].teks, 'Hari tenang versi baru');
    assert.equal(await ingatan.ubahJurnal(3, 'Diedit'), true);
    assert.equal(ingatan.jurnal().find(x => x.id === 3).teks, 'Diedit');
    assert.equal(await ingatan.hapusJurnal(3), true);
    assert.equal(ingatan.jurnal().some(x => x.id === 3), false);

    const b64 = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]).toString('base64');
    assert.equal(await ingatan.simpanKenangan('Gambar baru', b64), true);
    assert.equal(ingatan.kenangan()[0].nama, 'Gambar baru');
    const idBaru = ingatan.kenangan()[0].id;
    assert.equal(await ingatan.hapusKenangan(idBaru), true);
    assert.equal(ingatan.kenangan().some(x => x.id === idBaru), false);
    assert.ok(panggilan.some(([op]) => op === 'journal_add'));
    assert.ok(panggilan.some(([op]) => op === 'journal_edit'));
    assert.ok(panggilan.some(([op]) => op === 'journal_delete'));
    assert.ok(panggilan.some(([op]) => op === 'keepsake_save'));
    assert.ok(panggilan.some(([op]) => op === 'keepsake_delete'));
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('M13 2 journal summary is deterministic, local-day bounded, and never calls network/model', () => {
  const target = new Date(2026, 11, 25, 10, 30).getTime();
  const kemarin = new Date(2026, 11, 24, 10, 30).getTime();
  assert.equal(jurnal.tanggalHari(target), '2026-12-25');
  assert.equal(jurnal.hariValid('2026-12-25'), true);
  assert.equal(jurnal.hariValid('2024-02-29'), true);
  for (const salah of ['2026-02-29', '2026-02-30', '2026-13-01', '2026-00-10', '25-12-2026', '', null, undefined]) {
    assert.equal(jurnal.hariValid(salah), false, String(salah));
  }
  assert.equal(jurnal.hariSama(target, '2026-12-25'), true);
  assert.equal(jurnal.hariSama(kemarin, '2026-12-25'), false);
  assert.equal(jurnal.hariSama(0, '2026-12-25'), false);

  const input = {
    hari: '2026-12-25', sekarang: target,
    faktaInfo: [{teks: 'Suka teh', waktu: target}, {teks: 'Fakta lama', waktu: kemarin}],
    pengalamanInfo: [{teks: 'Hari tenang', waktu: target}, {teks: 'Pengalaman lama', waktu: kemarin}],
    aktivitas: [{jenis: 'obrolan', teks: 'a', waktu: target}, {jenis: 'obrolan', teks: 'b', waktu: target},
      {jenis: 'sesi', teks: 'c', waktu: target}, {jenis: 'proaktif', teks: 'd', waktu: kemarin}],
    riwayat: [{role: 'user', content: 'Halo Ringly', waktu: target}, {role: 'assistant', content: 'Hai juga', waktu: target},
      {role: 'user', content: 'Apa kabar?', waktu: target}, {role: 'user', content: 'Pesan kemarin', waktu: kemarin}],
  };
  const satu = jurnal.ringkasLokal(input);
  const dua = jurnal.ringkasLokal(input);
  assert.equal(satu, dua);
  assert.match(satu, /^Jurnal 2026-12-25\./);
  assert.match(satu, /3 pesan tercatat \(2 dari pengguna, 1 balasan Ringly\)/);
  assert.match(satu, /Halo Ringly/);
  assert.match(satu, /Apa kabar\?/);
  assert.ok(!satu.includes('Pesan kemarin'));
  assert.match(satu, /Fakta baru yang tersimpan: Suka teh\./);
  assert.ok(!satu.includes('Fakta lama'));
  assert.match(satu, /Ringkasan pengalaman: Hari tenang\./);
  assert.ok(!satu.includes('Pengalaman lama'));
  assert.match(satu, /Aktivitas: 2 obrolan, 1 sesi\./);
  assert.ok(!satu.includes('sapaan proaktif'));
  assert.ok(satu.includes(jurnal.CATATAN));
  assert.match(satu, /tanpa memanggil model/);

  const kosong = jurnal.ringkasLokal({hari: '2026-12-25', sekarang: target, faktaInfo: [], pengalamanInfo: [], aktivitas: [], riwayat: []});
  assert.match(kosong, /Belum ada percakapan/);
  assert.ok(kosong.includes(jurnal.CATATAN));
  assert.throws(() => jurnal.ringkasLokal({hari: '2026-02-30'}), /Tanggal jurnal tidak valid/);
  assert.throws(() => jurnal.tanggalHari('bukan tanggal'), /Waktu tidak valid/);

  const banyak = {
    hari: '2026-12-25', sekarang: target,
    faktaInfo: Array.from({length: 20}, (_, i) => ({teks: 'Fakta ' + i + ' ' + 'x'.repeat(300), waktu: target})),
    pengalamanInfo: Array.from({length: 20}, (_, i) => ({teks: 'Pengalaman ' + i + ' ' + 'y'.repeat(300), waktu: target})),
    aktivitas: [{jenis: 'tool', teks: 'z', waktu: target}],
    riwayat: Array.from({length: 10}, (_, i) => ({role: 'user', content: 'Pesan ' + i + ' ' + 'w'.repeat(300), waktu: target})),
  };
  const panjang = jurnal.ringkasLokal(banyak);
  assert.ok(panjang.length <= jurnal.MAKS_TEKS);
  assert.ok(panjang.startsWith('Jurnal 2026-12-25.'));

  const keadaan = {faktaInfo: input.faktaInfo, pengalamanInfo: input.pengalamanInfo, aktivitas: input.aktivitas, riwayat: input.riwayat};
  assert.equal(jurnal.ringkasDariKeadaan(keadaan, {hari: '2026-12-25', sekarang: target}), satu);
  const kode = baca('jurnal.js');
  for (const terlarang of ['fetch(', 'XMLHttpRequest', 'localStorage', 'https://', 'http://', 'import ']) {
    assert.ok(!kode.includes(terlarang), 'jurnal.js should stay local: ' + terlarang);
  }
});

test('M13 3 offline activities are deterministic choices, reflective, and praise from journal', () => {
  assert.ok(kegiatan.KARTU.length >= 8);
  assert.equal(new Set(kegiatan.KARTU.map(k => k.id)).size, kegiatan.KARTU.length);
  assert.ok(kegiatan.KARTU.every(k => k.judul && k.teks && k.ajakan));
  assert.ok(kegiatan.HARAPAN.length >= 8);
  assert.ok(kegiatan.PUJIAN.length >= 5);

  assert.equal(kegiatan.pilihanAcak(['a', 'b', 'c'], () => 0), 'a');
  assert.equal(kegiatan.pilihanAcak(['a', 'b', 'c'], () => 0.999999), 'c');
  assert.equal(kegiatan.pilihanAcak(['a', 'b'], () => Number.NaN), 'a');
  assert.equal(kegiatan.pilihanAcak(['a', 'b'], () => -5), 'a');
  assert.equal(kegiatan.pilihanAcak(['a', 'b'], () => 5), 'b');
  assert.throws(() => kegiatan.pilihanAcak([], () => 0), /kosong/);

  const kartu = kegiatan.tarikTarot(() => 0);
  assert.equal(kartu.jenis, 'kartu-renungan');
  assert.equal(kartu.id, kegiatan.KARTU[0].id);
  assert.equal(kartu.teks, kegiatan.KARTU[0].teks);
  assert.match(kartu.catatan, /bukan ramalan/);
  assert.match(kartu.catatan, /bukan perjudian/);
  assert.equal(kartu.sumber, 'lokal');

  const harapan = kegiatan.tarikHarapan(() => 0);
  assert.equal(harapan.jenis, 'harapan');
  assert.equal(harapan.teks, kegiatan.HARAPAN[0]);
  assert.equal(harapan.sumber, 'lokal');

  const umum = kegiatan.pujianDariJurnal([], () => 0);
  assert.equal(umum.sumber, 'umum');
  assert.equal(umum.teks, kegiatan.PUJIAN[0]);
  const pujian = kegiatan.pujianDariJurnal([
    {hari: '2026-12-25', teks: 'Hari ini aku berhasil istirahat. Kalimat kedua tidak dikutip.'},
    {hari: '2026-12-24', teks: 'Kemarin biasa saja.'},
  ], () => 0);
  assert.equal(pujian.sumber, 'jurnal');
  assert.equal(pujian.hari, '2026-12-25');
  assert.equal(pujian.kutipan, 'Hari ini aku berhasil istirahat.');
  assert.match(pujian.teks, /Hari ini aku berhasil istirahat\./);
  assert.ok(!pujian.teks.includes('Kalimat kedua'));
  assert.match(pujian.catatan, /tidak dikirim ke mana pun/);
  assert.ok(semuaTeks({children: [{textContent: pujian.teks}]}).length > 0);

  const kode = baca('kegiatan.js');
  for (const terlarang of ['fetch(', 'XMLHttpRequest', 'localStorage', 'https://', 'http://', 'import ']) {
    assert.ok(!kode.includes(terlarang), 'kegiatan.js should stay offline: ' + terlarang);
  }
});

test('M13 4 keepsake canvas capture validates PNG data URLs, names and 4 MB limit', () => {
  assert.equal(kenangan.formatUkuran(0), '0 B');
  assert.equal(kenangan.formatUkuran(512), '512 B');
  assert.equal(kenangan.formatUkuran(2048), '2.0 KB');
  assert.equal(kenangan.formatUkuran(1024 * 1024), '1.00 MB');
  assert.equal(kenangan.formatUkuran(-1), '0 B');

  const bytes = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13];
  const b64 = Buffer.from(bytes).toString('base64');
  assert.equal(kenangan.ukuranBase64(b64), bytes.length);
  assert.throws(() => kenangan.ukuranBase64('bukan base64!'), /bukan base64/);
  assert.throws(() => kenangan.ukuranBase64('abc'), /bukan base64/);

  const hasil = kenangan.pisahkanDataUrl(kenangan.AWALAN_PNG + b64);
  assert.equal(hasil.base64, b64);
  assert.equal(hasil.ukuran, bytes.length);
  assert.throws(() => kenangan.pisahkanDataUrl('data:image/jpeg;base64,' + b64), /Hanya gambar PNG/);
  assert.throws(() => kenangan.pisahkanDataUrl(kenangan.AWALAN_PNG), /kosong/);
  assert.throws(() => kenangan.pisahkanDataUrl(kenangan.AWALAN_PNG + Buffer.from('bukan png sama sekali').toString('base64')), /bukan PNG/);
  assert.throws(() => kenangan.pisahkanDataUrl(kenangan.AWALAN_PNG + 'A'.repeat(6 * 1024 * 1024)), /terlalu besar/);
  assert.throws(() => kenangan.pisahkanDataUrl(null), /tidak valid/);

  assert.equal(kenangan.namaKenangan('  senyum   hari ini \n '), 'senyum hari ini');
  assert.equal(kenangan.namaKenangan('', new Date(2026, 11, 25, 9, 5).getTime()), 'Kenangan 2026-12-25 09.05');
  assert.equal(kenangan.namaKenangan('x'.repeat(80)).length, 80);
  assert.throws(() => kenangan.namaKenangan('x'.repeat(81)), /terlalu panjang/);

  assert.throws(() => kenangan.tangkapKanvas(null), /belum siap/);
  assert.throws(() => kenangan.tangkapKanvas({width: 0, height: 10, toDataURL: () => ''}), /belum siap/);
  assert.throws(() => kenangan.tangkapKanvas({width: 10, height: 10, toDataURL: () => { throw new Error('canvas rusak'); }}), /Gagal mengambil/);
  let dipanggil = 0;
  assert.throws(() => kenangan.siapkanDariKanvas({width: 10, height: 10, toDataURL: () => { dipanggil++; return kenangan.AWALAN_PNG + b64; }},
    {nama: 'x'.repeat(81)}), /terlalu panjang/);
  assert.equal(dipanggil, 0);

  const kanvas = {width: 320, height: 240, toDataURL: tipe => { assert.equal(tipe, 'image/png'); return kenangan.AWALAN_PNG + b64; }};
  const siap = kenangan.siapkanDariKanvas(kanvas, {nama: '  senyum  ', sekarang: 123});
  assert.deepEqual(siap, {nama: 'senyum', base64: b64, ukuran: bytes.length});

  const kode = baca('kenangan.js');
  for (const terlarang of ['fetch(', 'XMLHttpRequest', 'localStorage', 'https://', 'http://', 'import ']) {
    assert.ok(!kode.includes(terlarang), 'kenangan.js should stay local: ' + terlarang);
  }
});

test('M13 5 i18n dictionaries are complete, fallback to id, persist and apply to UI keys', () => {
  const kunciId = Object.keys(i18n.TERJEMAHAN.id).sort();
  assert.deepEqual(Object.keys(i18n.TERJEMAHAN.en).sort(), kunciId);
  assert.deepEqual(Object.keys(i18n.TERJEMAHAN.ja).sort(), kunciId);
  assert.deepEqual(Object.keys(i18n.TERJEMAHAN.ko).sort(), kunciId);
  assert.ok(kunciId.every(k => i18n.TERJEMAHAN.id[k] && i18n.TERJEMAHAN.en[k] && i18n.TERJEMAHAN.ja[k] && i18n.TERJEMAHAN.ko[k]));
  assert.deepEqual([...i18n.BAHASA], ['id', 'en', 'ja', 'ko']);
  assert.equal(i18n.normalisasiBahasa(' EN '), 'en');
  assert.equal(i18n.normalisasiBahasa('ja'), 'ja');
  assert.equal(i18n.normalisasiBahasa('ko'), 'ko');
  assert.equal(i18n.normalisasiBahasa('fr'), 'id');
  assert.equal(i18n.normalisasiBahasa(null), 'id');
  assert.equal(i18n.teks('bangunkan', 'en'), 'Wake up');
  assert.equal(i18n.teks('bangunkan', 'ko'), '깨우기');
  assert.equal(i18n.teks('tidakAda', 'en', 'cadangan'), 'cadangan');

  const storage = storagePalsu();
  assert.equal(i18n.muatBahasa(storage), 'id');
  storage.setItem(i18n.KUNCI, 'en');
  assert.equal(i18n.muatBahasa(storage), 'en');
  storage.setItem(i18n.KUNCI, 'xx');
  assert.equal(i18n.muatBahasa(storage), 'id');
  assert.equal(i18n.muatBahasa({getItem() { throw new Error('rusak'); }}), 'id');
  assert.equal(i18n.simpanBahasa('JA', storage), 'ja');
  assert.equal(storage.getItem(i18n.KUNCI), 'ja');
  assert.equal(i18n.simpanBahasa('fr', storage), 'id');
  assert.equal(storage.getItem(i18n.KUNCI), 'id');

  const label = {textContent: 'Bangunkan', attrs: {'data-i18n': 'bangunkan'}, getAttribute(k) { return this.attrs[k] ?? null; }};
  const input = {attrs: {'data-i18n-placeholder': 'ketikPesan'}, getAttribute(k) { return this.attrs[k] ?? null; }, setAttribute(k, v) { this.attrs[k] = v; }};
  const takDikenal = {textContent: 'Tetap', attrs: {'data-i18n': 'kunciTidakAda'}, getAttribute(k) { return this.attrs[k] ?? null; }};
  const root = {querySelectorAll: sel => sel === '[data-i18n]' ? [label, takDikenal] : sel === '[data-i18n-placeholder]' ? [input] : []};
  const doc = {documentElement: {lang: 'id'}};
  assert.equal(i18n.pasang(root, 'en', doc), 'en');
  assert.equal(label.textContent, 'Wake up');
  assert.equal(takDikenal.textContent, 'Tetap');
  assert.equal(input.attrs.placeholder, 'Type a message');
  assert.equal(doc.documentElement.lang, 'en');
  assert.equal(i18n.pasang(root, 'xx', doc), 'id');
  assert.equal(label.textContent, 'Bangunkan');
  assert.equal(input.attrs.placeholder, 'Ketik pesan');
  assert.equal(doc.documentElement.lang, 'id');
  assert.equal(i18n.pasang(null, 'ja', doc), 'ja');

  const dipakai = [...html.matchAll(/data-i18n(?:-placeholder)?="([^"]+)"/g)].map(m => m[1]);
  assert.ok(dipakai.length >= 20);
  for (const k of new Set(dipakai)) assert.ok(Object.hasOwn(i18n.TERJEMAHAN.id, k), 'missing i18n key: ' + k);
  const kode = baca('i18n.js');
  for (const terlarang of ['fetch(', 'XMLHttpRequest', 'https://', 'http://']) {
    assert.ok(!kode.includes(terlarang), 'i18n.js should not use network: ' + terlarang);
  }
});

test('M13 6 conversation calls optional journal hook after assistant persistence in all reply flows', async () => {
  const buat = opsi => {
    const izin = {simpan: true, cloudTeks: true, ...(opsi.izin || {})};
    const S = {history: [], busy: false, talking: false, loading: false, model: null};
    const M = {mulaiRespon: 0};
    let turn = 0;
    const panggilan = {saved: [], jurnal: 0};
    const $ = () => ({textContent: ''});
    const memori = {siap: () => true,
      keadaan: () => ({izin: {agent: opsi.agentIzin ?? false}, persona: {nama: 'Ringly'}}),
      async tambahFakta() { return true; }};
    const agent = opsi.agent || {async jalankan() { return {teks: 'Selesai', emosi: 'senang', evaluasi: null}; }};
    const env = {S, M, $,
      note: () => {}, say: () => {}, feel: () => null, setEmo: () => {}, tunda: async () => {},
      speak: async () => {}, listen: () => {}, ubahRasa: async () => {}, simpleReply: t => 'Lokal: ' + t,
      suasanaOtak: () => ['senang'], konteksOtak: () => '{}', konteksMultimodal: () => ({kamera: {}}),
      bingkai: () => null, bisaCloudKamera: () => false, persetujuanTool: async () => false,
      catatRiwayat: async (role, content) => { panggilan.saved.push({role, content}); },
      tampilMemori: () => {}, tampilModelPengguna: () => {}, memoStatus: () => {}, micState: () => {},
      mulaiBicara: () => { S.talking = true; }, selesaiBicara: () => { S.talking = false; },
      antreanTeks: () => ({iterator: () => ({}), dorong: () => {}, tutup: () => {}, batal: () => {}}),
      ucapkan: async () => {}, potongKalimat: s => [s, ''], hentikanSuara: () => {},
      otak: () => opsi.otak ?? null, cfg: () => opsi.cfg ?? null, ingatan: () => memori, agent: () => agent,
      perasaan: () => null, rasaAktif: () => null,
      boleh: (sumber, tujuan) => {
        if (tujuan === undefined) return sumber === 'simpan' ? izin.simpan : true;
        if (tujuan === 'simpan') return izin.simpan;
        if (tujuan === 'cloud') return sumber === 'teks' ? izin.cloudTeks : false;
        return true;
      },
      siapMemori: () => true, giliran: () => turn, giliranBaru: () => ++turn, perbaruiProfil: async () => {},
      mcp: () => null,
      ...(opsi.jurnalOtomatis === undefined ? {} : {jurnalOtomatis: opsi.jurnalOtomatis}),
    };
    if (!opsi.tanpaHook) {
      const asli = env.jurnalOtomatis;
      env.jurnalOtomatis = () => { panggilan.jurnal++; return asli?.(); };
    }
    return {percakapan: buatPercakapan(env), panggilan, S};
  };

  const lokal = buat({});
  await lokal.percakapan.hear('Halo');
  assert.equal(lokal.panggilan.jurnal, 1);
  assert.deepEqual(lokal.panggilan.saved.map(x => x.role), ['user', 'assistant']);

  const otak = {siap: () => true, async jawab() { return {teks: 'Halo dari cloud.', emosi: 'senang', ingat: []}; }};
  const cloud = buat({cfg: {gambar: false}, otak});
  await cloud.percakapan.hear('Hai');
  assert.equal(cloud.panggilan.jurnal, 1);
  assert.equal(cloud.panggilan.saved.at(-1).content, 'Halo dari cloud.');

  const agen = buat({cfg: {gambar: false}, otak, agentIzin: true});
  await agen.percakapan.hear('Tolong baca konteks');
  assert.equal(agen.panggilan.jurnal, 1);
  assert.equal(agen.panggilan.saved.at(-1).content, 'Selesai');

  const tanpaHook = buat({tanpaHook: true});
  await tanpaHook.percakapan.hear('Halo');
  assert.equal(tanpaHook.panggilan.saved.length, 2);

  const error = buat({jurnalOtomatis: () => { throw new Error('jurnal rusak'); }});
  await error.percakapan.hear('Halo');
  assert.equal(error.panggilan.saved.length, 2);
  assert.equal(error.S.busy, false);
});

test('M13 7 index UI panels expose opt-in journal/keepsake/activities/i18n and local limits', () => {
  for (const id of ['paneljurnal', 'jurnalaktif', 'jurnalbuat', 'jurnalmuat', 'jurnalstatus', 'jurnallist',
    'panelkenangan', 'kenangannama', 'kenangansimpan', 'kenanganmuat', 'kenanganstatus', 'kenangandaftar',
    'panelkegiatan', 'kegiatantarot', 'kegiatanharapan', 'kegiatanpujian', 'kegiatankartu',
    'panelbahasa', 'bahasa', 'memoeksporjurnal', 'memoeksporkenangan']) {
    assert.ok(html.includes('id="' + id + '"'), 'missing #' + id);
  }
  const panel = html.slice(html.indexOf('data-i18n="grupJurnal"'), html.indexOf('<h3 class="grup">Suara'));
  assert.match(panel, /tanpa memanggil model/i);
  assert.match(panel, /tidak pernah diunggah/i);
  assert.match(panel, /tidak ikut ekspor memori/i);
  assert.match(panel, /120 hari/i);
  assert.match(panel, /persetujuan/i);
  assert.match(panel, /data\/kenangan\//);
  assert.match(panel, /maksimal 4 MB/i);
  assert.match(panel, /30 kenangan/i);
  assert.match(panel, /bukan ramalan atau perjudian/i);
  assert.match(panel, /lokal tanpa jaringan/i);
  assert.match(html, /<select id="bahasa"[\s\S]*?value="id"[\s\S]*?value="en"[\s\S]*?value="ja"[\s\S]*?value="ko"/);
  assert.ok(html.includes('ingatan.ekspor({sertakanJurnal, sertakanKenangan})'));
  assert.ok(html.includes('memoEksporJurnal'));
  assert.ok(html.includes('memoEksporKenangan'));
  assert.ok(html.includes("siapJurnal = import('/jurnal.js')"));
  assert.ok(html.includes("siapKenangan = import('/kenangan.js')"));
  assert.ok(html.includes("siapKegiatan = import('/kegiatan.js')"));
  assert.ok(html.includes("siapBahasa = import('/i18n.js')"));
  assert.ok(html.includes('jurnalOtomatis: () => { jurnalOtomatis().catch(() => {}); }'));
  assert.ok(html.includes('#paneljurnal input,#paneljurnal button'));
  assert.ok(html.includes('#panelkenangan input,#panelkenangan button'));
  assert.ok(html.includes('#panelkegiatan button'));
  assert.ok(html.includes("confirm('Simpan kenangan"));
  assert.ok(html.includes("tidak diunggah ke cloud"));
  assert.ok(html.includes('tanpa menimpa jurnal yang sudah ada'));
  assert.ok(html.includes('<h3 class="grup">Suara &amp; aksesibilitas</h3>'));
  assert.ok(html.indexOf('<details id="panelmcp">') < html.indexOf('data-i18n="grupJurnal"') &&
    html.indexOf('data-i18n="grupJurnal"') < html.indexOf('<h3 class="grup">Suara &amp; aksesibilitas</h3>'));

  const awal = html.indexOf('/* ---------- jurnal, kenangan, kegiatan offline, bahasa ---------- */');
  const akhir = html.indexOf('/* ---------- izin data dan sensor ---------- */', awal);
  assert.ok(awal > 0 && akhir > awal);
  const kode = html.slice(awal, akhir);
  assert.ok(kode.includes('ringkasDariKeadaan'));
  assert.ok(kode.includes('simpanKenanganSekarang'));
  assert.ok(kode.includes('data/kenangan/'));
  assert.ok(kode.includes('localStorage'));
  for (const terlarang of ['innerHTML', 'fetch(', 'XMLHttpRequest', 'getUserMedia']) {
    assert.ok(!kode.includes(terlarang), 'M13 UI code should not use ' + terlarang);
  }
  for (const atribut of ['id="bangun"', 'id="start"', 'id="kirim"', 'id="text"', 'id="chatjudul"', 'id="chatkosong"']) {
    const potong = html.slice(html.indexOf(atribut), html.indexOf('>', html.indexOf(atribut)));
    assert.match(potong, /data-i18n(?:-placeholder)?=/, atribut + ' needs i18n attribute');
  }
});

test('M13 8 M13 UI smoke: journal render/edit/delete/compose, keepsake confirm/save/delete, offline activities', async () => {
  const {ingatan, state, panggilan} = elemen();
  const ui = konteksUi({ingatan});
  const {ctx, $, sandbox} = ui;
  ctx.__jurnalMod = jurnal;
  ctx.__kenanganMod = kenangan;
  ctx.__kegiatanMod = kegiatan;
  vm.runInContext('modulJurnal = __jurnalMod; modulKenangan = __kenanganMod; modulKegiatan = __kegiatanMod;', ctx);

  vm.runInContext('renderJurnal()', ctx);
  let isi = semuaTeks($('jurnallist'));
  assert.ok(isi.includes('2026-12-24'));
  assert.ok(isi.includes('Hari sebelumnya'));
  let tombol = semuaNode($('jurnallist')).filter(n => n.tagName === 'button');
  assert.deepEqual(tombol.map(b => b.textContent).sort(), ['Hapus', 'Ubah']);

  let promptBaru = 'Diedit dari UI';
  sandbox.prompt = () => promptBaru;
  tombol.find(b => b.textContent === 'Ubah').onclick();
  await tunggu(); await tunggu();
  assert.equal(state.jurnal[0].teks, 'Diedit dari UI');
  assert.ok(panggilan.some(([op, id, teks]) => op === 'journal_edit' && id === 1 && teks === 'Diedit dari UI'));
  assert.ok(semuaTeks($('jurnallist')).includes('Diedit dari UI'));

  sandbox.confirm = () => false;
  tombol = semuaNode($('jurnallist')).filter(n => n.tagName === 'button');
  tombol.find(b => b.textContent === 'Hapus').onclick();
  await tunggu();
  assert.equal(state.jurnal.length, 1);
  sandbox.confirm = () => true;
  tombol = semuaNode($('jurnallist')).filter(n => n.tagName === 'button');
  tombol.find(b => b.textContent === 'Hapus').onclick();
  await tunggu(); await tunggu();
  assert.equal(state.jurnal.length, 0);
  assert.ok(semuaTeks($('jurnallist')).includes('Belum ada jurnal'));

  // compose manual once for today, then reject overwrite when confirmation is denied
  const hariIni = jurnal.tanggalHari(Date.now());
  assert.equal(await vm.runInContext('susunJurnal(true)', ctx), true);
  assert.equal(state.jurnal.length, 1);
  assert.equal(state.jurnal[0].hari, hariIni);
  assert.ok(state.jurnal[0].teks.startsWith('Jurnal ' + hariIni + '.'));
  assert.match($('jurnalstatus').textContent, /tersimpan di SQLite lokal/);
  const jumlahSimpan = panggilan.filter(([op]) => op === 'journal_add').length;
  sandbox.confirm = () => false;
  assert.equal(await vm.runInContext('susunJurnal(true)', ctx), false);
  assert.equal(panggilan.filter(([op]) => op === 'journal_add').length, jumlahSimpan);

  // auto journal is opt-in, skips existing entries, and never overwrites edited text
  state.jurnal[0].teks = 'Diedit manual';
  vm.runInContext('jurnalAktif = true', ctx);
  assert.equal(await vm.runInContext('jurnalOtomatis()', ctx), false);
  assert.equal(state.jurnal[0].teks, 'Diedit manual');
  assert.equal(panggilan.filter(([op]) => op === 'journal_add').length, jumlahSimpan);
  state.jurnal.length = 0;
  assert.equal(await vm.runInContext('jurnalOtomatis()', ctx), true);
  assert.equal(state.jurnal.length, 1);

  // save disabled blocks writes but not reads/deletes
  vm.runInContext('boleh = () => false', ctx);
  const sebelumTolak = panggilan.filter(([op]) => op === 'journal_add').length;
  assert.equal(await vm.runInContext('susunJurnal(true)', ctx), false);
  assert.equal(panggilan.filter(([op]) => op === 'journal_add').length, sebelumTolak);
  assert.match($('jurnalstatus').textContent, /Izin menyimpan lokal dimatikan/);
  sandbox.confirm = () => true;
  const tombolHapus = semuaNode($('jurnallist')).filter(n => n.tagName === 'button').find(b => b.textContent === 'Hapus');
  tombolHapus.onclick();
  await tunggu(); await tunggu();
  assert.equal(state.jurnal.length, 0);
  vm.runInContext('boleh = () => true', ctx);

  // keepsakes render local thumbnails, ask per save, validate and delete
  vm.runInContext('renderKenangan()', ctx);
  isi = semuaTeks($('kenangandaftar'));
  assert.ok(isi.includes('Senyum'));
  assert.ok(isi.includes('/kenangan/1-abcdef.png'));
  assert.ok(isi.includes('120 B'));
  const pngB64 = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 9, 8, 7]).toString('base64');
  let tangkapan = 0;
  ctx.__kanvas = {width: 320, height: 240, toDataURL: tipe => { tangkapan++; assert.equal(tipe, 'image/png'); return kenangan.AWALAN_PNG + pngB64; }};
  vm.runInContext('cv = __kanvas', ctx);
  $('kenangannama').value = '  Senyum pagi  ';
  const konfirmasi = [];
  sandbox.confirm = pesan => { konfirmasi.push(pesan); return false; };
  assert.equal(await vm.runInContext('simpanKenanganSekarang()', ctx), false);
  assert.equal(tangkapan, 1);
  assert.ok(konfirmasi.at(-1).includes('Senyum pagi'));
  assert.ok(konfirmasi.at(-1).includes('data/kenangan/'));
  assert.ok(konfirmasi.at(-1).includes('tidak diunggah ke cloud'));
  assert.ok(!panggilan.some(([op]) => op === 'keepsake_save'));
  assert.match($('kenanganstatus').textContent, /dibatalkan/i);

  sandbox.confirm = pesan => { konfirmasi.push(pesan); return true; };
  assert.equal(await vm.runInContext('simpanKenanganSekarang()', ctx), true);
  const simpan = panggilan.find(([op]) => op === 'keepsake_save');
  assert.ok(simpan);
  assert.equal(simpan[1], 'Senyum pagi');
  assert.equal(simpan[2], pngB64);
  assert.equal($('kenangannama').value, '');
  isi = semuaTeks($('kenangandaftar'));
  assert.ok(isi.includes('Senyum pagi'));
  assert.ok(isi.includes('/kenangan/'));
  assert.match($('kenanganstatus').textContent, /tersimpan di data\/kenangan\//);

  sandbox.confirm = () => true;
  const hapusKenangan = semuaNode($('kenangandaftar')).filter(n => n.tagName === 'button').find(b => b.textContent === 'Hapus');
  const jumlahKenangan = state.kenangan.length;
  hapusKenangan.onclick();
  await tunggu(); await tunggu();
  assert.equal(state.kenangan.length, jumlahKenangan - 1);
  assert.ok(panggilan.some(([op]) => op === 'keepsake_delete'));

  // offline activities render card and note without storing anything
  const sebelumKegiatan = JSON.stringify(state);
  vm.runInContext('tampilKegiatan(modulKegiatan.tarikTarot(() => 0))', ctx);
  isi = semuaTeks($('kegiatankartu'));
  assert.ok(isi.includes(kegiatan.KARTU[0].judul));
  assert.ok(isi.includes(kegiatan.KARTU[0].teks));
  assert.ok(isi.includes(kegiatan.KARTU[0].ajakan));
  assert.ok(isi.includes('bukan ramalan'));
  vm.runInContext('tampilKegiatan(modulKegiatan.pujianDariJurnal(ingatan.jurnal(), () => 0))', ctx);
  assert.equal(JSON.stringify(state), sebelumKegiatan);
  assert.equal($('kegiatankartu').hidden, false);

  // panel enable state follows memory + module readiness
  const kontrolJurnal = {disabled: true}, kontrolKenangan = {disabled: true};
  sandbox.document.querySelectorAll = sel => sel.includes('#paneljurnal') ? [kontrolJurnal] : [kontrolKenangan];
  vm.runInContext('memoriSiap = false; perbaruiPanelM13()', ctx);
  assert.equal(kontrolJurnal.disabled, true);
  assert.equal(kontrolKenangan.disabled, true);
  vm.runInContext('memoriSiap = true; perbaruiPanelM13()', ctx);
  assert.equal(kontrolJurnal.disabled, false);
  assert.equal(kontrolKenangan.disabled, false);
});
