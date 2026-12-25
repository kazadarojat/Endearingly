import assert from 'node:assert/strict';
import {test} from 'node:test';
import {existsSync, readFileSync, statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import * as viseme from '../viseme.js';
import * as live3d from '../live3d.js';
import {
  KANAL, MOODS_MINI, sanitasiKeadaan, sanitasiViseme, sanitasiTata, sanitasiGaya, sanitasiPutar, sanitasiOrbit,
  sanitasiPanggung, urlMini,
  bukaPip, buatPengendaliMini, pasangKlikTembus, mulaiMini,
} from '../mini.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const baca = nama => readFileSync(new URL('../' + nama, import.meta.url), 'utf8');
const html = baca('index.html');
const server = baca('server.ps1');
const miniHtml = baca('mini.html');
const miniJs = baca('mini.js');
const sw = baca('sw.js');
const gitignore = baca('.gitignore');

function section(start, end) {
  const from = html.indexOf(start), to = html.indexOf(end, from);
  assert.ok(from >= 0 && to > from, 'bagian UI harus ada: ' + start);
  return html.slice(from, to);
}

/* ---------- PWA ---------- */

test('M10 manifest, ikon PNG, dan service worker aman untuk PWA', () => {
  const manifest = JSON.parse(baca('manifest.webmanifest'));
  assert.equal(manifest.name, 'Endearingly - Ringly');
  assert.equal(manifest.short_name, 'Ringly');
  assert.equal(manifest.start_url, '/');
  assert.equal(manifest.scope, '/');
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.lang, 'id');
  assert.match(manifest.theme_color, /^#[0-9a-f]{6}$/i);
  assert.equal(JSON.stringify(manifest).includes('http'), false, 'manifest tidak memuat URL eksternal');
  const ikon = new Map(manifest.icons.map(i => [i.sizes, i]));
  for (const ukuran of ['192x192', '512x512']) {
    const i = ikon.get(ukuran);
    assert.ok(i, 'ikon ' + ukuran + ' harus ada');
    assert.equal(i.type, 'image/png');
    assert.match(i.src, /^\/ikon\/ringly-\d+\.png$/);
    const file = new URL('../' + i.src.slice(1), import.meta.url);
    assert.ok(existsSync(file), 'berkas ikon harus ada: ' + i.src);
    const buf = readFileSync(file);
    assert.deepEqual([...buf.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], 'PNG valid');
    assert.equal(buf.readUInt32BE(16), Number(ukuran.split('x')[0]));
    assert.equal(buf.readUInt32BE(20), Number(ukuran.split('x')[1]));
    assert.ok(statSync(file).size > 1000 && statSync(file).size < 500000, 'ukuran ikon wajar');
  }
  assert.match(ikon.get('512x512').purpose, /maskable/);

  assert.ok(sw.includes("const ASET = ['/manifest.webmanifest', '/ikon/ringly-192.png', '/ikon/ringly-512.png']"));
  assert.match(sw, /self\.addEventListener\('install'/);
  assert.match(sw, /self\.addEventListener\('activate'/);
  assert.match(sw, /self\.skipWaiting\(\)/);
  assert.match(sw, /self\.clients\.claim\(\)/);
  assert.match(sw, /self\.addEventListener\('fetch'/);
  assert.match(sw, /req\.method !== 'GET'/);
  assert.match(sw, /url\.origin !== self\.location\.origin/);
  assert.match(sw, /url\.pathname\.startsWith\('\/api\/'\)/);
  assert.match(sw, /url\.pathname === '\/stat'/);
  assert.match(sw, /url\.pathname\.startsWith\('\/kenangan\/'\)/);
  assert.match(sw, /if \(!ASET\.includes\(url\.pathname\)\) return;/);
  assert.equal(sw.includes("caches.match('/index.html')"), false, 'tidak ada cache navigasi basi');
  assert.equal(sw.includes('http://'), false, 'service worker tanpa URL eksternal');
  assert.equal(sw.includes('https://'), false, 'service worker tanpa URL eksternal');

  assert.ok(html.includes('<link rel="manifest" href="/manifest.webmanifest">'));
  assert.ok(html.includes('<meta name="theme-color" content="#ff6aa8">'));
  assert.ok(html.includes('<link rel="icon" type="image/png" href="/ikon/ringly-192.png">'));
  assert.ok(html.includes("navigator.serviceWorker.register('/sw.js')"));
  assert.ok(html.includes("if ('serviceWorker' in navigator)"));
});

test('M10 server routes serve mini page, manifest, icons, keepsakes and local loopback CORS safely', () => {
  assert.ok(server.includes(".webmanifest' = 'application/manifest+json"));
  assert.ok(server.includes("$ikonRoot = Join-Path $PSScriptRoot 'ikon'"));
  assert.ok(server.includes("$kenanganRoot = Join-Path $PSScriptRoot 'data\\kenangan'"));
  assert.ok(server.includes('$asalLokal = @("http://localhost:$port", "http://127.0.0.1:$port")'));
  assert.match(server, /if \(\$path -eq '\/' -and \$ctx\.Request\.Url\.Query -match '\(\^\|&\)mini=1\(&\|\$\)'\)/);
  assert.ok(server.includes("Join-Path $PSScriptRoot 'mini.html'"));

  const manifestFrom = server.indexOf("if ($path -eq '/manifest.webmanifest')");
  assert.ok(manifestFrom > 0);
  const manifestRoute = server.slice(manifestFrom, server.indexOf("if ($path -eq '/mini.html')", manifestFrom));
  assert.match(manifestRoute, /manifest\.webmanifest/);
  assert.match(manifestRoute, /\$types\['\.webmanifest'\]/);

  const miniFrom = server.indexOf("if ($path -eq '/mini.html')");
  const miniRoute = server.slice(miniFrom, server.indexOf("if ($path.StartsWith('/ikon/'))", miniFrom));
  assert.match(miniRoute, /mini\.html/);
  assert.match(miniRoute, /text\/html/);

  const from = server.indexOf("if ($path.StartsWith('/ikon/'))");
  const to = server.indexOf("if ($path.StartsWith('/kenangan/'))", from);
  assert.ok(from >= 0 && to > from, 'rute /ikon/ harus ada');
  const ikonRoute = server.slice(from, to);
  assert.match(ikonRoute, /\$ikonRoot/);
  assert.match(ikonRoute, /GetFullPath\(/);
  assert.match(ikonRoute, /\$ext -ne '\.png'/);
  assert.match(ikonRoute, /StartsWith\(\$ikonRoot \+ '\\', \[StringComparison\]::OrdinalIgnoreCase\)/);
  assert.match(ikonRoute, /Test-Path -LiteralPath \$file -PathType Leaf/);
  assert.match(ikonRoute, /StatusCode = 404/);

  const fromK = server.indexOf("if ($path.StartsWith('/kenangan/'))");
  const toK = server.indexOf("$ctx.Response.Headers.Add('Cache-Control','no-store')", fromK);
  assert.ok(fromK >= 0 && toK > fromK, 'rute /kenangan/ harus ada');
  const kenanganRoute = server.slice(fromK, toK);
  assert.match(kenanganRoute, /\$kenanganRoot/);
  assert.match(kenanganRoute, /GetFullPath\(/);
  assert.match(kenanganRoute, /\$ext -ne '\.png'/);
  assert.match(kenanganRoute, /StartsWith\(\$kenanganRoot \+ '\\', \[StringComparison\]::OrdinalIgnoreCase\)/);
  assert.match(kenanganRoute, /Test-Path -LiteralPath \$file -PathType Leaf/);
  assert.match(kenanganRoute, /StatusCode = 404/);

  assert.ok(server.includes('if ($asalLokal -contains $origin)'));
  assert.ok(server.includes("$ctx.Response.Headers.Add('Access-Control-Allow-Origin', $origin)"));
  assert.ok(server.includes("$ctx.Response.Headers.Add('Vary', 'Origin')"));
  assert.ok(server.includes("$ctx.Request.HttpMethod -eq 'OPTIONS'"));
  assert.ok(server.includes("$ctx.Response.Headers.Add('Access-Control-Allow-Headers', 'Content-Type, X-Ringly-Local')"));
  assert.ok(server.includes('($asalLokal -notcontains $origin)'));
  assert.equal(server.includes("-ne \"http://localhost:$port\""), false, 'origin loopback 127.0.0.1 juga diterima');
});

/* ---------- mini.js pure helpers ---------- */

test('M10 mini state sanitizer strips unknown data, clamps values, and blocks prototype pollution', () => {
  assert.deepEqual(sanitasiViseme(null), null);
  assert.deepEqual(sanitasiViseme({vokal: 'a', faktor: 2, lebar: -1, bulat: 9, buka: .5, jahat: 1}),
    {vokal: 'a', faktor: 1, lebar: 0, bulat: 1, buka: .5});
  assert.deepEqual(sanitasiViseme({vokal: 'z'}), {vokal: null, faktor: 1, lebar: .5, bulat: 0, buka: 0});
  assert.deepEqual(sanitasiTata({x: 999, y: -999, skala: 99}), {x: 50, y: -50, skala: 2});
  assert.deepEqual(sanitasiTata(null), {x: 0, y: 0, skala: 1});
  assert.equal(sanitasiPutar(0), 0);
  assert.equal(sanitasiPutar(360), 0);
  assert.equal(sanitasiPutar(725), 5);
  assert.equal(sanitasiPutar(-90), 270);
  assert.equal(sanitasiPutar('90'), 0);
  assert.equal(sanitasiPutar(NaN), 0);
  assert.deepEqual(sanitasiOrbit(null), {yaw: 0, pitch: 0});
  assert.deepEqual(sanitasiOrbit({yaw: 999, pitch: -999}), {yaw: 180, pitch: -20});
  assert.deepEqual(sanitasiOrbit({yaw: -45, pitch: 30}), {yaw: -45, pitch: 30});
  assert.deepEqual(sanitasiOrbit({yaw: '90', pitch: NaN}), {yaw: 0, pitch: 0});
  assert.deepEqual(sanitasiPanggung(null),
    {tema: 'malam', cahaya: 100, kontras: 0, arah: 45, warna: '#ffffff', bayangan: true});
  assert.deepEqual(sanitasiPanggung({tema: 'jahat', cahaya: 999, kontras: -999, arah: 999, warna: 'url(x)', bayangan: 0}),
    {tema: 'malam', cahaya: 150, kontras: -60, arah: 180, warna: '#ffffff', bayangan: true});

  const kotor = JSON.parse('{"__proto__":{"polusi":1},"mood":"<script>alert(1)</script>","status":"menyerang","gestur":"jahat",' +
    '"ex":9,"ey":-9,"mulut":3,"tenang":1,"gaya":{"warna":"#ff8fc7","angka":2,"aktif":true,"objek":{"x":1},"__proto__":{"p":2}},' +
    '"tata":{"x":-99,"y":99,"skala":0},"putar":-90,"orbit":{"yaw":400,"pitch":-90,"jahat":true},' +
    '"panggung":{"tema":"senja","cahaya":10,"kontras":90,"arah":-500,"warna":"#AABBCC","bayangan":false,"jahat":true},' +
    '"memori":"rahasia","izin":{"kamera":true},"viseme":{"vokal":"u","faktor":0.5,"lebar":0.1,"bulat":1,"buka":0.4}}');
  const bersih = sanitasiKeadaan(kotor);
  assert.deepEqual(Object.keys(bersih).sort(),
    ['ex', 'ey', 'gaya', 'gestur', 'mood', 'mulut', 'orbit', 'panggung', 'putar', 'status', 'tata', 'tenang', 'viseme'].sort());
  assert.equal(bersih.mood.length <= 40, true);
  assert.equal(bersih.status, 'siap');
  assert.equal(bersih.gestur, null);
  assert.equal(bersih.ex, 1);
  assert.equal(bersih.ey, -1);
  assert.equal(bersih.mulut, 1);
  assert.equal(bersih.tenang, true);
  assert.deepEqual(bersih.gaya, {warna: '#ff8fc7', angka: 2, aktif: true});
  assert.deepEqual(bersih.tata, {x: -50, y: 50, skala: .5});
  assert.equal(bersih.putar, 270);
  assert.deepEqual(bersih.orbit, {yaw: 180, pitch: -20});
  assert.deepEqual(bersih.panggung,
    {tema: 'senja', cahaya: 50, kontras: 60, arah: -180, warna: '#aabbcc', bayangan: false});
  assert.equal(bersih.panggung.jahat, undefined);
  assert.deepEqual(bersih.viseme, {vokal: 'u', faktor: .5, lebar: .1, bulat: 1, buka: .4});
  assert.equal('memori' in bersih, false);
  assert.equal('izin' in bersih, false);
  assert.equal({}.polusi, undefined);
  assert.equal({}.p, undefined);
  assert.equal(Object.getPrototypeOf(bersih.gaya), Object.prototype);

  assert.deepEqual(sanitasiKeadaan({mood: '', status: 'tidur'}).mood, 'santai');
  assert.equal(sanitasiKeadaan({status: 'tidur'}).status, 'tidur');
  assert.deepEqual(sanitasiGaya([1, 2]), {});
  assert.deepEqual(sanitasiGaya(null), {});

  assert.equal(urlMini(), '/mini.html?renderer=chibi&transparan=1');
  assert.equal(urlMini({gaya: 'live2d', transparan: false}), '/mini.html?renderer=live2d&transparan=0');
  assert.equal(urlMini({gaya: 'jahat'}), '/mini.html?renderer=chibi&transparan=1');
  assert.equal(urlMini({gaya: '3d', dasar: '/base'}), '/base/mini.html?renderer=3d&transparan=1');
  assert.ok(MOODS_MINI.santai && MOODS_MINI.santai.f?.length);
});

test('M10 Document Picture-in-Picture moves the canvas, shows disclosure, and restores on close', async () => {
  const sibling = {parentNode: null};
  const induk = {inserted: [], adopted: [], insertBefore(node, ref) { this.inserted.push([node, ref]); node.parentNode = this; }};
  sibling.parentNode = induk;
  const asalDoc = {adoptNode(n) { induk.adopted.push(n); n.ownerDocument = asalDoc; return n; }};
  const kanvas = {ownerDocument: asalDoc, parentNode: induk, nextSibling: sibling,
    style: {cssText: 'position:fixed'}, getAttribute: () => 'position:fixed'};
  const infoEl = {textContent: '', attrs: {}, style: {}, setAttribute(k, v) { this.attrs[k] = v; }};
  const pipDoc = {documentElement: {style: {}}, body: {style: {}, appended: [],
    append(...xs) { this.appended.push(...xs); for (const x of xs) if (x === kanvas) kanvas.ownerDocument = pipDoc; }},
  createElement: tag => tag === 'div' ? infoEl : {}};
  let pagehide = null, closed = 0, ditutup = 0;
  const pipWin = {document: pipDoc,
    addEventListener(ev, fn) { if (ev === 'pagehide') pagehide = fn; },
    close() { closed++; }};
  const jendela = {documentPictureInPicture: {requestWindow: async opts => {
    assert.deepEqual(opts, {width: 300, height: 340});
    return pipWin;
  }}};
  const hasil = await bukaPip({jendela, kanvas, transparan: true, saatTutup: () => ditutup++});
  assert.equal(hasil.mode, 'pip');
  assert.equal(infoEl.textContent, 'Ringly · karakter AI');
  assert.match(infoEl.attrs['aria-label'], /karakter AI; bukan orang nyata/);
  assert.deepEqual(pipDoc.body.appended, [infoEl, kanvas]);
  assert.match(kanvas.style.cssText, /position:fixed/);
  assert.match(kanvas.style.cssText, /100vw/);
  assert.match(pipDoc.body.style.cssText, /background:transparent/);
  assert.match(infoEl.style.cssText, /pointer-events:none/);

  hasil.tutup();
  assert.equal(induk.adopted[0], kanvas);
  assert.equal(induk.inserted.length, 1);
  assert.deepEqual([induk.inserted[0][0], induk.inserted[0][1]], [kanvas, sibling]);
  assert.equal(kanvas.style.cssText, 'position:fixed');
  assert.equal(closed, 1);
  assert.equal(ditutup, 1);
  hasil.tutup();
  assert.equal(ditutup, 1, 'tutup kedua tidak menggandakan pemulihan');

  const solid = await bukaPip({jendela: {documentPictureInPicture: {requestWindow: async () => ({
    document: {documentElement: {style: {}}, body: {style: {}, append() {}}, createElement: () => ({style: {}, setAttribute() {}})},
    addEventListener() {}, close() {}})}}, kanvas: {ownerDocument: asalDoc, style: {}, parentNode: null}, transparan: false});
  assert.match(solid.jendela.document.body.style.cssText, /background:#0d0a12/);
  solid.tutup();

  await assert.rejects(() => bukaPip({jendela: {}, kanvas}), /tidak tersedia/);
  await assert.rejects(() => bukaPip({jendela, kanvas: null}), /Kanvas karakter/);
});

function kelasKanal() {
  const instances = [];
  class ChannelPalsu {
    constructor(nama) { this.nama = nama; this.dikirim = []; this.ditutup = false; instances.push(this); }
    postMessage(m) { this.dikirim.push(m); }
    close() { this.ditutup = true; }
  }
  ChannelPalsu.instances = instances;
  return ChannelPalsu;
}

test('M10 mini controller opens popup, mirrors throttled visual state only, and cleans up', async () => {
  const ChannelPalsu = kelasKanal();
  const status = [];
  const popup = {closed: false, close() { this.closed = true; }};
  let urlDibuka = null;
  const jendela = {open(url, nama, fitur) { urlDibuka = {url, nama, fitur}; return popup; }};
  const mini = buatPengendaliMini({jendela, kanvas: {}, gaya: () => 'live2d', transparan: () => true,
    Channel: ChannelPalsu, saatStatus: t => status.push(t)});
  const hasil = await mini.buka({pilihan: 'auto'});
  assert.equal(hasil.mode, 'popup');
  assert.equal(mini.mode, 'popup');
  assert.equal(mini.aktif, true);
  assert.equal(mini.jendela, popup);
  assert.deepEqual(urlDibuka, {url: '/mini.html?renderer=live2d&transparan=1', nama: 'ringly-mini', fitur: 'popup=yes,width=320,height=360'});
  assert.equal(ChannelPalsu.instances.length, 1);
  const kanal = ChannelPalsu.instances[0];
  assert.equal(kanal.nama, KANAL);

  mini.frame({mood: 'senang', status: 'berbicara', gestur: 'bicara', ex: 9, ey: -9, mulut: .5,
    viseme: {vokal: 'a', faktor: 1, lebar: .7, bulat: .1, buka: .5}, gaya: {warna: '#fff', objek: {jahat: 1}},
    tata: {x: 999, y: 0, skala: 1}, putar: 450, memori: 'tidak boleh', izin: {kamera: true}, t: 100});
  mini.frame({mood: 'marah', t: 120});
  mini.frame({mood: 'marah', t: 140});
  assert.equal(kanal.dikirim.length, 2, 'siaran dibatasi sekitar 30 FPS');
  assert.equal(kanal.dikirim[0].jenis, 'keadaan');
  assert.equal(kanal.dikirim[0].mood, 'senang');
  assert.equal(kanal.dikirim[0].status, 'berbicara');
  assert.equal(kanal.dikirim[0].ex, 1);
  assert.deepEqual(kanal.dikirim[0].gaya, {warna: '#fff'});
  assert.deepEqual(kanal.dikirim[0].tata, {x: 50, y: 0, skala: 1});
  assert.equal(kanal.dikirim[0].putar, 90);
  assert.equal('memori' in kanal.dikirim[0], false);
  assert.equal('izin' in kanal.dikirim[0], false);
  assert.equal(kanal.dikirim[1].mood, 'marah');

  mini.tutup();
  assert.equal(mini.aktif, false);
  assert.equal(popup.closed, true);
  assert.equal(kanal.ditutup, true);
  mini.frame({mood: 'sedih', t: 500});
  assert.equal(kanal.dikirim.length, 2, 'tidak menyiarkan setelah ditutup');
  assert.ok(status.some(s => /terbuka/.test(s)));
  assert.equal(status.includes('Jendela mini ditutup.'), true);

  const terblokir = [];
  const diblokir = buatPengendaliMini({jendela: {open() { return null; }}, Channel: ChannelPalsu, saatStatus: t => terblokir.push(t)});
  assert.equal(await diblokir.buka({pilihan: 'popup'}), null);
  assert.equal(diblokir.aktif, false);
  assert.match(terblokir.at(-1), /diblokir/i);
});

test('M10 mini controller prefers Document PiP, falls back to popup, and never broadcasts while mirrored by PiP', async () => {
  const ChannelPalsu = kelasKanal();
  const status = [];
  let opsiPip = null, tutupPip = 0;
  const miniPip = buatPengendaliMini({
    jendela: {documentPictureInPicture: {requestWindow() {}}}, kanvas: {}, Channel: ChannelPalsu,
    saatStatus: t => status.push(t),
    pipFn: async opsi => {
      opsiPip = opsi;
      return {mode: 'pip', jendela: {close() {}}, tutup() { tutupPip++; opsi.saatTutup(); }};
    },
  });
  const hasil = await miniPip.buka({pilihan: 'auto', transparan: false});
  assert.equal(hasil.mode, 'pip');
  assert.equal(opsiPip.transparan, false);
  assert.equal(opsiPip.jendela.documentPictureInPicture !== undefined, true);
  assert.equal(ChannelPalsu.instances.length, 0, 'PiP tidak membuat kanal siaran');
  miniPip.frame({mood: 'senang', t: 100});
  assert.equal(ChannelPalsu.instances.length, 0);
  assert.ok(status.includes('Jendela karakter (PiP) terbuka.'));
  assert.equal(miniPip.tutup(), true);
  assert.equal(tutupPip, 1);
  assert.equal(miniPip.aktif, false);
  assert.ok(status.includes('Jendela karakter ditutup.'));

  const statusGagal = [];
  const popup = {closed: false, close() { this.closed = true; }};
  let urlDibuka = null;
  const jatuh = buatPengendaliMini({
    jendela: {documentPictureInPicture: {requestWindow() {}},
      open(url) { urlDibuka = url; return popup; }},
    kanvas: {}, Channel: ChannelPalsu, saatStatus: t => statusGagal.push(t),
    pipFn: async () => { throw new Error('PiP butuh gestur'); },
  });
  const turunan = await jatuh.buka({pilihan: 'auto', transparan: true});
  assert.equal(turunan.mode, 'popup');
  assert.equal(urlDibuka, '/mini.html?renderer=chibi&transparan=1');
  assert.ok(statusGagal.some(s => /Picture-in-Picture gagal.*gestur/.test(s)));
  assert.ok(statusGagal.includes('Jendela mini terbuka (transparan).'));
  jatuh.tutup();
  assert.equal(popup.closed, true);
});

test('M10 click-through detects transparent canvas pixels only inside the desktop wrapper', () => {
  let tembus = null, handler = null, dilepas = 0;
  const api = {setClickThrough: v => { tembus = v; }};
  const jendela = {
    ringlyDesktop: api,
    addEventListener(ev, fn) { if (ev === 'mousemove') handler = fn; },
    removeEventListener() { dilepas++; },
  };
  let alpha = 255;
  const konteks = {getImageData: () => ({data: [255, 143, 199, alpha]})};
  const kanvas = {width: 100, height: 100, getBoundingClientRect: () => ({left: 0, top: 0, width: 100, height: 100})};
  let diAtas = null;
  const dokumen = {elementFromPoint: () => diAtas};
  let sekarang = 1000;
  const hentikan = pasangKlikTembus({jendela, kanvas, konteks, transparan: true, dokumen, sekarang: () => sekarang});
  assert.equal(tembus, false);
  handler({clientX: 50, clientY: 50});
  assert.equal(tembus, false, 'piksel karakter tidak klik-tembus');
  alpha = 0; sekarang += 60; handler({clientX: 60, clientY: 60});
  assert.equal(tembus, true, 'area transparan klik-tembus');
  alpha = 255; sekarang += 60; handler({clientX: 40, clientY: 40});
  assert.equal(tembus, false, 'kembali pegang saat kursor di atas karakter');
  alpha = 0; sekarang += 60; handler({clientX: 50, clientY: 50});
  assert.equal(tembus, true);
  diAtas = {id: 'minidrag'}; sekarang += 60; handler({clientX: 50, clientY: 50});
  assert.equal(tembus, false, 'bilah seret tetap bisa diklik');
  sekarang += 10; diAtas = null; alpha = 0; handler({clientX: 50, clientY: 50});
  assert.equal(tembus, false, 'cek di-throttle 50 ms');
  hentikan();
  assert.equal(dilepas, 1);
  assert.equal(tembus, false);

  let dipanggil = 0;
  const nonTransparan = pasangKlikTembus({jendela: {ringlyDesktop: {setClickThrough() { dipanggil++; }}},
    kanvas, konteks, transparan: false, dokumen});
  nonTransparan();
  assert.equal(dipanggil, 0, 'mode solid tidak mengatur klik-tembus');
});

/* ---------- mini page ---------- */

test('M10 mini page mirrors visual state, labels itself as AI character, and never touches memory/mic/camera', async () => {
  const calls = [];
  const renderer = {nama: 'uji', gambar(g, w, h, o) { calls.push({w, h, o, g}); }, hentikan() { calls.push({hentikan: true}); }};
  const konteks = {textAlign: '', textBaseline: ''};
  const cv = {width: 0, height: 0, clientWidth: 400, clientHeight: 300, getContext: () => konteks};
  const info = {textContent: ''};
  const classes = new Set();
  const doc = {
    documentElement: {dataset: {}},
    body: {classList: {toggle(k, on) { if (on) classes.add(k); else classes.delete(k); }, add(k) { classes.add(k); }},
      append(...xs) { this.appended = xs; }},
    getElementById(id) { return id === 'c' ? cv : id === 'miniinfo' ? info : null; },
    createElement(tag) { return {tag, style: {}, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }}; },
  };
  let kanalDitutup = false;
  const kanal = {onmessage: null, close() { kanalDitutup = true; }};
  const antre = [];
  const win = {location: {search: '?renderer=kaomoji&transparan=1'}, addEventListener() {}, removeEventListener() {}};
  const mini = mulaiMini({dokumen: doc, jendela: win, kanal, rAF: fn => antre.push(fn),
    pilihRenderer: async gaya => { calls.push({gaya}); return renderer; }});
  await mini.siap;
  assert.equal(calls[0].gaya, 'kaomoji');
  assert.equal(info.textContent, 'Ringly · karakter AI');
  assert.equal(classes.has('solid'), false);
  assert.equal(antre.length, 1);

  kanal.onmessage({data: {jenis: 'keadaan', mood: 'senang', status: 'berbicara', gestur: 'bicara', ex: 9, ey: -9,
    mulut: .7, viseme: {vokal: 'a', faktor: 1, lebar: .7, bulat: .1, buka: .6},
    gaya: {warna: '#ff8fc7'}, tata: {x: 0, y: 0, skala: 1}, putar: 135, orbit: {yaw: 40, pitch: 25},
    panggung: {tema: 'fajar', cahaya: 120, kontras: 10, arah: 90, warna: '#112233', bayangan: false},
    memori: 'tidak boleh', izin: {kamera: true}}});
  assert.equal(mini.keadaan.mood, 'senang');
  assert.equal(mini.keadaan.putar, 135);
  assert.deepEqual(mini.keadaan.orbit, {yaw: 40, pitch: 25});
  assert.deepEqual(mini.keadaan.panggung,
    {tema: 'fajar', cahaya: 120, kontras: 10, arah: 90, warna: '#112233', bayangan: false});
  assert.equal('memori' in mini.keadaan, false);
  kanal.onmessage({data: {jenis: 'lain', mood: 'marah'}});
  assert.equal(mini.keadaan.mood, 'senang', 'jenis pesan lain diabaikan');

  const frame = antre.shift();
  frame(1000);
  const gambar = calls.find(c => c.o);
  assert.ok(gambar, 'renderer dipanggil');
  assert.equal(gambar.w, 400);
  assert.equal(gambar.h, 300);
  assert.equal(gambar.g, konteks);
  assert.equal(gambar.o.mood, 'senang');
  assert.equal(gambar.o.status, 'berbicara');
  assert.equal(gambar.o.gestur, 'bicara');
  assert.equal(gambar.o.mulut, .7);
  assert.equal(gambar.o.viseme.vokal, 'a');
  assert.equal(gambar.o.tenang, false);
  assert.equal(gambar.o.gaya.warna, '#ff8fc7');
  assert.equal(gambar.o.putar, 135);
  assert.deepEqual(gambar.o.orbit, {yaw: 40, pitch: 25});
  assert.deepEqual(gambar.o.panggung,
    {tema: 'fajar', cahaya: 120, kontras: 10, arah: 90, warna: '#112233', bayangan: false});
  assert.equal(antre.length, 1, 'frame berikutnya dijadwalkan lewat rAF');

  mini.hentikan();
  assert.equal(kanalDitutup, true);
  assert.ok(calls.some(c => c.hentikan));
  const sebelum = antre.length;
  antre.shift()?.(2000);
  assert.equal(antre.length, sebelum - 1, 'frame berhenti setelah hentikan');

  const kelasSolid = new Set();
  const docSolid = {...doc, body: {classList: {toggle(k, on) { if (on) kelasSolid.add(k); }, add() {}},
    append() {}}};
  const solid = mulaiMini({dokumen: docSolid, jendela: {location: {search: '?renderer=chibi&transparan=0'}},
    kanal: {onmessage: null, close() {}}, rAF: () => {}, pilihRenderer: async () => renderer});
  await solid.siap;
  assert.equal(kelasSolid.has('solid'), true);
  solid.hentikan();

  assert.equal(miniHtml.includes('data-mini="1"'), true);
  assert.ok(miniHtml.includes('<script type="module" src="/mini.js"></script>'));
  assert.ok(miniHtml.includes('Ringly · karakter AI'));
  for (const teks of [miniHtml, miniJs]) {
    assert.equal(teks.includes('getUserMedia'), false, 'mini tidak meminta kamera/mikrofon');
    assert.equal(teks.includes('/api/local'), false, 'mini tidak menghubungi memori lokal');
    assert.equal(teks.includes('localStorage'), false, 'mini tidak memakai penyimpanan aplikasi');
    assert.equal(teks.includes('fetch('), false, 'mini tidak memanggil jaringan');
  }
});

test('M10 mini page redraws immediately on rotation messages even when rAF is throttled', async () => {
  const calls = [];
  const renderer = {gambar(g, w, h, o) { calls.push(o); }, hentikan() {}};
  const cv = {width: 0, height: 0, clientWidth: 400, clientHeight: 300, getContext: () => ({})};
  const classes = new Set();
  const doc = {
    documentElement: {dataset: {}},
    body: {classList: {toggle(k, on) { if (on) classes.add(k); else classes.delete(k); }, add() {}}, append() {}},
    getElementById(id) { return id === 'c' ? cv : null; },
    createElement() { return {style: {}, setAttribute() {}}; },
  };
  const kanal = {onmessage: null, close() {}};
  const antre = [];
  let jam = 1000;
  const win = {location: {search: '?renderer=3d&transparan=1'}, addEventListener() {}, removeEventListener() {}};
  const mini = mulaiMini({dokumen: doc, jendela: win, kanal, rAF: fn => antre.push(fn), sekarang: () => jam,
    pilihRenderer: async () => renderer});
  await mini.siap;
  assert.equal(antre.length, 1);
  kanal.onmessage({data: {jenis: 'keadaan', mood: 'santai', status: 'siap', putar: 60, orbit: {yaw: -30, pitch: 15}}});
  assert.equal(calls.length, 1, 'pesan rotasi langsung menggambar tanpa menunggu rAF');
  assert.equal(calls[0].putar, 60);
  assert.deepEqual(calls[0].orbit, {yaw: -30, pitch: 15});

  jam = 1010;
  kanal.onmessage({data: {jenis: 'keadaan', mood: 'santai', status: 'siap', putar: 120}});
  assert.equal(calls.length, 1, 'gambar langsung dibatasi agar tidak dobel dengan rAF');
  const frame = antre.shift();
  frame(1016);
  assert.equal(calls.length, 2);
  assert.equal(calls[1].putar, 120);
  assert.equal(antre.length, 1);

  jam = 1200;
  kanal.onmessage({data: {jenis: 'keadaan', mood: 'santai', status: 'siap', putar: 180}});
  assert.equal(calls.length, 3, 'rAF yang tertunda tidak menahan rotasi terbaru');
  assert.equal(calls[2].putar, 180);
  mini.hentikan();
});

test('M10 layered 3D/Hiyori renderers use popup mini and both pages share the three.js import map', async () => {
  const petaIndex = html.match(/<script type="importmap">([\s\S]*?)<\/script>/);
  const petaMini = miniHtml.match(/<script type="importmap">([\s\S]*?)<\/script>/);
  assert.ok(petaIndex, 'index.html harus punya import map');
  assert.ok(petaMini, 'mini.html harus punya import map agar 3D tidak gagal resolve modul');
  assert.deepEqual(JSON.parse(petaMini[1]), JSON.parse(petaIndex[1]), 'import map mini sama dengan index');
  const imports = JSON.parse(petaMini[1]).imports;
  for (const modul of ['three', 'three/addons/', '@pixiv/three-vrm']) {
    assert.ok(imports[modul], 'import map harus memuat ' + modul);
    assert.match(imports[modul], /^\/vrm\/core\//);
  }
  assert.ok(miniHtml.indexOf('type="importmap"') < miniHtml.indexOf('src="/mini.js"'), 'import map dimuat sebelum modul');
  assert.ok(server.includes("'mini.html'"), 'server melayani halaman mini');
  assert.ok(server.includes("$path -match '^/[A-Za-z0-9_-]+"), 'server melayani modul JS root termasuk layar.js');

  for (const id of ['tigad', 'hiyori']) {
    let pipDiminta = 0, urlDibuka = null;
    const popup = {closed: false, close() { this.closed = true; }};
    const status = [];
    const jendela = {
      document: {getElementById: el => el === id ? {} : null},
      documentPictureInPicture: {requestWindow() { pipDiminta++; return new Promise(() => {}); }},
      open(url) { urlDibuka = url; return popup; },
    };
    const mini = buatPengendaliMini({jendela, kanvas: {}, gaya: () => '3d',
      Channel: null, saatStatus: t => status.push(t)});
    const hasil = await mini.buka({pilihan: 'auto', transparan: true});
    assert.ok(hasil, 'jendela mini harus terbuka untuk kanvas overlay ' + id);
    assert.equal(hasil.mode, 'popup', 'renderer berlapis memakai popup, bukan PiP');
    assert.equal(pipDiminta, 0, 'Document PiP tidak diminta saat kanvas overlay ada');
    assert.equal(urlDibuka, '/mini.html?renderer=3d&transparan=1');
    assert.ok(status.includes('Jendela mini terbuka (transparan).'));
    assert.equal(mini.tutup(), true);
    assert.equal(popup.closed, true);
  }
  assert.ok(html.includes("globalThis.tutupPipBilaPerlu?.()"));
  assert.ok(html.includes('PiP tidak bisa memuat kanvas 3D'));
});

/* ---------- desktop wrapper ---------- */

test('M10 optional Electron shell is thin, isolated, loopback-only, and not autostart', () => {
  const pkg = JSON.parse(baca('desktop/package.json'));
  assert.equal(pkg.name, 'ringly-desktop-shell');
  assert.equal(pkg.private, true);
  assert.equal(pkg.main, 'main.js');
  assert.ok(pkg.devDependencies?.electron);
  assert.equal(pkg.dependencies, undefined, 'tidak ada dependensi runtime tambahan');

  const main = baca('desktop/main.js');
  for (const potongan of [
    "const URL_MIN = 'http://localhost:8765/?mini=1&transparan=1';",
    'transparent: true', 'frame: false', 'alwaysOnTop: true',
    'nodeIntegration: false', 'contextIsolation: true', 'sandbox: true', 'webSecurity: true',
    'setPermissionRequestHandler', 'callback(false)', 'setPermissionCheckHandler(() => false)',
    'setWindowOpenHandler', "action: 'deny'", "will-navigate", 'will-attach-webview',
    'setIgnoreMouseEvents(!!tembus, {forward: true})',
    "app.getPath('userData')", "ringly-shell.json", 'win.getBounds()', 'win.on(\'move\'', 'win.on(\'resize\'',
    'posisiTerlihat', 'screen.getAllDisplays()',
  ]) assert.ok(main.includes(potongan), 'main.js harus memuat: ' + potongan);
  assert.equal(main.includes('setLoginItemSettings'), false, 'tanpa autostart');
  assert.equal(main.includes('openExternal'), false, 'tanpa membuka URL eksternal');
  assert.equal(main.includes('nodeIntegration: true'), false, 'node integration selalu mati');
  assert.equal(main.includes('webSecurity: false'), false, 'web security selalu aktif');
  assert.equal(main.includes('getUserMedia'), false, 'shell tidak meminta media');
  assert.equal(main.includes('lokal.py'), false, 'shell tidak menyentuh backend memori');

  const preload = baca('desktop/preload.js');
  assert.ok(preload.includes("contextBridge.exposeInMainWorld('ringlyDesktop'"));
  assert.ok(preload.includes("ipcRenderer.send('ringly:klik-tembus'"));
  assert.equal(preload.includes('nodeIntegration'), false);
  assert.equal(preload.includes('fs.'), false);

  const readme = baca('desktop/README.md');
  assert.match(readme, /opsional/i);
  assert.match(readme, /http:\/\/localhost:8765/);
  assert.match(readme, /tidak ada autostart/i);
  assert.match(gitignore, /^desktop\/node_modules\/$/m);
  assert.match(gitignore, /^desktop\/dist\/$/m);
});

/* ---------- index UI integration ---------- */

test('M10 UI exposes mini window controls and draw loop broadcasts state safely', () => {
  for (const potongan of ['id="panelmini"', 'id="minitransparan"', 'id="minibuka"', 'id="minipopup"',
    'id="minitutup"', 'id="ministatus"', "import('/mini.js')", 'buatPengendaliMini(',
    'globalThis.RinglyMini = {frame: o => { try { miniKendali?.frame(o); } catch {} }};',
    "kanvas: cv, gaya: () => S.mode || 'chibi'",
    "transparan: () => $('minitransparan')?.checked !== false",
    'globalThis.RinglyMini?.frame?.({mood: name, status, gestur, mulut, viseme, ex, ey, tenang: kurangiGerak, gaya: gayaChibi, tata, putar, orbit, panggung, t});']) {
    assert.ok(html.includes(potongan), 'UI/integrasi M10 hilang: ' + potongan);
  }
  assert.match(html, /<input id="minitransparan" type="checkbox" checked>/);

  const calls = [], frameCalls = [], timers = [];
  let jam = 1000;
  const renderer = {nama: 'live2d', gambar(g, w, h, o) { calls.push(o); }};
  let fallback = 0, notes = [];
  const sandbox = {
    S: {awake: true, face: null, listening: false, talking: true, busy: false, loading: false,
      ucapTeks: 'Halo', ucapMulai: 50, mode: 'live2d', tata: {live2d: {x: 0, y: 0, skala: 1}}},
    cv: {clientWidth: 480, clientHeight: 360, width: 0, height: 0},
    g: {textAlign: '', textBaseline: ''},
    M: {wajah: 0},
    MOODS: {},
    renderer,
    modulTampilan: {buatKaomoji: () => renderer},
    mood: () => 'santai', statusWajah: () => 'berbicara', gesturWajah: () => 'bicara',
    bukaMulut: () => .8, kurangiGerak: false, ex: 0, ey: 0, gayaChibi: {},
    tampilMode: () => fallback++, note: t => notes.push(t),
    requestAnimationFrame: () => {},
    performance: {now: () => jam},
    setTimeout: (fn, ms) => { timers.push({fn, ms, batal: false}); return timers.length; },
    clearTimeout: id => { const t = timers[id - 1]; if (t) t.batal = true; },
    RinglyViseme: viseme.RinglyViseme,
    panggung3dBersih: live3d.panggungDari,
    RinglyMini: {frame: o => frameCalls.push(o)},
  };
  const context = vm.createContext(sandbox);
  const kode = section('let drawTerakhir = 0;', "import('/monitor.js')")
    .replace(/\nrequestAnimationFrame\(draw\);\s*$/, '\n');
  vm.runInContext(kode, context);
  const draw = vm.runInContext('draw', context);
  const gambarSekarang = vm.runInContext('gambarSekarang', context);

  draw(100);
  assert.equal(calls.length, 1);
  assert.equal(frameCalls.length, 1);
  assert.equal(frameCalls[0].mood, 'santai');
  assert.equal(frameCalls[0].status, 'berbicara');
  assert.equal(frameCalls[0].gestur, 'bicara');
  assert.equal(frameCalls[0].mulut, .8);
  assert.equal(frameCalls[0].viseme.vokal, 'a');
  assert.equal(frameCalls[0].tenang, false);
  assert.equal(frameCalls[0].t, 100);
  assert.deepEqual(frameCalls[0].tata, {x: 0, y: 0, skala: 1});
  assert.equal(frameCalls[0].putar, 0);

  sandbox.RinglyMini = {frame: () => { throw new Error('kanal putus'); }};
  draw(200);
  assert.equal(calls.length, 2, 'gambar tetap jalan walau siaran mini gagal');
  assert.equal(fallback, 0, 'renderer tidak dianggap gagal');
  assert.equal(notes.length, 0);

  delete sandbox.RinglyMini;
  draw(300);
  assert.equal(calls.length, 3, 'draw aman tanpa jendela mini');

  sandbox.RinglyMini = {frame: o => frameCalls.push(o)};
  sandbox.S.mode = '3d';
  sandbox.S.putar3d = 135;
  sandbox.S.orbit3d = {yaw: -20, pitch: 10};
  sandbox.S.panggung3d = {tema: 'senja', cahaya: 130, kontras: 20, arah: 90, warna: '#ffddaa', bayangan: false};
  const wajahAwal = sandbox.M.wajah;
  jam = 6000;
  gambarSekarang();
  assert.equal(calls.length, 4, 'slider 3D menggambar langsung tanpa menunggu rAF');
  assert.equal(calls[3].putar, 135);
  assert.deepEqual(calls[3].orbit, {yaw: -20, pitch: 10});
  assert.deepEqual(calls[3].panggung, sandbox.S.panggung3d);
  assert.equal(frameCalls.at(-1).putar, 135);
  assert.deepEqual(frameCalls.at(-1).orbit, {yaw: -20, pitch: 10});
  assert.deepEqual(frameCalls.at(-1).panggung, sandbox.S.panggung3d);
  assert.equal(sandbox.M.wajah, wajahAwal, 'gambar langsung tidak menambah hitungan frame');

  jam = 6010;
  sandbox.S.putar3d = 270;
  gambarSekarang();
  assert.equal(calls.length, 4, 'gambar langsung dibatasi saat input beruntun');
  assert.equal(timers.length, 1);
  assert.ok(timers[0].ms >= 20 && timers[0].ms <= 40);
  jam = 6040;
  timers[0].fn();
  assert.equal(calls.length, 5, 'timer trailing menggambar sudut terakhir');
  assert.equal(calls[4].putar, 270);
});
