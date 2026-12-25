// Kontrak renderer Ringly. Renderer hanya menerima keadaan visual:
// ekspresi (mood), status giliran, tatapan, mulut, gestur, dan pengurangan gerak.
// Tidak ada akses ke memori, izin, atau percakapan di modul ini.

export const STATUS_VISUAL = Object.freeze(['tidur', 'siap', 'mendengarkan', 'berpikir', 'berbicara']);
export const GESTUR_VISUAL = Object.freeze(['diam', 'dengar', 'pikir', 'bicara', 'lambai', 'tepuk', 'hormat', 'tunduk',
  'doa', 'tunjuk', 'hati', 'buka', 'tari', 'tutupmuka', 'mohon']);
const GESTUR_MOOD = Object.freeze({
  sapa: 'lambai', hormat: 'hormat', berdoa: 'doa', tunduk: 'tunduk', menunjuk: 'tunjuk', menari: 'tari',
  menghibur: 'tepuk', genit: 'hati', merajuk: 'tutupmuka', kedinginan: 'tutupmuka', kegerahan: 'buka', berbisik: 'buka',
});

function gesturBawaan(status, mood) {
  if (status === 'berbicara') return 'bicara';
  if (status === 'berpikir') return 'pikir';
  if (status === 'mendengarkan') return 'dengar';
  if (status === 'siap') return GESTUR_MOOD[mood] || 'diam';
  return 'diam';
}

export function normalisasiVisual(sumber = {}) {
  const o = sumber || {};
  const mood = typeof o.mood === 'string' && o.mood ? o.mood : 'santai';
  const status = STATUS_VISUAL.includes(o.status) ? o.status : mood === 'tidur' ? 'tidur' : 'siap';
  const angka = (nilai, bawaan) => typeof nilai === 'number' && Number.isFinite(nilai) ? nilai : bawaan;
  const batas = (nilai, min, max) => Math.max(min, Math.min(max, nilai));
  const hasil = {
    mood,
    status,
    t: angka(o.t, 0),
    ex: batas(angka(o.ex, 0), -1, 1),
    ey: batas(angka(o.ey, 0), -1, 1),
    mulut: batas(angka(o.mulut, 0), 0, 1),
    gestur: GESTUR_VISUAL.includes(o.gestur) ? o.gestur : gesturBawaan(status, mood),
    tenang: !!o.tenang,
  };
  if (o.viseme && typeof o.viseme === 'object') {
    const v = o.viseme;
    hasil.viseme = {
      vokal: ['a', 'i', 'u', 'e', 'o'].includes(v.vokal) ? v.vokal : null,
      faktor: batas(angka(v.faktor, 1), 0, 1),
      lebar: batas(angka(v.lebar, .5), 0, 1),
      bulat: batas(angka(v.bulat, 0), 0, 1),
      buka: batas(angka(v.buka, 0), 0, 1),
    };
  }
  return hasil;
}

function bacaTata(t) {
  const angka = (v, b) => typeof v === 'number' && Number.isFinite(v) ? v : b;
  const o = t && typeof t === 'object' ? t : {};
  return {
    x: Math.max(-50, Math.min(50, angka(o.x, 0))),
    y: Math.max(-50, Math.min(50, angka(o.y, 0))),
    skala: Math.max(.5, Math.min(2, angka(o.skala, 1))),
  };
}

