// Mode Live2D: avatar rig 2D ala VTuber buatan Ringly sendiri, digambar langsung di kanvas.
// Ini bukan model .moc3 Cubism; seluruh bagian tubuh adalah lapisan vektor yang mengikuti kontrak visual.
const GARIS = '#2a1628', TEPI = '#6d3b52', KULIT = '#ffe3d5';
const HAIR_TOP = '#2b1829', HAIR_TIP = '#9a2e4e';
const BLUS = '#2c1629', BLUS2 = '#48243f', KREM = '#f9e8ec', AKSEN = '#b12c4e', AKSEN2 = '#ec6489';

// posisi tangan kiri x,y lalu kanan x,y di ruang tubuh
const POSE = {
  diam:     [-80, 330, 80, 330],
  lambai:   [-80, 330, 102, -26],
  dengar:   [-80, 330, 68, 12],
  pikir:    [-80, 330, 20, 64],
  bicara:   [-40, 206, 96, 150],
  dada:     [-26, 176, 26, 176],
  dagu:     [-80, 330, 22, 66],
  mulut:    [-80, 330, 18, 52],
  pipi:     [-44, 30, 44, 30],
  pinggang: [-34, 244, 34, 244],
  girang:   [-96, -18, 96, -18],
  semangat: [-62, 160, 96, -22],
  makan:    [-18, 56, 18, 56],
  silang:   [26, 190, -26, 190],
  mata:     [-40, 2, 40, 2],
  kepala:   [-80, 330, 56, -36],
  kepal:    [-34, 196, 34, 196],
  jempol:   [-80, 330, 84, 140],
  peace:    [-80, 330, 74, -10],
  kaget:    [-94, 84, 94, 84],
  perut:    [-20, 246, 20, 246],
  peluk:    [-22, 200, 22, 200],
  tepuk:    [-28, 186, 28, 186],
  hormat:   [-80, 330, 92, 8],
  tunduk:   [-22, 238, 22, 238],
  doa:      [-12, 180, 12, 180],
  tunjuk:   [-80, 330, 196, 138],
  hati:     [-30, 156, 30, 156],
  buka:     [-196, 142, 196, 142],
  tari:     [-150, 34, 152, 62],
  tutupmuka:[-46, 40, 46, 40],
  mohon:    [-16, 110, 16, 124],
  gigil:    [26, 198, -26, 208],
  kipas:    [-80, 330, 76, 58],
  bisik:    [-80, 330, 34, 68],
};

// mata, mulut, alis, rona pipi, pose tangan, efek, miring kepala
const RUPA = {
  tidur:     ['tutup', 'kecil', null, 0, 'diam', 'zzz', .14],
  ngantuk:   ['setengah', 'kecil', 'sedih', 0, 'diam', 'zzz', .12],
  santai:    ['buka', 'senyum', null, 0, 'diam', null, 0],
  senyum:    ['buka', 'lebar', null, 1, 'diam', null, -.05],
  kalem:     ['tutup', 'senyum', null, 1, 'dada', null, .07],
  melamun:   ['setengah', 'datar', null, 0, 'dagu', 'pikir', -.11],
  nyanyi:    ['senang', 'o', null, 1, 'girang', 'not', 0],
  penasaran: ['buka', 'o', 'naik', 0, 'dagu', 'tanya', .14],
  nguap:     ['tutup', 'nguap', 'sedih', 0, 'mulut', 'air', -.06],
  kedipgoda: ['kedip1', 'kucing', 'naik', 1, 'pipi', 'kilau', -.12],
  lirik:     ['setengah', 'kucing', 'naik', 1, 'pinggang', null, .05],
  lihat:     ['buka', 'senyum', null, 1, 'diam', null, 0],
  hangat:    ['buka', 'lebar', null, 1, 'dada', null, .06],
  bicara:    ['buka', 'senyum', null, 1, 'bicara', null, 0],
  mikir:     ['buka', 'datar', 'naik', 0, 'dagu', 'pikir', .11],
  senang:    ['bintang', 'lebar', 'naik', 1, 'girang', 'kilau', 0],
  sapa:      ['senang', 'lebar', null, 1, 'lambai', 'kilau', .08],
  sayang:    ['hati', 'lebar', null, 2, 'dada', 'hati', 0],
  malu:      ['gembira', 'kucing', 'sedih', 2, 'pipi', 'keringat', -.08],
  kaget:     ['kaget', 'o', 'naik', 0, 'kaget', 'seru', 0],
  sedih:     ['berkaca', 'sedih', 'sedih', 0, 'dada', 'air', .09],
  peluk:     ['senang', 'senyum', null, 1, 'peluk', 'hati', .06],
  ketawa:    ['gembira', 'nguap', null, 1, 'perut', 'kilau', 0],
  ngambek:   ['setengah', 'manyun', 'marah', 1, 'pinggang', 'marah', -.1],
  semangat:  ['bintang', 'lebar', 'marah', 1, 'semangat', 'kilau', 0],
  makan:     ['senang', 'kucing', null, 1, 'makan', 'not', .05],
  jaga:      ['buka', 'datar', 'marah', 0, 'silang', null, 0],
  bangga:    ['senang', 'kucing', 'naik', 1, 'pinggang', 'kilau', -.09],
  jahil:     ['kedip1', 'melet', 'naik', 1, 'pipi', null, .12],
  nangis:    ['nangis', 'nangis', 'sedih', 1, 'mata', null, .05],
  terharu:   ['berkaca', 'senyum', 'sedih', 2, 'dada', 'kilau', .07],
  takut:     ['kaget', 'gelombang', 'sedih', 0, 'dada', 'suram', -.05],
  bingung:   ['buka', 'gelombang', 'naik', 0, 'kepala', 'tanya', .15],
  pusing:    ['pusing', 'gelombang', 'sedih', 0, 'kepala', 'putar', 0],
  bosan:     ['garis', 'datar', null, 0, 'dagu', 'titik', .1],
  cemburu:   ['setengah', 'manyun', 'marah', 1, 'dada', 'marah', .11],
  marah:     ['buka', 'teriak', 'marah', 2, 'kepal', 'marah', 0],
  kecewa:    ['tutup', 'sedih', 'sedih', 0, 'diam', 'suram', .09],
  kagum:     ['bintang', 'o', 'naik', 1, 'dada', 'kilau', 0],
  lapar:     ['bintang', 'ngiler', null, 1, 'perut', null, .05],
  jempol:    ['kedip1', 'lebar', null, 1, 'jempol', 'kilau', .08],
  peace:     ['senang', 'lebar', null, 1, 'peace', 'kilau', -.08],
  cium:      ['kedip1', 'cium', null, 2, 'mulut', 'hati', -.08],
  manja:     ['berkaca', 'kucing', 'sedih', 2, 'pipi', 'hati', .13],
  curiga:    ['setengah', 'datar', 'naik', 0, 'pinggang', 'tanya', .11],
  kesal:     ['setengah', 'manyun', 'marah', 1, 'pinggang', 'keringat', -.07],
  gugup:     ['buka', 'gelombang', 'sedih', 2, 'dada', 'keringat', .04],
  lega:      ['senang', 'lebar', 'naik', 1, 'dada', 'kilau', .04],
  rindu:     ['berkaca', 'kecil', 'sedih', 2, 'dada', 'hati', -.08],
  murung:    ['setengah', 'sedih', 'sedih', 0, 'dagu', 'suram', .1],
  panik:     ['kaget', 'teriak', 'sedih', 0, 'kaget', 'seru', 0],
  sombong:   ['setengah', 'kucing', 'naik', 1, 'pinggang', 'kilau', -.11],
  heran:     ['buka', 'datar', 'naik', 0, 'pipi', 'tanya', -.1],
  berharap:  ['bintang', 'senyum', 'sedih', 2, 'dada', 'kilau', .08],
  kucing:    ['senang', 'kucing', 'naik', 2, 'pipi', 'hati', -.08],
  kenyang:   ['tutup', 'kucing', null, 2, 'perut', 'kilau', -.05],
  canggung:  ['buka', 'gelombang', 'sedih', 2, 'kepala', 'keringat', -.08],
  jijik:     ['setengah', 'melet', 'marah', 0, 'silang', 'suram', -.09],
  bengong:   ['buka', 'datar', null, 0, 'dagu', 'titik', .09],
  takjub:    ['bintang', 'o', 'naik', 2, 'pipi', 'kilau', -.07],
  menyesal:  ['berkaca', 'sedih', 'sedih', 1, 'dada', 'suram', .08],
  cuek:      ['setengah', 'datar', 'naik', 0, 'silang', 'titik', -.08],
  menolak:   ['tutup', 'manyun', 'marah', 0, 'silang', 'marah', -.06],
  setuju:    ['senang', 'lebar', 'naik', 1, 'dagu', 'kilau', .04],
  terpesona: ['hati', 'kucing', 'naik', 2, 'pipi', 'hati', .07],
  menang:    ['bintang', 'lebar', 'naik', 1, 'girang', 'kilau', -.04],
  hormat:    ['tutup', 'senyum', null, 1, 'hormat', null, .12],
  berdoa:    ['tutup', 'kecil', null, 1, 'doa', null, .1],
  tunduk:    ['setengah', 'kecil', 'sedih', 1, 'tunduk', 'suram', .2],
  kedinginan:['garis', 'gelombang', 'sedih', 0, 'gigil', 'keringat', -.06],
  kegerahan: ['setengah', 'o', 'sedih', 2, 'kipas', 'keringat', .08],
  berbisik:  ['kedip1', 'kecil', 'naik', 1, 'bisik', null, .14],
  merajuk:   ['tutup', 'manyun', 'marah', 1, 'pinggang', 'titik', -.11],
  menunjuk:  ['buka', 'o', 'naik', 0, 'tunjuk', 'seru', .04],
  menari:    ['senang', 'lebar', null, 1, 'tari', 'not', 0],
  genit:     ['kedip1', 'kucing', 'naik', 2, 'pipi', 'hati', -.13],
  menghibur: ['gembira', 'lebar', 'naik', 1, 'tepuk', 'kilau', .06],
  gemas:        ['berkaca', 'kucing', 'sedih', 2, 'pipi', 'hati', .18],
  tersipu:      ['gembira', 'kucing', 'sedih', 2, 'pipi', 'keringat', -.03],
  ngakak:       ['gembira', 'nguap', null, 1, 'perut', 'kilau', -.06],
  sinis:        ['setengah', 'datar', 'naik', 0, 'pinggang', 'tanya', .06],
  syok:         ['kaget', 'o', 'naik', 0, 'kaget', 'seru', .06],
  melotot:      ['buka', 'datar', 'naik', 0, 'pipi', 'tanya', -.15],
  patahhati:    ['nangis', 'nangis', 'sedih', 1, 'mata', null, .1],
  jatuhcinta:   ['hati', 'kucing', 'naik', 2, 'pipi', 'hati', .02],
  ngorok:       ['setengah', 'kecil', 'sedih', 0, 'diam', 'zzz', .17],
  sakit:        ['pusing', 'gelombang', 'sedih', 0, 'kepala', 'putar', -.05],
  fokus:        ['buka', 'datar', 'naik', 0, 'dagu', 'pikir', .05],
  tekad:        ['bintang', 'lebar', 'marah', 1, 'semangat', 'kilau', .05],
  pasrah:       ['tutup', 'sedih', 'sedih', 0, 'diam', 'suram', .04],
  lelah:        ['setengah', 'kecil', 'sedih', 0, 'diam', 'zzz', .06],
  ceria:        ['bintang', 'lebar', 'naik', 1, 'girang', 'kilau', .05],
  damai:        ['tutup', 'senyum', null, 1, 'dada', null, .02],
  nakal:        ['kedip1', 'melet', 'naik', 1, 'pipi', null, .05],
  iri:          ['setengah', 'manyun', 'marah', 1, 'dada', 'marah', .16],
  waspada:      ['buka', 'datar', 'marah', 0, 'silang', null, .04],
  merinding:    ['kaget', 'gelombang', 'sedih', 0, 'dada', 'suram', 0],
  terkesima:    ['bintang', 'o', 'naik', 1, 'dada', 'kilau', .05],
  ngopi:        ['senang', 'kucing', null, 1, 'makan', 'not', .09],
  membaca:      ['buka', 'datar', 'naik', 0, 'dagu', 'pikir', .16],
  pamit:        ['senang', 'lebar', null, 1, 'lambai', 'kilau', .03],
  pesta:        ['bintang', 'lebar', 'naik', 1, 'girang', 'kilau', .01],
  ngintip:      ['buka', 'o', 'naik', 0, 'dagu', 'tanya', .08],
  mewek:        ['nangis', 'nangis', 'sedih', 1, 'mata', null, 0],
  detektif:     ['setengah', 'datar', 'naik', 0, 'pinggang', 'tanya', .16],
  main:         ['bintang', 'lebar', 'marah', 1, 'semangat', 'kilau', -.05],
  selfie:       ['senang', 'lebar', null, 1, 'peace', 'kilau', -.02],
  syukur:       ['berkaca', 'senyum', 'sedih', 2, 'dada', 'kilau', .02],
  menyemangati: ['gembira', 'lebar', 'naik', 1, 'tepuk', 'kilau', .01],
};

