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

// Bentuk wajah kaomoji: sebagian mengganti tanda kurung, sebagian digambar mengelilingi wajah.
const KURUNG = Object.freeze({
  kotak: ['[', ']'], tebal: ['【', '】'], lentik: ['꒰', '꒱'], kurawal: ['{', '}'], koala: ['ʕ', 'ʔ'],
});
// perbandingan setengah lebar dan setengah tinggi bingkai terhadap isi wajah
const BINGKAI = Object.freeze({
  bulat: [1.12, 1.15], kucing: [1.12, 1.12], kelinci: [1.1, 1.05], beruang: [1.12, 1.12], awan: [1.12, 1.05],
  bunga: [1.1, 1], hati: [1.42, 1.7], robot: [1.12, .95], hantu: [1.12, 1.15], balon: [1.12, .9],
});
const WARNA_KAO = Object.freeze({pink: '#ff8fc7', putih: '#fff4f8', biru: '#7fd4ff', hijau: '#8dffb2', emas: '#ffd84d', ungu: '#c9a6ff', merah: '#ff7b7b'});
export const PILIHAN_KAOMOJI = Object.freeze({
  bentuk: {label: 'Bentuk wajah', opsi: {asli: '( ) Asli', kotak: '[ ] Kotak', tebal: '【 】 Tebal', lentik: '꒰ ꒱ Lentik', kurawal: '{ } Kurawal',
    koala: 'ʕ ʔ Koala', bulat: 'Bulat', kucing: 'Telinga kucing', kelinci: 'Telinga kelinci', beruang: 'Beruang', awan: 'Awan', bunga: 'Bunga',
    hati: 'Hati', robot: 'Robot', hantu: 'Hantu', balon: 'Balon kata'}},
  kaoWarna: {label: 'Warna', opsi: {suasana: 'Ikut suasana', pink: 'Pink', putih: 'Putih', biru: 'Biru', hijau: 'Hijau', emas: 'Emas', ungu: 'Ungu', merah: 'Merah'}},
  kaoIsi: {label: 'Isi bentuk', opsi: {tidak: 'Garis saja', ya: 'Berwarna lembut'}},
  kaoPipi: {label: 'Rona pipi', opsi: {tidak: 'Tidak', ya: 'Ya'}},
});
export const BAWAAN_KAOMOJI = Object.freeze({bentuk: 'asli', kaoWarna: 'suasana', kaoIsi: 'tidak', kaoPipi: 'tidak'});
function gayaKaomoji(o) {
  const hasil = {...BAWAAN_KAOMOJI};
  for (const k in hasil) if (typeof o?.[k] === 'string' && Object.hasOwn(PILIHAN_KAOMOJI[k].opsi, o[k])) hasil[k] = o[k];
  return hasil;
}

