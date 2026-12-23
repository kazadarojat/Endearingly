// Kontrak renderer Ringly. Renderer hanya menerima keadaan visual (mood, waktu, arah mata, mulut, gaya).
// Tidak ada akses ke memori, izin, atau percakapan di modul ini.

export function buatKaomoji(moods) {
  let cur = 'tidur', prev = 'tidur', since = 0;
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

  function paint(g, name, t, alpha, w, h, ex, ey, awal) {
    const m = moods[name] || moods.santai;
    const text = m.f[Math.floor((t - awal) / (m.ms || 1000)) % m.f.length] || m.f[0];
    fontOf(g, 100);
    const size = Math.min(w * .6 * 100 / Math.max(...m.f.map(f => g.measureText(f).width)), h * .26);
    fontOf(g, size);
    const s = t / 1000;
    let x = 0, y = Math.sin(s * 1.5) * h * .008, angle = Math.sin(s * .45) * .015;
    if (m.move === 'angguk') y += Math.max(0, Math.sin(s * 1.8)) * h * .018;
    if (m.move === 'geleng') x += Math.sin(s * 3) * w * .012;
    if (m.move === 'miring') angle += .07 * Math.sin(s * .8);
    if (m.move === 'ayun') { x += Math.sin(s * 1.3) * w * .018; angle += Math.sin(s * 1.3) * .05; }
    if (m.move === 'pantul') y -= Math.abs(Math.sin(s * 3)) * h * .022;
    g.save();
    g.globalAlpha = alpha;
    g.translate(w / 2 + ex * w * .13 + x, h * .45 + ey * h * .11 + y);
    g.rotate(angle + ex * .07);
    const breath = 1 + Math.sin(s * 1.5) * .008;
    g.scale(breath, breath);
    g.fillStyle = g.shadowColor = m.c; g.shadowBlur = size * .12;
    lukisWajah(g, text, size, ex, ey);
    g.restore();
  }

  function hias(g, name, t, w, h, k) {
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

  return {
    nama: 'kaomoji',
    gambar(g, w, h, {mood, t, ex = 0, ey = 0}) {
      const name = moods[mood] ? mood : 'santai';
      if (name !== cur) { prev = cur; cur = name; since = t; }
      g.textAlign = 'center'; g.textBaseline = 'middle';
      const k = /kedip/.test(cur + prev) ? 1 : Math.min(1, (t - since) / 350);
      if (prev !== cur && k < 1) paint(g, prev, t, 1 - k, w, h, ex, ey, since);
      paint(g, cur, t, k, w, h, ex, ey, since);
      hias(g, cur, t, w, h, k);
    },
    kena(x, y, w, h, ex = 0, ey = 0) {
      const dx = x - w / 2 - ex * w * .13, dy = y - h * .45 - ey * h * .11;
      if (Math.abs(dx) > w * .33 || Math.abs(dy) > h * .15) return null;
      return {zona: dy < -h * .035 ? 'kepala' : Math.abs(dx) > w * .14 ? 'pipi' : 'hidung'};
    },
    pegang() {},
    lepas() {},
    hentikan() { cur = prev = 'tidur'; since = 0; },
  };
}

let modulChibi = null;
export async function muatChibi(impor = null) {
  if (!modulChibi) modulChibi = await (impor ? impor() : import('/chibi.js'));
  const c = modulChibi;
  return {
    nama: 'chibi',
    pilihan: c.PILIHAN,
    bawaan: c.BAWAAN,
    gambar(g, w, h, o) { c.gambar(g, w, h, {...o, gaya: o.gaya || {}}); },
    kena: (x, y) => c.kena(x, y),
    pegang: (hit, x, y) => c.pegang(hit, x, y),
    lepas: () => c.lepas(),
    hentikan() { try { c.lepas?.(); } catch {} },
  };
}