let lalu = 0, moodLalu = '', ganti = 0;
let tangan = [...POSE.diam];
let tanganKini = [...POSE.diam];
let pegangan = null;
let view = null;
let tarikAwal = null, tarikBagian = null;
const tarikK = {x: 0, y: 0, putar: 0}, tujuK = {x: 0, y: 0, putar: 0};
const tarikB = {x: 0, y: 0, putar: 0}, tujuB = {x: 0, y: 0, putar: 0};
const nolTarik = (a, b) => { a.x = 0; a.y = 0; a.putar = 0; if (b) { b.x = 0; b.y = 0; b.putar = 0; } };
const KEPALA_TARIK = ['kepala', 'pita'];
const BADAN_TARIK = ['wajah', 'hidung', 'bahu', 'kaki'];

const batas = (n, a, b) => Math.max(a, Math.min(b, n));
const bulat = (g, x, y, rx, ry, warna) => { g.beginPath(); g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, 7); g.fillStyle = warna; g.fill(); };
const bentuk = (g, isi, jalur, tebal = 2.4, garis = GARIS) => {
  g.beginPath(); jalur(); g.closePath();
  g.fillStyle = isi; g.fill();
  if (tebal) { g.strokeStyle = garis; g.lineWidth = tebal; g.stroke(); }
};
const goresan = (g, warna, tebal, jalur) => {
  g.beginPath(); jalur(); g.strokeStyle = warna; g.lineWidth = tebal; g.stroke();
};
const jalurKilau = (g, x, y, r) => {
  g.moveTo(x, y - r);
  g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r);
  g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r);
};
const jalurHati = (g, x, y, s) => {
  g.moveTo(x, y + 18 * s);
  g.bezierCurveTo(x - 30 * s, y - 4 * s, x - 13 * s, y - 28 * s, x, y - 9 * s);
  g.bezierCurveTo(x + 13 * s, y - 28 * s, x + 30 * s, y - 4 * s, x, y + 18 * s);
};
const tetes = (g, x, y, r) => {
  g.moveTo(x, y - r * 1.65);
  g.bezierCurveTo(x + r * 1.15, y - r * .2, x + r, y + r * .8, x, y + r);
  g.bezierCurveTo(x - r, y + r * .8, x - r * 1.15, y - r * .2, x, y - r * 1.65);
  g.closePath();
};

const tataDari = t => {
  const n = (v, b) => typeof v === 'number' && Number.isFinite(v) ? v : b;
  const o = t && typeof t === 'object' ? t : {};
  return {
    x: batas(n(o.x, 0), -50, 50),
    y: batas(n(o.y, 0), -50, 50),
    skala: batas(n(o.skala, 1), .5, 2),
  };
};

function hitungView(w, h, ex, ey, tata = null) {
  const t = tataDari(tata);
  const s = Math.max(.05, Math.min(w / 620, h / 840) * t.skala);
  return {s, ox: w / 2 + ex * w * .012 + t.x / 100 * w, oy: h * .5 - 182 * s - t.y / 100 * h, w, h};
}

export function kena(x, y, w, h, ex = 0, ey = 0) {
  const v = view || (Number.isFinite(w) && Number.isFinite(h) ? hitungView(w, h, ex, ey) : null);
  if (!v) return null;
  const lx = (x - v.ox) / v.s, ly = (y - v.oy) / v.s;
  for (const i of [0, 1]) {
    if (Math.abs(tanganKini[i * 2]) > 42 && Math.hypot(lx - tanganKini[i * 2], ly - tanganKini[i * 2 + 1]) < 34) return {zona: 'tangan', sisi: i ? 1 : -1};
  }
  if (Math.hypot(lx + 74, ly + 78) < 42) return {zona: 'pita'};
  if ((lx / 94) ** 2 + ((ly + 6) / 104) ** 2 < 1) {
    if (ly < -46) return {zona: 'kepala'};
    if (Math.abs(lx) < 15 && ly > 20 && ly < 44) return {zona: 'hidung'};
    if (Math.abs(lx) >= 26 && ly >= 22 && ly < 66) return {zona: 'pipi', sisi: Math.sign(lx)};
    return {zona: 'wajah'};
  }
  if (ly > 100 && ly < 258 && Math.abs(lx) < 64) return {zona: ly < 148 && Math.abs(lx) > 34 ? 'bahu' : 'jaga'};
  if (ly >= 300 && ly < 535 && Math.abs(lx) < 74) return {zona: 'kaki'};
  return null;
}
export const pegang = (hit, x, y) => {
  if (!hit) { pegangan = null; return; }
  const sama = pegangan && pegangan.zona === hit.zona && (pegangan.sisi ?? 0) === (hit.sisi ?? 0);
  const lx = view ? (x - view.ox) / view.s : x, ly = view ? (y - view.oy) / view.s : y;
  if (!sama) tarikAwal = {x: lx, y: ly};
  pegangan = {...hit, x, y};
  if (KEPALA_TARIK.includes(hit.zona) || BADAN_TARIK.includes(hit.zona)) {
    const kepala = KEPALA_TARIK.includes(hit.zona);
    tarikBagian = kepala ? 'kepala' : 'badan';
    const dx = batas((lx - tarikAwal.x) / 110, -1, 1), dy = batas((ly - tarikAwal.y) / 110, -1, 1);
    if (kepala) {
      tujuK.x = dx * 20; tujuK.y = dy * 14; tujuK.putar = dx * .3;
      nolTarik(tujuB);
    } else {
      tujuB.x = dx * 16; tujuB.y = dy * 8; tujuB.putar = dx * .12;
      nolTarik(tujuK);
    }
  } else {
    tarikBagian = null;
    nolTarik(tujuK, tujuB);
  }
};
export const lepas = () => { pegangan = null; tarikAwal = null; tarikBagian = null; nolTarik(tujuK, tujuB); };
export function hentikan() {
  pegangan = null;
  tarikAwal = null; tarikBagian = null;
  nolTarik(tarikK, tarikB); nolTarik(tujuK, tujuB);
  tangan = [...POSE.diam];
  tanganKini = [...POSE.diam];
  lalu = 0; moodLalu = ''; ganti = 0;
  view = null;
}

function latar(g, w, h, d, tenang) {
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#120b18'); bg.addColorStop(.55, '#1d1021'); bg.addColorStop(1, '#0c0711');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  const halo = g.createRadialGradient(w / 2, h * .4, 10, w / 2, h * .46, Math.max(w, h) * .56);
  halo.addColorStop(0, 'rgba(255,137,183,.2)'); halo.addColorStop(.5, 'rgba(154,52,96,.1)'); halo.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = halo; g.fillRect(0, 0, w, h);

  const nor = Math.min(w, h);
  g.save();
  g.lineWidth = 1.5;
  g.strokeStyle = 'rgba(255,143,199,.13)';
  g.beginPath(); g.ellipse(w / 2, h * .53, nor * .35, nor * .12, 0, 0, 7); g.stroke();
  g.strokeStyle = 'rgba(255,143,199,.07)';
  g.beginPath(); g.ellipse(w / 2, h * .53, nor * .43, nor * .155, 0, 0, 7); g.stroke();
  for (let i = 0; i < 24; i++) {
    const x = w * ((i * .379 + .07) % 1) + (tenang ? 0 : Math.sin(d * .35 + i) * w * .012);
    const dasar = h * ((i * .617 + .11) % 1);
    const y = ((dasar - (tenang ? 0 : d * .008 * (1 + i % 3))) % h + h) % h;
    const a = .1 + (i % 4) * .05;
    const r = 2 + (i % 5) * 1.3;
    g.globalAlpha = a;
    if (i % 3 === 0) { bentuk(g, '#ffd3e5', () => jalurKilau(g, x, y, r * 2.1), 0); }
    else bulat(g, x, y, r, r, i % 2 ? '#ff9ec4' : '#cdb4ff');
  }
  g.globalAlpha = 1;
  g.restore();
}

function pita(g, x, y, s, putar = 0, ekor = true, go = 0) {
  g.save(); g.translate(x, y); g.rotate(putar); g.scale(s, s);
  const gelap = '#5c162e';
  if (ekor) for (const k of [-1, 1]) {
    bentuk(g, AKSEN, () => {
      g.moveTo(k * 4, 4);
      g.quadraticCurveTo(k * 18, 18, k * 16 + go * .5, 40);
      g.lineTo(k * 9 + go * .35, 34); g.lineTo(k * 3, 40);
      g.quadraticCurveTo(k * 5, 20, 0, 7);
    }, 2, gelap);
    goresan(g, 'rgba(255,220,235,.22)', 1.6, () => { g.moveTo(k * 8, 12); g.quadraticCurveTo(k * 13, 22, k * 11 + go * .4, 32); });
  }
  for (const k of [-1, 1]) {
    const gr = g.createLinearGradient(0, -14, k * 34, 12);
    gr.addColorStop(0, AKSEN2); gr.addColorStop(.55, AKSEN); gr.addColorStop(1, '#7c1c38');
    bentuk(g, gr, () => {
      g.moveTo(0, 0);
      g.bezierCurveTo(k * 10, -20, k * 34, -19, k * 32, -2);
      g.bezierCurveTo(k * 34, 15, k * 12, 14, 0, 5);
    }, 2, gelap);
    goresan(g, 'rgba(255,225,238,.35)', 2, () => { g.moveTo(k * 8, -2); g.quadraticCurveTo(k * 17, -10, k * 26, -7); });
    goresan(g, 'rgba(255,160,190,.22)', 2, () => { g.moveTo(k * 8, 5); g.quadraticCurveTo(k * 16, 8, k * 23, 3); });
  }
  bentuk(g, AKSEN, () => g.ellipse(0, 2, 7.5, 8.5, 0, 0, 7), 2, gelap);
  bulat(g, -2, -1, 2.2, 2.2, 'rgba(255,232,242,.5)');
  g.restore();
}

