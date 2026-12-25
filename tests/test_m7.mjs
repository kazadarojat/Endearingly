import assert from 'node:assert/strict';
import {test} from 'node:test';
import {existsSync, readFileSync, statSync} from 'node:fs';
import vm from 'node:vm';
import * as nyata from '../nyata.js';
import {muatNyata as muatNyataTampilan} from '../tampilan.js';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const server = readFileSync(new URL('../server.ps1', import.meta.url), 'utf8');
const sumberNyata = readFileSync(new URL('../nyata.js', import.meta.url), 'utf8');

function section(start, end) {
  const from = html.indexOf(start), to = html.indexOf(end, from);
  assert.ok(from >= 0 && to > from, 'bagian UI harus ada: ' + start);
  return html.slice(from, to);
}

function ukuranPng(buf) {
  assert.ok(buf.slice(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), 'harus PNG');
  return {w: buf.readUInt32BE(16), h: buf.readUInt32BE(20), tipe: buf[25]};
}
function ukuranJpeg(buf) {
  assert.equal(buf[0], 0xFF);
  assert.equal(buf[1], 0xD8);
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xFF) { i++; continue; }
    const m = buf[i + 1];
    if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) {
      return {h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7)};
    }
    if (m === 0xD8 || m === 0xD9 || (m >= 0xD0 && m <= 0xD7)) { i += 2; continue; }
    const len = buf.readUInt16BE(i + 2);
    if (len < 2) break;
    i += 2 + len;
  }
  throw new Error('ukuran JPEG tidak ditemukan');
}

function ctxRekam() {
  const log = [];
  let grad = 0;
  const gradBuatan = () => {
    const id = grad++;
    return {addColorStop(o, c) { log.push(['stop', id, o, c]); }};
  };
  const target = {
    fillStyle: '', strokeStyle: '', globalAlpha: 1, globalCompositeOperation: 'source-over',
    font: '', textAlign: '', textBaseline: '', lineWidth: 1, log,
    get length() { return log.length; },
    measureText(t) { return {width: String(t).length * 8}; },
    createLinearGradient(...a) { log.push(['linear', grad, ...a]); return gradBuatan(); },
    createRadialGradient(...a) { log.push(['radial', grad, ...a]); return gradBuatan(); },
    fillRect(...a) { log.push(['fillRect', ...a, typeof target.fillStyle === 'string' ? target.fillStyle : 'grad', target.globalAlpha]); },
    drawImage(im, ...a) { log.push(['drawImage', im.id, ...a, target.globalAlpha]); },
    fillText(t, ...a) { log.push(['fillText', t, ...a]); },
    save() { log.push(['save']); },
    restore() { log.push(['restore']); },
  };
  return new Proxy(target, {
    get(t, p) { if (p in t) return t[p]; return (...args) => { log.push([String(p), ...args]); }; },
    set(t, p, v) { t[p] = v; return true; },
  });
}

const dasarPotret = {mood: 'santai', status: 'siap', tenang: false};
const puncakKedip = (() => {
  let best = {t: 0, k: 0};
  for (let t = 500; t <= 3000; t += 5) {
    const k = nyata.potretDari({...dasarPotret, t}).kedip;
    if (k > best.k) best = {t, k};
  }
  return best;
})();
const asetUji = {
  buka: {id: 'buka', width: 1024, height: 1536},
  kedip: {id: 'kedip', width: 340, height: 180},
  bicara: {id: 'bicara', width: 230, height: 170},
};
const gambarUji = (r, o = {}, w = 800, h = 600) => {
  const g = ctxRekam();
  r.gambar(g, w, h, {mood: 'santai', status: 'siap', t: 0, ...o});
  return g;
};
const teksDi = log => log.filter(c => c[0] === 'fillText').map(c => c[1]);
const gambarDi = log => log.filter(c => c[0] === 'drawImage').map(c => c[1]);