function jalurBingkai(g, jenis, rx, ry) {
  const D = Math.PI / 180, di = a => [Math.cos(a * D) * rx, Math.sin(a * D) * ry];
  const busur = (a, b) => g.ellipse(0, 0, rx, ry, 0, a * D, b * D);
  // kelopak berjarak sama di sepanjang elips supaya sisi kiri-kanan tidak runcing
  const kembang = (n, tonjol) => {
    const titik = [], jarak = [0];
    for (let i = 0; i <= 180; i++) { titik.push(di(i * 2)); if (i) jarak.push(jarak[i - 1] + Math.hypot(titik[i][0] - titik[i - 1][0], titik[i][1] - titik[i - 1][1])); }
    const pada = u => { const j = (((u % 1) + 1) % 1) * jarak[180]; return titik[jarak.findIndex(v => v >= j)]; };
    for (let i = 0; i <= n; i++) {
      const [x, y] = pada((i + .5) / n), [cx, cy] = pada(i / n), p = Math.hypot(cx / rx / rx, cy / ry / ry) || 1;
      i ? g.quadraticCurveTo(cx + cx / rx / rx / p * tonjol * ry, cy + cy / ry / ry / p * tonjol * ry, x, y) : g.moveTo(x, y);
    }
  };
  g.beginPath();
  if (jenis === 'kucing' || jenis === 'beruang' || jenis === 'kelinci') {
    const [a, b] = jenis === 'kelinci' ? [100, 124] : [116, 148];
    // satu garis menyambung: sisi bawah, telinga kiri, dahi, telinga kanan
    const telinga = sisi => {
      const [x1, y1] = di(sisi < 0 ? -b : -(180 - a)), [x2, y2] = di(sisi < 0 ? -a : -(180 - b));
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      if (jenis === 'kucing') { g.lineTo(mx * 1.12, my - ry * .72); g.lineTo(x2, y2); }
      else if (jenis === 'beruang') g.bezierCurveTo(x1 + (sisi < 0 ? -1 : .2) * ry * .5, y1 - ry * .6, x2 + (sisi < 0 ? -.2 : 1) * ry * .5, y2 - ry * .6, x2, y2);
      else g.bezierCurveTo(x1 - ry * .24, y1 - ry * 1.55, x2 + ry * .24, y2 - ry * 1.55, x2, y2);
    };
    busur(-(180 - b), 360 - b); telinga(-1); busur(-a, -(180 - a)); telinga(1);
  } else if (jenis === 'awan') kembang(13, .42);
  else if (jenis === 'bunga') kembang(10, .85);
  else if (jenis === 'hati') {
    g.moveTo(0, ry * .92);
    g.bezierCurveTo(-rx * 1.5, -ry * .05, -rx * .72, -ry * 1.12, 0, -ry * .52);
    g.bezierCurveTo(rx * .72, -ry * 1.12, rx * 1.5, -ry * .05, 0, ry * .92);
  } else if (jenis === 'robot') {
    g.roundRect(-rx, -ry, rx * 2, ry * 2, ry * .34);
    g.moveTo(0, -ry); g.lineTo(0, -ry * 1.45);
    g.moveTo(ry * .16, -ry * 1.6); g.arc(0, -ry * 1.6, ry * .16, 0, 7);
    for (const s of [-1, 1]) g.roundRect(s > 0 ? rx : -rx - ry * .24, -ry * .3, ry * .24, ry * .6, ry * .08);
  } else if (jenis === 'hantu') {
    g.moveTo(-rx, ry * .1);
    g.bezierCurveTo(-rx, -ry * 1.35, rx, -ry * 1.35, rx, ry * .1);
    g.lineTo(rx, ry * .95);
    for (let i = 0; i < 4; i++) { const x = rx - (i + 1) * rx / 2; g.quadraticCurveTo(x + rx / 4, ry * (i % 2 ? 1.25 : .5), x, ry * .95); }
  } else if (jenis === 'balon') {
    g.roundRect(-rx, -ry, rx * 2, ry * 2, ry * .8);
    g.moveTo(-rx * .35, ry); g.lineTo(-rx * .5, ry * 1.5); g.lineTo(-rx * .08, ry);
  } else busur(0, 360);
  if (!['robot', 'balon'].includes(jenis)) g.closePath();
}