function rambutBelakang(g, go) {
  const k = go * .9;
  const gr = g.createLinearGradient(0, -112, 0, 500);
  gr.addColorStop(0, '#21101d'); gr.addColorStop(.32, '#3d1732'); gr.addColorStop(.68, '#752340'); gr.addColorStop(1, '#b43a5b');
  bentuk(g, gr, () => {
    g.moveTo(0, -98);
    g.bezierCurveTo(54, -100, 94, -68, 98, -16);
    g.bezierCurveTo(101, 34, 108, 84, 116 + k * .3, 152);
    g.bezierCurveTo(124 + k * .5, 226, 136 + k * .8, 308, 128 + k, 388);
    g.quadraticCurveTo(140 + k, 430, 124 + k, 472);
    g.quadraticCurveTo(116 + k * .8, 434, 100 + k * .7, 492);
    g.quadraticCurveTo(86 + k * .5, 438, 66 + k * .4, 462);
    g.quadraticCurveTo(50 + k * .3, 424, 30, 444);
    g.lineTo(-30, 444);
    g.quadraticCurveTo(-50 + k * .3, 424, -66 + k * .4, 462);
    g.quadraticCurveTo(-86 + k * .5, 438, -100 + k * .7, 492);
    g.quadraticCurveTo(-116 + k * .8, 434, -124 + k, 472);
    g.quadraticCurveTo(-140 + k, 430, -128 + k, 388);
    g.bezierCurveTo(-136 + k * .8, 308, -124 + k * .5, 226, -116 + k * .3, 152);
    g.bezierCurveTo(-108, 84, -101, 34, -98, -16);
    g.bezierCurveTo(-94, -68, -54, -100, 0, -98);
  }, 2.6, '#180a15');
  const inner = g.createLinearGradient(0, 60, 0, 448);
  inner.addColorStop(0, 'rgba(20,8,18,0)'); inner.addColorStop(.5, 'rgba(20,8,18,.32)'); inner.addColorStop(1, 'rgba(20,8,18,.48)');
  bentuk(g, inner, () => {
    g.moveTo(-88, 20);
    g.bezierCurveTo(-104, 120, -112, 250, -104 + k * .6, 378);
    g.quadraticCurveTo(-84 + k * .5, 420, -52 + k * .4, 446);
    g.lineTo(52 + k * .4, 446);
    g.quadraticCurveTo(84 + k * .5, 420, 104 + k * .6, 378);
    g.bezierCurveTo(112, 250, 104, 120, 88, 20);
    g.closePath();
  }, 0);
  goresan(g, 'rgba(255,160,195,.14)', 4.5, () => { g.moveTo(-88, 72); g.bezierCurveTo(-106, 172, -92, 310, -116 + k, 430); });
  goresan(g, 'rgba(255,160,195,.14)', 4.5, () => { g.moveTo(88, 72); g.bezierCurveTo(106, 172, 92, 310, 116 + k, 430); });
  goresan(g, 'rgba(18,7,16,.35)', 3.5, () => { g.moveTo(-58, 96); g.bezierCurveTo(-74, 212, -62, 334, -80 + k * .7, 448); });
  goresan(g, 'rgba(18,7,16,.35)', 3.5, () => { g.moveTo(58, 96); g.bezierCurveTo(74, 212, 62, 334, 80 + k * .7, 448); });
  goresan(g, 'rgba(18,7,16,.3)', 3, () => { g.moveTo(-18, 110); g.bezierCurveTo(-24, 240, -16, 360, -22 + k * .5, 450); });
  goresan(g, 'rgba(18,7,16,.3)', 3, () => { g.moveTo(18, 110); g.bezierCurveTo(24, 240, 16, 360, 22 + k * .5, 450); });
  goresan(g, 'rgba(255,205,225,.18)', 6, () => { g.moveTo(-72, -76); g.quadraticCurveTo(-12, -104, 54, -84); });
  goresan(g, 'rgba(255,180,205,.12)', 3, () => { g.moveTo(92, 126); g.bezierCurveTo(104, 220, 96, 310, 110 + k * .8, 392); });
}

function kaki(g) {
  for (const s of [-1, 1]) {
    const kulit = g.createLinearGradient(0, 300, 0, 388);
    kulit.addColorStop(0, '#ffe7da'); kulit.addColorStop(1, '#f6c9bc');
    bentuk(g, kulit, () => {
      g.moveTo(s * 12, 298); g.lineTo(s * 35, 298);
      g.bezierCurveTo(s * 35, 328, s * 32, 358, s * 31, 386);
      g.bezierCurveTo(s * 30, 412, s * 29, 440, s * 26, 470);
      g.lineTo(s * 12, 470);
      g.bezierCurveTo(s * 11, 440, s * 9, 412, s * 9, 386);
      g.bezierCurveTo(s * 8, 358, s * 10, 328, s * 12, 298);
    }, 2, TEPI);
    goresan(g, 'rgba(255,255,255,.28)', 4, () => { g.moveTo(s * 21, 306); g.quadraticCurveTo(s * 19, 338, s * 17, 372); });
    goresan(g, 'rgba(190,110,120,.22)', 3, () => { g.moveTo(s * 30, 312); g.quadraticCurveTo(s * 29, 344, s * 27, 376); });

    goresan(g, '#3a1c34', 3, () => { g.moveTo(s * 14, 344); g.lineTo(s * 14, 378); });
    bulat(g, s * 14, 366, 3, 3.6, '#f0cf9a');

    const stok = g.createLinearGradient(0, 376, 0, 514);
    stok.addColorStop(0, '#321b33'); stok.addColorStop(.45, '#1c1021'); stok.addColorStop(1, '#110a15');
    bentuk(g, stok, () => {
      g.moveTo(s * 9, 380); g.quadraticCurveTo(s * 21, 372, s * 32, 380);
      g.bezierCurveTo(s * 31, 412, s * 29, 442, s * 26, 468);
      g.bezierCurveTo(s * 25, 488, s * 23, 504, s * 22, 518);
      g.lineTo(s * 10, 518);
      g.bezierCurveTo(s * 10, 502, s * 8, 486, s * 8, 468);
      g.bezierCurveTo(s * 8, 442, s * 9, 410, s * 9, 380);
    }, 2, '#0e0812');
    goresan(g, AKSEN, 4.6, () => { g.moveTo(s * 9, 382); g.quadraticCurveTo(s * 21, 374, s * 32, 382); });
    goresan(g, AKSEN2, 1.6, () => { g.moveTo(s * 10, 387); g.quadraticCurveTo(s * 21, 379, s * 31, 387); });
    for (let i = 0; i < 3; i++) bulat(g, s * (14 + i * 4.5), 378 - (i === 1 ? 2 : 0), 2.2, 2.2, '#f9e8ec');
    goresan(g, 'rgba(255,255,255,.09)', 4, () => { g.moveTo(s * 18, 398); g.bezierCurveTo(s * 17, 430, s * 15, 468, s * 14, 506); });
    goresan(g, 'rgba(0,0,0,.35)', 3.2, () => { g.moveTo(s * 28, 394); g.bezierCurveTo(s * 26, 430, s * 24, 470, s * 21, 510); });

    const boot = g.createLinearGradient(0, 498, 0, 550);
    boot.addColorStop(0, '#3d2037'); boot.addColorStop(.5, '#241427'); boot.addColorStop(1, '#130b17');
    bentuk(g, boot, () => {
      g.moveTo(s * 9, 500); g.lineTo(s * 24, 500);
      g.bezierCurveTo(s * 26, 516, s * 28, 528, s * 35, 534);
      g.bezierCurveTo(s * 43, 537, s * 46, 542, s * 44, 548);
      g.lineTo(s * 12, 548);
      g.bezierCurveTo(s * 8, 538, s * 8, 520, s * 9, 500);
    }, 2.2, '#0e0812');
    goresan(g, AKSEN, 3.6, () => { g.moveTo(s * 9, 506); g.quadraticCurveTo(s * 16, 510, s * 24, 506); });
    goresan(g, '#0c0710', 2.6, () => { g.moveTo(s * 12, 548); g.lineTo(s * 44, 548); });
    bulat(g, s * 22, 516, 3.4, 3.4, '#f0cf9a');
    bulat(g, s * 21, 515, 1.4, 1.4, '#fff4d6');
    goresan(g, 'rgba(255,225,235,.28)', 2.4, () => { g.moveTo(s * 34, 537); g.quadraticCurveTo(s * 39, 540, s * 40, 544); });
  }
}

function rok(g, go) {
  const sway = go * .32;
  bentuk(g, '#f7e5ea', () => {
    g.moveTo(-78 + sway * .5, 326);
    g.lineTo(78 + sway * .5, 326);
    g.lineTo(84 + sway * .6, 340);
    for (let i = 0; i < 7; i++) {
      const x = 84 + sway * .6 - i * 24;
      g.quadraticCurveTo(x - 12, 358 + (i % 2) * 2, x - 24, 340);
    }
    g.closePath();
  }, 1.6, '#c9a3b2');
  for (let i = -3; i <= 3; i++) goresan(g, 'rgba(190,140,160,.35)', 1.4, () => { g.moveTo(i * 10, 332); g.lineTo(i * 14 + sway * .5, 350); });

  const gr = g.createLinearGradient(0, 232, 0, 352);
  gr.addColorStop(0, '#3a1d3a'); gr.addColorStop(.5, '#28152d'); gr.addColorStop(1, '#170d1c');
  const jalur = () => {
    g.moveTo(-27, 234); g.lineTo(27, 234);
    g.bezierCurveTo(38, 268, 66, 312, 90 + sway, 340);
    g.quadraticCurveTo(46 + sway, 351, 0 + sway, 346);
    g.quadraticCurveTo(-46 + sway, 351, -90 + sway, 340);
    g.bezierCurveTo(-66, 312, -38, 268, -27, 234);
  };
  bentuk(g, gr, jalur, 2.3, '#140b17');
  g.save(); g.beginPath(); jalur(); g.clip();
  for (let i = -5; i <= 5; i++) {
    const xt = i * 5, xb = i * 16 + sway;
    goresan(g, i % 2 ? 'rgba(255,220,235,.08)' : 'rgba(0,0,0,.28)', i % 2 ? 5 : 2.2, () => {
      g.moveTo(xt, 236); g.quadraticCurveTo(xt * 1.7, 292, xb, 350);
    });
  }
  const sheen = g.createLinearGradient(-70, 250, 48, 344);
  sheen.addColorStop(0, 'rgba(255,170,205,.16)'); sheen.addColorStop(.4, 'rgba(255,170,205,0)');
  g.fillStyle = sheen; g.fillRect(-95, 232, 190, 122);
  goresan(g, AKSEN, 4.4, () => { g.moveTo(-90 + sway, 337); g.quadraticCurveTo(0 + sway, 351, 90 + sway, 337); });
  goresan(g, AKSEN2, 1.5, () => { g.moveTo(-88 + sway, 331); g.quadraticCurveTo(0 + sway, 345, 88 + sway, 331); });
  goresan(g, 'rgba(240,207,154,.55)', 1.3, () => { g.moveTo(-86 + sway, 343); g.quadraticCurveTo(0 + sway, 357, 86 + sway, 343); });
  g.restore();
  goresan(g, 'rgba(0,0,0,.35)', 2.4, () => { g.moveTo(-88 + sway, 343); g.quadraticCurveTo(0 + sway, 357, 88 + sway, 343); });
}

