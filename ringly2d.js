// Avatar Ringly 2D: rig mesh hasil potongan ilustrasi.
// RIG = avatar Live2D bergaya VTuber (bawaan mode Live2D);
// RIG_NYATA = potret realistis yang kini dipakai mode Nyata (dengan rias panggung Nyata).
// Pendekatan mesh-warp + fisika pegas terinspirasi dari konsep lobehub/live2d-editor
// (MIT), diimplementasikan ulang secara mandiri untuk kontrak renderer Ringly.
// Ini bukan model .moc3 Cubism; semua gerak berasal dari deformasi mesh tekstur ini.

const TAU = Math.PI * 2, DEG = Math.PI / 180;
const batas = (n, a, b) => Math.max(a, Math.min(b, n));
const angka = (n, b) => typeof n === 'number' && Number.isFinite(n) ? n : b;
const halus = (a, b, x) => { const u = batas((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
const tataDari = t => {
  const o = t && typeof t === 'object' ? t : {};
  return {x: batas(angka(o.x, 0), -50, 50), y: batas(angka(o.y, 0), -50, 50), skala: batas(angka(o.skala, 1), .5, 2)};
};

// ---------- rig bawaan Live2D gaya VTuber (dicerminkan dari avatar/ringly/ringly.json) ----------
export const RIG = {
  format: 'ringly-live2d-style/rig@1',
  name: 'Ringly · VTuber',
  texture: 'ringly.png',
  width: 540, height: 760,
  camera: {anchorX: 270, anchorY: 380, faceY: .57},
  features: {
    face: {cx: 266, cy: 224, rx: 68, ry: 62, angle: 0},
    eyes: {
      l: {cx: 233, cy: 197, rx: 20, ry: 13, angle: 0},
      r: {cx: 299, cy: 197, rx: 20, ry: 13, angle: 0},
    },
    brows: {
      l: {cx: 236, cy: 183, rx: 24, ry: 8, angle: 0},
      r: {cx: 300, cy: 183, rx: 24, ry: 8, angle: 0},
    },
    mouth: {cx: 265, cy: 244.5, rx: 14, ry: 7, angle: 0},
    lipUpper: {cx: 265, cy: 242.8, rx: 13, ry: 4.5, angle: 0},
    lipLower: {cx: 265, cy: 247.5, rx: 13, ry: 6.5, angle: 0},
    corners: {l: {cx: 254.5, cy: 244.5}, r: {cx: 276, cy: 244.5}},
    cheeks: {
      l: {cx: 224, cy: 222, rx: 22, ry: 14, angle: 0},
      r: {cx: 308, cy: 222, rx: 22, ry: 14, angle: 0},
    },
    hair: {
      l: {cx: 158, cy: 345, rx: 56, ry: 190},
      r: {cx: 372, cy: 345, rx: 56, ry: 190},
    },
    jaw: {cx: 265, sigma: 40},
    neckPivot: {x: 266, y: 304},
    bodyPivot: {x: 271, y: 742},
  },
  mesh: {cell: 20, faceCell: 8, faceBox: [196, 150, 336, 290]},
  mouthFx: {gap0: 10.5, slope: .75, ryMin: 1, ryMax: 9, rx0: 10, rxK: 8.5, ayK: 3.6},
  zones: {
    pita: {yMax: 150, xMin: 88, xMax: 444},
    face: {cx: 266, cy: 224, rx: 68, ry: 62, angle: 0},
    cheeks: {l: {cx: 224, cy: 222, rx: 28, ry: 20}, r: {cx: 308, cy: 222, rx: 28, ry: 20}},
    nose: {cx: 264, cy: 222, rx: 11, ry: 9},
    jaga: {xMin: 218, xMax: 322, yMin: 430, yMax: 600},
    tangan: {l: {cx: 112, cy: 700, rx: 42, ry: 70}, r: {cx: 428, cy: 700, rx: 42, ry: 70}},
    kepala: {cx: 266, cy: 205, rx: 190, ry: 200},
    bahu: {xMin: 82, xMax: 474, yMin: 392, yMax: 530},
  },
};

// ---------- rig potret realistis untuk mode Nyata (dicerminkan dari avatar/nyata/nyata.json) ----------
export const RIG_NYATA = {
  format: 'ringly-live2d-style/rig@1',
  name: 'Ringly · Nyata',
  texture: 'nyata.png',
  width: 540, height: 760,
  camera: {anchorX: 262, anchorY: 380, faceY: .56},
  features: {
    face: {cx: 262, cy: 232, rx: 72, ry: 70, angle: 0},
    eyes: {
      l: {cx: 226, cy: 208, rx: 20, ry: 12, angle: 0},
      r: {cx: 297, cy: 208, rx: 20, ry: 12, angle: 0},
    },
    brows: {
      l: {cx: 224, cy: 189, rx: 26, ry: 8, angle: 0},
      r: {cx: 300, cy: 189, rx: 26, ry: 8, angle: 0},
    },
    mouth: {cx: 262, cy: 273, rx: 33, ry: 12, angle: 0},
    lipUpper: {cx: 261, cy: 269.5, rx: 26, ry: 5.5, angle: 0},
    lipLower: {cx: 262, cy: 276.5, rx: 25, ry: 7, angle: 0},
    corners: {l: {cx: 234, cy: 266.5}, r: {cx: 290, cy: 266.5}},
    cheeks: {
      l: {cx: 215, cy: 237, rx: 26, ry: 16, angle: 0},
      r: {cx: 307, cy: 237, rx: 26, ry: 16, angle: 0},
    },
    hair: {
      l: {cx: 150, cy: 360, rx: 58, ry: 200},
      r: {cx: 380, cy: 360, rx: 56, ry: 200},
    },
    jaw: {cx: 262, sigma: 46},
    neckPivot: {x: 262, y: 330},
    bodyPivot: {x: 262, y: 742},
  },
  mesh: {cell: 20, faceCell: 8, faceBox: [184, 156, 340, 312]},
  zones: {
    pita: {yMax: 160, xMin: 95, xMax: 430},
    face: {cx: 262, cy: 232, rx: 72, ry: 70, angle: 0},
    cheeks: {l: {cx: 215, cy: 237, rx: 30, ry: 20}, r: {cx: 307, cy: 237, rx: 30, ry: 20}},
    nose: {cx: 260, cy: 252, rx: 14, ry: 12},
    jaga: {xMin: 200, xMax: 325, yMin: 445, yMax: 610},
    tangan: {l: {cx: 145, cy: 685, rx: 46, ry: 80}, r: {cx: 378, cy: 685, rx: 46, ry: 80}},
    kepala: {cx: 262, cy: 205, rx: 176, ry: 200},
    bahu: {xMin: 72, xMax: 452, yMin: 395, yMax: 520},
  },
};

const salin = o => JSON.parse(JSON.stringify(o));

function gabungRig(tambahan, dasar = RIG) {
  const rig = salin(dasar);
  if (!tambahan || typeof tambahan !== 'object') return rig;
  for (const k of ['format', 'name', 'texture', 'width', 'height']) if (k in tambahan) rig[k] = tambahan[k];
  if (tambahan.camera) Object.assign(rig.camera, tambahan.camera);
  if (tambahan.features) for (const [k, v] of Object.entries(tambahan.features)) rig.features[k] = v && typeof v === 'object' ? {...(rig.features[k] || {}), ...v} : v;
  if (tambahan.mesh) Object.assign(rig.mesh, tambahan.mesh);
  if (tambahan.mouthFx) rig.mouthFx = {...(rig.mouthFx || {}), ...tambahan.mouthFx};
  if (tambahan.zones) for (const [k, v] of Object.entries(tambahan.zones)) rig.zones[k] = v && typeof v === 'object' ? {...(rig.zones[k] || {}), ...v} : v;
  return rig;
}

// ---------- jadwal kedip & lirikan deterministik ----------
function acak(seed) {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}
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

// ---------- rupa per mood (78 kunci, sama dengan MOODS aplikasi) ----------
const M = (mata, senyum, alis, bibir, pipi, miring = 0, buka = 0, kedip = 0, lain = null) =>
  ({mata, senyum, alis, bibir, pipi, miring, buka, kedip, ...(lain || {})});
export const RASA = {
  tidur:     M(0, .1, -.1, -.3, 0, .16, 0, 0, {kepalaX: -5, kepalaY: 6, bolaY: -.25, badanX: -3, badanZ: 2}),
  ngantuk:   M(.3, .05, -.2, -.25, .12, .13, .35, 0, {mataL: .24, mataR: .36, kepalaX: -4, kepalaY: 5, bolaY: -.3, gerak: 'ayun'}),
  santai:    M(.95, .35, 0, .5, .25, .05, .04, 0, {kepalaX: 2, gerak: 'ayun'}),
  senyum:    M(.95, .75, .08, .95, .6, .1, .08, 0, {kepalaY: -2, gerak: 'ayun'}),
  kalem:     M(.7, .45, -.05, .55, .3, .09, .03, 0, {kepalaY: -1, bolaY: .12, gerak: 'ayun'}),
  melamun:   M(.8, .2, .15, .25, .2, .17, .05, 0, {alisL: -.3, alisR: .15, bolaX: .6, bolaY: .55, kepalaX: 8, kepalaY: -4, kepalaZ: 4, gerak: 'ayun'}),
  nyanyi:    M(.2, .9, .2, .85, .55, .14, .65, 0, {kepalaX: 4, kepalaY: -3, kepalaZ: 6, badanZ: 4, gerak: 'goyang'}),
  penasaran: M(1.12, .15, .05, .35, .25, .15, .32, 0, {mataL: 1.0, mataR: 1.15, alisL: -.65, alisR: .15, bolaX: .55, bolaY: .25, kepalaX: 10, kepalaY: -4, kepalaZ: 5, gerak: 'ayun'}),
  nguap:     M(.05, .35, -.45, -.4, .25, .1, 1, 0, {kepalaX: -3, kepalaY: 8, bolaY: -.4, gerak: 'ayun'}),
  kedip:     M(.05, .25, 0, .35, .25, .04, .02, 0, {}),
  kedipgoda: M(.95, .3, .15, .95, .8, -.18, .22, 0, {mataL: 0, senyumL: 1, mataR: 1.05, senyumR: .25, alisL: -.4, alisR: .2, kepalaX: -5, kepalaY: -2, kepalaZ: -4, gerak: 'goyang'}),
  lirik:     M(.55, .5, .15, .7, .6, .1, .05, 0, {alisL: -.35, alisR: .2, bolaX: .85, kepalaX: 10, kepalaY: 1, gerak: 'ayun'}),
  lihat:     M(1.02, .25, .05, .5, .3, .06, .08, 0, {bolaX: .25, bolaY: .15, kepalaX: 3, kepalaY: -1, gerak: 'ayun'}),
  hangat:    M(.85, .7, -.1, .85, .8, .14, .12, 0, {alisL: -.16, alisR: -.05, kepalaY: -3, kepalaZ: 4, gerak: 'ayun'}),
  bicara:    M(.98, .25, .06, .55, .25, .05, .2, 0, {kepalaX: 2, gerak: 'ayun'}),
  mikir:     M(.8, .05, .15, -.15, .15, .12, .02, 0, {alisL: -.35, alisR: .45, bolaX: -.55, bolaY: .6, kepalaX: -8, kepalaY: -4, kepalaZ: 5, gerak: 'ayun'}),
  senang:    M(.2, 1, .3, 1, .8, .1, .65, 0, {kepalaY: -3, gerak: 'lompat'}),
  sapa:      M(.95, .5, .2, 1, .6, -.14, .45, 0, {mataL: 0, senyumL: 1, mataR: 1.1, senyumR: .25, alisL: -.25, alisR: .25, kepalaX: 4, kepalaY: -3, kepalaZ: -5, gerak: 'goyang'}),
  sayang:    M(.3, 1, .15, 1, 1, .16, .3, 0, {kepalaX: 3, kepalaY: -4, kepalaZ: 5, gerak: 'ayun'}),
  malu:      M(.2, .95, -.3, .45, 1, -.17, .15, 0, {alisL: -.4, alisR: -.25, bolaX: -.3, kepalaX: -4, kepalaY: 9, kepalaZ: -7, badanX: -4, gerak: 'ayun'}),
  kaget:     M(1.2, 0, -.85, -.8, .15, -.04, .85, 0, {alisL: -.95, alisR: -.8, bolaY: .2, kepalaY: -8, kepalaZ: -4, badanX: -3, gerak: 'lompat'}),
  sedih:     M(.65, 0, -.95, -1.4, .1, .1, .12, 0, {alisL: -1, alisR: -.9, bolaY: -.55, bolaX: -.15, kepalaX: -3, kepalaY: 9, kepalaZ: 5, badanX: -2, gerak: 'ayun'}),
  peluk:     M(.12, 1, .1, .95, 1, .2, .15, 0, {kepalaY: 3, kepalaZ: 6, badanX: 2, gerak: 'ayun'}),
  ketawa:    M(.08, 1, .35, 1, .85, .15, 1, 0, {mataL: .05, mataR: .12, kepalaX: 2, kepalaY: 4, kepalaZ: 5, badanX: 2, badanY: 3, gerak: 'lompat'}),
  ngambek:   M(.85, .35, .8, -1.3, .65, -.15, .25, 0, {mataL: .22, mataR: .6, alisL: .95, alisR: .65, bolaX: .6, kepalaX: 12, kepalaY: 2, kepalaZ: -8, badanZ: -3, gerak: 'geleng'}),
  semangat:  M(1.15, .45, .35, .95, .55, -.06, .55, 0, {mataL: 1.1, mataR: 1.15, kepalaX: 2, kepalaY: -4, kepalaZ: -3, badanX: 4, gerak: 'lompat'}),
  makan:     M(.55, .75, .1, .75, .6, .1, .55, 0, {kepalaX: 3, kepalaY: 2, kepalaZ: 4, gerak: 'angguk'}),
  bangga:    M(.15, .85, .1, 1, .5, -.08, .32, 0, {mataL: .12, mataR: .18, alisL: -.3, alisR: .3, kepalaX: 2, kepalaY: -13, kepalaZ: -5, bolaY: -.15, badanX: 4, gerak: 'ayun'}),
  jahil:     M(.9, .35, .1, .95, .65, .17, .35, 0, {mataL: 0, senyumL: 1, mataR: 1.05, senyumR: .15, alisL: -.55, alisR: .35, bolaX: .35, kepalaX: 6, kepalaY: -3, kepalaZ: 6, gerak: 'goyang'}),
  nangis:    M(.12, .2, -1, -1.5, .85, .09, .6, 0, {mataL: .1, mataR: .16, senyumL: .15, senyumR: .22, alisL: -1, alisR: -.95, bolaY: -.35, kepalaX: -2, kepalaY: 8, kepalaZ: 4, badanY: 2, gerak: 'goyang'}),
  terharu:   M(.85, .7, -.6, .55, 1, .14, .22, 0, {alisL: -.75, alisR: -.55, bolaY: .25, kepalaY: 3, kepalaZ: 5, gerak: 'ayun'}),
  takut:     M(1.1, 0, -.95, -1.1, .05, -.08, .5, 0, {alisL: -1, alisR: -.85, bolaX: -.35, bolaY: -.3, kepalaX: -6, kepalaY: 3, kepalaZ: -4, badanX: -4, badanZ: -3, gerak: 'getar'}),
  bingung:   M(1, .05, -.3, -.35, .2, .15, .3, 0, {alisL: -.65, alisR: .1, bolaX: .55, bolaY: .35, kepalaX: 9, kepalaY: 3, kepalaZ: 7, gerak: 'ayun'}),
  pusing:    M(.7, .05, -.35, -.55, .3, .18, .4, 0, {mataL: .5, mataR: .88, alisL: -.6, alisR: .25, bolaX: -.45, bolaY: .45, kepalaX: -6, kepalaY: 4, kepalaZ: 10, badanZ: 5, gerak: 'goyang'}),
  bosan:     M(.38, .05, -.05, -.5, .1, .13, .12, 0, {mataL: .3, mataR: .46, alisL: -.15, alisR: .1, bolaX: .65, kepalaX: 14, kepalaY: 2, kepalaZ: 5, gerak: 'ayun'}),
  cemburu:   M(.65, .05, .15, -.95, .85, -.1, .12, 0, {mataL: .45, mataR: .78, alisL: -.45, alisR: .55, bolaX: .6, bolaY: -.05, kepalaX: 10, kepalaY: 2, kepalaZ: -5, badanX: 3, gerak: 'ayun'}),
  marah:     M(.95, 0, 1, -1.45, .35, -.04, .8, 0, {mataL: .88, mataR: .98, alisL: 1, alisR: 1, bolaX: .15, bolaY: .05, kepalaX: 0, kepalaY: 4, badanX: 5, badanZ: -2, gerak: 'getar'}),
  kecewa:    M(.3, .05, -.85, -1.25, .05, .08, .08, 0, {alisL: -.95, alisR: -.75, bolaY: -.55, kepalaX: 0, kepalaY: 10, kepalaZ: 4, gerak: 'ayun'}),
  kagum:     M(1.2, .55, -.5, .75, .55, .08, .5, 0, {alisL: -.6, alisR: -.45, bolaY: .25, kepalaX: 2, kepalaY: -6, kepalaZ: 4, gerak: 'ayun'}),
  lapar:     M(1.15, .1, -.3, -.1, .55, .08, .55, 0, {alisL: -.55, alisR: .1, bolaY: -.35, bolaX: .35, kepalaX: 6, kepalaY: 3, kepalaZ: 4, gerak: 'ayun'}),
  jempol:    M(.95, .5, .2, 1, .7, .13, .5, 0, {mataL: 0, senyumL: 1, mataR: 1.05, senyumR: .3, alisL: -.3, alisR: .3, kepalaX: 5, kepalaY: -3, kepalaZ: 5, gerak: 'goyang'}),
  peace:     M(.95, .5, .2, 1, .7, -.16, .55, 0, {mataL: 0, senyumL: 1, mataR: 1.08, senyumR: .25, alisL: -.2, alisR: .3, kepalaX: -5, kepalaY: -2, kepalaZ: -6, gerak: 'goyang'}),
  cium:      M(.95, .5, -.05, .8, 1, -.15, .2, 0, {mataL: 0, senyumL: 1, mataR: 1.05, senyumR: .2, alisL: -.2, alisR: -.05, kepalaX: -4, kepalaY: 2, kepalaZ: -5, gerak: 'ayun'}),
  jaga:      M(1, .05, .55, -.6, .05, .02, .04, 0, {alisL: .6, alisR: .5, bolaX: -.25, kepalaX: -4, kepalaY: 1, badanX: 2}),
  manja:     M(1.1, .45, -.55, .7, 1, -.18, .25, 0, {alisL: -.7, alisR: -.4, bolaY: .35, kepalaX: -5, kepalaY: -4, kepalaZ: -6, gerak: 'goyang'}),
  curiga:    M(.6, .05, 0, .1, .1, .12, .03, 0, {mataL: .28, mataR: .95, alisL: -.8, alisR: .4, bolaX: -.65, bolaY: -.1, kepalaX: -10, kepalaY: 2, kepalaZ: 6, badanX: -3, gerak: 'ayun'}),
  kesal:     M(.72, .02, .85, -.95, .2, -.09, .28, 0, {mataL: .58, mataR: .86, alisL: .95, alisR: .7, bolaX: .35, bolaY: -.05, kepalaX: 5, kepalaY: 3, kepalaZ: -4, badanX: 3, gerak: 'getar'}),
  gugup:     M(1.08, .05, -.8, -.45, .85, .08, .3, 0, {alisL: -.9, alisR: -.55, bolaX: .55, bolaY: .25, kepalaX: 7, kepalaY: 2, kepalaZ: 5, badanX: 2, gerak: 'getar'}),
  lega:      M(.15, 1, -.1, .85, .5, .1, .42, 0, {kepalaX: 2, kepalaY: 3, kepalaZ: 4, gerak: 'ayun'}),
  rindu:     M(.72, .35, -.55, .35, .9, .15, .12, 0, {alisL: -.65, alisR: -.45, bolaX: .35, bolaY: .45, kepalaX: 6, kepalaY: -4, kepalaZ: 4, gerak: 'ayun'}),
  murung:    M(.42, .02, -.9, -1.3, 0, .14, .05, 0, {alisL: -.95, alisR: -.85, bolaY: -.65, kepalaX: -2, kepalaY: 12, kepalaZ: 8, badanX: -3, badanZ: 2, gerak: 'ayun'}),
  panik:     M(1.2, 0, -1, -1.4, .25, -.1, 1, 0, {mataL: 1.12, mataR: 1.2, alisL: -1, alisR: -.75, bolaX: .5, bolaY: .2, kepalaX: -6, kepalaY: -4, kepalaZ: 8, badanX: -6, badanY: 3, gerak: 'getar'}),
  sombong:   M(.65, .25, 0, 1, .25, -.12, .05, 0, {mataL: .42, mataR: .95, alisL: -.55, alisR: .45, bolaX: .45, bolaY: -.3, kepalaX: 8, kepalaY: -10, kepalaZ: -6, badanX: 5, gerak: 'ayun'}),
  heran:     M(1.15, .05, -.25, .1, .2, .18, .5, 0, {alisL: -.75, alisR: -.15, bolaX: .35, bolaY: .1, kepalaX: 8, kepalaY: -5, kepalaZ: -6, gerak: 'ayun'}),
  berharap:  M(1.15, .4, -.6, .5, .9, .12, .2, 0, {alisL: -.75, alisR: -.5, bolaX: .25, bolaY: .5, kepalaX: 5, kepalaY: -6, kepalaZ: 5, gerak: 'ayun'}),
  kucing:    M(.12, 1, .2, 1, .8, .15, .35, 0, {alisL: -.25, alisR: .1, kepalaX: 4, kepalaY: 2, kepalaZ: 5, gerak: 'goyang'}),
  kenyang:   M(.15, 1, .05, 1, .8, -.09, .3, 0, {kepalaX: 3, kepalaY: 2, kepalaZ: -4, gerak: 'angguk'}),
  canggung:  M(1, .1, -.45, -.3, .95, -.13, .2, 0, {alisL: -.6, alisR: .05, bolaX: -.65, bolaY: -.25, kepalaX: -10, kepalaY: 4, kepalaZ: -6, badanX: -3, gerak: 'getar'}),
  jijik:     M(.45, 0, .75, -1.65, .05, -.14, .55, 0, {mataL: .15, mataR: .62, alisL: .95, alisR: .35, bolaX: .6, bolaY: -.2, kepalaX: -15, kepalaY: 6, kepalaZ: -9, badanX: -6, badanZ: -3, gerak: 'getar'}),
  bengong:   M(.98, .04, .05, -.15, .1, .11, .2, 0, {bolaX: -.15, bolaY: .45, kepalaX: 4, kepalaY: -4, kepalaZ: 3, gerak: 'ayun'}),
  takjub:    M(1.2, .25, -.65, .45, .55, -.06, .72, 0, {alisL: -.75, alisR: -.6, bolaY: .4, kepalaX: 0, kepalaY: -10, kepalaZ: -3, badanX: 3, gerak: 'lompat'}),
  menyesal:  M(.55, .05, -.9, -1.1, .35, .12, .22, 0, {alisL: -1, alisR: -.8, bolaY: -.5, kepalaX: -2, kepalaY: 12, kepalaZ: 6, badanX: -2, gerak: 'ayun'}),
  cuek:      M(.45, .04, .05, -.25, .05, .12, .02, 0, {mataL: .38, mataR: .5, alisL: -.4, alisR: .15, bolaX: .7, bolaY: .2, kepalaX: 14, kepalaY: -2, kepalaZ: 5, badanX: 2, gerak: 'ayun'}),
  menolak:   M(.12, .15, .7, -1.2, .15, -.07, .35, 0, {mataL: .08, mataR: .2, alisL: .8, alisR: .6, kepalaX: -8, kepalaY: 3, kepalaZ: -5, badanX: -4, badanZ: -3, gerak: 'geleng'}),
  setuju:    M(.95, .7, .08, .95, .55, .08, .45, 0, {kepalaX: 2, kepalaY: 4, kepalaZ: 3, bolaY: .1, gerak: 'angguk'}),
  terpesona: M(1.2, .35, -.55, .85, 1, .14, .4, 0, {alisL: -.65, alisR: -.45, bolaX: .15, bolaY: .3, kepalaX: 3, kepalaY: -5, kepalaZ: 5, gerak: 'ayun'}),
  menang:    M(.15, 1, .3, 1, .8, .12, .7, 0, {kepalaX: 2, kepalaY: -4, kepalaZ: 4, badanX: 3, gerak: 'lompat'}),
  hormat:    M(.8, .5, 0, .7, .45, .08, .18, 0, {kepalaX: 3, kepalaY: 6, kepalaZ: 2, gerak: 'angguk'}),
  berdoa:    M(.15, .55, -.05, .55, .5, .07, .14, 0, {kepalaX: 1.5, kepalaY: 9, kepalaZ: 2, gerak: 'ayun'}),
  tunduk:    M(.35, .35, -.45, .25, .55, .1, .12, 0, {kepalaX: 2, kepalaY: 12, kepalaZ: 3, badanX: 4, gerak: 'diam'}),
  kedinginan: M(.55, .25, -.5, -.15, .45, .07, .24, 0, {mataL: .4, mataR: .55, kepalaX: 6, kepalaY: 2, kepalaZ: -3, gerak: 'getar'}),
  kegerahan: M(.42, .25, -.3, -.1, .9, -.08, .38, 0, {mataL: .3, mataR: .5, kepalaX: 2, kepalaY: -3, kepalaZ: -5, bolaY: .1, gerak: 'ayun'}),
  berbisik:  M(.85, .4, .05, .45, .55, .12, .14, 0, {mataL: .04, senyumL: 1, mataR: 1.02, senyumR: .2, bolaX: .5, kepalaX: 4, kepalaY: -7, kepalaZ: 7, gerak: 'ayun'}),
  merajuk:   M(.55, .25, .75, -1.1, .8, -.14, .18, 0, {mataL: .2, mataR: .55, alisL: .9, alisR: .6, bolaX: .55, kepalaX: 4, kepalaY: 6, kepalaZ: -7, badanZ: -3, gerak: 'geleng'}),
  menunjuk:  M(1.05, .45, .2, .65, .4, .05, .28, 0, {bolaX: .5, kepalaX: 3, kepalaY: -8, kepalaZ: 3, badanX: 3, gerak: 'ayun'}),
  menari:    M(.35, .9, .25, .95, .75, .13, .5, 0, {kepalaX: 3, kepalaY: -4, kepalaZ: 7, badanZ: 5, gerak: 'goyang'}),
  genit:     M(1, .4, .15, .95, .9, -.17, .25, 0, {mataL: 0, senyumL: 1, mataR: 1.05, senyumR: .2, alisL: -.45, alisR: .25, bolaX: .55, kepalaX: -4, kepalaY: -3, kepalaZ: -7, gerak: 'goyang'}),
  menghibur: M(.25, 1, .3, .95, .7, .12, .6, 0, {mataL: .08, mataR: .15, kepalaX: 2, kepalaY: 3, kepalaZ: 5, gerak: 'lompat'}),
  gemas:        M(1.1, .45, -.55, .7, 1, -.13, .35, 0, {alisL: -.7, alisR: -.4, bolaY: .35, kepalaX: -5, kepalaY: -4, kepalaZ: -6, gerak: 'goyang'}),
  tersipu:      M(.2, .95, -.3, .45, 1, -.12, .1, 0, {alisL: -.4, alisR: -.25, bolaX: -.3, kepalaX: -4, kepalaY: 9, kepalaZ: -7, badanX: -4, gerak: 'ayun'}),
  ngakak:       M(.08, 1, .35, 1, .85, .09, .9, 0, {mataL: .05, mataR: .12, kepalaX: 2, kepalaY: 4, kepalaZ: 5, badanX: 2, badanY: 3, gerak: 'lompat'}),
  sinis:        M(.6, .05, 0, .1, .1, .07, .07, 0, {mataL: .28, mataR: .95, alisL: -.8, alisR: .4, bolaX: -.65, bolaY: -.1, kepalaX: -10, kepalaY: 2, kepalaZ: 6, badanX: -3, gerak: 'ayun'}),
  syok:         M(1.2, 0, -.85, -.8, .15, .02, .95, 0, {alisL: -.95, alisR: -.8, bolaY: .2, kepalaY: -8, kepalaZ: -4, badanX: -3, gerak: 'lompat'}),
  melotot:      M(1.15, .05, -.25, .1, .2, .13, .35, 0, {alisL: -.75, alisR: -.15, bolaX: .35, bolaY: .1, kepalaX: 8, kepalaY: -5, kepalaZ: -6, gerak: 'ayun'}),
  patahhati:    M(.12, .2, -1, -1.5, .85, .14, .4, 0, {mataL: .1, mataR: .16, senyumL: .15, senyumR: .22, alisL: -1, alisR: -.95, bolaY: -.35, kepalaX: -2, kepalaY: 8, kepalaZ: 4, badanY: 2, gerak: 'goyang'}),
  jatuhcinta:   M(1.2, .35, -.55, .85, 1, .09, .5, 0, {alisL: -.65, alisR: -.45, bolaX: .15, bolaY: .3, kepalaX: 3, kepalaY: -5, kepalaZ: 5, gerak: 'ayun'}),
  ngorok:       M(.3, .05, -.2, -.25, .12, .18, .55, 0, {mataL: .24, mataR: .36, kepalaX: -4, kepalaY: 5, bolaY: -.3, gerak: 'ayun'}),
  sakit:        M(.7, .05, -.35, -.55, .3, .13, .3, 0, {mataL: .5, mataR: .88, alisL: -.6, alisR: .25, bolaX: -.45, bolaY: .45, kepalaX: -6, kepalaY: 4, kepalaZ: 10, badanZ: 5, gerak: 'goyang'}),
  fokus:        M(.8, .05, .15, -.15, .15, .06, .05, 0, {alisL: -.35, alisR: .45, bolaX: -.55, bolaY: .6, kepalaX: -8, kepalaY: -4, kepalaZ: 5, gerak: 'ayun'}),
  tekad:        M(1.15, .45, .35, .95, .55, -.01, .35, 0, {mataL: 1.1, mataR: 1.15, kepalaX: 2, kepalaY: -4, kepalaZ: -3, badanX: 4, gerak: 'lompat'}),
  pasrah:       M(.3, .05, -.85, -1.25, .05, .03, .16, 0, {alisL: -.95, alisR: -.75, bolaY: -.55, kepalaX: 0, kepalaY: 10, kepalaZ: 4, gerak: 'ayun'}),
  lelah:        M(.3, .05, -.2, -.25, .12, .07, .2, 0, {mataL: .24, mataR: .36, kepalaX: -4, kepalaY: 5, bolaY: -.3, gerak: 'ayun'}),
  ceria:        M(.2, 1, .3, 1, .8, .15, .53, 0, {kepalaY: -3, gerak: 'lompat'}),
  damai:        M(.7, .45, -.05, .55, .3, .04, .05, 0, {kepalaY: -1, bolaY: .12, gerak: 'ayun'}),
  nakal:        M(.9, .35, .1, .95, .65, .1, .43, 0, {mataL: 0, senyumL: 1, mataR: 1.05, senyumR: .15, alisL: -.55, alisR: .35, bolaX: .35, kepalaX: 6, kepalaY: -3, kepalaZ: 6, gerak: 'goyang'}),
  iri:          M(.65, .05, .15, -.95, .85, -.05, .2, 0, {mataL: .45, mataR: .78, alisL: -.45, alisR: .55, bolaX: .6, bolaY: -.05, kepalaX: 10, kepalaY: 2, kepalaZ: -5, badanX: 3, gerak: 'ayun'}),
  waspada:      M(1, .05, .55, -.6, .05, .06, .09, 0, {alisL: .6, alisR: .5, bolaX: -.25, kepalaX: -4, kepalaY: 1, badanX: 2}),
  merinding:    M(1.1, 0, -.95, -1.1, .05, -.03, .38, 0, {alisL: -1, alisR: -.85, bolaX: -.35, bolaY: -.3, kepalaX: -6, kepalaY: 3, kepalaZ: -4, badanX: -4, badanZ: -3, gerak: 'getar'}),
  terkesima:    M(1.2, .55, -.5, .75, .55, .13, .4, 0, {alisL: -.6, alisR: -.45, bolaY: .25, kepalaX: 2, kepalaY: -6, kepalaZ: 4, gerak: 'ayun'}),
  ngopi:        M(.55, .75, .1, .75, .6, .14, .35, 0, {kepalaX: 3, kepalaY: 2, kepalaZ: 4, gerak: 'angguk'}),
  membaca:      M(.8, .05, .15, -.15, .15, .17, .07, 0, {alisL: -.35, alisR: .45, bolaX: -.55, bolaY: .6, kepalaX: -8, kepalaY: -4, kepalaZ: 5, gerak: 'ayun'}),
  pamit:        M(.95, .5, .2, 1, .6, -.19, .3, 0, {mataL: 0, senyumL: 1, mataR: 1.1, senyumR: .25, alisL: -.25, alisR: .25, kepalaX: 4, kepalaY: -3, kepalaZ: -5, gerak: 'goyang'}),
  pesta:        M(.15, 1, .3, 1, .8, .17, .58, 0, {kepalaX: 2, kepalaY: -4, kepalaZ: 4, badanX: 3, gerak: 'lompat'}),
  ngintip:      M(1.12, .15, .05, .35, .25, .09, .2, 0, {mataL: 1.0, mataR: 1.15, alisL: -.65, alisR: .15, bolaX: .55, bolaY: .25, kepalaX: 10, kepalaY: -4, kepalaZ: 5, gerak: 'ayun'}),
  mewek:        M(.12, .2, -1, -1.5, .85, .04, .72, 0, {mataL: .1, mataR: .16, senyumL: .15, senyumR: .22, alisL: -1, alisR: -.95, bolaY: -.35, kepalaX: -2, kepalaY: 8, kepalaZ: 4, badanY: 2, gerak: 'goyang'}),
  detektif:     M(.6, .05, 0, .1, .1, .17, .05, 0, {mataL: .28, mataR: .95, alisL: -.8, alisR: .4, bolaX: -.65, bolaY: -.1, kepalaX: -10, kepalaY: 2, kepalaZ: 6, badanX: -3, gerak: 'ayun'}),
  main:         M(1.15, .45, .35, .95, .55, -.11, .45, 0, {mataL: 1.1, mataR: 1.15, kepalaX: 2, kepalaY: -4, kepalaZ: -3, badanX: 4, gerak: 'lompat'}),
  selfie:       M(.95, .5, .2, 1, .7, -.1, .45, 0, {mataL: 0, senyumL: 1, mataR: 1.08, senyumR: .25, alisL: -.2, alisR: .3, kepalaX: -5, kepalaY: -2, kepalaZ: -6, gerak: 'goyang'}),
  syukur:       M(.85, .7, -.6, .55, 1, .09, .16, 0, {alisL: -.75, alisR: -.55, bolaY: .25, kepalaY: 3, kepalaZ: 5, gerak: 'ayun'}),
  menyemangati: M(.25, 1, .3, .95, .7, .07, .7, 0, {mataL: .08, mataR: .15, kepalaX: 2, kepalaY: 3, kepalaZ: 5, gerak: 'lompat'}),
};

export const GESTUR = ['diam', 'dengar', 'pikir', 'bicara', 'lambai', 'tepuk', 'hormat', 'tunduk',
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

const EFEK_MOOD = {
  sayang: 'hati', peluk: 'hati', cium: 'hati', manja: 'hati', genit: 'hati', terpesona: 'hati', rindu: 'hati',
  kagum: 'bintang', takjub: 'bintang', menang: 'bintang', semangat: 'bintang', senang: 'bintang', ketawa: 'bintang',
  lega: 'bintang', bangga: 'bintang', jempol: 'bintang', peace: 'bintang', berharap: 'bintang', kucing: 'bintang', menghibur: 'bintang',
  nangis: 'airmata', terharu: 'airmata', sedih: 'airmata', murung: 'airmata', kecewa: 'airmata', menyesal: 'airmata',
  marah: 'marah', kesal: 'marah', ngambek: 'marah', jijik: 'marah', cemburu: 'marah',
  gugup: 'keringat', panik: 'keringat', takut: 'keringat', canggung: 'keringat', kegerahan: 'keringat',
  nyanyi: 'not', menari: 'not',
  tidur: 'tidur', ngantuk: 'tidur',
};
const EFEK_AMP = {ngantuk: .6, terharu: .75, sedih: .55, murung: .45, takut: .85, canggung: .75, kegerahan: .8, rindu: .8, berharap: .7};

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

// Pose deterministik untuk satu keadaan visual. Semua kunci numerik dapat diuji.
export function poseRingly(o = {}) {
  const st = normal(o);
  const r = RASA[st.mood] || RASA.santai;
  // pose netral santai menjadi acuan tegak: avatar dasar sudah vertikal
  const miringNet = r.miring - .05;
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
  // mata tersenyum penuh: tutup rapat agar tidak ada garis mata ganda di foto
  const senyumMentahL = angka(r.senyumL, r.senyum), senyumMentahR = angka(r.senyumR, r.senyum);
  if (senyumMentahL >= .72 && mataL <= .36) mataL = 0;
  if (senyumMentahR >= .72 && mataR <= .36) mataR = 0;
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

  const vokal = ngobrol ? st.viseme : null;
  const ucap = ngobrol && st.mulut > .06 ? st.mulut * (vokal ? vokal.faktor : 1) : 0;
  let buka = Math.max(r.buka * (ngobrol ? .35 : 1), ucap);
  if (getar) buka += Math.max(0, Math.sin(ms * .093)) * .025;

  let bibir = r.bibir > 0 ? Math.min(1, r.bibir * 1.12) : Math.max(-2, r.bibir * 1.45);
  if (ngobrol) bibir = batas(bibir + Math.sin(ms * .0073) * .05 * (ucap > 0 ? 1 : .35), -2, 1);
  if (getar) bibir = batas(bibir + Math.sin(ms * .067) * .05, -2, 1);

  const pipi = r.pipi > .4 && !tenang ? Math.min(1, r.pipi + Math.sin(ms * .0026 + 1.2) * .035) : r.pipi;
  let senyumL = batas(angka(r.senyumL, r.senyum) * 1.15, 0, 1);
  let senyumR = batas(angka(r.senyumR, r.senyum) * 1.15, 0, 1);
  if (ngobrol) {
    const s = ucap * .07;
    senyumL = batas(senyumL + s, 0, 1);
    senyumR = batas(senyumR + s, 0, 1);
  }

  let ayunX = 0, ayunY = 0, ayunZ = 0, lirikX = 0, lirikY = 0;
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
    if (r.gerak === 'diam') ayunX += Math.sin(ms * .0011 + .2) * .5;
    if (dengar) {
      ayunX += Math.sin(ms * .0017 + .3) * 1.2;
      ayunY += Math.sin(ms * .0034 + .1) * 2.1;
      ayunZ += Math.sin(ms * .0015) * .8;
    } else if (pikir) {
      ayunX += Math.sin(ms * .0019 + .5) * 1.0;
      ayunZ += Math.sin(ms * .0016 + .4) * 1.0;
    } else if (ngobrol) {
      ayunX += Math.sin(ms * .0062 + 1.2) * 1.5;
      ayunY += -ucap * 2.2 + Math.sin(ms * .012) * .7;
      ayunZ += Math.sin(ms * .0052) * 1.3;
    }
    if (tidur) ayunY += Math.sin(ms * .0011 + .3) * 1.6;
  }

  let gKepalaX = 0, gKepalaY = 0, gKepalaZ = 0, gBadanX = 0, gBadanY = 0, gBadanZ = 0, gBounce = 0, gSway = 0;
  const g = st.gestur;
  if (g === 'lambai') {
    gKepalaX += 2.4 + os(1240, .3) * .8;
    gKepalaY += -1.2;
    gKepalaZ += -3.2 + os(620, .4) * 1.7;
    gBadanZ += -1.3 + os(620, .1) * 1.0;
    gBadanX += 1.0;
    gBounce = .1 + .22 * (.5 + .5 * os(620));
  } else if (g === 'dengar') {
    gKepalaX += 1.6 + os(3600, .2) * 1.2;
    gKepalaY += os(2900) * 2.2;
    gKepalaZ += 3.4;
    gBadanZ += .8;
  } else if (g === 'pikir') {
    gKepalaX += -4 + os(3100, .4) * 1.0;
    gKepalaY += -1.4 + os(2600) * .6;
    gKepalaZ += 3.4 + os(2300) * 1.1;
  } else if (g === 'bicara') {
    gKepalaX += 1 + os(1700, .5) * 1.3 + (ngobrol ? st.mulut * .6 : 0);
    gKepalaY += ngobrol ? -st.mulut * 1.8 : 0;
    gKepalaZ += os(2300, .1) * 2.2;
    gBadanX += os(1700) * .7;
  } else if (g === 'tepuk') {
    const lompatan = tenang ? 0 : Math.abs(Math.sin(ms * TAU / 780));
    gKepalaX += 1.6 + lompatan * .8;
    gKepalaY += -lompatan * 1.2;
    gKepalaZ += os(780, .3) * 1.6;
    gBadanX += 1 + lompatan * .8;
    gBadanY += lompatan * 1.6;
    gBounce = Math.max(gBounce, lompatan * .8);
  } else if (g === 'hormat') {
    gKepalaX += 2.5;
    gKepalaY += 7.5 + os(1500, .4) * 1.4;
    gKepalaZ += -.8;
    gBadanY += 1.4;
  } else if (g === 'tunduk') {
    gKepalaX += 1.5;
    gKepalaY += 18 + os(3600) * .8;
    gKepalaZ += 1.2;
    gBadanY += 3.2;
  } else if (g === 'doa') {
    gKepalaX += 1.2;
    gKepalaY += 11 + os(5400, .2) * 1.0;
    gKepalaZ += 1.6;
    gBadanY += 1.8;
  } else if (g === 'tunjuk') {
    gKepalaX += 2 + os(2400) * .8;
    gKepalaY += -2.4;
    gKepalaZ += 1.5;
    gBadanX += 1.2;
  } else if (g === 'hati') {
    const detak = tenang ? .5 : Math.pow(.5 + .5 * Math.sin(ms * TAU / 1000), 2);
    gKepalaX += 1.2;
    gKepalaY += -1.4;
    gKepalaZ += 5 + os(1000, .2) * 1.4;
    gBadanZ += 1.6;
    gBounce = Math.max(gBounce, detak * .2);
  } else if (g === 'buka') {
    gKepalaX += -.8;
    gKepalaY += -3 + os(7200, .3) * .8;
    gKepalaZ += os(4600, .6) * 1.4;
    gBadanX += -1.2;
    gBadanZ += os(4600, .6) * 2.0;
  } else if (g === 'tari') {
    const ayun2 = os(1250);
    gKepalaX += os(2500, .9) * 2.2;
    gKepalaY += os(1250) * 1.4;
    gKepalaZ += os(1250, .5) * 5.2;
    gBadanX += os(1250, .3) * 1.6;
    gBadanZ += os(2500, .2) * 4.2;
    gBounce = Math.max(gBounce, Math.abs(ayun2) * .62);
    gSway = ayun2;
  } else if (g === 'tutupmuka') {
    gKepalaX += 1.2;
    gKepalaY += 8 + os(3100, .2) * 1.2;
    gKepalaZ += os(2700, .6) * 2.2;
    gBadanX += -1.2;
    gBadanY += 1.2;
  } else if (g === 'mohon') {
    gKepalaX += 1.2;
    gKepalaY += 8 + os(2600, .4) * 1.4;
    gKepalaZ += 3.0;
    gBadanY += 1.8;
  }

  let bounce = 0;
  if (!tenang) {
    if (lompat) bounce = Math.max(bounce, Math.abs(Math.sin(ms * Math.PI / 320)));
    if (g === 'diam' && r.gerak === 'lompat') bounce = Math.max(bounce, Math.abs(Math.sin(ms * Math.PI / 320)) * .8);
  }
  bounce = batas(Math.max(bounce, gBounce), 0, 1);

  let sway = 0;
  if (!tenang) {
    sway = Math.sin(ms * .0014 + .6) * .5 * hidup + Math.sin(ms * .0023 + 1.9) * .25 * hidup;
    if (r.gerak === 'getar') sway += Math.sin(ms * .046) * .22;
    else if (r.gerak === 'lompat') sway += Math.sin(ms * .0065) * .34;
    else if (r.gerak === 'goyang') sway += Math.sin(ms * .007) * .45;
    sway += ayunZ * .06 + gSway;
    if (tidur) sway = Math.sin(ms * .0009 + .4) * .2;
  }
  sway = batas(sway, -1.3, 1.3);

  const lajuNapas = tidur ? .00115 : dengar ? .0017 : pikir ? .0015 : ngobrol ? .0022 : .00195;
  const napas = tenang ? 0 : Math.sin(ms * lajuNapas + .4) * .42 + Math.sin(ms * lajuNapas * .37) * .06;
  const breath = tenang ? 0 : batas(napas * 1.9, -1, 1);

  const bolaX = st.ex * 1.05 + (pikir ? -.2 : 0) + (r.bolaX || 0) + lirikX;
  const bolaY = -st.ey * .9 + (pikir ? .38 : 0) + (r.bolaY || 0) + lirikY;

  let efek = EFEK_MOOD[st.mood] || null;
  if (g === 'hati') efek = 'hati';
  else if (g === 'tari' && !efek) efek = 'not';
  else if ((g === 'tepuk' || g === 'doa' || g === 'lambai') && !efek) efek = 'bintang';
  if (tidur) efek = 'tidur';
  const efekAmp = efek ? batas(EFEK_AMP[st.mood] ?? 1, 0, 1) : 0;

  return {
    eyeL: batas(mataL, 0, 1.2), eyeR: batas(mataR, 0, 1.2),
    eyeSmileL: senyumL, eyeSmileR: senyumR,
    browL: alisL, browR: alisR,
    mouthForm: bibir,
    mouthOpen: tidur ? 0 : batas(buka, 0, 1),
    mulutLebar: vokal ? vokal.lebar : .5,
    mulutBulat: vokal ? vokal.bulat : 0,
    blush: batas(pipi, 0, 1),
    headX: batas(st.ex * 24 + (pikir ? -5 : dengar ? 4 : 0) + (r.kepalaX || 0) + ayunX + gKepalaX, -30, 30),
    headY: batas(-st.ey * 20 + (pikir ? -5 : dengar ? 3 : 0) + (r.kepalaY || 0) + ayunY + gKepalaY, -30, 30),
    headZ: batas(miringNet * 120 - st.ex * 4 + (dengar ? 4 : 0) + (r.kepalaZ || 0) + ayunZ + gKepalaZ, -30, 30),
    gazeX: batas(bolaX, -1, 1), gazeY: batas(bolaY, -1, 1),
    bodyX: batas(st.ex * 7 + (r.badanX || 0) + ayunX * .45 + gBadanX, -10, 10),
    bodyY: batas(-st.ey * 5 + (r.badanY || 0) + ayunY * .55 + gBadanY, -10, 10),
    bodyZ: batas(miringNet * 60 + (pikir ? 1.5 : 0) + (r.badanZ || 0) + ayunZ * .65 + gBadanZ, -10, 10),
    breath, sway, bounce,
    efek, efekAmp,
  };
}

// ---------- kamera, zona sentuh, dan tarikan ----------
export function kameraRingly(w, h, ex = 0, ey = 0, tata = null, rig = RIG) {
  const t = tataDari(tata);
  const s = Math.max(.05, Math.min(w * 1.04 / rig.width, h * .94 / rig.height)) * t.skala;
  return {
    s, ax: rig.camera.anchorX, ay: rig.camera.anchorY,
    ox: w / 2 + angka(ex, 0) * w * .012 + t.x / 100 * w,
    oy: h * rig.camera.faceY - angka(ey, 0) * h * .012 - t.y / 100 * h,
  };
}

const diElip = (x, y, f) => {
  const c = Math.cos(f.angle || 0), s = Math.sin(f.angle || 0);
  const dx = x - f.cx, dy = y - f.cy;
  return Math.hypot((dx * c + dy * s) / f.rx, (-dx * s + dy * c) / f.ry) <= 1;
};

export function zonaRingly(tx, ty, rig = RIG) {
  const z = rig.zones;
  if (tx < 16 || tx > rig.width - 16 || ty < 16 || ty > rig.height) return null;
  if (ty < z.pita.yMax && tx > z.pita.xMin && tx < z.pita.xMax) return {zona: 'pita'};
  if (diElip(tx, ty, z.face)) {
    const kiri = z.cheeks.l, kanan = z.cheeks.r;
    if (Math.hypot((tx - kiri.cx) / kiri.rx, (ty - kiri.cy) / kiri.ry) <= 1) return {zona: 'pipi', sisi: -1};
    if (Math.hypot((tx - kanan.cx) / kanan.rx, (ty - kanan.cy) / kanan.ry) <= 1) return {zona: 'pipi', sisi: 1};
    if (Math.hypot((tx - z.nose.cx) / z.nose.rx, (ty - z.nose.cy) / z.nose.ry) <= 1) return {zona: 'hidung'};
    return {zona: 'wajah'};
  }
  const j = z.jaga;
  if (tx > j.xMin && tx < j.xMax && ty > j.yMin && ty < j.yMax) return {zona: 'jaga'};
  if (Math.hypot((tx - z.tangan.l.cx) / z.tangan.l.rx, (ty - z.tangan.l.cy) / z.tangan.l.ry) <= 1) return {zona: 'tangan', sisi: -1};
  if (Math.hypot((tx - z.tangan.r.cx) / z.tangan.r.rx, (ty - z.tangan.r.cy) / z.tangan.r.ry) <= 1) return {zona: 'tangan', sisi: 1};
  const k = z.kepala;
  if (Math.hypot((tx - k.cx) / k.rx, (ty - k.cy) / k.ry) <= 1) return {zona: 'kepala'};
  const b = z.bahu;
  if (tx > b.xMin && tx < b.xMax && ty > b.yMin && ty < b.yMax) return {zona: 'bahu'};
  return null;
}

export function kenaRingly(x, y, w, h, ex = 0, ey = 0, tata = null, rig = RIG) {
  const k = kameraRingly(Math.max(1, w || 1), Math.max(1, h || 1), ex, ey, tata, rig);
  const tx = rig.camera.anchorX + (x - k.ox) / k.s;
  const ty = rig.camera.anchorY + (y - k.oy) / k.s;
  return zonaRingly(tx, ty, rig);
}

export function tarikRingly(zona, dx, dy) {
  const x = batas(angka(dx, 0), -1, 1), y = batas(angka(dy, 0), -1, 1);
  if (zona === 'kepala' || zona === 'pita' || zona === 'pipi') {
    return {bagian: 'kepala', k: {x: x * 14, y: -y * 12, putar: x * 15}, b: {x: 0, y: 0, putar: 0}};
  }
  if (zona === 'wajah' || zona === 'hidung' || zona === 'bahu') {
    return {bagian: 'badan', k: {x: x * 3, y: -y * 3, putar: x * 3}, b: {x: x * 7, y: -y * 6, putar: x * 9}};
  }
  return {bagian: null, k: {x: 0, y: 0, putar: 0}, b: {x: 0, y: 0, putar: 0}};
}

// ---------- bobot & deformasi mesh ----------
const B_WH = 0, B_WF = 1, B_EL = 2, B_ER = 3, B_GL = 4, B_GR = 5, B_BL = 6, B_BR = 7,
  B_JAW = 8, B_LU = 9, B_LD = 10, B_CL = 11, B_CR = 12, B_HL = 13, B_HR = 14;

function elipW(x, y, f, sx = 1, sy = 1) {
  const c = Math.cos(f.angle || 0), s = Math.sin(f.angle || 0);
  const dx = x - f.cx, dy = y - f.cy;
  return Math.hypot((dx * c + dy * s) / (f.rx * sx), (-dx * s + dy * c) / (f.ry * sy));
}

export function bobotVertex(x, y, rig = RIG) {
  const f = rig.features, b = new Float32Array(15);
  b[B_WH] = 1 - halus(f.neckPivot.y - 27, f.neckPivot.y + 63, y);
  b[B_WF] = halus(f.bodyPivot.y - 380, f.bodyPivot.y - 110, y);
  b[B_EL] = 1 - halus(.55, 1.6, elipW(x, y, f.eyes.l));
  b[B_ER] = 1 - halus(.55, 1.6, elipW(x, y, f.eyes.r));
  b[B_GL] = 1 - halus(.3, 1.12, elipW(x, y, f.eyes.l, .68, .86));
  b[B_GR] = 1 - halus(.3, 1.12, elipW(x, y, f.eyes.r, .68, .86));
  b[B_BL] = 1 - halus(.3, 1.45, elipW(x, y, f.brows.l));
  b[B_BR] = 1 - halus(.3, 1.45, elipW(x, y, f.brows.r));
  const jaw = f.jaw || {cx: f.mouth.cx, sigma: 64};
  const gj = Math.exp(-.5 * ((x - jaw.cx) / jaw.sigma) ** 2);
  b[B_JAW] = gj * halus(f.mouth.cy - 12, f.mouth.cy + 26, y) * (1 - halus(f.mouth.cy + 50, f.mouth.cy + 106, y));
  b[B_LU] = 1 - halus(.35, 1.5, elipW(x, y, f.lipUpper));
  b[B_LD] = 1 - halus(.35, 1.5, elipW(x, y, f.lipLower));
  b[B_CL] = Math.exp(-.5 * (((x - f.corners.l.cx) / 13) ** 2 + ((y - f.corners.l.cy) / 11) ** 2));
  b[B_CR] = Math.exp(-.5 * (((x - f.corners.r.cx) / 13) ** 2 + ((y - f.corners.r.cy) / 11) ** 2));
  const lindung = 1 - (1 - halus(.65, 1.35, elipW(x, y, f.face))) * .96;
  b[B_HL] = (1 - halus(.35, 1.25, elipW(x, y, f.hair.l))) * lindung;
  b[B_HR] = (1 - halus(.35, 1.25, elipW(x, y, f.hair.r))) * lindung;
  return b;
}

export function skalaMata(e, senyum = 0) {
  const v = batas(angka(e, 1), 0, 1.2);
  const o = v >= 1 ? 1 + (v - 1) * .55 : .06 + .94 * v;
  return Math.max(.04, Math.min(1.16, o * (1 - .26 * batas(angka(senyum, 0), 0, 1))));
}

export function deformasiKe(x, y, p, b, rig, keluar, off) {
  const f = rig.features;
  // mata: tutup/kedip dengan pemampatan vertikal lokal + sedikit horizontal
  const eL = batas(angka(p.eyeL, 1), 0, 1.2), eR = batas(angka(p.eyeR, 1), 0, 1.2);
  const syL = skalaMata(eL, p.eyeSmileL), syR = skalaMata(eR, p.eyeSmileR);
  let w = b[B_EL];
  if (w > 0) {
    const fL = f.eyes.l;
    y = fL.cy + (y - fL.cy) * (1 - (1 - syL) * w);
    x = fL.cx + (x - fL.cx) * (1 - .05 * (1 - Math.min(1, eL)) * w);
  }
  w = b[B_ER];
  if (w > 0) {
    const fR = f.eyes.r;
    y = fR.cy + (y - fR.cy) * (1 - (1 - syR) * w);
    x = fR.cx + (x - fR.cx) * (1 - .05 * (1 - Math.min(1, eR)) * w);
  }
  // lirikan bola mata
  x += p.gazeX * 2.2 * (b[B_GL] + b[B_GR]);
  y += p.gazeY * 1.5 * (b[B_GL] + b[B_GR]);
  // alis
  y -= p.browL * 4.0 * b[B_BL] + p.browR * 4.0 * b[B_BR];
  // mulut: sudut bibir, bibir atas/bawah, dagu
  const mo = batas(angka(p.mouthOpen, 0), 0, 1), mf = batas(angka(p.mouthForm, 0), -2, 1);
  y += mo * 12.5 * b[B_JAW] + mo * 4.2 * b[B_LD] - mo * 1.4 * b[B_LU];
  x += -3.6 * mf * b[B_CL] + 3.6 * mf * b[B_CR];
  y += -4.2 * mf * (b[B_CL] + b[B_CR]);
  // rambut samping menjuntai
  const swL = (p.sway || 0) + (p.lagL || 0), swR = (p.sway || 0) + (p.lagR || 0);
  x += swL * 7.5 * b[B_HL] + swR * 7.5 * b[B_HR];
  y -= Math.abs(swL) * .8 * b[B_HL] + Math.abs(swR) * .8 * b[B_HR];
  // kepala: putar condong + geser + sedikit penciutan yaw
  const wh = b[B_WH];
  if (wh > 0) {
    const np = f.neckPivot, angK = p.headZ * DEG * .55 * wh;
    if (angK) {
      const dx = x - np.x, dy = y - np.y, c = Math.cos(angK), s = Math.sin(angK);
      x = np.x + dx * c - dy * s; y = np.y + dx * s + dy * c;
    }
    x += p.headX * .24 * wh;
    y -= p.headY * .16 * wh;
    const sq = 1 - Math.min(1, Math.abs(p.headX) / 30) * .05 * wh;
    x = f.face.cx + (x - f.face.cx) * sq;
  }
  // badan: napas, ayun, condong
  const bp = f.bodyPivot, br = p.breath || 0;
  if (br) {
    x = bp.x + (x - bp.x) * (1 + br * .003);
    y = bp.y + (y - bp.y) * (1 + br * .006);
  }
  const wf = b[B_WF];
  if (wf > 0) {
    const angB = p.bodyZ * DEG * .5 * wf;
    if (angB) {
      const dx = x - bp.x, dy = y - bp.y, c = Math.cos(angB), s = Math.sin(angB);
      x = bp.x + dx * c - dy * s; y = bp.y + dx * s + dy * c;
    }
    x += p.bodyX * .25 * wf;
    y -= p.bodyY * .18 * wf;
  }
  y -= (p.bounce || 0) * 9;
  keluar[off] = x; keluar[off + 1] = y;
}

export function deformasi(x, y, p = {}, rig = RIG) {
  const keluar = new Float64Array(2);
  deformasiKe(x, y, p, bobotVertex(x, y, rig), rig, keluar, 0);
  return {x: keluar[0], y: keluar[1]};
}

function sumbuMesh(maks, cell, fb0, fb1, faceCell, tambahan) {
  const set = new Set();
  for (let v = 0; v <= maks; v += cell) set.add(Math.min(maks, Math.round(v)));
  set.add(maks);
  if (fb1 > fb0) for (let v = fb0; v <= fb1; v += faceCell) set.add(Math.round(v));
  for (const v of tambahan) if (Number.isFinite(v) && v > 0 && v < maks) set.add(Math.round(v));
  return [...set].sort((a, b) => a - b);
}

export function siapkanMesh(rig = RIG, opsi = {}) {
  const kasar = !!opsi.kasar;
  const cell = kasar ? 44 : (rig.mesh?.cell || 20);
  const faceCell = kasar ? 26 : (rig.mesh?.faceCell || 8);
  const fb = rig.mesh?.faceBox || [196, 190, 364, 356];
  const f = rig.features;
  const xs = sumbuMesh(rig.width, cell, fb[0], fb[2], faceCell,
    [f.eyes.l.cx, f.eyes.r.cx, f.mouth.cx, f.corners.l.cx, f.corners.r.cx, f.neckPivot.x, f.bodyPivot.x, f.cheeks.l.cx, f.cheeks.r.cx, f.hair.l.cx, f.hair.r.cx]);
  const ys = sumbuMesh(rig.height, cell, fb[1], fb[3], faceCell,
    [f.eyes.l.cy, f.eyes.r.cy, f.brows.l.cy, f.brows.r.cy, f.mouth.cy, f.lipUpper.cy, f.lipLower.cy,
      f.corners.l.cy, f.corners.r.cy, f.cheeks.l.cy, f.cheeks.r.cy, f.neckPivot.y]);
  const cols = xs.length, rows = ys.length, count = cols * rows;
  if (count > 65535) throw new Error('Mesh terlalu besar');
  const x0 = new Float32Array(count), y0 = new Float32Array(count), u0 = new Float32Array(count), v0 = new Float32Array(count);
  const bobot = new Array(count);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const k = j * cols + i, x = xs[i], y = ys[j];
    x0[k] = x; y0[k] = y; u0[k] = x / rig.width; v0[k] = y / rig.height;
    bobot[k] = bobotVertex(x, y, rig);
  }
  const idx = new Uint16Array((cols - 1) * (rows - 1) * 6);
  let t = 0;
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
    const a = j * cols + i, b = a + 1, c = a + cols, d = c + 1;
    if ((i + j) % 2 === 0) {
      idx[t++] = a; idx[t++] = b; idx[t++] = d; idx[t++] = a; idx[t++] = d; idx[t++] = c;
    } else {
      idx[t++] = a; idx[t++] = b; idx[t++] = c; idx[t++] = b; idx[t++] = d; idx[t++] = c;
    }
  }
  return {rig, kasar, cols, rows, count, x0, y0, u0, v0, bobot, idx, pos: new Float32Array(count * 2)};
}

function deformKeLayar(m, p, rig, cam) {
  const out = m.pos, tmp = new Float64Array(2);
  for (let i = 0; i < m.count; i++) {
    deformasiKe(m.x0[i], m.y0[i], p, m.bobot[i], rig, tmp, 0);
    out[i * 2] = cam.ox + (tmp[0] - cam.ax) * cam.s;
    out[i * 2 + 1] = cam.oy + (tmp[1] - cam.ay) * cam.s;
  }
}

// ---------- latar & efek 2D ----------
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
  g.beginPath(); g.ellipse(w / 2, h * .53, nor * .35, nor * .12, 0, 0, TAU); g.stroke();
  g.strokeStyle = 'rgba(255,143,199,.07)';
  g.beginPath(); g.ellipse(w / 2, h * .53, nor * .43, nor * .155, 0, 0, TAU); g.stroke();
  for (let i = 0; i < 24; i++) {
    const x = w * ((i * .379 + .07) % 1) + (tenang ? 0 : Math.sin(d * .35 + i) * w * .012);
    const dasar = h * ((i * .617 + .11) % 1);
    const y = ((dasar - (tenang ? 0 : d * .008 * (1 + i % 3))) % h + h) % h;
    const a = .1 + (i % 4) * .05, r = 2 + (i % 5) * 1.3;
    g.globalAlpha = a;
    g.fillStyle = i % 2 ? '#ff9ec4' : '#cdb4ff';
    if (i % 3 === 0) {
      const rr = r * 2.1;
      g.beginPath();
      g.moveTo(x, y - rr); g.quadraticCurveTo(x, y, x + rr, y); g.quadraticCurveTo(x, y, x, y + rr);
      g.quadraticCurveTo(x, y, x - rr, y); g.quadraticCurveTo(x, y, x, y - rr); g.closePath();
      g.fillStyle = '#ffd3e5';
    } else { g.beginPath(); g.arc(x, y, r, 0, TAU); }
    g.fill();
  }
  g.globalAlpha = 1;
  g.restore();
}