export function buatKaomoji(moods) {
  let cur = 'tidur', prev = 'tidur', since = 0, tataKini = bacaTata();
  const fontOf = (g, px) => g.font = `${px}px "Segoe UI","Yu Gothic UI","Segoe UI Symbol","Nirmala UI",sans-serif`;

  function lukisWajah(g, text, size, ex, ey) {
    const a = text.indexOf('('), z = text.lastIndexOf(')');
    if (a < 0 || z <= a) return g.fillText(text, ex * size * .3, ey * size * .14);
    const bagian = [text.slice(0, a + 1), text.slice(a + 1, z), text.slice(z)];
    const lebar = bagian.map(s => g.measureText(s).width), sela = size * .22;
    let x = -(lebar[0] + lebar[1] + lebar[2]) / 2 - sela;
    g.textAlign = 'left';
    g.fillText(bagian[0], x, 0);
    x += lebar[0] + sela;
    g.fillText(bagian[1], x + ex * size * .25, ey * size * .16);
    g.fillText(bagian[2], x + lebar[1] + sela, 0);
    g.textAlign = 'center';
  }

  function teksUntuk(m, t, awal, buka, status, tenang) {
    const daftar = Array.isArray(m.f) && m.f.length ? m.f : ['(・_・)'];
    if (status === 'berbicara') {
      if (!buka) return m.diam || daftar[0];
      if (tenang) return daftar[0];
      const langkah = Math.floor((t - awal) / Math.max(120, (m.ms || 1000) * .55));
      return daftar[((langkah % daftar.length) + daftar.length) % daftar.length];
    }
    if (tenang) return daftar[0];
    const langkah = Math.floor((t - awal) / (m.ms || 1000));
    return daftar[((langkah % daftar.length) + daftar.length) % daftar.length];
  }

  function paint(g, name, t, alpha, w, h, ex, ey, awal, v, tata) {
    const m = moods[name] || moods.santai;
    const text = teksUntuk(m, t, awal, v.buka, v.status, v.tenang);
    const daftar = Array.isArray(m.f) && m.f.length ? m.f : ['(・_・)'];
    fontOf(g, 100);
    const size = Math.min(w * .6 * 100 / Math.max(...daftar.map(f => g.measureText(f).width)), h * .26);
    fontOf(g, size);
    const s = v.tenang ? 0 : t / 1000;
    let x = 0, y = 0, angle = 0;
    if (!v.tenang) {
      y = Math.sin(s * 1.5) * h * .008; angle = Math.sin(s * .45) * .015;
      if (m.move === 'angguk') y += Math.max(0, Math.sin(s * 1.8)) * h * .018;
      if (m.move === 'geleng') x += Math.sin(s * 3) * w * .012;
      if (m.move === 'miring') angle += .07 * Math.sin(s * .8);
      if (m.move === 'ayun') { x += Math.sin(s * 1.3) * w * .018; angle += Math.sin(s * 1.3) * .05; }
      if (m.move === 'pantul') y -= Math.abs(Math.sin(s * 3)) * h * .022;
    }
    g.save();
    g.globalAlpha = alpha;
    g.translate(w / 2 + ex * w * .13 + tata.x * w / 100 + x, h * .45 + ey * h * .11 - tata.y * h / 100 + y);
    g.rotate(angle + ex * .07);
    const breath = (v.tenang ? 1 : 1 + Math.sin(s * 1.5) * .008) * tata.skala;
    g.scale(breath, breath);
    g.fillStyle = g.shadowColor = m.c; g.shadowBlur = size * .12;
    lukisWajah(g, text, size, ex, ey);
    g.restore();
  }

  function hias(g, name, t, w, h, k, v) {
    if (v.tenang) return;
    const m = moods[name] || moods.santai;
    g.fillStyle = g.shadowColor = m.c; g.shadowBlur = 8;
    fontOf(g, Math.min(w, h) * .04);
    for (let i = 0; i < 5; i++) {
      const p = (t / 11000 + i / 5) % 1;
      g.globalAlpha = Math.sin(p * Math.PI) * .55 * k;
      g.fillText(m.deco || '✧', w * (.14 + .72 * ((i * .37) % 1)) + Math.sin(t / 1800 + i) * 14, h * (.82 - .62 * p));
    }
    g.globalAlpha = 1;
  }

  function statusTeks(g, status, w, h, k) {
    const label = {mendengarkan: 'mendengarkan', berpikir: 'berpikir', berbicara: 'berbicara'}[status];
    if (!label) return;
    g.save();
    g.globalAlpha = .55 * k;
    g.fillStyle = '#c9c9d2'; g.shadowBlur = 0;
    fontOf(g, Math.max(11, Math.min(w, h) * .032));
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(label, w / 2, h * .84);
    g.restore();
  }

  return {
    nama: 'kaomoji',
    gambar(g, w, h, o = {}) {
      const v = normalisasiVisual(o);
      const tata = bacaTata(o.tata);
      tataKini = tata;
      const name = moods[v.mood] ? v.mood : 'santai';
      if (name !== cur) { prev = cur; cur = name; since = v.t; }
      g.textAlign = 'center'; g.textBaseline = 'middle';
      const k = v.tenang || /kedip/.test(cur + prev) ? 1 : Math.min(1, (v.t - since) / 350);
      const buka = v.status === 'berbicara' && v.mulut > .06;
      const info = {...v, buka};
      if (prev !== cur && k < 1) paint(g, prev, v.t, 1 - k, w, h, v.ex, v.ey, since, info, tata);
      paint(g, cur, v.t, k, w, h, v.ex, v.ey, since, info, tata);
      hias(g, cur, v.t, w, h, k, v);
      statusTeks(g, v.status, w, h, k);
    },
    kena(x, y, w, h, ex = 0, ey = 0) {
      const t = tataKini;
      const dx = (x - w / 2 - ex * w * .13 - t.x * w / 100) / t.skala;
      const dy = (y - h * .45 - ey * h * .11 + t.y * h / 100) / t.skala;
      if (Math.abs(dx) > w * .33 || Math.abs(dy) > h * .15) return null;
      return {zona: dy < -h * .035 ? 'kepala' : Math.abs(dx) > w * .14 ? 'pipi' : 'hidung'};
    },
    pegang() {},
    lepas() {},
    hentikan() { cur = prev = 'tidur'; since = 0; tataKini = bacaTata(); },
  };
}