function badan(g, nafas, go) {
  rok(g, go);
  const kulit = g.createLinearGradient(0, 62, 0, 132);
  kulit.addColorStop(0, '#f5cdbf'); kulit.addColorStop(.35, '#ffe7dc'); kulit.addColorStop(1, '#fbd7ca');
  bentuk(g, kulit, () => {
    g.moveTo(-11, 64); g.lineTo(11, 64);
    g.quadraticCurveTo(12, 96, 15, 120 + nafas);
    g.lineTo(-15, 120 + nafas);
    g.quadraticCurveTo(-12, 96, -11, 64);
  }, 2, TEPI);
  goresan(g, 'rgba(180,100,110,.32)', 3, () => { g.moveTo(-8, 78); g.quadraticCurveTo(0, 86, 8, 78); });
  for (const s of [-1, 1]) goresan(g, 'rgba(180,105,115,.38)', 1.8, () => { g.moveTo(s * 3, 122 + nafas); g.quadraticCurveTo(s * 12, 121 + nafas, s * 22, 127 + nafas); });

  const gr = g.createLinearGradient(-48, 120, 48, 246);
  gr.addColorStop(0, '#4b2945'); gr.addColorStop(.42, BLUS); gr.addColorStop(1, '#1b0e1e');
  bentuk(g, gr, () => {
    g.moveTo(-14, 116 + nafas);
    g.quadraticCurveTo(-30, 120 + nafas, -41, 136 + nafas * .4);
    g.bezierCurveTo(-45, 160, -36, 184, -30, 206);
    g.bezierCurveTo(-26, 220, -26, 230, -28, 240);
    g.quadraticCurveTo(0, 247, 28, 240);
    g.bezierCurveTo(26, 230, 26, 220, 30, 206);
    g.bezierCurveTo(36, 184, 45, 160, 41, 136 + nafas * .4);
    g.quadraticCurveTo(30, 120 + nafas, 14, 116 + nafas);
    g.closePath();
  }, 2.3, '#180c19');

  const krem = g.createLinearGradient(0, 122, 0, 244);
  krem.addColorStop(0, '#fff7f3'); krem.addColorStop(.5, '#f7e2e5'); krem.addColorStop(1, '#e6c7cf');
  bentuk(g, krem, () => {
    g.moveTo(-12, 118 + nafas);
    g.quadraticCurveTo(-21, 128, -23, 148 + nafas * .3);
    g.bezierCurveTo(-25, 166, -21, 184, -18, 204);
    g.bezierCurveTo(-16, 220, -15, 230, -14, 240);
    g.quadraticCurveTo(0, 244, 14, 240);
    g.bezierCurveTo(15, 230, 16, 220, 18, 204);
    g.bezierCurveTo(21, 184, 25, 166, 23, 148 + nafas * .3);
    g.quadraticCurveTo(21, 128, 12, 118 + nafas);
    g.closePath();
  }, 1.7, '#c58d9b');
  goresan(g, 'rgba(255,255,255,.55)', 2.2, () => { g.moveTo(-15, 164 + nafas); g.quadraticCurveTo(-8, 157 + nafas, 0, 160 + nafas); g.quadraticCurveTo(8, 157 + nafas, 15, 164 + nafas); });
  goresan(g, 'rgba(155,85,105,.3)', 2, () => { g.moveTo(-19, 176 + nafas); g.quadraticCurveTo(-10, 185 + nafas, 0, 180 + nafas); g.quadraticCurveTo(10, 185 + nafas, 19, 176 + nafas); });
  goresan(g, 'rgba(140,80,100,.28)', 1.5, () => { g.moveTo(0, 145); g.lineTo(0, 238); });
  for (const y of [186, 208, 226]) { bulat(g, 0, y, 2.6, 2.6, '#f0cf9a'); bulat(g, -0.8, y - .8, .9, .9, '#fff5d8'); }

  for (const s of [-1, 1]) {
    const lap = g.createLinearGradient(s * 8, 120, s * 30, 190);
    lap.addColorStop(0, '#5a3050'); lap.addColorStop(1, '#2a142a');
    bentuk(g, lap, () => {
      g.moveTo(s * 12, 117 + nafas);
      g.quadraticCurveTo(s * 26, 124 + nafas, s * 34, 142 + nafas * .5);
      g.quadraticCurveTo(s * 25, 164, s * 14, 188);
      g.quadraticCurveTo(s * 13, 152, s * 8, 124 + nafas);
      g.closePath();
    }, 1.7, '#170b18');
    goresan(g, 'rgba(240,207,154,.55)', 1.5, () => { g.moveTo(s * 14, 124 + nafas); g.quadraticCurveTo(s * 27, 131 + nafas, s * 32, 143 + nafas * .5); });
  }
  for (const s of [-1, 1]) {
    bentuk(g, '#fff6f2', () => {
      g.moveTo(s * 4, 112 + nafas);
      g.quadraticCurveTo(s * 18, 115 + nafas, s * 25, 131 + nafas * .5);
      g.lineTo(s * 12, 143 + nafas * .5);
      g.quadraticCurveTo(s * 7, 127 + nafas, s * 2, 118 + nafas);
      g.closePath();
    }, 1.8, '#c9a9b5');
    goresan(g, 'rgba(140,80,100,.25)', 1.4, () => { g.moveTo(s * 9, 123 + nafas); g.quadraticCurveTo(s * 15, 127 + nafas, s * 21, 130 + nafas * .5); });
  }

  bentuk(g, '#24131f', () => {
    g.moveTo(-11.5, 94); g.quadraticCurveTo(0, 98, 11.5, 94); g.lineTo(11.5, 103); g.quadraticCurveTo(0, 107, -11.5, 103); g.closePath();
  }, 1.6, '#120a15');
  goresan(g, AKSEN, 2.2, () => { g.moveTo(-11, 98); g.quadraticCurveTo(0, 102, 11, 98); });
  bentuk(g, '#f0cf9a', () => { g.moveTo(0, 101); g.lineTo(4, 106); g.lineTo(0, 111); g.lineTo(-4, 106); g.closePath(); }, 1.2, '#8a6a36');

  pita(g, 0, 138 + nafas, .72, 0, true, go);
  bentuk(g, '#f0cf9a', () => { g.moveTo(0, 133 + nafas); g.lineTo(5, 139 + nafas); g.lineTo(0, 145 + nafas); g.lineTo(-5, 139 + nafas); g.closePath(); }, 1.4, '#8a6a36');
  bulat(g, -1, 138 + nafas, 1.4, 1.4, '#fff7dc');

  const belt = g.createLinearGradient(0, 226, 0, 246);
  belt.addColorStop(0, '#5b2e24'); belt.addColorStop(.5, '#2e141f'); belt.addColorStop(1, '#180c14');
  bentuk(g, belt, () => {
    g.moveTo(-28, 226); g.quadraticCurveTo(0, 231, 28, 226);
    g.lineTo(29, 240); g.quadraticCurveTo(0, 246, -29, 240); g.closePath();
  }, 2, '#130a12');
  goresan(g, 'rgba(255,235,240,.22)', 1.6, () => { g.moveTo(-24, 231); g.quadraticCurveTo(0, 235, 24, 231); });
  bentuk(g, '#f0cf9a', () => { g.moveTo(-8, 231); g.lineTo(8, 231); g.lineTo(8, 241); g.lineTo(-8, 241); g.closePath(); }, 1.6, '#8a6a36');
  bentuk(g, '#2a1422', () => { g.moveTo(-4, 234); g.lineTo(4, 234); g.lineTo(4, 238); g.lineTo(-4, 238); g.closePath(); }, 0);
  for (const y of [198, 214, 228]) { bulat(g, -22, y, 2.4, 2.4, '#f0cf9a'); bulat(g, -22.7, y - .7, .8, .8, '#fff5d8'); }
}

function sendi(sx, sy, hx, hy, sisi) {
  const L1 = 92, L2 = 94;
  let dx = hx - sx, dy = hy - sy, d = Math.hypot(dx, dy) || 1;
  const d2 = Math.max(Math.abs(L1 - L2) + 1, Math.min(L1 + L2 - 1, d));
  const ux = dx / d, uy = dy / d;
  const wx = sx + ux * d2, wy = sy + uy * d2;
  const a = (L1 * L1 - L2 * L2 + d2 * d2) / (2 * d2);
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const mx = sx + ux * a, my = sy + uy * a;
  const px = -uy, py = ux;
  const ax = mx + px * h, ay = my + py * h, bx = mx - px * h, by = my - py * h;
  const pilihA = ax * sisi > bx * sisi || (Math.abs(ax - bx) < 1 && ay > by);
  return {ex: pilihA ? ax : bx, ey: pilihA ? ay : by, wx, wy, ux, uy};
}

function lengan(g, sisi, tx, ty, nafas, isyarat, tenang, d) {
  const sx = sisi * 40, sy = 140 + nafas * .25;
  const {ex, ey, wx, wy, ux, uy} = sendi(sx, sy, tx, ty, sisi);
  const gelap = '#180c19';

  goresan(g, gelap, 23, () => { g.moveTo(sx, sy); g.lineTo(ex, ey); });
  goresan(g, BLUS2, 18.5, () => { g.moveTo(sx, sy); g.lineTo(ex, ey); });
  goresan(g, 'rgba(255,215,235,.1)', 4, () => {
    g.moveTo(sx - sisi * 5, sy + 8); g.quadraticCurveTo((sx + ex) / 2 - sisi * 6, (sy + ey) / 2, ex - sisi * 4, ey - 8);
  });
  goresan(g, gelap, 18, () => { g.moveTo(ex, ey); g.lineTo(wx, wy); });
  goresan(g, '#2f1730', 13.5, () => { g.moveTo(ex, ey); g.lineTo(wx, wy); });
  goresan(g, 'rgba(255,210,230,.08)', 3, () => {
    g.moveTo((ex + wx) / 2 - 4, (ey + wy) / 2 + 2); g.lineTo(wx - 8, wy - 4);
  });

  const sgr = g.createLinearGradient(sx - 18, sy - 16, sx + 18, sy + 20);
  sgr.addColorStop(0, '#5a3050'); sgr.addColorStop(.55, BLUS); sgr.addColorStop(1, '#29142a');
  bentuk(g, sgr, () => g.ellipse(sx - sisi * 2, sy + 3, 16.5, 19.5, sisi * .16, 0, 7), 2.3, gelap);
  goresan(g, 'rgba(255,225,240,.16)', 2.2, () => {
    g.moveTo(sx - sisi * 12, sy - 8); g.quadraticCurveTo(sx - sisi * 3, sy - 17, sx + sisi * 8, sy - 13);
  });
  goresan(g, 'rgba(240,207,154,.45)', 1.4, () => {
    g.moveTo(sx - sisi * 13, sy + 15); g.quadraticCurveTo(sx - sisi * 4, sy + 20, sx + sisi * 9, sy + 15);
  });

  const cx = wx - ux * 11, cy = wy - uy * 11, nx = -uy, ny = ux;
  goresan(g, gelap, 18.5, () => { g.moveTo(cx - nx * 7.5, cy - ny * 7.5); g.lineTo(cx + nx * 7.5, cy + ny * 7.5); });
  goresan(g, '#fff4ef', 14.5, () => { g.moveTo(cx - nx * 6.6, cy - ny * 6.6); g.lineTo(cx + nx * 6.6, cy + ny * 6.6); });
  goresan(g, AKSEN, 2.4, () => { g.moveTo(cx - nx * 4.8, cy - ny * 4.8); g.lineTo(cx + nx * 4.8, cy + ny * 4.8); });
  goresan(g, AKSEN2, 1.1, () => { g.moveTo(cx - nx * 2.6, cy - ny * 2.6); g.lineTo(cx + nx * 2.6, cy + ny * 2.6); });

  const hx = wx + ux * 9, hy = wy + uy * 9, ang = Math.atan2(uy, ux);
  g.save(); g.translate(hx, hy); g.rotate(ang);
  if (isyarat === 'jempol') {
    bentuk(g, KULIT, () => g.ellipse(0, 1, 10, 9, 0, 0, 7), 1.9, TEPI);
    bentuk(g, KULIT, () => {
      g.moveTo(-5, -4); g.quadraticCurveTo(-8, -13, -5, -21);
      g.quadraticCurveTo(-2, -26, 2, -22); g.quadraticCurveTo(5, -16, 5, -5); g.closePath();
    }, 1.8, TEPI);
    goresan(g, 'rgba(150,85,95,.38)', 1.3, () => { g.moveTo(1, -1); g.lineTo(8, -1); g.moveTo(1, 3); g.lineTo(7, 3); g.moveTo(-4, 6); g.lineTo(3, 7); });
    goresan(g, 'rgba(255,255,255,.25)', 1.2, () => { g.moveTo(-3, -13); g.lineTo(-2, -19); });
  } else if (isyarat === 'peace') {
    bentuk(g, KULIT, () => g.ellipse(0, 1, 10.5, 8.5, 0, 0, 7), 1.9, TEPI);
    for (const k of [-1, 1]) {
      g.save(); g.rotate(k * .24);
      bentuk(g, KULIT, () => {
        g.moveTo(3, -4.2); g.lineTo(17, -4.6); g.quadraticCurveTo(23, -3.8, 22, -.5);
        g.quadraticCurveTo(23, 2.6, 17, 3); g.lineTo(3, 3.6); g.closePath();
      }, 1.8, TEPI);
      g.restore();
    }
    bentuk(g, KULIT, () => g.ellipse(1, 5.5, 6.5, 3.4, 0, 0, 7), 1.6, TEPI);
    goresan(g, 'rgba(150,85,95,.35)', 1.3, () => { g.moveTo(-4, 1); g.quadraticCurveTo(0, 4, 4, 1); });
  } else if (isyarat === 'hati') {
    bentuk(g, '#ff7da8', () => {
      g.moveTo(0, 5); g.bezierCurveTo(-17, -8, -8, -21, 0, -11);
      g.bezierCurveTo(8, -21, 17, -8, 0, 5); g.closePath();
    }, 1.8, TEPI);
    goresan(g, 'rgba(255,255,255,.45)', 1.5, () => { g.moveTo(-6, -8); g.quadraticCurveTo(-2, -13, 2, -11); });
  } else if (isyarat === 'buka') {
    bentuk(g, KULIT, () => g.ellipse(0, 0, 10, 9, 0, 0, 7), 1.8, TEPI);
    for (const [dy, panjang] of [[-6, 18], [-2, 22], [2, 22], [6, 18]]) {
      bentuk(g, KULIT, () => g.roundRect(5, dy - 2.2, panjang, 4.4, 2.2), 1.5, TEPI);
    }
  } else if (isyarat === 'tunjuk') {
    bentuk(g, KULIT, () => g.ellipse(0, 1, 10, 8.5, 0, 0, 7), 1.9, TEPI);
    bentuk(g, KULIT, () => g.roundRect(5, -3.2, 24, 6.4, 3.2), 1.7, TEPI);
    bentuk(g, KULIT, () => g.ellipse(-1, -6, 5, 3, -.5, 0, 7), 1.6, TEPI);
  } else {
    bentuk(g, KULIT, () => {
      g.moveTo(-8, -7);
      g.bezierCurveTo(-2, -10, 8, -9, 13, -5);
      g.bezierCurveTo(17, -2, 18, 4, 14, 7.5);
      g.bezierCurveTo(9, 11, 0, 10, -7, 7);
      g.closePath();
    }, 1.9, TEPI);
    bentuk(g, '#ffe9df', () => g.ellipse(-1, -7, 5.2, 3.3, -.45, 0, 7), 1.7, TEPI);
    goresan(g, 'rgba(160,90,100,.4)', 1.3, () => { g.moveTo(8, -3); g.quadraticCurveTo(11, -1, 9, 2); });
    goresan(g, 'rgba(160,90,100,.32)', 1.2, () => { g.moveTo(6, 3); g.lineTo(12, 4); g.moveTo(5, 6); g.lineTo(10, 7); });
    goresan(g, 'rgba(255,255,255,.28)', 1.3, () => { g.moveTo(1, -6); g.quadraticCurveTo(8, -6, 12, -2); });
  }
  g.restore();
  return {ex, ey, hx, hy};
}