// ---------- rias panggung mode Nyata (senada dengan nyata.js) ----------
const LABEL_AI = 'RINGLY · AI';
const LABEL_UJI = 'Potret nyata · eksperimen';

function latarNyata(g, w, h, d, tenang) {
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#190b0f'); bg.addColorStop(.52, '#2b1118'); bg.addColorStop(1, '#0c0608');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  const halo = g.createRadialGradient(w * .5, h * .38, 10, w * .5, h * .44, Math.max(w, h) * .62);
  halo.addColorStop(0, 'rgba(176,44,64,.2)'); halo.addColorStop(.5, 'rgba(112,28,46,.1)'); halo.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = halo; g.fillRect(0, 0, w, h);
  const nor = Math.min(w, h);
  for (let i = 0; i < 7; i++) {
    const bx = w * ((i * .41 + .13) % 1) + (tenang ? 0 : Math.sin(d * .22 + i * 1.7) * w * .004);
    const by = h * ((i * .29 + .12) % 1) + (tenang ? 0 : Math.cos(d * .17 + i) * h * .003);
    const r = nor * (.05 + (i % 3) * .025);
    const bk = g.createRadialGradient(bx, by, 0, bx, by, r);
    bk.addColorStop(0, 'rgba(230,86,104,.13)'); bk.addColorStop(.65, 'rgba(180,44,68,.05)'); bk.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = bk; g.beginPath(); g.arc(bx, by, r, 0, TAU); g.fill();
  }
  for (let i = 0; i < 18; i++) {
    const x = w * ((i * .379 + .07) % 1) + (tenang ? 0 : Math.sin(d * .3 + i) * w * .01);
    const dasar = h * ((i * .617 + .11) % 1);
    const y = ((dasar - (tenang ? 0 : d * .007 * (1 + i % 3))) % h + h) % h;
    g.globalAlpha = .09 + (i % 4) * .035;
    g.fillStyle = i % 2 ? '#ffd9c8' : '#ff9fae';
    g.beginPath(); g.arc(x, y, 1.2 + (i % 5) * .7, 0, TAU); g.fill();
  }
  g.globalAlpha = 1;
}