export function buatKaomoji(moods) {
  let gayaKini = {...BAWAAN_KAOMOJI};
  let cur = 'tidur', prev = 'tidur', since = 0, tataKini = bacaTata();
  const fontOf = (g, px) => g.font = `${px}px "Segoe UI","Yu Gothic UI","Segoe UI Symbol","Nirmala UI",sans-serif`;

  function pipi(g, lebar, size, ex, ey, naik) {
    if (gayaKini.kaoPipi !== 'ya') return;
    const isi = g.fillStyle, bl = g.shadowBlur;
    g.fillStyle = 'rgba(255,110,150,.5)'; g.shadowBlur = 0;
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * lebar * .4 + ex * size * .22, size * .34 + ey * size * .14 + naik, size * .17, size * .09, 0, 0, 7); g.fill(); }
    g.fillStyle = isi; g.shadowBlur = bl;
  }

  function lukisWajah(g, text, size, ex, ey, warna) {
    const a = text.indexOf('('), z = text.lastIndexOf(')');
    const {bentuk} = gayaKini, bingkai = BINGKAI[bentuk];
    if (bingkai || KURUNG[bentuk]) {
      const ada = a >= 0 && z > a;
      const depan = ada ? text.slice(0, a) : '', belakang = ada ? text.slice(z + 1) : '';
      const isi = ada ? text.slice(a + 1, z) : text.replace(/[|()]/g, '');
      const kiri = bingkai ? '' : KURUNG[bentuk][0], kanan = bingkai ? '' : KURUNG[bentuk][1];
      const li = g.measureText(isi).width, lk = g.measureText(kiri).width;
      const rx = bingkai ? Math.max(size * .95, li / 2 * bingkai[0] + size * .16) : li / 2 + size * .22, ry = bingkai ? size * bingkai[1] : 0;
      if (bingkai) {
        jalurBingkai(g, bentuk, rx, ry);
        if (gayaKini.kaoIsi === 'ya') { const al = g.globalAlpha, bl = g.shadowBlur; g.globalAlpha = al * .2; g.shadowBlur = 0; g.fill(); g.globalAlpha = al; g.shadowBlur = bl; }
        g.strokeStyle = warna; g.lineWidth = Math.max(2, size * .05); g.lineJoin = g.lineCap = 'round'; g.stroke();
      } else {
        g.textAlign = 'right'; g.fillText(kiri, -rx, 0);
        g.textAlign = 'left'; g.fillText(kanan, rx, 0);
      }
      const naik = bentuk === 'hati' ? -size * .12 : 0;
      pipi(g, li, size, ex, ey, naik);
      g.textAlign = 'center'; g.fillText(isi, ex * size * .22, ey * size * .14 + naik);
      const tepi = rx + lk + size * (bentuk === 'robot' ? .32 : .12);
      if (depan) { g.textAlign = 'right'; g.fillText(depan, -tepi, 0); }
      if (belakang) { g.textAlign = 'left'; g.fillText(belakang, tepi, 0); }
      g.textAlign = 'center';
      return;
    }
    if (a < 0 || z <= a) return g.fillText(text, ex * size * .3, ey * size * .14);
    const bagian = [text.slice(0, a + 1), text.slice(a + 1, z), text.slice(z)];
    const lebar = bagian.map(s => g.measureText(s).width), sela = size * .22;
    let x = -(lebar[0] + lebar[1] + lebar[2]) / 2 - sela;
    g.textAlign = 'left';
    g.fillText(bagian[0], x, 0);
    x += lebar[0] + sela;
    if (gayaKini.kaoPipi === 'ya') { g.save(); g.translate(x + lebar[1] / 2, 0); pipi(g, lebar[1], size, ex, ey, 0); g.restore(); }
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
    const bk = BINGKAI[gayaKini.bentuk], muat = bk ? .6 / Math.max(1, bk[0] * .95) : .6;
    const size = Math.min(w * muat * 100 / Math.max(...daftar.map(f => g.measureText(f).width)), h * (bk ? .2 : .26));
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
    const warna = WARNA_KAO[gayaKini.kaoWarna] || m.c;
    g.fillStyle = g.shadowColor = warna; g.shadowBlur = size * .12;
    lukisWajah(g, text, size, ex, ey, warna);
    g.restore();
  }

  function hias(g, name, t, w, h, k, v) {
    if (v.tenang) return;
    const m = moods[name] || moods.santai;
    g.fillStyle = g.shadowColor = WARNA_KAO[gayaKini.kaoWarna] || m.c; g.shadowBlur = 8;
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
    pilihan: PILIHAN_KAOMOJI,
    bawaan: BAWAAN_KAOMOJI,
    gambar(g, w, h, o = {}) {
      const v = normalisasiVisual(o);
      gayaKini = gayaKaomoji(o.gaya);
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
      if (Math.abs(dx) > w * .33 || Math.abs(dy) > h * (BINGKAI[gayaKini.bentuk] ? .2 : .15)) return null;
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

// Karakter unggahan dicoba lebih dulu. Kalau gagal, pilihannya dilepas dan karakter
// bawaan dipakai, dengan alasan yang ditampilkan lewat `peringatan`.
async function denganKarakter(jenis, buat, bawaan) {
  let k = null, m = null, peringatan = '';
  if (typeof document !== 'undefined' && typeof indexedDB !== 'undefined') {
    try {
      m = await import('/karakter.js');
      k = await m.ambilAktif(jenis);
      if (k) return await buat(k);
    } catch (e) {
      if (k) {
        try { m.aturAktif(jenis, null); } catch {}
        peringatan = `Karakter ${k.nama} gagal dibuka: ${e?.message || e}. Kembali ke karakter bawaan.`;
      }
      console.warn?.('Karakter unggahan:', e?.message || e);
    }
  }
  const r = await bawaan();
  if (peringatan) r.peringatan = peringatan;
  return r;
}

const live2dUnggahan = async k => (await import('/hiyori.js')).muatHiyori(k);

let modulLive2d = null, ringlyGagal = false, hiyoriGagal = false;
export async function muatLive2d(impor = null) {
  if (impor) return muatLive2dBawaan(impor);
  return denganKarakter('live2d', live2dUnggahan, () => muatLive2dBawaan());
}
async function muatLive2dBawaan(impor = null) {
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
  if (impor) return await modul3d.muatTigaD();
  return denganKarakter('3d', k => modul3d.muatTigaD(k), () => modul3d.muatTigaD());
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
    poseKhusus: c.POSE_KHUSUS || {},
    gambar(g, w, h, o = {}) {
      const v = normalisasiVisual(o);
      if (c.POSE_KHUSUS && typeof o.gestur === 'string' && Object.hasOwn(c.POSE_KHUSUS, o.gestur)) v.gestur = o.gestur;
      const gaya = o.gaya || {};
      c.gambar(g, w, h, o.tata ? {...v, gaya, tata: o.tata} : {...v, gaya});
    },
    kena: (x, y) => c.kena(x, y),
    pegang: (hit, x, y) => c.pegang(hit, x, y),
    lepas: () => c.lepas(),
    hentikan() { try { (c.hentikan || c.lepas)?.call(c); } catch {} },
  };
}
