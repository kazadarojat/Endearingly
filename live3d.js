// Avatar 3D VRM (three.js + @pixiv/three-vrm) untuk mode 3D di browser.
// Pustaka dan model berada di vrm/ (tidak di-commit).
const MODEL = '/vrm/models/Astri.vrm';
const MODEL_CADANGAN = '/vrm/models/VRM1_Constraint_Twist_Sample.vrm';
const D = Math.PI / 180;
const batas = (n, a, b) => Math.max(a, Math.min(b, n));
const angka = (n, b) => typeof n === 'number' && Number.isFinite(n) ? n : b;
const campur = (a, b, k) => a + (b - a) * k;
const tataDari = t => {
  const o = t && typeof t === 'object' ? t : {};
  return {x: batas(angka(o.x, 0), -50, 50), y: batas(angka(o.y, 0), -50, 50), skala: batas(angka(o.skala, 1), .5, 2)};
};
export function normalisasiPutar(v) {
  const n = angka(v, 0);
  return ((n % 360) + 360) % 360;
}

const BATAS_ORBIT = Object.freeze({yaw: 180, pitchAtas: 50, pitchBawah: -20});
export function orbitDari(o) {
  const s = o && typeof o === 'object' ? o : {};
  return {
    yaw: batas(angka(s.yaw, 0), -BATAS_ORBIT.yaw, BATAS_ORBIT.yaw),
    pitch: batas(angka(s.pitch, 0), BATAS_ORBIT.pitchBawah, BATAS_ORBIT.pitchAtas),
  };
}

// Palet panggung dan pencahayaan khusus mode 3D; semuanya lokal dan tidak menambah izin.
export const TEMA_PANGGUNG = Object.freeze({
  malam: Object.freeze({nama: 'Malam', atas: '#0a0f20', tengah: '#131a33', bawah: '#080a15', halo: [126, 176, 255], halo2: [104, 82, 190], garis: [146, 184, 255], bintang: ['#d5e3ff', '#9ec4ff', '#c9b4ff'], rim: 0x9ec4ff}),
  senja: Object.freeze({nama: 'Senja', atas: '#2a1526', tengah: '#4a2330', bawah: '#120a14', halo: [255, 166, 120], halo2: [190, 96, 140], garis: [255, 188, 150], bintang: ['#ffe6cf', '#ffb38a', '#e6a0ff'], rim: 0xffb38a}),
  fajar: Object.freeze({nama: 'Fajar', atas: '#1d2b45', tengah: '#3d4f78', bawah: '#141a2b', halo: [255, 214, 170], halo2: [150, 170, 230], garis: [255, 220, 190], bintang: ['#fff3e0', '#ffd1a1', '#b8d8ff'], rim: 0xffe1bf}),
  kabut: Object.freeze({nama: 'Kabut', atas: '#101d22', tengah: '#1e3438', bawah: '#0a1215', halo: [170, 225, 215], halo2: [90, 140, 150], garis: [186, 228, 222], bintang: ['#e3f5f0', '#a9ded2', '#c4d6e8'], rim: 0xa9ded2}),
  studio: Object.freeze({nama: 'Studio', atas: '#1c1624', tengah: '#30263d', bawah: '#100c16', halo: [236, 204, 255], halo2: [180, 130, 210], garis: [230, 200, 250], bintang: ['#f6ecff', '#e4b8ff', '#ffc7dd'], rim: 0xf0d0ff}),
});
export const DAFTAR_TEMA = Object.freeze(Object.keys(TEMA_PANGGUNG).map(id => Object.freeze({id, nama: TEMA_PANGGUNG[id].nama})));
export const PANGGUNG_BAWAAN = Object.freeze({tema: 'malam', cahaya: 100, kontras: 0, arah: 45, warna: '#ffffff', bayangan: true});
export function panggungDari(o) {
  const s = o && typeof o === 'object' ? o : {};
  return {
    tema: Object.hasOwn(TEMA_PANGGUNG, s.tema) ? s.tema : 'malam',
    cahaya: batas(angka(s.cahaya, 100), 50, 150),
    kontras: batas(angka(s.kontras, 0), -60, 60),
    arah: batas(angka(s.arah, 45), -180, 180),
    warna: typeof s.warna === 'string' && /^#[0-9a-f]{6}$/i.test(s.warna.trim()) ? s.warna.trim().toLowerCase() : '#ffffff',
    bayangan: s.bayangan !== false,
  };
}

const R = (happy, relaxed, angry, sad, surprised, lain = {}) =>
  ({happy, relaxed, angry, sad, surprised, ...lain});