function tepiNyata(g, w, h) {
  const kiri = g.createLinearGradient(0, 0, w * .3, 0);
  kiri.addColorStop(0, 'rgba(12,6,8,.95)'); kiri.addColorStop(.45, 'rgba(12,6,8,.55)'); kiri.addColorStop(1, 'rgba(12,6,8,0)');
  g.fillStyle = kiri; g.fillRect(0, 0, w * .3, h);
  const kanan = g.createLinearGradient(w, 0, w * .7, 0);
  kanan.addColorStop(0, 'rgba(12,6,8,.95)'); kanan.addColorStop(.45, 'rgba(12,6,8,.55)'); kanan.addColorStop(1, 'rgba(12,6,8,0)');
  g.fillStyle = kanan; g.fillRect(w * .7, 0, w * .3, h);
  const atas = g.createLinearGradient(0, 0, 0, h * .22);
  atas.addColorStop(0, 'rgba(8,4,6,.9)'); atas.addColorStop(1, 'rgba(8,4,6,0)');
  g.fillStyle = atas; g.fillRect(0, 0, w, h * .22);
  const bawah = g.createLinearGradient(0, h, 0, h * .64);
  bawah.addColorStop(0, 'rgba(8,4,6,.96)'); bawah.addColorStop(.55, 'rgba(8,4,6,.5)'); bawah.addColorStop(1, 'rgba(8,4,6,0)');
  g.fillStyle = bawah; g.fillRect(0, h * .64, w, h * .36);
  const vig = g.createRadialGradient(w * .5, h * .48, Math.min(w, h) * .28, w * .5, h * .5, Math.max(w, h) * .72);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,.42)');
  g.fillStyle = vig; g.fillRect(0, 0, w, h);
}