function mulutnya(g, jenis, x, y, buka, d, tenang) {
  const gelap = '#5a2035';
  if (buka > .06) {
    const wM = jenis === 'lebar' ? 14 : jenis === 'o' ? 8.5 : 11.5;
    const hM = 3.5 + buka * 14;
    const rongga = () => g.ellipse(x, y + 2, wM + buka * 2.4, hM, 0, 0, 7);
    bentuk(g, '#7c2846', rongga, 0);
    g.save(); g.beginPath(); g.ellipse(x, y + 2, wM + buka * 2.4, hM, 0, 0, 7); g.clip();
    bentuk(g, '#fff7f4', () => {
      g.moveTo(x - wM, y + 2 - hM + 2); g.quadraticCurveTo(x, y + 3 - hM + 5, x + wM, y + 2 - hM + 2);
      g.lineTo(x + wM, y + 2 - hM); g.lineTo(x - wM, y + 2 - hM); g.closePath();
    }, 0);
    bulat(g, x, y + 2 + hM * .55, wM * .62, Math.max(1.4, hM * .34), '#ff8fa9');
    g.restore();
    goresan(g, '#4d182d', 2.2, rongga);
    return;
  }
  const garis = (jalur, tebal = 3.4) => goresan(g, gelap, tebal, jalur);
  switch (jenis) {
    case 'kecil': garis(() => { g.moveTo(x - 5, y + 2); g.quadraticCurveTo(x, y + 6.5, x + 5, y + 2); }); return;
    case 'datar': garis(() => { g.moveTo(x - 7.5, y + 2.5); g.lineTo(x + 7.5, y + 2.5); }); return;
    case 'sedih': garis(() => { g.moveTo(x - 10, y + 8); g.quadraticCurveTo(x, y - 4, x + 10, y + 8); }); return;
    case 'manyun':
      garis(() => { g.moveTo(x - 8, y + 4); g.quadraticCurveTo(x - 3.5, y - 2.5, x, y + 3); g.quadraticCurveTo(x + 3.5, y - 2.5, x + 8, y + 4); });
      return;
    case 'kucing':
      garis(() => { g.moveTo(x - 12, y); g.quadraticCurveTo(x - 6, y + 9, x, y + 1); g.quadraticCurveTo(x + 6, y + 9, x + 12, y); });
      return;
    case 'gelombang':
      garis(() => {
        g.moveTo(x - 14, y + 3);
        for (let i = 1; i <= 4; i++) g.quadraticCurveTo(x - 17.5 + i * 7, y + (i % 2 ? -3 : 10), x - 14 + i * 7, y + 3);
      });
      return;
    case 'cium':
      garis(() => { g.moveTo(x - 3, y - 4); g.quadraticCurveTo(x + 8, y - 1, x - 1, y + 3); g.quadraticCurveTo(x + 8, y + 7, x - 3, y + 11); });
      return;
    case 'melet':
      bentuk(g, '#ff7f9c', () => { g.moveTo(x - 2, y + 3); g.quadraticCurveTo(x + 1, y + 19, x + 8, y + 17); g.quadraticCurveTo(x + 14, y + 13, x + 11, y + 2); }, 1.8, '#8c3550');
      garis(() => { g.moveTo(x - 12, y); g.quadraticCurveTo(x, y + 8, x + 13, y); });
      return;
    case 'nangis':
    case 'teriak': {
      const tinggi = 13 + (tenang ? 0 : Math.sin(d * 10) * 2.6) + (jenis === 'teriak' ? 2.5 : 0);
      bentuk(g, '#7c2846', () => {
        g.moveTo(x - 14, y + tinggi); g.quadraticCurveTo(x - 8, y - 8, x, y - 5);
        g.quadraticCurveTo(x + 8, y - 8, x + 14, y + tinggi); g.quadraticCurveTo(x, y + tinggi - 5, x - 14, y + tinggi);
      }, 2.3, '#4d182d');
      bulat(g, x, y + tinggi - 4.5, 6.2, 3.1, '#ff93ad');
      bentuk(g, '#fff7f4', () => { g.moveTo(x - 9, y - 2); g.quadraticCurveTo(x, y - 1, x + 9, y - 2); g.lineTo(x + 8, y + 1); g.quadraticCurveTo(x, y + 2, x - 8, y + 1); g.closePath(); }, 0);
      return;
    }
    case 'ngiler': {
      const turun = 7 + (tenang ? 4 : Math.abs(Math.sin(d * 2)) * 7);
      bentuk(g, '#9fd8ff', () => {
        g.moveTo(x + 5, y + 7); g.quadraticCurveTo(x + 6, y + 7 + turun, x + 11, y + 8 + turun);
        g.quadraticCurveTo(x + 15, y + 5 + turun, x + 12, y + 3);
      }, 1.4, '#5b9ac4');
      garis(() => { g.moveTo(x - 11, y); g.quadraticCurveTo(x, y + 8, x + 12, y); });
      return;
    }
    case 'o':
      bentuk(g, '#7c2846', () => g.ellipse(x, y + 3, 6.4, 8, 0, 0, 7), 2.2, '#4d182d');
      bulat(g, x, y + 5.5, 3.2, 2, '#ff93ad');
      return;
    case 'nguap': {
      const besar = 21 + (tenang ? 0 : Math.sin(d * 7) * 3.5);
      bentuk(g, '#7c2846', () => {
        g.moveTo(x - 15, y - 2); g.quadraticCurveTo(x, y + 2, x + 15, y - 2);
        g.quadraticCurveTo(x + 10, y + besar, x, y + besar); g.quadraticCurveTo(x - 10, y + besar, x - 15, y - 2);
      }, 2.2, '#4d182d');
      bulat(g, x, y + besar - 5, 6, 3, '#ff93ad');
      return;
    }
    case 'lebar':
      garis(() => { g.moveTo(x - 15, y - 1); g.quadraticCurveTo(x, y + 12, x + 15, y - 1); });
      goresan(g, 'rgba(255,255,255,.28)', 1.6, () => { g.moveTo(x - 7, y + 6); g.quadraticCurveTo(x, y + 9, x + 7, y + 6); });
      return;
    default:
      garis(() => { g.moveTo(x - 10, y); g.quadraticCurveTo(x, y + 9, x + 10, y); });
  }
}