test('M7 7.1 aset potret, rute /nyata/ terjaga, dan tombol mode Nyata aktif di UI', () => {
  const baseUrl = new URL('../nyata/ringly_buka.jpg', import.meta.url);
  const kedipUrl = new URL('../nyata/ringly_kedip.png', import.meta.url);
  const bicaraUrl = new URL('../nyata/ringly_bicara.png', import.meta.url);
  for (const u of [baseUrl, kedipUrl, bicaraUrl]) assert.ok(existsSync(u), `${u.pathname} harus ada`);
  assert.ok(statSync(baseUrl).size > 50000 && statSync(baseUrl).size < 2_000_000, 'potret dasar wajar');
  assert.ok(statSync(kedipUrl).size > 20000 && statSync(kedipUrl).size < 1_000_000, 'overlay kedip wajar');
  assert.ok(statSync(bicaraUrl).size > 20000 && statSync(bicaraUrl).size < 1_000_000, 'overlay bicara wajar');
  assert.deepEqual(ukuranJpeg(readFileSync(baseUrl)), {w: 1024, h: 1536});
  assert.deepEqual(ukuranPng(readFileSync(kedipUrl)), {w: 340, h: 180, tipe: 6});
  assert.deepEqual(ukuranPng(readFileSync(bicaraUrl)), {w: 230, h: 170, tipe: 6});
  assert.deepEqual(nyata.ASET_NYATA, {
    buka: '/nyata/ringly_buka.jpg',
    kedip: '/nyata/ringly_kedip.png',
    bicara: '/nyata/ringly_bicara.png',
  });

  assert.match(server, /\$nyataRoot = Join-Path \$PSScriptRoot 'nyata'/);
  const from = server.indexOf("if ($path.StartsWith('/nyata/'))");
  const to = server.indexOf("if ($path -match '^/[A-Za-z0-9_-]+\\.js$')", from);
  assert.ok(from >= 0 && to > from, 'rute /nyata/ harus ada');
  const route = server.slice(from, to);
  assert.match(route, /\$nyataRoot/, 'rute memakai root nyata lokal');
  assert.match(route, /GetFullPath\(/, 'path dinormalisasi sebelum dibaca');
  assert.match(route, /StartsWith\(\$nyataRoot \+ '\\', \[StringComparison\]::OrdinalIgnoreCase\)/, 'path traversal ditolak');
  assert.match(route, /\.ContainsKey\(\$ext\)/, 'ekstensi dibatasi allowlist MIME');
  assert.match(route, /Test-Path -LiteralPath \$file -PathType Leaf/, 'hanya file biasa yang dilayani');
  assert.match(route, /StatusCode = 404/);
  assert.match(server, /'\.jpg'\s*=\s*'image\/jpeg'/);
  assert.match(server, /'\.png'\s*=\s*'image\/png'/);

  const mode = section('<nav id="mode"', '</nav>');
  const tombol = mode.match(/<button[^>]*data-mode="nyata"[^>]*>/)?.[0] || '';
  assert.ok(tombol, 'tombol mode Nyata harus ada');
  assert.doesNotMatch(tombol, /\bdisabled\b/, 'tombol mode Nyata harus aktif');
  assert.match(tombol, /title="Potret nyata \(prototipe eksperimen AI\)"/);
  assert.match(section('let modeGen = 0;', 'function navigasiGrup('), /m\.muatNyata\(\)/);
  assert.match(html, /const modeAwal = localStorage\.getItem\('mode2'\);\s*pilihMode\(\['kaomoji', 'live2d', '3d', 'nyata'\]\.includes\(modeAwal\)/);
  assert.match(html, /for \(const nama of \['chibi', 'kaomoji', 'live2d', '3d', 'nyata'\]\) S\.tata\[nama\]/);
  assert.match(section('function isiPanelPosisi()', 'async function pilihMode('), /nyata: 'Nyata'/);

  assert.doesNotMatch(sumberNyata, /^\s*import\s/m, 'modul potret tidak mengimpor modul lain');
  assert.doesNotMatch(sumberNyata, /\bfetch\s*\(|localStorage|XMLHttpRequest|\/api\//,
    'modul potret tidak mengelola percakapan, memori, atau jaringan sendiri');
  assert.match(sumberNyata, /RINGLY · AI/, 'lencana AI harus selalu ditampilkan');
  assert.match(sumberNyata, /Prototipe|eksperimen/, 'label eksperimen harus ada');
  assert.match(sumberNyata, /AI generatif; bukan wajah orang nyata/, 'asal-usul aset dijelaskan di sumber');
});

test('M7 7.1 pembungkus muatNyata meneruskan kontrak dan mode Nyata gagal kembali ke Kaomoji tanpa merusak data', async () => {
  let impor = 0, dibuat = 0;
  const rendererNyata = {nama: 'nyata', gambar() {}, kena() {}, pegang() {}, lepas() {}, hentikan() {}};
  const modul = {muatNyata: async () => { dibuat++; return rendererNyata; }};
  const a = await muatNyataTampilan(async () => { impor++; return modul; });
  const b = await muatNyataTampilan(async () => { impor++; return Promise.reject(new Error('tidak boleh diimpor ulang')); });
  assert.equal(a, rendererNyata);
  assert.equal(b, rendererNyata);
  assert.equal(impor, 1, 'modul Nyata di-cache setelah impor pertama');
  assert.equal(dibuat, 2, 'setiap pindah ke Nyata menyiapkan renderer baru');
  await assert.rejects(() => nyata.muatNyata(), /browser/i, 'di luar browser mode Nyata menolak dengan jelas');

  function tombol(nama) {
    const b = {
      dataset: nama ? {mode: nama} : {}, disabled: false, attrs: {}, aktif: false,
      classList: {toggle(k, on) { if (k === 'aktif') b.aktif = !!on; }},
      setAttribute(k, v) { b.attrs[k] = v; },
      focus() {}, click() {},
    };
    return b;
  }
  function buatKonteks() {
    const store = new Map(), log = [], catatan = [];
    const rangkai = nama => ({nama, dilepas: false, hentikan() { this.dilepas = true; log.push('hentikan:' + nama); }});
    const modul = {
      muatChibi: async () => rangkai('chibi'),
      buatKaomoji: () => rangkai('kaomoji'),
      muatLive2d: async () => rangkai('live2d'),
      muat3d: async () => rangkai('3d'),
      muatNyata: async () => rangkai('nyata'),
    };
    const grup = {children: [tombol('chibi'), tombol('kaomoji'), tombol('live2d'), tombol('3d'), tombol('nyata'), tombol(null)], addEventListener() {}};
    const panel = {hidden: false};
    const sandbox = {
      S: {mode: 'chibi', memori: {fakta: ['kopi']}, persona: {nama: 'Ringly', sifat: 'hangat'}, izin: {simpan: true, mikrofon: true}},
      MOODS: {santai: {f: ['(・_・)']}},
      renderer: null, modulTampilan: modul, siapTampilan: Promise.resolve(modul),
      localStorage: {getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v))},
      $: id => id === 'mode' ? grup : id === 'panelgaya' ? panel : {},
      isiPanelGaya() {},
      note: t => catatan.push(t),
    };
    const context = vm.createContext(sandbox);
    vm.runInContext(section('let modeGen = 0;', 'function navigasiGrup('), context);
    return {sandbox, grup, store, log, catatan, modul, pilihMode: vm.runInContext('pilihMode', context)};
  }

  const h = buatKonteks();
  const sebelum = structuredClone({memori: h.sandbox.S.memori, persona: h.sandbox.S.persona, izin: h.sandbox.S.izin});
  for (const nama of ['chibi', 'nyata', 'kaomoji', 'nyata', 'live2d', 'nyata']) await h.pilihMode(nama);
  assert.equal(h.sandbox.S.mode, 'nyata');
  assert.equal(h.sandbox.renderer.nama, 'nyata');
  assert.equal(h.store.get('mode2'), 'nyata');
  for (const b of h.grup.children) if (b.dataset.mode) assert.equal(b.attrs['aria-pressed'], String(b.dataset.mode === 'nyata'));
  assert.deepEqual({memori: h.sandbox.S.memori, persona: h.sandbox.S.persona, izin: h.sandbox.S.izin}, sebelum);
  const aktif = h.sandbox.renderer, jumlahLog = h.log.length;
  await h.pilihMode('nyata');
  assert.equal(h.sandbox.renderer, aktif, 'memilih mode yang sama memakai renderer yang sudah ada');
  assert.equal(h.log.length, jumlahLog);

  const gagal = buatKonteks();
  await gagal.pilihMode('chibi');
  const lama = gagal.sandbox.renderer;
  gagal.modul.muatNyata = async () => { throw new Error('aset hilang'); };
  await gagal.pilihMode('nyata');
  assert.equal(gagal.sandbox.S.mode, 'kaomoji');
  assert.equal(gagal.store.get('mode2'), 'kaomoji');
  assert.equal(gagal.sandbox.renderer.nama, 'kaomoji');
  assert.equal(lama.dilepas, true, 'renderer lama dilepas saat pemuatan Nyata gagal');
  assert.match(gagal.catatan.at(-1), /Mode Nyata gagal dimuat: aset hilang; kembali ke Kaomoji\./);
});

test('M7 7.1 potretDari memetakan semua mood, kedip, mulut, gestur, dan pewarnaan', () => {
  const blokMood = html.slice(html.indexOf('const MOODS = {'), html.indexOf('};', html.indexOf('const MOODS = {')));
  const kunciMood = [...new Set([...blokMood.matchAll(/^  ([a-z0-9]+):/gm)].map(m => m[1]))];
  assert.ok(kunciMood.length >= 78, 'semua mood aplikasi ditemukan');
  for (const mood of kunciMood) {
    for (const status of ['tidur', 'siap', 'mendengarkan', 'berpikir', 'berbicara']) {
      const p = nyata.potretDari({mood, status, t: 1234, mulut: .5});
      for (const k of ['kedip', 'buka', 'ayun', 'turun', 'gelap', 'ex', 'ey', 'mulut', 'fokus']) {
        assert.ok(typeof p[k] === 'number' && Number.isFinite(p[k]), `${mood}/${status}: ${k} harus angka terbatas`);
      }
      assert.ok(p.kedip >= 0 && p.kedip <= 1);
      assert.ok(p.buka >= 0 && p.buka <= 1);
      assert.ok(p.ayun >= 0 && p.ayun <= 1.8);
      assert.ok(p.turun >= 0 && p.turun <= .02);
      assert.ok(p.gelap >= 0 && p.gelap <= .35);
      assert.match(p.warna, /^rgba\(/);
    }
  }
  const tanpaMood = p => ({...p, mood: 'santai'});
  assert.deepEqual(tanpaMood(nyata.potretDari({mood: 'tidak-ada', status: 'siap', t: 10})), nyata.potretDari({mood: 'santai', status: 'siap', t: 10}));

  const dasar = {...dasarPotret};
  assert.ok(puncakKedip.k > .9, 'kedip alami punya puncak yang cukup menutup mata');
  assert.equal(nyata.potretDari({...dasar, t: 0}).kedip, 0);
  assert.equal(nyata.potretDari({...dasar, t: puncakKedip.t + 1200}).kedip, 0, 'kedip selesai singkat');
  assert.equal(nyata.potretDari({...dasar, t: puncakKedip.t, tenang: true}).kedip, 0, 'kedip beku saat kurangi animasi');
  assert.deepEqual(nyata.potretDari({...dasar, t: puncakKedip.t}), nyata.potretDari({...dasar, t: puncakKedip.t}), 'deterministik');
  assert.equal(nyata.potretDari({mood: 'tidur', status: 'siap', t: 0, tenang: true}).kedip, 1, 'mood tidur menutup mata');
  assert.equal(nyata.potretDari({mood: 'tidur', status: 'tidur', t: 0}).status, 'tidur');
  assert.equal(nyata.potretDari({mood: 'kedip', status: 'siap', t: 0, tenang: true}).kedip, 1);

  const diam = nyata.potretDari({...dasar, t: 1000});
  const tutup = nyata.potretDari({...dasar, t: 1000, mulut: 0, status: 'berbicara'});
  const setengah = nyata.potretDari({...dasar, t: 1000, mulut: .25, status: 'berbicara'});
  const buka = nyata.potretDari({...dasar, t: 1000, mulut: .9, status: 'berbicara'});
  assert.equal(diam.buka, 0);
  assert.equal(tutup.buka, 0);
  assert.ok(buka.buka > setengah.buka && setengah.buka > tutup.buka, 'bukaan mulut mengikuti amplitudo');
  assert.equal(buka.buka, 1);
  for (const status of ['siap', 'mendengarkan', 'berpikir', 'tidur']) {
    assert.equal(nyata.potretDari({mood: 'santai', status, t: 1000, mulut: .9}).buka, 0,
      `amplitudo tidak membuka mulut saat status ${status}`);
  }

  const tari = nyata.potretDari({...dasar, t: 1000, gestur: 'tari'});
  const tunduk = nyata.potretDari({...dasar, t: 1000, gestur: 'tunduk'});
  const hati = nyata.potretDari({...dasar, t: 1000, gestur: 'hati'});
  assert.ok(tari.ayun > diam.ayun);
  assert.ok(tunduk.turun > diam.turun);
  assert.equal(hati.fokus, 1);
  const tenang = nyata.potretDari({...dasar, t: 1000, gestur: 'tari', tenang: true});
  assert.equal(tenang.ayun, 0);
  assert.equal(tenang.turun, 0);

  const warna = mood => nyata.potretDari({mood, status: 'siap', t: 0}).warna;
  assert.equal(new Set(['senang', 'sedih', 'marah', 'kedinginan', 'kegerahan'].map(warna)).size, 5);
  assert.ok(nyata.potretDari({mood: 'tidur', status: 'tidur', t: 0}).gelap > .2);
});

test('M7 7.1/7.2 renderer potret hidup: label AI, status, kedip, lip-sync, gerak, dan pembekuan', () => {
  assert.throws(() => nyata.buatNyata({}), /tidak lengkap/);
  const r = nyata.buatNyata(asetUji);
  assert.equal(r.nama, 'nyata');

  const semuaTeks = new Set();
  for (const mood of ['tidur', 'santai', 'senang', 'sedih', 'marah', 'kedinginan', 'kegerahan', 'genit', 'tidak-ada']) {
    for (const status of ['tidur', 'siap', 'mendengarkan', 'berpikir', 'berbicara']) {
      const {log} = gambarUji(r, {mood, status, t: 500, mulut: .6});
      for (const t of teksDi(log)) semuaTeks.add(t);
    }
  }
  for (const wajib of ['RINGLY · AI', 'Potret nyata · eksperimen', 'mendengarkan', 'berpikir', 'berbicara']) {
    assert.ok(semuaTeks.has(wajib), 'teks wajib harus digambar: ' + wajib);
  }
  const siap = gambarUji(r, {mood: 'santai', status: 'siap', t: 0}).log;
  assert.ok(!teksDi(siap).includes('mendengarkan') && !teksDi(siap).includes('berbicara'));

  const hening = gambarUji(r, {mood: 'santai', status: 'siap', t: 0}).log;
  assert.deepEqual(gambarDi(hening), ['buka'], 'saat diam hanya potret dasar yang digambar');
  const kedip = gambarUji(r, {mood: 'santai', status: 'siap', t: puncakKedip.t}).log;
  assert.deepEqual(gambarDi(kedip), ['buka', 'kedip']);
  const kedipCall = kedip.find(c => c[0] === 'drawImage' && c[1] === 'kedip');
  assert.ok(kedipCall.at(-1) > .9, 'overlay kedip tampil hampir penuh di puncak');
  const tutupMata = gambarUji(r, {mood: 'tidur', status: 'tidur', t: 0, tenang: true}).log;
  assert.deepEqual(gambarDi(tutupMata), ['buka', 'kedip'], 'mood tidur memakai overlay mata tertutup');

  const bicara = gambarUji(r, {mood: 'santai', status: 'berbicara', t: 0, mulut: .9}).log;
  assert.deepEqual(gambarDi(bicara), ['buka', 'bicara']);
  const bicaraCall = bicara.find(c => c[0] === 'drawImage' && c[1] === 'bicara');
  assert.ok(bicaraCall.at(-1) > .9 && bicaraCall.at(-1) <= .92);
  const setengah = gambarUji(r, {mood: 'santai', status: 'berbicara', t: 0, mulut: .25}).log;
  const setengahCall = setengah.find(c => c[0] === 'drawImage' && c[1] === 'bicara');
  assert.ok(setengahCall.at(-1) > 0 && setengahCall.at(-1) < bicaraCall.at(-1), 'mulut setengah terbuka');
  for (const o of [
    {mood: 'santai', status: 'berbicara', t: 0, mulut: 0},
    {mood: 'santai', status: 'siap', t: 0, mulut: .9},
    {mood: 'santai', status: 'mendengarkan', t: 0, mulut: .9},
    {mood: 'santai', status: 'berpikir', t: 0, mulut: .9},
  ]) {
    assert.ok(!gambarDi(gambarUji(r, o).log).includes('bicara'), 'mulut tidak terbuka saat ' + o.status);
  }

  const a1 = gambarUji(r, {mood: 'senang', status: 'berbicara', t: 1234, mulut: .6, gestur: 'tari'}).log;
  const a2 = gambarUji(r, {mood: 'senang', status: 'berbicara', t: 1234, mulut: .6, gestur: 'tari'}).log;
  assert.deepEqual(a1, a2, 'gambar deterministik untuk masukan sama');
  const b1 = gambarUji(r, {mood: 'senang', status: 'siap', t: 100, gestur: 'tari'}).log;
  const b2 = gambarUji(r, {mood: 'senang', status: 'siap', t: 2400, gestur: 'tari'}).log;
  assert.notDeepEqual(b1, b2, 'gerak kamera berubah terhadap waktu saat animasi aktif');

  const t1 = gambarUji(r, {mood: 'senang', status: 'siap', t: 100, tenang: true}).log;
  const t2 = gambarUji(r, {mood: 'senang', status: 'siap', t: 2400, tenang: true}).log;
  assert.deepEqual(t1, t2, 'kurangi animasi membekukan goyang dan napas');
  const tenangKedip = gambarUji(r, {mood: 'santai', status: 'siap', t: puncakKedip.t, tenang: true}).log;
  assert.deepEqual(gambarDi(tenangKedip), ['buka'], 'kedip berhenti saat kurangi animasi');
  const tenangBicara = gambarUji(r, {mood: 'santai', status: 'berbicara', t: 500, mulut: .8, tenang: true}).log;
  assert.ok(gambarDi(tenangBicara).includes('bicara'), 'mulut tetap mengikuti suara saat kurangi animasi');
});

test('M7 7.1 gerak potret realistis: ritme kedip alami, saccade, napas berlapis, dan status', () => {
  const d = {...dasarPotret};
  // ritme kedip: berulang dalam siklus, singkat, ada jeda, sesekali kedip ganda
  const ev = [];
  let cur = null;
  for (let t = 0; t < 64000; t += 5) {
    const k = nyata.potretDari({...d, t}).kedip;
    if (k <= .5) continue;
    if (cur && t - cur.t < 250) { if (k > cur.k) { cur.t = t; cur.k = k; } }
    else { cur = {t, k}; ev.push(cur); }
  }
  assert.ok(ev.length >= 12 && ev.length <= 18, 'kedip berulang wajar dalam satu menit');
  assert.ok(ev.filter(p => p.t < 30000).length >= 7, 'minimal tujuh kedip dalam 30 detik');
  assert.ok(ev.some((p, i) => i > 0 && p.t - ev[i - 1].t < 900 && p.k < ev[i - 1].k), 'sesekali ada kedip ganda yang lebih ringan');
  assert.ok(ev.some(p => p.t > 61000), 'jadwal kedip berulang setelah satu siklus');
  let aktif = 0;
  for (let t = 0; t < 30000; t += 10) if (nyata.potretDari({...d, t}).kedip > .01) aktif++;
  assert.ok(aktif / 3000 < .15, 'mata terbuka sebagian besar waktu');
  const satu = ev[0];
  assert.equal(nyata.potretDari({...d, t: satu.t - 700}).kedip, 0);
  assert.equal(nyata.potretDari({...d, t: satu.t + 500}).kedip, 0, 'satu kedip selesai di bawah 0,5 detik');
  const turun = nyata.potretDari({...d, t: satu.t - 80}).kedip;
  assert.ok(turun > .05 && turun < satu.k, 'menutup cepat lewat fase turun');

  // lirikan: jangkauan cukup lebar tapi tetap dalam batas, dan berubah terhadap waktu
  let minX = 9, maxX = -9, minY = 9, maxY = -9;
  for (let t = 0; t < 24000; t += 100) {
    const p = nyata.potretDari({...d, t});
    minX = Math.min(minX, p.pandangX); maxX = Math.max(maxX, p.pandangX);
    minY = Math.min(minY, p.pandangY); maxY = Math.max(maxY, p.pandangY);
    assert.ok(Math.abs(p.pandangX) <= .9 && Math.abs(p.pandangY) <= .6, 'pandangan selalu dalam batas');
    assert.ok(Math.abs(p.miring) <= 3.21 * Math.PI / 180, 'miring kepala terbatas');
  }
  assert.ok(maxX - minX > .35, 'lirikan mata punya jangkauan horizontal');
  assert.ok(maxY - minY > .15, 'lirikan mata punya jangkauan vertikal');

  // gerak berlapis: napas, geser, angguk, miring bervariasi dan terbatas
  const cuplik = [];
  for (let t = 0; t < 24000; t += 50) cuplik.push(nyata.potretDari({...d, t}));
  const rentang = (arr, k) => Math.max(...arr.map(p => p[k])) - Math.min(...arr.map(p => p[k]));
  for (const k of ['napas', 'geser', 'angguk', 'miring']) assert.ok(rentang(cuplik, k) > .03, `${k} bergerak nyata`);
  for (const p of cuplik) {
    assert.ok(Math.abs(p.napas) <= 1.2 && Math.abs(p.geser) <= 1.8 && Math.abs(p.angguk) <= 1.2);
  }

  // pengikut wajah (ex/ey) mengarahkan pandangan dan meredam lirikan liar
  const kiri = nyata.potretDari({...d, t: 1000, ex: -1, ey: -1});
  const diam = nyata.potretDari({...d, t: 1000});
  const kanan = nyata.potretDari({...d, t: 1000, ex: 1, ey: 1});
  assert.ok(kanan.pandangX > diam.pandangX + .3 && diam.pandangX > kiri.pandangX + .3, 'ex menggerakkan pandangan');
  assert.ok(kanan.pandangY > diam.pandangY + .25 && diam.pandangY > kiri.pandangY + .25, 'ey menggerakkan pandangan');
  assert.ok(nyata.potretDari({...d, t: 1000, ex: 5, ey: -5}).pandangX <= .9);

  // status mengubah pandangan dan sikap kepala
  const siap = nyata.potretDari({...d, t: 1000, status: 'siap'});
  const pikir = nyata.potretDari({...d, t: 1000, status: 'berpikir'});
  const dengar = nyata.potretDari({...d, t: 1000, status: 'mendengarkan'});
  assert.ok(pikir.pandangX < siap.pandangX - .05 && pikir.pandangY < siap.pandangY - .1, 'berpikir melirik ke atas');
  assert.ok(Math.abs(dengar.pandangX) < Math.abs(siap.pandangX) * .75, 'mendengarkan lebih menatap');
  assert.ok(dengar.miring > siap.miring + .01 && pikir.miring < siap.miring - .01, 'miring kepala mengikuti status');

  // kurangi animasi membekukan seluruh gerak halus
  const beku = nyata.potretDari({...d, t: 1000, tenang: true});
  for (const k of ['pandangX', 'pandangY', 'napas', 'geser', 'angguk', 'miring']) assert.equal(beku[k], 0, `${k} beku saat kurangi animasi`);
  const tidur = nyata.potretDari({...d, mood: 'tidur', status: 'tidur', t: 1000});
  assert.equal(tidur.pandangX, 0); assert.equal(tidur.pandangY, 0);
  assert.ok(tidur.miring > .02 && tidur.turun > 0, 'tidur menunduk dan miring');

  // gestur tari memperkuat ayunan dan miring kepala
  const tari = nyata.potretDari({...d, t: 1000, gestur: 'tari'});
  assert.ok(Math.abs(tari.geser) > Math.abs(diam.geser) * 1.4, 'tari memperkuat geser');
  let miringTari = 0, miringDiam = 0;
  for (let t = 0; t < 24000; t += 50) {
    miringTari = Math.max(miringTari, Math.abs(nyata.potretDari({...d, t, gestur: 'tari'}).miring));
    miringDiam = Math.max(miringDiam, Math.abs(nyata.potretDari({...d, t}).miring));
  }
  assert.ok(miringTari > miringDiam * 1.2, 'tari memperkuat miring');

  // rotasi kepala ada di kanvas aktif dan zona sentuh mengikuti rotasi
  const r = nyata.buatNyata(asetUji);
  const w = 800, h = 600;
  const log = gambarUji(r, {mood: 'santai', status: 'siap', t: 1000}, w, h).log;
  const rot = log.filter(c => c[0] === 'rotate');
  assert.equal(rot.length, 1);
  assert.ok(Math.abs(rot[0][1]) > .01 && Math.abs(rot[0][1]) <= 3.2 * Math.PI / 180);
  assert.equal(gambarUji(r, {mood: 'santai', status: 'siap', t: 1000, tenang: true}, w, h).log.filter(c => c[0] === 'rotate').length, 0);
  const geo = nyata.potretDari({mood: 'santai', status: 'siap', t: 1000});
  const fit = (h * 1.06) / 1536, pw = 1024 * fit, ph = 1536 * fit;
  const dw = pw * (1 + geo.napas * .0042), dh = ph * (1 + geo.napas * .0042);
  const cx = w * .5 + geo.geser * w * .0044 + geo.pandangX * w * .013;
  const cy = h * .5 - geo.pandangY * h * .010 + geo.angguk * h * .0022;
  const pusatX = 548 / 1024;
  const x0 = cx - pusatX * dw, y0 = cy - dh / 2;
  const ux = x0 + pusatX * dw, uy = y0 + .394 * dh;
  const px = cx, py = cy + dh * .16, sudut = geo.miring;
  const sx = px + (ux - px) * Math.cos(sudut) - (uy - py) * Math.sin(sudut);
  const sy = py + (ux - px) * Math.sin(sudut) + (uy - py) * Math.cos(sudut);
  assert.deepEqual(r.kena(sx, sy, w, h), {zona: 'hidung'}, 'zona sentuh terbalik rotasinya dengan benar');
});

test('M7 7.1 posisi, ukuran, zona sentuh, dan pembersihan renderer potret', () => {
  const r = nyata.buatNyata(asetUji);
  const w = 800, h = 600;
  // potret 1024x1536 diskalakan setinggi 1.06 layar; sumbu wajah (548/1024) di tengah kanvas
  const pusat = 548 / 1024;
  const fit = (h * 1.06) / 1536;
  const pw = 1024 * fit;
  const x0 = w * .5 - pusat * pw, y0 = h * .5 - (1536 * fit) / 2;
  const titik = (u, v) => [x0 + u * pw, y0 + v * (1536 * fit)];
  gambarUji(r, {mood: 'santai', status: 'siap', t: 0, tenang: true}, w, h);
  assert.deepEqual(r.kena(...titik(.548, .394), w, h), {zona: 'hidung'});
  assert.deepEqual(r.kena(...titik(.43, .36), w, h), {zona: 'pipi'});
  assert.deepEqual(r.kena(...titik(.53, .12), w, h), {zona: 'kepala'});
  assert.deepEqual(r.kena(...titik(.548, .48), w, h), {zona: 'dagu'});
  assert.deepEqual(r.kena(...titik(.54, .72), w, h), {zona: 'badan'});
  assert.equal(r.kena(5, 5, w, h), null, 'di luar potret tidak ada zona');

  gambarUji(r, {mood: 'santai', status: 'siap', t: 0, tenang: true, tata: {x: 25, y: 10, skala: 1.4}}, w, h);
  const fit2 = ((h * 1.06) / 1536) * 1.4;
  const pw2 = 1024 * fit2, ph2 = 1536 * fit2;
  const x2 = w * .5 + .25 * w - pusat * pw2, y2 = h * .5 - .10 * h - ph2 / 2;
  assert.deepEqual(r.kena(x2 + .548 * pw2, y2 + .394 * ph2, w, h), {zona: 'hidung'});
  assert.equal(r.kena(...titik(.43, .36), w, h), null, 'posisi lama tidak lagi tersentuh setelah digeser');
  gambarUji(r, {mood: 'santai', status: 'siap', t: 0, tenang: true, tata: {x: 999, y: -999, skala: 99}}, w, h);
  assert.ok([null, 'kepala', 'pipi', 'hidung', 'dagu', 'badan'].includes(r.kena(w * .5, h * .5, w, h)?.zona ?? null));

  // tata kosong / aneh tidak membuat renderer gagal
  const g = gambarUji(r, {tata: {x: 'x', y: NaN, skala: -5}}).log;
  assert.ok(gambarDi(g).includes('buka'));

  r.pegang(); r.lepas();
  r.hentikan();
  const g2 = ctxRekam();
  r.gambar(g2, w, h, {mood: 'santai', status: 'siap', t: 0});
  assert.equal(g2.length, 0, 'renderer yang dihentikan tidak menggambar lagi');
  assert.equal(r.kena(w / 2, h / 2, w, h), null);
});

test('M7 7.1 ekspresi Nyata: semua mood punya ekspresi terbatas dan cukup beragam', () => {
  const blokMood = html.slice(html.indexOf('const MOODS = {'), html.indexOf('};', html.indexOf('const MOODS = {')));
  const kunciMood = [...new Set([...blokMood.matchAll(/^  ([a-z0-9]+):/gm)].map(m => m[1]))];
  const mataSah = new Set(['buka', 'lebar', 'sendu', 'tajam', 'senyum', 'tidur']);
  const mulutSah = new Set(['senyum', 'buka', 'kaget', 'sedih', 'marah', 'pout', 'kecil', 'datar']);
  const sidik = new Map();
  for (const mood of kunciMood) {
    const p = nyata.potretDari({mood, status: 'siap', t: 1234, mulut: .4});
    const e = p.ekspresi;
    assert.ok(e && typeof e === 'object', `${mood} harus punya ekspresi`);
    for (const k of ['alis', 'alisMiring', 'pipi', 'airmata', 'marah', 'kilau', 'keringat', 'dingin', 'panas', 'hati', 'getar']) {
      assert.ok(Number.isFinite(e[k]) && e[k] >= -1 && e[k] <= 1, `${mood}.${k} harus dalam batas`);
    }
    assert.ok(mataSah.has(e.mata), `${mood}.mata dikenali: ${e.mata}`);
    assert.ok(mulutSah.has(e.mulut), `${mood}.mulut dikenali: ${e.mulut}`);
    assert.ok(p.tutupMata >= 0 && p.tutupMata <= 1, `${mood}.tutupMata dalam batas`);
    assert.equal(p.getar, e.getar, `${mood}.getar diteruskan`);
    const sig = JSON.stringify(e);
    if (!sidik.has(sig)) sidik.set(sig, []);
    sidik.get(sig).push(mood);
  }
  assert.ok(sidik.size >= 30, `ekspresi prosedural cukup beragam (${sidik.size} variasi)`);

  const eks = mood => nyata.potretDari({mood, status: 'siap', t: 1000});
  assert.equal(eks('santai').tutupMata, 0);
  assert.equal(eks('tidur').tutupMata, 1, 'mood tidur memejamkan mata');
  assert.ok(eks('ketawa').tutupMata > .9, 'ketawa menutup mata bahagia');
  assert.equal(eks('senang').ekspresi.mulut, 'buka');
  assert.equal(eks('sedih').ekspresi.mulut, 'sedih');
  assert.ok(eks('sedih').ekspresi.airmata > .5, 'sedih berair mata');
  assert.equal(eks('marah').ekspresi.mulut, 'marah');
  assert.ok(eks('marah').ekspresi.marah > .5 && eks('marah').getar > 0, 'marah tegang dan bergetar');
  assert.equal(eks('kaget').ekspresi.mata, 'lebar');
  assert.ok(eks('kaget').ekspresi.alis > .5, 'kaget mengangkat alis');
  assert.equal(eks('kedinginan').ekspresi.dingin, 1);
  assert.equal(eks('kegerahan').ekspresi.panas, 1);
  assert.ok(eks('kegerahan').ekspresi.keringat > .5);
  assert.equal(eks('malu').ekspresi.pipi, 1, 'malu merona penuh');
  assert.ok(eks('terharu').ekspresi.airmata > .3 && eks('terharu').ekspresi.hati > .2, 'terharu berair mata dan hati');
  assert.ok(eks('genit').ekspresi.hati > .5, 'genit memancarkan hati');
  assert.equal(eks('melamun').ekspresi.kilau, 0, 'melamun tanpa kilau');
  assert.equal(eks('curiga').ekspresi.mulut, 'kecil');
  assert.deepEqual(eks('marah'), nyata.potretDari({mood: 'marah', status: 'siap', t: 1000}), 'ekspresi deterministik');
  assert.deepEqual(
    nyata.potretDari({mood: 'takut', status: 'siap', t: 10, tenang: true}).ekspresi,
    nyata.potretDari({mood: 'takut', status: 'siap', t: 9000, tenang: true}).ekspresi,
    'ekspresi tidak bergantung waktu',
  );
});

test('M7 7.1 lengan Nyata: 15 gestur ber-IK, gerak halus, dan beku saat kurangi animasi', () => {
  const daftar = ['diam', 'lambai', 'tepuk', 'tari', 'bicara', 'buka', 'hati', 'hormat', 'tunjuk', 'pikir', 'dengar', 'tutupmuka', 'mohon', 'tunduk', 'doa'];
  const pose = (g, t, lain = {}) => nyata.potretDari({mood: 'santai', status: 'siap', gestur: g, t, ...lain}).lengan;
  for (const g of daftar) {
    const l = pose(g, 1234);
    assert.equal(l.pose, g);
    for (const sisi of ['l', 'r']) {
      const p = l[sisi];
      for (const k of ['x', 'y', 'buka', 'putar']) assert.ok(Number.isFinite(p[k]), `${g}.${sisi}.${k} terbatas`);
      assert.ok(p.x >= -200 && p.x <= 1224, `${g}.${sisi}.x dalam jangkauan`);
      assert.ok(p.y >= 450 && p.y <= 1400, `${g}.${sisi}.y dalam jangkauan`);
      assert.ok(p.buka >= 0 && p.buka <= 1, `${g}.${sisi}.buka dalam batas`);
      assert.ok(Math.abs(p.putar) <= .5, `${g}.${sisi}.putar dalam batas`);
    }
  }
  const diam = pose('diam', 1234), lambai = pose('lambai', 1234), buka = pose('buka', 1234);
  assert.ok(lambai.r.y < 700 && lambai.l.y > 1200, 'lambai mengangkat tangan kanan');
  assert.ok(lambai.r.y < diam.r.y - 400);
  assert.ok(buka.l.x < 100 && buka.r.x > 950, 'buka merentangkan tangan');
  const tunjuk = pose('tunjuk', 1234);
  assert.equal(tunjuk.r.tunjuk, 1, 'tunjuk menunjuk satu jari');
  assert.ok(tunjuk.r.buka < .5, 'jari lain menggenggam saat menunjuk');
  const hati = pose('hati', 1234);
  assert.ok(Math.abs(hati.l.x - 512) < 60 && Math.abs(hati.r.x - 512) < 60 && hati.l.y < 1100, 'hati di depan dada');
  const doa = pose('doa', 1234);
  assert.ok(Math.abs(doa.l.x - doa.r.x) < 80 && doa.l.y > 850, 'doa merapatkan tangan');
  const tepuk = pose('tepuk', 1234);
  assert.ok(Math.abs(tepuk.l.x - tepuk.r.x) < 120, 'tepuk mendekatkan kedua tangan');
  const tari = pose('tari', 1234);
  assert.ok(Math.abs(tari.l.x - tari.r.x) > 200, 'tari membuka kedua tangan');

  // gerak tangan halus: perubahan tiap 25 ms kecil, dan tangan diam tetap bernapas
  for (const g of ['diam', 'lambai', 'tepuk', 'tari', 'bicara', 'hati']) {
    let lalu = null, maks = 0;
    for (let t = 0; t <= 8000; t += 25) {
      const p = pose(g, t);
      if (lalu) for (const sisi of ['l', 'r']) maks = Math.max(maks, Math.hypot(p[sisi].x - lalu[sisi].x, p[sisi].y - lalu[sisi].y));
      lalu = p;
    }
    assert.ok(maks < 12, `${g}: langkah 25 ms halus (${maks.toFixed(2)} px)`);
  }
  let diamMinX = 9999, diamMaxX = -9999, diamMinY = 9999, diamMaxY = -9999;
  for (let t = 0; t <= 8000; t += 100) {
    const p = pose('diam', t);
    for (const sisi of ['l', 'r']) {
      diamMinX = Math.min(diamMinX, p[sisi].x); diamMaxX = Math.max(diamMaxX, p[sisi].x);
      diamMinY = Math.min(diamMinY, p[sisi].y); diamMaxY = Math.max(diamMaxY, p[sisi].y);
    }
  }
  assert.ok(diamMaxX - diamMinX > 4 && diamMaxY - diamMinY > 4, 'tangan diam ikut bernapas halus');

  const bekuA = pose('tari', 100, {tenang: true});
  const bekuB = pose('tari', 5000, {tenang: true});
  assert.deepEqual(bekuA, bekuB, 'lengan beku saat kurangi animasi');
  assert.equal(bekuA.l.x, 318);
  assert.equal(bekuA.l.y, 770);
  const tidur = nyata.potretDari({mood: 'tidur', status: 'tidur', t: 1234}).lengan;
  assert.equal(tidur.pose, 'tidur');
  assert.ok(tidur.l.y > 1200 && tidur.r.y > 1200, 'tangan tidur beristirahat');
  const sayang = pose('diam', 1234, {mood: 'sayang'});
  assert.ok(sayang.l.y < diam.l.y - 40, 'mood sayang mengangkat tangan ke depan');
});

test('M7 7.1 renderer Nyata: ekspresi, lengan, zona tangan, dan reaksi sentuh', async () => {
  const r = nyata.buatNyata(asetUji);
  const w = 800, h = 600;
  const o = {mood: 'santai', status: 'siap', t: 1000, tenang: true};
  const santai = gambarUji(r, o, w, h).log;
  assert.deepEqual(gambarDi(santai), ['buka']);
  assert.ok(santai.some(c => c[0] === 'stroke') && santai.some(c => c[0] === 'ellipse'), 'lengan dan tangan digambar prosedural');

  // mood berbeda menghasilkan gambar berbeda; efek waktu beku saat kurangi animasi
  const moodUji = ['santai', 'senang', 'sedih', 'marah', 'kaget', 'tidur', 'malu', 'kedinginan', 'terharu'];
  const logMood = Object.fromEntries(moodUji.map(mood => [mood, gambarUji(r, {...o, mood}, w, h).log]));
  for (let i = 0; i < moodUji.length; i++) {
    for (let j = i + 1; j < moodUji.length; j++) {
      assert.notDeepEqual(logMood[moodUji[i]], logMood[moodUji[j]], `${moodUji[i]} vs ${moodUji[j]} harus berbeda`);
    }
  }
  const kedinginanA = gambarUji(r, {mood: 'kedinginan', status: 'siap', t: 100, tenang: true}).log;
  const kedinginanB = gambarUji(r, {mood: 'kedinginan', status: 'siap', t: 5000, tenang: true}).log;
  assert.deepEqual(kedinginanA, kedinginanB, 'ekspresi dan lengan beku saat kurangi animasi');
  const kedinginanGerakA = gambarUji(r, {mood: 'kedinginan', status: 'siap', t: 100}).log;
  const kedinginanGerakB = gambarUji(r, {mood: 'kedinginan', status: 'siap', t: 900}).log;
  assert.notDeepEqual(kedinginanGerakA, kedinginanGerakB, 'efek ekspresi bergerak halus terhadap waktu');
  assert.deepEqual(gambarUji(r, {mood: 'kedinginan', status: 'siap', t: 100}).log, kedinginanGerakA, 'gambar ekspresi deterministik');

  const diam = gambarUji(r, o, w, h).log;
  const lambai = gambarUji(r, {...o, gestur: 'lambai'}, w, h).log;
  const hati = gambarUji(r, {...o, gestur: 'hati'}, w, h).log;
  assert.notDeepEqual(lambai, diam, 'gestur lambai mengubah pose lengan');
  assert.notDeepEqual(hati, diam, 'gestur hati menggambar pose dan hati');
  assert.notDeepEqual(lambai, hati);
  assert.equal(gambarUji(r, {...o, gestur: 'tari'}, w, h).log.filter(c => c[0] === 'rotate').length, 0);

  // zona tangan mengalahkan badan, dan tetap mengikuti skala/posisi potret
  const geo = nyata.potretDari({mood: 'santai', status: 'siap', t: 0, gestur: 'diam', tenang: true});
  assert.deepEqual(geo.lengan.l, {x: 218, y: 1322, buka: .82, tunjuk: 0, putar: 0});
  const fit = (h * 1.06) / 1536;
  const x0 = w * .5 - (548 / 1024) * (1024 * fit), y0 = h * .5 - 768 * fit;
  const titik = (bx, by) => [x0 + bx * fit, y0 + by * fit];
  gambarUji(r, o, w, h);
  assert.deepEqual(r.kena(...titik(240, 1349), w, h), {zona: 'tangan', sisi: -1});
  assert.deepEqual(r.kena(...titik(785, 1349), w, h), {zona: 'tangan', sisi: 1});
  assert.deepEqual(r.kena(...titik(553, 1106), w, h), {zona: 'badan'}, 'badan tetap dapat disentuh');
  assert.equal(r.kena(5, 5, w, h), null);

  // reaksi sentuh mengangkat tangan, stabil saat tenang, hilang setelah lepas
  const r2 = nyata.buatNyata(asetUji);
  const senang = {mood: 'senang', status: 'siap', t: 1000, gestur: 'diam', tenang: true};
  const awal = gambarUji(r2, senang, w, h).log;
  r2.pegang({zona: 'tangan', sisi: 1}, 0, 0);
  const reaksi = gambarUji(r2, senang, w, h).log;
  assert.notDeepEqual(reaksi, awal, 'sentuhan tangan mengangkat lengan');
  assert.deepEqual(gambarUji(r2, senang, w, h).log, reaksi, 'reaksi stabil saat kurangi animasi');
  r2.lepas();
  assert.deepEqual(gambarUji(r2, senang, w, h).log, awal, 'lepas mengembalikan pose semula');
  r2.pegang({zona: 'tangan', sisi: -1});
  r2.lepas();
  assert.deepEqual(gambarUji(r2, senang, w, h).log, awal, 'pegang tanpa koordinat tetap aman');

  // reaksi mereda dengan sendirinya dalam waktu nyata
  const r3 = nyata.buatNyata(asetUji);
  const hidup = {mood: 'senang', status: 'siap', t: 1000, gestur: 'diam'};
  const awal3 = gambarUji(r3, hidup, w, h).log;
  r3.pegang({zona: 'tangan', sisi: 1}, 0, 0);
  assert.notDeepEqual(gambarUji(r3, hidup, w, h).log, awal3, 'reaksi mulai terlihat');
  await new Promise(res => setTimeout(res, 980));
  assert.deepEqual(gambarUji(r3, hidup, w, h).log, awal3, 'reaksi sentuh mereda dan lengan kembali');
});