function pil(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
  g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
  g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
}

function lencanaNyata(g, w, h) {
  const base = Math.max(11, Math.min(w, h) * .026);
  g.save();
  g.textAlign = 'left'; g.textBaseline = 'middle';
  g.font = `600 ${base}px "Segoe UI",sans-serif`;
  const l1 = g.measureText(LABEL_AI).width;
  g.font = `${Math.max(10, base * .78)}px "Segoe UI",sans-serif`;
  const l2 = g.measureText(LABEL_UJI).width;
  const pw = Math.max(l1 + base * .5, l2) + base * 2.1, ph = base * 3.3;
  const x = base * 1.2, y = base * 1.2;
  g.fillStyle = 'rgba(10,6,8,.58)'; g.strokeStyle = 'rgba(255,220,225,.2)'; g.lineWidth = 1;
  pil(g, x, y, pw, ph, base * .8); g.fill(); g.stroke();
  const tx = x + base * 1.05, ty = y + ph * .36;
  g.fillStyle = '#e85a72'; g.beginPath(); g.arc(tx, ty, base * .18, 0, TAU); g.fill();
  g.fillStyle = '#ffe9ec'; g.font = `600 ${base}px "Segoe UI",sans-serif`;
  g.fillText(LABEL_AI, tx + base * .5, ty + base * .02);
  g.fillStyle = 'rgba(255,225,230,.72)'; g.font = `${Math.max(10, base * .78)}px "Segoe UI",sans-serif`;
  g.fillText(LABEL_UJI, x + base * 1.05, y + ph * .72);
  g.restore();
}

