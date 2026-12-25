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
  nyanyi:    M(.2, .9, .2, .85, .55, .14, .65, 0, {kepalaX: 4, kepalaY: -3, kepalaZ: 6, badanZ: 4, lenganL: -4, lenganR: 5, gerak: 'goyang'}),
  penasaran: M(1.12, .15, .05, .35, .25, .15, .32, 0, {mataL: 1.0, mataR: 1.15, alisL: -.65, alisR: .15, bolaX: .55, bolaY: .25, kepalaX: 10, kepalaY: -4, kepalaZ: 5, gerak: 'ayun'}),
  nguap:     M(.05, .35, -.45, -.4, .25, .1, 1, 0, {kepalaX: -3, kepalaY: 8, bolaY: -.4, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  kedip:     M(.05, .25, 0, .35, .25, .04, .02, 0, {}),
  kedipgoda: M(.95, .3, .15, .95, .8, -.18, .22, 0, {mataL: 0, senyumL: 1, mataR: 1.05, senyumR: .25, alisL: -.4, alisR: .2, kepalaX: -5, kepalaY: -2, kepalaZ: -4, gerak: 'goyang'}),
  lirik:     M(.55, .5, .15, .7, .6, .1, .05, 0, {alisL: -.35, alisR: .2, bolaX: .85, kepalaX: 10, kepalaY: 1, gerak: 'ayun'}),
  lihat:     M(1.02, .25, .05, .5, .3, .06, .08, 0, {bolaX: .25, bolaY: .15, kepalaX: 3, kepalaY: -1, gerak: 'ayun'}),
  hangat:    M(.85, .7, -.1, .85, .8, .14, .12, 0, {alisL: -.16, alisR: -.05, kepalaY: -3, kepalaZ: 4, gerak: 'ayun'}),
  bicara:    M(.98, .25, .06, .55, .25, .05, .2, 0, {kepalaX: 2, gerak: 'ayun'}),
  mikir:     M(.8, .05, .15, -.15, .15, .12, .02, 0, {alisL: -.35, alisR: .45, bolaX: -.55, bolaY: .6, kepalaX: -8, kepalaY: -4, kepalaZ: 5, lenganL: -10, gerak: 'ayun'}),
  senang:    M(.2, 1, .3, 1, .8, .1, .65, 0, {kepalaY: -3, lenganL: 4.2, lenganR: 4.2, gerak: 'lompat'}),
  sapa:      M(.95, .5, .2, 1, .6, -.14, .45, 0, {mataL: 0, senyumL: 1, mataR: 1.1, senyumR: .25, alisL: -.25, alisR: .25, kepalaX: 4, kepalaY: -3, kepalaZ: -5, lenganR: 8, gerak: 'goyang'}),
  sayang:    M(.3, 1, .15, 1, 1, .16, .3, 0, {kepalaX: 3, kepalaY: -4, kepalaZ: 5, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  malu:      M(.2, .95, -.3, .45, 1, -.17, .15, 0, {alisL: -.4, alisR: -.25, bolaX: -.3, kepalaX: -4, kepalaY: 9, kepalaZ: -7, badanX: -4, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  kaget:     M(1.2, 0, -.85, -.8, .15, -.04, .85, 0, {alisL: -.95, alisR: -.8, bolaY: .2, kepalaY: -8, kepalaZ: -4, badanX: -3, lenganL: 9.2, lenganR: 9.2, gerak: 'lompat'}),
  sedih:     M(.65, 0, -.95, -1.4, .1, .1, .12, 0, {alisL: -1, alisR: -.9, bolaY: -.55, bolaX: -.15, kepalaX: -3, kepalaY: 9, kepalaZ: 5, badanX: -2, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  peluk:     M(.12, 1, .1, .95, 1, .2, .15, 0, {kepalaY: 3, kepalaZ: 6, badanX: 2, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  ketawa:    M(.08, 1, .35, 1, .85, .15, 1, 0, {mataL: .05, mataR: .12, kepalaX: 2, kepalaY: 4, kepalaZ: 5, badanX: 2, badanY: 3, lenganL: .6, lenganR: .6, gerak: 'lompat'}),
  ngambek:   M(.85, .35, .8, -1.3, .65, -.15, .25, 0, {mataL: .22, mataR: .6, alisL: .95, alisR: .65, bolaX: .6, kepalaX: 12, kepalaY: 2, kepalaZ: -8, badanZ: -3, lenganL: -10, lenganR: -10, gerak: 'geleng'}),
  semangat:  M(1.15, .45, .35, .95, .55, -.06, .55, 0, {mataL: 1.1, mataR: 1.15, kepalaX: 2, kepalaY: -4, kepalaZ: -3, badanX: 4, lenganL: 4.5, lenganR: 4.5, gerak: 'lompat'}),
  makan:     M(.55, .75, .1, .75, .6, .1, .55, 0, {kepalaX: 3, kepalaY: 2, kepalaZ: 4, lenganL: -4, lenganR: 2.5, gerak: 'angguk'}),
  jaga:      M(1, .05, .55, -.6, .05, .02, .04, 0, {alisL: .6, alisR: .5, bolaX: -.25, kepalaX: -4, kepalaY: 1, badanX: 2, lenganL: -8, lenganR: -8}),
  bangga:    M(.15, .85, .1, 1, .5, -.08, .32, 0, {mataL: .12, mataR: .18, alisL: -.3, alisR: .3, kepalaX: 2, kepalaY: -13, kepalaZ: -5, bolaY: -.15, badanX: 4, lenganL: -8, lenganR: 5.5, gerak: 'ayun'}),
  jahil:     M(.9, .35, .1, .95, .65, .17, .35, 0, {mataL: 0, senyumL: 1, mataR: 1.05, senyumR: .15, alisL: -.55, alisR: .35, bolaX: .35, kepalaX: 6, kepalaY: -3, kepalaZ: 6, lenganR: 7.2, gerak: 'goyang'}),
  nangis:    M(.12, .2, -1, -1.5, .85, .09, .6, 0, {mataL: .1, mataR: .16, senyumL: .15, senyumR: .22, alisL: -1, alisR: -.95, bolaY: -.35, kepalaX: -2, kepalaY: 8, kepalaZ: 4, badanY: 2, lenganL: -10, lenganR: -10, gerak: 'goyang'}),
  terharu:   M(.85, .7, -.6, .55, 1, .14, .22, 0, {alisL: -.75, alisR: -.55, bolaY: .25, kepalaY: 3, kepalaZ: 5, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  takut:     M(1.1, 0, -.95, -1.1, .05, -.08, .5, 0, {alisL: -1, alisR: -.85, bolaX: -.35, bolaY: -.3, kepalaX: -6, kepalaY: 3, kepalaZ: -4, badanX: -4, badanZ: -3, lenganL: -10, lenganR: -10, gerak: 'getar'}),
  bingung:   M(1, .05, -.3, -.35, .2, .15, .3, 0, {alisL: -.65, alisR: .1, bolaX: .55, bolaY: .35, kepalaX: 9, kepalaY: 3, kepalaZ: 7, gerak: 'ayun'}),
  pusing:    M(.7, .05, -.35, -.55, .3, .18, .4, 0, {mataL: .5, mataR: .88, alisL: -.6, alisR: .25, bolaX: -.45, bolaY: .45, kepalaX: -6, kepalaY: 4, kepalaZ: 10, badanZ: 5, gerak: 'goyang'}),
  bosan:     M(.38, .05, -.05, -.5, .1, .13, .12, 0, {mataL: .3, mataR: .46, alisL: -.15, alisR: .1, bolaX: .65, kepalaX: 14, kepalaY: 2, kepalaZ: 5, gerak: 'ayun'}),
  cemburu:   M(.65, .05, .15, -.95, .85, -.1, .12, 0, {mataL: .45, mataR: .78, alisL: -.45, alisR: .55, bolaX: .6, bolaY: -.05, kepalaX: 10, kepalaY: 2, kepalaZ: -5, badanX: 3, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  marah:     M(.95, 0, 1, -1.45, .35, -.04, .8, 0, {mataL: .88, mataR: .98, alisL: 1, alisR: 1, bolaX: .15, bolaY: .05, kepalaX: 0, kepalaY: 4, badanX: 5, badanZ: -2, lenganL: 9.2, lenganR: 9.2, gerak: 'getar'}),
  kecewa:    M(.3, .05, -.85, -1.25, .05, .08, .08, 0, {alisL: -.95, alisR: -.75, bolaY: -.55, kepalaX: 0, kepalaY: 10, kepalaZ: 4, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  kagum:     M(1.2, .55, -.5, .75, .55, .08, .5, 0, {alisL: -.6, alisR: -.45, bolaY: .25, kepalaX: 2, kepalaY: -6, kepalaZ: 4, gerak: 'ayun'}),
  lapar:     M(1.15, .1, -.3, -.1, .55, .08, .55, 0, {alisL: -.55, alisR: .1, bolaY: -.35, bolaX: .35, kepalaX: 6, kepalaY: 3, kepalaZ: 4, lenganL: -3, lenganR: 3, gerak: 'ayun'}),
  jempol:    M(.95, .5, .2, 1, .7, .13, .5, 0, {mataL: 0, senyumL: 1, mataR: 1.05, senyumR: .3, alisL: -.3, alisR: .3, kepalaX: 5, kepalaY: -3, kepalaZ: 5, lenganR: 9.2, gerak: 'goyang'}),
  peace:     M(.95, .5, .2, 1, .7, -.16, .55, 0, {mataL: 0, senyumL: 1, mataR: 1.08, senyumR: .25, alisL: -.2, alisR: .3, kepalaX: -5, kepalaY: -2, kepalaZ: -6, lenganL: 9.2, gerak: 'goyang'}),
  cium:      M(.95, .5, -.05, .8, 1, -.15, .2, 0, {mataL: 0, senyumL: 1, mataR: 1.05, senyumR: .2, alisL: -.2, alisR: -.05, kepalaX: -4, kepalaY: 2, kepalaZ: -5, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  manja:     M(1.1, .45, -.55, .7, 1, -.18, .25, 0, {alisL: -.7, alisR: -.4, bolaY: .35, kepalaX: -5, kepalaY: -4, kepalaZ: -6, lenganL: -10, lenganR: -10, gerak: 'goyang'}),
  curiga:    M(.6, .05, 0, .1, .1, .12, .03, 0, {mataL: .28, mataR: .95, alisL: -.8, alisR: .4, bolaX: -.65, bolaY: -.1, kepalaX: -10, kepalaY: 2, kepalaZ: 6, badanX: -3, gerak: 'ayun'}),
  kesal:     M(.72, .02, .85, -.95, .2, -.09, .28, 0, {mataL: .58, mataR: .86, alisL: .95, alisR: .7, bolaX: .35, bolaY: -.05, kepalaX: 5, kepalaY: 3, kepalaZ: -4, badanX: 3, gerak: 'getar'}),
  gugup:     M(1.08, .05, -.8, -.45, .85, .08, .3, 0, {alisL: -.9, alisR: -.55, bolaX: .55, bolaY: .25, kepalaX: 7, kepalaY: 2, kepalaZ: 5, badanX: 2, lenganL: -10, lenganR: -10, gerak: 'getar'}),
  lega:      M(.15, 1, -.1, .85, .5, .1, .42, 0, {kepalaX: 2, kepalaY: 3, kepalaZ: 4, lenganL: -4, lenganR: -4, gerak: 'ayun'}),
  rindu:     M(.72, .35, -.55, .35, .9, .15, .12, 0, {alisL: -.65, alisR: -.45, bolaX: .35, bolaY: .45, kepalaX: 6, kepalaY: -4, kepalaZ: 4, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  murung:    M(.42, .02, -.9, -1.3, 0, .14, .05, 0, {alisL: -.95, alisR: -.85, bolaY: -.65, kepalaX: -2, kepalaY: 12, kepalaZ: 8, badanX: -3, badanZ: 2, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  panik:     M(1.2, 0, -1, -1.4, .25, -.1, 1, 0, {mataL: 1.12, mataR: 1.2, alisL: -1, alisR: -.75, bolaX: .5, bolaY: .2, kepalaX: -6, kepalaY: -4, kepalaZ: 8, badanX: -6, badanY: 3, lenganL: 10, lenganR: 10, gerak: 'getar'}),
  sombong:   M(.65, .25, 0, 1, .25, -.12, .05, 0, {mataL: .42, mataR: .95, alisL: -.55, alisR: .45, bolaX: .45, bolaY: -.3, kepalaX: 8, kepalaY: -10, kepalaZ: -6, badanX: 5, lenganL: -8, lenganR: -8, gerak: 'ayun'}),
  heran:     M(1.15, .05, -.25, .1, .2, .18, .5, 0, {alisL: -.75, alisR: -.15, bolaX: .35, bolaY: .1, kepalaX: 8, kepalaY: -5, kepalaZ: -6, gerak: 'ayun'}),
  berharap:  M(1.15, .4, -.6, .5, .9, .12, .2, 0, {alisL: -.75, alisR: -.5, bolaX: .25, bolaY: .5, kepalaX: 5, kepalaY: -6, kepalaZ: 5, lenganL: 2.2, lenganR: 2.2, gerak: 'ayun'}),
  kucing:    M(.12, 1, .2, 1, .8, .15, .35, 0, {alisL: -.25, alisR: .1, kepalaX: 4, kepalaY: 2, kepalaZ: 5, lenganL: 1.5, lenganR: 1.5, gerak: 'goyang'}),
  kenyang:   M(.15, 1, .05, 1, .8, -.09, .3, 0, {kepalaX: 3, kepalaY: 2, kepalaZ: -4, lenganL: -10, lenganR: -10, gerak: 'angguk'}),
  canggung:  M(1, .1, -.45, -.3, .95, -.13, .2, 0, {alisL: -.6, alisR: .05, bolaX: -.65, bolaY: -.25, kepalaX: -10, kepalaY: 4, kepalaZ: -6, badanX: -3, lenganL: -10, lenganR: -10, gerak: 'getar'}),
  jijik:     M(.45, 0, .75, -1.65, .05, -.14, .55, 0, {mataL: .15, mataR: .62, alisL: .95, alisR: .35, bolaX: .6, bolaY: -.2, kepalaX: -15, kepalaY: 6, kepalaZ: -9, badanX: -6, badanZ: -3, lenganL: 7, lenganR: -8, gerak: 'getar'}),
  bengong:   M(.98, .04, .05, -.15, .1, .11, .2, 0, {bolaX: -.15, bolaY: .45, kepalaX: 4, kepalaY: -4, kepalaZ: 3, gerak: 'ayun'}),
  takjub:    M(1.2, .25, -.65, .45, .55, -.06, .72, 0, {alisL: -.75, alisR: -.6, bolaY: .4, kepalaX: 0, kepalaY: -10, kepalaZ: -3, badanX: 3, lenganL: 5.2, lenganR: 5.2, gerak: 'lompat'}),
  menyesal:  M(.55, .05, -.9, -1.1, .35, .12, .22, 0, {alisL: -1, alisR: -.8, bolaY: -.5, kepalaX: -2, kepalaY: 12, kepalaZ: 6, badanX: -2, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  cuek:      M(.45, .04, .05, -.25, .05, .12, .02, 0, {mataL: .38, mataR: .5, alisL: -.4, alisR: .15, bolaX: .7, bolaY: .2, kepalaX: 14, kepalaY: -2, kepalaZ: 5, badanX: 2, gerak: 'ayun'}),
  menolak:   M(.12, .15, .7, -1.2, .15, -.07, .35, 0, {mataL: .08, mataR: .2, alisL: .8, alisR: .6, kepalaX: -8, kepalaY: 3, kepalaZ: -5, badanX: -4, badanZ: -3, lenganL: 6, lenganR: 6, gerak: 'geleng'}),
  setuju:    M(.95, .7, .08, .95, .55, .08, .45, 0, {kepalaX: 2, kepalaY: 4, kepalaZ: 3, bolaY: .1, lenganL: -4, lenganR: -4, gerak: 'angguk'}),
  terpesona: M(1.2, .35, -.55, .85, 1, .14, .4, 0, {alisL: -.65, alisR: -.45, bolaX: .15, bolaY: .3, kepalaX: 3, kepalaY: -5, kepalaZ: 5, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  menang:    M(.15, 1, .3, 1, .8, .12, .7, 0, {kepalaX: 2, kepalaY: -4, kepalaZ: 4, badanX: 3, lenganL: 6.5, lenganR: 6.5, gerak: 'lompat'}),
  hormat:    M(.8, .5, 0, .7, .45, .08, .18, 0, {kepalaX: 3, kepalaY: 6, kepalaZ: 2, lenganR: 8, gerak: 'angguk'}),
  berdoa:    M(.15, .55, -.05, .55, .5, .07, .14, 0, {kepalaX: 1.5, kepalaY: 9, kepalaZ: 2, lenganL: 4, lenganR: 4, gerak: 'ayun'}),
  tunduk:    M(.35, .35, -.45, .25, .55, .1, .12, 0, {kepalaX: 2, kepalaY: 12, kepalaZ: 3, badanX: 4, lenganL: -8, lenganR: -8, gerak: 'diam'}),
  kedinginan: M(.55, .25, -.5, -.15, .45, .07, .24, 0, {mataL: .4, mataR: .55, kepalaX: 6, kepalaY: 2, kepalaZ: -3, lenganL: -9.5, lenganR: -9.5, gerak: 'getar'}),
  kegerahan: M(.42, .25, -.3, -.1, .9, -.08, .38, 0, {mataL: .3, mataR: .5, kepalaX: 2, kepalaY: -3, kepalaZ: -5, bolaY: .1, gerak: 'ayun'}),
  berbisik:  M(.85, .4, .05, .45, .55, .12, .14, 0, {mataL: .04, senyumL: 1, mataR: 1.02, senyumR: .2, bolaX: .5, kepalaX: 4, kepalaY: -7, kepalaZ: 7, lenganR: 5, gerak: 'ayun'}),
  merajuk:   M(.55, .25, .75, -1.1, .8, -.14, .18, 0, {mataL: .2, mataR: .55, alisL: .9, alisR: .6, bolaX: .55, kepalaX: 4, kepalaY: 6, kepalaZ: -7, badanZ: -3, lenganL: 3, lenganR: 3, gerak: 'geleng'}),
  menunjuk:  M(1.05, .45, .2, .65, .4, .05, .28, 0, {bolaX: .5, kepalaX: 3, kepalaY: -8, kepalaZ: 3, badanX: 3, lenganR: 10, gerak: 'ayun'}),
  menari:    M(.35, .9, .25, .95, .75, .13, .5, 0, {kepalaX: 3, kepalaY: -4, kepalaZ: 7, badanZ: 5, lenganL: 7, lenganR: 7, gerak: 'goyang'}),
  genit:     M(1, .4, .15, .95, .9, -.17, .25, 0, {mataL: 0, senyumL: 1, mataR: 1.05, senyumR: .2, alisL: -.45, alisR: .25, bolaX: .55, kepalaX: -4, kepalaY: -3, kepalaZ: -7, lenganR: 6, gerak: 'goyang'}),
  menghibur: M(.25, 1, .3, .95, .7, .12, .6, 0, {mataL: .08, mataR: .15, kepalaX: 2, kepalaY: 3, kepalaZ: 5, lenganL: 6, lenganR: 6, gerak: 'lompat'}),
  gemas:        M(1.1, .45, -.55, .7, 1, -.13, .35, 0, {alisL: -.7, alisR: -.4, bolaY: .35, kepalaX: -5, kepalaY: -4, kepalaZ: -6, lenganL: -10, lenganR: -10, gerak: 'goyang'}),
  tersipu:      M(.2, .95, -.3, .45, 1, -.12, .1, 0, {alisL: -.4, alisR: -.25, bolaX: -.3, kepalaX: -4, kepalaY: 9, kepalaZ: -7, badanX: -4, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  ngakak:       M(.08, 1, .35, 1, .85, .09, .9, 0, {mataL: .05, mataR: .12, kepalaX: 2, kepalaY: 4, kepalaZ: 5, badanX: 2, badanY: 3, lenganL: .6, lenganR: .6, gerak: 'lompat'}),
  sinis:        M(.6, .05, 0, .1, .1, .07, .07, 0, {mataL: .28, mataR: .95, alisL: -.8, alisR: .4, bolaX: -.65, bolaY: -.1, kepalaX: -10, kepalaY: 2, kepalaZ: 6, badanX: -3, gerak: 'ayun'}),
  syok:         M(1.2, 0, -.85, -.8, .15, .02, .95, 0, {alisL: -.95, alisR: -.8, bolaY: .2, kepalaY: -8, kepalaZ: -4, badanX: -3, lenganL: 9.2, lenganR: 9.2, gerak: 'lompat'}),
  melotot:      M(1.15, .05, -.25, .1, .2, .13, .35, 0, {alisL: -.75, alisR: -.15, bolaX: .35, bolaY: .1, kepalaX: 8, kepalaY: -5, kepalaZ: -6, gerak: 'ayun'}),
  patahhati:    M(.12, .2, -1, -1.5, .85, .14, .4, 0, {mataL: .1, mataR: .16, senyumL: .15, senyumR: .22, alisL: -1, alisR: -.95, bolaY: -.35, kepalaX: -2, kepalaY: 8, kepalaZ: 4, badanY: 2, lenganL: -10, lenganR: -10, gerak: 'goyang'}),
  jatuhcinta:   M(1.2, .35, -.55, .85, 1, .09, .5, 0, {alisL: -.65, alisR: -.45, bolaX: .15, bolaY: .3, kepalaX: 3, kepalaY: -5, kepalaZ: 5, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  ngorok:       M(.3, .05, -.2, -.25, .12, .18, .55, 0, {mataL: .24, mataR: .36, kepalaX: -4, kepalaY: 5, bolaY: -.3, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  sakit:        M(.7, .05, -.35, -.55, .3, .13, .3, 0, {mataL: .5, mataR: .88, alisL: -.6, alisR: .25, bolaX: -.45, bolaY: .45, kepalaX: -6, kepalaY: 4, kepalaZ: 10, badanZ: 5, gerak: 'goyang'}),
  fokus:        M(.8, .05, .15, -.15, .15, .06, .05, 0, {alisL: -.35, alisR: .45, bolaX: -.55, bolaY: .6, kepalaX: -8, kepalaY: -4, kepalaZ: 5, lenganL: -10, gerak: 'ayun'}),
  tekad:        M(1.15, .45, .35, .95, .55, -.01, .35, 0, {mataL: 1.1, mataR: 1.15, kepalaX: 2, kepalaY: -4, kepalaZ: -3, badanX: 4, lenganL: 4.5, lenganR: 4.5, gerak: 'lompat'}),
  pasrah:       M(.3, .05, -.85, -1.25, .05, .03, .16, 0, {alisL: -.95, alisR: -.75, bolaY: -.55, kepalaX: 0, kepalaY: 10, kepalaZ: 4, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  lelah:        M(.3, .05, -.2, -.25, .12, .07, .2, 0, {mataL: .24, mataR: .36, kepalaX: -4, kepalaY: 5, bolaY: -.3, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  ceria:        M(.2, 1, .3, 1, .8, .15, .53, 0, {kepalaY: -3, lenganL: 4.2, lenganR: 4.2, gerak: 'lompat'}),
  damai:        M(.7, .45, -.05, .55, .3, .04, .05, 0, {kepalaY: -1, bolaY: .12, gerak: 'ayun'}),
  nakal:        M(.9, .35, .1, .95, .65, .1, .43, 0, {mataL: 0, senyumL: 1, mataR: 1.05, senyumR: .15, alisL: -.55, alisR: .35, bolaX: .35, kepalaX: 6, kepalaY: -3, kepalaZ: 6, lenganR: 7.2, gerak: 'goyang'}),
  iri:          M(.65, .05, .15, -.95, .85, -.05, .2, 0, {mataL: .45, mataR: .78, alisL: -.45, alisR: .55, bolaX: .6, bolaY: -.05, kepalaX: 10, kepalaY: 2, kepalaZ: -5, badanX: 3, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  waspada:      M(1, .05, .55, -.6, .05, .06, .09, 0, {alisL: .6, alisR: .5, bolaX: -.25, kepalaX: -4, kepalaY: 1, badanX: 2, lenganL: -8, lenganR: -8}),
  merinding:    M(1.1, 0, -.95, -1.1, .05, -.03, .38, 0, {alisL: -1, alisR: -.85, bolaX: -.35, bolaY: -.3, kepalaX: -6, kepalaY: 3, kepalaZ: -4, badanX: -4, badanZ: -3, lenganL: -10, lenganR: -10, gerak: 'getar'}),
  terkesima:    M(1.2, .55, -.5, .75, .55, .13, .4, 0, {alisL: -.6, alisR: -.45, bolaY: .25, kepalaX: 2, kepalaY: -6, kepalaZ: 4, gerak: 'ayun'}),
  ngopi:        M(.55, .75, .1, .75, .6, .14, .35, 0, {kepalaX: 3, kepalaY: 2, kepalaZ: 4, lenganL: -4, lenganR: 2.5, gerak: 'angguk'}),
  membaca:      M(.8, .05, .15, -.15, .15, .17, .07, 0, {alisL: -.35, alisR: .45, bolaX: -.55, bolaY: .6, kepalaX: -8, kepalaY: -4, kepalaZ: 5, lenganL: -10, gerak: 'ayun'}),
  pamit:        M(.95, .5, .2, 1, .6, -.19, .3, 0, {mataL: 0, senyumL: 1, mataR: 1.1, senyumR: .25, alisL: -.25, alisR: .25, kepalaX: 4, kepalaY: -3, kepalaZ: -5, lenganR: 8, gerak: 'goyang'}),
  pesta:        M(.15, 1, .3, 1, .8, .17, .58, 0, {kepalaX: 2, kepalaY: -4, kepalaZ: 4, badanX: 3, lenganL: 6.5, lenganR: 6.5, gerak: 'lompat'}),
  ngintip:      M(1.12, .15, .05, .35, .25, .09, .2, 0, {mataL: 1.0, mataR: 1.15, alisL: -.65, alisR: .15, bolaX: .55, bolaY: .25, kepalaX: 10, kepalaY: -4, kepalaZ: 5, gerak: 'ayun'}),
  mewek:        M(.12, .2, -1, -1.5, .85, .04, .72, 0, {mataL: .1, mataR: .16, senyumL: .15, senyumR: .22, alisL: -1, alisR: -.95, bolaY: -.35, kepalaX: -2, kepalaY: 8, kepalaZ: 4, badanY: 2, lenganL: -10, lenganR: -10, gerak: 'goyang'}),
  detektif:     M(.6, .05, 0, .1, .1, .17, .05, 0, {mataL: .28, mataR: .95, alisL: -.8, alisR: .4, bolaX: -.65, bolaY: -.1, kepalaX: -10, kepalaY: 2, kepalaZ: 6, badanX: -3, gerak: 'ayun'}),
  main:         M(1.15, .45, .35, .95, .55, -.11, .45, 0, {mataL: 1.1, mataR: 1.15, kepalaX: 2, kepalaY: -4, kepalaZ: -3, badanX: 4, lenganL: 4.5, lenganR: 4.5, gerak: 'lompat'}),
  selfie:       M(.95, .5, .2, 1, .7, -.1, .45, 0, {mataL: 0, senyumL: 1, mataR: 1.08, senyumR: .25, alisL: -.2, alisR: .3, kepalaX: -5, kepalaY: -2, kepalaZ: -6, lenganL: 9.2, gerak: 'goyang'}),
  syukur:       M(.85, .7, -.6, .55, 1, .09, .16, 0, {alisL: -.75, alisR: -.55, bolaY: .25, kepalaY: 3, kepalaZ: 5, lenganL: -10, lenganR: -10, gerak: 'ayun'}),
  menyemangati: M(.25, 1, .3, .95, .7, .07, .7, 0, {mataL: .08, mataR: .15, kepalaX: 2, kepalaY: 3, kepalaZ: 5, lenganL: 6, lenganR: 6, gerak: 'lompat'}),
};

const GESTUR = ['diam', 'dengar', 'pikir', 'bicara', 'lambai', 'tepuk', 'hormat', 'tunduk',
  'doa', 'tunjuk', 'hati', 'buka', 'tari', 'tutupmuka', 'mohon'];
const GESTUR_MOOD = {
  sapa: 'lambai', hormat: 'hormat', berdoa: 'doa', tunduk: 'tunduk', menunjuk: 'tunjuk', menari: 'tari',
  menghibur: 'tepuk', genit: 'hati', merajuk: 'tutupmuka', kegerahan: 'buka',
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

// Pola kedip dan lirikan deterministik agar mata tetap hidup tanpa sensor.
const TAU = Math.PI * 2;
const halus = (a, b, x) => { const u = batas((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
function acak(seed) {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}
// Kedip: tutup cepat, tahan singkat, buka perlahan; sesekali kedip ganda.
function jadwalKedip() {
  const r = acak(0x51f15e1d), events = [];
  let t = 1.1 + r() * 1.2;
  for (let i = 0; i < 16; i++) {
    const speed = .86 + .3 * r();
    events.push({t, speed, amp: .9 + .1 * r()});
    let end = t + .34 * speed;
    if (r() < .16) {
      const speed2 = .9 + .22 * r();
      const t2 = end + .09 + .1 * r();
      events.push({t: t2, speed: speed2, amp: .52 + .3 * r()});
      end = t2 + .34 * speed2;
    }
    t = end + 2 + 2.6 * r() + 2.4 * r();
  }
  return {events, total: t + 1.7};
}
const JADWAL_KEDIP = jadwalKedip();
function kedipMataPada(tMs) {
  const detik = (((tMs / 1000) % JADWAL_KEDIP.total) + JADWAL_KEDIP.total) % JADWAL_KEDIP.total;
  let v = 0;
  for (const e of JADWAL_KEDIP.events) {
    const b = (detik - e.t) / e.speed;
    if (b < 0 || b >= .34) continue;
    const turun = halus(0, .085, b);
    const naik = 1 - .9 * halus(.115, .255, b) - .1 * halus(.17, .34, b);
    v = Math.max(v, e.amp * turun * batas(naik, 0, 1));
  }
  return batas(v, 0, 1);
}
// Lirikan pandangan pendek ke samping lalu kembali, dengan transisi saccade.
function jadwalLirik() {
  const r = acak(0x2c1b3d5f), events = [];
  let t = .9, dari = {x: 0, y: 0}, lihatJauh = false;
  for (let i = 0; i < 26; i++) {
    lihatJauh = !lihatJauh || r() < .16;
    const x = lihatJauh ? (r() < .5 ? -1 : 1) * (.18 + r() * .3) : (r() - .5) * .12;
    const y = lihatJauh ? r() * .32 - .14 : (r() - .5) * .09;
    const hold = lihatJauh ? .5 + .7 * r() : .9 + 1.9 * r();
    const dur = .07 + .12 * Math.sqrt(Math.hypot(x - dari.x, y - dari.y));
    events.push({t, x, y, dur, fx: dari.x, fy: dari.y});
    dari = {x, y};
    t += hold;
  }
  events.push({t, x: 0, y: 0, dur: .24, fx: dari.x, fy: dari.y});
  return {events, total: t + 2.4};
}
const JADWAL_LIRIK = jadwalLirik();
function lirikPada(tMs) {
  const detik = (((tMs / 1000) % JADWAL_LIRIK.total) + JADWAL_LIRIK.total) % JADWAL_LIRIK.total;
  let e = JADWAL_LIRIK.events[0];
  for (const it of JADWAL_LIRIK.events) { if (it.t <= detik) e = it; else break; }
  const a = halus(e.t, e.t + e.dur, detik);
  return {x: e.fx + (e.x - e.fx) * a, y: e.fy + (e.y - e.fy) * a};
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
  };
}

function targetDari(st) {
  const r = RASA[st.mood] || RASA.santai;
  const tidur = st.status === 'tidur' || st.mood === 'tidur';
  const dengar = st.status === 'mendengarkan';
  const pikir = st.status === 'berpikir';
  const ngobrol = st.status === 'berbicara';
  const tenang = st.tenang;
  const ms = st.t;
  const os = (periode, fase = 0) => tenang ? 0 : Math.sin(ms * TAU / periode + fase);
  const hidup = tenang ? 0 : tidur ? .42 : (pikir || dengar) ? .72 : 1;
  const getar = r.gerak === 'getar' && !tenang;
  const lompat = r.gerak === 'lompat' && !tenang;

  const tutup = tenang ? 0 : kedipMataPada(ms);
  let mataL = tidur ? 0 : batas(angka(r.mataL, r.mata), 0, 1.2);
  let mataR = tidur ? 0 : batas(angka(r.mataR, r.mata), 0, 1.2);
  if (r.kedip > 0) mataL = 0;
  else if (r.kedip < 0) mataR = 0;
  if (dengar) { mataL = Math.min(1.2, mataL * 1.06); mataR = Math.min(1.2, mataR * 1.06); }
  if (pikir) { mataL *= .9; mataR *= .9; }
  if (tutup > 0) {
    if (mataL > .25) mataL = Math.max(.02, mataL * (1 - tutup * .97));
    if (mataR > .25) mataR = Math.max(.02, mataR * (1 - tutup * .97));
  }
  if (getar) {
    const yg = Math.sin(ms * .083) * .02;
    mataL = batas(mataL + yg, 0, 1.2);
    mataR = batas(mataR - yg, 0, 1.2);
  }

  const alisTambah = (pikir ? .15 : 0) + (dengar ? .08 : 0);
  let alisL = batas(angka(r.alisL, r.alis) + alisTambah, -1, 1);
  let alisR = batas(angka(r.alisR, r.alis) + alisTambah, -1, 1);
  if (ngobrol) {
    const tegang = (st.mulut - .25) * .22;
    alisL = batas(alisL - tegang, -1, 1);
    alisR = batas(alisR - tegang, -1, 1);
  }
  if (getar) {
    const ag = Math.sin(ms * .071) * .045;
    alisL = batas(alisL + ag, -1, 1);
    alisR = batas(alisR - ag, -1, 1);
  }

  let buka = Math.max(r.buka * (ngobrol ? .35 : 1), ngobrol ? st.mulut : 0);
  if (getar) buka += Math.max(0, Math.sin(ms * .093)) * .025;

  let bibir = r.bibir > 0 ? Math.min(1, r.bibir * 1.12) : Math.max(-2, r.bibir * 1.45);
  if (ngobrol) bibir = batas(bibir + Math.sin(ms * .0073) * .05 * (st.mulut > .05 ? 1 : .35), -2, 1);
  if (getar) bibir = batas(bibir + Math.sin(ms * .067) * .05, -2, 1);

  const pipi = r.pipi > .4 && !tenang ? Math.min(1, r.pipi + Math.sin(ms * .0026 + 1.2) * .035) : r.pipi;
  let senyumL = batas(angka(r.senyumL, r.senyum) * 1.15, 0, 1);
  let senyumR = batas(angka(r.senyumR, r.senyum) * 1.15, 0, 1);
  if (ngobrol) {
    const s = st.mulut * .07;
    senyumL = batas(senyumL + s, 0, 1);
    senyumR = batas(senyumR + s, 0, 1);
  }

  let ayunX = 0, ayunY = 0, ayunZ = 0;
  let lirikX = 0, lirikY = 0;
  if (!tenang) {
    const sisa = 1 - .68 * batas(Math.hypot(st.ex, st.ey) * 1.2, 0, 1);
    const lk = lirikPada(ms);
    const skalaLirik = sisa * (pikir ? .45 : dengar ? .6 : tidur ? 0 : 1);
    lirikX = lk.x * skalaLirik;
    lirikY = lk.y * skalaLirik;
    ayunX += Math.sin(ms * .0013 + .4) * .9 * hidup + lirikX * 2.2;
    ayunY += Math.sin(ms * .0021 + .9) * .8 * hidup - lirikY * 1.5;
    ayunZ += Math.sin(ms * .0011 + 1.7) * 1.1 * hidup + lirikX * 1.5;
    if (r.gerak === 'getar') {
      ayunX += Math.sin(ms * .046) * 2.4 + Math.sin(ms * .113) * 1.1;
      ayunY += Math.sin(ms * .094) * 1.3 + Math.sin(ms * .127) * .6;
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
    if (dengar) {
      ayunX += Math.sin(ms * .0017 + .3) * 1.2;
      ayunY += Math.sin(ms * .0034 + .1) * 2.1;
      ayunZ += Math.sin(ms * .0015) * .8;
    } else if (pikir) {
      ayunX += Math.sin(ms * .0019 + .5) * 1.0;
      ayunZ += Math.sin(ms * .0016 + .4) * 1.0;
    } else if (ngobrol) {
      ayunX += Math.sin(ms * .0062 + 1.2) * 1.5;
      ayunY += -st.mulut * 2.2 + Math.sin(ms * .012) * .7;
      ayunZ += Math.sin(ms * .0052) * 1.3;
    }
    if (tidur) ayunY += Math.sin(ms * .0011 + .3) * 1.6;
  }

  const lajuNapas = tidur ? .00115 : dengar ? .0017 : pikir ? .0015 : ngobrol ? .0022 : .00195;
  const napas = tenang ? .35 : batas(.5 + Math.sin(ms * lajuNapas + .4) * .42 + Math.sin(ms * lajuNapas * .37) * .06, 0, 1);

  let lenganL = angka(r.lenganL, -5), lenganR = angka(r.lenganR, -5);
  let gKepalaX = 0, gKepalaY = 0, gKepalaZ = 0, gBadanX = 0, gBadanY = 0, gBadanZ = 0;
  const g = st.gestur;
  if (g === 'lambai') {
    lenganR = 6.6 + 3.3 * os(620);
    lenganL = -4.5 + os(2800, .5) * .5;
    gKepalaX += 2.4 + os(1240, .3) * .8;
    gKepalaY += -1.2;
    gKepalaZ += -3.2 + os(620, .4) * 1.7;
    gBadanZ += -1.3 + os(620, .1) * 1.0;
    gBadanX += 1.0;
  } else if (g === 'dengar') {
    lenganL = Math.max(lenganL, -2) + 1.0 + os(4300, .4) * .8;
    lenganR = Math.max(lenganR, -2) + 1.4 + os(4100) * .9;
    gKepalaX += 1.6 + os(3600, .2) * 1.2;
    gKepalaY += os(2900) * 2.2;
    gKepalaZ += 3.4;
    gBadanZ += .8;
  } else if (g === 'pikir') {
    lenganL = 4.4 + os(2300, .2) * 1.4;
    lenganR = Math.min(lenganR, -2) + .8;
    gKepalaX += -4 + os(3100, .4) * 1.0;
    gKepalaY += -1.4 + os(2600) * .6;
    gKepalaZ += 3.4 + os(2300) * 1.1;
  } else if (g === 'bicara') {
    const ombak = os(860, .3);
    const dorong = ngobrol ? st.mulut * 1.4 : 0;
    lenganL = 2.2 + 3.2 * ombak + dorong;
    lenganR = 2.2 - 3.2 * ombak + dorong;
    gKepalaX += 1 + os(1700, .5) * 1.3 + (ngobrol ? st.mulut * .6 : 0);
    gKepalaY += ngobrol ? -st.mulut * 1.8 : 0;
    gKepalaZ += os(2300, .1) * 2.2;
    gBadanX += os(1700) * .7;
  } else if (g === 'tepuk') {
    const pukul = 5.2 + 4.2 * os(390);
    lenganL = pukul; lenganR = pukul;
    const lompatan = tenang ? 0 : Math.abs(Math.sin(ms * TAU / 780));
    gKepalaX += 1.6 + lompatan * .8;
    gKepalaY += -lompatan * 1.2;
    gKepalaZ += os(780, .3) * 1.6;
    gBadanX += 1 + lompatan * .8;
    gBadanY += lompatan * 1.6;
  } else if (g === 'hormat') {
    lenganR = 9.2 + os(1800, .2) * .35;
    lenganL = -6 + os(4200) * .4;
    gKepalaX += 2.5;
    gKepalaY += 7.5 + os(1500, .4) * 1.4;
    gKepalaZ += -.8;
    gBadanY += 1.4;
  } else if (g === 'tunduk') {
    gKepalaX += 1.5;
    gKepalaY += 18 + os(3600) * .8;
    gKepalaZ += 1.2;
    gBadanY += 3.2;
    lenganL = -8.4 + os(3600) * .35;
    lenganR = -8.4 + os(3900, .8) * .35;
  } else if (g === 'doa') {
    const se = os(2700);
    lenganL = 4.2 + se * .6;
    lenganR = 4.2 + se * .6;
    gKepalaX += 1.2;
    gKepalaY += 11 + os(5400, .2) * 1.0;
    gKepalaZ += 1.6;
    gBadanY += 1.8;
  } else if (g === 'tunjuk') {
    lenganR = 8.2 + 1.3 * os(1100) + .6 * os(3400, .5);
    lenganL = -4.5 + os(3000, .4) * .5;
    gKepalaX += 2 + os(2400) * .8;
    gKepalaY += -2.4;
    gKepalaZ += 1.5;
    gBadanX += 1.2;
  } else if (g === 'hati') {
    const detak = tenang ? .5 : Math.pow(.5 + .5 * Math.sin(ms * TAU / 1000), 2);
    lenganL = 4.8 + detak * 3.2;
    lenganR = 4.8 + detak * 3.2;
    gKepalaX += 1.2;
    gKepalaY += -1.4;
    gKepalaZ += 5 + os(1000, .2) * 1.4;
    gBadanZ += 1.6;
  } else if (g === 'buka') {
    const bukaan = os(3600);
    lenganL = 8.2 + bukaan * 1.5;
    lenganR = 8.2 + bukaan * 1.5;
    gKepalaX += -.8;
    gKepalaY += -3 + os(7200, .3) * .8;
    gKepalaZ += os(4600, .6) * 1.4;
    gBadanX += -1.2;
    gBadanZ += os(4600, .6) * 2.0;
  } else if (g === 'tari') {
    const ayun2 = os(1250);
    lenganL = 5.2 + 4.3 * ayun2;
    lenganR = 5.2 - 4.3 * ayun2;
    gKepalaX += os(2500, .9) * 2.2;
    gKepalaY += os(1250) * 1.4;
    gKepalaZ += os(1250, .5) * 5.2;
    gBadanX += os(1250, .3) * 1.6;
    gBadanZ += os(2500, .2) * 4.2;
  } else if (g === 'tutupmuka') {
    const malu = os(620);
    lenganL = 8.4 + malu * .9;
    lenganR = 8.4 - malu * .9;
    gKepalaX += 1.2;
    gKepalaY += 8 + os(3100, .2) * 1.2;
    gKepalaZ += os(2700, .6) * 2.2;
    gBadanX += -1.2;
    gBadanY += 1.2;
  } else if (g === 'mohon') {
    const getarr = os(420, .3) * .35 + os(1800) * .45;
    lenganL = 4.6 + getarr;
    lenganR = 4.6 - getarr * .8;
    gKepalaX += 1.2;
    gKepalaY += 8 + os(2600, .4) * 1.4;
    gKepalaZ += 3.0;
    gBadanY += 1.8;
  }

  const hidupArm = tenang ? 0 : tidur ? .3 : (pikir || dengar) ? .75 : 1;
  lenganL += (Math.sin(ms * TAU / 2900 - .5) * .5 + Math.sin(ms * TAU / 5200 + .9) * .32) * hidupArm;
  lenganR += (Math.sin(ms * TAU / 3200 + .7) * .5 + Math.sin(ms * TAU / 4700 - .2) * .32) * hidupArm;
  if (lompat) {
    const lomp = Math.abs(Math.sin(ms * Math.PI / 320)) * 2.1 * (g === 'diam' ? 1 : .5);
    lenganL += lomp;
    lenganR += lomp;
  }
  if (getar) {
    const gem = (Math.sin(ms * .052) * .65 + Math.sin(ms * .117) * .32) * (g === 'diam' ? 1 : .35);
    lenganL += gem;
    lenganR -= gem;
  }

  const bolaX = st.ex * 1.05 + (pikir ? -.2 : 0) + (r.bolaX || 0) + lirikX;
  const bolaY = -st.ey * .9 + (pikir ? .38 : 0) + (r.bolaY || 0) + lirikY;
  return {
    ParamEyeLOpen: batas(mataL, 0, 1.2),
    ParamEyeROpen: batas(mataR, 0, 1.2),
    ParamEyeLSmile: senyumL,
    ParamEyeRSmile: senyumR,
    ParamBrowLForm: alisL,
    ParamBrowRForm: alisR,
    ParamMouthForm: bibir,
    ParamMouthOpenY: tidur ? 0 : batas(buka, 0, 1),
    ParamCheek: batas(-pipi, -1, 0),
    ParamAngleX: batas(st.ex * 24 + (pikir ? -5 : dengar ? 4 : 0) + (r.kepalaX || 0) + ayunX + gKepalaX, -30, 30),
    ParamAngleY: batas(-st.ey * 20 + (pikir ? -5 : dengar ? 3 : 0) + (r.kepalaY || 0) + ayunY + gKepalaY, -30, 30),
    ParamAngleZ: batas(r.miring * 120 - st.ex * 4 + (dengar ? 4 : 0) + (r.kepalaZ || 0) + ayunZ + gKepalaZ, -30, 30),
    ParamEyeBallX: batas(bolaX, -1, 1),
    ParamEyeBallY: batas(bolaY, -1, 1),
    ParamBodyAngleX: batas(st.ex * 7 + (r.badanX || 0) + ayunX * .45 + gBadanX, -10, 10),
    ParamBodyAngleY: batas(-st.ey * 5 + (r.badanY || 0) + ayunY * .55 + gBadanY, -10, 10),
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

function tarikDari(zona, dx, dy) {
  const x = batas(angka(dx, 0), -1, 1), y = batas(angka(dy, 0), -1, 1);
  if (zona === 'kepala' || zona === 'pita' || zona === 'pipi') {
    return {bagian: 'kepala', k: {x: x * 14, y: -y * 12, putar: x * 15}, b: {x: 0, y: 0, putar: 0}};
  }
  if (zona === 'wajah' || zona === 'hidung' || zona === 'bahu' || zona === 'kaki') {
    return {bagian: 'badan', k: {x: x * 3, y: -y * 3, putar: x * 3}, b: {x: x * 7, y: -y * 6, putar: x * 9}};
  }
  return {bagian: null, k: {x: 0, y: 0, putar: 0}, b: {x: 0, y: 0, putar: 0}};
}

// karakter: catatan dari karakter.js; kosong = Hiyori bawaan
export async function muatHiyori(karakter = null) {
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
    model = await PIXI.live2d.Live2DModel.from(karakter ? berkasLive2d(karakter) : MODEL, {autoUpdate: false, autoInteract: false});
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
  const alias = {};
  if (karakter) {
    try {
      const p = inti.getModel().parameters, ada = new Map([...p.ids].map((id, i) => [id, i]));
      for (const id of Object.keys(targetDari(normal({})))) {
        const nama = ada.has(id) ? id : ada.has(namaLama(id)) ? namaLama(id) : null;
        // rentang lengan tiap model berbeda; hanya yang sama dengan bawaan yang digerakkan
        alias[id] = nama && /^ParamArm/.test(id) && p.minimumValues[ada.get(nama)] > -9 ? null : nama;
      }
    } catch {}
  }
  const set = (id, v) => {
    const nama = karakter ? alias[id] ?? (id in alias ? null : id) : id;
    if (nama) try { inti.setParameterValueById(nama, v); } catch {}
  };
  let kotak = null;
  if (karakter) {
    try { model.internalModel.update(16, 0); } catch {}
    kotak = kotakGambar(model.internalModel, W, H);
  }
  const awal = normal({});
  let target = targetDari(awal), kini = {...target};
  // Parameter di luar pose (rambut/rok hasil fisika) dibekukan saat mode tenang
  // agar tidak ada sisa ayunan setelah karakter dilepas.
  const beku = [];
  try {
    const ids = inti.getModel().parameters.ids;
    for (let i = 0; i < ids.length; i++) if (!(ids[i] in target) && !Object.values(alias).includes(ids[i])) beku.push([ids[i], inti.getParameterDefaultValue(i)]);
  } catch {}
  let terakhirPar = 0, lebar = wAwal, tinggi = hAwal, mati = false, tataKini = tataDari(null);
  let terakhirT = null, terakhirWaktu = 0, reaksi = null;
  let pegangan = null, tarikAwal = null, tarikZona = null, tenangKini = true;
  const tarikK = {x: 0, y: 0, putar: 0}, tujuK = {x: 0, y: 0, putar: 0};
  const tarikB = {x: 0, y: 0, putar: 0}, tujuB = {x: 0, y: 0, putar: 0};
  const nolTarik = (a, b) => { a.x = 0; a.y = 0; a.putar = 0; if (b) { b.x = 0; b.y = 0; b.putar = 0; } };
  const geserTarik = (kini, tuju, laju) => { for (const k of ['x', 'y', 'putar']) kini[k] += (tuju[k] - kini[k]) * laju; };

  // Diterapkan sebelum simpan parameter agar fisika rambut/rok/pita mengikuti
  // gerak kepala dan badan buatan kita.
  model.internalModel.on('afterMotionUpdate', () => {
    if (mati) return;
    const now = performance.now();
    const dt = terakhirPar ? Math.min(.1, Math.max(0, (now - terakhirPar) / 1000)) : .016;
    terakhirPar = now;
    const aktif = tenangKini ? 1 : 1 - Math.exp(-dt * 18);
    const balik = tenangKini ? 1 : 1 - Math.exp(-dt * 5.5);
    geserTarik(tarikK, tujuK, tarikZona === 'kepala' || tarikZona === 'badan' ? aktif : balik);
    geserTarik(tarikB, tujuB, tarikZona === 'badan' ? aktif : balik);
    for (const id in target) {
      const k = 1 - Math.exp(-dt * (GAYA_PARAM[id] || 10));
      const nilai = kini[id] + (target[id] - kini[id]) * k;
      kini[id] = nilai;
      set(id, nilai);
    }
  });
  // Ditegakkan lagi setelah fisika agar offset napas/kedip bawaan pustaka tidak
  // menimpa pose; parameter rambut/rok dibiarkan mengikuti hasil fisika.
  model.internalModel.on('beforeModelUpdate', () => {
    if (mati) return;
    for (const id in kini) set(id, kini[id]);
    if (tenangKini) for (const [id, v] of beku) set(id, v);
  });

  function hentikan() {
    if (mati) return;
    mati = true;
    pegangan = null; tarikAwal = null; tarikZona = null; reaksi = null;
    nolTarik(tarikK, tarikB); nolTarik(tujuK, tujuB);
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
      const k = kotak ? kameraKarakter(lw, lh, W, H, kotak, st.ex, st.ey, tataKini) : kameraDi(lw, lh, W, H, st.ex, st.ey, tataKini);
      model.scale.set(k.s);
      model.position.set(k.cx, k.cy);
      target = targetDari(st);
      tenangKini = st.tenang;
      const tambah = (id, d, lo = -30, hi = 30) => { target[id] = batas(target[id] + d, lo, hi); };
      if (tarikK.x) { tambah('ParamAngleX', tarikK.x); tambah('ParamBodyAngleX', tarikK.x * .22, -10, 10); }
      if (tarikK.y) { tambah('ParamAngleY', tarikK.y); tambah('ParamBodyAngleY', -tarikK.y * .14, -10, 10); }
      if (tarikK.putar) { tambah('ParamAngleZ', tarikK.putar); tambah('ParamBodyAngleZ', tarikK.putar * .25, -10, 10); }
      if (tarikB.x) { tambah('ParamBodyAngleX', tarikB.x, -10, 10); tambah('ParamAngleX', tarikB.x * .5); }
      if (tarikB.y) { tambah('ParamBodyAngleY', tarikB.y, -10, 10); tambah('ParamAngleY', tarikB.y * .5); }
      if (tarikB.putar) { tambah('ParamBodyAngleZ', tarikB.putar, -10, 10); tambah('ParamAngleZ', tarikB.putar * .5); }
      if (pegangan?.zona === 'pipi') target.ParamCheek = batas(target.ParamCheek - .45, -1, 0);
      if (reaksi) {
        const e = (performance.now() - reaksi.mulai) / 1000;
        if (e >= 0 && e < 1.15) {
          const angkat = Math.exp(-e * 1.7) * (1 - Math.exp(-e * 22));
          const goyang = Math.sin(e * 15) * Math.exp(-e * 2.6);
          const id = reaksi.sisi > 0 ? 'ParamArmLA' : 'ParamArmRA';
          target[id] = batas(target[id] + angkat * 4.2 + goyang * 1.6, -10, 10);
        } else reaksi = null;
      }
      // Waktu gerak tetap dibekukan saat mode tenang, tetapi fisika tetap diberi
      // delta nyata agar rambut/rok kembali diam setelah karakter dilepas.
      const dt = Math.max(0, Math.min(50, terakhirT === null ? 16.7 : st.t - terakhirT));
      if (!st.tenang) terakhirWaktu = st.t;
      terakhirT = st.t;
      try { model.internalModel.update(dt, terakhirWaktu); } catch {}
      try { app.render(); } catch {}
    },
    kena(x, y, w, h, ex, ey) {
      if (kotak) return kenaKarakter(x, y, Math.max(1, w || lebar), Math.max(1, h || tinggi), W, H, kotak, ex || 0, ey || 0, tataKini);
      return kenaDi(x, y, Math.max(1, w || lebar), Math.max(1, h || tinggi), ex, ey, {W, H, tata: tataKini});
    },
    pegang(hit, x, y) {
      if (!hit) return;
      if (hit.zona !== 'tangan') {
        const sama = pegangan && pegangan.zona === hit.zona && (pegangan.sisi ?? 0) === (hit.sisi ?? 0);
        if (!sama) tarikAwal = {x, y};
        pegangan = {...hit, x, y};
        const dx = batas((x - tarikAwal.x) / Math.max(80, lebar * .28), -1, 1);
        const dy = batas((y - tarikAwal.y) / Math.max(80, tinggi * .28), -1, 1);
        const t = tarikDari(hit.zona, dx, dy);
        tarikZona = t.bagian;
        tujuK.x = t.k.x; tujuK.y = t.k.y; tujuK.putar = t.k.putar;
        tujuB.x = t.b.x; tujuB.y = t.b.y; tujuB.putar = t.b.putar;
        if (!t.bagian) nolTarik(tujuK, tujuB);
        return;
      }
      if (!hit.sisi) return;
      const now = performance.now();
      if (reaksi && reaksi.sisi === hit.sisi && now - reaksi.mulai < 160) return;
      reaksi = {sisi: hit.sisi, mulai: now};
    },
    lepas() {
      reaksi = null;
      pegangan = null; tarikAwal = null; tarikZona = null;
      nolTarik(tujuK, tujuB);
    },
    hentikan,
  };
}

// ---------- karakter unggahan ----------
// Model lain bisa memakai nama parameter gaya lama (PARAM_ANGLE_X) dan rentang lengan yang berbeda.
const namaLama = id => id.replace(/([a-z])([A-Z])/g, '$1_$2').replace(/([LR])(Open|Smile|Form)$/, '$1_$2').toUpperCase();
function berkasLive2d(karakter) {
  return Object.entries(karakter.berkas).map(([nama, blob]) => {
    const f = new File([blob], nama, {type: blob.type});
    Object.defineProperty(f, 'webkitRelativePath', {value: nama});
    return f;
  });
}
// Kotak yang benar-benar tergambar; kanvas model sering jauh lebih besar dari karakternya.
function kotakGambar(internal, W, H) {
  const inti = internal.coreModel, k = {x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity};
  try {
    for (let i = 0; i < inti.getDrawableCount(); i++) {
      if (inti.getDrawableOpacity(i) < .05) continue;
      const b = internal.getDrawableBounds(i);
      if (!(b.width > 0) || !(b.height > 0)) continue;
      k.x1 = Math.min(k.x1, b.x); k.y1 = Math.min(k.y1, b.y); k.x2 = Math.max(k.x2, b.x + b.width); k.y2 = Math.max(k.y2, b.y + b.height);
    }
  } catch {}
  k.x1 = Math.max(0, k.x1); k.y1 = Math.max(0, k.y1); k.x2 = Math.min(W, k.x2); k.y2 = Math.min(H, k.y2);
  const lebar = k.x2 - k.x1, tinggi = k.y2 - k.y1;
  return lebar > 10 && tinggi > 10 ? {x: k.x1, y: k.y1, lebar, tinggi} : {x: 0, y: 0, lebar: W, tinggi: H};
}
// Karakter seluruh badan diperbesar dari atas; setengah badan ditampilkan utuh.
export function kameraKarakter(w, h, W, H, kotak, ex = 0, ey = 0, tata = null) {
  const t = tataDari(tata), jangkung = kotak.tinggi / kotak.lebar > 1.5;
  const s = Math.min(h * (jangkung ? 1.35 : .9) / kotak.tinggi, w * .92 / kotak.lebar) * t.skala;
  const atas = h * .06 - (t.skala - 1) * h * .25, utuh = kotak.tinggi * s < h * .94;
  return {
    s,
    cx: w / 2 - (kotak.x + kotak.lebar / 2 - W / 2) * s + ex * w * .01 + t.x / 100 * w,
    cy: (utuh ? h / 2 - (kotak.y + kotak.tinggi / 2 - H / 2) * s : atas - (kotak.y - H / 2) * s) + ey * h * .008 - t.y / 100 * h,
  };
}
export function kenaKarakter(x, y, w, h, W, H, kotak, ex, ey, tata) {
  const k = kameraKarakter(w, h, W, H, kotak, ex, ey, tata);
  const nx = ((x - k.cx) / k.s + W / 2 - kotak.x) / kotak.lebar - .5, ny = ((y - k.cy) / k.s + H / 2 - kotak.y) / kotak.tinggi;
  if (ny < 0 || ny > 1 || Math.abs(nx) > .5) return null;
  const kepala = kotak.tinggi / kotak.lebar > 1.5 ? .22 : .5;
  if (ny < kepala) {
    if (Math.abs(nx) > .3) return null;
    if (ny < kepala * .5) return {zona: 'kepala'};
    return Math.abs(nx) > .08 && ny > kepala * .6 ? {zona: 'pipi', sisi: nx < 0 ? -1 : 1} : {zona: 'wajah'};
  }
  if (Math.abs(nx) > .3) return null;
  if (ny < kepala + .3 * (1 - kepala)) return {zona: ny < kepala * 1.35 && Math.abs(nx) > .1 ? 'bahu' : 'jaga'};
  return ny > .6 ? {zona: 'kaki'} : {zona: 'jaga'};
}

export function poseHiyori(o = {}) {
  return targetDari(normal(o));
}

// Kecepatan respons tiap parameter (1/detik): mulut dan mata mengikuti cepat,
// kepala lebih tenang, badan dan lengan lebih lembut agar transisi halus.
const GAYA_PARAM = {
  ParamMouthOpenY: 26,
  ParamEyeLOpen: 22, ParamEyeROpen: 22,
  ParamEyeLSmile: 18, ParamEyeRSmile: 18,
  ParamEyeBallX: 18, ParamEyeBallY: 18,
  ParamBrowLForm: 14, ParamBrowRForm: 14,
  ParamMouthForm: 15, ParamCheek: 12,
  ParamAngleX: 10, ParamAngleY: 10, ParamAngleZ: 10,
  ParamBodyAngleX: 7.5, ParamBodyAngleY: 7.5, ParamBodyAngleZ: 7.5,
  ParamArmLA: 11, ParamArmRA: 11,
  ParamBreath: 5,
};
