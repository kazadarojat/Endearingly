// Mode Nyata (eksperimen): potret fotorealistis karakter fiktif Ringly
// (visual gadis muda dewasa ~20 tahun, bungaan hitam-merah).
// Potret dibuat dengan AI generatif; bukan wajah orang nyata. Animasi berupa
// kedip alami, lip-sync dari amplitudo ucapan, ekspresi wajah prosedural untuk
// seluruh mood, gerakan lengan/tangan ber-IK untuk 15 gestur, dan gerak kamera
// halus di kanvas utama.
// Pola kedip, saccade mata, napas, dan ayunan kepala diadaptasi dari model
// Humanoit (MIT, Copyright (c) 2026 Avetis Zakharyan and Humanoit contributors):
// https://github.com/azakhary/humanoit — src/portrait/eye-motion.js, src/motion/clip.js
const ASET = Object.freeze({
  buka: '/nyata/ringly_buka.jpg',
  kedip: '/nyata/ringly_kedip.png',
  bicara: '/nyata/ringly_bicara.png',
});
const UKURAN = {w: 1024, h: 1536};
// Posisi relatif overlay dan sumbu wajah di dalam potret dasar (koordinat aset 1024x1536).
const MATA = {x: 360 / 1024, y: 420 / 1536, w: 340 / 1024, h: 180 / 1536};
const MULUT = {x: 450 / 1024, y: 590 / 1536, w: 230 / 1024, h: 170 / 1536};
const PUSAT_X = 548 / 1024;
const LABEL_AI = 'RINGLY · AI';
const LABEL_UJI = 'Potret nyata · eksperimen';

const batas = (n, a, b) => Math.max(a, Math.min(b, n));
const angka = (n, b) => typeof n === 'number' && Number.isFinite(n) ? n : b;
const tataDari = t => {
  const o = t && typeof t === 'object' ? t : {};
  return {x: batas(angka(o.x, 0), -50, 50), y: batas(angka(o.y, 0), -50, 50), skala: batas(angka(o.skala, 1), .5, 2)};
};

function normal(o = {}) {
  const s = o || {};
  const mood = typeof s.mood === 'string' && s.mood ? s.mood : 'santai';
  const status = ['tidur', 'siap', 'mendengarkan', 'berpikir', 'berbicara'].includes(s.status)
    ? s.status : mood === 'tidur' ? 'tidur' : 'siap';
  return {
    mood, status,
    t: angka(s.t, 0),
    ex: batas(angka(s.ex, 0), -1, 1),
    ey: batas(angka(s.ey, 0), -1, 1),
    mulut: batas(angka(s.mulut, 0), 0, 1),
    gestur: typeof s.gestur === 'string' ? s.gestur : 'diam',
    tenang: !!s.tenang,
  };
}

// Suasana tambahan meminjam rona dan ekspresi suasana terdekat.
const SERUPA = Object.freeze({
  gemas: 'manja', tersipu: 'malu', ngakak: 'ketawa', sinis: 'curiga', syok: 'kaget', melotot: 'heran',
  patahhati: 'nangis', jatuhcinta: 'terpesona', ngorok: 'ngantuk', sakit: 'pusing', fokus: 'mikir',
  tekad: 'semangat', pasrah: 'kecewa', lelah: 'ngantuk', ceria: 'senang', damai: 'kalem', nakal: 'jahil',
  iri: 'cemburu', waspada: 'jaga', merinding: 'takut', terkesima: 'kagum', ngopi: 'makan', membaca: 'mikir',
  pamit: 'sapa', pesta: 'menang', ngintip: 'penasaran', mewek: 'nangis', detektif: 'curiga', main: 'semangat',
  selfie: 'peace', syukur: 'terharu', menyemangati: 'menghibur',
});
const RONA = [
  [/^(tidur|ngantuk|nguap)$/, 'rgba(70,90,150,.22)', .28],
  [/^(sedih|nangis|murung|kecewa|menyesal|rindu|melamun|kesepian)$/, 'rgba(80,120,200,.2)', .06],
  [/^(marah|kesal|ngambek|cemburu|jijik|menolak)$/, 'rgba(230,50,60,.18)', 0],
  [/^(kaget|takut|panik|gugup|curiga|terkejut)$/, 'rgba(160,180,230,.12)', .02],
  [/^kedinginan$/, 'rgba(110,200,255,.18)', 0],
  [/^kegerahan$/, 'rgba(255,140,60,.16)', 0],
  [/^(senang|senyum|ketawa|semangat|hangat|sayang|peluk|genit|manja|cium|kucing|lega|bangga|terharu|menang|jempol|peace|berharap|kagum|takjub|terpesona|menghibur)$/, 'rgba(255,170,110,.14)', 0],
  [/^(malu|bingung|canggung|bengong|bosan|pusing|jahil|merajuk|penasaran|lihat|lirik|kedip|kedipgoda)$/, 'rgba(255,120,150,.1)', 0],
];
function ronaMood(mood) {
  mood = SERUPA[mood] || mood;
  for (const [pola, warna, gelap] of RONA) if (pola.test(mood)) return {warna, gelap};
  return {warna: 'rgba(210,120,140,.08)', gelap: 0};
}