function statusNyata(g, status, w, h) {
  const label = {mendengarkan: 'mendengarkan', berpikir: 'berpikir', berbicara: 'berbicara'}[status];
  if (!label) return;
  const base = Math.max(12, Math.min(w, h) * .03);
  g.save();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `500 ${base}px "Segoe UI",sans-serif`;
  const lebar = g.measureText(label).width + base * 1.8;
  const x = w / 2 - lebar / 2, y = h - base * 2.6, ph = base * 1.7;
  g.fillStyle = 'rgba(10,6,8,.5)';
  pil(g, x, y, lebar, ph, ph / 2); g.fill();
  g.fillStyle = 'rgba(255,232,236,.88)';
  g.fillText(label, w / 2, y + ph / 2 + 1);
  g.restore();
}

function titikLayar(x, y, p, rig, cam) {
  const tmp = new Float64Array(2);
  deformasiKe(x, y, p, bobotVertex(x, y, rig), rig, tmp, 0);
  return {x: cam.ox + (tmp[0] - cam.ax) * cam.s, y: cam.oy + (tmp[1] - cam.ay) * cam.s};
}

function gambarHati(g, x, y, r, rot, alpha) {
  g.save();
  g.globalAlpha = alpha;
  g.translate(x, y); g.rotate(rot); g.scale(r, r);
  g.beginPath();
  g.moveTo(0, .32);
  g.bezierCurveTo(-.1, .18, -.95, -.15, -.62, -.62);
  g.bezierCurveTo(-.34, -.95, -.04, -.72, 0, -.38);
  g.bezierCurveTo(.04, -.72, .34, -.95, .62, -.62);
  g.bezierCurveTo(.95, -.15, .1, .18, 0, .32);
  g.closePath();
  g.fillStyle = '#ff86ad';
  g.fill();
  g.beginPath(); g.ellipse(-.32, -.46, .16, .1, -.5, 0, TAU);
  g.fillStyle = 'rgba(255,255,255,.55)'; g.fill();
  g.restore();
}