function bungkusLive2d(c) {
  return {
    nama: 'live2d',
    gambar(g, w, h, o = {}) {
      const v = normalisasiVisual(o);
      c.gambar(g, w, h, o.tata ? {...v, tata: o.tata} : v);
    },
    kena: (x, y, w, h, ex, ey) => c.kena(x, y, w, h, ex, ey),
    pegang: (hit, x, y) => c.pegang(hit, x, y),
    lepas: () => c.lepas(),
    hentikan() { try { (c.hentikan || c.lepas)?.call(c); } catch {} },
  };
}

let modulLive2d = null, ringlyGagal = false, hiyoriGagal = false;
export async function muatLive2d(impor = null) {
  if (!impor && typeof document !== 'undefined') {
    if (!ringlyGagal) {
      try {
        const r = await import('/ringly2d.js');
        return await r.muatRingly2d();
      } catch (e) {
        ringlyGagal = true;
        console.warn?.('Avatar Ringly 2D tidak tersedia, mencoba Hiyori:', e?.message || e);
      }
    }
    if (!hiyoriGagal) {
      try {
        const h = await import('/hiyori.js');
        return await h.muatHiyori();
      } catch (e) {
        hiyoriGagal = true;
        console.warn?.('Hiyori tidak tersedia, memakai rig vektor:', e?.message || e);
      }
    }
  }
  if (!modulLive2d) modulLive2d = await (impor ? impor() : import('/live2d.js'));
  return bungkusLive2d(modulLive2d);
}

let modul3d = null;
export async function muat3d(impor = null) {
  if (!modul3d) modul3d = await (impor ? impor() : import('/live3d.js'));
  return await modul3d.muatTigaD();
}

let modulNyata = null, nyataGagal = false;
export async function muatNyata(impor = null) {
  if (!impor && typeof document !== 'undefined' && !nyataGagal) {
    try {
      const r = await import('/ringly2d.js');
      return await r.muatRingly2d({nama: 'nyata', gaya: 'nyata', dasar: '/avatar/nyata/', berkasRig: 'nyata.json', rig: r.RIG_NYATA});
    } catch (e) {
      nyataGagal = true;
      console.warn?.('Avatar Nyata mesh tidak tersedia, memakai potret Nyata:', e?.message || e);
    }
  }
  if (!modulNyata) modulNyata = await (impor ? impor() : import('/nyata.js'));
  return await modulNyata.muatNyata();
}

let modulChibi = null;
export async function muatChibi(impor = null) {
  if (!modulChibi) modulChibi = await (impor ? impor() : import('/chibi.js'));
  const c = modulChibi;
  return {
    nama: 'chibi',
    pilihan: c.PILIHAN,
    bawaan: c.BAWAAN,
    gambar(g, w, h, o = {}) {
      const v = normalisasiVisual(o);
      const gaya = o.gaya || {};
      c.gambar(g, w, h, o.tata ? {...v, gaya, tata: o.tata} : {...v, gaya});
    },
    kena: (x, y) => c.kena(x, y),
    pegang: (hit, x, y) => c.pegang(hit, x, y),
    lepas: () => c.lepas(),
    hentikan() { try { (c.hentikan || c.lepas)?.call(c); } catch {} },
  };
}