// nilai potret murni agar kedip, mulut, goyang, dan pewarnaan mood bisa diuji
const TAU = Math.PI * 2;
const halus = (a, b, x) => { const u = batas((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
function acak(seed) {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}
// Jadwal deterministik: kedip punya turun cepat, tahan singkat, lalu buka
// perlahan dengan ekor; sesekali kedip ganda dan amplitudo bervariasi.
function jadwalKedip() {
  const r = acak(0x9e3779b9), events = [];
  let t = 1.15 + r() * 1.1;
  for (let i = 0; i < 14; i++) {
    const speed = .88 + .25 * r();
    events.push({t, speed, amp: .92 + .08 * r()});
    let end = t + .39 * speed;
    if (r() < .13) {
      const speed2 = .9 + .2 * r();
      const t2 = end + .105 + .12 * r();
      events.push({t: t2, speed: speed2, amp: .56 + .28 * r()});
      end = t2 + .39 * speed2;
    }
    t = end + 1.63 + 2.42 * r() + 2.13 * r();
  }
  return {events, total: t + 1.6};
}
const KEDIP = jadwalKedip();
function kedipPada(tMs) {
  const detik = (((tMs / 1000) % KEDIP.total) + KEDIP.total) % KEDIP.total;
  let v = 0;
  for (const e of KEDIP.events) {
    const b = (detik - e.t) / e.speed;
    if (b < 0 || b >= .39) continue;
    const turun = halus(0, .098, b);
    const naik = 1 - .91 * halus(.131, .302, b) - .09 * halus(.215, .39, b);
    v = Math.max(v, e.amp * turun * batas(naik, 0, 1));
  }
  return batas(v, 0, 1);
}
// Jadwal lirikan: pandangan pendek ke samping lalu fiksasi lebih lama, dengan
// perpindahan eased 61-190 ms seperti saccade mata.
function jadwalPandang() {
  const r = acak(0x51ed270b), events = [];
  let t = 0, dari = {x: 0, y: 0}, lihatJauh = false;
  for (let i = 0; i < 20; i++) {
    lihatJauh = !lihatJauh || r() < .18;
    const x = lihatJauh ? (r() < .5 ? -1 : 1) * (.135 + r() * .245) : (r() - .5) * .058;
    const y = lihatJauh ? r() * .3 - .19 : (r() - .5) * .042;
    const hold = lihatJauh ? .48 + .79 * r() : 1.08 + 1.85 * r();
    const dur = .061 + .123 * Math.sqrt(Math.hypot(x - dari.x, y - dari.y));
    events.push({t, x, y, dur, fx: dari.x, fy: dari.y});
    dari = {x, y};
    t += hold;
  }
  events.push({t, x: 0, y: 0, dur: .22, fx: dari.x, fy: dari.y});
  return {events, total: t + 2.4};
}
const PANDANG = jadwalPandang();
function pandangPada(tMs) {
  const detik = (((tMs / 1000) % PANDANG.total) + PANDANG.total) % PANDANG.total;
  let e = PANDANG.events[0];
  for (const it of PANDANG.events) { if (it.t <= detik) e = it; else break; }
  const a = halus(e.t, e.t + e.dur, detik);
  return {x: e.fx + (e.x - e.fx) * a, y: e.fy + (e.y - e.fy) * a};
}
// Mikro-saccade kecil yang mereda cepat, menambah kesan mata hidup.
function jadwalMikro() {
  const r = acak(0xcafebabe), events = [];
  let t = .3 + r() * .3;
  for (let i = 0; i < 90; i++) {
    events.push({t, x: (r() - .5) * .062, y: (r() - .5) * .048});
    t += .27 + r() * .76;
  }
  return {events, total: t + .6};
}
const MIKRO = jadwalMikro();
function mikroPada(tMs) {
  const detik = (((tMs / 1000) % MIKRO.total) + MIKRO.total) % MIKRO.total;
  let e = null;
  for (const it of MIKRO.events) { if (it.t <= detik) e = it; else break; }
  if (!e) return {x: 0, y: 0};
  const redam = Math.exp(-(detik - e.t) * 2.6);
  return {x: e.x * redam, y: e.y * redam};
}
function pandangIdle(detik, status, tidur) {
  if (tidur) return {x: 0, y: 0};
  const tMs = detik * 1000;
  const p = pandangPada(tMs), m = mikroPada(tMs);
  let x = p.x + m.x + .0037 * Math.sin(detik * 3.2 + 1.7) + .0022 * Math.sin(detik * 6.7);
  let y = p.y + m.y + .0031 * Math.sin(detik * 4.7) + .002 * Math.cos(detik * 2.3 + 1.7);
  if (status === 'berpikir') { x -= .11; y -= .16; }
  else if (status === 'mendengarkan') { x *= .5; y = y * .5 + .035; }
  else if (status === 'berbicara') { x *= .82; y *= .82; }
  return {x: batas(x, -.8, .8), y: batas(y, -.55, .55)};
}
// Napas, geser berat badan, anggukan, dan miring kepala berlapis (beberapa
// gelombang dengan periode berbeda agar tidak terlihat periodik kaku).
function gerakIdle(detik, status, gestur, tidur) {
  const napasPeriode = tidur ? 5.4 : status === 'mendengarkan' ? 4.1 : status === 'berpikir' ? 4.6 : 3.8;
  const air = detik * TAU / napasPeriode + .36 * Math.sin(detik * .17) + .19 * Math.sin(detik * .29);
  const napas = Math.sin(air) + .12 * Math.sin(2 * air);
  const tenaga = tidur ? .45 : status === 'berpikir' ? .72 : status === 'mendengarkan' ? .7 : gestur === 'tari' ? 1.55 : 1;
  const geser = (.58 * Math.sin(detik * TAU / 8.6 + 1.1) + .42 * Math.sin(detik * TAU / 13.1 - .7)) * tenaga;
  const angguk = (.56 * Math.sin(detik * TAU / 5.3 + .4) + .29 * Math.sin(detik * TAU / 2.9 + 1.3) + .15 * Math.sin(detik * TAU / 8.7)) * (tidur ? .5 : status === 'mendengarkan' ? .8 : 1);
  let derajat = 1.35 * Math.sin(detik * TAU / 9.7 + .2) + .65 * Math.sin(detik * TAU / 4.3 - .5) + .35 * Math.sin(detik * TAU / 6.9 + 1.1);
  derajat *= tidur ? .6 : gestur === 'tari' ? 1.45 : 1;
  if (status === 'mendengarkan') derajat += 1.05;
  else if (status === 'berpikir') derajat -= 1.25;
  else if (tidur) derajat += 1.8;
  return {napas, geser, angguk, miring: batas(derajat, -3.2, 3.2) * Math.PI / 180};
}

// Ekspresi prosedural untuk seluruh 78 mood: alis, bentuk mata/mulut, pipi,
// air mata, keringat, efek marah/dingin/panas, kilau, dan hati.
const EKSPRESI_DASAR = Object.freeze({
  alis: .08, alisMiring: 0, mata: 'buka', mulut: 'senyum',
  pipi: .28, airmata: 0, marah: 0, kilau: .08, keringat: 0,
  dingin: 0, panas: 0, hati: 0, getar: 0,
});
const EKSPRESI_POLA = [
  [/^tidur$/, {mata: 'tidur', mulut: 'kecil', alis: -.15, pipi: .18}],
  [/^nguap$/, {mata: 'sendu', mulut: 'buka', alis: -.1, pipi: .2, airmata: .12}],
  [/^ngantuk$/, {mata: 'sendu', mulut: 'kecil', alis: -.18, pipi: .18, airmata: .1}],
  [/^kucing$/, {mata: 'senyum', mulut: 'senyum', alis: .28, pipi: .7, kilau: .42, hati: .3}],
  [/^nyanyi$/, {mata: 'senyum', mulut: 'buka', alis: .3, pipi: .6, kilau: .5}],
  [/^(ketawa|menang|jempol|peace)$/, {mata: 'senyum', mulut: 'buka', alis: .34, pipi: .72, kilau: .56}],
  [/^(senang)$/, {mata: 'buka', mulut: 'buka', alis: .32, pipi: .64, kilau: .46}],
  [/^sapa$/, {mata: 'senyum', mulut: 'buka', alis: .35, pipi: .65, kilau: .5}],
  [/^menghibur$/, {mata: 'senyum', mulut: 'buka', alis: .4, pipi: .68, kilau: .6}],
  [/^senyum$/, {mata: 'senyum', mulut: 'senyum', alis: .2, pipi: .56, kilau: .32}],
  [/^menari$/, {mata: 'senyum', mulut: 'buka', alis: .42, pipi: .7, kilau: .68}],
  [/^semangat$/, {mata: 'buka', mulut: 'buka', alis: .42, pipi: .65, kilau: .65}],
  [/^bangga$/, {mata: 'buka', mulut: 'senyum', alis: .3, pipi: .35, kilau: .38}],
  [/^sombong$/, {mata: 'buka', mulut: 'senyum', alis: .38, alisMiring: .16, pipi: .24, kilau: .46}],
  [/^(kagum|takjub)$/, {mata: 'lebar', mulut: 'kaget', alis: .78, pipi: .42, kilau: .85}],
  [/^terpesona$/, {mata: 'lebar', mulut: 'kaget', alis: .64, alisMiring: -.14, pipi: .68, kilau: 1, hati: .25}],
  [/^berharap$/, {mata: 'lebar', mulut: 'senyum', alis: .45, alisMiring: -.25, pipi: .5, kilau: .45, airmata: .15}],
  [/^heran$/, {mata: 'lebar', mulut: 'kecil', alis: .58, alisMiring: -.2, pipi: .25, kilau: .25}],
  [/^(sayang|peluk|cium|manja)$/, {mata: 'buka', mulut: 'senyum', alis: .22, pipi: .85, hati: .85, kilau: .24}],
  [/^genit$/, {mata: 'buka', mulut: 'senyum', alis: .34, alisMiring: .22, pipi: .82, hati: .9, kilau: .55}],
  [/^terharu$/, {mata: 'sendu', mulut: 'senyum', alis: -.1, pipi: .62, airmata: .55, hati: .42}],
  [/^lega$/, {mata: 'sendu', mulut: 'senyum', alis: .08, pipi: .48, kilau: .2, airmata: .1}],
  [/^(hangat|kalem|santai|kenyang)$/, {mata: 'buka', mulut: 'senyum', alis: .14, pipi: .42, kilau: .12}],
  [/^malu$/, {mata: 'sendu', mulut: 'kecil', alis: -.25, pipi: 1, keringat: .15, getar: .15, hati: .2}],
  [/^kaget$/, {mata: 'lebar', mulut: 'kaget', alis: .85, pipi: .25, getar: .45, keringat: .2}],
  [/^gugup$/, {mata: 'lebar', mulut: 'kecil', alis: .45, alisMiring: -.5, pipi: .16, keringat: .55, getar: .55, airmata: .08}],
  [/^panik$/, {mata: 'lebar', mulut: 'kaget', alis: .75, alisMiring: -.65, pipi: .08, keringat: .95, getar: .9, airmata: .22}],
  [/^takut$/, {mata: 'lebar', mulut: 'kaget', alis: .62, alisMiring: -.6, pipi: .1, keringat: .85, getar: .75, airmata: .15}],
  [/^curiga$/, {mata: 'sendu', mulut: 'kecil', alis: .2, alisMiring: .35, pipi: .15, keringat: .1}],
  [/^(jaga)$/, {mata: 'buka', mulut: 'datar', alis: .28, alisMiring: .3, pipi: .18}],
  [/^penasaran$/, {mata: 'lebar', mulut: 'kecil', alis: .55, alisMiring: -.2, pipi: .25, kilau: .25}],
  [/^nangis$/, {mata: 'sendu', mulut: 'sedih', alis: -.4, alisMiring: -.95, pipi: .22, airmata: 1, getar: .2}],
  [/^(sedih|murung|kecewa)$/, {mata: 'sendu', mulut: 'sedih', alis: -.35, alisMiring: -.85, pipi: .2, airmata: .82}],
  [/^rindu$/, {mata: 'sendu', mulut: 'sedih', alis: -.28, alisMiring: -.75, pipi: .28, airmata: .7, hati: .3}],
  [/^menyesal$/, {mata: 'sendu', mulut: 'sedih', alis: -.42, alisMiring: -.6, pipi: .25, airmata: .65, keringat: .25}],
  [/^(melamun|bengong)$/, {mata: 'sendu', mulut: 'datar', alis: -.1, pipi: .15, kilau: 0}],
  [/^bosan$/, {mata: 'sendu', mulut: 'kecil', alis: -.2, alisMiring: -.18, pipi: .12, kilau: 0}],
  [/^cuek$/, {mata: 'sendu', mulut: 'datar', alis: .12, alisMiring: .25, pipi: .1, kilau: 0}],
  [/^bingung$/, {mata: 'sendu', mulut: 'kecil', alis: .15, alisMiring: -.45, pipi: .2, keringat: .45, getar: .1}],
  [/^pusing$/, {mata: 'sendu', mulut: 'kecil', alis: .25, alisMiring: -.7, pipi: .22, keringat: .7, getar: .25}],
  [/^canggung$/, {mata: 'sendu', mulut: 'kecil', alis: -.15, alisMiring: -.35, pipi: .75, keringat: .35, getar: .15}],
  [/^(marah|kesal|cemburu|menolak)$/, {mata: 'tajam', mulut: 'marah', alis: -.25, alisMiring: 1, pipi: .15, marah: .88, getar: .22}],
  [/^ngambek$/, {mata: 'tajam', mulut: 'pout', alis: -.22, alisMiring: .55, pipi: .65, marah: .4, getar: .15}],
  [/^jijik$/, {mata: 'sendu', mulut: 'kecil', alis: -.15, alisMiring: .6, pipi: .1, marah: .45, getar: .25}],
  [/^merajuk$/, {mata: 'sendu', mulut: 'pout', alis: -.35, alisMiring: -.55, pipi: .65, keringat: .1, getar: .1}],
  [/^kedinginan$/, {mata: 'sendu', mulut: 'kecil', alis: -.35, alisMiring: -.2, pipi: .35, dingin: 1, getar: .45}],
  [/^kegerahan$/, {mata: 'sendu', mulut: 'buka', alis: -.25, alisMiring: -.15, pipi: .9, panas: 1, keringat: .9, getar: .1}],
  [/^berdoa$/, {mata: 'tidur', mulut: 'senyum', alis: -.05, pipi: .3, kilau: .15}],
  [/^hormat$/, {mata: 'buka', mulut: 'senyum', alis: .25, pipi: .28, kilau: .2}],
  [/^tunduk$/, {mata: 'sendu', mulut: 'kecil', alis: -.2, pipi: .25}],
  [/^setuju$/, {mata: 'senyum', mulut: 'senyum', alis: .15, pipi: .4}],
  [/^lihat$/, {mata: 'buka', mulut: 'kecil', alis: .25, alisMiring: -.15, pipi: .2, kilau: .2}],
  [/^lirik$/, {mata: 'sendu', mulut: 'kecil', alis: .18, alisMiring: .35, pipi: .25, kilau: .05}],
  [/^berbisik$/, {mata: 'buka', mulut: 'kecil', alis: .15, alisMiring: -.05, pipi: .36, getar: .05}],
  [/^kedipgoda$/, {mata: 'senyum', mulut: 'senyum', alis: .3, alisMiring: .15, pipi: .55, kilau: .35}],
  [/^jahil$/, {mata: 'buka', mulut: 'senyum', alis: .4, alisMiring: .28, pipi: .52, kilau: .5}],
  [/^kedip$/, {mata: 'tidur', mulut: 'senyum', alis: .05, pipi: .3}],
  [/^mikir$/, {mata: 'buka', mulut: 'kecil', alis: .15, alisMiring: -.25, pipi: .25, keringat: .1}],
  [/^makan$/, {mata: 'senyum', mulut: 'buka', alis: .22, pipi: .48, kilau: .28}],
  [/^lapar$/, {mata: 'sendu', mulut: 'buka', alis: -.18, alisMiring: -.35, pipi: .18, keringat: .3}],
  [/^(menunjuk)$/, {mata: 'buka', mulut: 'senyum', alis: .25, pipi: .35, kilau: .25}],
  [/^(bicara|berbicara)$/, {mata: 'senyum', mulut: 'buka', alis: .25, pipi: .55, kilau: .3}],
];
function ekspresiDari(mood) {
  mood = SERUPA[mood] || mood;
  for (const [pola, patch] of EKSPRESI_POLA) if (pola.test(mood)) return {...EKSPRESI_DASAR, ...patch};
  return {...EKSPRESI_DASAR, alis: .14, pipi: .42, kilau: .12};
}

// Rig lengan/tangan ber-IK dalam koordinat potret dasar 1024x1536. Target
// adalah pergelangan; tangan dilanjutkan searah lengan bawah.
const BAHU = {l: {x: 170, y: 930}, r: {x: 854, y: 930}};
const LENGAN_1 = 235, LENGAN_2 = 225;
function poseTangan(v, jam) {
  const tidur = v.mood === 'tidur' || v.status === 'tidur';
  const beku = v.tenang || tidur;
  const t = beku ? 0 : jam;
  const ayun = (periode, fase = 0) => beku ? 0 : Math.sin(t * TAU / (periode / 1000) + fase);
  const pose = tidur ? 'tidur' : v.gestur;
  const bikin = (x, y, buka = .85, tunjuk = 0, putar = 0) => ({x, y, buka: batas(buka, 0, 1), tunjuk, putar});
  const diam = (sisi) => bikin(sisi < 0 ? 218 + 7 * ayun(5200, .4) : 806 - 7 * ayun(5200, 1.9),
    1322 + 6 * ayun(3900, sisi < 0 ? 1.2 : 2.7), .82);
  let L = diam(-1), R = diam(1);
  if (pose === 'lambai') {
    R = bikin(838 + 44 * ayun(720), 566 + 12 * ayun(1440, .6), .96, 0, .18 * ayun(720, .4));
    L = diam(-1);
  } else if (pose === 'tepuk') {
    const k = .5 + .5 * ayun(430), sep = 30 + 26 * k, naik = 18 * k;
    L = bikin(512 - sep, 1012 - naik, .98);
    R = bikin(512 + sep, 1012 - naik, .98);
  } else if (pose === 'tari') {
    L = bikin(318 + 64 * ayun(1300), 770 + 42 * ayun(1300, Math.PI / 2), 1);
    R = bikin(706 - 64 * ayun(1300), 770 - 42 * ayun(1300, Math.PI / 2), 1);
  } else if (pose === 'bicara') {
    L = bikin(398 + 30 * ayun(920, .2) + 18 * v.mulut, 1034 + 18 * ayun(1900, .7), .94, 0, -.08);
    R = bikin(626 - 30 * ayun(920, .2) - 18 * v.mulut, 1018 + 20 * ayun(2100, .1), .94, 0, .08);
  } else if (pose === 'buka') {
    L = bikin(-150 + 10 * ayun(2800), 930 + 18 * ayun(3600, .4), 1);
    R = bikin(1174 - 10 * ayun(2800, .9), 930 + 18 * ayun(3600, 1.3), 1);
  } else if (pose === 'hati') {
    const detak = beku ? .5 : Math.pow(.5 + .5 * Math.sin(t * TAU / 1.15), 2);
    L = bikin(486 - 12 * detak, 984 - 14 * detak, .18);
    R = bikin(538 + 12 * detak, 984 - 14 * detak, .18);
  } else if (pose === 'hormat') {
    R = bikin(700 + 4 * ayun(2200), 500 + 5 * ayun(1700, .4), .72, 0, -.12);
    L = diam(-1);
  } else if (pose === 'tunjuk') {
    R = bikin(968 + 10 * ayun(1500), 688 + 8 * ayun(2200, .4), .35, 1, -.1);
    L = diam(-1);
  } else if (pose === 'pikir') {
    R = bikin(606 + 5 * ayun(2500), 760 + 7 * ayun(2100, .5), .3);
    L = diam(-1);
  } else if (pose === 'dengar') {
    R = bikin(760 + 5 * ayun(2300), 522 + 6 * ayun(1900, .3), .55, 0, -.08);
    L = diam(-1);
  } else if (pose === 'tutupmuka') {
    L = bikin(452 + 5 * ayun(1500), 552 + 6 * ayun(1700, .4), .62, 0, .05);
    R = bikin(626 - 5 * ayun(1500, .8), 540 + 6 * ayun(1700, 1.1), .62, 0, -.05);
  } else if (pose === 'mohon') {
    L = bikin(486 + 4 * ayun(1500), 904 + 6 * ayun(1050, .5), .16);
    R = bikin(538 - 4 * ayun(1500), 904 - 6 * ayun(1050, .5), .16);
  } else if (pose === 'tunduk') {
    L = bikin(238 + 4 * ayun(4800), 1335 + 4 * ayun(3900), .75);
    R = bikin(786 - 4 * ayun(4800, .7), 1335 + 4 * ayun(3900, .8), .75);
  } else if (pose === 'doa') {
    L = bikin(486 + 2 * ayun(3800), 916 + 4 * ayun(3600, .2), .14);
    R = bikin(538 - 2 * ayun(3800), 916 - 4 * ayun(3600, .2), .14);
  } else if (pose === 'tidur') {
    L = bikin(232, 1320, .8);
    R = bikin(792, 1320, .8);
  } else if (/^(sayang|peluk|cium|manja|genit|terharu)$/.test(v.mood)) {
    L.x += 22; L.y -= 80; R.x -= 22; R.y -= 80; L.buka = .92; R.buka = .92;
  } else if (/^(marah|kesal|ngambek|cemburu)$/.test(v.mood)) {
    L.x += 14; R.x -= 14; L.buka = .22; R.buka = .22;
  } else if (v.mood === 'kedinginan') {
    L.x += 28 + 4 * ayun(190); R.x -= 28 + 4 * ayun(190, Math.PI);
    L.y -= 50; R.y -= 50; L.buka = .35; R.buka = .35;
  } else if (/^(takut|panik|gugup|canggung|malu)$/.test(v.mood)) {
    L.x += 12 + 3 * ayun(140); R.x -= 12 + 3 * ayun(140, 1.1);
    L.y -= 26; R.y -= 26; L.buka = .5; R.buka = .5;
  } else if (/^(semangat|menari|menang)$/.test(v.mood)) {
    L.y -= 30; R.y -= 30; L.buka = .95; R.buka = .95;
  }
  return {pose, l: L, r: R};
}

export function potretDari(sumber = {}) {
  const v = normal(sumber);
  const {warna, gelap} = ronaMood(v.mood);
  const tidur = v.mood === 'tidur' || v.status === 'tidur';
  let kedip = 0;
  if (tidur || v.mood === 'kedip' || v.mood === 'kedipgoda') kedip = 1;
  else if (!v.tenang) kedip = kedipPada(v.t);
  const buka = v.status === 'berbicara' ? batas((v.mulut - .04) / .4, 0, 1) : 0;
  const jam = v.tenang ? 0 : v.t / 1000;
  const gerak = v.tenang ? {napas: 0, geser: 0, angguk: 0, miring: 0} : gerakIdle(jam, v.status, v.gestur, tidur);
  const pandang = v.tenang ? {x: 0, y: 0} : pandangIdle(jam, v.status, tidur);
  const kuat = batas(Math.hypot(v.ex, v.ey) / .65, 0, 1);
  const sisa = 1 - .58 * kuat;
  const pandangX = batas(pandang.x * sisa + v.ex * .9, -.9, .9);
  const pandangY = batas(pandang.y * sisa + v.ey * .9, -.6, .6);
  const ayun = v.tenang ? 0 : tidur ? .35 : v.gestur === 'tari' ? 1.8 : 1;
  const turun = v.tenang ? 0 : (v.gestur === 'tunduk' || v.mood === 'tunduk' || v.mood === 'berdoa' ? .014 : tidur ? .008 : 0);
  const fokus = v.gestur === 'hati' || v.gestur === 'buka' ? 1 : 0;
  const ekspresi = ekspresiDari(v.mood);
  const tutupMata = ekspresi.mata === 'tidur' ? 1 : ekspresi.mata === 'senyum' ? .92 : 0;
  const lengan = poseTangan(v, jam);
  return {
    mood: v.mood, status: v.status, t: v.t, ex: v.ex, ey: v.ey, mulut: v.mulut, gestur: v.gestur,
    tenang: v.tenang, tidur, kedip, tutupMata, buka, ayun, turun, fokus, warna, gelap,
    ekspresi, lengan, getar: ekspresi.getar,
    pandangX, pandangY, napas: gerak.napas, geser: gerak.geser, angguk: gerak.angguk, miring: gerak.miring,
  };
}

function latar(g, w, h, d, tenang) {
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
    g.fillStyle = bk; g.beginPath(); g.arc(bx, by, r, 0, 7); g.fill();
  }
  for (let i = 0; i < 18; i++) {
    const x = w * ((i * .379 + .07) % 1) + (tenang ? 0 : Math.sin(d * .3 + i) * w * .01);
    const dasar = h * ((i * .617 + .11) % 1);
    const y = ((dasar - (tenang ? 0 : d * .007 * (1 + i % 3))) % h + h) % h;
    g.globalAlpha = .09 + (i % 4) * .035;
    g.fillStyle = i % 2 ? '#ffd9c8' : '#ff9fae';
    g.beginPath(); g.arc(x, y, 1.2 + (i % 5) * .7, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
}

// gelapkan tepi agar potret menyatu dengan latar panggung
function tepi(g, w, h) {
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

function lencana(g, w, h) {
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
  g.fillStyle = '#e85a72'; g.beginPath(); g.arc(tx, ty, base * .18, 0, 7); g.fill();
  g.fillStyle = '#ffe9ec'; g.font = `600 ${base}px "Segoe UI",sans-serif`;
  g.fillText(LABEL_AI, tx + base * .5, ty + base * .02);
  g.fillStyle = 'rgba(255,225,230,.72)'; g.font = `${Math.max(10, base * .78)}px "Segoe UI",sans-serif`;
  g.fillText(LABEL_UJI, x + base * 1.05, y + ph * .72);
  g.restore();
}

function statusTeks(g, status, w, h) {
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

function titik(K, x, y) {
  return [K.x0 + x * K.sx, K.y0 + y * K.sy];
}

function jalurHati(g, cx, cy, r) {
  g.beginPath();
  g.moveTo(cx, cy + r * .9);
  g.bezierCurveTo(cx - r * 1.25, cy + r * .05, cx - r * .95, cy - r * .95, cx - r * .35, cy - r * .55);
  g.bezierCurveTo(cx - r * .08, cy - r * .38, cx, cy - r * .12, cx, cy - r * .05);
  g.bezierCurveTo(cx, cy - r * .12, cx + r * .08, cy - r * .38, cx + r * .35, cy - r * .55);
  g.bezierCurveTo(cx + r * .95, cy - r * .95, cx + r * 1.25, cy + r * .05, cx, cy + r * .9);
  g.closePath();
}

function gambarWajah(g, d, K, waktu) {
  const e = d.ekspresi;
  const sx = K.sx, sy = K.sy;
  g.save();
  // alis: angkat/turun dan miring marah/sedih
  if (Math.abs(e.alis) > .16 || Math.abs(e.alisMiring) > .12) {
    const angkat = -e.alis * 15, miring = e.alisMiring * 12;
    const alis = [
      [[392, 474], [436, 462], [482, 474]],
      [[654, 440], [614, 428], [576, 442]],
    ];
    for (const [luar, tengah, dalam] of alis) {
      const a = titik(K, luar[0], luar[1] + angkat * .72 - miring * .45);
      const b = titik(K, tengah[0], tengah[1] + angkat + miring * .25);
      const c = titik(K, dalam[0], dalam[1] + angkat + miring);
      g.strokeStyle = 'rgba(104,56,42,.76)';
      g.lineWidth = 7.5 * sx;
      g.lineCap = 'round';
      g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(b[0], b[1], c[0], c[1]); g.stroke();
    }
  }
  // pipi merona
  if (e.pipi > .08) {
    for (const [cx0, cy0] of [[392, 608], [694, 590]]) {
      const [cx, cy] = titik(K, cx0, cy0);
      const rx = 84 * sx, ry = 46 * sy;
      const grad = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rx, ry));
      grad.addColorStop(0, `rgba(255,112,134,${.33 * e.pipi})`);
      grad.addColorStop(.55, `rgba(255,126,146,${.15 * e.pipi})`);
      grad.addColorStop(1, 'rgba(255,126,146,0)');
      g.fillStyle = grad;
      g.beginPath(); g.ellipse(cx, cy, rx * 1.15, ry * 1.2, 0, 0, TAU); g.fill();
      if (e.pipi > .62) {
        g.strokeStyle = `rgba(224,86,108,${.24 * e.pipi})`;
        g.lineWidth = 3 * sx; g.lineCap = 'round';
        for (let i = -1; i <= 1; i++) {
          const lx = cx + i * 17 * sx, ly = cy + 4 * sy;
          g.beginPath(); g.moveTo(lx - 8 * sx, ly + 7 * sy); g.lineTo(lx + 5 * sx, ly - 7 * sy); g.stroke();
        }
      }
    }
  }
  // sorot mata lebar / tatapan tajam
  if (e.mata === 'lebar') {
    g.fillStyle = 'rgba(255,255,255,.82)';
    for (const [ex0, ey0, r0] of [[428, 522, 10], [602, 474, 10.5]]) {
      const [ex, ey] = titik(K, ex0, ey0);
      g.beginPath(); g.arc(ex, ey, r0 * sx, 0, TAU); g.fill();
      g.beginPath(); g.arc(ex + 12 * sx, ey + 10 * sy, r0 * .42 * sx, 0, TAU); g.fill();
    }
  } else if (e.mata === 'tajam') {
    g.strokeStyle = 'rgba(74,32,32,.34)';
    g.lineWidth = 5 * sx; g.lineCap = 'round';
    for (const [ax, ay, bx, by] of [[392, 496, 476, 510], [584, 502, 670, 486]]) {
      const [x1, y1] = titik(K, ax, ay), [x2, y2] = titik(K, bx, by);
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    }
  }
  // air mata
  if (e.airmata > .02) {
    const jumlah = e.airmata > .55 ? 2 : 1;
    for (const [sisi, ex0, ey0] of [[0, 425, 565], [1, 632, 550]]) {
      for (let i = 0; i < jumlah; i++) {
        const fase = ((waktu * (.2 + .06 * i) + i * .37 + sisi * .19) % 1 + 1) % 1;
        const alfa = e.airmata * Math.sin(fase * Math.PI) * .78;
        if (alfa < .02) continue;
        const [tx, ty] = titik(K, ex0 + (sisi ? 1 : -1) * i * 16, ey0 + fase * 48);
        const r = (11 + i * 2) * sx;
        g.fillStyle = `rgba(196,228,255,${alfa})`;
        g.beginPath();
        g.moveTo(tx, ty - r * 1.25);
        g.quadraticCurveTo(tx + r * .95, ty + r * .1, tx, ty + r * .85);
        g.quadraticCurveTo(tx - r * .95, ty + r * .1, tx, ty - r * 1.25);
        g.fill();
        g.fillStyle = `rgba(255,255,255,${alfa * .8})`;
        g.beginPath(); g.arc(tx - r * .28, ty, r * .26, 0, TAU); g.fill();
      }
    }
  }
  // keringat
  if (e.keringat > .02) {
    const fase = ((waktu * .14) % 1 + 1) % 1;
    const [kx, ky] = titik(K, 718, 448 + fase * 42);
    const r = 14 * sx;
    g.fillStyle = `rgba(185,224,255,${.8 * e.keringat})`;
    g.beginPath();
    g.moveTo(kx, ky - r * 1.3);
    g.quadraticCurveTo(kx + r, ky, kx, ky + r * .8);
    g.quadraticCurveTo(kx - r, ky, kx, ky - r * 1.3);
    g.fill();
    g.fillStyle = `rgba(255,255,255,${.7 * e.keringat})`;
    g.beginPath(); g.arc(kx - r * .3, ky, r * .26, 0, TAU); g.fill();
  }
  // tanda marah
  if (e.marah > .02) {
    const [mx, my] = titik(K, 718, 420);
    const r = (25 + 2 * Math.sin(waktu * 6)) * sx;
    g.strokeStyle = `rgba(238,58,70,${.82 * e.marah})`;
    g.lineWidth = 6 * sx; g.lineCap = 'round';
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const cx0 = mx + dx * r * .36, cy0 = my + dy * r * .36;
      g.beginPath(); g.arc(cx0, cy0, r * .34, Math.atan2(-dy, -dx) - .7, Math.atan2(-dy, -dx) + .7); g.stroke();
    }
    const glow = g.createRadialGradient(mx, my, 0, mx, my, r * 2.4);
    glow.addColorStop(0, `rgba(255,70,80,${.12 * e.marah})`);
    glow.addColorStop(1, 'rgba(255,70,80,0)');
    g.fillStyle = glow;
    g.beginPath(); g.arc(mx, my, r * 2.4, 0, TAU); g.fill();
  }
  // uap dingin dan gelombang panas
  if (e.dingin > .02) {
    for (let i = 0; i < 4; i++) {
      const fase = ((waktu * .22 + i * .27) % 1 + 1) % 1;
      const alfa = Math.sin(fase * Math.PI) * e.dingin * .28;
      if (alfa < .015) continue;
      const [bx, by] = titik(K, 588 + fase * 128, 706 - fase * 58 - i * 8);
      g.fillStyle = `rgba(214,238,255,${alfa})`;
      g.beginPath(); g.arc(bx, by, (19 + i * 6) * sx, 0, TAU); g.fill();
    }
  }
  if (e.panas > .02) {
    g.strokeStyle = `rgba(255,184,128,${.32 * e.panas})`;
    g.lineWidth = 6 * sx; g.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const [x0, y0] = titik(K, [240, 286, 758, 804][i], 470 - (i % 2) * 42);
      const gelen = Math.sin(waktu * 2.2 + i * 1.4) * 11 * sx;
      g.beginPath();
      g.moveTo(x0, y0);
      g.quadraticCurveTo(x0 + 17 * sx + gelen, y0 - 35 * sy, x0 - 6 * sx, y0 - 70 * sy);
      g.quadraticCurveTo(x0 - 20 * sx + gelen, y0 - 100 * sy, x0 + 8 * sx, y0 - 132 * sy);
      g.stroke();
    }
  }
  // kilau dan hati mengapung
  if (e.kilau > .02) {
    for (const [i, [x0, y0, r0]] of [[300, 360, 20], [782, 392, 24], [742, 532, 15], [330, 520, 14], [560, 250, 17]].entries()) {
      const kedip = .5 + .5 * Math.sin(waktu * 2.6 + i * 1.9);
      const alfa = e.kilau * kedip * .72;
      if (alfa < .02) continue;
      const [cx, cy] = titik(K, x0, y0);
      const r = r0 * sx * (.8 + .3 * kedip);
      g.fillStyle = `rgba(255,238,196,${alfa})`;
      g.beginPath();
      for (let j = 0; j < 8; j++) {
        const sudut = j * Math.PI / 4, rr = j % 2 ? r * .22 : r;
        const px = cx + Math.cos(sudut) * rr, py = cy + Math.sin(sudut) * rr;
        if (j === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.closePath(); g.fill();
    }
  }
  if (e.hati > .02) {
    for (let i = 0; i < 5; i++) {
      const fase = ((waktu * .42 * (.7 + i * .1) + i * .24) % 1 + 1) % 1;
      const alfa = e.hati * Math.sin(fase * Math.PI) * .78;
      if (alfa < .02) continue;
      const x0 = 300 + i * 82 + Math.sin(waktu * 1.3 + i) * 18;
      const y0 = 1060 - fase * 360;
      const [hx, hy] = titik(K, x0, y0);
      g.fillStyle = `rgba(240,86,112,${alfa})`;
      jalurHati(g, hx, hy, (12.5 + i * 2.4) * sx * (.8 + .35 * fase));
      g.fill();
    }
  }
  g.restore();
}

function gambarMulut(g, d, K) {
  const e = d.ekspresi;
  if (e.mulut === 'senyum') return;
  const sx = K.sx, sy = K.sy;
  const [mx, my] = titik(K, 548, 675);
  g.save();
  // tutup bibir senyum dasar dengan warna kulit lembut sebelum menggambar bentuk lain
  const grad = g.createRadialGradient(mx, my, 0, mx, my, 86 * sx);
  grad.addColorStop(0, 'rgba(243,199,182,.96)');
  grad.addColorStop(.72, 'rgba(240,194,176,.88)');
  grad.addColorStop(1, 'rgba(240,194,176,0)');
  g.fillStyle = grad;
  g.beginPath(); g.ellipse(mx, my, 88 * sx, 48 * sy, 0, 0, TAU); g.fill();

  if (e.mulut === 'kaget') {
    g.fillStyle = 'rgba(92,30,38,.92)';
    g.beginPath(); g.ellipse(mx, my + 4 * sy, 23 * sx, 31 * sy, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(214,104,120,.6)';
    g.beginPath(); g.ellipse(mx, my + 19 * sy, 13 * sx, 10 * sy, 0, 0, TAU); g.fill();
    g.strokeStyle = '#c95f70'; g.lineWidth = 6 * sx;
    g.beginPath(); g.ellipse(mx, my + 4 * sy, 23 * sx, 31 * sy, 0, 0, TAU); g.stroke();
  } else if (e.mulut === 'buka') {
    g.fillStyle = 'rgba(94,32,40,.92)';
    g.beginPath(); g.ellipse(mx, my + 6 * sy, 43 * sx, 26 * sy, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,248,240,.95)';
    g.beginPath(); g.ellipse(mx, my - 4 * sy, 30 * sx, 9 * sy, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(222,112,128,.68)';
    g.beginPath(); g.ellipse(mx, my + 19 * sy, 20 * sx, 8 * sy, 0, 0, TAU); g.fill();
    g.strokeStyle = '#cf6274'; g.lineWidth = 7 * sx;
    g.beginPath(); g.ellipse(mx, my + 6 * sy, 43 * sx, 26 * sy, 0, 0, TAU); g.stroke();
  } else if (e.mulut === 'sedih') {
    g.strokeStyle = '#bd5c6b'; g.lineWidth = 7 * sx; g.lineCap = 'round';
    g.beginPath();
    g.moveTo(mx - 46 * sx, my + 15 * sy);
    g.quadraticCurveTo(mx, my - 14 * sy, mx + 46 * sx, my + 15 * sy);
    g.stroke();
    g.strokeStyle = 'rgba(120,45,55,.38)'; g.lineWidth = 3 * sx;
    g.beginPath();
    g.moveTo(mx - 28 * sx, my + 26 * sy);
    g.quadraticCurveTo(mx, my + 8 * sy, mx + 28 * sx, my + 26 * sy);
    g.stroke();
  } else if (e.mulut === 'marah') {
    g.fillStyle = 'rgba(80,25,32,.95)';
    g.beginPath(); g.ellipse(mx, my + 2 * sy, 45 * sx, 17 * sy, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,246,238,.95)';
    g.beginPath(); g.ellipse(mx, my - 1 * sy, 38 * sx, 8 * sy, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(70,22,28,.65)'; g.lineWidth = 2.5 * sx;
    for (const f of [-.5, -.17, .17, .5]) {
      g.beginPath(); g.moveTo(mx + f * 38 * sx, my - 7 * sy); g.lineTo(mx + f * 38 * sx, my + 5 * sy); g.stroke();
    }
    g.strokeStyle = '#b84e5e'; g.lineWidth = 6 * sx;
    g.beginPath(); g.ellipse(mx, my + 2 * sy, 45 * sx, 17 * sy, 0, 0, TAU); g.stroke();
  } else if (e.mulut === 'pout') {
    g.fillStyle = '#d9687b';
    g.beginPath(); g.ellipse(mx, my + 2 * sy, 21 * sx, 13 * sy, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(130,40,52,.55)';
    g.beginPath(); g.ellipse(mx, my + 2 * sy, 10 * sx, 5 * sy, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,224,228,.55)';
    g.beginPath(); g.ellipse(mx - 7 * sx, my - 3 * sy, 6 * sx, 3 * sy, 0, 0, TAU); g.fill();
  } else if (e.mulut === 'kecil') {
    g.fillStyle = 'rgba(156,72,84,.78)';
    g.beginPath(); g.ellipse(mx, my + 2 * sy, 13 * sx, 5 * sy, 0, 0, TAU); g.fill();
  } else {
    g.strokeStyle = '#b25a68'; g.lineWidth = 6 * sx; g.lineCap = 'round';
    g.beginPath(); g.moveTo(mx - 30 * sx, my); g.quadraticCurveTo(mx, my - 4 * sy, mx + 30 * sx, my); g.stroke();
  }
  g.restore();
}

function sikuUntuk(sisi, target) {
  const S = sisi < 0 ? BAHU.l : BAHU.r;
  let dx = target.x - S.x, dy = target.y - S.y;
  let d = Math.hypot(dx, dy);
  const maks = LENGAN_1 + LENGAN_2 - 8, min = Math.abs(LENGAN_1 - LENGAN_2) + 8;
  if (d > maks) { dx *= maks / d; dy *= maks / d; d = maks; }
  if (d < min) { const k = min / Math.max(1e-6, d); dx *= k; dy *= k; d = min; }
  const a = (LENGAN_1 * LENGAN_1 - LENGAN_2 * LENGAN_2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, LENGAN_1 * LENGAN_1 - a * a));
  const ux = dx / d, uy = dy / d;
  const ex1 = S.x + a * ux - h * uy, ey1 = S.y + a * uy + h * ux;
  const ex2 = S.x + a * ux + h * uy, ey2 = S.y + a * uy - h * ux;
  const pilih = sisi < 0 ? (ex1 <= ex2 ? [ex1, ey1] : [ex2, ey2]) : (ex1 >= ex2 ? [ex1, ey1] : [ex2, ey2]);
  return {sx: S.x, sy: S.y, ex: pilih[0], ey: pilih[1], wx: S.x + dx, wy: S.y + dy};
}

function gambarLengan(g, sisi, target, K, d) {
  const ik = sikuUntuk(sisi, target);
  const [Sx, Sy] = titik(K, ik.sx, ik.sy);
  const [Ex, Ey] = titik(K, ik.ex, ik.ey);
  const [Wx, Wy] = titik(K, ik.wx, ik.wy);
  const s = (K.sx + K.sy) / 2;
  const ang = Math.atan2(Wy - Ey, Wx - Ex);
  const sepanjang = (x0, y0, x1, y1, t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
  const ruas = (x0, y0, x1, y1, t0, t1, warna, tebal) => {
    const a = sepanjang(x0, y0, x1, y1, t0), b = sepanjang(x0, y0, x1, y1, t1);
    g.strokeStyle = warna; g.lineWidth = tebal * s;
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
  };
  g.save();
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.shadowColor = 'rgba(16,4,8,.34)'; g.shadowBlur = 14 * s; g.shadowOffsetY = 5 * s;

  // lengan berkulit dengan bayangan lembut
  ruas(Ex, Ey, Wx, Wy, 0, 1, '#dda48e', 39);
  ruas(Ex, Ey, Wx, Wy, 0, 1, '#f2c7b4', 27);
  ruas(Sx, Sy, Ex, Ey, 0, 1, '#dda48e', 43);
  ruas(Sx, Sy, Ex, Ey, 0, 1, '#f1c5b1', 31);

  // lengan balon hitam: bahu sedikit menggembung lalu menyempit ke pita marun
  const pPuff = sepanjang(Sx, Sy, Ex, Ey, .30);
  const pSleeve = sepanjang(Sx, Sy, Ex, Ey, .63);
  g.strokeStyle = '#171013';
  g.lineWidth = 94 * s;
  g.beginPath(); g.moveTo(Sx, Sy); g.lineTo(pPuff[0], pPuff[1]); g.stroke();
  g.lineWidth = 80 * s;
  const pMulai = sepanjang(Sx, Sy, Ex, Ey, .24);
  g.beginPath(); g.moveTo(pMulai[0], pMulai[1]); g.lineTo(pSleeve[0], pSleeve[1]); g.stroke();
  g.strokeStyle = 'rgba(102,74,92,.30)'; g.lineWidth = 15 * s;
  g.beginPath(); g.moveTo(Sx, Sy); g.lineTo(sepanjang(Sx, Sy, Ex, Ey, .34)[0], sepanjang(Sx, Sy, Ex, Ey, .34)[1]); g.stroke();
  // pita lengan dengan ujung datar supaya tidak membentuk bola
  g.lineCap = 'butt';
  ruas(Sx, Sy, Ex, Ey, .535, .635, '#711a29', 86);
  ruas(Sx, Sy, Ex, Ey, .625, .642, 'rgba(255,216,222,.26)', 88);
  g.lineCap = 'round';

  // manset pergelangan hitam-merah
  g.lineCap = 'butt';
  ruas(Ex, Ey, Wx, Wy, .845, 1, '#191014', 44);
  ruas(Ex, Ey, Wx, Wy, .845, .92, '#7a1f2d', 46);
  ruas(Ex, Ey, Wx, Wy, .912, .928, 'rgba(255,214,220,.24)', 46);
  g.lineCap = 'round';

  // telapak tangan
  const ha = ang + (target.putar || 0);
  const pcx = Wx + Math.cos(ha) * 34 * s, pcy = Wy + Math.sin(ha) * 34 * s;
  const palmBaseX = ik.wx + Math.cos(ha) * 34, palmBaseY = ik.wy + Math.sin(ha) * 34;
  const [palmKx, palmKy] = titik(K, palmBaseX, palmBaseY);
  g.fillStyle = '#f0c2ad'; g.strokeStyle = 'rgba(184,112,100,.55)'; g.lineWidth = 2.5 * s;
  g.beginPath(); g.ellipse(pcx, pcy, 33 * s, 27 * s, ha, 0, TAU); g.fill(); g.stroke();

  // jari-jari lembut, tidak terlalu terbuka
  const buka = batas(target.buka, 0, 1);
  const tunjuk = !!target.tunjuk;
  const fbx = Wx + Math.cos(ha) * 50 * s, fby = Wy + Math.sin(ha) * 50 * s;
  const perpX = -Math.sin(ha), perpY = Math.cos(ha);
  const offset = [-16, -5.4, 5.4, 16];
  const panjang = [34, 44, 41, 31];
  for (let i = 0; i < 4; i++) {
    const off = offset[i] * (.78 + .22 * buka) * s;
    const bx = fbx + perpX * off, by = fby + perpY * off;
    const fa = ha + ((i - 1.5) * .075 * buka) + (tunjuk && i !== 1 ? (i - 1.5) * -.06 : 0);
    const len = (tunjuk ? (i === 1 ? 68 : 15) : panjang[i] * (.35 + .65 * buka)) * s;
    const tx2 = bx + Math.cos(fa) * len, ty2 = by + Math.sin(fa) * len;
    g.strokeStyle = 'rgba(184,112,100,.6)'; g.lineWidth = 16 * s;
    g.beginPath(); g.moveTo(bx, by); g.lineTo(tx2, ty2); g.stroke();
    g.strokeStyle = '#f1c6b2'; g.lineWidth = 12 * s;
    g.beginPath(); g.moveTo(bx, by); g.lineTo(tx2, ty2); g.stroke();
  }
  // ibu jari di sisi dalam
  const thumbSign = sisi < 0 ? 1 : -1;
  const tbx = Wx + Math.cos(ha) * 24 * s + perpX * thumbSign * 21 * s;
  const tby = Wy + Math.sin(ha) * 24 * s + perpY * thumbSign * 21 * s;
  const ta = ha + thumbSign * (buka > .25 ? .72 : .18);
  const tlen = (tunjuk ? 20 : 28 * (.55 + .45 * buka)) * s;
  const ttx = tbx + Math.cos(ta) * tlen, tty = tby + Math.sin(ta) * tlen;
  g.strokeStyle = 'rgba(184,112,100,.6)'; g.lineWidth = 18 * s;
  g.beginPath(); g.moveTo(tbx, tby); g.lineTo(ttx, tty); g.stroke();
  g.strokeStyle = '#f1c6b2'; g.lineWidth = 14 * s;
  g.beginPath(); g.moveTo(tbx, tby); g.lineTo(ttx, tty); g.stroke();
  g.restore();
  return {x: palmKx, y: palmKy};
}

function gambarHatiTangan(g, d, K, waktu) {
  if (d.lengan.pose !== 'hati') return;
  const s = (K.sx + K.sy) / 2;
  const detak = d.tenang ? .5 : Math.pow(.5 + .5 * Math.sin(waktu * TAU / 1.15), 2);
  const [cx, cy] = titik(K, 512, 948);
  const r = (31 + 6 * detak) * s;
  const glow = g.createRadialGradient(cx, cy, 0, cx, cy, r * 2.6);
  glow.addColorStop(0, `rgba(255,120,140,${.22 + .08 * detak})`);
  glow.addColorStop(1, 'rgba(255,120,140,0)');
  g.fillStyle = glow;
  g.beginPath(); g.arc(cx, cy, r * 2.6, 0, TAU); g.fill();
  g.fillStyle = `rgba(236,76,106,${.86 + .08 * detak})`;
  jalurHati(g, cx, cy - r * .1, r);
  g.fill();
  g.fillStyle = 'rgba(255,210,220,.72)';
  g.beginPath(); g.ellipse(cx - r * .42, cy - r * .42, r * .24, r * .14, -.5, 0, TAU); g.fill();
}

export function buatNyata(aset = {}) {
  if (!aset || !aset.buka) throw new Error('aset potret Nyata tidak lengkap');
  const imgBuka = aset.buka, imgKedip = aset.kedip || null, imgBicara = aset.bicara || null;
  const ukur = (im, b) => {
    const w = im?.naturalWidth || im?.width || 0, h = im?.naturalHeight || im?.height || 0;
    return w > 0 && h > 0 ? {w, h} : b;
  };
  const uk = ukur(imgBuka, UKURAN);
  let kotak = null, mati = false, reaksi = null;
  const sekarang = () => (typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now());

  function gambar(g, w, h, o = {}) {
    if (mati || !g) return;
    const d = potretDari(o);
    const tata = tataDari(o.tata);
    const lebar = Math.max(1, angka(w, 1)), tinggi = Math.max(1, angka(h, 1));
    const waktu = d.tenang ? 0 : d.t / 1000;
    latar(g, lebar, tinggi, waktu, d.tenang);

    const fit = (tinggi * 1.06) / uk.h * tata.skala;
    const pw = uk.w * fit, ph = uk.h * fit;
    const goyang = d.tenang ? 0 : d.geser * lebar * .0044;
    const napas = d.tenang ? 1 : 1 + d.napas * .0042;
    const ikutX = d.tenang ? 0 : d.pandangX * lebar * .013;
    const ikutY = d.tenang ? 0 : -d.pandangY * tinggi * .010;
    const bob = d.tenang ? 0 : d.angguk * tinggi * .0022 - d.buka * tinggi * .0022;
    const sudut = d.tenang ? 0 : d.miring + d.buka * .003 * Math.sin(waktu * 7.3);
    const cx = lebar * .5 + tata.x * lebar / 100 + goyang + ikutX;
    const cy = tinggi * .5 - tata.y * tinggi / 100 + bob + ikutY + d.turun * tinggi;
    const dw = pw * napas, dh = ph * napas;
    const kocokX = d.tenang ? 0 : Math.sin(d.t / 1000 * 43) * d.getar * 2.2 * dw / 1024;
    const kocokY = d.tenang ? 0 : Math.cos(d.t / 1000 * 51) * d.getar * 1.6 * dh / 1536;
    const x0 = cx - PUSAT_X * dw + kocokX, y0 = cy - dh / 2 + kocokY;
    const px = cx, py = cy + dh * .16;
    const K = {x0, y0, sx: dw / 1024, sy: dh / 1536};
    kotak = {x: x0, y: y0, w: dw, h: dh, px, py, sudut, tangan: null};

    let sentuh = null;
    if (reaksi) {
      const umurAsli = Math.max(0, (sekarang() - reaksi.mulai) / 1000);
      if (umurAsli > .9) reaksi = null;
      else {
        const umur = d.tenang ? 0 : umurAsli;
        sentuh = {sisi: reaksi.sisi, angkat: Math.exp(-umur * 2.6), goyang: Math.sin(umur * 16) * Math.exp(-umur * 1.8)};
      }
    }
    const denganSentuh = (pose, sisi) => {
      if (!sentuh || sentuh.sisi !== sisi) return pose;
      return {...pose,
        x: pose.x + 14 * sentuh.goyang,
        y: pose.y - 46 * sentuh.angkat,
        buka: batas(Math.max(pose.buka, .62 + .3 * sentuh.angkat), 0, 1),
        putar: (pose.putar || 0) + .18 * sentuh.goyang,
      };
    };

    g.save();
    if (sudut) { g.translate(px, py); g.rotate(sudut); g.translate(-px, -py); }
    g.drawImage(imgBuka, x0, y0, dw, dh);
    gambarWajah(g, d, K, waktu);
    const tutup = batas(Math.max(d.kedip, d.tutupMata), 0, 1);
    if (imgKedip && tutup > .01) {
      g.globalAlpha = tutup;
      g.drawImage(imgKedip, x0 + MATA.x * dw, y0 + MATA.y * dh, MATA.w * dw, MATA.h * dh);
      g.globalAlpha = 1;
    }
    const bersuara = !!(imgBicara && d.buka > .01);
    if (bersuara) {
      g.globalAlpha = batas(d.buka, 0, .92);
      g.drawImage(imgBicara, x0 + MULUT.x * dw, y0 + MULUT.y * dh, MULUT.w * dw, MULUT.h * dh);
      g.globalAlpha = 1;
    } else {
      gambarMulut(g, d, K);
    }
    const tanganKiri = gambarLengan(g, -1, denganSentuh(d.lengan.l, -1), K, d);
    const tanganKanan = gambarLengan(g, 1, denganSentuh(d.lengan.r, 1), K, d);
    kotak.tangan = {kiri: tanganKiri, kanan: tanganKanan, skala: (K.sx + K.sy) / 2};
    gambarHatiTangan(g, d, K, waktu);
    g.restore();

    tepi(g, lebar, tinggi);
    g.save();
    g.globalCompositeOperation = 'soft-light';
    g.fillStyle = d.warna; g.fillRect(0, 0, lebar, tinggi);
    g.restore();
    if (d.gelap > 0) { g.fillStyle = `rgba(4,5,12,${d.gelap})`; g.fillRect(0, 0, lebar, tinggi); }
    if (d.fokus) {
      const glow = g.createRadialGradient(lebar * .5, tinggi * .38, 8, lebar * .5, tinggi * .4, Math.max(lebar, tinggi) * .52);
      glow.addColorStop(0, 'rgba(255,150,150,.08)'); glow.addColorStop(1, 'rgba(255,150,150,0)');
      g.fillStyle = glow; g.fillRect(0, 0, lebar, tinggi);
    }
    lencana(g, lebar, tinggi);
    statusTeks(g, d.status, lebar, tinggi);
  }

  function kena(x, y) {
    if (mati || !kotak) return null;
    let ux = x, uy = y;
    if (kotak.sudut) {
      const c = Math.cos(kotak.sudut), s = Math.sin(kotak.sudut);
      const dx = x - kotak.px, dy = y - kotak.py;
      ux = kotak.px + dx * c + dy * s;
      uy = kotak.py - dx * s + dy * c;
    }
    if (kotak.tangan) {
      const {kiri, kanan, skala} = kotak.tangan;
      const jari = 66 * skala;
      const dk = Math.hypot(ux - kiri.x, uy - kiri.y);
      const dn = Math.hypot(ux - kanan.x, uy - kanan.y);
      if (dk <= jari || dn <= jari) return {zona: 'tangan', sisi: dk <= dn ? -1 : 1};
    }
    const u = (ux - kotak.x) / Math.max(1e-6, kotak.w), v = (uy - kotak.y) / Math.max(1e-6, kotak.h);
    if (u < .02 || u > .98 || v < .02 || v > .98) return null;
    if (v >= .53 && Math.abs(u - .54) < .46) return {zona: 'badan'};
    if (v >= .445 && v < .53 && Math.abs(u - PUSAT_X) < .2) return {zona: 'dagu'};
    if (v >= .355 && v < .445 && Math.abs(u - PUSAT_X) < .085) return {zona: 'hidung'};
    if (v >= .295 && v < .445 && Math.abs(u - PUSAT_X) < .21) return {zona: 'pipi'};
    if (v >= .03 && v < .295 && Math.abs(u - .53) < .34) return {zona: 'kepala'};
    return null;
  }

  return {
    nama: 'nyata',
    gambar, kena,
    pegang(hit) {
      if (mati) return;
      if (hit && (hit.zona === 'tangan' || typeof hit.sisi === 'number')) {
        reaksi = {sisi: hit.sisi < 0 ? -1 : 1, mulai: sekarang()};
      }
    },
    lepas() { reaksi = null; },
    hentikan() { mati = true; kotak = null; reaksi = null; },
  };
}

export async function muatNyata() {
  if (typeof document === 'undefined' || typeof Image === 'undefined') throw new Error('Mode Nyata butuh browser');
  const muat = src => new Promise((ok, gagal) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = () => gagal(new Error('aset potret Nyata gagal dimuat: ' + src));
    im.src = src;
  });
  const [buka, kedip, bicara] = await Promise.all([muat(ASET.buka), muat(ASET.kedip), muat(ASET.bicara)]);
  return buatNyata({buka, kedip, bicara});
}

export const ASET_NYATA = ASET;