function satuMata(g, jenis, x, y, ex, ey, s, d, tenang, rona) {
  const gelap = '#2a1424';
  if (jenis === 'senang') {
    goresan(g, gelap, 4.4, () => { g.moveTo(x - s * 14, y + 5); g.quadraticCurveTo(x, y - 14, x + s * 14, y + 5); });
    goresan(g, gelap, 2.4, () => { g.moveTo(x + s * 15, y + 5); g.lineTo(x + s * 21, y); });
    goresan(g, gelap, 1.9, () => { g.moveTo(x + s * 10, y + 1); g.lineTo(x + s * 16, y - 4); });
    return;
  }
  if (jenis === 'tutup') {
    goresan(g, gelap, 4.2, () => { g.moveTo(x - s * 14, y + 2); g.quadraticCurveTo(x, y + 12, x + s * 14, y + 2); });
    for (let i = 0; i < 3; i++) goresan(g, gelap, 1.7, () => {
      g.moveTo(x + s * (9 + i * 2), y + 5 + i * 1.9); g.lineTo(x + s * (15 + i * 2), y + 2 + i * 1.9);
    });
    return;
  }
  if (jenis === 'garis') { goresan(g, gelap, 4.6, () => { g.moveTo(x - s * 14, y + 2); g.lineTo(x + s * 14, y + 2); }); return; }
  if (jenis === 'pusing') {
    goresan(g, gelap, 3, () => {
      for (let a = 0; a < 15; a += .25) {
        const r = a * 1.15, p = a + (tenang ? 0 : d * 8 * s);
        if (a) g.lineTo(x + Math.cos(p) * r, y + Math.sin(p) * r); else g.moveTo(x, y);
      }
    });
    return;
  }
  if (jenis === 'nangis') {
    for (const k of [-1, 1]) bentuk(g, 'rgba(155,214,255,.82)', () => {
      g.moveTo(x + k * 7, y + 3);
      g.quadraticCurveTo(x + k * 11 + (tenang ? 0 : Math.sin(d * 9) * 2.2), y + 30, x + k * 9, y + 58);
      g.lineTo(x + k * 2, y + 58);
      g.quadraticCurveTo(x + k * 4 + (tenang ? 0 : Math.sin(d * 9 + 2) * 2.2), y + 30, x + k * 2, y + 3);
    }, 1.2, 'rgba(100,168,222,.65)');
    goresan(g, gelap, 4.8, () => { g.moveTo(x - s * 14, y + 5); g.quadraticCurveTo(x, y - 11, x + s * 14, y + 5); });
    return;
  }
  if (jenis === 'gembira') {
    goresan(g, gelap, 5, () => { g.moveTo(x + s * 13, y - 11); g.lineTo(x - s * 11, y); g.lineTo(x + s * 13, y + 11); });
    goresan(g, gelap, 2.2, () => { g.moveTo(x + s * 13, y - 11); g.lineTo(x + s * 19, y - 15); });
    return;
  }
  if (jenis === 'hati') {
    const sc = .95 + (tenang ? 0 : Math.sin(d * 7) * .04);
    const gr = g.createLinearGradient(x, y - 20, x, y + 22);
    gr.addColorStop(0, '#ff7f9d'); gr.addColorStop(1, '#d62c5a');
    bentuk(g, gr, () => jalurHati(g, x, y + 1, sc), 2.4, '#5c1429');
    bulat(g, x - 7, y - 6, 3.6, 4.5, 'rgba(255,255,255,.75)');
    bulat(g, x + 6, y + 6, 2, 2, 'rgba(255,255,255,.55)');
    return;
  }
  if (jenis === 'kaget') {
    const putih = () => g.ellipse(x, y, 17.5, 21.5, 0, 0, 7);
    bentuk(g, '#fffaf8', putih, 2.4, '#5a3344');
    g.save(); g.beginPath(); putih(); g.clip();
    const px = x + ex * 6 + (tenang ? 0 : Math.sin(d * 30) * 1.2), py = y + 1 + ey * 4;
    const gr = g.createLinearGradient(0, py - 14, 0, py + 14);
    gr.addColorStop(0, '#451022'); gr.addColorStop(.6, '#a82a4e'); gr.addColorStop(1, '#ff8aa1');
    bulat(g, px, py, 8.4, 10.8, gr);
    bulat(g, px, py, 3.6, 4.9, '#240812');
    bulat(g, px - 2.7, py - 4.4, 2.7, 3.2, '#fff');
    bulat(g, px + 3.5, py + 4.4, 1.6, 1.6, '#fff');
    g.restore();
    goresan(g, gelap, 4, () => { g.moveTo(x - s * 16, y - 8); g.quadraticCurveTo(x, y - 26, x + s * 16, y - 8); });
    goresan(g, gelap, 2.4, () => { g.moveTo(x + s * 16, y - 9); g.lineTo(x + s * 22, y - 14); });
    return;
  }

  const putih = () => {
    g.moveTo(x - s * 14, y + 1);
    g.bezierCurveTo(x - s * 11, y - 12, x + s * 1, y - 17, x + s * 10, y - 14);
    g.bezierCurveTo(x + s * 17, y - 11, x + s * 17, y - 2, x + s * 15, y + 4);
    g.bezierCurveTo(x + s * 11, y + 14, x - s * 2, y + 16, x - s * 11, y + 10);
    g.bezierCurveTo(x - s * 15, y + 8, x - s * 16, y + 4, x - s * 14, y + 1);
  };
  bentuk(g, '#fffaf8', putih, 1.8, '#5a3344');
  g.save();
  g.beginPath(); putih(); g.clip();
  const px = x + ex * 4.2, py = y + 1 + ey * 3.2;
  const gr = g.createLinearGradient(0, py - 15, 0, py + 16);
  gr.addColorStop(0, '#3b0e21'); gr.addColorStop(.36, '#8e2547'); gr.addColorStop(.7, '#e25e82'); gr.addColorStop(1, '#ffc2d1');
  bentuk(g, gr, () => g.ellipse(px, py, 10.8, 13.6, 0, 0, 7), 1.4, '#4a1227');
  goresan(g, 'rgba(255,175,200,.38)', 1.3, () => g.ellipse(px, py + 1, 7.2, 9.4, 0, 0, 7));
  bentuk(g, '#230812', () => g.ellipse(px, py - .5, 4.4, 6.2, 0, 0, 7), 0);
  const shade = g.createLinearGradient(0, py - 15, 0, py + 2);
  shade.addColorStop(0, 'rgba(35,8,20,.5)'); shade.addColorStop(1, 'rgba(35,8,20,0)');
  g.fillStyle = shade; g.fillRect(px - 13, py - 16, 26, 18);
  bulat(g, px, py + 9.4, 6.6, 2.9, 'rgba(255,205,218,.48)');
  if (jenis === 'bintang') {
    const r = 7.2 + (tenang ? 0 : Math.sin(d * 8) * 1.1);
    bentuk(g, '#fff', () => jalurKilau(g, px - 3.6, py - 4, r), 0);
    bentuk(g, '#fff', () => jalurKilau(g, px + 5, py + 6, r * .5), 0);
  } else if (jenis === 'berkaca') {
    bulat(g, px - 4, py - 5.6, 3.9, 4.6, '#fff');
    bulat(g, px + 4.2, py - 6.2, 2.2, 2.6, '#fff');
    bulat(g, px + 4, py + 6, 1.9, 2, '#fff');
    bulat(g, px + (tenang ? 0 : Math.sin(d * 11) * 1.1), py + 9.6, 7.2, 2.9, 'rgba(255,255,255,.55)');
    bentuk(g, 'rgba(175,225,255,.8)', () => tetes(g, px + 7, py + 5, 2.4), 0);
  } else {
    bulat(g, px - 3.8, py - 5.4, 3.7, 4.5, '#fff');
    bulat(g, px + 4, py + 4.6, 1.9, 2, '#fff');
    bulat(g, px - 5.4, py + 2.4, 1.1, 1.3, 'rgba(255,255,255,.7)');
  }
  g.restore();

  if (jenis === 'setengah') {
    bentuk(g, '#ffe3d5', () => {
      g.moveTo(x - s * 19, y - 23); g.lineTo(x + s * 19, y - 23); g.lineTo(x + s * 19, y - 4);
      g.quadraticCurveTo(x, y - 10, x - s * 19, y - 4); g.closePath();
    }, 0);
    goresan(g, gelap, 4.2, () => { g.moveTo(x - s * 18, y - 4); g.quadraticCurveTo(x, y - 10, x + s * 18, y - 4); });
    goresan(g, gelap, 2.5, () => { g.moveTo(x + s * 18, y - 5); g.lineTo(x + s * 23, y - 10); });
  } else {
    goresan(g, gelap, 4.3, () => {
      g.moveTo(x - s * 15, y + 1);
      g.bezierCurveTo(x - s * 10, y - 14, x + s * 2, y - 18, x + s * 11, y - 15);
      g.bezierCurveTo(x + s * 17, y - 13, x + s * 19, y - 7, x + s * 20, y - 3);
    });
    goresan(g, gelap, 2.8, () => { g.moveTo(x + s * 15, y - 7); g.lineTo(x + s * 22, y - 12); });
    goresan(g, gelap, 1.7, () => { g.moveTo(x + s * 16, y - 11); g.lineTo(x + s * 23, y - 13); });
    goresan(g, gelap, 1.5, () => { g.moveTo(x + s * 10, y - 12); g.lineTo(x + s * 15, y - 17); });
  }
  goresan(g, 'rgba(90,40,60,.4)', 1.2, () => { g.moveTo(x + s * 12, y + 10); g.quadraticCurveTo(x + s * 5, y + 15, x - s * 3, y + 14); });
  goresan(g, 'rgba(180,105,120,.45)', 1.1, () => { g.moveTo(x - s * 10, y - 16); g.quadraticCurveTo(x, y - 21, x + s * 11, y - 18); });
  if (rona === 2) goresan(g, 'rgba(255,255,255,.3)', 1.3, () => { g.moveTo(x - s * 6, y + 10); g.quadraticCurveTo(x, y + 13, x + s * 6, y + 10); });
}

function alisMata(g, alis, fx, fy) {
  const [dalam, luar] = alis === 'sedih' ? [-6, 3] : alis === 'marah' ? [6, -4] : alis === 'naik' ? [-6, -6] : [0, 0];
  for (const s of [-1, 1]) {
    const x = s * 25 + fx, a = fy - 21;
    goresan(g, '#3c1e34', 2.7, () => { g.moveTo(x - s * 11, a + dalam); g.quadraticCurveTo(x, a - 3 + (dalam + luar) / 2, x + s * 11, a + luar); });
  }
}

function rambutDepan(g, st) {
  const gr = g.createLinearGradient(0, -100, 0, 190);
  gr.addColorStop(0, '#24121f'); gr.addColorStop(.4, '#451a34'); gr.addColorStop(1, '#a53658');
  const gx = st.fx * .32, k = st.go * .42;

  for (const s of [-1, 1]) {
    const sway = st.go * .9;
    const lg = g.createLinearGradient(0, -60, 0, 210);
    lg.addColorStop(0, '#33162b'); lg.addColorStop(.5, '#5b2140'); lg.addColorStop(1, '#b13b5d');
    bentuk(g, lg, () => {
      g.moveTo(s * 44, -58);
      g.bezierCurveTo(s * 68, -48, s * 74, 8, s * 66, 64);
      g.bezierCurveTo(s * 62, 106, s * 74 + sway, 154, s * 56 + sway, 206);
      g.quadraticCurveTo(s * 54 + sway, 164, s * 43 + sway * .7, 140);
      g.bezierCurveTo(s * 49, 88, s * 45, 30, s * 36, -18);
      g.closePath();
    }, 2.2, TEPI);
    goresan(g, 'rgba(255,185,210,.22)', 2.6, () => {
      g.moveTo(s * 54, -34); g.bezierCurveTo(s * 62, 14, s * 56, 64, s * 62 + sway * .6, 118);
    });
    goresan(g, 'rgba(24,10,20,.3)', 2.4, () => {
      g.moveTo(s * 62, -8); g.bezierCurveTo(s * 64, 40, s * 58, 96, s * 66 + sway * .8, 154);
    });
  }

  bentuk(g, gr, () => {
    g.moveTo(-56 + k, -18);
    g.bezierCurveTo(-62, -62, -38, -94, 0, -96);
    g.bezierCurveTo(38, -94, 62, -62, 56 + k, -18);
    g.quadraticCurveTo(52 + gx * .4, -34, 45 + gx, -12);
    g.quadraticCurveTo(39 + gx, -31, 29 + gx, -16);
    g.quadraticCurveTo(21 + gx, -35, 8 + gx, -8);
    g.quadraticCurveTo(0 + gx, -37, -10 + gx, -8);
    g.quadraticCurveTo(-20 + gx, -35, -30 + gx, -16);
    g.quadraticCurveTo(-40 + gx, -31, -46 + gx, -11);
    g.quadraticCurveTo(-52 + gx * .4, -26, -56 + k, -18);
    g.closePath();
  }, 2.4, TEPI);

  bentuk(g, gr, () => {
    g.moveTo(-9 + gx, -88);
    g.quadraticCurveTo(0 + gx, -62, 5 + gx, -34);
    g.quadraticCurveTo(10 + gx, -56, 11 + gx, -86);
    g.closePath();
  }, 0);

  goresan(g, 'rgba(255,195,220,.22)', 6.5, () => { g.moveTo(-44, -70); g.quadraticCurveTo(-10, -92, 36, -76); });
  goresan(g, 'rgba(255,215,235,.16)', 3, () => { g.moveTo(-34, -66); g.quadraticCurveTo(-4, -84, 26, -74); });
  goresan(g, 'rgba(18,7,16,.35)', 2.8, () => { g.moveTo(30, -88); g.quadraticCurveTo(56, -58, 68, -18); });
  goresan(g, 'rgba(18,7,16,.35)', 2.8, () => { g.moveTo(-34, -89); g.quadraticCurveTo(-58, -58, -68, -16); });
  goresan(g, 'rgba(255,175,200,.16)', 2.2, () => { g.moveTo(-12, -82); g.quadraticCurveTo(-18, -44, -28, -12); });
  goresan(g, 'rgba(255,175,200,.16)', 2.2, () => { g.moveTo(14, -84); g.quadraticCurveTo(24, -44, 28, -12); });

  const layu = st.mood === 'sedih' || st.mood === 'ngantuk' || st.mood === 'tidur' || st.mood === 'murung' || st.mood === 'menyesal' || st.mood === 'rindu';
  const tegak = st.mood === 'kaget' || st.mood === 'senang' || st.mood === 'semangat' || st.mood === 'takjub' || st.mood === 'panik' || st.mood === 'berharap';
  const sentak = st.umur < 500 ? Math.sin(st.umur / 40) * 6 : 0;
  const a = (st.tenang ? 0 : Math.sin(st.d * 2) * 3) + sentak;
  const jalurAhoge = () => {
    g.moveTo(-3, -93);
    if (layu) g.quadraticCurveTo(26, -118, 42 + a, -86);
    else if (tegak) g.quadraticCurveTo(-8 + a, -128, 8 + a * 2, -142);
    else g.quadraticCurveTo(4 + a, -130, 28 + a, -118);
  };
  goresan(g, '#5b263f', 7.5, jalurAhoge);
  goresan(g, '#3f1831', 4.4, jalurAhoge);
  goresan(g, 'rgba(255,190,215,.3)', 1.6, () => { g.moveTo(1, -106); g.quadraticCurveTo(12, -117, 21, -116); });

  const goyang = st.go * .55 + sentak * .02;
  pita(g, -56, -62, 1.0, -.4 - goyang * .02, true, st.go);

  g.save(); g.translate(49, -55); g.rotate(.35);
  goresan(g, '#f0cf9a', 2.6, () => { g.moveTo(-8, 0); g.lineTo(8, 0); });
  goresan(g, '#f0cf9a', 2.2, () => { g.moveTo(0, -7); g.lineTo(0, 7); });
  bentuk(g, '#fff1c9', () => jalurKilau(g, 0, 0, 5.5), 1.2, '#b68a46');
  g.restore();
}

