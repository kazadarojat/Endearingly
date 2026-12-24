// Avatar Live2D Hiyori (Cubism 3) untuk mode Live2D di browser.
// Pustaka Cubism Core, PIXI, dan model berada di live2d/ (tidak di-commit).
const MODEL = '/live2d/models/hiyori/hiyori_free_t08.model3.json';
const SKRIP = [
  ['/live2d/core/pixi.min.js', () => window.PIXI],
  ['/live2d/core/live2dcubismcore.min.js', () => window.Live2DCubismCore],
  ['/live2d/core/pixi-live2d-display-cubism4.min.js', () => window.PIXI?.live2d?.Live2DModel],
];

const M = (mata, senyum, alis, bibir, pipi, miring = 0, buka = 0, kedip = 0, lain = null) =>
  ({mata, senyum, alis, bibir, pipi, miring, buka, kedip, ...(lain || {})});
const RASA = {
  tidur:     M(0, .1, -.1, -.3, 0, .16, 0, 0, {kepalaX: -5, kepalaY: 6, bolaY: -.25, lenganL: -10, lenganR: -10, badanX: -3, badanZ: 2}),
  ngantuk:   M(.3, .05, -.2, -.25, .12, .13, .35, 0, {mataL: .24, mataR: .36, kepalaX: -4, kepalaY: 5, bolaY: -.3, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  santai:    M(.95, .35, 0, .5, .25, .05, .04, 0, {kepalaX: 2, gerak: 'ayun'}),
  senyum:    M(.95, .75, .08, .95, .6, .1, .08, 0, {kepalaY: -2, gerak: 'ayun'}),
  kalem:     M(.7, .45, -.05, .55, .3, .09, .03, 0, {kepalaY: -1, bolaY: .12, gerak: 'ayun'}),
  melamun:   M(.8, .2, .15, .25, .2, .17, .05, 0, {alisL: -.3, alisR: .15, bolaX: .6, bolaY: .55, kepalaX: 8, kepalaY: -4, kepalaZ: 4, gerak: 'ayun'}),
  nyanyi:    M(.2, .9, .2, .85, .55, .14, .65, 0, {kepalaX: 4, kepalaY: -3, kepalaZ: 6, badanZ: 4, lenganL: -6, lenganR: 2, gerak: 'goyang'}),
  penasaran: M(1.12, .15, .05, .35, .25, .15, .32, 0, {mataL: 1.0, mataR: 1.15, alisL: -.65, alisR: .15, bolaX: .55, bolaY: .25, kepalaX: 10, kepalaY: -4, kepalaZ: 5, gerak: 'ayun'}),
  nguap:     M(.05, .35, -.45, -.4, .25, .1, 1, 0, {kepalaX: -3, kepalaY: 8, bolaY: -.4, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  kedip:     M(.05, .25, 0, .35, .25, .04, .02, 0, {}),
  kedipgoda: M(.95, .3, .15, .95, .8, -.18, .22, 0, {mataL: 0, senyumL: 1, mataR: 1.05, senyumR: .25, alisL: -.4, alisR: .2, kepalaX: -5, kepalaY: -2, kepalaZ: -4, gerak: 'goyang'}),
  lirik:     M(.55, .5, .15, .7, .6, .1, .05, 0, {alisL: -.35, alisR: .2, bolaX: .85, kepalaX: 10, kepalaY: 1, gerak: 'ayun'}),
  lihat:     M(1.02, .25, .05, .5, .3, .06, .08, 0, {bolaX: .25, bolaY: .15, kepalaX: 3, kepalaY: -1, gerak: 'ayun'}),
  hangat:    M(.85, .7, -.1, .85, .8, .14, .12, 0, {alisL: -.16, alisR: -.05, kepalaY: -3, kepalaZ: 4, gerak: 'ayun'}),
  bicara:    M(.98, .25, .06, .55, .25, .05, .2, 0, {kepalaX: 2, gerak: 'ayun'}),
  mikir:     M(.8, .05, .15, -.15, .15, .12, .02, 0, {alisL: -.35, alisR: .45, bolaX: -.55, bolaY: .6, kepalaX: -8, kepalaY: -4, kepalaZ: 5, lenganL: -10, gerak: 'ayun'}),
  senang:    M(.2, 1, .3, 1, .8, .1, .65, 0, {kepalaY: -3, lenganL: 2, lenganR: 2, gerak: 'lompat'}),
  sapa:      M(.95, .5, .2, 1, .6, -.14, .45, 0, {mataL: 0, senyumL: 1, mataR: 1.1, senyumR: .25, alisL: -.25, alisR: .25, kepalaX: 4, kepalaY: -3, kepalaZ: -5, lenganR: 8, gerak: 'goyang'}),
  sayang:    M(.3, 1, .15, 1, 1, .16, .3, 0, {kepalaX: 3, kepalaY: -4, kepalaZ: 5, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  malu:      M(.2, .95, -.3, .45, 1, -.17, .15, 0, {alisL: -.4, alisR: -.25, bolaX: -.3, kepalaX: -8, kepalaY: 6, kepalaZ: -7, badanX: -4, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  kaget:     M(1.2, 0, -.85, -.8, .15, -.04, .85, 0, {alisL: -.95, alisR: -.8, bolaY: .2, kepalaY: -8, kepalaZ: -4, badanX: -3, lenganL: 9, lenganR: 9, gerak: 'lompat'}),
  sedih:     M(.65, 0, -.95, -1.4, .1, .1, .12, 0, {alisL: -1, alisR: -.9, bolaY: -.55, bolaX: -.15, kepalaX: -3, kepalaY: 9, kepalaZ: 5, badanX: -2, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  peluk:     M(.12, 1, .1, .95, 1, .2, .15, 0, {kepalaY: 3, kepalaZ: 6, badanX: 2, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  ketawa:    M(.08, 1, .35, 1, .85, .15, 1, 0, {mataL: .05, mataR: .12, kepalaX: 2, kepalaY: 4, kepalaZ: 5, badanX: 2, badanY: 3, gerak: 'lompat'}),
  ngambek:   M(.85, .35, .8, -1.3, .65, -.15, .25, 0, {mataL: .22, mataR: .6, alisL: .95, alisR: .65, bolaX: .6, kepalaX: 12, kepalaY: 2, kepalaZ: -8, badanZ: -3, lenganL: -10, lenganR: -10, gerak: 'geleng'}),
  semangat:  M(1.15, .45, .35, .95, .55, -.06, .55, 0, {mataL: 1.1, mataR: 1.15, kepalaX: 2, kepalaY: -4, kepalaZ: -3, badanX: 4, lenganL: 3, lenganR: 3, gerak: 'lompat'}),
  makan:     M(.55, .75, .1, .75, .6, .1, .55, 0, {kepalaX: 3, kepalaY: 2, kepalaZ: 4, gerak: 'angguk'}),
  jaga:      M(1, .05, .55, -.6, .05, .02, .04, 0, {alisL: .6, alisR: .5, bolaX: -.25, kepalaX: -4, kepalaY: 1, badanX: 2, lenganL: -8, lenganR: -8}),
  bangga:    M(.15, .85, .1, 1, .5, -.08, .32, 0, {mataL: .12, mataR: .18, alisL: -.3, alisR: .3, kepalaX: 2, kepalaY: -13, kepalaZ: -5, bolaY: -.15, badanX: 4, lenganL: -8, lenganR: 4, gerak: 'ayun'}),
  jahil:     M(.9, .35, .1, .95, .65, .17, .35, 0, {mataL: 0, senyumL: 1, mataR: 1.05, senyumR: .15, alisL: -.55, alisR: .35, bolaX: .35, kepalaX: 6, kepalaY: -3, kepalaZ: 6, lenganR: 6, gerak: 'goyang'}),
  nangis:    M(.12, .2, -1, -1.5, .85, .09, .6, 0, {mataL: .1, mataR: .16, senyumL: .15, senyumR: .22, alisL: -1, alisR: -.95, bolaY: -.35, kepalaX: -2, kepalaY: 8, kepalaZ: 4, badanY: 2, lenganL: -10, lenganR: -10, gerak: 'goyang'}),
  terharu:   M(.85, .7, -.6, .55, 1, .14, .22, 0, {alisL: -.75, alisR: -.55, bolaY: .25, kepalaY: 3, kepalaZ: 5, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  takut:     M(1.1, 0, -.95, -1.1, .05, -.08, .5, 0, {alisL: -1, alisR: -.85, bolaX: -.35, bolaY: -.3, kepalaX: -6, kepalaY: 3, kepalaZ: -4, badanX: -4, badanZ: -3, lenganL: -10, lenganR: -10, gerak: 'getar'}),
  bingung:   M(1, .05, -.3, -.35, .2, .15, .3, 0, {alisL: -.65, alisR: .1, bolaX: .55, bolaY: .35, kepalaX: 9, kepalaY: 3, kepalaZ: 7, gerak: 'ayun'}),
  pusing:    M(.7, .05, -.35, -.55, .3, .18, .4, 0, {mataL: .5, mataR: .88, alisL: -.6, alisR: .25, bolaX: -.45, bolaY: .45, kepalaX: -6, kepalaY: 4, kepalaZ: 10, badanZ: 5, gerak: 'goyang'}),
  bosan:     M(.38, .05, -.05, -.5, .1, .13, .12, 0, {mataL: .3, mataR: .46, alisL: -.15, alisR: .1, bolaX: .65, kepalaX: 14, kepalaY: 2, kepalaZ: 5, gerak: 'ayun'}),
  cemburu:   M(.65, .05, .15, -.95, .85, -.1, .12, 0, {mataL: .45, mataR: .78, alisL: -.45, alisR: .55, bolaX: .6, bolaY: -.05, kepalaX: 10, kepalaY: 2, kepalaZ: -5, badanX: 3, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  marah:     M(.95, 0, 1, -1.45, .35, -.04, .8, 0, {mataL: .88, mataR: .98, alisL: 1, alisR: 1, bolaX: .15, bolaY: .05, kepalaX: 0, kepalaY: 4, badanX: 5, badanZ: -2, lenganL: 10, lenganR: 10, gerak: 'getar'}),
  kecewa:    M(.3, .05, -.85, -1.25, .05, .08, .08, 0, {alisL: -.95, alisR: -.75, bolaY: -.55, kepalaX: 0, kepalaY: 10, kepalaZ: 4, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  kagum:     M(1.2, .55, -.5, .75, .55, .08, .5, 0, {alisL: -.6, alisR: -.45, bolaY: .25, kepalaX: 2, kepalaY: -6, kepalaZ: 4, gerak: 'ayun'}),
  lapar:     M(1.15, .1, -.3, -.1, .55, .08, .55, 0, {alisL: -.55, alisR: .1, bolaY: -.35, bolaX: .35, kepalaX: 6, kepalaY: 3, kepalaZ: 4, gerak: 'ayun'}),
  jempol:    M(.95, .5, .2, 1, .7, .13, .5, 0, {mataL: 0, senyumL: 1, mataR: 1.05, senyumR: .3, alisL: -.3, alisR: .3, kepalaX: 5, kepalaY: -3, kepalaZ: 5, lenganR: 8, gerak: 'goyang'}),
  peace:     M(.95, .5, .2, 1, .7, -.16, .55, 0, {mataL: 0, senyumL: 1, mataR: 1.08, senyumR: .25, alisL: -.2, alisR: .3, kepalaX: -5, kepalaY: -2, kepalaZ: -6, lenganL: 8, gerak: 'goyang'}),
  cium:      M(.95, .5, -.05, .8, 1, -.15, .2, 0, {mataL: 0, senyumL: 1, mataR: 1.05, senyumR: .2, alisL: -.2, alisR: -.05, kepalaX: -4, kepalaY: 2, kepalaZ: -5, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  manja:     M(1.1, .45, -.55, .7, 1, -.18, .25, 0, {alisL: -.7, alisR: -.4, bolaY: .35, kepalaX: -5, kepalaY: -4, kepalaZ: -6, lenganL: -10, lenganR: -10, gerak: 'goyang'}),
  curiga:    M(.6, .05, 0, .1, .1, .12, .03, 0, {mataL: .28, mataR: .95, alisL: -.8, alisR: .4, bolaX: -.65, bolaY: -.1, kepalaX: -10, kepalaY: 2, kepalaZ: 6, badanX: -3, gerak: 'ayun'}),
  kesal:     M(.72, .02, .85, -.95, .2, -.09, .28, 0, {mataL: .58, mataR: .86, alisL: .95, alisR: .7, bolaX: .35, bolaY: -.05, kepalaX: 5, kepalaY: 3, kepalaZ: -4, badanX: 3, gerak: 'getar'}),
  gugup:     M(1.08, .05, -.8, -.45, .85, .08, .3, 0, {alisL: -.9, alisR: -.55, bolaX: .55, bolaY: .25, kepalaX: 7, kepalaY: 2, kepalaZ: 5, badanX: 2, lenganL: -10, lenganR: -10, gerak: 'getar'}),
  lega:      M(.15, 1, -.1, .85, .5, .1, .42, 0, {kepalaX: 2, kepalaY: 3, kepalaZ: 4, lenganL: -6, lenganR: -6, gerak: 'ayun'}),
  rindu:     M(.72, .35, -.55, .35, .9, .15, .12, 0, {alisL: -.65, alisR: -.45, bolaX: .35, bolaY: .45, kepalaX: 6, kepalaY: -4, kepalaZ: 4, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  murung:    M(.42, .02, -.9, -1.3, 0, .14, .05, 0, {alisL: -.95, alisR: -.85, bolaY: -.65, kepalaX: -2, kepalaY: 12, kepalaZ: 8, badanX: -3, badanZ: 2, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  panik:     M(1.2, 0, -1, -1.4, .25, -.1, 1, 0, {mataL: 1.12, mataR: 1.2, alisL: -1, alisR: -.75, bolaX: .5, bolaY: .2, kepalaX: -6, kepalaY: -4, kepalaZ: 8, badanX: -6, badanY: 3, lenganL: 10, lenganR: 10, gerak: 'getar'}),
  sombong:   M(.65, .25, 0, 1, .25, -.12, .05, 0, {mataL: .42, mataR: .95, alisL: -.55, alisR: .45, bolaX: .45, bolaY: -.3, kepalaX: 8, kepalaY: -10, kepalaZ: -6, badanX: 5, lenganL: -8, lenganR: -8, gerak: 'ayun'}),
  heran:     M(1.15, .05, -.25, .1, .2, .18, .5, 0, {alisL: -.75, alisR: -.15, bolaX: .35, bolaY: .1, kepalaX: 8, kepalaY: -5, kepalaZ: -6, gerak: 'ayun'}),
  berharap:  M(1.15, .4, -.6, .5, .9, .12, .2, 0, {alisL: -.75, alisR: -.5, bolaX: .25, bolaY: .5, kepalaX: 5, kepalaY: -6, kepalaZ: 5, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  kucing:    M(.12, 1, .2, 1, .8, .15, .35, 0, {alisL: -.25, alisR: .1, kepalaX: 4, kepalaY: 2, kepalaZ: 5, gerak: 'goyang'}),
  kenyang:   M(.15, 1, .05, 1, .8, -.09, .3, 0, {kepalaX: 3, kepalaY: 2, kepalaZ: -4, lenganL: -10, lenganR: -10, gerak: 'angguk'}),
  canggung:  M(1, .1, -.45, -.3, .95, -.13, .2, 0, {alisL: -.6, alisR: .05, bolaX: -.65, bolaY: -.25, kepalaX: -10, kepalaY: 4, kepalaZ: -6, badanX: -3, lenganL: -10, lenganR: -10, gerak: 'getar'}),
  jijik:     M(.45, 0, .75, -1.65, .05, -.14, .55, 0, {mataL: .15, mataR: .62, alisL: .95, alisR: .35, bolaX: .6, bolaY: -.2, kepalaX: -15, kepalaY: 6, kepalaZ: -9, badanX: -6, badanZ: -3, lenganL: 7, lenganR: -8, gerak: 'getar'}),
  bengong:   M(.98, .04, .05, -.15, .1, .11, .2, 0, {bolaX: -.15, bolaY: .45, kepalaX: 4, kepalaY: -4, kepalaZ: 3, gerak: 'ayun'}),
  takjub:    M(1.2, .25, -.65, .45, .55, -.06, .72, 0, {alisL: -.75, alisR: -.6, bolaY: .4, kepalaX: 0, kepalaY: -10, kepalaZ: -3, badanX: 3, lenganL: 4, lenganR: 4, gerak: 'lompat'}),
  menyesal:  M(.55, .05, -.9, -1.1, .35, .12, .22, 0, {alisL: -1, alisR: -.8, bolaY: -.5, kepalaX: -2, kepalaY: 12, kepalaZ: 6, badanX: -2, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  cuek:      M(.45, .04, .05, -.25, .05, .12, .02, 0, {mataL: .38, mataR: .5, alisL: -.4, alisR: .15, bolaX: .7, bolaY: .2, kepalaX: 14, kepalaY: -2, kepalaZ: 5, badanX: 2, gerak: 'ayun'}),
  menolak:   M(.12, .15, .7, -1.2, .15, -.07, .35, 0, {mataL: .08, mataR: .2, alisL: .8, alisR: .6, kepalaX: -8, kepalaY: 3, kepalaZ: -5, badanX: -4, badanZ: -3, lenganL: 6, lenganR: 6, gerak: 'geleng'}),
  setuju:    M(.95, .7, .08, .95, .55, .08, .45, 0, {kepalaX: 2, kepalaY: 4, kepalaZ: 3, bolaY: .1, lenganL: -4, lenganR: -4, gerak: 'angguk'}),
  terpesona: M(1.2, .35, -.55, .85, 1, .14, .4, 0, {alisL: -.65, alisR: -.45, bolaX: .15, bolaY: .3, kepalaX: 3, kepalaY: -5, kepalaZ: 5, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  menang:    M(.15, 1, .3, 1, .8, .12, .7, 0, {kepalaX: 2, kepalaY: -4, kepalaZ: 4, badanX: 3, lenganL: 6, lenganR: 6, gerak: 'lompat'}),
  hormat:    M(.8, .5, 0, .7, .45, .08, .18, 0, {kepalaX: 8, kepalaY: 2, kepalaZ: 2, lenganR: 8, gerak: 'angguk'}),
  berdoa:    M(.15, .55, -.05, .55, .5, .07, .14, 0, {kepalaX: 9, kepalaY: 1, kepalaZ: 2, lenganL: 4, lenganR: 4, gerak: 'ayun'}),
  tunduk:    M(.35, .35, -.45, .25, .55, .1, .12, 0, {kepalaX: 14, kepalaY: 4, kepalaZ: 3, badanX: 4, lenganL: -8, lenganR: -8, gerak: 'diam'}),
  kedinginan: M(.55, .25, -.5, -.15, .45, .07, .24, 0, {mataL: .4, mataR: .55, kepalaX: 6, kepalaY: 2, kepalaZ: -3, lenganL: -8, lenganR: -8, gerak: 'getar'}),
  kegerahan: M(.42, .25, -.3, -.1, .9, -.08, .38, 0, {mataL: .3, mataR: .5, kepalaX: 2, kepalaY: -3, kepalaZ: -5, bolaY: .1, gerak: 'ayun'}),
  berbisik:  M(.85, .4, .05, .45, .55, .12, .14, 0, {mataL: .04, senyumL: 1, mataR: 1.02, senyumR: .2, bolaX: .5, kepalaX: 4, kepalaY: -7, kepalaZ: 7, lenganR: 5, gerak: 'ayun'}),
  merajuk:   M(.55, .25, .75, -1.1, .8, -.14, .18, 0, {mataL: .2, mataR: .55, alisL: .9, alisR: .6, bolaX: .55, kepalaX: 11, kepalaY: 3, kepalaZ: -7, badanZ: -3, lenganL: 3, lenganR: 3, gerak: 'geleng'}),
  menunjuk:  M(1.05, .45, .2, .65, .4, .05, .28, 0, {bolaX: .5, kepalaX: 3, kepalaY: -8, kepalaZ: 3, badanX: 3, lenganR: 10, gerak: 'ayun'}),
  menari:    M(.35, .9, .25, .95, .75, .13, .5, 0, {kepalaX: 3, kepalaY: -4, kepalaZ: 7, badanZ: 5, lenganL: 7, lenganR: 7, gerak: 'goyang'}),
  genit:     M(1, .4, .15, .95, .9, -.17, .25, 0, {mataL: 0, senyumL: 1, mataR: 1.05, senyumR: .2, alisL: -.45, alisR: .25, bolaX: .55, kepalaX: -4, kepalaY: -3, kepalaZ: -7, lenganR: 6, gerak: 'goyang'}),
  menghibur: M(.25, 1, .3, .95, .7, .12, .6, 0, {mataL: .08, mataR: .15, kepalaX: 2, kepalaY: 3, kepalaZ: 5, lenganL: 6, lenganR: 6, gerak: 'lompat'}),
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

const batas = (n, a, b) => Math.max(a, Math.min(b, n));
const angka = (n, b) => typeof n === 'number' && Number.isFinite(n) ? n : b;
const tataDari = t => {
  const o = t && typeof t === 'object' ? t : {};
  return {x: batas(angka(o.x, 0), -50, 50), y: batas(angka(o.y, 0), -50, 50), skala: batas(angka(o.skala, 1), .5, 2)};
};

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
  };
}

function targetDari(st) {
  const r = RASA[st.mood] || RASA.santai;
  const tidur = st.status === 'tidur' || st.mood === 'tidur';
  const dengar = st.status === 'mendengarkan';
  const pikir = st.status === 'berpikir';
  const ngobrol = st.status === 'berbicara';
  const kedip = !st.tenang && (((st.t + 900) % 4700) < 135);
  let mataL = tidur ? 0 : batas(angka(r.mataL, r.mata), 0, 1.2);
  let mataR = tidur ? 0 : batas(angka(r.mataR, r.mata), 0, 1.2);
  if (r.kedip > 0) mataL = 0;
  else if (r.kedip < 0) mataR = 0;
  if (dengar) { mataL = Math.min(1.2, mataL * 1.05); mataR = Math.min(1.2, mataR * 1.05); }
  if (pikir) { mataL *= .9; mataR *= .9; }
  if (kedip && Math.min(mataL, mataR) > .55) { mataL = Math.min(mataL, .06); mataR = Math.min(mataR, .06); }
  const buka = Math.max(r.buka * (ngobrol ? .35 : 1), ngobrol ? st.mulut : 0);
  const tambahAlis = (pikir ? .15 : 0) + (dengar ? .08 : 0);
  const alisL = batas(angka(r.alisL, r.alis) + tambahAlis, -1, 1);
  const alisR = batas(angka(r.alisR, r.alis) + tambahAlis, -1, 1);
  const senyumL = batas(angka(r.senyumL, r.senyum) * 1.15, 0, 1);
  const senyumR = batas(angka(r.senyumR, r.senyum) * 1.15, 0, 1);
  const bibir = r.bibir > 0 ? Math.min(1, r.bibir * 1.12) : Math.max(-2, r.bibir * 1.45);
  let ayunX = 0, ayunY = 0, ayunZ = 0;
  if (!st.tenang) {
    const ms = st.t;
    if (r.gerak === 'getar') {
      ayunX += Math.sin(ms * .046) * 2.4 + Math.sin(ms * .113) * 1.1;
      ayunY += Math.sin(ms * .094) * 1.3;
      ayunZ += Math.sin(ms * .051) * 1.8;
    } else if (r.gerak === 'lompat') {
      ayunY -= Math.abs(Math.sin(ms * Math.PI / 320)) * 4.5;
      ayunZ += Math.sin(ms * .0065) * 2;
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
  const napas = st.tenang ? .35 : .5 + Math.sin(st.t * .0021) * .45;
  let lenganL = angka(r.lenganL, -5), lenganR = angka(r.lenganR, -5);
  let gKepalaX = 0, gKepalaY = 0, gKepalaZ = 0, gBadanX = 0, gBadanZ = 0;
  const sac = st.tenang ? 0 : Math.sin(st.t * .006);
  const sac2 = st.tenang ? 0 : Math.sin(st.t * .009);
  const g = st.gestur;
  if (g === 'lambai') { lenganR = 9 + sac2; gKepalaX += 3; }
  else if (g === 'dengar') { gKepalaZ += 3; gKepalaX += 2; }
  else if (g === 'pikir') { gKepalaX -= 4; gKepalaZ += 3; lenganL = Math.max(lenganL, 4); }
  else if (g === 'bicara') { lenganL = -3 + sac * 3; lenganR = 2 - sac * 3; gKepalaX += 1 + sac2; }
  else if (g === 'tepuk') { lenganL = 3 + sac2 * 4; lenganR = 3 - sac2 * 4; gKepalaX += 2; }
  else if (g === 'hormat') { lenganR = 9; gKepalaX += 6 + (st.tenang ? 0 : Math.sin(st.t * .012)); }
  else if (g === 'tunduk') { gKepalaX += 13; gBadanX += 3; lenganL = -8; lenganR = -8; }
  else if (g === 'doa') { gKepalaX += 8; lenganL = 4; lenganR = 4; }
  else if (g === 'tunjuk') { lenganR = 9.5 + sac * .8; gKepalaY -= 3; gKepalaX += 2; }
  else if (g === 'hati') { lenganL = 6; lenganR = 6; gKepalaZ += 5; gKepalaX += 3; }
  else if (g === 'buka') { lenganL = 9; lenganR = 9; gKepalaX -= 3; }
  else if (g === 'tari') { lenganL = 5 + sac2 * 4; lenganR = 5 - sac2 * 4; gBadanZ += sac * 4; gKepalaZ += sac2 * 5; }
  else if (g === 'tutupmuka') { lenganL = 8; lenganR = 8; gKepalaX += 7; }
  else if (g === 'mohon') { lenganL = 4; lenganR = 4; gKepalaX += 6; gKepalaZ += 3; }
  return {
    ParamEyeLOpen: mataL,
    ParamEyeROpen: mataR,
    ParamEyeLSmile: senyumL,
    ParamEyeRSmile: senyumR,
    ParamBrowLForm: alisL,
    ParamBrowRForm: alisR,
    ParamMouthForm: bibir,
    ParamMouthOpenY: tidur ? 0 : batas(buka, 0, 1),
    ParamCheek: batas(-r.pipi, -1, 0),
    ParamAngleX: batas(st.ex * 24 + (pikir ? -5 : dengar ? 4 : 0) + (r.kepalaX || 0) + ayunX + gKepalaX, -30, 30),
    ParamAngleY: batas(-st.ey * 20 + (pikir ? -5 : dengar ? 3 : 0) + (r.kepalaY || 0) + ayunY + gKepalaY, -30, 30),
    ParamAngleZ: batas(r.miring * 120 - st.ex * 4 + (dengar ? 4 : 0) + (r.kepalaZ || 0) + ayunZ + gKepalaZ, -30, 30),
    ParamEyeBallX: batas(st.ex * 1.05 + (pikir ? -.2 : 0) + (r.bolaX || 0), -1, 1),
    ParamEyeBallY: batas(-st.ey * .9 + (pikir ? .38 : 0) + (r.bolaY || 0), -1, 1),
    ParamBodyAngleX: batas(st.ex * 7 + (r.badanX || 0) + ayunX * .45 + gBadanX, -10, 10),
    ParamBodyAngleY: batas(-st.ey * 5 + (r.badanY || 0) + ayunY * .55, -10, 10),
    ParamBodyAngleZ: batas(r.miring * 60 + (pikir ? 1.5 : 0) + (r.badanZ || 0) + ayunZ * .65 + gBadanZ, -10, 10),
    ParamArmLA: batas(lenganL, -10, 10),
    ParamArmRA: batas(lenganR, -10, 10),
    ParamBreath: batas(napas, 0, 1),
  };
}

function muatSkrip(src) {
  return new Promise((selesai, gagal) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = false;
    s.onload = () => selesai();
    s.onerror = () => { s.remove(); gagal(new Error('Gagal memuat pustaka Live2D: ' + src)); };
    document.head.appendChild(s);
  });
}

let pustaka = null;
async function muatPustaka() {
  if (pustaka) return pustaka;
  pustaka = (async () => {
    for (const [src, ada] of SKRIP) {
      if (ada()) continue;
      await muatSkrip(src);
      if (!ada()) throw new Error('Pustaka Live2D tidak lengkap: ' + src);
    }
  })().catch(e => { pustaka = null; throw e; });
  return pustaka;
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
    const a = .1 + (i % 4) * .05, r = 2 + (i % 5) * 1.3;
    g.globalAlpha = a;
    g.beginPath();
    if (i % 3 === 0) {
      const rr = r * 2.1;
      g.moveTo(x, y - rr); g.quadraticCurveTo(x, y, x + rr, y); g.quadraticCurveTo(x, y, x, y + rr);
      g.quadraticCurveTo(x, y, x - rr, y); g.quadraticCurveTo(x, y, x, y - rr); g.closePath();
      g.fillStyle = '#ffd3e5';
    } else { g.arc(x, y, r, 0, 7); g.fillStyle = i % 2 ? '#ff9ec4' : '#cdb4ff'; }
    g.fill();
  }
  g.globalAlpha = 1;
  g.restore();
}

function kameraDi(w, h, W = 2976, H = 4175, ex = 0, ey = 0, tata = null) {
  const t = tataDari(tata);
  const s = Math.min(h * 1.47 / H, w * .95 / W) * t.skala;
  return {
    s,
    cx: w / 2 + angka(ex, 0) * w * .01 + t.x / 100 * w,
    cy: h * .34 + (H / 2 - H * .2) * s + angka(ey, 0) * h * .008 - t.y / 100 * h,
  };
}

function kenaDi(x, y, w, h, ex = 0, ey = 0, ukuran = null) {
  const W = ukuran?.W || 2976, H = ukuran?.H || 4175;
  const k = kameraDi(w, h, W, H, ex, ey, ukuran?.tata || null);
  const nx = ((x - k.cx) / k.s + W / 2) / W, ny = ((y - k.cy) / k.s + H / 2) / H;
  for (const [sisi, tx] of [[-1, .34], [1, .67]]) {
    if (((nx - tx) / .055) ** 2 + ((ny - .54) / .04) ** 2 < 1) return {zona: 'tangan', sisi};
  }
  if (((nx - .5) / .135) ** 2 + ((ny - .175) / .115) ** 2 < 1) {
    if (ny < .14 && Math.abs(nx - .5) > .075) return {zona: 'pita'};
    if (ny < .135) return {zona: 'kepala'};
    if (ny > .165 && ny < .24 && Math.abs(nx - .5) >= .04) return {zona: 'pipi', sisi: nx < .5 ? -1 : 1};
    if (Math.abs(nx - .5) < .025 && ny >= .19 && ny < .23) return {zona: 'hidung'};
    return {zona: 'wajah'};
  }
  if (nx > .385 && nx < .615 && ny > .27 && ny < .585) {
    return {zona: ny < .35 && Math.abs(nx - .5) > .085 ? 'bahu' : 'jaga'};
  }
  if (ny >= .585 && ny < .965 && Math.abs(nx - .5) < .1) return {zona: 'kaki'};
  return null;
}

export async function muatHiyori() {
  if (typeof document === 'undefined' || typeof window === 'undefined') throw new Error('Hiyori butuh browser');
  await muatPustaka();
  const cv = document.getElementById('c');
  if (!cv) throw new Error('Kanvas utama tidak ditemukan');

  const kanvas = document.createElement('canvas');
  kanvas.id = 'hiyori';
  kanvas.setAttribute('aria-hidden', 'true');
  kanvas.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;display:none;background:transparent';
  cv.after(kanvas);

  let app = null, model = null;
  const wAwal = Math.max(1, cv.clientWidth), hAwal = Math.max(1, cv.clientHeight);
  try {
    app = new PIXI.Application({
      view: kanvas, width: wAwal, height: hAwal, backgroundAlpha: 0, antialias: true,
      autoDensity: true, autoStart: false, resolution: Math.min(2, window.devicePixelRatio || 1),
    });
    model = await PIXI.live2d.Live2DModel.from(MODEL, {autoUpdate: false, autoInteract: false});
    app.stage.addChild(model);
    model.anchor.set(.5, .5);
    const k0 = kameraDi(wAwal, hAwal, model.internalModel.width || 2976, model.internalModel.height || 4175);
    model.scale.set(k0.s);
    model.position.set(k0.cx, k0.cy);
  } catch (e) {
    try { app?.destroy?.(true, {children: true, texture: true, baseTexture: true}); } catch {}
    try { kanvas.remove(); } catch {}
    throw e;
  }

  const W = model.internalModel.width || 2976, H = model.internalModel.height || 4175;
  const inti = model.internalModel.coreModel;
  const set = (id, v) => { try { inti.setParameterValueById(id, v); } catch {} };
  const awal = normal({});
  let target = targetDari(awal), kini = {...target};
  let terakhirPar = 0, lebar = wAwal, tinggi = hAwal, mati = false, tataKini = tataDari(null);
  let terakhirT = null, terakhirWaktu = 0;

  model.internalModel.on('beforeModelUpdate', () => {
    if (mati) return;
    const now = performance.now();
    const dt = terakhirPar ? Math.min(.1, Math.max(0, (now - terakhirPar) / 1000)) : .016;
    terakhirPar = now;
    const k = 1 - Math.exp(-dt * 11);
    for (const id in target) {
      const nilai = kini[id] + (target[id] - kini[id]) * k;
      kini[id] = nilai;
      set(id, nilai);
    }
  });

  function hentikan() {
    if (mati) return;
    mati = true;
    try {
      const gl = app?.renderer?.gl;
      app?.destroy?.(true, {children: true, texture: true, baseTexture: true});
      gl?.getExtension?.('WEBGL_lose_context')?.loseContext?.();
    } catch {}
    try { kanvas.remove(); } catch {}
    app = null; model = null;
  }

  return {
    nama: 'live2d',
    gambar(g, w, h, o = {}) {
      const st = normal(o);
      latar(g, w, h, st.tenang ? 0 : st.t / 1000, st.tenang);
      if (mati || !app || !model) return;
      const lw = Math.max(1, Math.round(w)), lh = Math.max(1, Math.round(h));
      if (lw !== lebar || lh !== tinggi) {
        app.renderer.resize(lw, lh);
        lebar = lw; tinggi = lh;
      }
      if (kanvas.style.display !== 'block') kanvas.style.display = 'block';
      kanvas.style.left = '0px'; kanvas.style.top = '0px';
      tataKini = tataDari(o.tata);
      const k = kameraDi(lw, lh, W, H, st.ex, st.ey, tataKini);
      model.scale.set(k.s);
      model.position.set(k.cx, k.cy);
      target = targetDari(st);
      const dt = st.tenang ? 0 : Math.max(0, Math.min(50, terakhirT === null ? 16.7 : st.t - terakhirT));
      if (!st.tenang) terakhirWaktu = st.t;
      terakhirT = st.t;
      try { model.internalModel.update(dt, terakhirWaktu); } catch {}
      try { app.render(); } catch {}
    },
    kena(x, y, w, h, ex, ey) {
      return kenaDi(x, y, Math.max(1, w || lebar), Math.max(1, h || tinggi), ex, ey, {W, H, tata: tataKini});
    },
    pegang(hit, x, y) {},
    lepas() {},
    hentikan,
  };
}