function gambarBintang(g, x, y, r, rot, alpha, warna = '#ffe1f0') {
  g.save();
  g.globalAlpha = alpha;
  g.translate(x, y); g.rotate(rot); g.scale(r, r);
  g.beginPath();
  g.moveTo(0, -1); g.quadraticCurveTo(.12, -.12, 1, 0); g.quadraticCurveTo(.12, .12, 0, 1);
  g.quadraticCurveTo(-.12, .12, -1, 0); g.quadraticCurveTo(-.12, -.12, 0, -1);
  g.closePath();
  g.fillStyle = warna; g.fill();
  g.restore();
}

function gambarNot(g, x, y, r, rot, alpha) {
  g.save();
  g.globalAlpha = alpha;
  g.translate(x, y); g.rotate(rot); g.scale(r, r);
  g.fillStyle = '#ffd0e4';
  g.beginPath(); g.ellipse(-.28, .42, .38, .28, -.35, 0, TAU); g.fill();
  g.strokeStyle = '#ffd0e4'; g.lineWidth = .16; g.lineCap = 'round';
  g.beginPath(); g.moveTo(.06, .38); g.lineTo(.06, -.78); g.quadraticCurveTo(.42, -.72, .58, -.38); g.stroke();
  g.restore();
}

function gambarTetes(g, x, y, r, rot, alpha, warna = '#c8ecff') {
  g.save();
  g.globalAlpha = alpha;
  g.translate(x, y); g.rotate(rot); g.scale(r, r);
  g.beginPath();
  g.moveTo(0, -1);
  g.bezierCurveTo(.42, -.32, .78, .05, .62, .42);
  g.bezierCurveTo(.42, .88, -.42, .88, -.62, .42);
  g.bezierCurveTo(-.78, .05, -.42, -.32, 0, -1);
  g.closePath();
  g.fillStyle = warna; g.fill();
  g.globalAlpha = alpha * .6;
  g.beginPath(); g.ellipse(-.2, .3, .16, .24, .35, 0, TAU);
  g.fillStyle = '#ffffff'; g.fill();
  g.restore();
}

function gambarMarah(g, x, y, r, rot, alpha) {
  g.save();
  g.globalAlpha = alpha;
  g.translate(x, y); g.rotate(rot); g.scale(r, r);
  g.strokeStyle = '#ff5d78'; g.lineWidth = .2; g.lineCap = 'round';
  for (let k = 0; k < 4; k++) {
    g.save(); g.rotate(k * Math.PI / 2);
    g.beginPath();
    g.moveTo(.22, -.95); g.quadraticCurveTo(.22, -.22, .95, -.22);
    g.stroke();
    g.restore();
  }
  g.restore();
}

function gambarEfek(g, efek, amp, p, cam, rig, st) {
  if (!efek || amp <= 0) return;
  const w = cam.lebar, h = cam.tinggi, u = Math.min(w, h);
  const tenang = st.tenang, ph = tenang ? 0 : st.t / 1000;
  const fc = rig.features.face;
  const kepala = titikLayar(fc.cx - 2, fc.cy - 199, p, rig, cam);
  const wajah = titikLayar(fc.cx - 8, fc.cy - 55, p, rig, cam);
  if (efek === 'hati') {
    for (let i = 0; i < 3; i++) {
      const naik = tenang ? 0 : ((ph * .16 + i * .33) % 1);
      const x = kepala.x + u * (.13 + .065 * i) + Math.sin(ph * 1.2 + i * 1.7) * u * .012 * (tenang ? 0 : 1);
      const y = kepala.y + u * (.15 - .075 * i) - naik * u * .05 + (tenang ? 0 : u * .05);
      const alpha = (.62 + .28 * Math.sin(i * 1.9 + .5)) * amp * (tenang ? 1 : Math.sin(Math.min(1, naik * 1.15) * Math.PI) * .5 + .5);
      gambarHati(g, x, y, u * (.02 + .006 * (i % 2)), -.2 + Math.sin(ph * .9 + i) * .18 * (tenang ? 0 : 1), alpha);
    }
  } else if (efek === 'bintang') {
    for (let i = 0; i < 5; i++) {
      const ang = -2.55 + i * .62;
      const jari = u * (.2 + .045 * ((i * 7) % 3));
      const x = wajah.x + Math.cos(ang) * jari * 1.08 + (tenang ? 0 : Math.sin(ph * 1.1 + i) * u * .006);
      const y = wajah.y - u * .04 + Math.sin(ang) * jari * .95 + (tenang ? 0 : Math.cos(ph * 1.4 + i) * u * .006);
      const kilau = tenang ? .72 : .42 + .42 * Math.pow(.5 + .5 * Math.sin(ph * 3.1 + i * 1.3), 1.5);
      gambarBintang(g, x, y, u * (.015 + .007 * ((i + 1) % 3)), (tenang ? .15 : ph * .25) + i * .4, kilau * amp * .95,
        i % 2 ? '#ffe6f2' : '#ffd1a8');
    }
  } else if (efek === 'not') {
    for (let i = 0; i < 3; i++) {
      const naik = tenang ? 0 : ((ph * .14 + i * .34) % 1);
      const x = kepala.x + u * (.12 + .07 * i) + Math.sin(ph * 1.7 + i * 1.3) * u * .018 * (tenang ? 0 : 1);
      const y = kepala.y + u * (.16 - .07 * i) - naik * u * .05 + (tenang ? 0 : u * .05);
      gambarNot(g, x, y, u * (.019 + .005 * (i % 2)), -.15 + Math.sin(ph * 1.5 + i) * .25 * (tenang ? 0 : 1),
        (.78 - .25 * naik) * amp * (tenang ? 1 : 1));
    }
  } else if (efek === 'airmata') {
    for (const [mata, sisi] of [[titikLayar(rig.features.eyes.l.cx, rig.features.eyes.l.cy, p, rig, cam), -1],
      [titikLayar(rig.features.eyes.r.cx, rig.features.eyes.r.cy, p, rig, cam), 1]]) {
      for (let i = 0; i < 2; i++) {
        const turun = tenang ? .28 + .34 * i : (ph * .5 + i * .45 + (sisi > 0 ? .2 : 0)) % 1;
        const x = mata.x + sisi * u * .006 + Math.sin(turun * 5 + i + sisi) * u * .003;
        const y = mata.y + u * (.03 + turun * .1);
        const alpha = (tenang ? .75 : Math.sin(turun * Math.PI) * .85 + .1) * amp;
        gambarTetes(g, x, y, u * (.0095 + .003 * i), .1 * sisi, batas(alpha, 0, .92));
      }
    }
  } else if (efek === 'marah') {
    gambarMarah(g, wajah.x + u * .145, wajah.y - u * .165, u * .027 * (.9 + .12 * (tenang ? .5 : .5 + .5 * Math.sin(ph * 9))),
      -.15 + Math.sin(ph * 11) * .06 * (tenang ? 0 : 1), .9 * amp);
  } else if (efek === 'keringat') {
    const turun = tenang ? .4 : (ph * .45) % 1;
    const x = wajah.x + u * .155;
    const y = wajah.y - u * .13 + turun * u * .035;
    gambarTetes(g, x, y, u * .017, .25, (.9 - .25 * turun) * amp);
  } else if (efek === 'tidur') {
    g.save();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const font = '"Segoe UI", "Trebuchet MS", sans-serif';
    for (let i = 0; i < 3; i++) {
      const naik = tenang ? .34 + .33 * i : (ph * .17 + i * .34) % 1;
      const x = kepala.x + u * (.1 + .085 * (naik * 1.1 + i * .15)) + Math.sin(ph * .8 + i) * u * .008 * (tenang ? 0 : 1);
      const y = kepala.y + u * (.16 - naik * .15);
      const ukuran = u * (.022 + .017 * naik);
      g.globalAlpha = (tenang ? .8 : Math.sin(naik * Math.PI) * .85 + .1) * amp;
      g.fillStyle = '#efe0ff';
      g.font = '600 ' + ukuran.toFixed(1) + 'px ' + font;
      g.fillText('z', x, y);
    }
    g.restore();
  }
}

// Warna kulit di sekitar mata diambil dari tekstur agar kelopak menyatu dengan wajah.
function paletKulitDari(img, rig, nyata) {
  const cadangan = nyata ? {l: [212, 176, 174], r: [214, 179, 177]} : {l: [251, 214, 201], r: [251, 216, 202]};
  try {
    const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    if (!w || !h) return cadangan;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d', {willReadFrequently: true});
    if (!x) return cadangan;
    x.drawImage(img, 0, 0);
    const data = x.getImageData(0, 0, w, h).data;
    const ambil = e => {
      const c0 = Math.cos(e.angle || 0), s0 = Math.sin(e.angle || 0);
      let R = 0, G = 0, B = 0, n = 0;
      // sampel dari kulit di bawah mata (kelopak bawah) agar tambalan menyatu saat menutup
      for (const sc of [1.25, 1.45, 1.65, 1.85]) {
        for (let deg = 25; deg <= 155; deg += 10) {
          const a = deg * DEG, dx = Math.cos(a) * e.rx * sc, dy = Math.sin(a) * e.ry * sc;
          const px = Math.round(e.cx + dx * c0 - dy * s0), py = Math.round(e.cy + dx * s0 + dy * c0);
          if (px < 0 || py < 0 || px >= w || py >= h) continue;
          const i = (py * w + px) * 4, r = data[i], g = data[i + 1], b = data[i + 2];
          const lum = .299 * r + .587 * g + .114 * b;
          if (lum < 120 || r < 130) continue;
          if (r < g - 4 || r < b - 10) continue;
          if (r - b > 105) continue;
          R += r; G += g; B += b; n++;
        }
      }
      return n >= 5 ? [R / n, G / n, B / n] : null;
    };
    const l = ambil(rig.features.eyes.l), r = ambil(rig.features.eyes.r);
    return {l: l || cadangan.l, r: r || cadangan.r};
  } catch {
    return cadangan;
  }
}