function kepala(g, st) {
  g.save();
  g.translate(st.ex * 5 + (st.tx || 0), st.ey * 3.2 + st.nafas * .45 + (st.mood === 'bicara' && !st.tenang ? Math.sin(st.d * 4.5) * .6 : 0) + (!st.tenang && st.mulut > 0 ? -st.mulut * 1.6 : 0) + (st.ty || 0));
  g.rotate(st.miring + (st.putar || 0));
  g.scale(.9, .9);

  for (const s of [-1, 1]) {
    bentuk(g, '#f7cbbd', () => g.ellipse(s * 53, 12, 6.5, 11.5, 0, 0, 7), 1.8, TEPI);
    goresan(g, 'rgba(160,90,100,.38)', 1.4, () => { g.moveTo(s * 53, 8); g.quadraticCurveTo(s * 57, 12, s * 53, 16); });
    goresan(g, '#f0cf9a', 1.5, () => { g.moveTo(s * 53, 22); g.lineTo(s * 53, 26); });
    bentuk(g, AKSEN, () => { g.moveTo(s * 53, 25); g.lineTo(s * 55.5, 31); g.lineTo(s * 53, 35); g.lineTo(s * 50.5, 31); g.closePath(); }, 1, '#6b1a32');
  }

  const kulit = g.createLinearGradient(0, -66, 0, 80);
  kulit.addColorStop(0, '#ffede2'); kulit.addColorStop(.68, '#ffe2d5'); kulit.addColorStop(1, '#ffd3c5');
  bentuk(g, kulit, () => {
    g.moveTo(0, -66);
    g.bezierCurveTo(34, -66, 52, -44, 52, -10);
    g.bezierCurveTo(52, 16, 48, 38, 36, 54);
    g.bezierCurveTo(26, 67, 10, 78, 0, 78);
    g.bezierCurveTo(-10, 78, -26, 67, -36, 54);
    g.bezierCurveTo(-48, 38, -52, 16, -52, -10);
    g.bezierCurveTo(-52, -44, -34, -66, 0, -66);
  }, 2.2, TEPI);
  bentuk(g, 'rgba(150,85,105,.14)', () => {
    g.moveTo(-49, -34); g.quadraticCurveTo(0, -62, 49, -34);
    g.quadraticCurveTo(26, -40, 0, -34); g.quadraticCurveTo(-26, -40, -49, -34);
  }, 0);
  goresan(g, 'rgba(170,95,110,.22)', 2, () => { g.moveTo(-34, 52); g.quadraticCurveTo(0, 76, 34, 52); });

  for (const s of [-1, 1]) {
    const bx = s * 34 + st.fx * .3, by = 29 + st.fy * .3;
    const a = [0, .2, .42, .62][st.rona || 0] || 0;
    if (a) {
      const bg = g.createRadialGradient(bx, by, 1.5, bx, by, 19);
      bg.addColorStop(0, `rgba(255,100,145,${a})`); bg.addColorStop(1, 'rgba(255,100,145,0)');
      g.fillStyle = bg; g.beginPath(); g.ellipse(bx, by, 19, 12, 0, 0, 7); g.fill();
      if (st.rona === 2) for (let i = -1; i <= 1; i++) goresan(g, 'rgba(225,80,115,.55)', 1.8, () => {
        g.moveTo(bx + i * 5.5 - 2, by - 2.5); g.lineTo(bx + i * 5.5 + 2, by + 3.5);
      });
    }
  }

  for (const s of [-1, 1]) {
    let jenis = st.mata === 'kedip1' ? (s > 0 ? 'senang' : 'buka') : st.mata;
    if (st.kedip && (jenis === 'buka' || jenis === 'setengah')) jenis = 'tutup';
    satuMata(g, jenis, s * 25 + st.fx, 3 + st.fy, st.ex, st.ey, s, st.d, st.tenang, st.rona);
  }
  goresan(g, '#c47b78', 1.9, () => { g.moveTo(st.fx + 1, 25 + st.fy); g.quadraticCurveTo(st.fx + 3, 28 + st.fy, st.fx - 1, 29 + st.fy); });
  mulutnya(g, st.bibir, st.fx, 45 + st.fy, st.mulut, st.d, st.tenang);
  rambutDepan(g, st);
  alisMata(g, st.alis, st.fx, st.fy);
  g.restore();
}

function hiasanEfek(g, efek, d, tenang, mood) {
  g.save();
  g.lineJoin = g.lineCap = 'round';
  if (efek === 'kilau') {
    const pos = [[-114, -88, 10], [110, -68, 13], [-104, 54, 8], [118, 36, 9], [74, -124, 7], [-52, -124, 6]];
    pos.forEach(([x, y, r], i) => {
      const rr = r + (tenang ? 0 : Math.sin(d * 2.4 + i) * 1.4);
      bentuk(g, '#ffe3ef', () => jalurKilau(g, x, y, rr), 0);
      if (i % 2 === 0) bentuk(g, '#ff9ec2', () => jalurKilau(g, x + rr * 1.4, y - rr * 1.1, rr * .45), 0);
    });
  } else if (efek === 'hati') {
    for (let i = 0; i < 4; i++) {
      const p = tenang ? i / 4 : (d * .35 + i / 4) % 1;
      const x = 86 + [0, 26, -12, 18][i] + (tenang ? 0 : Math.sin(d * 2 + i) * 5);
      const y = -84 - p * 62;
      const sc = .42 + (i % 2) * .14;
      g.globalAlpha = tenang ? .85 : Math.sin(p * Math.PI) * .9;
      bentuk(g, i % 2 ? '#ff8fb1' : '#e5567e', () => jalurHati(g, x, y, sc), 2, '#7a2140');
      bulat(g, x - 4, y - 4, 2.2, 2.8, 'rgba(255,255,255,.55)');
    }
    g.globalAlpha = 1;
  } else if (efek === 'zzz') {
    for (let i = 0; i < 3; i++) {
      const x = 86 + i * 20, y = -92 - i * 25 + (tenang ? 0 : Math.sin(d * 1.4 + i) * 3);
      const r = 10 + i * 4;
      g.globalAlpha = tenang ? .9 : .45 + .5 * Math.abs(Math.sin(d * .9 - i * .5));
      goresan(g, '#5a2946', 5.4, () => { g.moveTo(x - r, y - r); g.lineTo(x + r, y - r); g.lineTo(x - r, y + r); g.lineTo(x + r, y + r); });
      goresan(g, '#cdb8ff', 3, () => { g.moveTo(x - r, y - r); g.lineTo(x + r, y - r); g.lineTo(x - r, y + r); g.lineTo(x + r, y + r); });
    }
    g.globalAlpha = 1;
  } else if (efek === 'pikir') {
    const pos = [[70, -88, 5], [86, -104, 8], [108, -122, 11]];
    pos.forEach(([x, y, r], i) => {
      const bob = tenang ? 0 : Math.sin(d * 2 + i) * 3;
      bentuk(g, '#fff2f7', () => g.ellipse(x, y + bob, r * 1.25, r, 0, 0, 7), 2, '#7a3d5c');
      bulat(g, x - r * .25, y + bob - r * .2, r * .36, r * .36, '#ffb1d0');
    });
  } else if (efek === 'tanya') {
    const x = 88, y = -96 + (tenang ? 0 : Math.sin(d * 2.4) * 4);
    const jalur = () => {
      g.moveTo(x - 10, y - 10); g.bezierCurveTo(x - 10, y - 28, x + 18, y - 28, x + 16, y - 10);
      g.bezierCurveTo(x + 14, y + 2, x, y + 2, x, y + 14);
    };
    goresan(g, '#5a2946', 8, jalur); goresan(g, '#ffb1cd', 4.6, jalur);
    bulat(g, x, y + 25, 5, 5, '#5a2946'); bulat(g, x, y + 25, 3.2, 3.2, '#ffb1cd');
  } else if (efek === 'not') {
    for (let i = 0; i < 2; i++) {
      const x = 88 + i * 28, y = -88 - i * 20 + (tenang ? 0 : Math.sin(d * 2.5 + i) * 5);
      g.save(); g.translate(x, y); g.rotate(-.25);
      bentuk(g, i ? '#ffb1cd' : '#ffd3a1', () => g.ellipse(0, 0, 8.5, 6.4, 0, 0, 7), 2, '#5a2946');
      goresan(g, '#5a2946', 5.5, () => { g.moveTo(7, -2); g.lineTo(7, -25); });
      goresan(g, '#ffd3a1', 3.2, () => { g.moveTo(7, -25); g.quadraticCurveTo(20, -24, 18, -12); });
      g.restore();
    }
  } else if (efek === 'air') {
    const pos = mood === 'nguap' ? [[28, 76, 5.5]] : [[86, -28, 7], [98, 18, 5]];
    for (const [x, y, r] of pos) {
      const bob = tenang ? 0 : Math.sin(d * 2.2 + x) * 2;
      bentuk(g, 'rgba(170,224,255,.85)', () => tetes(g, x, y + bob, r), 1.8, 'rgba(88,154,210,.8)');
      bulat(g, x - r * .25, y + bob - r * .1, r * .22, r * .35, 'rgba(255,255,255,.75)');
    }
  } else if (efek === 'keringat') {
    const y = -28 + (tenang ? 0 : (Math.abs(Math.sin(d * 1.8)) * 7));
    bentuk(g, 'rgba(170,224,255,.85)', () => tetes(g, 88, y, 7.5), 1.9, 'rgba(88,154,210,.8)');
    bulat(g, 86, y - 1, 1.8, 2.8, 'rgba(255,255,255,.8)');
    goresan(g, 'rgba(170,224,255,.7)', 3, () => { g.moveTo(78, -40); g.quadraticCurveTo(80, -34, 77, -30); });
  } else if (efek === 'seru') {
    const x = 92, y = -96 + (tenang ? 0 : Math.sin(d * 24) * 2);
    const duri = () => { g.moveTo(x - 2, y - 24); g.lineTo(x + 5, y + 2); g.lineTo(x - 5, y + 2); g.closePath(); };
    bentuk(g, '#ffd3a1', duri, 2.4, '#5a2946');
    bulat(g, x, y + 12, 4.8, 4.8, '#5a2946'); bulat(g, x, y + 12, 3, 3, '#ffd3a1');
  } else if (efek === 'marah') {
    const x = 82, y = -58;
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      goresan(g, '#5a2946', 6, () => {
        g.moveTo(x + sx * 16, y + sy * 2); g.quadraticCurveTo(x + sx * 6, y + sy * 3, x + sx * 4, y + sy * 15);
      });
      goresan(g, '#ff6a8e', 3.4, () => {
        g.moveTo(x + sx * 16, y + sy * 2); g.quadraticCurveTo(x + sx * 6, y + sy * 3, x + sx * 4, y + sy * 15);
      });
    }
  } else if (efek === 'suram') {
    for (let i = 0; i < 3; i++) {
      const x = -34 + i * 26;
      goresan(g, 'rgba(154,166,214,.6)', 3.4, () => {
        g.moveTo(x, -130); g.quadraticCurveTo(x + (tenang ? 5 : Math.sin(d * 2 + i) * 6), -114, x, -98);
      });
    }
  } else if (efek === 'putar') {
    for (let i = 0; i < 3; i++) {
      const p = (tenang ? i * 2.1 : d * 2 + i * 2.1);
      const x = Math.cos(p) * 112, y = -14 + Math.sin(p) * 40;
      bentuk(g, i % 2 ? '#ffd3a1' : '#ffb1cd', () => jalurKilau(g, x, y, 10), 1.8, '#5a2946');
    }
  } else if (efek === 'titik') {
    for (let i = 0; i < 3; i++) {
      const x = 78 + i * 14, y = -54 - (i === 1 ? 5 : 0);
      g.globalAlpha = tenang ? .85 : .5 + .45 * Math.abs(Math.sin(d * 1.8 - i * .6));
      bulat(g, x, y, 4.2, 4.2, '#5a2946'); bulat(g, x, y, 2.7, 2.7, '#cdb8ff');
    }
    g.globalAlpha = 1;
  }
  g.restore();
}

