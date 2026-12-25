import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import * as live2d from '../live2d.js';
import {muatHiyori, poseHiyori} from '../hiyori.js';
import {muatLive2d, GESTUR_VISUAL} from '../tampilan.js';

const sumberLive2d = readFileSync(new URL('../live2d.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

function ctxLive(catatan = null) {
  const grad = {addColorStop() {}};
  const target = {
    fillStyle: '', strokeStyle: '', shadowColor: '', shadowBlur: 0, globalAlpha: 1,
    textAlign: '', textBaseline: '', lineJoin: '', lineCap: '', lineWidth: 1, font: '',
    measureText(t) { return {width: String(t).length * 10}; },
    createRadialGradient() { return grad; },
    createLinearGradient() { return grad; },
  };
  return new Proxy(target, {
    get(t, p) {
      if (p in t) return t[p];
      return (...args) => { if (catatan && typeof p === 'string') catatan.push([p, ...args]); };
    },
    set(t, p, v) {
      t[p] = v;
      if (catatan && typeof p === 'string' && p !== 'fillStyle' && p !== 'strokeStyle') catatan.push(['set', p, v]);
      return true;
    },
  });
}

function gambarLive(catatan, opsi, w = 480, h = 360) {
  live2d.hentikan();
  live2d.gambar(ctxLive(catatan), w, h, opsi);
  return catatan;
}

function layar(lx, ly, w = 480, h = 360, ex = 0, ey = 0) {
  const s = Math.max(.05, Math.min(w / 620, h / 840));
  const ox = w / 2 + ex * w * .012;
  const oy = h * .5 - 182 * s;
  return [ox + lx * s, oy + ly * s];
}

const semuaMood = ['tidur', 'ngantuk', 'santai', 'senyum', 'kalem', 'melamun', 'nyanyi', 'penasaran', 'nguap',
  'kedipgoda', 'lirik', 'lihat', 'hangat', 'kedip', 'bicara', 'mikir', 'senang', 'sapa', 'sayang', 'malu', 'kaget',
  'sedih', 'peluk', 'ketawa', 'ngambek', 'semangat', 'makan', 'bangga', 'jahil', 'nangis', 'terharu', 'takut',
  'bingung', 'pusing', 'bosan', 'cemburu', 'marah', 'kecewa', 'kagum', 'lapar', 'jempol', 'peace', 'cium', 'jaga', 'manja',
  'curiga', 'kesal', 'gugup', 'lega', 'rindu', 'murung', 'panik', 'sombong', 'heran', 'berharap', 'kucing', 'kenyang',
  'canggung', 'jijik', 'bengong', 'takjub', 'menyesal', 'cuek', 'menolak', 'setuju', 'terpesona',
  'menang', 'hormat', 'berdoa', 'tunduk', 'kedinginan', 'kegerahan', 'berbisik', 'merajuk', 'menunjuk', 'menari', 'genit', 'menghibur'];

test('Live2D avatar draws every mood and covers all app expressions', () => {
  const rupa = sumberLive2d.slice(sumberLive2d.indexOf('const RUPA = {'), sumberLive2d.indexOf('let lalu = 0'));
  const kunciRupa = [...rupa.matchAll(/^  ([a-z0-9]+):/gm)].map(m => m[1]);
  const blokMood = html.slice(html.indexOf('const MOODS = {'), html.indexOf('};', html.indexOf('const MOODS = {')));
  const kunciMood = [...blokMood.matchAll(/^  ([a-z0-9]+):/gm)].map(m => m[1]).filter(k => k !== 'kedip');
  assert.deepEqual([...kunciMood].sort(), [...kunciRupa].sort(), 'setiap mood aplikasi punya rupa Live2D');

  for (const mood of semuaMood) {
    const catatan = gambarLive([], {mood, status: 'siap', t: 1000, tenang: true});
    assert.ok(catatan.length > 250, `mood ${mood} harus menggambar avatar lengkap`);
  }
  assert.doesNotThrow(() => gambarLive([], {mood: 'tidak-ada', status: 'siap', t: 1000, tenang: true}));
});

test('Live2D gestures distinguish listening, thinking and speaking; mouth only opens while speaking', () => {
  const dasar = {mood: 'santai', t: 1000, tenang: true, ex: 0, ey: 0};
  const dengar = gambarLive([], {...dasar, status: 'mendengarkan', gestur: 'dengar', mulut: 0});
  const pikir = gambarLive([], {...dasar, status: 'berpikir', gestur: 'pikir', mulut: 0});
  const bicara = gambarLive([], {...dasar, status: 'berbicara', gestur: 'bicara', mulut: .7});
  const diam = gambarLive([], {...dasar, status: 'siap', gestur: 'diam', mulut: 0});
  assert.notDeepEqual(dengar, pikir);
  assert.notDeepEqual(pikir, bicara);
  assert.notDeepEqual(diam, dengar);

  const poseMood = gambarLive([], {...dasar, mood: 'sayang', status: 'siap', gestur: null});
  const poseMoodDiam = gambarLive([], {...dasar, mood: 'sayang', status: 'siap', gestur: 'diam'});
  assert.deepEqual(poseMood, poseMoodDiam, 'gestur diam dari kontrak memakai pose khas mood');

  const hening = gambarLive([], {...dasar, status: 'berbicara', gestur: 'diam', mulut: 0});
  const hampirHening = gambarLive([], {...dasar, status: 'berbicara', gestur: 'diam', mulut: .06});
  const diamBermulut = gambarLive([], {...dasar, status: 'siap', gestur: 'diam', mulut: .9});
  assert.deepEqual(hening, diamBermulut, 'mulut tertutup saat suara berhenti dan tidak membuka di luar bicara');
  assert.deepEqual(hampirHening, hening);
  for (const arah of ['mendengarkan', 'berpikir']) {
    const diPoseLain = gambarLive([], {...dasar, status: arah, gestur: arah === 'mendengarkan' ? 'dengar' : 'pikir', mulut: .9});
    const sama = gambarLive([], {...dasar, status: arah, gestur: arah === 'mendengarkan' ? 'dengar' : 'pikir', mulut: 0});
    assert.deepEqual(diPoseLain, sama, 'amplitudo tidak membuka mulut saat status bukan bicara');
  }
  const terbuka = gambarLive([], {...dasar, status: 'berbicara', gestur: 'diam', mulut: .9});
  const terbukaLebih = gambarLive([], {...dasar, status: 'berbicara', gestur: 'diam', mulut: .35});
  assert.notDeepEqual(hening, terbuka);
  assert.notDeepEqual(terbuka, terbukaLebih, 'bukaan mulut mengikuti amplitudo');
});

test('Live2D drawing is deterministic and freezes motion while keeping gaze, gesture and mouth', () => {
  const opsi = {mood: 'senang', status: 'berbicara', gestur: 'bicara', t: 1000, ex: .4, ey: -.2, mulut: .7};
  const a = gambarLive([], opsi);
  const b = gambarLive([], opsi);
  assert.deepEqual(a, b);

  const beku1 = gambarLive([], {...opsi, tenang: true});
  const beku2 = gambarLive([], {...opsi, t: 9000, tenang: true});
  assert.deepEqual(beku1, beku2, 'dengan kurangi gerak, waktu tidak mengubah gambar');
  const gerak1 = gambarLive([], {...opsi, tenang: false});
  const gerak2 = gambarLive([], {...opsi, t: 9000, tenang: false});
  assert.notDeepEqual(gerak1, gerak2);

  assert.notDeepEqual(beku1, gambarLive([], {...opsi, tenang: true, ex: -.8, ey: .2}), 'pandangan tetap mengikuti');
  assert.notDeepEqual(beku1, gambarLive([], {...opsi, tenang: true, gestur: 'pikir'}), 'gestur tetap mengikuti');
  assert.notDeepEqual(beku1, gambarLive([], {...opsi, tenang: true, mulut: 0}), 'mulut tetap mengikuti');
  assert.notDeepEqual(beku1, gambarLive([], {...opsi, tenang: true, status: 'mendengarkan', gestur: 'dengar'}), 'status tetap terlihat');
});

test('Live2D poses cover every gesture with distinct silhouettes and freeze under reduced motion', () => {
  const dasar = {mood: 'santai', status: 'siap', t: 1000, tenang: true, ex: 0, ey: 0};
  assert.equal(GESTUR_VISUAL.length, 15);
  const gambar = GESTUR_VISUAL.map(g => gambarLive([], {...dasar, gestur: g}));
  gambar.forEach((catatan, i) => assert.ok(catatan.length > 250, 'pose ' + GESTUR_VISUAL[i] + ' harus menggambar avatar lengkap'));
  assert.equal(new Set(gambar.map(c => JSON.stringify(c))).size, GESTUR_VISUAL.length, 'setiap pose visual punya siluet berbeda');
  const beku = GESTUR_VISUAL.map(g => gambarLive([], {...dasar, gestur: g, t: 9000}));
  assert.deepEqual(beku, gambar, 'pose beku saat kurangi gerak');
  const a = gambarLive([], {...dasar, gestur: 'tari', tenang: false, t: 1000});
  const b = gambarLive([], {...dasar, gestur: 'tari', tenang: false, t: 1600});
  assert.notDeepEqual(a, b, 'pose menari bergerak saat gerak aktif');
});

test('Live2D hit zones, hand dragging and cleanup follow the renderer contract', () => {
  gambarLive([], {mood: 'santai', status: 'siap', gestur: 'diam', t: 1000, tenang: true});
  const kena = (lx, ly) => { const [x, y] = layar(lx, ly); return live2d.kena(x, y, 480, 360, 0, 0); };
  assert.deepEqual(kena(0, -60), {zona: 'kepala'});
  assert.deepEqual(kena(-74, -78), {zona: 'pita'});
  assert.deepEqual(kena(46, 40), {zona: 'pipi', sisi: 1});
  assert.deepEqual(kena(-46, 40), {zona: 'pipi', sisi: -1});
  assert.deepEqual(kena(0, 32), {zona: 'hidung'});
  assert.deepEqual(kena(0, 0), {zona: 'wajah'});
  assert.deepEqual(kena(-48, 132), {zona: 'bahu'});
  assert.deepEqual(kena(0, 180), {zona: 'jaga'});
  assert.deepEqual(kena(0, 400), {zona: 'kaki'});
  assert.deepEqual(kena(-80, 330), {zona: 'tangan', sisi: -1});
  assert.deepEqual(kena(80, 330), {zona: 'tangan', sisi: 1});
  assert.equal(kena(400, 20), null);

  // seret tangan kanan ke area tubuh lalu lepaskan (tanpa hentikan, seperti draw loop)
  const poseDiam = {mood: 'santai', status: 'siap', gestur: 'diam', t: 1000, tenang: true};
  live2d.gambar(ctxLive(), 480, 360, poseDiam);
  const [tx, ty] = layar(60, 200);
  live2d.pegang({zona: 'tangan', sisi: 1}, tx, ty);
  live2d.gambar(ctxLive(), 480, 360, poseDiam);
  assert.deepEqual(live2d.kena(tx, ty, 480, 360, 0, 0), {zona: 'tangan', sisi: 1});
  live2d.lepas();
  live2d.gambar(ctxLive(), 480, 360, poseDiam);
  assert.notDeepEqual(live2d.kena(tx, ty, 480, 360, 0, 0), {zona: 'tangan', sisi: 1});

  // tarikan sangat jauh dibatasi jangkauan lengan
  live2d.pegang({zona: 'tangan', sisi: 1}, ...layar(0, 900));
  live2d.gambar(ctxLive(), 480, 360, poseDiam);
  const [jx, jy] = layar(0, 900);
  assert.equal(live2d.kena(jx, jy, 480, 360, 0, 0), null, 'tangan tidak bisa ditarik melewati jangkauan');

  live2d.hentikan();
  assert.equal(live2d.kena(10, 10, 480, 360, 0, 0), null);
  assert.doesNotThrow(() => live2d.pegang(null));
  assert.doesNotThrow(() => live2d.lepas());
});

test('Live2D adapter delegates drawing, touch and cleanup with normalized input and cached module', async () => {
  await assert.rejects(muatLive2d(async () => { throw new Error('rig tidak tersedia'); }), /rig tidak tersedia/);

  const calls = [];
  const modul = {
    gambar(g, w, h, o) { calls.push(['gambar', w, h, o]); },
    kena(...args) { calls.push(['kena', ...args]); return {zona: 'kepala'}; },
    pegang(hit, x, y) { calls.push(['pegang', hit.zona, x, y]); },
    lepas() { calls.push(['lepas']); },
    hentikan() { calls.push(['hentikan']); },
  };
  let impor = 0;
  const a = await muatLive2d(async () => { impor++; return modul; });
  assert.equal(impor, 1);
  assert.equal(a.nama, 'live2d');

  a.gambar({}, 300, 200, {mood: 'senang', status: 'mendengarkan', t: 50, ex: 9, ey: -9, mulut: 5, gestur: 'pikir', tenang: 1});
  assert.deepEqual(calls[0], ['gambar', 300, 200, {
    mood: 'senang', status: 'mendengarkan', t: 50, ex: 1, ey: -1, mulut: 1, gestur: 'pikir', tenang: true,
  }]);
  assert.deepEqual(a.kena(10, 20, 300, 200, .4, -.2), {zona: 'kepala'});
  assert.deepEqual(calls[1], ['kena', 10, 20, 300, 200, .4, -.2]);
  a.pegang({zona: 'kepala'}, 10, 20);
  a.lepas();
  a.hentikan();
  assert.deepEqual(calls.slice(2), [['pegang', 'kepala', 10, 20], ['lepas'], ['hentikan']]);

  const b = await muatLive2d(() => { throw new Error('tidak boleh impor ulang'); });
  assert.equal(b.nama, 'live2d');
  assert.equal(impor, 1, 'modul di-cache setelah berhasil dimuat');
});

test('Hiyori renderer covers every app mood and fails clearly outside a browser', async () => {
  const sumber = readFileSync(new URL('../hiyori.js', import.meta.url), 'utf8');
  const blokRasa = sumber.slice(sumber.indexOf('const RASA = {'), sumber.indexOf('};', sumber.indexOf('const RASA = {')));
  const kunciRasa = new Set([...blokRasa.matchAll(/^\s{2}(\w+):\s+M\(/gm)].map(match => match[1]));
  const blokMood = html.slice(html.indexOf('const MOODS = {'), html.indexOf('};', html.indexOf('const MOODS = {')));
  const kunciMood = new Set([...blokMood.matchAll(/^\s{2}(\w+):/gm)].map(match => match[1]));
  assert.deepEqual([...kunciRasa].sort(), [...kunciMood].sort(), 'setiap mood aplikasi punya rupa Hiyori');
  assert.match(sumber, /\/live2d\/models\/hiyori\/hiyori_free_t08\.model3\.json/);
  assert.equal(typeof muatHiyori, 'function');
  await assert.rejects(muatHiyori(), /browser/);
});

test('Hiyori renders 78 distinct expressions with natural blinks, expressive arm motion and smooth physics hooks', () => {
  const sumber = readFileSync(new URL('../hiyori.js', import.meta.url), 'utf8');
  const blokRasa = sumber.slice(sumber.indexOf('const RASA = {'), sumber.indexOf('};', sumber.indexOf('const RASA = {')));
  const moods = [...blokRasa.matchAll(/^\s{2}(\w+):\s+M\(/gm)].map(match => match[1]);
  const gesturs = ['diam', 'dengar', 'pikir', 'bicara', 'lambai', 'tepuk', 'hormat', 'tunduk',
    'doa', 'tunjuk', 'hati', 'buka', 'tari', 'tutupmuka', 'mohon'];
  const dasar = {mood: 'santai', status: 'siap', gestur: 'diam', t: 1234, ex: .2, ey: -.1, mulut: 0};
  const pose = (tambahan = {}) => poseHiyori({...dasar, ...tambahan});
  assert.deepEqual(pose(), pose(), 'pose deterministik untuk input yang sama');

  const rentang = {
    ParamEyeLOpen: [0, 1.2], ParamEyeROpen: [0, 1.2], ParamEyeLSmile: [0, 1], ParamEyeRSmile: [0, 1],
    ParamBrowLForm: [-1, 1], ParamBrowRForm: [-1, 1], ParamMouthForm: [-2, 1], ParamMouthOpenY: [0, 1],
    ParamCheek: [-1, 0], ParamAngleX: [-30, 30], ParamAngleY: [-30, 30], ParamAngleZ: [-30, 30],
    ParamEyeBallX: [-1, 1], ParamEyeBallY: [-1, 1], ParamBodyAngleX: [-10, 10], ParamBodyAngleY: [-10, 10],
    ParamBodyAngleZ: [-10, 10], ParamArmLA: [-10, 10], ParamArmRA: [-10, 10], ParamBreath: [0, 1],
  };
  const awal = pose();
  assert.deepEqual(Object.keys(awal).sort(), Object.keys(rentang).sort(), 'pose menjaga 20 parameter Hiyori');
  for (const mood of moods) {
    for (const gestur of gesturs) {
      for (const t of [0, 4321]) {
        const p = poseHiyori({mood, status: 'siap', gestur, t, ex: .7, ey: -.5, mulut: .8});
        for (const [id, [lo, hi]] of Object.entries(rentang)) {
          assert.ok(Number.isFinite(p[id]) && p[id] >= lo && p[id] <= hi, `${mood}/${gestur}@${t} ${id}=${p[id]} di luar [${lo}, ${hi}]`);
        }
      }
    }
  }

  const wajah = p => JSON.stringify([p.ParamEyeLOpen, p.ParamEyeROpen, p.ParamEyeLSmile, p.ParamEyeRSmile,
    p.ParamBrowLForm, p.ParamBrowRForm, p.ParamMouthForm, p.ParamMouthOpenY, p.ParamCheek,
    p.ParamAngleX, p.ParamAngleY, p.ParamAngleZ, p.ParamEyeBallX, p.ParamEyeBallY,
    p.ParamBodyAngleX, p.ParamBodyAngleY, p.ParamBodyAngleZ, p.ParamArmLA, p.ParamArmRA]);
  const rupa = new Set(moods.map(mood => wajah(pose({mood, gestur: 'diam'}))));
  assert.ok(rupa.size >= moods.length - 2, `hampir semua mood punya kombinasi wajah/tubuh/lengan unik (${rupa.size}/${moods.length})`);

  let turun25 = 0, turun5 = 0, pertama = null, di25 = false, di5 = false, terendah = 1;
  for (let t = 0; t < 140000; t += 5) {
    const v = pose({t}).ParamEyeLOpen;
    terendah = Math.min(terendah, v);
    if (v < .25) { if (!di25) { turun25++; if (pertama === null) pertama = t; } di25 = true; } else di25 = false;
    if (v < .5) { if (!di5) turun5++; di5 = true; } else di5 = false;
  }
  assert.ok(terendah < .1, 'mata sesekali tertutup penuh saat berkedip');
  assert.ok(turun25 >= 20, 'kedip berulang sepanjang siklus');
  assert.ok(pertama > 1200 && pertama < 2800, 'kedip pertama wajar setelah avatar tampil');
  assert.ok(turun5 > turun25, 'ada kedip ganda yang lebih ringan');
  assert.ok(pose({mood: 'tidur'}).ParamEyeLOpen === 0, 'mood tidur tetap memejamkan mata');
  assert.ok(pose({mood: 'kedip'}).ParamEyeLOpen <= .06, 'mood kedip tetap hampir tertutup');
  assert.ok(pose({mood: 'kedipgoda'}).ParamEyeLOpen === 0 && pose({mood: 'kedipgoda'}).ParamEyeROpen > .9, 'kedip genit hanya menutup satu mata');

  const ayun = (gestur, id) => {
    let lo = Infinity, hi = -Infinity;
    for (let t = 0; t < 9000; t += 10) { const v = pose({gestur, t})[id]; lo = Math.min(lo, v); hi = Math.max(hi, v); }
    return hi - lo;
  };
  assert.ok(ayun('lambai', 'ParamArmRA') > 5, 'tangan melambai punya rentang ayunan jelas');
  assert.ok(ayun('tepuk', 'ParamArmLA') > 5 && ayun('tepuk', 'ParamArmRA') > 5, 'tepuk menggerakkan kedua tangan');
  assert.ok(ayun('tari', 'ParamArmLA') > 6 && ayun('tari', 'ParamArmRA') > 6, 'tari mengayunkan kedua tangan bergantian');
  assert.ok(ayun('bicara', 'ParamArmLA') > 4 && ayun('bicara', 'ParamArmRA') > 4, 'bicara memakai gerak tangan');
  assert.ok(ayun('diam', 'ParamArmLA') > .5 && ayun('diam', 'ParamArmLA') < 3, 'tangan tetap bernapas halus saat diam');
  const pBuka = pose({gestur: 'buka', t: 900});
  assert.ok(pBuka.ParamArmLA > 5 && pBuka.ParamArmRA > 5, 'pose membuka membentangkan tangan');
  const pTunduk = pose({gestur: 'tunduk', t: 900});
  assert.ok(pTunduk.ParamAngleY > 12 && pTunduk.ParamArmLA < -5 && pTunduk.ParamArmRA < -5, 'tunduk menundukkan kepala dan melipat tangan');
  const pTunjuk = pose({gestur: 'tunjuk', t: 900});
  assert.ok(pTunjuk.ParamArmRA > 5, 'menunjuk mengangkat satu tangan');
  const pTariA = pose({gestur: 'tari', t: 300});
  const pTariB = pose({gestur: 'tari', t: 925});
  assert.ok((pTariA.ParamArmLA - pTariB.ParamArmLA) * (pTariA.ParamArmRA - pTariB.ParamArmRA) < 0, 'lengan tari bergantian naik-turun');

  const bekuA = JSON.stringify(pose({mood: 'malu', gestur: 'lambai', t: 1000, tenang: true, ex: .4, ey: .2}));
  const bekuB = JSON.stringify(pose({mood: 'malu', gestur: 'lambai', t: 5000, tenang: true, ex: .4, ey: .2}));
  assert.equal(bekuA, bekuB, 'mode tenang membekukan kedip dan gerak halus');

  const bicaraDiam = poseHiyori({mood: 'santai', status: 'berbicara', gestur: 'bicara', t: 2000, mulut: 0});
  const bicaraRamai = poseHiyori({mood: 'santai', status: 'berbicara', gestur: 'bicara', t: 2000, mulut: .85});
  assert.ok(bicaraDiam.ParamMouthOpenY < .05 && bicaraRamai.ParamMouthOpenY > .7, 'mulut mengikuti amplitudo ucapan');
  assert.ok(bicaraRamai.ParamArmLA > bicaraDiam.ParamArmLA || bicaraRamai.ParamArmRA > bicaraDiam.ParamArmRA, 'tangan ikut mendorong saat suara naik');

  assert.match(sumber, /on\('afterMotionUpdate'/);
  assert.match(sumber, /on\('beforeModelUpdate'/);
  assert.match(sumber, /GAYA_PARAM/);
  assert.doesNotMatch(sumber, /Math\.random/);
  assert.doesNotMatch(sumber, /Param(Hair|Skirt|Ribbon|SideUpRibbon|BustY)/, 'parameter rambut/rok dibiarkan untuk simulasi fisika');
  assert.match(sumber, /hit\.zona !== 'tangan'/, 'sentuhan di area tangan memicu reaksi lengan');
});

test('Live2D renderer is self-contained, deterministic and never uses proprietary or sensor APIs', () => {
  const kode = sumberLive2d.replace(/^\s*\/\/.*$/gm, '');
  assert.doesNotMatch(sumberLive2d, /^\s*import\s/m);
  assert.doesNotMatch(kode, /\b(localStorage|sessionStorage|fetch|XMLHttpRequest|WebSocket|indexedDB|document|window|console)\b/);
  assert.doesNotMatch(kode, /Math\.random/);
  assert.doesNotMatch(kode, /https?:\/\//);
  assert.doesNotMatch(kode, /\.moc3|Cubism|\bharu\b/i, 'tidak memuat model atau runtime Cubism/Haru');
  assert.match(sumberLive2d, /bukan model \.moc3 Cubism/);
});

test('Live2D renderer sustains at least 30 FPS with main features active (CPU benchmark)', t => {
  const g = ctxLive();
  const moods = ['santai', 'senang', 'sedih', 'marah', 'mikir', 'bicara', 'malu', 'kaget', 'nyanyi', 'penasaran'];
  const status = [
    {status: 'mendengarkan', gestur: 'dengar'},
    {status: 'berpikir', gestur: 'pikir'},
    {status: 'berbicara', gestur: 'bicara'},
    {status: 'siap', gestur: 'lambai'},
    {status: 'tidur', gestur: 'diam'},
  ];
  live2d.hentikan();
  for (let i = 0; i < 30; i++) {
    live2d.gambar(g, 480, 360, {mood: 'santai', status: 'siap', gestur: 'diam', t: i * 16, ex: .2, ey: -.1, mulut: 0});
  }
  const frames = 300;
  const mulai = performance.now();
  for (let i = 0; i < frames; i++) {
    const s = status[i % status.length];
    live2d.gambar(g, 480, 360, {
      mood: moods[i % moods.length], status: s.status, gestur: s.gestur,
      t: i * 16.67, ex: Math.sin(i / 12) * .6, ey: Math.cos(i / 17) * .3,
      mulut: (Math.sin(i / 3) + 1) / 2,
    });
  }
  const ms = performance.now() - mulai;
  const fps = frames / (ms / 1000);
  t.diagnostic(`Live2D ${frames} bingkai dalam ${ms.toFixed(1)} ms = ${fps.toFixed(0)} FPS (benchmark CPU)`);
  assert.ok(fps >= 30, `Live2D hanya ${fps.toFixed(1)} FPS; minimum 30 FPS`);
});
