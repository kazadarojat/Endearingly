import assert from 'node:assert/strict';
import {test} from 'node:test';
import {existsSync, readFileSync, statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import * as live3d from '../live3d.js';
import {muat3d} from '../tampilan.js';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const server = readFileSync(new URL('../server.ps1', import.meta.url), 'utf8');
const setup = readFileSync(new URL('../Setup.ps1', import.meta.url), 'utf8');
const gitignore = readFileSync(new URL('../.gitignore', import.meta.url), 'utf8');
const sumber3d = readFileSync(new URL('../live3d.js', import.meta.url), 'utf8');

function section(start, end) {
  const from = html.indexOf(start), to = html.indexOf(end, from);
  assert.ok(from >= 0 && to > from, 'bagian UI harus ada: ' + start);
  return html.slice(from, to);
}

test('M6 6.1 aset 3D lokal, rute /vrm/ terjaga, dan mode 3D terpasang di UI', () => {
  assert.match(gitignore, /^vrm\/core\/$/m);
  assert.match(gitignore, /^vrm\/models\/$/m);
  const from = server.indexOf("if ($path.StartsWith('/vrm/'))");
  const to = server.indexOf("if ($path -match '^/[A-Za-z0-9_-]+\\.js$')", from);
  assert.ok(from >= 0 && to > from, 'rute /vrm/ harus ada');
  const route = server.slice(from, to);
  assert.match(route, /\$vrmRoot/, 'rute memakai root vrm lokal');
  assert.match(route, /GetFullPath\(/, 'path dinormalisasi sebelum dibaca');
  assert.match(route, /StartsWith\(\$vrmRoot \+ '\\', \[StringComparison\]::OrdinalIgnoreCase\)/, 'path traversal ditolak');
  assert.match(route, /\.ContainsKey\(\$ext\)/, 'ekstensi dibatasi allowlist MIME');
  assert.match(route, /Test-Path -LiteralPath \$file -PathType Leaf/, 'hanya file biasa yang dilayani');
  assert.match(route, /StatusCode = 404/);
  assert.match(server, /'\.vrm'\s*=\s*'model\/gltf-binary'/);

  for (const potongan of ['three@0.180.0', '@pixiv/three-vrm@3.4.4', 'VRM1_Constraint_Twist_Sample.vrm',
    'vrm\\core\\three.module.min.js', 'vrm\\core\\three.core.min.js', 'vrm\\core\\jsm\\loaders\\GLTFLoader.js',
    'vrm\\core\\jsm\\utils\\BufferGeometryUtils.js', 'vrm\\core\\three-vrm.module.min.js']) {
    assert.ok(setup.includes(potongan), 'Setup.ps1 harus menyiapkan ' + potongan);
  }
  assert.match(setup, /foreach \(\$m in \$model\)/, 'Setup.ps1 memeriksa semua aset model termasuk 3D');

  const peta = html.match(/<script type="importmap">([\s\S]*?)<\/script>/);
  assert.ok(peta, 'import map harus ada');
  const impor = JSON.parse(peta[1]).imports;
  assert.deepEqual(impor, {
    'three': '/vrm/core/three.module.min.js',
    'three/addons/': '/vrm/core/jsm/',
    '@pixiv/three-vrm': '/vrm/core/three-vrm.module.min.js',
  });
  assert.ok(html.indexOf('<script type="importmap">') < html.indexOf("import('/tampilan.js')"),
    'import map harus sebelum skrip aplikasi memuat modul');
  const tombol = html.match(/<button[^>]*data-mode="3d"[^>]*>/)?.[0] || '';
  assert.ok(tombol, 'tombol mode 3D harus ada');
  assert.doesNotMatch(tombol, /\bdisabled\b/, 'tombol mode 3D harus aktif');
  assert.match(section('let modeGen = 0;', 'function navigasiGrup('), /m\.muat3d\(\)/);
  assert.doesNotMatch(sumber3d, /\bfetch\s*\(|localStorage|XMLHttpRequest|\/api\//,
    'modul avatar tidak mengelola percakapan, memori, atau jaringan sendiri');
});

test('M6 6.1 semua mood aplikasi punya ekspresi 3D; mulut hanya mengikuti suara saat berbicara', () => {
  const blokMood = html.slice(html.indexOf('const MOODS = {'), html.indexOf('};', html.indexOf('const MOODS = {')));
  const kunciMood = [...new Set([...blokMood.matchAll(/^  ([a-z0-9]+):/gm)].map(m => m[1]))];
  assert.deepEqual(Object.keys(live3d.RASA).sort(), [...kunciMood].sort(), 'setiap mood aplikasi punya entri ekspresi 3D');

  const cek = (p, label) => {
    for (const k of ['happy', 'relaxed', 'angry', 'sad', 'surprised', 'blink', 'aa']) {
      assert.ok(p[k] >= 0 && p[k] <= 1, `${label}: ${k} harus 0..1`);
    }
    for (const [k, v] of Object.entries(p)) {
      assert.ok(typeof v === 'number' && Number.isFinite(v), `${label}: ${k} harus angka terbatas`);
    }
  };
  for (const mood of kunciMood) {
    const p = live3d.poseDari({mood, status: 'siap', t: 1000, tenang: true});
    cek(p, mood);
  }
  const pose = mood => live3d.poseDari({mood, status: 'siap', t: 1000, tenang: true});
  assert.ok(pose('senang').happy >= .9);
  assert.ok(pose('marah').angry >= .9);
  assert.ok(pose('sedih').sad >= .9);
  assert.ok(pose('kaget').surprised >= .8);
  assert.ok(pose('santai').relaxed >= .6);
  assert.equal(pose('tidur').blink, 1);
  assert.equal(pose('tidur').aa, 0);
  assert.deepEqual(pose('tidak-ada'), pose('santai'));
  const dominan = mood => {
    const p = pose(mood);
    return Object.entries({happy: p.happy, relaxed: p.relaxed, angry: p.angry, sad: p.sad, surprised: p.surprised})
      .sort((a, b) => b[1] - a[1])[0][0];
  };
  assert.equal(new Set(['senang', 'marah', 'sedih', 'kaget', 'santai'].map(dominan)).size, 5,
    'lima ekspresi utama VRM dipakai lintas mood');

  const dasar = {mood: 'santai', t: 1000, tenang: true, gestur: 'diam'};
  const hening = live3d.poseDari({...dasar, status: 'berbicara', mulut: 0});
  const buka = live3d.poseDari({...dasar, status: 'berbicara', mulut: .9});
  assert.ok(buka.aa > hening.aa + .5, 'bukaan mulut mengikuti amplitudo saat berbicara');
  for (const status of ['siap', 'mendengarkan', 'berpikir']) {
    assert.deepEqual(
      live3d.poseDari({...dasar, status, mulut: .9}),
      live3d.poseDari({...dasar, status, mulut: 0}),
      `amplitudo tidak membuka mulut saat status ${status}`);
  }
  assert.equal(live3d.poseDari({...dasar, status: 'tidur', mulut: .9}).aa, 0);
  assert.equal(live3d.poseDari({mood: 'nguap', status: 'siap', t: 1000, tenang: true}).aa, 1);
});

test('M6 6.2 gestur tubuh berbeda, terbatas, satu kali, dan bisa dibatalkan', () => {
  const dasar = {mood: 'santai', status: 'siap', t: 1000, tenang: true};
  const pose = (gestur, umur = .5) => live3d.poseDari({...dasar, gestur}, umur);
  const diam = pose('diam');
  const daftar = ['diam', 'dengar', 'pikir', 'bicara', 'lambai'].map(g => pose(g));
  for (let i = 0; i < daftar.length; i++) {
    for (let j = i + 1; j < daftar.length; j++) {
      assert.notDeepEqual(daftar[i], daftar[j], `gestur ${i} dan ${j} harus berbeda`);
    }
  }
  assert.ok(pose('lambai').tanganRY > diam.tanganRY + .8, 'lambai mengangkat tangan kanan');
  assert.ok(pose('lambai').tanganRZ > diam.tanganRZ + .05, 'tangan lambai berada di depan');
  assert.ok(pose('dengar').tanganLY > diam.tanganLY + .7, 'dengar mengangkat tangan kiri ke telinga');
  assert.ok(pose('dengar').putarL > 0, 'pergelangan tangan dengar diputar menghadap telinga');
  assert.ok(pose('pikir').tanganRY > diam.tanganRY + .5, 'pikir mengangkat tangan ke wajah');
  assert.ok(pose('pikir').tanganLX < diam.tanganLX - .2, 'lengan lain pikir melipat ke depan badan');
  assert.ok(pose('bicara').tanganLZ > diam.tanganLZ + .3 && pose('bicara').tanganRZ > diam.tanganRZ + .3, 'bicara membuka kedua tangan di depan');
  assert.ok(pose('dengar').kepalaZ < diam.kepalaZ, 'mendengarkan memiringkan kepala');

  // satu lambaian selesai setelah 2,6 detik dan tidak menumpuk walau gestur tetap
  const gerak = {mood: 'santai', status: 'siap', t: 1000, tenang: false};
  const lambai = (umur, gestur = 'lambai') => live3d.poseDari({...gerak, gestur}, umur);
  assert.deepEqual(lambai(3.5), lambai(.2, 'diam'), 'setelah selesai pose kembali ke diam');
  assert.deepEqual(lambai(.5), lambai(.5));
  assert.deepEqual(lambai(99, 'diam'), lambai(0, 'diam'), 'gestur lain tidak mewarisi sisa lambaian');
  const tangan = [], samping = [];
  for (let u = 0; u <= 4; u += .05) { const p = lambai(u); tangan.push(p.tanganRX); if (u >= .5 && u <= 2) samping.push(p.tanganRY); }
  assert.ok(Math.max(...tangan) - Math.min(...tangan) < .6, 'amplitudo lambaian terbatas');
  assert.ok(Math.max(...samping) - Math.min(...samping) < .05, 'tinggi tangan lambai stabil');
  assert.ok(tangan.every(v => v >= -1.2 && v <= 1.2));

  // dengan kurangi gerak, gestur tetap terlihat tetapi beku
  const beku = ['diam', 'dengar', 'pikir', 'bicara', 'lambai'].map(g => pose(g, 2));
  for (let i = 1; i < beku.length; i++) assert.notDeepEqual(beku[0], beku[i]);
  assert.deepEqual(pose('lambai', 0), pose('lambai', 4));

  // semua pose baru berbeda, terbatas, dan beku saat kurangi gerak
  const semua = ['diam', 'dengar', 'pikir', 'bicara', 'lambai', 'tepuk', 'hormat', 'tunduk', 'doa',
    'tunjuk', 'hati', 'buka', 'tari', 'tutupmuka', 'mohon'];
  const semuaPose = semua.map(g => pose(g));
  const angka = ['kepalaX', 'kepalaY', 'kepalaZ', 'badanX', 'badanY', 'badanZ',
    'tanganLX', 'tanganLY', 'tanganLZ', 'tanganRX', 'tanganRY', 'tanganRZ',
    'sikuLX', 'sikuLY', 'sikuLZ', 'sikuRX', 'sikuRY', 'sikuRZ',
    'putarL', 'putarR', 'naik', 'tatapX', 'tatapY'];
  for (let i = 0; i < semuaPose.length; i++) {
    const p = semuaPose[i];
    for (let j = i + 1; j < semuaPose.length; j++) assert.notDeepEqual(p, semuaPose[j], `pose ${semua[i]} dan ${semua[j]} harus berbeda`);
    for (const k of angka) assert.ok(Number.isFinite(p[k]), `${semua[i]}: ${k} harus angka terbatas`);
    for (const k of ['tanganLX', 'tanganLY', 'tanganLZ', 'tanganRX', 'tanganRY', 'tanganRZ']) {
      assert.ok(p[k] >= -1.2 && p[k] <= 1.2, `${semua[i]}: ${k} di batas target tangan`);
    }
    for (const k of ['sikuLX', 'sikuLY', 'sikuLZ', 'sikuRX', 'sikuRY', 'sikuRZ']) {
      assert.ok(p[k] >= -1 && p[k] <= 1, `${semua[i]}: ${k} di batas kutub siku`);
    }
    for (const k of ['putarL', 'putarR']) assert.ok(p[k] >= -90 && p[k] <= 90, `${semua[i]}: ${k} di batas putar pergelangan`);
    assert.ok(p.kepalaX >= -35 && p.kepalaX <= 35 && p.kepalaY >= -35 && p.kepalaY <= 35 && p.kepalaZ >= -40 && p.kepalaZ <= 40);
    assert.ok(p.badanX >= -12 && p.badanX <= 12 && p.badanY >= -10 && p.badanY <= 10 && p.badanZ >= -12 && p.badanZ <= 12);
    assert.ok(p.naik >= 0 && p.naik <= .08);
    assert.deepEqual(pose(semua[i], 4), p, `pose ${semua[i]} harus beku saat kurangi gerak`);
  }
  const tepuk = pose('tepuk');
  assert.ok(Math.abs(tepuk.tanganLX) < .25 && Math.abs(tepuk.tanganRX) < .25, 'tepuk mempertemukan kedua tangan di depan dada');
  assert.ok(tepuk.tanganLZ > .3 && tepuk.tanganRZ > .3);
  const hormat = pose('hormat');
  assert.ok(hormat.tanganRY > .25 && hormat.tanganRZ > .15 && hormat.tanganRX > -.2, 'hormat menempatkan tangan kanan di dahi');
  const doa = pose('doa');
  assert.ok(Math.abs(doa.tanganLX) < .3 && Math.abs(doa.tanganRX) < .3 && doa.tanganLZ > .3 && doa.tanganRZ > .3, 'doa merapatkan tangan di depan dada');
  const tunjuk = pose('tunjuk');
  assert.ok(tunjuk.tanganRX < diam.tanganRX - .4, 'tunjuk meluruskan lengan kanan ke samping');
  assert.ok(tunjuk.badanY < diam.badanY - 1 && tunjuk.kepalaY < diam.kepalaY - 1, 'tunjuk memutar badan dan kepala ke arah tunjukan');
  const hati = pose('hati');
  assert.ok(hati.tanganLY > .5 && hati.tanganRY > .5 && hati.sikuLX > .5 && hati.sikuRX < -.5, 'hati membentuk lengkungan tangan di atas kepala');
  const buka = pose('buka');
  assert.ok(buka.tanganLX > .6 && buka.tanganRX < -.6, 'buka merentangkan kedua tangan lebar');
  const tutup = pose('tutupmuka');
  assert.ok(tutup.tanganLY > .2 && tutup.tanganRY > .2 && Math.abs(tutup.tanganLX) < .3 && Math.abs(tutup.tanganRX) < .3, 'tutupmuka mengangkat kedua tangan ke wajah');
  assert.ok(pose('mohon').tanganLY > -.1 && pose('mohon').tanganRY > -.1 && pose('mohon').kepalaX > diam.kepalaX + 4, 'mohon menangkupkan tangan dengan kepala menunduk');
  assert.ok(pose('tunduk').kepalaX > diam.kepalaX + 10 && pose('tunduk').badanX > diam.badanX + 4, 'tunduk menundukkan kepala dan badan');
  const marah = live3d.poseDari({...dasar, mood: 'marah', gestur: 'diam'});
  assert.ok(marah.tanganLY > diam.tanganLY + .1 && marah.sikuLX > .5 && marah.sikuRX < -.5, 'marah berdiri dengan tangan di pinggang');
  const gerakPose = (g, u) => live3d.poseDari({mood: 'santai', status: 'siap', t: 1000, tenang: false, gestur: g}, u);
  assert.notDeepEqual(gerakPose('tari', .3), gerakPose('tari', .9), 'tari bergerak saat gerak aktif');
  assert.notDeepEqual(gerakPose('tepuk', 0), gerakPose('tepuk', .14), 'tepuk bergerak saat gerak aktif');
});

test('M6 6.1/6.2 pose deterministik, beku saat kurangi gerak, dan pemetaan kamera serta zona sentuh ikut tata', () => {
  const opsi = {mood: 'senang', status: 'berbicara', gestur: 'bicara', t: 1000, ex: .4, ey: -.2, mulut: .7};
  assert.deepEqual(live3d.poseDari(opsi), live3d.poseDari(opsi));
  const beku1 = live3d.poseDari({...opsi, tenang: true});
  const beku2 = live3d.poseDari({...opsi, t: 9000, tenang: true});
  assert.deepEqual(beku1, beku2, 'waktu tidak mengubah pose saat kurangi gerak');
  assert.notDeepEqual(live3d.poseDari({...opsi, tenang: false}), live3d.poseDari({...opsi, t: 9000, tenang: false}));
  assert.notDeepEqual(beku1, live3d.poseDari({...opsi, tenang: true, ex: -.8, ey: .2}), 'pandangan tetap mengikuti');
  assert.notDeepEqual(beku1, live3d.poseDari({...opsi, tenang: true, gestur: 'pikir'}), 'gestur tetap mengikuti');
  assert.notDeepEqual(beku1, live3d.poseDari({...opsi, tenang: true, mulut: 0}), 'mulut tetap mengikuti');

  const bingkai = {lebar: 1, tinggi: 1.7, pusat: {x: 0, y: .85, z: 0}};
  const k0 = live3d.kamera3D(762, 754, bingkai, {x: 0, y: 0, skala: 1});
  const k1 = live3d.kamera3D(762, 754, bingkai, {x: 25, y: -10, skala: 1.5});
  assert.ok(k1.dist < k0.dist, 'skala memperbesar karakter dengan mendekatkan kamera');
  assert.ok(k1.posisi.x < k0.posisi.x, 'geser kanan memindahkan karakter ke kanan');
  assert.ok(k1.posisi.y > k0.posisi.y, 'geser bawah memindahkan karakter ke bawah');
  assert.deepEqual(
    live3d.kamera3D(762, 754, bingkai, {x: 999, y: -999, skala: 99}),
    live3d.kamera3D(762, 754, bingkai, {x: 50, y: -50, skala: 2}),
    'tata di luar batas dipotong ke batas aman');

  const titik = {
    kepala: {x: 400, y: 200}, leher: {x: 400, y: 280}, dada: {x: 400, y: 340},
    pinggul: {x: 400, y: 480}, tanganL: {x: 520, y: 400}, tanganR: {x: 280, y: 400},
  };
  assert.deepEqual(live3d.zonaDari(titik, 400, 170), {zona: 'kepala'});
  assert.deepEqual(live3d.zonaDari(titik, 435, 200), {zona: 'pipi', sisi: 1});
  assert.deepEqual(live3d.zonaDari(titik, 365, 200), {zona: 'pipi', sisi: -1});
  assert.deepEqual(live3d.zonaDari(titik, 400, 205), {zona: 'hidung'});
  assert.deepEqual(live3d.zonaDari(titik, 400, 195), {zona: 'wajah'});
  assert.deepEqual(live3d.zonaDari(titik, 520, 400), {zona: 'tangan', sisi: 1});
  assert.deepEqual(live3d.zonaDari(titik, 280, 400), {zona: 'tangan', sisi: -1});
  assert.deepEqual(live3d.zonaDari(titik, 400, 460), {zona: 'jaga'});
  assert.deepEqual(live3d.zonaDari(titik, 475, 450), {zona: 'bahu'});
  assert.deepEqual(live3d.zonaDari(titik, 400, 530), {zona: 'kaki'});
  assert.equal(live3d.zonaDari(titik, 700, 100), null);
  assert.equal(live3d.zonaDari(null, 400, 200), null);
});

test('M6 6.4 rotasi 3D 360 derajat dinormalisasi, diterapkan ke avatar, IK, dan kontrol khusus mode 3D', () => {
  assert.equal(live3d.normalisasiPutar(0), 0);
  assert.equal(live3d.normalisasiPutar(360), 0);
  assert.equal(live3d.normalisasiPutar(725), 5);
  assert.equal(live3d.normalisasiPutar(-90), 270);
  assert.equal(live3d.normalisasiPutar('90'), 0);
  assert.equal(live3d.normalisasiPutar(NaN), 0);
  assert.match(sumber3d, /sudutPutar = normalisasiPutar\(o\.putar\) \* D/);
  assert.match(sumber3d, /vrm\.scene\.rotation\.y = rotasiDasar \+ sudutPutar/);
  assert.match(sumber3d, /ikT\.set\(tx \* a\.total, ty \* a\.total, tz \* a\.total\)\.applyAxisAngle\(axisY, sudutPutar\)/);
  assert.match(sumber3d, /ikP\.set\(px, py, pz\)\.applyAxisAngle\(axisY, sudutPutar\)/,
    'offset IK tangan ikut berputar bersama badan');
  assert.match(sumber3d, /Math\.max\(\.1, ukuran\.x, ukuran\.z\)/, 'bingkai kamera memperhitungkan kedalaman saat berputar');

  const panel = section('let modeGen = 0;', 'function navigasiGrup(');
  assert.match(html, /id="posisiputar"[^>]*type="range"[^>]*min="0"[^>]*max="360"/);
  assert.match(html, /id="posisiputarpenuh"[^>]*>Putar 360°/);
  assert.match(panel, /function putar3dBersih\(/);
  assert.match(panel, /function majuPutar3d\(t\)/);
  assert.match(panel, /kotak\.hidden = S\.mode !== '3d'/);
  const gambar = section('let drawTerakhir = 0;', "import('/monitor.js')");
  assert.match(gambar, /majuPutar3d\(t\)/);
  assert.match(gambar, /putar, orbit, panggung, t\}\)/, 'siaran mini membawa sudut rotasi, orbit kamera, dan panggung 3D');
  assert.match(gambar, /renderer\?\.gambar\?\.\(g, w, h, \{mood: name, status, gestur, t, ex, ey, mulut, viseme, tenang: kurangiGerak, gaya: gayaChibi, tata, putar, orbit, panggung\}\)/,
    'renderer utama menerima orbit kamera dan panggung 3D');
  assert.match(section('/* ---------- sentuhan ---------- */', '/* ---------- tombol ---------- */'),
    /sentuhan\.putarAwal \+ dx \/ w \* 360/, 'seret karakter 3D memutar 360 derajat');
});

test('M6 6.5 orbit kamera 3D dibatasi, diterapkan pada posisi kamera, dan diteruskan ke renderer', () => {
  assert.deepEqual(live3d.orbitDari(null), {yaw: 0, pitch: 0});
  assert.deepEqual(live3d.orbitDari({yaw: 999, pitch: 999}), {yaw: 180, pitch: 50});
  assert.deepEqual(live3d.orbitDari({yaw: -999, pitch: -999}), {yaw: -180, pitch: -20});
  assert.deepEqual(live3d.orbitDari({yaw: -45, pitch: 30}), {yaw: -45, pitch: 30});
  assert.deepEqual(live3d.orbitDari({yaw: '90', pitch: NaN}), {yaw: 0, pitch: 0});

  const bingkai = {lebar: 1, tinggi: 1.7, pusat: {x: 0, y: .85, z: 0}};
  const dasar = live3d.kamera3D(762, 754, bingkai, {x: 0, y: 0, skala: 1});
  const polos = live3d.kamera3D(762, 754, bingkai, {x: 0, y: 0, skala: 1}, {yaw: 0, pitch: 0});
  assert.deepEqual(polos, dasar, 'orbit nol identik dengan kamera lama');
  const yaw = live3d.kamera3D(762, 754, bingkai, {x: 0, y: 0, skala: 1}, {yaw: 90, pitch: 0});
  assert.deepEqual(yaw.target, dasar.target, 'orbit memutar kamera mengelilingi target');
  assert.ok(Math.abs(yaw.posisi.x - (yaw.target.x + yaw.dist)) < 1e-9);
  assert.ok(Math.abs(yaw.posisi.y - yaw.target.y) < 1e-9);
  assert.ok(Math.abs(yaw.posisi.z - yaw.target.z) < 1e-9);
  const condong = live3d.kamera3D(762, 754, bingkai, {x: 0, y: 0, skala: 1}, {yaw: 0, pitch: 30});
  assert.ok(condong.posisi.y > condong.target.y, 'pitch positif menaikkan kamera');
  const jarak = k => Math.hypot(k.posisi.x - k.target.x, k.posisi.y - k.target.y, k.posisi.z - k.target.z);
  assert.ok(Math.abs(jarak(condong) - condong.dist) < 1e-9, 'jarak kamera ke target tetap saat mengorbit');
  const potong = live3d.kamera3D(762, 754, bingkai, {x: 0, y: 0, skala: 1}, {yaw: -999, pitch: 999});
  assert.deepEqual(potong, live3d.kamera3D(762, 754, bingkai, {x: 0, y: 0, skala: 1}, {yaw: -180, pitch: 50}),
    'orbit di luar batas dipotong ke batas aman');

  const panel = section('let modeGen = 0;', 'function navigasiGrup(');
  assert.match(html, /id="posisiorbityaw"[^>]*type="range"[^>]*min="-180"[^>]*max="180"/);
  assert.match(html, /id="posisiorbitpitch"[^>]*type="range"[^>]*min="-20"[^>]*max="50"/);
  assert.match(panel, /function orbit3dBersih\(/);
  assert.match(panel, /S\.orbit3d = \{yaw: 0, pitch: 0\}/, 'reset mengembalikan orbit kamera');
  assert.match(panel, /localStorage\.getItem\('orbit3d'\)/, 'orbit kamera disimpan lokal');
  assert.match(sumber3d, /orbitTarget = orbitDari\(o\.orbit\)/);
  assert.match(sumber3d, /orbitKini = \{\.\.\.orbitTarget\}/, 'kurangi gerak membekukan orbit');
  assert.match(sumber3d, /kamera3D\(lw, lh, bingkai, tataKini, orbitKini\)/);
  const sentuh = section('/* ---------- sentuhan ---------- */', '/* ---------- tombol ---------- */');
  assert.match(sentuh, /e\.shiftKey && e\.button === 0/, 'Shift+seret mengorbit kamera 3D');
  assert.match(sentuh, /geser\.orbitYaw \+ dx \/ w \* 180/);
  assert.match(sentuh, /function mulaiCubit\(\)/);
  assert.match(sentuh, /function gerakCubit\(\)/);
  assert.match(sentuh, /cubit\.skala \* jarak \/ cubit\.jarak/, 'cubit dua jari mengubah skala 3D');
});

test('M6 6.6 viseme VRM 1.0 ee/oh punya cadangan, kedip ganda dan saccade mata deterministik', () => {
  const dasar = {mood: 'santai', status: 'berbicara', t: 0, tenang: true, mulut: .8};
  const e = live3d.poseDari({...dasar, viseme: {vokal: 'e', buka: .6}});
  assert.ok(Math.abs(e.ee - .51) < 1e-9, 'vokal e memakai bentuk ee');
  assert.ok(Math.abs(e.ih - .39) < 1e-9, 'vokal e menyiapkan cadangan ih untuk model tanpa ee');
  assert.equal(e.oh, 0);
  const o = live3d.poseDari({...dasar, viseme: {vokal: 'o', buka: .6}});
  assert.ok(Math.abs(o.oh - .48) < 1e-9, 'vokal o memakai bentuk oh');
  assert.ok(Math.abs(o.ou - .48) < 1e-9, 'vokal o menyiapkan cadangan ou untuk model tanpa oh');
  assert.equal(o.ee, 0);
  const a = live3d.poseDari({...dasar, viseme: {vokal: 'a', buka: .6}});
  assert.equal(a.ee, 0);
  assert.equal(a.oh, 0);
  assert.match(sumber3d, /const pakaiEe = namaAda\.ee && \(target\.ee \|\| 0\) > 0/);
  assert.match(sumber3d, /if \(namaAda\.ee\) setEkspresi\('ee', target\.ee \|\| 0\)/);
  assert.match(sumber3d, /const pakaiOh = namaAda\.oh && \(target\.oh \|\| 0\) > 0/);
  assert.match(sumber3d, /if \(namaAda\.oh\) setEkspresi\('oh', target\.oh \|\| 0\)/);
  assert.match(sumber3d, /'aa', 'ih', 'ou', 'ee', 'oh'/);

  const kedip = t => live3d.poseDari({mood: 'santai', status: 'siap', t, tenang: false});
  assert.ok(kedip(3820).blink >= .9, 'kedip tunggal muncul');
  assert.equal(kedip(4800).blink, 0, 'mata terbuka di luar jendela kedip');
  assert.ok(kedip(4180).blink >= .9, 'kedip ganda muncul di siklus berikutnya');
  assert.deepEqual(kedip(4180).blink, kedip(3820).blink, 'kedip ganda memakai amplitudo sama');
  const diam = t => live3d.poseDari({mood: 'santai', status: 'siap', t, tenang: true});
  assert.deepEqual(diam(4180).blink, diam(4800).blink, 'kurangi gerak membekukan kedip');

  const pandang1 = live3d.poseDari({mood: 'santai', status: 'siap', t: 1000, tenang: false, ex: 0, ey: 0});
  const pandang2 = live3d.poseDari({mood: 'santai', status: 'siap', t: 9000, tenang: false, ex: 0, ey: 0});
  assert.notEqual(pandang1.tatapX, pandang2.tatapX, 'mata bergerak halus saat idle');
  assert.ok(Math.abs(pandang1.tatapX) <= 1.2 && Math.abs(pandang1.tatapY) <= 1.2);
  const beku = live3d.poseDari({mood: 'santai', status: 'siap', t: 1000, tenang: true, ex: 0, ey: 0});
  assert.equal(beku.tatapX, 0);
  assert.equal(beku.tatapY, 0, 'saccade mati saat kurangi gerak');
});

test('M6 6.7 renderer 3D memakai bayangan kontak, rim light, dan membersihkan sumber dayanya', () => {
  for (const pola of [/new THREE\.DirectionalLight\(0x9ec4ff/, /new THREE\.CanvasTexture\(/,
    /new THREE\.PlaneGeometry\(/, /depthWrite: false/, /bayangan\.material\.opacity = \.58 \* \(1 - naik \* \.45\)/,
    /scene\?\.remove\?\.\(bayangan\)/, /bayangan\.geometry\?\.dispose\?\.\(\)/,
    /bayangan\.material\?\.map\?\.dispose\?\.\(\)/, /bayangan\.rotation\.x = -Math\.PI \/ 2/]) {
    assert.match(sumber3d, pola);
  }
});

test('M6 6.3 kualitas turun terkendali saat frame melambat dan sumber memuat pembersihan WebGL', () => {
  assert.equal(live3d.kualitasBerikut(0, 16.7, 3), 0);
  assert.equal(live3d.kualitasBerikut(0, 60, 3), 1);
  assert.equal(live3d.kualitasBerikut(2, 55, 3), 3);
  assert.equal(live3d.kualitasBerikut(3, 120, 3), 3, 'tidak turun di bawah batas terendah');
  assert.equal(live3d.kualitasBerikut(1, 30, 3), 1, 'tidak naik-turun saat sudah normal');
  assert.equal(live3d.kualitasBerikut(-5, 60, 2), 1);
  assert.equal(live3d.kualitasBerikut(1, 60, 1), 1);

  for (const pola of [/document\.hidden/, /setPixelRatio/, /WEBGL_lose_context/, /deepDispose/,
    /removeUnnecessaryVertices/, /combineSkeletons/, /combineMorphs/, /frustumCulled = false/,
    /getRawBoneNode/, /getNormalizedBoneNode/, /expressionManager/, /loadAsync/,
    /function ikLengan/, /setFromUnitVectors/, /terapkanTulang/,
    /opsiGL/, /Konteks WebGL gagal dibuat untuk mode 3D/]) {
    assert.match(sumber3d, pola);
  }
  assert.ok((sumber3d.match(/kanvasTigaD\(cv\)/g) || []).length >= 3, 'kanvas 3D dibuat ulang di setiap percobaan konteks WebGL');
  assert.ok(sumber3d.indexOf("import('three')") > sumber3d.indexOf('export async function muatTigaD'),
    'pustaka 3D dimuat malas saat mode dipilih, bukan saat modul diimpor');
});

test('M6 6.1/6.3 pembungkus muat3d meneruskan kontrak dan mode 3D gagal kembali ke Kaomoji tanpa merusak data', async () => {
  let impor = 0, dibuat = 0;
  const renderer3d = {nama: '3d', gambar() {}, kena() {}, pegang() {}, lepas() {}, hentikan() {}};
  const modul = {muatTigaD: async () => { dibuat++; return renderer3d; }};
  const a = await muat3d(async () => { impor++; return modul; });
  const b = await muat3d(async () => { impor++; return Promise.reject(new Error('tidak boleh diimpor ulang')); });
  assert.equal(a, renderer3d);
  assert.equal(b, renderer3d);
  assert.equal(impor, 1, 'modul 3D di-cache setelah impor pertama');
  assert.equal(dibuat, 2, 'setiap pindah ke 3D menyiapkan renderer baru');
  await assert.rejects(() => live3d.muatTigaD(), /browser/i, 'di luar browser mode 3D menolak dengan jelas');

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
    let dibuat = 0;
    const rangkai = nama => ({nama, dilepas: false, hentikan() { this.dilepas = true; log.push('hentikan:' + nama); }});
    const modul = {
      muatChibi: async () => rangkai('chibi'),
      muatKaomoji: async () => rangkai('kaomoji'),
      buatKaomoji: () => rangkai('kaomoji'),
      muatLive2d: async () => rangkai('live2d'),
      muat3d: async () => rangkai('3d'),
    };
    const grup = {children: [tombol('chibi'), tombol('kaomoji'), tombol('live2d'), tombol('3d'), tombol(null)], addEventListener() {}};
    const panel = {hidden: false};
    const status = {textContent: ''};
    const sandbox = {
      S: {mode: 'chibi', memori: {fakta: ['kopi']}, persona: {nama: 'Ringly', sifat: 'hangat'}, izin: {simpan: true, mikrofon: true}},
      MOODS: {santai: {f: ['(・_・)']}},
      renderer: null, modulTampilan: modul, siapTampilan: Promise.resolve(modul),
      localStorage: {getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v))},
      $: id => id === 'mode' ? grup : id === 'panelgaya' ? panel : id === 'status' ? status : {},
      isiPanelGaya() {},
      note: t => { catatan.push(t); status.textContent = t; },
    };
    const context = vm.createContext(sandbox);
    vm.runInContext(section('let modeGen = 0;', 'function navigasiGrup('), context);
    return {sandbox, grup, store, log, catatan, status, modul, pilihMode: vm.runInContext('pilihMode', context)};
  }

  const h = buatKonteks();
  const sebelum = structuredClone({memori: h.sandbox.S.memori, persona: h.sandbox.S.persona, izin: h.sandbox.S.izin});
  const semua = [];
  for (let putaran = 0; putaran < 4; putaran++) {
    for (const nama of ['chibi', '3d', 'kaomoji', 'live2d', '3d']) {
      await h.pilihMode(nama);
      const aktif = h.sandbox.renderer;
      assert.equal(aktif.nama, nama);
      assert.equal(h.sandbox.S.mode, nama);
      assert.equal(h.store.get('mode2'), nama);
      if (!semua.includes(aktif)) semua.push(aktif);
      for (const lama of semua) if (lama !== aktif) assert.equal(lama.dilepas, true, `renderer lama ${lama.nama} harus dilepas`);
      for (const b of h.grup.children) if (b.dataset.mode) assert.equal(b.attrs['aria-pressed'], String(b.dataset.mode === nama));
    }
  }
  assert.equal(semua.length, 20, 'setiap perpindahan membuat renderer baru');
  assert.equal(semua.filter(r => !r.dilepas).length, 1, 'hanya renderer aktif yang tersisa');
  assert.equal(h.log.length, 19);
  assert.deepEqual({memori: h.sandbox.S.memori, persona: h.sandbox.S.persona, izin: h.sandbox.S.izin}, sebelum);

  await h.pilihMode('3d');
  const aktif = h.sandbox.renderer, jumlahLog = h.log.length;
  await h.pilihMode('3d');
  assert.equal(h.sandbox.renderer, aktif, 'memilih mode yang sama memakai renderer yang sudah ada');
  assert.equal(h.log.length, jumlahLog);

  const gagal = buatKonteks();
  await gagal.pilihMode('chibi');
  const lama = gagal.sandbox.renderer;
  gagal.modul.muat3d = async () => { throw new Error('WebGL tidak tersedia'); };
  await gagal.pilihMode('3d');
  assert.equal(gagal.sandbox.S.mode, 'kaomoji');
  assert.equal(gagal.store.get('mode2'), 'kaomoji');
  assert.equal(gagal.sandbox.renderer.nama, 'kaomoji');
  assert.equal(lama.dilepas, true, 'renderer lama dilepas saat pemuatan 3D gagal');
  assert.match(gagal.catatan.at(-1), /Mode 3D gagal dimuat: WebGL tidak tersedia; kembali ke Kaomoji\./);
  assert.match(gagal.status.textContent, /^Mode 3D gagal dimuat: WebGL tidak tersedia; kembali ke Kaomoji\.$/, 'pesan kegagalan tampil setelah gagal');
  await gagal.pilihMode('kaomoji');
  assert.equal(gagal.status.textContent, '', 'pesan kegagalan mode lama dibersihkan setelah pindah mode berhasil');
  assert.match(gagal.catatan.at(-1), /Mode 3D gagal dimuat/, 'riwayat catatan kegagalan tetap ada');
});

test('M6 6.1 runtime three.js dan contoh VRM tersedia lokal', {skip: !existsSync(new URL('../vrm/core/three.module.min.js', import.meta.url))}, () => {
  const berkas = ['vrm/core/three.module.min.js', 'vrm/core/three.core.min.js', 'vrm/core/jsm/loaders/GLTFLoader.js',
    'vrm/core/jsm/utils/BufferGeometryUtils.js', 'vrm/core/three-vrm.module.min.js',
    'vrm/models/VRM1_Constraint_Twist_Sample.vrm'];
  for (const rel of berkas) {
    const url = new URL('../' + rel, import.meta.url);
    assert.ok(existsSync(url), `${rel} harus ada setelah Setup.ps1`);
    assert.ok(statSync(fileURLToPath(url)).size > 1000, `${rel} harus berisi`);
  }
});