export function gambar(g, w, h, o = {}) {
  let {mood, status = null, t = 0, ex = 0, ey = 0, mulut = 0, gestur = null, tenang = false} = o;
  if (mood === 'kedip') mood = 'santai';
  ex = batas(Number.isFinite(ex) ? ex : 0, -1, 1);
  ey = batas(Number.isFinite(ey) ? ey : 0, -1, 1);
  t = Number.isFinite(t) ? t : 0;
  const [mata, bibir, alis, rona = 0, poseMood = 'diam', efek = null, condong = 0] = RUPA[mood] || RUPA.santai;
  const pose = gestur && gestur !== 'diam' && POSE[gestur] ? gestur : poseMood;
  const buka = (status === null || status === 'berbicara') && Number.isFinite(mulut) ? batas(mulut, 0, 1) : 0;
  const jeda = Math.max(0, Math.min(80, t - lalu));
  const d = tenang ? 0 : t / 1000;
  const halus = tenang || !lalu ? 1 : Math.min(1, jeda / 120);
  lalu = t;
  const lajuK = tenang ? 1 : 1 - Math.exp(-jeda / (tarikBagian === 'kepala' ? 60 : 160));
  const lajuB = tenang ? 1 : 1 - Math.exp(-jeda / (tarikBagian === 'badan' ? 60 : 160));
  tarikK.x += (tujuK.x - tarikK.x) * lajuK; tarikK.y += (tujuK.y - tarikK.y) * lajuK; tarikK.putar += (tujuK.putar - tarikK.putar) * lajuK;
  tarikB.x += (tujuB.x - tarikB.x) * lajuB; tarikB.y += (tujuB.y - tarikB.y) * lajuB; tarikB.putar += (tujuB.putar - tarikB.putar) * lajuB;
  if (mood !== moodLalu) { moodLalu = mood; ganti = tenang ? -1e9 : t; }
  const kedip = !tenang && (((t + 900) % 4700) < 135);
  const umur = tenang ? 1e9 : Math.max(0, t - ganti);

  const v = hitungView(w, h, ex, ey, o.tata);
  view = v;

  const tuju = [...POSE[pose]];
  if (pegangan?.zona === 'tangan') {
    const lx = (pegangan.x - v.ox) / v.s, ly = (pegangan.y - v.oy) / v.s;
    const i = pegangan.sisi > 0 ? 2 : 0, sx = pegangan.sisi * 40, sy = 140;
    const dx = lx - sx, dy = ly - sy, jar = Math.hypot(dx, dy) || 1, k = Math.min(1, 170 / jar);
    tuju[i] = sx + dx * k; tuju[i + 1] = batas(sy + dy * k, -80, 430);
  }
  if (!(pegangan?.zona === 'tangan' && pegangan.sisi > 0)) {
    if (pose === 'lambai') { tuju[2] += (tenang ? 0 : Math.sin(d * 9) * 16); tuju[3] += (tenang ? 0 : Math.sin(d * 4.5) * 5); }
    else if (pose === 'bicara') { tuju[2] += (tenang ? 0 : Math.sin(d * 3.1) * 12 + buka * 13); tuju[3] += (tenang ? 0 : Math.sin(d * 4.6) * 16 - buka * 4); }
    else if (pose === 'semangat') tuju[3] += (tenang ? 0 : Math.sin(d * 8) * 9);
    else if (pose === 'girang') tuju[3] += (tenang ? 0 : Math.sin(d * 5 + 1) * 6);
    else if (pose === 'tepuk') { tuju[2] -= (tenang ? 0 : Math.abs(Math.sin(d * 9)) * 18); tuju[3] += (tenang ? 0 : Math.sin(d * 9) * 5); }
    else if (pose === 'tari') { tuju[2] += (tenang ? 0 : Math.sin(d * 5) * 22); tuju[3] += (tenang ? 0 : Math.sin(d * 6) * 14); }
    else if (pose === 'kipas') { tuju[2] += (tenang ? 0 : Math.sin(d * 9) * 16); tuju[3] += (tenang ? 0 : Math.cos(d * 9) * 8); }
    else if (pose === 'gigil') tuju[2] += (tenang ? 0 : Math.sin(d * 30) * 2);
    else if (pose === 'mohon') tuju[3] += (tenang ? 0 : Math.sin(d * 7) * 5);
  }
  if (!(pegangan?.zona === 'tangan' && pegangan.sisi < 0)) {
    if (pose === 'bicara') { tuju[0] += (tenang ? 0 : Math.sin(d * 2.7) * 8 + buka * 8); tuju[1] += (tenang ? 0 : Math.cos(d * 3.4) * 7 - buka * 3); }
    else if (pose === 'girang') tuju[1] += (tenang ? 0 : Math.sin(d * 5) * 6);
    else if (pose === 'tepuk') { tuju[0] += (tenang ? 0 : Math.abs(Math.sin(d * 9)) * 18); tuju[1] += (tenang ? 0 : Math.sin(d * 9) * 5); }
    else if (pose === 'tari') { tuju[0] -= (tenang ? 0 : Math.sin(d * 5) * 22); tuju[1] += (tenang ? 0 : Math.sin(d * 6 + 1) * 14); }
    else if (pose === 'gigil') tuju[0] -= (tenang ? 0 : Math.sin(d * 30) * 2);
    else if (pose === 'mohon') tuju[1] += (tenang ? 0 : Math.sin(d * 7) * 5);
  }
  for (let i = 0; i < 4; i++) tangan[i] += (tuju[i] - tangan[i]) * halus;
  tanganKini = [...tangan];

  const pantul = !tenang && umur < 650 ? Math.sin(umur / 650 * Math.PI * 3) * (1 - umur / 650) : 0;
  const riang = mood === 'senang' || mood === 'ketawa' || mood === 'semangat' || mood === 'lega' || mood === 'setuju' || mood === 'menang' || mood === 'menari' || mood === 'menghibur';
  const lompat = tenang ? 0 : (riang ? -Math.abs(Math.sin(d * 4.5)) * 8 : 0) + (mood === 'kaget' && umur < 500 ? -Math.sin(umur / 500 * Math.PI) * 24 : (mood === 'takjub' || mood === 'panik') && umur < 500 ? -Math.sin(umur / 500 * Math.PI) * 10 : 0);
  const ayun = tenang ? 0 : mood === 'nyanyi' || mood === 'peluk' || mood === 'sayang' || mood === 'rindu' || mood === 'terpesona' || mood === 'menari' ? Math.sin(d * 1.8) * .032 : mood === 'malu' || mood === 'gugup' ? Math.sin(d * 2.8) * .02 : 0;
  const getar = tenang ? 0 : mood === 'ngambek' || mood === 'kesal' ? Math.sin(d * 24) * (Math.sin(d * 2.1) > .5 ? 2.4 : 0) : (mood === 'takut' || mood === 'marah' || mood === 'gugup' || mood === 'panik' || mood === 'canggung') ? Math.sin(d * 32) * 2 : mood === 'kedinginan' ? Math.sin(d * 36) * 1.2 : 0;
  const nafas = tenang ? 0 : Math.sin(d * 1.8) * 2.6;
  const miring = tenang ? ex * .09 + condong + (pose === 'tunduk' ? .16 : pose === 'doa' ? .08 : pose === 'tutupmuka' ? -.06 : 0)
    : ex * .09 + Math.sin(d * .65) * .018 + condong + (pose === 'tunduk' ? .16 : pose === 'doa' ? .08 : pose === 'tutupmuka' ? -.06 : 0)
      + (mood === 'ngantuk' || mood === 'tidur' ? Math.sin(d * 1.05) * .025 : 0)
      + (mood === 'bicara' ? Math.sin(d * 2.2) * .025 : 0)
      + (mood === 'pusing' ? Math.sin(d * 3) * .11 : 0);
  const go = tenang ? 0 : Math.sin(d * 1.35) * 7 + lompat * .2 + pantul * 6;
  const kepalaTurun = pose === 'tunduk' ? 6 : pose === 'doa' ? 3 : pose === 'mohon' ? 4 : 0;

  latar(g, w, h, d, tenang);

  g.save();
  g.translate(v.ox, v.oy);
  g.scale(v.s, v.s);
  g.lineJoin = g.lineCap = 'round';
  g.shadowBlur = 0;

  bulat(g, 0, 546, 112, 14, 'rgba(5,2,8,.55)');
  const aura = g.createRadialGradient(0, 200, 40, 0, 220, 320);
  aura.addColorStop(0, 'rgba(255,155,195,.1)'); aura.addColorStop(1, 'rgba(255,155,195,0)');
  g.fillStyle = aura; g.beginPath(); g.ellipse(0, 210, 220, 310, 0, 0, 7); g.fill();

  g.save();
  g.translate(ex * 4, ey * 2 + nafas * .4);
  g.rotate(miring * .5);
  rambutBelakang(g, go);
  g.restore();

  g.save();
  g.translate(0, 540); g.rotate(ayun + tarikB.putar); g.scale(1 + pantul * .018, 1 - pantul * .022); g.translate(0, -540);
  if (tarikB.x || tarikB.y) g.translate(tarikB.x, tarikB.y);
  g.translate(getar, lompat);

  kaki(g);
  badan(g, nafas, go);
  kepala(g, {
    mata, bibir, alis, rona, ex, ey, mulut: buka, kedip, d, mood, umur, tenang, go, miring, nafas,
    fx: ex * 5, fy: ey * 3.5 + kepalaTurun,
    tx: tarikK.x, ty: tarikK.y, putar: tarikK.putar,
  });
  lengan(g, -1, tangan[0], tangan[1], nafas, pose === 'buka' || pose === 'tepuk' ? 'buka' : pose === 'hati' ? 'hati' : null, tenang, d);
  lengan(g, 1, tangan[2], tangan[3], nafas, ['jempol', 'peace', 'tunjuk', 'hati', 'buka'].includes(pose) ? pose : null, tenang, d);
  if (efek) hiasanEfek(g, efek, d, tenang, mood);

  g.restore();
  g.restore();
}