export const RASA = {
  tidur:     R(0, .35, 0, .1, 0, {kepalaY: -5, kepalaX: 6, bolaY: -.25, lenganL: -10, lenganR: -10, badanY: -3, badanZ: 2, miring: .16, buka: 0, tutup: 1, gerak: 'diam'}),
  ngantuk:   R(0, .45, 0, .1, 0, {miring: .13, buka: .35, tutup: .35, kepalaY: -4, kepalaX: 5, bolaY: -.3, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  santai:    R(.35, .8, 0, 0, 0, {kepalaY: 2, miring: .05, buka: .04, gerak: 'ayun'}),
  senyum:    R(.75, .5, 0, 0, 0, {kepalaX: -2, miring: .1, buka: .08, gerak: 'ayun'}),
  kalem:     R(.45, .75, 0, 0, 0, {kepalaX: -1, bolaY: .12, miring: .09, buka: .03, gerak: 'ayun'}),
  melamun:   R(.25, .4, 0, .1, .2, {bolaX: .6, bolaY: .55, kepalaY: 8, kepalaX: -4, kepalaZ: 4, miring: .17, buka: .05, gerak: 'ayun'}),
  nyanyi:    R(.85, .35, 0, 0, .1, {miring: .14, buka: .65, kepalaY: 4, kepalaX: -3, kepalaZ: 6, badanZ: 4, lenganL: -6, lenganR: 2, gerak: 'goyang'}),
  penasaran: R(.25, .25, 0, 0, .45, {bolaX: .55, bolaY: .25, kepalaY: 10, kepalaX: -4, kepalaZ: 5, miring: .15, buka: .32, gerak: 'ayun'}),
  nguap:     R(.05, .4, 0, .2, .1, {kepalaY: -3, kepalaX: 8, bolaY: -.4, lenganL: -10, lenganR: -10, miring: .1, buka: 1, tutup: .15, gerak: 'ayun'}),
  kedip:     R(.25, .3, 0, 0, 0, {miring: .04, buka: .02, tutup: 1, gerak: 'ayun'}),
  kedipgoda: R(.55, .35, 0, 0, .05, {kepalaY: -5, kepalaX: -2, kepalaZ: -4, miring: -.18, buka: .22, tutup: .3, gerak: 'goyang'}),
  lirik:     R(.5, .35, 0, 0, .1, {bolaX: .85, kepalaY: 10, kepalaX: 1, miring: .1, buka: .05, gerak: 'ayun'}),
  lihat:     R(.25, .45, 0, 0, .15, {bolaX: .25, bolaY: .15, kepalaY: 3, kepalaX: -1, miring: .06, buka: .08, gerak: 'ayun'}),
  hangat:    R(.7, .65, 0, 0, 0, {kepalaX: -3, kepalaZ: 4, miring: .14, buka: .12, gerak: 'ayun'}),
  bicara:    R(.3, .45, 0, 0, 0, {kepalaY: 2, miring: .05, buka: .2, gerak: 'ayun'}),
  mikir:     R(.1, .25, 0, .05, .25, {bolaX: -.55, bolaY: .6, kepalaY: -8, kepalaX: -4, kepalaZ: 5, miring: .12, buka: .02, lenganL: -10, gerak: 'ayun'}),
  senang:    R(1, .35, 0, 0, .2, {kepalaX: -3, lenganL: 2, lenganR: 2, miring: .1, buka: .65, gerak: 'lompat'}),
  sapa:      R(.65, .35, 0, 0, .05, {kepalaY: 4, kepalaX: -3, kepalaZ: -5, miring: -.14, lenganR: 8, buka: .45, gerak: 'goyang'}),
  sayang:    R(.85, .6, 0, 0, 0, {kepalaY: 3, kepalaX: -4, kepalaZ: 5, lenganL: -10, lenganR: -10, miring: .16, buka: .3, gerak: 'ayun'}),
  malu:      R(.55, .3, 0, .15, .1, {bolaX: -.3, kepalaY: -8, kepalaX: 6, kepalaZ: -7, badanY: -4, lenganL: -10, lenganR: -10, miring: -.17, buka: .15, gerak: 'ayun'}),
  kaget:     R(0, 0, 0, .05, 1, {bolaY: .2, kepalaX: -8, kepalaZ: -4, badanY: -3, lenganL: 9, lenganR: 9, miring: -.04, buka: .85, gerak: 'lompat'}),
  sedih:     R(0, .05, .05, .95, .05, {bolaY: -.55, bolaX: -.15, kepalaY: -3, kepalaX: 9, kepalaZ: 5, badanY: -2, lenganL: -10, lenganR: -10, miring: .1, buka: .12, gerak: 'ayun'}),
  peluk:     R(.9, .55, 0, 0, 0, {kepalaX: 3, kepalaZ: 6, badanY: 2, lenganL: -10, lenganR: -10, miring: .2, buka: .15, gerak: 'ayun'}),
  ketawa:    R(1, .3, 0, 0, .1, {kepalaY: 2, kepalaX: 4, kepalaZ: 5, badanY: 2, badanX: -3, miring: .15, buka: 1, gerak: 'lompat'}),
  ngambek:   R(.15, .05, .75, .35, .1, {bolaX: .6, kepalaY: 12, kepalaX: 2, kepalaZ: -8, badanZ: -3, lenganL: -10, lenganR: -10, miring: -.15, buka: .25, gerak: 'geleng'}),
  semangat:  R(.75, .2, .1, 0, .25, {kepalaY: 2, kepalaX: -4, kepalaZ: -3, badanY: 4, lenganL: 3, lenganR: 3, miring: -.06, buka: .55, gerak: 'lompat'}),
  makan:     R(.55, .35, 0, 0, .1, {kepalaY: 3, kepalaX: 2, kepalaZ: 4, miring: .1, buka: .55, gerak: 'angguk'}),
  jaga:      R(.05, .1, .45, .05, .05, {bolaX: -.25, kepalaY: -4, kepalaX: 1, badanY: 2, lenganL: -8, lenganR: -8, miring: .02, buka: .04, gerak: 'diam'}),
  bangga:    R(.65, .35, 0, 0, .15, {kepalaY: 2, kepalaX: -13, kepalaZ: -5, bolaY: -.15, badanY: 4, lenganL: -8, lenganR: 4, miring: -.08, buka: .32, tutup: .15, gerak: 'ayun'}),
  jahil:     R(.6, .25, .05, 0, .15, {bolaX: .35, kepalaY: 6, kepalaX: -3, kepalaZ: 6, lenganR: 6, miring: .17, buka: .35, gerak: 'goyang'}),
  nangis:    R(.05, .05, .1, 1, .15, {bolaY: -.35, kepalaY: -2, kepalaX: 8, kepalaZ: 4, badanX: -2, lenganL: -10, lenganR: -10, miring: .09, buka: .6, gerak: 'goyang'}),
  terharu:   R(.55, .4, 0, .5, .15, {bolaY: .25, kepalaX: 3, kepalaZ: 5, lenganL: -10, lenganR: -10, miring: .14, buka: .22, gerak: 'ayun'}),
  takut:     R(0, 0, .05, .35, .7, {bolaX: -.35, bolaY: -.3, kepalaY: -6, kepalaX: 3, kepalaZ: -4, badanY: -4, badanZ: -3, lenganL: -10, lenganR: -10, miring: -.08, buka: .5, gerak: 'getar'}),
  bingung:   R(.05, .1, 0, .15, .45, {bolaX: .55, bolaY: .35, kepalaY: 9, kepalaX: 3, kepalaZ: 7, miring: .15, buka: .3, gerak: 'ayun'}),
  pusing:    R(.05, .05, .1, .2, .35, {bolaX: -.45, bolaY: .45, kepalaY: -6, kepalaX: 4, kepalaZ: 10, badanZ: 5, miring: .18, buka: .4, gerak: 'goyang'}),
  bosan:     R(.05, .2, .05, .35, .1, {bolaX: .65, kepalaY: 14, kepalaX: 2, kepalaZ: 5, miring: .13, buka: .12, tutup: .2, gerak: 'ayun'}),
  cemburu:   R(.05, .1, .45, .35, .1, {bolaX: .6, bolaY: -.05, kepalaY: 10, kepalaX: 2, kepalaZ: -5, badanY: 3, lenganL: -10, lenganR: -10, miring: -.1, buka: .12, gerak: 'ayun'}),
  marah:     R(0, 0, 1, .1, .1, {bolaX: .15, bolaY: .05, kepalaX: 4, badanY: 5, badanZ: -2, lenganL: 10, lenganR: 10, miring: -.04, buka: .8, gerak: 'getar'}),
  kecewa:    R(.05, .05, .1, .9, .1, {bolaY: -.55, kepalaX: 10, kepalaZ: 4, lenganL: -10, lenganR: -10, miring: .08, buka: .08, gerak: 'ayun'}),
  kagum:     R(.55, .3, 0, 0, .65, {bolaY: .25, kepalaY: 2, kepalaX: -6, kepalaZ: 4, miring: .08, buka: .5, gerak: 'ayun'}),
  lapar:     R(.2, .15, .05, .15, .3, {bolaY: -.35, bolaX: .35, kepalaY: 6, kepalaX: 3, kepalaZ: 4, miring: .08, buka: .55, gerak: 'ayun'}),
  jempol:    R(.7, .35, 0, 0, .1, {kepalaY: 5, kepalaX: -3, kepalaZ: 5, lenganR: 8, miring: .13, buka: .5, gerak: 'goyang'}),
  peace:     R(.7, .35, 0, 0, .1, {kepalaY: -5, kepalaX: -2, kepalaZ: -6, lenganL: 8, miring: -.16, buka: .55, gerak: 'goyang'}),
  cium:      R(.75, .45, 0, 0, .05, {kepalaY: -4, kepalaX: 2, kepalaZ: -5, lenganL: -10, lenganR: -10, miring: -.15, buka: .2, gerak: 'ayun'}),
  manja:     R(.7, .55, 0, .05, .05, {bolaY: .35, kepalaY: -5, kepalaX: -4, kepalaZ: -6, lenganL: -10, lenganR: -10, miring: -.18, buka: .25, gerak: 'goyang'}),
  curiga:    R(.05, .15, .25, .05, .25, {bolaX: -.65, bolaY: -.1, kepalaY: -10, kepalaX: 2, kepalaZ: 6, badanY: -3, miring: .12, buka: .03, gerak: 'ayun'}),
  kesal:     R(.05, .05, .65, .2, .1, {bolaX: .35, bolaY: -.05, kepalaY: 5, kepalaX: 3, kepalaZ: -4, badanY: 3, miring: -.09, buka: .28, gerak: 'getar'}),
  gugup:     R(.1, .1, .05, .35, .35, {bolaX: .55, bolaY: .25, kepalaY: 7, kepalaX: 2, kepalaZ: 5, badanY: 2, lenganL: -10, lenganR: -10, miring: .08, buka: .3, gerak: 'getar'}),
  lega:      R(.65, .65, 0, 0, .1, {kepalaY: 2, kepalaX: 3, kepalaZ: 4, lenganL: -6, lenganR: -6, miring: .1, buka: .42, gerak: 'ayun'}),
  rindu:     R(.35, .35, 0, .3, .1, {bolaX: .35, bolaY: .45, kepalaY: 6, kepalaX: -4, kepalaZ: 4, lenganL: -10, lenganR: -10, miring: .15, buka: .12, gerak: 'ayun'}),
  murung:    R(.05, .05, .05, .9, .05, {bolaY: -.65, kepalaY: -2, kepalaX: 12, kepalaZ: 8, badanY: -3, badanZ: 2, lenganL: -10, lenganR: -10, miring: .14, buka: .05, gerak: 'ayun'}),
  panik:     R(0, 0, .05, .35, .9, {bolaX: .5, bolaY: .2, kepalaY: -6, kepalaX: -4, kepalaZ: 8, badanY: -6, badanX: -3, lenganL: 10, lenganR: 10, miring: -.1, buka: 1, gerak: 'getar'}),
  sombong:   R(.4, .35, .1, 0, .05, {bolaX: .45, bolaY: -.3, kepalaY: 8, kepalaX: -10, kepalaZ: -6, badanY: 5, lenganL: -8, lenganR: -8, miring: -.12, buka: .05, gerak: 'ayun'}),
  heran:     R(.05, .15, 0, 0, .65, {bolaX: .35, bolaY: .1, kepalaY: 8, kepalaX: -5, kepalaZ: -6, miring: .18, buka: .5, gerak: 'ayun'}),
  berharap:  R(.5, .3, 0, .1, .25, {bolaX: .25, bolaY: .5, kepalaY: 5, kepalaX: -6, kepalaZ: 5, lenganL: -10, lenganR: -10, miring: .12, buka: .2, gerak: 'ayun'}),
  kucing:    R(.75, .4, 0, 0, .05, {kepalaY: 4, kepalaX: 2, kepalaZ: 5, miring: .15, buka: .35, gerak: 'goyang'}),
  kenyang:   R(.75, .5, 0, 0, .05, {kepalaY: 3, kepalaX: 2, kepalaZ: -4, lenganL: -10, lenganR: -10, miring: -.09, buka: .3, gerak: 'angguk'}),
  canggung:  R(.1, .1, 0, .3, .25, {bolaX: -.65, bolaY: -.25, kepalaY: -10, kepalaX: 4, kepalaZ: -6, badanY: -3, lenganL: -10, lenganR: -10, miring: -.13, buka: .2, gerak: 'getar'}),
  jijik:     R(0, 0, .65, .15, .2, {bolaX: .6, bolaY: -.2, kepalaY: -15, kepalaX: 6, kepalaZ: -9, badanY: -6, badanZ: -3, lenganL: 7, lenganR: -8, miring: -.14, buka: .55, gerak: 'getar'}),
  bengong:   R(.05, .2, 0, .05, .25, {bolaX: -.15, bolaY: .45, kepalaY: 4, kepalaX: -4, kepalaZ: 3, miring: .11, buka: .2, gerak: 'ayun'}),
  takjub:    R(.35, .15, 0, 0, .8, {bolaY: .4, kepalaX: -10, kepalaZ: -3, badanY: 3, lenganL: 4, lenganR: 4, miring: -.06, buka: .72, gerak: 'lompat'}),
  menyesal:  R(.05, .05, .05, .8, .15, {bolaY: -.5, kepalaY: -2, kepalaX: 12, kepalaZ: 6, badanY: -2, lenganL: -10, lenganR: -10, miring: .12, buka: .22, gerak: 'ayun'}),
  cuek:      R(.05, .35, .05, .05, .05, {bolaX: .7, bolaY: .2, kepalaY: 14, kepalaX: -2, kepalaZ: 5, badanY: 2, miring: .12, buka: .02, tutup: .2, gerak: 'ayun'}),
  menolak:   R(.1, .1, .55, .2, .1, {kepalaY: -8, kepalaX: 3, kepalaZ: -5, badanY: -4, badanZ: -3, lenganL: 6, lenganR: 6, miring: -.07, buka: .35, gerak: 'geleng'}),
  setuju:    R(.65, .45, 0, 0, .1, {bolaY: .1, kepalaY: 2, kepalaX: 4, kepalaZ: 3, lenganL: -4, lenganR: -4, miring: .08, buka: .45, gerak: 'angguk'}),
  terpesona: R(.6, .35, 0, 0, .55, {bolaX: .15, bolaY: .3, kepalaY: 3, kepalaX: -5, kepalaZ: 5, lenganL: -10, lenganR: -10, miring: .14, buka: .4, gerak: 'ayun'}),
  menang:    R(1, .4, 0, 0, .15, {kepalaX: -4, kepalaZ: 4, lenganL: 4, lenganR: 4, miring: .12, buka: .7, gerak: 'lompat'}),
  hormat:    R(.45, .6, 0, 0, 0, {kepalaX: 8, kepalaY: 2, kepalaZ: 2, lenganR: 8, miring: .08, buka: .18, gerak: 'angguk'}),
  berdoa:    R(.3, .65, 0, 0, 0, {kepalaX: 9, kepalaY: 1, kepalaZ: 2, lenganL: 4, lenganR: 4, miring: .07, buka: .14, tutup: .4, gerak: 'ayun'}),
  tunduk:    R(.1, .4, 0, .2, 0, {kepalaX: 14, kepalaY: 4, kepalaZ: 3, badanX: 4, lenganL: -8, lenganR: -8, miring: .1, buka: .12, gerak: 'diam'}),
  kedinginan:R(.05, .2, 0, .15, .1, {kepalaY: 6, kepalaX: 2, kepalaZ: -3, lenganL: -8, lenganR: -8, miring: .07, buka: .24, tutup: .35, gerak: 'getar'}),
  kegerahan: R(.1, .25, 0, .05, .15, {kepalaY: 2, kepalaX: -3, kepalaZ: -5, bolaY: .1, miring: -.08, buka: .38, gerak: 'ayun'}),
  berbisik:  R(.5, .45, 0, 0, 0, {kepalaY: 4, kepalaX: -7, kepalaZ: 7, lenganR: 5, miring: .12, buka: .14, gerak: 'ayun'}),
  merajuk:   R(.1, .1, .65, .25, .05, {kepalaY: 11, kepalaX: 3, kepalaZ: -7, badanZ: -3, lenganL: 3, lenganR: 3, miring: -.14, buka: .18, gerak: 'geleng'}),
  menunjuk:  R(.5, .35, 0, 0, .2, {kepalaY: 3, kepalaX: -8, kepalaZ: 3, badanX: 3, lenganR: 8, miring: .05, buka: .28, gerak: 'ayun'}),
  menari:    R(.8, .5, 0, 0, .1, {kepalaY: 3, kepalaX: -4, kepalaZ: 7, badanZ: 5, lenganL: 4, lenganR: 4, miring: .13, buka: .5, gerak: 'goyang'}),
  genit:     R(.7, .45, 0, 0, .05, {kepalaY: -4, kepalaX: -3, kepalaZ: -7, lenganR: 6, miring: -.17, buka: .25, gerak: 'goyang'}),
  menghibur: R(.9, .45, 0, 0, .1, {kepalaY: 2, kepalaX: 3, kepalaZ: 5, lenganL: 4, lenganR: 4, miring: .12, buka: .6, gerak: 'lompat'}),
  gemas:        R(.7, .55, 0, .05, .05, {bolaY: .35, kepalaY: -5, kepalaX: -4, kepalaZ: -6, lenganL: -10, lenganR: -10, miring: -.13, buka: .35, gerak: 'goyang'}),
  tersipu:      R(.55, .3, 0, .15, .1, {bolaX: -.3, kepalaY: -8, kepalaX: 6, kepalaZ: -7, badanY: -4, lenganL: -10, lenganR: -10, miring: -.12, buka: .1, gerak: 'ayun'}),
  ngakak:       R(1, .3, 0, 0, .1, {kepalaY: 2, kepalaX: 4, kepalaZ: 5, badanY: 2, badanX: -3, miring: .09, buka: .9, gerak: 'lompat'}),
  sinis:        R(.05, .15, .25, .05, .25, {bolaX: -.65, bolaY: -.1, kepalaY: -10, kepalaX: 2, kepalaZ: 6, badanY: -3, miring: .07, buka: .07, gerak: 'ayun'}),
  syok:         R(0, 0, 0, .05, 1, {bolaY: .2, kepalaX: -8, kepalaZ: -4, badanY: -3, lenganL: 9, lenganR: 9, miring: .02, buka: .95, gerak: 'lompat'}),
  melotot:      R(.05, .15, 0, 0, .65, {bolaX: .35, bolaY: .1, kepalaY: 8, kepalaX: -5, kepalaZ: -6, miring: .13, buka: .35, gerak: 'ayun'}),
  patahhati:    R(.05, .05, .1, 1, .15, {bolaY: -.35, kepalaY: -2, kepalaX: 8, kepalaZ: 4, badanX: -2, lenganL: -10, lenganR: -10, miring: .14, buka: .4, gerak: 'goyang'}),
  jatuhcinta:   R(.6, .35, 0, 0, .55, {bolaX: .15, bolaY: .3, kepalaY: 3, kepalaX: -5, kepalaZ: 5, lenganL: -10, lenganR: -10, miring: .09, buka: .5, gerak: 'ayun'}),
  ngorok:       R(0, .45, 0, .1, 0, {miring: .18, buka: .55, tutup: .35, kepalaY: -4, kepalaX: 5, bolaY: -.3, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  sakit:        R(.05, .05, .1, .2, .35, {bolaX: -.45, bolaY: .45, kepalaY: -6, kepalaX: 4, kepalaZ: 10, badanZ: 5, miring: .13, buka: .3, gerak: 'goyang'}),
  fokus:        R(.1, .25, 0, .05, .25, {bolaX: -.55, bolaY: .6, kepalaY: -8, kepalaX: -4, kepalaZ: 5, miring: .06, buka: .05, lenganL: -10, gerak: 'ayun'}),
  tekad:        R(.75, .2, .1, 0, .25, {kepalaY: 2, kepalaX: -4, kepalaZ: -3, badanY: 4, lenganL: 3, lenganR: 3, miring: -.01, buka: .35, gerak: 'lompat'}),
  pasrah:       R(.05, .05, .1, .9, .1, {bolaY: -.55, kepalaX: 10, kepalaZ: 4, lenganL: -10, lenganR: -10, miring: .03, buka: .16, gerak: 'ayun'}),
  lelah:        R(0, .45, 0, .1, 0, {miring: .07, buka: .2, tutup: .35, kepalaY: -4, kepalaX: 5, bolaY: -.3, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  ceria:        R(1, .35, 0, 0, .2, {kepalaX: -3, lenganL: 2, lenganR: 2, miring: .15, buka: .53, gerak: 'lompat'}),
  damai:        R(.45, .75, 0, 0, 0, {kepalaX: -1, bolaY: .12, miring: .04, buka: .05, gerak: 'ayun'}),
  nakal:        R(.6, .25, .05, 0, .15, {bolaX: .35, kepalaY: 6, kepalaX: -3, kepalaZ: 6, lenganR: 6, miring: .1, buka: .43, gerak: 'goyang'}),
  iri:          R(.05, .1, .45, .35, .1, {bolaX: .6, bolaY: -.05, kepalaY: 10, kepalaX: 2, kepalaZ: -5, badanY: 3, lenganL: -10, lenganR: -10, miring: -.05, buka: .2, gerak: 'ayun'}),
  waspada:      R(.05, .1, .45, .05, .05, {bolaX: -.25, kepalaY: -4, kepalaX: 1, badanY: 2, lenganL: -8, lenganR: -8, miring: .06, buka: .09, gerak: 'diam'}),
  merinding:    R(0, 0, .05, .35, .7, {bolaX: -.35, bolaY: -.3, kepalaY: -6, kepalaX: 3, kepalaZ: -4, badanY: -4, badanZ: -3, lenganL: -10, lenganR: -10, miring: -.03, buka: .38, gerak: 'getar'}),
  terkesima:    R(.55, .3, 0, 0, .65, {bolaY: .25, kepalaY: 2, kepalaX: -6, kepalaZ: 4, miring: .13, buka: .4, gerak: 'ayun'}),
  ngopi:        R(.55, .35, 0, 0, .1, {kepalaY: 3, kepalaX: 2, kepalaZ: 4, miring: .14, buka: .35, gerak: 'angguk'}),
  membaca:      R(.1, .25, 0, .05, .25, {bolaX: -.55, bolaY: .6, kepalaY: -8, kepalaX: -4, kepalaZ: 5, miring: .17, buka: .07, lenganL: -10, gerak: 'ayun'}),
  pamit:        R(.65, .35, 0, 0, .05, {kepalaY: 4, kepalaX: -3, kepalaZ: -5, miring: -.19, lenganR: 8, buka: .3, gerak: 'goyang'}),
  pesta:        R(1, .4, 0, 0, .15, {kepalaX: -4, kepalaZ: 4, lenganL: 4, lenganR: 4, miring: .17, buka: .58, gerak: 'lompat'}),
  ngintip:      R(.25, .25, 0, 0, .45, {bolaX: .55, bolaY: .25, kepalaY: 10, kepalaX: -4, kepalaZ: 5, miring: .09, buka: .2, gerak: 'ayun'}),
  mewek:        R(.05, .05, .1, 1, .15, {bolaY: -.35, kepalaY: -2, kepalaX: 8, kepalaZ: 4, badanX: -2, lenganL: -10, lenganR: -10, miring: .04, buka: .72, gerak: 'goyang'}),
  detektif:     R(.05, .15, .25, .05, .25, {bolaX: -.65, bolaY: -.1, kepalaY: -10, kepalaX: 2, kepalaZ: 6, badanY: -3, miring: .17, buka: .05, gerak: 'ayun'}),
  main:         R(.75, .2, .1, 0, .25, {kepalaY: 2, kepalaX: -4, kepalaZ: -3, badanY: 4, lenganL: 3, lenganR: 3, miring: -.11, buka: .45, gerak: 'lompat'}),
  selfie:       R(.7, .35, 0, 0, .1, {kepalaY: -5, kepalaX: -2, kepalaZ: -6, lenganL: 8, miring: -.1, buka: .45, gerak: 'goyang'}),
  syukur:       R(.55, .4, 0, .5, .15, {bolaY: .25, kepalaX: 3, kepalaZ: 5, lenganL: -10, lenganR: -10, miring: .09, buka: .16, gerak: 'ayun'}),
  menyemangati: R(.9, .45, 0, 0, .1, {kepalaY: 2, kepalaX: 3, kepalaZ: 5, lenganL: 4, lenganR: 4, miring: .07, buka: .7, gerak: 'lompat'}),
};

const GESTUR = ['diam', 'dengar', 'pikir', 'bicara', 'lambai', 'tepuk', 'hormat', 'tunduk',
  'doa', 'tunjuk', 'hati', 'buka', 'tari', 'tutupmuka', 'mohon'];
const GESTUR_MOOD = {
  sapa: 'lambai', hormat: 'hormat', berdoa: 'doa', tunduk: 'tunduk', menunjuk: 'tunjuk', menari: 'tari',
  menghibur: 'tepuk', genit: 'hati', merajuk: 'tutupmuka', kedinginan: 'tutupmuka', kegerahan: 'buka', berbisik: 'buka',
};
function gesturBawaan(status, mood) {
  if (status === 'berbicara') return 'bicara';
  if (status === 'berpikir') return 'pikir';
  if (status === 'mendengarkan') return 'dengar';
  if (status === 'siap') return GESTUR_MOOD[mood] || 'diam';
  return 'diam';
}

function visemeNormal(v) {
  if (!v || typeof v !== 'object') return null;
  return {
    vokal: ['a', 'i', 'u', 'e', 'o'].includes(v.vokal) ? v.vokal : null,
    faktor: batas(angka(v.faktor, 1), 0, 1),
    lebar: batas(angka(v.lebar, .5), 0, 1),
    bulat: batas(angka(v.bulat, 0), 0, 1),
    buka: batas(angka(v.buka, 0), 0, 1),
  };
}

function vrmDariViseme(v) {
  if (!v) return {ih: 0, ou: 0, ee: 0, oh: 0};
  const buka = batas(angka(v.buka, 0), 0, 1);
  if (v.vokal === 'i') return {ih: buka, ou: 0, ee: 0, oh: 0};
  // e/o carry a fallback for models without the VRM 1.0 `ee`/`oh` presets.
  if (v.vokal === 'e') return {ih: buka * .65, ou: 0, ee: buka * .85, oh: 0};
  if (v.vokal === 'u') return {ih: 0, ou: buka, ee: 0, oh: 0};
  if (v.vokal === 'o') return {ih: 0, ou: buka * .8, ee: 0, oh: buka * .8};
  return {ih: 0, ou: 0, ee: 0, oh: 0};
}

function normal(o = {}) {
  const sumber = o || {};
  const mood = RASA[sumber.mood] ? sumber.mood : 'santai';
  const status = ['tidur', 'siap', 'mendengarkan', 'berpikir', 'berbicara'].includes(sumber.status)
    ? sumber.status : mood === 'tidur' ? 'tidur' : 'siap';
  return {
    mood, status,
    t: angka(sumber.t, 0),
    ex: batas(angka(sumber.ex, 0), -1, 1),
    ey: batas(angka(sumber.ey, 0), -1, 1),
    mulut: batas(angka(sumber.mulut, 0), 0, 1),
    gestur: GESTUR.includes(sumber.gestur) ? sumber.gestur : gesturBawaan(status, mood),
    tenang: !!sumber.tenang,
    viseme: visemeNormal(sumber.viseme),
  };
}

// Pose murni (tanpa three.js) supaya ekspresi, gestur, dan pembekuan gerak bisa diuji.
// Tangan memakai target offset (satuan panjang lengan) dari bahu di ruang badan:
// X = kiri karakter, Y = atas, Z = depan. IK di muatTigaD mengubahnya jadi rotasi bahu/siku.
export function poseDari(sumber = {}, umurGestur = 0) {
  const st = normal(sumber);
  const r = RASA[st.mood] || RASA.santai;
  const tidur = st.status === 'tidur' || st.mood === 'tidur';
  const pikir = st.status === 'berpikir';
  const ngobrol = st.status === 'berbicara';
  const tenang = st.tenang;
  const faseKedip = (st.t + 900) % 4700;
  const kedipGanda = Math.floor((st.t + 900) / 4700) % 3 === 1 && faseKedip >= 330 && faseKedip < 425;
  const kedip = !tenang && (faseKedip < 135 || kedipGanda);

  const visemeAktif = ngobrol ? st.viseme : null;
  const buka = tidur ? 0 : batas(Math.max((r.buka || 0) * (ngobrol ? .35 : 1), ngobrol ? st.mulut * (visemeAktif ? visemeAktif.faktor : 1) : 0), 0, 1);
  const {ih, ou, ee, oh} = vrmDariViseme(visemeAktif);
  const tutup = batas(tidur ? 1 : (r.tutup || 0) + (kedip ? .9 : 0), 0, 1);

  let ayunX = 0, ayunY = 0, ayunZ = 0, naik = 0;
  if (!tenang) {
    const ms = st.t;
    if (r.gerak === 'getar') {
      ayunX += Math.sin(ms * .046) * 2.4 + Math.sin(ms * .113) * 1.1;
      ayunY += Math.sin(ms * .094) * 1.3;
      ayunZ += Math.sin(ms * .051) * 1.8;
    } else if (r.gerak === 'lompat') {
      ayunY -= Math.abs(Math.sin(ms * Math.PI / 320)) * 4.5;
      ayunZ += Math.sin(ms * .0065) * 2;
      naik = Math.abs(Math.sin(ms * Math.PI / 320)) * .045;
    } else if (r.gerak === 'angguk') {
      ayunY += Math.sin(ms * .012) * 8;
    } else if (r.gerak === 'geleng') {
      ayunX += Math.sin(ms * .013) * 10;
      ayunZ += Math.sin(ms * .013) * 2.5;
    } else if (r.gerak === 'goyang') {
      ayunX += Math.sin(ms * .007) * 4;
      ayunY += Math.sin(ms * .014) * 2;
      ayunZ += Math.sin(ms * .007) * 6;
    } else if (r.gerak === 'ayun') {
      ayunX += Math.sin(ms * .0017 + 1) * 1.6;
      ayunY += Math.sin(ms * .0042) * 1.6;
      ayunZ += Math.sin(ms * .0021) * 2.6;
    }
  }

  // kepalaX = angguk (turun positif), kepalaY = geleng (ke kiri karakter positif), kepalaZ = miring
  let kepalaX = batas(st.ey * 20 + (pikir ? 4 : 0) + (r.kepalaX || 0) + ayunY, -30, 30);
  let kepalaY = batas(st.ex * 24 + (pikir ? -5 : 0) + (r.kepalaY || 0) + ayunX, -30, 30);
  let kepalaZ = batas((r.miring || 0) * 90 - st.ex * 4 + (r.kepalaZ || 0) + ayunZ, -35, 35);
  // badanX = condong depan, badanY = putar, badanZ = miring samping
  let badanX = batas(-st.ey * 5 + (r.badanX || 0) - ayunY * .55, -12, 12);
  let badanY = batas(st.ex * 7 + (r.badanY || 0) + ayunX * .45, -10, 10);
  let badanZ = batas((r.miring || 0) * 55 + (r.badanZ || 0) + ayunZ * .65, -12, 12);

  // Tangan rileks di samping badan; petunjuk pose dari RASA menaikkan/membuka atau merapatkan tangan.
  const hL = angka(r.lenganL, 0), hR = angka(r.lenganR, 0);
  const naikL = Math.max(0, hL), rapatL = Math.min(0, hL);
  const naikR = Math.max(0, hR), rapatR = Math.min(0, hR);
  let tanganLX = 0.34 + naikL * .032 + rapatL * .004;
  let tanganLY = -0.89 + naikL * .085 + rapatL * .008;
  let tanganLZ = 0.10 + naikL * .020;
  let tanganRX = -(0.34 + naikR * .032 + rapatR * .004);
  let tanganRY = -0.89 + naikR * .085 + rapatR * .008;
  let tanganRZ = 0.10 + naikR * .020;
  let polLX = .45, polLY = -.82, polLZ = -.35;
  let polRX = -.45, polRY = -.82, polRZ = -.35;
  let putarL = 0, putarR = 0;

  if (!tenang) {
    const ms = st.t;
    if (r.gerak === 'lompat') {
      const b = Math.abs(Math.sin(ms * Math.PI / 320)) * .06;
      tanganLY += b; tanganRY += b;
    } else if (r.gerak === 'goyang') {
      const b = Math.sin(ms * .007) * .05;
      tanganLX += b; tanganRX += b;
    } else if (r.gerak === 'getar') {
      const b = Math.sin(ms * .046) * .025;
      tanganLX += b; tanganRX -= b;
    } else if (r.gerak === 'ayun') {
      const b = Math.sin(ms * .0017 + 1) * .02;
      tanganLZ += b; tanganRZ += b;
    } else if (r.gerak === 'geleng' || r.gerak === 'angguk') {
      const b = Math.sin(ms * .012) * .02;
      tanganLY += b; tanganRY += b;
    }
  }

  const umur = Math.max(0, angka(umurGestur, 0));
  const g = st.gestur;
  if (g === 'lambai') {
    // satu lambaian lalu kembali diam; tidak menumpuk walau status tidak berubah
    const k = tenang ? 1 : batas(umur / .25, 0, 1) * batas((2.6 - umur) / .6, 0, 1);
    if (k > 0) {
      const ay = tenang ? 0 : Math.sin(umur * 9);
      tanganRX = campur(tanganRX, -0.52 + ay * .14, k);
      tanganRY = campur(tanganRY, 0.42, k);
      tanganRZ = campur(tanganRZ, 0.30 + ay * .05, k);
      polRX = campur(polRX, -.62, k);
      polRY = campur(polRY, -.68, k);
      polRZ = campur(polRZ, -.18, k);
      kepalaZ -= 5 * k;
      kepalaY -= 3 * k;
      kepalaX -= 2 * k;
    }
  } else if (g === 'dengar') {
    tanganLX = 0.30; tanganLY = 0.10; tanganLZ = 0.14;
    polLX = 1.0; polLY = -.32; polLZ = -.10;
    putarL = 25;
    kepalaZ -= 7;
    kepalaY += 3;
    kepalaX += 2;
  } else if (g === 'pikir') {
    tanganRX = 0.10; tanganRY = -0.10; tanganRZ = 0.40;
    tanganLX = -0.18; tanganLY = -0.50; tanganLZ = 0.42;
    polRX = -.50; polRY = -.82; polRZ = .05;
    kepalaZ += 7;
    kepalaY -= 4;
    kepalaX -= 4;
  } else if (g === 'bicara') {
    const ay = tenang ? 0 : Math.sin(st.t * .006);
    const ay2 = tenang ? 0 : Math.sin(st.t * .008 + .6);
    const ay3 = tenang ? 0 : Math.sin(st.t * .008 + 1.9);
    tanganLX = 0.20 + ay * .06;
    tanganLY = -0.60 + ay2 * .08;
    tanganLZ = 0.42 + (tenang ? 0 : Math.sin(st.t * .005) * .06);
    tanganRX = -0.20 - ay * .06;
    tanganRY = -0.60 + ay3 * .08;
    tanganRZ = 0.42 + (tenang ? 0 : Math.sin(st.t * .005 + 1.1) * .06);
    kepalaX += 2;
  } else if (g === 'tepuk') {
    const bukaTangan = tenang ? .07 : .05 + Math.abs(Math.sin(umur * 11)) * .22;
    tanganLX = -0.24 + bukaTangan;
    tanganLY = -0.28;
    tanganLZ = 0.50;
    tanganRX = 0.24 - bukaTangan;
    tanganRY = -0.28;
    tanganRZ = 0.55;
    kepalaX += 2;
  } else if (g === 'hormat') {
    tanganRX = -0.05; tanganRY = 0.40; tanganRZ = 0.34;
    polRX = -.82; polRY = -.32; polRZ = -.22;
    kepalaX += tenang ? 5 : 5 + Math.sin(umur * 8) * 2;
  } else if (g === 'tunduk') {
    kepalaX += 22;
    badanX += 10;
    tanganLX = 0.30; tanganLY = -0.86; tanganLZ = 0.26;
    tanganRX = -0.30; tanganRY = -0.86; tanganRZ = 0.26;
  } else if (g === 'doa') {
    tanganLX = -0.10; tanganLY = -0.32; tanganLZ = 0.46;
    tanganRX = 0.10; tanganRY = -0.32; tanganRZ = 0.46;
    polLX = .45; polLY = -.82; polLZ = -.10;
    polRX = -.45; polRY = -.82; polRZ = -.10;
    kepalaX += 7;
  } else if (g === 'tunjuk') {
    tanganRX = -0.80; tanganRY = -0.05; tanganRZ = 0.34;
    polRX = -.35; polRY = -.88; polRZ = -.25;
    kepalaY -= 6;
    kepalaX += 1;
    badanY -= 4;
  } else if (g === 'hati') {
    tanganLX = -0.02; tanganLY = 0.66; tanganLZ = 0.24;
    tanganRX = 0.02; tanganRY = 0.66; tanganRZ = 0.24;
    polLX = .85; polLY = -.15; polLZ = -.10;
    polRX = -.85; polRY = -.15; polRZ = -.10;
    kepalaZ -= 8;
    kepalaX += 2;
  } else if (g === 'buka') {
    const ay = tenang ? 0 : Math.sin(umur * 3) * .03;
    tanganLX = 0.86 + ay; tanganLY = 0.06; tanganLZ = 0.22;
    tanganRX = -0.86 - ay; tanganRY = 0.06; tanganRZ = 0.22;
    polLX = .25; polLY = -.90; polLZ = -.30;
    polRX = -.25; polRY = -.90; polRZ = -.30;
    kepalaX -= 4;
  } else if (g === 'tari') {
    const ay = tenang ? .35 : Math.sin(umur * 6);
    const tL = (1 - ay) / 2, tR = (1 + ay) / 2;
    tanganLX = campur(0.68, 0.34, tL); tanganLY = campur(-0.08, 0.68, tL); tanganLZ = 0.30;
    tanganRX = campur(-0.68, -0.34, tR); tanganRY = campur(-0.08, 0.68, tR); tanganRZ = 0.30;
    kepalaZ += ay * 8;
    kepalaY += ay * 3;
    badanZ += ay * 4;
    badanY += ay * 5;
    if (!tenang) naik = Math.max(naik, Math.abs(Math.sin(umur * 6)) * .025);
  } else if (g === 'tutupmuka') {
    tanganLX = -0.14; tanganLY = 0.36; tanganLZ = 0.40;
    tanganRX = 0.14; tanganRY = 0.36; tanganRZ = 0.40;
    kepalaX += 6;
  } else if (g === 'diam' && st.mood === 'marah') {
    tanganLX = -0.01; tanganLY = -0.76; tanganLZ = 0.06;
    tanganRX = 0.01; tanganRY = -0.76; tanganRZ = 0.06;
    polLX = 1.0; polLY = .15; polLZ = -.35;
    polRX = -1.0; polRY = .15; polRZ = -.35;
  } else if (g === 'mohon') {
    tanganLX = -0.09; tanganLY = -0.08; tanganLZ = 0.46;
    tanganRX = 0.09; tanganRY = -0.08; tanganRZ = 0.46;
    polLX = .42; polLY = -.84; polLZ = -.10;
    polRX = -.42; polRY = -.84; polRZ = -.10;
    kepalaX += 8;
    kepalaZ += 4;
    badanX += 4;
  }

  let saccX = 0, saccY = 0;
  if (!tenang) {
    const ms = st.t;
    saccX = Math.sin(ms * .00053 + 1.7) * .09 + Math.sin(ms * .00027) * .07;
    saccY = Math.sin(ms * .00041 + .4) * .06 + Math.cos(ms * .00023) * .05;
  }
  const tatapX = batas(st.ex * .9 + (pikir ? -.25 : 0) + (r.bolaX || 0) * .45 + saccX, -1.2, 1.2);
  const tatapY = batas(-st.ey * .65 + (pikir ? .35 : 0) + (r.bolaY || 0) * .45 + saccY, -1.2, 1.2);

  return {
    happy: batas(r.happy, 0, 1),
    relaxed: batas(r.relaxed, 0, 1),
    angry: batas(r.angry, 0, 1),
    sad: batas(r.sad, 0, 1),
    surprised: batas(r.surprised, 0, 1),
    blink: tutup,
    aa: buka,
    ih,
    ou,
    ee: batas(ee, 0, 1),
    oh: batas(oh, 0, 1),
    kepalaX: batas(kepalaX, -35, 35),
    kepalaY: batas(kepalaY, -35, 35),
    kepalaZ: batas(kepalaZ, -40, 40),
    badanX: batas(badanX, -12, 12),
    badanY: batas(badanY, -10, 10),
    badanZ: batas(badanZ, -12, 12),
    tanganLX: batas(tanganLX, -1.2, 1.2),
    tanganLY: batas(tanganLY, -1.2, 1.2),
    tanganLZ: batas(tanganLZ, -1.2, 1.2),
    tanganRX: batas(tanganRX, -1.2, 1.2),
    tanganRY: batas(tanganRY, -1.2, 1.2),
    tanganRZ: batas(tanganRZ, -1.2, 1.2),
    sikuLX: batas(polLX, -1, 1),
    sikuLY: batas(polLY, -1, 1),
    sikuLZ: batas(polLZ, -1, 1),
    sikuRX: batas(polRX, -1, 1),
    sikuRY: batas(polRY, -1, 1),
    sikuRZ: batas(polRZ, -1, 1),
    putarL: batas(putarL, -90, 90),
    putarR: batas(putarR, -90, 90),
    tatapX, tatapY,
    naik: batas(naik, 0, .08),
  };
}

// Bingkai kamera untuk seluruh tubuh. tata memindahkan kamera sehingga karakter
// bergeser di layar dan mendekat/menjauh sesuai skala.
export function kamera3D(w, h, bingkai = null, tata = null, orbit = null) {
  const t = tataDari(tata);
  const rasio = Math.max(.1, (w || 1) / Math.max(1, h || 1));
  const fov = 30;
  const tan = Math.tan(fov * D / 2);
  const b = bingkai && typeof bingkai === 'object' ? bingkai : {};
  const lebar = Math.max(.2, angka(b.lebar, 1));
  const tinggi = Math.max(.2, angka(b.tinggi, 1.7));
  const p = b.pusat && typeof b.pusat === 'object' ? b.pusat : {};
  const pusat = {x: angka(p.x, 0), y: angka(p.y, tinggi / 2), z: angka(p.z, 0)};
  const distDasar = Math.max((tinggi * 1.20) / (2 * tan), ((lebar * .66) / rasio) / (2 * tan));
  const dist = distDasar / t.skala;
  const tinggiTampak = 2 * dist * tan;
  const lebarTampak = tinggiTampak * rasio;
  const tx = pusat.x - t.x / 100 * lebarTampak;
  const ty = pusat.y - t.y / 100 * tinggiTampak;
  const ob = orbitDari(orbit);
  const yaw = ob.yaw * D, pitch = ob.pitch * D;
  return {
    fov,
    posisi: {
      x: tx + Math.sin(yaw) * Math.cos(pitch) * dist,
      y: ty + Math.sin(pitch) * dist,
      z: pusat.z + Math.cos(yaw) * Math.cos(pitch) * dist,
    },
    target: {x: tx, y: ty, z: pusat.z},
    dist,
  };
}

// Zona sentuh dari titik-titik proyeksi (piksel CSS) supaya sama dengan yang tampak.
export function zonaDari(titik, x, y) {
  if (!titik || !titik.kepala) return null;
  const pusatX = angka(titik.pinggul?.x, angka(titik.dada?.x, titik.kepala.x));
  const skala = Math.max(1, Math.hypot(titik.kepala.x - pusatX, titik.kepala.y - angka(titik.pinggul?.y, titik.kepala.y + 200)));
  const rKepala = skala * .17;
  const rTangan = skala * .11;
  for (const [nama, sisi] of [['tanganL', 1], ['tanganR', -1]]) {
    const p = titik[nama];
    if (p && Math.hypot(x - p.x, y - p.y) < rTangan) return {zona: 'tangan', sisi};
  }
  const dx = x - titik.kepala.x, dy = y - titik.kepala.y;
  if (Math.hypot(dx, dy) < rKepala) {
    if (dy < -rKepala * .35) return {zona: 'kepala'};
    if (Math.abs(dx) > rKepala * .45) return {zona: 'pipi', sisi: dx < 0 ? -1 : 1};
    if (Math.abs(dx) < rKepala * .2 && dy > -rKepala * .05) return {zona: 'hidung'};
    return {zona: 'wajah'};
  }
  const leher = titik.leher || titik.kepala, pinggul = titik.pinggul || titik.dada;
  if (leher && pinggul) {
    const atas = Math.min(leher.y, pinggul.y), bawah = Math.max(leher.y, pinggul.y) + skala * .1;
    const pusatBadan = angka(titik.dada?.x, leher.x);
    const lebarBadan = skala * .3;
    if (y > atas && y < bawah && Math.abs(x - pusatBadan) < lebarBadan) {
      return {zona: Math.abs(x - pusatBadan) > lebarBadan * .6 ? 'bahu' : 'jaga'};
    }
    if (y >= bawah && y < bawah + skala * .5 && Math.abs(x - pinggul.x) < skala * .16) return {zona: 'kaki'};
  }
  return null;
}

// Indeks kualitas hanya turun saat frame melambat (tanpa naik-turun).
export function kualitasBerikut(indeks, rataMs, maks = 3) {
  const i = batas(Math.floor(angka(indeks, 0)), 0, Math.max(0, angka(maks, 3)));
  return angka(rataMs, 0) > 38 ? Math.min(Math.max(0, angka(maks, 3)), i + 1) : i;
}

function latar(g, w, h, d, tenang, panggung = PANGGUNG_BAWAAN) {
  const pg = panggungDari(panggung), tema = TEMA_PANGGUNG[pg.tema];
  const terang = pg.cahaya / 100, kontras = batas(1 + pg.kontras / 100, .4, 1.6);
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, tema.atas); bg.addColorStop(.55, tema.tengah); bg.addColorStop(1, tema.bawah);
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  if (terang !== 1) {
    g.fillStyle = terang > 1 ? `rgba(255,255,255,${batas((terang - 1) * .12, 0, .2)})` : `rgba(0,0,0,${batas((1 - terang) * .4, 0, .25)})`;
    g.fillRect(0, 0, w, h);
  }
  const halo = g.createRadialGradient(w / 2, h * .4, 10, w / 2, h * .46, Math.max(w, h) * .56);
  halo.addColorStop(0, `rgba(${tema.halo.join(',')},${batas(.18 * terang * kontras, .02, .5)})`);
  halo.addColorStop(.5, `rgba(${tema.halo2.join(',')},${batas(.1 * terang * kontras, .01, .4)})`);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = halo; g.fillRect(0, 0, w, h);
  const nor = Math.min(w, h);
  g.save();
  g.lineWidth = 1.5;
  g.strokeStyle = `rgba(${tema.garis.join(',')},${batas(.14 * terang, .05, .24)})`;
  g.beginPath(); g.ellipse(w / 2, h * .78, nor * .34, nor * .09, 0, 0, 7); g.stroke();
  g.strokeStyle = `rgba(${tema.garis.join(',')},${batas(.07 * terang, .03, .14)})`;
  g.beginPath(); g.ellipse(w / 2, h * .78, nor * .43, nor * .12, 0, 0, 7); g.stroke();
  for (let i = 0; i < 24; i++) {
    const x = w * ((i * .379 + .07) % 1) + (tenang ? 0 : Math.sin(d * .35 + i) * w * .012);
    const dasar = h * ((i * .617 + .11) % 1);
    const y = ((dasar - (tenang ? 0 : d * .008 * (1 + i % 3))) % h + h) % h;
    const a = batas((.1 + (i % 4) * .05) * terang, .03, .3), r = 2 + (i % 5) * 1.3;
    g.globalAlpha = a;
    g.beginPath();
    if (i % 3 === 0) {
      const rr = r * 2.1;
      g.moveTo(x, y - rr); g.quadraticCurveTo(x, y, x + rr, y); g.quadraticCurveTo(x, y, x, y + rr);
      g.quadraticCurveTo(x, y, x - rr, y); g.quadraticCurveTo(x, y, x, y - rr); g.closePath();
      g.fillStyle = tema.bintang[0];
    } else { g.arc(x, y, r, 0, 7); g.fillStyle = tema.bintang[i % 2 ? 1 : 2]; }
    g.fill();
  }
  g.globalAlpha = 1;
  g.restore();
}

function kanvasTigaD(cv) {
  const k = document.createElement('canvas');
  k.id = 'tigad';
  k.setAttribute('aria-hidden', 'true');
  k.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;display:none;background:transparent';
  cv.after(k);
  return k;
}

// karakter: catatan dari karakter.js ({format, utama, berkas: {nama: Blob}}); kosong = karakter bawaan
export async function muatTigaD(karakter = null) {
  if (typeof document === 'undefined' || typeof window === 'undefined') throw new Error('Avatar 3D butuh browser');
  const cv = document.getElementById('c');
  if (!cv) throw new Error('Kanvas utama tidak ditemukan');

  let kanvas = kanvasTigaD(cv);

  let THREE = null, GLTFLoader = null, VRMLoaderPlugin = null, VRMUtils = null, VRMHumanoid = null;
  let renderer = null, scene = null, kamera = null, vrm = null, bingkai = null;
  let mati = false;
  let gpuHilang = false;
  kanvas.addEventListener('webglcontextlost', e => { e.preventDefault?.(); gpuHilang = true; });

  function bersihkan() {
    try { if (bayangan) { scene?.remove?.(bayangan); bayangan.geometry?.dispose?.(); bayangan.material?.map?.dispose?.(); bayangan.material?.dispose?.(); } } catch {}
    bayangan = null;
    cahayaUtama = cahayaIsi = cahayaRim = null;
    try { if (vrm && VRMUtils?.deepDispose) VRMUtils.deepDispose(vrm.scene); } catch {}
    try { vrm?.lepas?.(); } catch {}
    try {
      if (renderer) {
        const gl = renderer.getContext?.();
        renderer.dispose?.();
        gl?.getExtension?.('WEBGL_lose_context')?.loseContext?.();
      }
    } catch {}
    try { kanvas.remove(); } catch {}
    renderer = scene = kamera = vrm = null;
  }

  let simpul, tulang, istirahat, lengan, tatap, em, namaAda, bayangan = null;
  let cahayaUtama = null, cahayaIsi = null, cahayaRim = null;
  let lebarBayangan = 0, balik = 1;
  let yDasar = 0, rotasiDasar = 0;
  try {
    const [THREE_, {GLTFLoader: Loader}, {VRMLoaderPlugin: Plugin, VRMUtils: Utils, VRMHumanoid: Humanoid}] = await Promise.all([
      import('three'),
      import('three/addons/loaders/GLTFLoader.js'),
      import('@pixiv/three-vrm'),
    ]);
    THREE = THREE_; GLTFLoader = Loader; VRMLoaderPlugin = Plugin; VRMUtils = Utils; VRMHumanoid = Humanoid;
    // konteks WebGL bisa gagal sementara saat GPU sibuk; coba ulang dengan setelan lebih ringan
    let galatGL = null;
    const opsiGL = [
      {alpha: true, antialias: true, powerPreference: 'high-performance'},
      {alpha: true, antialias: true, powerPreference: 'default'},
      {alpha: true, antialias: false, powerPreference: 'default'},
    ];
    for (let a = 0; a < opsiGL.length && !renderer; a++) {
      if (a > 0) {
        try { kanvas.remove(); } catch {}
        await new Promise(r => setTimeout(r, 120 * a));
        kanvas = kanvasTigaD(cv);
      }
      try { renderer = new THREE.WebGLRenderer({canvas: kanvas, ...opsiGL[a]}); }
      catch (e) { galatGL = e; }
    }
    if (!renderer) {
      const pesanGL = String(galatGL?.message || '').replace(/\.+$/, '');
      throw new Error('Konteks WebGL gagal dibuat untuk mode 3D' + (pesanGL ? ': ' + pesanGL : '') + '. Tutup tab lain atau muat ulang halaman, lalu coba lagi.');
    }
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    scene = new THREE.Scene();
    kamera = new THREE.PerspectiveCamera(30, 1, .05, 50);
    scene.add(kamera);
    const cahaya = new THREE.DirectionalLight(0xffffff, Math.PI);
    cahaya.position.set(1, 1, 1).normalize();
    scene.add(cahaya);
    const isi = new THREE.AmbientLight(0xffffff, .35);
    scene.add(isi);
    const rim = new THREE.DirectionalLight(0x9ec4ff, 1.1);
    rim.position.set(-.7, .8, -1).normalize();
    scene.add(rim);
    cahayaUtama = cahaya; cahayaIsi = isi; cahayaRim = rim;

    if (karakter?.format === 'fbx') {
      vrm = await (await import('/fbx3d.js')).muatFbx({THREE, VRMHumanoid, karakter});
    } else {
      const pemuat = new GLTFLoader();
      pemuat.register(parser => new VRMLoaderPlugin(parser));
      const gltf = karakter
        ? await pemuat.parseAsync(await karakter.berkas[karakter.utama].arrayBuffer(), '')
        : await pemuat.loadAsync(MODEL).catch(() => pemuat.loadAsync(MODEL_CADANGAN));
      vrm = gltf.userData?.vrm;
      if (!vrm || !vrm.scene) throw new Error('Model VRM tidak valid');
      VRMUtils.removeUnnecessaryVertices?.(gltf.scene);
      VRMUtils.combineSkeletons?.(gltf.scene);
      VRMUtils.combineMorphs?.(vrm);
      if (vrm.meta?.metaVersion === '0') VRMUtils.rotateVRM0?.(vrm);
    }
    // VRM 0.x menghadap -Z lalu diputar 180°: sumbu X dan Z tulangnya terbalik
    balik = vrm.meta?.metaVersion === '0' ? -1 : 1;
    vrm.scene.traverse(o => { o.frustumCulled = false; });
    scene.add(vrm.scene);
    yDasar = vrm.scene.position.y;

    vrm.scene.updateMatrixWorld(true);
    const kotak = new THREE.Box3().setFromObject(vrm.scene);
    const ukuran = new THREE.Vector3(), pusat = new THREE.Vector3();
    kotak.getSize(ukuran); kotak.getCenter(pusat);
    bingkai = {lebar: Math.max(.1, ukuran.x, ukuran.z), tinggi: Math.max(.1, ukuran.y), pusat: {x: pusat.x, y: pusat.y, z: pusat.z}};
    rotasiDasar = vrm.scene.rotation.y;

    lebarBayangan = Math.max(.6, bingkai.lebar * 1.5);
    const kanvasBayangan = document.createElement('canvas');
    kanvasBayangan.width = kanvasBayangan.height = 96;
    const gb = kanvasBayangan.getContext?.('2d');
    if (gb) {
      const grad = gb.createRadialGradient(48, 48, 2, 48, 48, 46);
      grad.addColorStop(0, 'rgba(0,0,0,.72)');
      grad.addColorStop(.55, 'rgba(0,0,0,.32)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      gb.fillStyle = grad;
      gb.fillRect(0, 0, 96, 96);
    }
    const teksturBayangan = new THREE.CanvasTexture(kanvasBayangan);
    const bahanBayangan = new THREE.MeshBasicMaterial({map: teksturBayangan, transparent: true, opacity: .58, depthWrite: false});
    bayangan = new THREE.Mesh(new THREE.PlaneGeometry(lebarBayangan, lebarBayangan * .58), bahanBayangan);
    bayangan.rotation.x = -Math.PI / 2;
    bayangan.position.set(pusat.x, kotak.min.y + .006, pusat.z);
    scene.add(bayangan);

    const raw = n => { try { return vrm.humanoid?.getRawBoneNode?.(n) || null; } catch { return null; } };
    const norm = n => { try { return vrm.humanoid?.getNormalizedBoneNode?.(n) || null; } catch { return null; } };
    simpul = {
      kepala: raw('head'), leher: raw('neck'),
      dada: raw('upperChest') || raw('chest') || raw('spine'),
      pinggul: raw('hips'), tanganL: raw('leftHand'), tanganR: raw('rightHand'),
    };
    tulang = {
      kepala: norm('head'), leher: norm('neck'),
      dada: norm('upperChest') || norm('chest') || norm('spine'),
      dadaTengah: norm('chest') || norm('upperChest') || norm('spine'),
      tulangBelakang: norm('spine') || norm('chest'),
      lenganL: norm('leftUpperArm'), lenganR: norm('rightUpperArm'),
      sikuL: norm('leftLowerArm'), sikuR: norm('rightLowerArm'),
      tanganL: norm('leftHand'), tanganR: norm('rightHand'),
    };
    istirahat = {};
    for (const k in tulang) if (tulang[k]) istirahat[k] = tulang[k].quaternion.clone();
    // tulang normalized: lengan kiri ke +X, jadi menekuk ke bawah = putar Z negatif
    for (const [sisi, arah] of [['left', -1], ['right', 1]]) {
      ['Index', 'Middle', 'Ring', 'Little'].forEach((nama, i) => {
        for (const ruas of ['Proximal', 'Intermediate', 'Distal']) {
          const b = norm(sisi + nama + ruas);
          if (b) b.rotation.z = balik * arah * (16 + i * 5) * D;
        }
      });
    }
    lengan = {};
    for (const s2 of ['L', 'R']) {
      const bahu = tulang['lengan' + s2], bawah = tulang['siku' + s2], tangan = tulang['tangan' + s2];
      if (!bahu || !bawah || !tangan) continue;
      const l1 = bawah.position.length() || .22, l2 = tangan.position.length() || .215;
      lengan[s2] = {
        bahu, bawah, tangan, l1, l2, total: l1 + l2,
        restDir: bawah.position.clone().normalize(), restDirB: tangan.position.clone().normalize(),
        restBahu: istirahat['lengan' + s2].clone(), restBawah: istirahat['siku' + s2].clone(),
        restTangan: istirahat['tangan' + s2].clone(),
      };
    }

    // model tanpa rangka manusia: titik sentuh perkiraan supaya tetap bisa disapa
    if (!simpul.kepala) {
      const titik = y => { const o = new THREE.Object3D(); o.position.set(pusat.x, kotak.min.y + ukuran.y * y, pusat.z); vrm.scene.add(o); return o; };
      simpul = {kepala: titik(.84), leher: titik(.74), dada: titik(.62), pinggul: titik(.45)};
    }

    tatap = new THREE.Object3D();
    kamera.add(tatap);
    if (vrm.lookAt) vrm.lookAt.target = tatap;

    em = vrm.expressionManager || null;
    namaAda = {};
    for (const n of ['happy', 'relaxed', 'angry', 'sad', 'surprised', 'blink', 'aa', 'ih', 'ou', 'ee', 'oh']) {
      try { namaAda[n] = !!(em?.getExpression ? em.getExpression(n) : em?.expressionMap?.[n]); } catch { namaAda[n] = false; }
    }
  } catch (e) {
    bersihkan();
    throw e;
  }

  const awal = normal({});
  let target = poseDari(awal), kini = {...target};
  let lebar = Math.max(1, Math.round(cv.clientWidth || 1)), tinggi = Math.max(1, Math.round(cv.clientHeight || 1));
  let tataKini = tataDari(null);
  let orbitKini = orbitDari(null), orbitTarget = orbitDari(null);
  let sudutPutar = 0;
  let gesturKini = awal.gestur, gesturMulai = 0;
  let terakhirT = null, proyeksi = null;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const daftarKualitas = [...new Set([dpr, 1, .75, .5])].sort((a, b) => b - a);
  let indeksKualitas = 0, sampelKualitas = 0, jumlahMsKualitas = 0;
  renderer.setPixelRatio(daftarKualitas[0]);
  renderer.setSize(lebar, tinggi, false);
  kanvas.style.width = lebar + 'px';
  kanvas.style.height = tinggi + 'px';

  const eTmp = new THREE.Euler(), qTmp = new THREE.Quaternion();
  const ikS = new THREE.Vector3(), ikT = new THREE.Vector3(), ikE = new THREE.Vector3();
  const ikD = new THREE.Vector3(), ikP = new THREE.Vector3(), ikV = new THREE.Vector3();
  const ikQ = new THREE.Quaternion(), ikQB = new THREE.Quaternion(), ikX = new THREE.Vector3(1, 0, 0);
  const axisY = new THREE.Vector3(0, 1, 0);
  function aturTulang(nama, pitch, yaw, roll) {
    const b = tulang[nama];
    if (!b) return;
    eTmp.set(balik * pitch * D, yaw * D, balik * roll * D, 'YXZ');
    b.quaternion.copy(istirahat[nama] || b.quaternion).multiply(qTmp.setFromEuler(eTmp));
  }
  function ikLengan(s2, tx, ty, tz, px, py, pz, putar) {
    const a = lengan && lengan[s2];
    if (!a) return;
    a.bahu.getWorldPosition(ikS);
    ikT.set(tx * a.total, ty * a.total, tz * a.total).applyAxisAngle(axisY, sudutPutar).add(ikS);
    ikD.copy(ikT).sub(ikS);
    let dist = ikD.length();
    if (dist < 1e-5) { ikD.set(0, -1, 0); dist = 1e-5; } else ikD.divideScalar(dist);
    const minD = Math.max(.03, Math.abs(a.l1 - a.l2) + .02);
    dist = batas(dist, minD, a.total * .985);
    ikT.copy(ikS).addScaledVector(ikD, dist);
    ikP.set(px, py, pz).applyAxisAngle(axisY, sudutPutar);
    ikP.addScaledVector(ikD, -ikP.dot(ikD));
    if (ikP.lengthSq() < 1e-6) {
      ikP.set(s2 === 'L' ? 1 : -1, -.5, 0);
      ikP.addScaledVector(ikD, -ikP.dot(ikD));
    }
    ikP.normalize();
    const aa = (a.l1 * a.l1 - a.l2 * a.l2 + dist * dist) / (2 * dist);
    const hh = Math.sqrt(Math.max(0, a.l1 * a.l1 - aa * aa));
    ikE.copy(ikS).addScaledVector(ikD, aa).addScaledVector(ikP, hh);

    a.bahu.getWorldQuaternion(ikQ).invert();
    ikV.copy(ikE).sub(ikS).normalize().applyQuaternion(ikQ);
    a.bahu.quaternion.copy(a.restBahu).multiply(ikQB.setFromUnitVectors(a.restDir, ikV));

    a.bawah.getWorldQuaternion(ikQ).invert();
    ikV.copy(ikT).sub(ikE).normalize().applyQuaternion(ikQ);
    a.bawah.quaternion.copy(a.restBawah).multiply(ikQB.setFromUnitVectors(a.restDirB, ikV));
    a.tangan.quaternion.copy(a.restTangan);
    if (putar) a.tangan.quaternion.multiply(qTmp.setFromAxisAngle(ikX, balik * putar * D));
  }
  function terapkanTulang(p) {
    if (!vrm.humanoid) vrm.scene.rotation.set(p.kepalaX * .15 * D, vrm.scene.rotation.y + p.kepalaY * .4 * D, p.kepalaZ * .25 * D);
    aturTulang('kepala', p.kepalaX, p.kepalaY, p.kepalaZ);
    aturTulang('leher', p.kepalaX * .25, p.kepalaY * .25, p.kepalaZ * .25);
    aturTulang('tulangBelakang', p.badanX * .28, p.badanY * .28, p.badanZ * .28);
    aturTulang('dadaTengah', p.badanX * .34, p.badanY * .34, p.badanZ * .34);
    aturTulang('dada', p.badanX * .38, p.badanY * .38, p.badanZ * .38);
    for (const s2 of ['L', 'R']) {
      const a = lengan && lengan[s2];
      if (!a) continue;
      a.bahu.quaternion.copy(a.restBahu);
      a.bawah.quaternion.copy(a.restBawah);
      a.tangan.quaternion.copy(a.restTangan);
    }
    vrm.scene.updateMatrixWorld(true);
    ikLengan('L', p.tanganLX, p.tanganLY, p.tanganLZ, p.sikuLX, p.sikuLY, p.sikuLZ, p.putarL);
    ikLengan('R', p.tanganRX, p.tanganRY, p.tanganRZ, p.sikuRX, p.sikuRY, p.sikuRZ, p.putarR);
    vrm.scene.updateMatrixWorld(true);
  }

  function aturKamera(lw, lh) {
    kamera.aspect = lw / lh;
    kamera.updateProjectionMatrix();
    const k = kamera3D(lw, lh, bingkai, tataKini, orbitKini);
    kamera.position.set(k.posisi.x, k.posisi.y, k.posisi.z);
    kamera.lookAt(k.target.x, k.target.y, k.target.z);
    kamera.updateMatrixWorld(true);
  }

  const titikTmp = new THREE.Vector3();
  function ukurProyeksi() {
    const titik = {};
    for (const [nama, s] of Object.entries(simpul)) {
      if (!s) continue;
      s.getWorldPosition(titikTmp);
      if (nama === 'kepala') titikTmp.y += bingkai.tinggi * .045;
      const p = titikTmp.clone().project(kamera);
      titik[nama] = {x: (p.x * .5 + .5) * lebar, y: (-p.y * .5 + .5) * tinggi};
    }
    return titik;
  }

  function setEkspresi(nama, nilai) {
    if (!em || !namaAda[nama]) return;
    try { em.setValue(nama, batas(nilai, 0, 1)); } catch {}
  }

  function hentikan() {
    if (mati) return;
    mati = true;
    bersihkan();
    simpul = tulang = istirahat = lengan = em = namaAda = proyeksi = null;
    target = kini = {};
  }

  return {
    nama: '3d',
    gambar(g, w, h, o = {}) {
      // konteks hilang = kanvas putih; lempar supaya aplikasi kembali ke Kaomoji dengan pesan jelas
      if (gpuHilang) throw new Error('memori GPU penuh, mode 3D dimatikan');
      const st = normal(o);
      const panggung = panggungDari(o.panggung);
      latar(g, w, h, st.tenang ? 0 : st.t / 1000, st.tenang, panggung);
      if (mati || !renderer || !vrm || !scene || !kamera) return;
      if (typeof document !== 'undefined' && document.hidden) return;
      const lw = Math.max(1, Math.round(w)), lh = Math.max(1, Math.round(h));
      if (lw !== lebar || lh !== tinggi) {
        lebar = lw; tinggi = lh;
        renderer.setSize(lebar, tinggi, false);
        kanvas.style.width = lebar + 'px';
        kanvas.style.height = tinggi + 'px';
      }
      if (kanvas.style.display !== 'block') kanvas.style.display = 'block';
      kanvas.style.left = '0px'; kanvas.style.top = '0px';
      tataKini = tataDari(o.tata);
      orbitTarget = orbitDari(o.orbit);
      sudutPutar = normalisasiPutar(o.putar) * D;
      vrm.scene.rotation.y = rotasiDasar + sudutPutar;

      const terang = panggung.cahaya / 100, tema = TEMA_PANGGUNG[panggung.tema];
      if (cahayaUtama) {
        cahayaUtama.color.set(panggung.warna);
        cahayaUtama.intensity = Math.PI * terang * batas(1 + Math.max(0, panggung.kontras) / 120, .7, 1.5);
        const a = panggung.arah * D;
        cahayaUtama.position.set(Math.sin(a) * Math.SQRT2, 1, Math.cos(a) * Math.SQRT2).normalize();
      }
      if (cahayaIsi) {
        cahayaIsi.color.set(panggung.warna);
        cahayaIsi.intensity = batas(.35 * terang * (1 - Math.max(0, panggung.kontras) / 300), .12, .7);
      }
      if (cahayaRim) {
        cahayaRim.color.setHex(tema.rim);
        cahayaRim.intensity = batas(1.1 * terang * batas(1 + panggung.kontras / 200, .6, 1.4), .4, 2.2);
        const a = (panggung.arah - 45) * D, c = Math.cos(a), s = Math.sin(a);
        cahayaRim.position.set(-.7 * c - s, .8, .7 * s - c).normalize();
      }

      if (st.gestur !== gesturKini) { gesturKini = st.gestur; gesturMulai = st.t; }
      const umurGestur = Math.max(0, (st.t - gesturMulai) / 1000);
      target = poseDari(st, umurGestur);

      const deltaMs = terakhirT === null ? 16.7 : st.t - terakhirT;
      const dt = st.tenang ? 0 : batas(deltaMs / 1000, 0, .05);
      if (st.tenang) {
        kini = {...target};
        orbitKini = {...orbitTarget};
      } else {
        const k = 1 - Math.exp(-dt * 12);
        for (const nama in target) kini[nama] = campur(kini[nama] ?? target[nama], target[nama], k);
        const ko = 1 - Math.exp(-dt * 10);
        orbitKini = {yaw: campur(orbitKini.yaw, orbitTarget.yaw, ko), pitch: campur(orbitKini.pitch, orbitTarget.pitch, ko)};
      }
      vrm.scene.position.y = yDasar + kini.naik;
      if (bayangan) {
        bayangan.visible = panggung.bayangan;
        if (panggung.bayangan) {
          const naik = batas(kini.naik / .08, 0, 1);
          bayangan.scale.setScalar(1 - naik * .12);
          bayangan.material.opacity = .58 * (1 - naik * .45);
        }
      }
      aturKamera(lebar, tinggi);
      terapkanTulang(kini);
      tatap.position.set(kini.tatapX * .9, kini.tatapY * .6, 0);
      tatap.updateMatrixWorld(true);

      setEkspresi('happy', kini.happy);
      setEkspresi('relaxed', kini.relaxed);
      setEkspresi('angry', kini.angry);
      setEkspresi('sad', kini.sad);
      setEkspresi('surprised', kini.surprised);
      setEkspresi('blink', target.blink);
      setEkspresi('aa', target.aa);
      // ee/oh are VRM 1.0 presets; fall back to ih/ou on models that lack them.
      const pakaiEe = namaAda.ee && (target.ee || 0) > 0;
      setEkspresi('ih', pakaiEe ? 0 : (target.ih || 0));
      if (namaAda.ee) setEkspresi('ee', target.ee || 0);
      const pakaiOh = namaAda.oh && (target.oh || 0) > 0;
      setEkspresi('ou', pakaiOh ? 0 : (target.ou || 0));
      if (namaAda.oh) setEkspresi('oh', target.oh || 0);

      try { vrm.update(dt); } catch {}
      try { renderer.render(scene, kamera); } catch {}
      proyeksi = ukurProyeksi();

      // kualitas turun bertahap kalau frame melambat; berhenti di batas terendah
      if (!st.tenang && deltaMs > 0 && deltaMs < 500) {
        sampelKualitas++; jumlahMsKualitas += deltaMs;
        if (sampelKualitas >= 45) {
          const rata = jumlahMsKualitas / sampelKualitas;
          const berikut = kualitasBerikut(indeksKualitas, rata, daftarKualitas.length - 1);
          if (berikut !== indeksKualitas) {
            indeksKualitas = berikut;
            renderer.setPixelRatio(daftarKualitas[Math.min(indeksKualitas, daftarKualitas.length - 1)]);
            renderer.setSize(lebar, tinggi, false);
          }
          sampelKualitas = 0; jumlahMsKualitas = 0;
        }
      }
      terakhirT = st.t;
    },
    kena(x, y, w, h) {
      if (mati || !proyeksi) return null;
      const skalaX = Math.max(1, w || lebar) / lebar;
      const skalaY = Math.max(1, h || tinggi) / tinggi;
      const titik = {};
      for (const k in proyeksi) titik[k] = {x: proyeksi[k].x * skalaX, y: proyeksi[k].y * skalaY};
      return zonaDari(titik, x, y);
    },
    pegang(hit, x, y) {},
    lepas() {},
    hentikan,
  };
}
