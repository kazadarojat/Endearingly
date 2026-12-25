import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync, existsSync} from 'node:fs';
import {
  RIG, RIG_NYATA, RASA, GESTUR, poseRingly, kameraRingly, zonaRingly, kenaRingly, tarikRingly,
  bobotVertex, skalaMata, deformasi, siapkanMesh, muatRingly2d,
} from '../ringly2d.js';

const akar = new URL('../', import.meta.url);
const sumber = readFileSync(new URL('../ringly2d.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const tampilan = readFileSync(new URL('../tampilan.js', import.meta.url), 'utf8');
const server = readFileSync(new URL('../server.ps1', import.meta.url), 'utf8');
const rigJson = JSON.parse(readFileSync(new URL('../avatar/ringly/ringly.json', import.meta.url), 'utf8'));
const rigNyataJson = JSON.parse(readFileSync(new URL('../avatar/nyata/nyata.json', import.meta.url), 'utf8'));

const dasarPose = poseRingly({mood: 'santai', t: 1000, tenang: true});
const gerak = (x, y, ubah) => deformasi(x, y, {...dasarPose, ...ubah});

test('Avatar Live2D Ringly bergaya VTuber dan potret Nyata punya rig yang cocok dengan JSON-nya', () => {
  assert.deepEqual(RIG, rigJson, 'RIG di ringly2d.js harus sama dengan avatar/ringly/ringly.json');
  assert.equal(RIG.texture, 'ringly.png');
  assert.match(RIG.name, /VTuber/, 'mode Live2D memakai rig gaya VTuber');
  assert.ok(existsSync(new URL('../avatar/ringly/ringly.png', import.meta.url)), 'tekstur avatar tersedia');
  const png = readFileSync(new URL('../avatar/ringly/ringly.png', import.meta.url));
  assert.equal(png.readUInt32BE(16), rigJson.width, 'lebar PNG sama dengan rig');
  assert.equal(png.readUInt32BE(20), rigJson.height, 'tinggi PNG sama dengan rig');

  assert.deepEqual(RIG_NYATA, rigNyataJson, 'RIG_NYATA di ringly2d.js harus sama dengan avatar/nyata/nyata.json');
  assert.equal(RIG_NYATA.texture, 'nyata.png');
  assert.match(RIG_NYATA.name, /Nyata/);
  assert.ok(existsSync(new URL('../avatar/nyata/nyata.png', import.meta.url)), 'tekstur potret Nyata tersedia');
  const pngNyata = readFileSync(new URL('../avatar/nyata/nyata.png', import.meta.url));
  assert.equal(pngNyata.readUInt32BE(16), rigNyataJson.width, 'lebar PNG Nyata sama dengan rig');
  assert.equal(pngNyata.readUInt32BE(20), rigNyataJson.height, 'tinggi PNG Nyata sama dengan rig');
  assert.notDeepEqual(RIG.features, RIG_NYATA.features, 'rig VTuber dan rig Nyata terpisah');

  const blok = html.slice(html.indexOf('const MOODS = {'), html.indexOf('};', html.indexOf('const MOODS = {')));
  const kunciMood = [...blok.matchAll(/^  ([a-z0-9]+):/gm)].map(m => m[1]);
  assert.deepEqual(Object.keys(RASA).sort(), [...kunciMood].sort(), 'setiap mood aplikasi punya rupa di RASA');
  assert.ok(GESTUR.includes('lambai') && GESTUR.includes('tutupmuka') && GESTUR.includes('mohon'));

  for (const mood of Object.keys(RASA)) {
    const p = poseRingly({mood, t: 1234, tenang: true});
    for (const [k, v] of Object.entries(p)) {
      if (typeof v === 'number') assert.ok(Number.isFinite(v), `${mood}.${k} harus angka berhingga`);
    }
    for (const k of ['eyeL', 'eyeR', 'eyeSmileL', 'eyeSmileR']) assert.ok(p[k] >= 0 && p[k] <= 1.2, `${mood}.${k} rentang mata`);
    for (const k of ['browL', 'browR']) assert.ok(p[k] >= -1 && p[k] <= 1, `${mood}.${k} rentang alis`);
    assert.ok(p.mouthForm >= -2 && p.mouthForm <= 1, `${mood}.mouthForm`);
    assert.ok(p.mouthOpen >= 0 && p.mouthOpen <= 1, `${mood}.mouthOpen`);
    assert.ok(p.blush >= 0 && p.blush <= 1, `${mood}.blush`);
    for (const k of ['headX', 'headY', 'headZ']) assert.ok(Math.abs(p[k]) <= 30, `${mood}.${k} rentang kepala`);
    for (const k of ['gazeX', 'gazeY']) assert.ok(p[k] >= -1 && p[k] <= 1, `${mood}.${k} rentang lirik`);
    for (const k of ['bodyX', 'bodyY', 'bodyZ']) assert.ok(p[k] >= -10 && p[k] <= 10, `${mood}.${k} rentang badan`);
    assert.ok(p.efek === null || typeof p.efek === 'string');
  }
  assert.deepEqual(poseRingly({mood: 'tidak-ada', t: 1000, tenang: true}), dasarPose, 'mood tak dikenal jatuh ke santai');
  assert.deepEqual(poseRingly({mood: 'santai', t: 1000, tenang: true, ex: 99, ey: -99}), poseRingly({mood: 'santai', t: 1000, tenang: true, ex: 1, ey: -1}), 'arah kursor dijepit');
  assert.equal(poseRingly({mood: 'santai', status: 'berbicara', t: 1000, tenang: true, mulut: 9}).mouthOpen, 1, 'amplitudo mulut dijepit');
});

test('poseRingly deterministik, beku saat tenang, dan hidup saat bergerak', () => {
  const a = poseRingly({mood: 'santai', t: 2400, tenang: false});
  const b = poseRingly({mood: 'santai', t: 2400, tenang: false});
  assert.deepEqual(a, b, 'pose waktu sama harus identik');
  const c = poseRingly({mood: 'santai', t: 4800, tenang: false});
  assert.notDeepEqual(a, c, 'waktu berbeda harus menggerakkan ayunan');
  assert.deepEqual(poseRingly({mood: 'santai', t: 2400, tenang: true}), poseRingly({mood: 'santai', t: 9900, tenang: true}), 'mode tenang membekukan pose');
  const t = poseRingly({mood: 'santai', t: 5000, tenang: true});
  assert.equal(t.sway, 0);
  assert.equal(t.bounce, 0);
  assert.equal(t.breath, 0);
  assert.equal(t.eyeL, .95, 'tidak ada kedip saat tenang');

  const lambai = poseRingly({mood: 'santai', status: 'siap', gestur: 'lambai', t: 1000, tenang: true});
  const diam = poseRingly({mood: 'santai', status: 'siap', gestur: 'diam', t: 1000, tenang: true});
  assert.notDeepEqual(lambai, diam, 'gestur lambai berbeda dari diam');
  const dengar = poseRingly({mood: 'santai', status: 'mendengarkan', gestur: 'dengar', t: 1000, tenang: true});
  const pikir = poseRingly({mood: 'santai', status: 'berpikir', gestur: 'pikir', t: 1000, tenang: true});
  assert.notDeepEqual(dengar, pikir, 'mendengarkan dan berpikir punya pose berbeda');
  assert.ok(pikir.headZ !== dengar.headZ || pikir.headX !== dengar.headX);

  const arah = poseRingly({mood: 'santai', t: 1000, tenang: true, ex: 1, ey: -1});
  assert.ok(arah.headZ < dasarPose.headZ && arah.bodyX > dasarPose.bodyX, 'kursor mengarahkan kepala dan badan');
  const getar1 = poseRingly({mood: 'takut', t: 1000, tenang: false});
  const getar2 = poseRingly({mood: 'takut', t: 1300, tenang: false});
  assert.notEqual(getar1.headX, getar2.headX, 'mood getar bergetar seiring waktu');
});

test('mulut hanya terbuka saat bicara; kedip dan senyum penuh menutup mata', () => {
  const hening = poseRingly({mood: 'santai', status: 'mendengarkan', gestur: 'dengar', mulut: .9, t: 1000, tenang: true});
  assert.ok(hening.mouthOpen <= .05, 'amplitudo tidak membuka mulut saat mendengarkan');
  const kecil = poseRingly({mood: 'santai', status: 'berbicara', gestur: 'bicara', mulut: .06, t: 1000, tenang: true});
  assert.ok(kecil.mouthOpen <= .05, 'ambang suara terlalu kecil diabaikan');
  const bicara = poseRingly({mood: 'santai', status: 'berbicara', gestur: 'bicara', mulut: .9, t: 1000, tenang: true});
  assert.equal(bicara.mouthOpen, .9, 'bicara membuka mulut sesuai amplitudo');

  const sapa = poseRingly({mood: 'sapa', t: 1000, tenang: true});
  assert.equal(sapa.eyeL, 0, 'kedip goyang menutup mata kiri');
  assert.ok(sapa.eyeR > .8, 'mata kanan tetap terbuka');
  assert.ok(sapa.eyeSmileL >= .9, 'mata kiri tersenyum');
  const senang = poseRingly({mood: 'senang', t: 1000, tenang: true});
  assert.equal(senang.eyeL, 0, 'senyum penuh menutup mata');
  assert.equal(senang.mouthOpen, .65, 'mood gembira membuka mulut ceria');
  const tidur = poseRingly({mood: 'tidur', status: 'tidur', t: 1000, tenang: false});
  assert.equal(tidur.eyeL, 0);
  assert.equal(tidur.mouthOpen, 0, 'tidur tidak membuka mulut');
  assert.equal(tidur.efek, 'tidur');
  assert.equal(poseRingly({mood: 'sayang', t: 1000, tenang: true, gestur: 'hati'}).efek, 'hati');
  assert.equal(poseRingly({mood: 'marah', t: 1000, tenang: true}).efek, 'marah');
});

test('kamera, zona sentuh, dan tarikan memetakan sentuhan ke avatar', () => {
  const k = kameraRingly(1038, 754, 0, 0);
  assert.equal(k.s, Math.max(.05, Math.min(1038 * 1.04 / RIG.width, 754 * .94 / RIG.height)));
  assert.equal(k.ax, RIG.camera.anchorX);
  assert.equal(k.oy, 754 * RIG.camera.faceY);
  const kam = (tx, ty, tata = null, rig = RIG) => {
    const c = kameraRingly(1000, 700, .5, -.4, tata, rig);
    return kenaRingly(c.ox + (tx - c.ax) * c.s, c.oy + (ty - c.ay) * c.s, 1000, 700, .5, -.4, tata, rig);
  };
  // pita/rias kepala di puncak, lalu wajah, jaga, tangan, kepala, bahu rig VTuber
  assert.deepEqual(kam(150, 100), {zona: 'pita'});
  assert.deepEqual(kam(224, 222), {zona: 'pipi', sisi: -1});
  assert.deepEqual(kam(308, 222), {zona: 'pipi', sisi: 1});
  assert.deepEqual(kam(264, 222), {zona: 'hidung'});
  assert.deepEqual(kam(266, 250), {zona: 'wajah'});
  assert.deepEqual(kam(270, 500), {zona: 'jaga'});
  assert.deepEqual(kam(112, 700), {zona: 'tangan', sisi: -1});
  assert.deepEqual(kam(428, 700), {zona: 'tangan', sisi: 1});
  assert.deepEqual(kam(130, 180), {zona: 'kepala'});
  assert.deepEqual(kam(425, 250), {zona: 'kepala'});
  assert.deepEqual(kam(100, 440), {zona: 'bahu'});
  assert.deepEqual(kam(455, 440), {zona: 'bahu'});
  assert.equal(kam(2, 2), null, 'di luar avatar tidak terkena');
  const tata = {x: 20, y: -14, skala: 1.4};
  assert.deepEqual(kam(112, 700, tata), {zona: 'tangan', sisi: -1}, 'tata letak dihormati oleh hit-test');
  assert.equal(kameraRingly(1000, 700, 0, 0, {x: 999, y: -999, skala: 99}).ox, 1000 / 2 + 50 / 100 * 1000, 'posisi x dijepit');
  assert.equal(kameraRingly(1000, 700, 0, 0, {x: 999, y: -999, skala: 99}).s, kameraRingly(1000, 700, 0, 0, {skala: 2}).s, 'skala dijepit 200%');

  // potret realistis di mode Nyata mempertahankan zona rig lamanya
  assert.deepEqual(kam(200, 120, null, RIG_NYATA), {zona: 'pita'});
  assert.deepEqual(kam(215, 237, null, RIG_NYATA), {zona: 'pipi', sisi: -1});
  assert.deepEqual(kam(307, 237, null, RIG_NYATA), {zona: 'pipi', sisi: 1});
  assert.deepEqual(kam(260, 252, null, RIG_NYATA), {zona: 'hidung'});
  assert.deepEqual(kam(262, 292, null, RIG_NYATA), {zona: 'wajah'});
  assert.deepEqual(kam(262, 520, null, RIG_NYATA), {zona: 'jaga'});
  assert.deepEqual(kam(145, 685, null, RIG_NYATA), {zona: 'tangan', sisi: -1});
  assert.deepEqual(kam(378, 685, null, RIG_NYATA), {zona: 'tangan', sisi: 1});
  assert.deepEqual(kam(130, 220, null, RIG_NYATA), {zona: 'kepala'});
  assert.deepEqual(kam(400, 220, null, RIG_NYATA), {zona: 'kepala'});
  assert.deepEqual(kam(100, 460, null, RIG_NYATA), {zona: 'bahu'});
  assert.deepEqual(kam(430, 460, null, RIG_NYATA), {zona: 'bahu'});
  assert.equal(kam(2, 2, null, RIG_NYATA), null);
  assert.deepEqual(kam(145, 685, tata, RIG_NYATA), {zona: 'tangan', sisi: -1}, 'tata letak juga berlaku untuk Nyata');

  assert.equal(tarikRingly('kepala', 1, 0).bagian, 'kepala');
  assert.equal(tarikRingly('kepala', 1, 0).k.x, 14);
  assert.equal(tarikRingly('kepala', 1, 0).k.putar, 15);
  assert.ok(tarikRingly('kepala', 1, 0).k.y === 0, 'tanpa tarikan vertikal kepala tidak naik/turun');
  assert.equal(tarikRingly('pita', -1, 1).bagian, 'kepala');
  assert.equal(tarikRingly('pipi', 0, 1).k.y, -12);
  assert.equal(tarikRingly('wajah', 1, 0).bagian, 'badan');
  assert.equal(tarikRingly('hidung', 0, 0).bagian, 'badan');
  assert.equal(tarikRingly('bahu', 1, 1).b.x, 7);
  assert.equal(tarikRingly('tangan', 1, 1).bagian, null, 'tangan bukan bahan tarikan');
  assert.deepEqual(tarikRingly('kepala', 50, -50).k, tarikRingly('kepala', 1, -1).k, 'tarikan dijepit');
});

test('mesh padat dan kasar valid; deformasi menggerakkan fitur yang tepat', () => {
  const m = siapkanMesh();
  assert.equal(m.cols, 52);
  assert.equal(m.rows, 63);
  assert.equal(m.count, 3276);
  assert.equal(m.idx.length, (m.cols - 1) * (m.rows - 1) * 6);
  assert.equal(m.bobot.length, m.count);
  let terbesar = 0;
  for (let i = 0; i < m.idx.length; i++) terbesar = Math.max(terbesar, m.idx[i]);
  assert.ok(terbesar < m.count, 'indeks segitiga berada dalam jangkauan vertex');
  for (let i = 0; i < m.count; i++) {
    assert.ok(m.u0[i] >= 0 && m.u0[i] <= 1 && m.v0[i] >= 0 && m.v0[i] <= 1);
    let total = 0;
    for (let k = 0; k < 15; k++) {
      const v = m.bobot[i][k];
      assert.ok(Number.isFinite(v) && v >= 0 && v <= 1, 'bobot vertex valid');
      total += v;
    }
    assert.ok(total > 0, 'setiap vertex punya pengaruh');
  }
  const mk = siapkanMesh(RIG, {kasar: true});
  assert.ok(mk.count < m.count && mk.idx.length === (mk.cols - 1) * (mk.rows - 1) * 6);
  const mN = siapkanMesh(RIG_NYATA);
  assert.equal(mN.cols, 52, 'mesh rig Nyata terpisah dan valid');
  assert.equal(mN.rows, 63);
  assert.equal(mN.count, 3276);
  assert.ok(siapkanMesh(RIG_NYATA, {kasar: true}).count < mN.count);

  const mulut0 = gerak(265, 246, {mouthOpen: 0});
  const mulut1 = gerak(265, 246, {mouthOpen: 1});
  assert.ok(mulut1.y - mulut0.y > 5, 'buka mulut menurunkan bibir bawah');
  const u0 = gerak(RIG.features.lipUpper.cx, RIG.features.lipUpper.cy, {mouthOpen: 0});
  const l0 = gerak(RIG.features.lipLower.cx, RIG.features.lipLower.cy, {mouthOpen: 0});
  const u1 = gerak(RIG.features.lipUpper.cx, RIG.features.lipUpper.cy, {mouthOpen: 1});
  const l1 = gerak(RIG.features.lipLower.cx, RIG.features.lipLower.cy, {mouthOpen: 1});
  assert.ok(Math.hypot(l1.x - u1.x, l1.y - u1.y) > Math.hypot(l0.x - u0.x, l0.y - u0.y) + 3, 'buka mulut melebarkan bibir');
  assert.ok(Math.hypot(l1.x - u1.x, l1.y - u1.y) > 8, 'mulut anime terbuka cukup lebar untuk overlay');
  assert.ok(RIG.mouthFx && RIG.mouthFx.slope > .42 && !RIG_NYATA.mouthFx, 'tuning mulut khusus rig VTuber');
  const sudut0 = gerak(254.5, 244.5, {mouthForm: -1});
  const sudut1 = gerak(254.5, 244.5, {mouthForm: 1});
  assert.ok(sudut1.x - sudut0.x < -4 && sudut1.y - sudut0.y < -4, 'senyum menarik sudut bibir naik dan keluar');
  const mata0 = gerak(233, 204, {eyeL: 1});
  const mata1 = gerak(233, 204, {eyeL: 0});
  assert.ok(mata0.y - mata1.y > 5, 'menutup mata memampatkan kelopak');
  const alis0 = gerak(300, 183, {browR: 0});
  const alis1 = gerak(300, 183, {browR: 1});
  assert.ok(alis0.y - alis1.y > 3, 'alis terangkat ke atas');
  const pandang0 = gerak(233, 197, {gazeX: 0});
  const pandang1 = gerak(233, 197, {gazeX: 1});
  assert.ok(pandang1.x - pandang0.x > 1, 'lirikan menggeser bola mata');
  const rambut0 = gerak(120, 430, {sway: 0});
  const rambut1 = gerak(120, 430, {sway: 1});
  assert.ok(rambut1.x - rambut0.x > 3, 'rambut samping menjuntai');
  const kep0 = gerak(266, 224, {headZ: 0, headX: 0, headY: 0, bodyZ: 0, bodyX: 0, bodyY: 0, breath: 0});
  const kep1 = gerak(266, 224, {headZ: 6, headX: 6, headY: 0, bodyZ: 0, bodyX: 0, bodyY: 0, breath: 0});
  assert.ok(Math.hypot(kep1.x - kep0.x, kep1.y - kep0.y) > 5, 'kepala menoleh dan miring');
  const badan0 = gerak(300, 600, {headZ: 0, headX: 0, headY: 0, bodyZ: 0, bodyX: 0, bodyY: 0, breath: 0});
  const badan1 = gerak(300, 600, {headZ: 0, headX: 0, headY: 0, bodyZ: 5, bodyX: 5, bodyY: 0, breath: 0});
  assert.ok(badan1.x - badan0.x > 2, 'badan bergeser mengikuti gerak');
  const anu0 = gerak(120, 430, {sway: 0, bounce: 0});
  const anu1 = gerak(120, 430, {sway: 0, bounce: 1});
  assert.ok(anu0.y - anu1.y > 8, 'lompatan mengangkat seluruh avatar');

  // rig Nyata tetap berdeformasi di titik-titik lamanya
  const gerakNyata = (x, y, ubah) => deformasi(x, y, {...dasarPose, ...ubah}, RIG_NYATA);
  assert.ok(gerakNyata(262, 274, {mouthOpen: 1}).y - gerakNyata(262, 274, {mouthOpen: 0}).y > 5);
  assert.ok(gerakNyata(226, 215, {eyeL: 1}).y - gerakNyata(226, 215, {eyeL: 0}).y > 5);
  assert.ok(gerakNyata(120, 430, {sway: 1}).x - gerakNyata(120, 430, {sway: 0}).x > 3);

  assert.equal(skalaMata(0), .06);
  assert.equal(skalaMata(1), 1);
  assert.ok(skalaMata(1, 1) < skalaMata(1, 0), 'senyum menyempitkan mata sedikit');
  assert.ok(skalaMata(1.2) > 1 && skalaMata(1.2) <= 1.16, 'mata melebar saat kaget');
  for (const [x, y] of [[0, 0], [540, 760], [280, 283], [120, 430]]) {
    const b = bobotVertex(x, y);
    assert.equal(b.length, 15);
  }
});

test('muatRingly2d butuh browser; rute avatar, pemuatan berurutan, dan label mode terjaga', async () => {
  await assert.rejects(() => muatRingly2d(), /butuh browser/);

  assert.match(sumber, /bukan model \.moc3 Cubism/);
  assert.match(sumber, /lobehub\/live2d-editor/);
  assert.doesNotMatch(sumber, /^import\s/m, 'ringly2d.js tidak memakai import');
  assert.doesNotMatch(sumber, /Math\.random/);
  assert.doesNotMatch(sumber, /localStorage|sessionStorage/);
  assert.doesNotMatch(sumber, /https?:\/\//);
  assert.doesNotMatch(sumber, /\.moc3\s*['"`]/);
  assert.match(sumber, /export async function muatRingly2d/);
  assert.match(sumber, /jenis: 'ringly-mesh'/);
  assert.match(sumber, /export const RIG_NYATA/, 'rig potret realistis diekspor untuk mode Nyata');
  assert.match(sumber, /muatRingly2d\(opsi = \{\}\)/, 'pemuat bisa diarahkan ke rig lain');
  assert.match(sumber, /gaya === 'nyata'/, 'rias panggung Nyata dipilih lewat opsi gaya');
  assert.match(sumber, /RINGLY · AI/);
  assert.match(sumber, /Potret nyata · eksperimen/);
  assert.match(sumber, /latarNyata/);

  const blok = tampilan.slice(tampilan.indexOf('export async function muatLive2d'), tampilan.indexOf('export async function muat3d'));
  const iRingly = blok.indexOf("'/ringly2d.js'");
  const iHiyori = blok.indexOf("'/hiyori.js'");
  const iVektor = blok.indexOf("import('/live2d.js')");
  assert.ok(iRingly > 0 && iHiyori > iRingly && iVektor > iHiyori, 'urutan fallback: Ringly 2D, Hiyori, lalu rig vektor');
  assert.match(blok, /typeof document !== 'undefined'/, 'jalur browser terpisah dari impor uji');
  assert.match(blok, /ringlyGagal = true/);
  assert.match(blok, /hiyoriGagal = true/);

  const blokNyata = tampilan.slice(tampilan.indexOf('export async function muatNyata'), tampilan.indexOf('export async function muatChibi'));
  const iMeshNyata = blokNyata.indexOf("'/ringly2d.js'");
  const iPotret = blokNyata.indexOf("'/nyata.js'");
  assert.ok(iMeshNyata > 0 && iPotret > iMeshNyata, 'mode Nyata memakai mesh realistis dulu, potret statis sebagai cadangan');
  assert.match(blokNyata, /typeof document !== 'undefined'/, 'jalur browser Nyata terpisah dari impor uji');
  assert.match(blokNyata, /nyataGagal = true/);
  assert.match(blokNyata, /nama: 'nyata'/);
  assert.match(blokNyata, /gaya: 'nyata'/);
  assert.match(blokNyata, /dasar: '\/avatar\/nyata\/'/);
  assert.match(blokNyata, /rig: r\.RIG_NYATA/);

  assert.match(html, /<button type="button" data-mode="live2d" aria-pressed="false" title="Avatar Live2D Ringly">Live2D<\/button>/);
  assert.ok(server.includes("$avatarRoot = Join-Path $PSScriptRoot 'avatar'"), 'server.ps1 punya akar avatar');
  assert.ok(server.includes("$path.StartsWith('/avatar/')"), 'server.ps1 melayani /avatar/');
  assert.ok(server.includes("$file.StartsWith($avatarRoot + '\\', [StringComparison]::OrdinalIgnoreCase)"), 'rute avatar mencegah path traversal');
  assert.ok(server.includes('$types.ContainsKey($ext)'), 'rute avatar hanya ekstensi yang dikenal');
  assert.ok(existsSync(new URL('../avatar/ringly/ringly.png', import.meta.url)));
  assert.ok(existsSync(new URL('../avatar/nyata/nyata.png', import.meta.url)));
  assert.ok(akar.href.endsWith('/'));
});