// Kelopak turun menutup mata: tambalan kulit bertepi lembut + garis bulu mata meruncing.
function gambarGarisMata(g, p, rig, cam, miring, palet) {
  const f = rig.features;
  const nyata = /nyata/i.test(rig.name || '');
  const cadangan = nyata ? [212, 176, 174] : [251, 214, 201];
  for (const [sisi, e, senyum, mata] of [['l', p.eyeL, p.eyeSmileL, f.eyes.l], ['r', p.eyeR, p.eyeSmileR, f.eyes.r]]) {
    const eBuka = batas(angka(e, 1), 0, 1.2);
    const t = batas(1 - eBuka, 0, 1); // 0 terbuka penuh, 1 tertutup
    if (t <= (nyata ? .08 : .03)) continue;
    const senang = halus(.5, .85, batas(angka(senyum, 0), 0, 1));
    const a = titikLayar(mata.cx, mata.cy, p, rig, cam);
    const tc = halus(0, 1, t);
    const closedC = .05 + (-.34 - .05) * senang;
    const closedE = -.42 + (.18 + .42) * senang;
    const yC = -1.1 + (closedC + 1.1) * tc;
    const yE = -1.04 + (closedE + 1.04) * tc;
    const yCtrl = 2 * yC - yE;
    const Rx = mata.rx * 1.08, Ry = mata.ry * 1.16;
    const topAtas = nyata ? -.86 : -1.7;
    const base = (palet && palet[sisi]) || cadangan;
    const rgb = base.map(v => Math.round(batas(v, 0, 255)));
    const lash = [Math.round(base[0] * .19), Math.round(base[1] * .16), Math.round(base[2] * .15)];
    const k = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},`;
    g.save();
    g.translate(a.x, a.y);
    g.rotate((mata.angle || 0) + miring);
    g.scale(cam.s, cam.s);
    const kelopakAtas = () => {
      g.beginPath();
      g.moveTo(-1.14, topAtas); g.lineTo(1.14, topAtas); g.lineTo(1.14, yE);
      g.quadraticCurveTo(0, yCtrl, -1.14, yE);
      g.closePath();
    };
    const kelopakBawah = (lebar = 1.7, bawah = 1.8) => {
      g.beginPath();
      g.moveTo(-lebar, yE);
      g.quadraticCurveTo(0, yCtrl, lebar, yE);
      g.lineTo(lebar, yE + bawah);
      g.lineTo(-lebar, yE + bawah);
      g.closePath();
    };
    g.save();
    g.scale(Rx, Ry);
    if (nyata) {
      // potret: gradasi elips lembut seukuran bukaan mata, memudar ke kulit/poni tanpa halo
      g.save();
      g.globalAlpha = halus(.35, .78, t);
      g.translate(0, -.05);
      const rad = g.createRadialGradient(0, 0, .05, 0, 0, .98);
      rad.addColorStop(0, k + '1)');
      rad.addColorStop(.55, k + '1)');
      rad.addColorStop(.72, k + '.92)');
      rad.addColorStop(.84, k + '.62)');
      rad.addColorStop(.93, k + '.28)');
      rad.addColorStop(1, k + '0)');
      g.fillStyle = rad;
      g.beginPath(); g.ellipse(0, 0, 1.04, .98, 0, 0, TAU); g.fill();
      g.restore();
    } else {
      const gradRadial = () => {
        const rad = g.createRadialGradient(0, .04, .12, 0, 0, 1.04);
        rad.addColorStop(0, k + '1)');
        rad.addColorStop(.7, k + '.99)');
        rad.addColorStop(.85, k + '.94)');
        rad.addColorStop(.93, k + '.62)');
        rad.addColorStop(1, k + '0)');
        return rad;
      };
      // untuk kelopak bawah: penuh menutup area mata, memudar hanya di luar garis mata
      const gradTutup = () => {
        const rad = g.createRadialGradient(0, yE + .2, .1, 0, yE + .2, 1.45);
        rad.addColorStop(0, k + '1)');
        rad.addColorStop(.7, k + '1)');
        rad.addColorStop(.82, k + '.96)');
        rad.addColorStop(.92, k + '.66)');
        rad.addColorStop(1, k + '0)');
        return rad;
      };
      g.fillStyle = gradRadial();
      kelopakAtas(); g.fill();
      // kelopak bawah menyusul saat mata mulai rapat agar sisa mata tertutup rapi
      const bawah = halus(.46, .58, t);
      if (bawah > .01) {
        g.globalAlpha = bawah;
        g.fillStyle = gradTutup();
        kelopakBawah(); g.fill();
        g.globalAlpha = 1;
      }
    }
    // bayangan lembut di bawah tepi kelopak
    {
      g.save(); kelopakAtas(); g.clip();
      const sh = g.createLinearGradient(0, yE - .12, 0, yE + .34);
      sh.addColorStop(0, 'rgba(90,44,44,0)');
      sh.addColorStop(.5, 'rgba(90,44,44,.26)');
      sh.addColorStop(1, 'rgba(90,44,44,0)');
      g.fillStyle = sh;
      g.fillRect(-1.2, yE - .14, 2.4, .5);
      g.restore();
    }
    // shading vertikal lembut pada kelopak
    g.save(); kelopakAtas(); g.clip();
    const lin = g.createLinearGradient(0, -1, 0, .35);
    lin.addColorStop(0, 'rgba(120,70,62,.16)');
    lin.addColorStop(.6, 'rgba(120,70,62,.04)');
    lin.addColorStop(1, 'rgba(255,240,232,0)');
    g.fillStyle = lin; g.fillRect(-1.2, topAtas, 2.4, 2.6);
    g.restore();
    g.restore();
    // garis bulu mata: menebal di tengah, menipis di kedua ujung
    const alphaLash = halus(.44, .6, t);
    if (alphaLash > .01) {
      const xL = -Rx * .94, xR = Rx * .94;
      const eL = yE * Ry, eC = yCtrl * Ry;
      const gambarBulu = (dx, dy, tebal, alfa) => {
        const n = 16, atas = [], bawah = [];
        for (let i = 0; i <= n; i++) {
          const u = i / n, v = 1 - u;
          const x = v * v * xL + u * u * xR + dx;
          const y = v * v * eL + 2 * v * u * eC + u * u * eL + dy;
          const tx = 2 * v * (0 - xL) + 2 * u * (xR - 0), ty = 2 * v * (eC - eL) + 2 * u * (eL - eC);
          const len = Math.hypot(tx, ty) || 1;
          const lebar = tebal * (.16 + .84 * Math.pow(Math.sin(Math.PI * u), .68)) * .5;
          const nx = -ty / len, ny = tx / len;
          atas.push([x + nx * lebar, y + ny * lebar]);
          bawah.push([x - nx * lebar, y - ny * lebar]);
        }
        g.beginPath();
        g.moveTo(atas[0][0], atas[0][1]);
        for (let i = 1; i < atas.length; i++) g.lineTo(atas[i][0], atas[i][1]);
        for (let i = bawah.length - 1; i >= 0; i--) g.lineTo(bawah[i][0], bawah[i][1]);
        g.closePath();
        g.globalAlpha = alfa;
        g.fillStyle = `rgb(${lash[0]},${lash[1]},${lash[2]})`;
        g.fill();
      };
      gambarBulu(0, .9, nyata ? 1.7 : 2.2, alphaLash * .22);
      gambarBulu(0, 0, nyata ? 2.2 : 2.8, alphaLash * .96);
      g.globalAlpha = 1;
    }
    g.restore();
  }
}

function gambarMulut(g, p, rig, cam, miring) {
  const mo = batas(p.mouthOpen || 0, 0, 1);
  if (mo <= .05) return;
  const f = rig.features;
  const nyata = /nyata/i.test(rig.name || '');
  const lebarMaks = nyata ? 17 : batas(((rig.mouthFx && rig.mouthFx.ryMax) || 9) * 1.55, 9, 17);
  const H = lebarMaks * mo;
  const pTenang = {...p, mouthOpen: 0};
  const cl = titikLayar(f.corners.l.cx, f.corners.l.cy, p, rig, cam);
  const cr = titikLayar(f.corners.r.cx, f.corners.r.cy, p, rig, cam);
  const up = titikLayar(f.lipUpper.cx, f.lipUpper.cy, pTenang, rig, cam);
  const lo = titikLayar(f.lipLower.cx, f.lipLower.cy, pTenang, rig, cam);
  const ox = (cl.x + cr.x) / 2, oy = (cl.y + cr.y) / 2;
  const dx = cr.x - cl.x, dy = cr.y - cl.y;
  const jarak = Math.hypot(dx, dy) / cam.s;
  if (!(jarak > 4)) return;
  const ang = Math.atan2(dy, dx);
  const cos = Math.cos(ang), sin = Math.sin(ang);
  const keLokal = (px, py) => {
    const rx0 = (px - ox) / cam.s, ry0 = (py - oy) / cam.s;
    return {x: rx0 * cos + ry0 * sin, y: -rx0 * sin + ry0 * cos};
  };
  // mulut nyata jauh lebih lebar dari bukaan wajar; batasi agar bibir asli tetap terlihat
  const bulat = batas(angka(p.mulutBulat, 0), 0, 1);
  const W = (nyata
    ? Math.min(jarak / 2, 27) * (1 - .1 * mo)
    : (jarak / 2) * (1 - .04 * mo)) * (1 - .3 * bulat);
  const cY = batas(keLokal((up.x + lo.x) / 2, (up.y + lo.y) / 2).y, 0, f.mouth.ry * 1.5);
  const topY = cY - H * .42, botY = cY + H * .58;
  const topC = topY / .75, botC = botY / .75;
  const alphaDasar = halus(.03, .16, mo);
  g.save();
  g.translate(ox, oy);
  g.rotate(ang);
  g.scale(cam.s, cam.s);
  const bentuk = () => {
    g.beginPath();
    g.moveTo(-W, 0);
    g.bezierCurveTo(-W * .55, topC, W * .55, topC, W, 0);
    g.bezierCurveTo(W * .55, botC, -W * .55, botC, -W, 0);
    g.closePath();
  };
  const grad = g.createLinearGradient(0, topY, 0, botY);
  grad.addColorStop(0, 'rgba(48,14,20,.96)');
  grad.addColorStop(.42, 'rgba(84,26,36,.96)');
  grad.addColorStop(.8, 'rgba(118,44,54,.94)');
  grad.addColorStop(1, 'rgba(138,62,72,.9)');
  g.globalAlpha = alphaDasar;
  bentuk(); g.fillStyle = grad; g.fill();
  g.save();
  bentuk(); g.clip();
  const lidah = halus(nyata ? .3 : .32, nyata ? .68 : .7, mo);
  if (lidah > .01) {
    g.globalAlpha = alphaDasar * lidah * (nyata ? .72 : .82);
    const ling = g.createRadialGradient(0, botY - H * .1, 1, 0, botY - H * .1, Math.max(W * .6, H * .36));
    ling.addColorStop(0, 'rgba(200,96,106,.9)');
    ling.addColorStop(.7, 'rgba(170,70,84,.86)');
    ling.addColorStop(1, 'rgba(136,46,60,.7)');
    g.fillStyle = ling;
    g.beginPath(); g.ellipse(0, cY + H * .4, W * .5, H * .25, 0, 0, TAU); g.fill();
  }
  const gigi = halus(nyata ? .3 : .45, nyata ? .62 : .78, mo);
  if (gigi > .01) {
    g.globalAlpha = alphaDasar * gigi * (nyata ? .8 : .88);
    const hg = Math.max(.8, Math.min(H * .15, nyata ? 2.6 : 4));
    const gg = g.createLinearGradient(0, topY, 0, topY + hg * 2);
    gg.addColorStop(0, 'rgba(212,192,186,.9)');
    gg.addColorStop(.55, 'rgba(240,226,220,.95)');
    gg.addColorStop(1, 'rgba(248,238,232,.95)');
    g.fillStyle = gg;
    g.beginPath(); g.ellipse(0, topY + H * .11, W * (nyata ? .48 : .58), hg, 0, 0, TAU); g.fill();
  }
  g.restore();
  g.globalAlpha = alphaDasar * (nyata ? .48 : .62);
  bentuk();
  g.strokeStyle = nyata ? 'rgba(112,44,52,.8)' : 'rgba(80,24,34,.85)';
  g.lineWidth = .8;
  g.lineJoin = 'round';
  g.stroke();
  g.globalAlpha = 1;
  g.restore();
}

function gambarPipi(g, p, rig, cam, miring) {
  const b = batas(p.blush || 0, 0, 1);
  if (b <= .02) return;
  const nyata = /nyata/i.test(rig.name || '');
  const f = rig.features.cheeks;
  for (const c of [f.l, f.r]) {
    const a = titikLayar(c.cx, c.cy, p, rig, cam);
    g.save();
    g.globalAlpha = nyata ? b * .26 : b * .46;
    g.translate(a.x, a.y);
    g.rotate((c.angle || 0) + miring);
    g.scale(cam.s, cam.s);
    const rx = c.rx * (nyata ? 1.2 : 1.3), ry = c.ry * (nyata ? 1.3 : 1.45);
    const grad = g.createRadialGradient(0, 0, ry * (nyata ? .05 : .15), 0, 0, rx);
    grad.addColorStop(0, nyata ? 'rgba(240,128,146,.6)' : 'rgba(255,108,142,.8)');
    grad.addColorStop(.55, nyata ? 'rgba(240,136,152,.22)' : 'rgba(255,122,150,.32)');
    grad.addColorStop(1, 'rgba(255,122,150,0)');
    g.fillStyle = grad;
    g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.fill();
    g.restore();
  }
}

// ---------- muat & renderer ----------
function muatGambar(src) {
  return new Promise((selesai, gagal) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => selesai(img);
    img.onerror = () => gagal(new Error('Gagal memuat tekstur avatar: ' + src));
    img.src = src;
  });
}

function kompilasi(gl, jenis, sumber) {
  const sh = gl.createShader(jenis);
  gl.shaderSource(sh, sumber);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh);
    gl.deleteShader(sh);
    throw new Error('Shader avatar gagal: ' + log);
  }
  return sh;
}

function buatGL(gl, img, mesh) {
  const prog = gl.createProgram();
  const vs = kompilasi(gl, gl.VERTEX_SHADER,
    '#version 300 es\nuniform vec2 uRes;\nin vec2 aPos;\nin vec2 aUv;\nout vec2 vUv;\n' +
    'void main(){ vUv = aUv; gl_Position = vec4((aPos.x / uRes.x) * 2.0 - 1.0, 1.0 - (aPos.y / uRes.y) * 2.0, 0.0, 1.0); }');
  const fs = kompilasi(gl, gl.FRAGMENT_SHADER,
    '#version 300 es\nprecision mediump float;\nuniform sampler2D uTex;\nin vec2 vUv;\nout vec4 outWarna;\n' +
    'void main(){ vec4 c = texture(uTex, vUv); outWarna = vec4(c.rgb * c.a, c.a); }');
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('Program avatar gagal: ' + gl.getProgramInfoLog(prog));
  gl.deleteShader(vs); gl.deleteShader(fs);

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const posBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
  gl.bufferData(gl.ARRAY_BUFFER, mesh.pos.byteLength, gl.DYNAMIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  const uvArr = new Float32Array(mesh.count * 2);
  for (let i = 0; i < mesh.count; i++) { uvArr[i * 2] = mesh.u0[i]; uvArr[i * 2 + 1] = mesh.v0[i]; }
  const uvBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
  gl.bufferData(gl.ARRAY_BUFFER, uvArr, gl.STATIC_DRAW);
  const aUv = gl.getAttribLocation(prog, 'aUv');
  gl.enableVertexAttribArray(aUv);
  gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);
  const idxBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.idx, gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ARRAY_BUFFER, null);
  gl.bindTexture(gl.TEXTURE_2D, null);
  return {prog, tex, vao, posBuf, uRes: gl.getUniformLocation(prog, 'uRes'), uTex: gl.getUniformLocation(prog, 'uTex'), jumlah: mesh.idx.length};
}

function lepasGL(gl, res) {
  if (!gl || !res) return;
  try {
    gl.deleteBuffer(res.posBuf);
    gl.deleteProgram(res.prog);
    gl.deleteTexture(res.tex);
    gl.deleteVertexArray(res.vao);
    const ext = gl.getExtension('WEBGL_lose_context');
    ext?.loseContext?.();
  } catch {}
}

function gambarKasar(g, img, m, cam) {
  const out = m.pos, idx = m.idx;
  g.save();
  g.imageSmoothingEnabled = true;
  for (let t = 0; t < idx.length; t += 3) {
    const ia = idx[t], ib = idx[t + 1], ic = idx[t + 2];
    const sx0 = m.x0[ia], sy0 = m.y0[ia], sx1 = m.x0[ib], sy1 = m.y0[ib], sx2 = m.x0[ic], sy2 = m.y0[ic];
    let dx0 = out[ia * 2], dy0 = out[ia * 2 + 1], dx1 = out[ib * 2], dy1 = out[ib * 2 + 1], dx2 = out[ic * 2], dy2 = out[ic * 2 + 1];
    const det = (sx1 - sx0) * (sy2 - sy0) - (sx2 - sx0) * (sy1 - sy0);
    if (Math.abs(det) < 1e-6) continue;
    const mx = (dx0 + dx1 + dx2) / 3, my = (dy0 + dy1 + dy2) / 3;
    const dorong = (px, py) => {
      const vx = px - mx, vy = py - my, len = Math.hypot(vx, vy) || 1;
      return [px + vx / len * .8, py + vy / len * .8];
    };
    [dx0, dy0] = dorong(dx0, dy0);
    [dx1, dy1] = dorong(dx1, dy1);
    [dx2, dy2] = dorong(dx2, dy2);
    const a = ((dx1 - dx0) * (sy2 - sy0) - (dx2 - dx0) * (sy1 - sy0)) / det;
    const c = ((dx2 - dx0) * (sx1 - sx0) - (dx1 - dx0) * (sx2 - sx0)) / det;
    const b = ((dy1 - dy0) * (sy2 - sy0) - (dy2 - dy0) * (sy1 - sy0)) / det;
    const d = ((dy2 - dy0) * (sx1 - sx0) - (dy1 - dy0) * (sx2 - sx0)) / det;
    const e = dx0 - a * sx0 - c * sy0, f = dy0 - b * sx0 - d * sy0;
    g.save();
    g.beginPath(); g.moveTo(dx0, dy0); g.lineTo(dx1, dy1); g.lineTo(dx2, dy2); g.closePath(); g.clip();
    g.transform(a, b, c, d, e, f);
    g.drawImage(img, 0, 0);
    g.restore();
  }
  g.restore();
}

const GAYA = {
  eyeL: 22, eyeR: 22, eyeSmileL: 18, eyeSmileR: 18, browL: 14, browR: 14,
  mouthOpen: 22, mouthForm: 15, blush: 10, gazeX: 18, gazeY: 18,
  headX: 10, headY: 10, headZ: 10, bodyX: 7.5, bodyY: 7.5, bodyZ: 7.5,
  breath: 5, sway: 7, bounce: 14,
};

export async function muatRingly2d(opsi = {}) {
  if (typeof document === 'undefined' || typeof window === 'undefined' || typeof Image === 'undefined') {
    throw new Error('Avatar Ringly 2D butuh browser');
  }
  const dasar = opsi.dasar || '/avatar/ringly/';
  const nama = opsi.nama || 'live2d';
  const gaya = opsi.gaya === 'nyata' ? 'nyata' : 'live2d';
  let rig = salin(opsi.rig || RIG);
  try {
    const r = await fetch(dasar + (opsi.berkasRig || 'ringly.json'), {cache: 'no-store'});
    if (r.ok) rig = gabungRig(await r.json(), rig);
  } catch {}
  const img = await muatGambar(dasar + rig.texture);
  if (img.naturalWidth > 0 && img.naturalHeight > 0) {
    rig.width = img.naturalWidth; rig.height = img.naturalHeight;
  }
  const palet = paletKulitDari(img, rig, gaya === 'nyata');
  const mesh = siapkanMesh(rig);
  const meshKasar = siapkanMesh(rig, {kasar: true});

  let gl = null, glRes = null, glKanvas = null, glRusak = false;
  try {
    glKanvas = document.createElement('canvas');
    glKanvas.width = 1; glKanvas.height = 1;
    gl = glKanvas.getContext('webgl2', {alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: false});
    if (gl) {
      glRes = buatGL(gl, img, mesh);
      glKanvas.addEventListener('webglcontextlost', e => { e.preventDefault(); glRusak = true; }, false);
    }
  } catch {
    try { gl?.getExtension('WEBGL_lose_context')?.loseContext?.(); } catch {}
    gl = null; glRes = null; glRusak = true;
  }

  let mati = false, lebar = 480, tinggi = 360, terakhirT = null, tataKini = tataDari(null);
  let kini = null, poseLalu = null;
  let lagL = 0, lagR = 0, velL = 0, velR = 0;
  let pegangan = null, tarikAwal = null, tarikZona = null, reaksi = null;
  const tarikK = {x: 0, y: 0, putar: 0}, tujuK = {x: 0, y: 0, putar: 0};
  const tarikB = {x: 0, y: 0, putar: 0}, tujuB = {x: 0, y: 0, putar: 0};
  const nolTarik = (a, b) => { a.x = 0; a.y = 0; a.putar = 0; if (b) { b.x = 0; b.y = 0; b.putar = 0; } };
  const geserTarik = (c, t, laju) => { for (const k of ['x', 'y', 'putar']) c[k] += (t[k] - c[k]) * laju; };

  function hentikan() {
    if (mati) return;
    mati = true;
    pegangan = null; tarikAwal = null; tarikZona = null; reaksi = null;
    nolTarik(tarikK, tarikB); nolTarik(tujuK, tujuB);
    lepasGL(gl, glRes);
    glRes = null; gl = null; glKanvas = null;
    kini = null; poseLalu = null;
    lagL = lagR = velL = velR = 0;
  }

  function gambarGL(w, h) {
    if (glKanvas.width !== w || glKanvas.height !== h) { glKanvas.width = w; glKanvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.disable(gl.BLEND);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(glRes.prog);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, glRes.tex);
    gl.uniform1i(glRes.uTex, 0);
    gl.uniform2f(glRes.uRes, w, h);
    gl.bindVertexArray(glRes.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, glRes.posBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, mesh.pos);
    gl.drawElements(gl.TRIANGLES, glRes.jumlah, gl.UNSIGNED_SHORT, 0);
    gl.bindVertexArray(null);
  }

  return {
    nama,
    jenis: 'ringly-mesh',
    gambar(g, w, h, o = {}) {
      const st = normal(o);
      const W = Math.max(1, Math.round(w || 1)), H = Math.max(1, Math.round(h || 1));
      if (gaya === 'nyata') latarNyata(g, W, H, st.tenang ? 0 : st.t / 1000, st.tenang);
      else latar(g, W, H, st.tenang ? 0 : st.t / 1000, st.tenang);
      if (mati) return;
      lebar = W; tinggi = H;
      tataKini = tataDari(o.tata);
      const target = poseRingly(st);
      const tenang = st.tenang;

      // tarikan langsung & reaksi tangan
      const dt = Math.max(0, Math.min(.05, terakhirT === null ? .016 : (st.t - terakhirT) / 1000 || .016));
      if (tenang) {
        geserTarik(tarikK, tujuK, 1); geserTarik(tarikB, tujuB, 1);
      } else {
        const k = 1 - Math.exp(-dt * 18);
        geserTarik(tarikK, tujuK, k); geserTarik(tarikB, tujuB, k);
      }
      if (tarikK.x || tarikK.y || tarikK.putar) {
        target.headX = batas(target.headX + tarikK.x, -34, 34);
        target.headY = batas(target.headY + tarikK.y, -34, 34);
        target.headZ = batas(target.headZ + tarikK.putar, -34, 34);
        target.bodyX = batas(target.bodyX + tarikK.x * .22, -12, 12);
        target.bodyY = batas(target.bodyY - tarikK.y * .14, -12, 12);
        target.bodyZ = batas(target.bodyZ + tarikK.putar * .25, -12, 12);
      }
      if (tarikB.x || tarikB.y || tarikB.putar) {
        target.bodyX = batas(target.bodyX + tarikB.x, -12, 12);
        target.bodyY = batas(target.bodyY + tarikB.y, -12, 12);
        target.bodyZ = batas(target.bodyZ + tarikB.putar, -12, 12);
        target.headX = batas(target.headX + tarikB.x * .5, -34, 34);
        target.headY = batas(target.headY + tarikB.y * .5, -34, 34);
        target.headZ = batas(target.headZ + tarikB.putar * .5, -34, 34);
      }
      if (pegangan?.zona === 'pipi') target.blush = Math.min(1, target.blush + .3);
      if (reaksi) {
        const e = (st.t - reaksi.mulai) / 1000;
        if (e >= 0 && e < 1.15) {
          const angkat = Math.exp(-e * 1.7) * (1 - Math.exp(-e * 22));
          const goyang = Math.sin(e * 15) * Math.exp(-e * 2.6);
          target.headZ = batas(target.headZ + goyang * 2.6, -34, 34);
          target.bodyZ = batas(target.bodyZ + goyang * 1.6, -12, 12);
          target.bounce = batas(target.bounce + angkat * .45, 0, 1);
          target.blush = Math.min(1, target.blush + angkat * .12);
        } else reaksi = null;
      }

      if (tenang || !kini) {
        kini = {...target};
        lagL = lagR = velL = velR = 0;
      } else {
        for (const k in GAYA) {
          // mulut membuka lebih cepat daripada menutup agar suku kata terasa hidup tanpa bergetar
          const laju = k === 'mouthOpen' ? (target[k] > kini[k] ? GAYA[k] : GAYA[k] * .55) : GAYA[k];
          kini[k] += (target[k] - kini[k]) * (1 - Math.exp(-dt * laju));
        }
        kini.efek = target.efek; kini.efekAmp = target.efekAmp;
        // pegas rambut: tertinggal saat kepala bergerak cepat lalu mengayun kembali
        const kodeL = kini.headX + kini.headZ * 1.5 + kini.headY * .4;
        const kodeR = kini.headX + kini.headZ * 1.5 + kini.headY * .4;
        const kodeLalu = poseLalu ? poseLalu.kL : kodeL, kodeRLalu = poseLalu ? poseLalu.kR : kodeR;
        const dL = (kodeL - kodeLalu) / Math.max(.008, dt);
        const dR = (kodeR - kodeRLalu) / Math.max(.008, dt);
        const dorongL = batas(-dL * .0085, -1.5, 1.5), dorongR = batas(-dR * .0095, -1.5, 1.5);
        velL += ((dorongL - lagL) * 70 - velL * 10.5) * dt;
        lagL += velL * dt;
        velR += ((dorongR - lagR) * 62 - velR * 10) * dt;
        lagR += velR * dt;
        if (Math.abs(lagL) < 2e-4 && Math.abs(velL) < 2e-3) { lagL = 0; velL = 0; }
        if (Math.abs(lagR) < 2e-4 && Math.abs(velR) < 2e-3) { lagR = 0; velR = 0; }
      }
      poseLalu = {kL: kini.headX + kini.headZ * 1.5 + kini.headY * .4, kR: kini.headX + kini.headZ * 1.5 + kini.headY * .4};

      const p = {...kini, lagL, lagR, efek: target.efek, efekAmp: target.efekAmp};
      const cam = kameraRingly(W, H, st.ex, st.ey, tataKini, rig);
      cam.lebar = W; cam.tinggi = H;

      let pakaiGL = !!(gl && glRes && !glRusak);
      if (pakaiGL) {
        try {
          deformKeLayar(mesh, p, rig, cam);
          gambarGL(W, H);
          g.drawImage(glKanvas, 0, 0, W, H);
        } catch {
          glRusak = true; pakaiGL = false;
          try { lepasGL(gl, glRes); } catch {}
        }
      }
      if (!pakaiGL) {
        deformKeLayar(meshKasar, p, rig, cam);
        gambarKasar(g, img, meshKasar, cam);
      }

      const miring = (p.headZ || 0) * DEG * .55;
      gambarMulut(g, p, rig, cam, miring);
      gambarGarisMata(g, p, rig, cam, miring, palet);
      gambarPipi(g, p, rig, cam, miring);
      gambarEfek(g, target.efek, target.efekAmp, p, cam, rig, st);
      if (gaya === 'nyata') {
        tepiNyata(g, W, H);
        lencanaNyata(g, W, H);
        statusNyata(g, st.status, W, H);
      }
      terakhirT = st.t;
    },
    kena(x, y, w, h, ex, ey) {
      if (mati) return null;
      return kenaRingly(x, y, Math.max(1, w || lebar), Math.max(1, h || tinggi), ex, ey, tataKini, rig);
    },
    pegang(hit, x, y) {
      if (!hit || mati) return;
      if (hit.zona === 'tangan') {
        if (!hit.sisi) return;
        if (reaksi && reaksi.sisi === hit.sisi && terakhirT !== null && terakhirT - reaksi.mulai < 160) return;
        reaksi = {sisi: hit.sisi, mulai: terakhirT ?? 0};
        return;
      }
      const sama = pegangan && pegangan.zona === hit.zona && (pegangan.sisi ?? 0) === (hit.sisi ?? 0);
      if (!sama) tarikAwal = {x, y};
      pegangan = {...hit, x, y};
      const dx = batas((x - tarikAwal.x) / Math.max(80, lebar * .28), -1, 1);
      const dy = batas((y - tarikAwal.y) / Math.max(80, tinggi * .28), -1, 1);
      const t = tarikRingly(hit.zona, dx, dy);
      tarikZona = t.bagian;
      tujuK.x = t.k.x; tujuK.y = t.k.y; tujuK.putar = t.k.putar;
      tujuB.x = t.b.x; tujuB.y = t.b.y; tujuB.putar = t.b.putar;
      if (!t.bagian) nolTarik(tujuK, tujuB);
    },
    lepas() {
      reaksi = null;
      pegangan = null; tarikAwal = null; tarikZona = null;
      nolTarik(tujuK, tujuB);
    },
    hentikan,
  };
}
