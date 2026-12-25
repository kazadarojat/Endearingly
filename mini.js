// Jendela karakter Ringly: Document Picture-in-Picture, popup mini, dan siaran keadaan.
// Modul ini hanya mengurus tampilan; tidak membaca memori, izin, atau API.
import {buatKaomoji, muatChibi, muatLive2d, muatNyata, muat3d} from './tampilan.js';

export const KANAL = 'ringly-mini-v1';
const STATUS = Object.freeze(['tidur', 'siap', 'mendengarkan', 'berpikir', 'berbicara']);
const GESTUR = Object.freeze(['diam', 'dengar', 'pikir', 'bicara', 'lambai', 'tepuk', 'hormat', 'tunduk',
  'doa', 'tunjuk', 'hati', 'buka', 'tari', 'tutupmuka', 'mohon']);
const RENDERER = Object.freeze(['chibi', 'kaomoji', 'live2d', '3d', 'nyata']);

export const MOODS_MINI = Object.freeze({
  santai: Object.freeze({f: ['(・_・)', '(´｡• ᵕ •｡`)', '(・_・)'], c: '#ffd1e6', ms: 1200}),
  senang: Object.freeze({f: ['(＾▽＾)', '(≧▽≦)', '(´▽`ʃ♡ƪ)'], c: '#ffb3d9', ms: 900, move: 'pantul'}),
  sedih: Object.freeze({f: ['(｡•́︿•̀｡)', '(´;ω;`)'], c: '#9bb8ff', ms: 1400, move: 'tunduk'}),
  marah: Object.freeze({f: ['(＞﹏＜)', '(｀Д´)'], c: '#ff8f8f', ms: 800}),
  takut: Object.freeze({f: ['(°ロ°)', '(;﹏;)'], c: '#b8a8ff', ms: 700, move: 'geleng'}),
  bingung: Object.freeze({f: ['(・_・?)', '(￣ω￣;)'], c: '#c9b8e8', ms: 1100, move: 'miring'}),
  jijik: Object.freeze({f: ['(￣へ￣)', '(¬_¬)'], c: '#b8d8a8', ms: 1200}),
  tidur: Object.freeze({f: ['(－_－) zzZ', '(￣o￣) zzZ'], c: '#b8a8e8', ms: 1800}),
  mendengarkan: Object.freeze({f: ['(・_・ )', '(・_・ ) .'], c: '#ffd1e6', ms: 1100}),
});

const batas = (v, min, max) => Math.max(min, Math.min(max, v));
const angka = (v, b) => typeof v === 'number' && Number.isFinite(v) ? v : b;
const teks = (v, b = '', n = 80) => typeof v === 'string' ? v.slice(0, n) : b;

export function sanitasiViseme(v) {
  if (!v || typeof v !== 'object') return null;
  return {
    vokal: ['a', 'i', 'u', 'e', 'o'].includes(v.vokal) ? v.vokal : null,
    faktor: batas(angka(v.faktor, 1), 0, 1),
    lebar: batas(angka(v.lebar, .5), 0, 1),
    bulat: batas(angka(v.bulat, 0), 0, 1),
    buka: batas(angka(v.buka, 0), 0, 1),
  };
}

export function sanitasiTata(t) {
  const o = t && typeof t === 'object' ? t : {};
  return {x: batas(angka(o.x, 0), -50, 50), y: batas(angka(o.y, 0), -50, 50), skala: batas(angka(o.skala, 1), .5, 2)};
}

export function sanitasiPutar(v) {
  const n = angka(v, 0);
  return ((n % 360) + 360) % 360;
}

export function sanitasiOrbit(o) {
  const s = o && typeof o === 'object' ? o : {};
  return {yaw: batas(angka(s.yaw, 0), -180, 180), pitch: batas(angka(s.pitch, 0), -20, 50)};
}

export function sanitasiPanggung(o) {
  const s = o && typeof o === 'object' ? o : {};
  return {
    tema: ['malam', 'senja', 'fajar', 'kabut', 'studio'].includes(s.tema) ? s.tema : 'malam',
    cahaya: batas(angka(s.cahaya, 100), 50, 150),
    kontras: batas(angka(s.kontras, 0), -60, 60),
    arah: batas(angka(s.arah, 45), -180, 180),
    warna: typeof s.warna === 'string' && /^#[0-9a-f]{6}$/i.test(s.warna.trim()) ? s.warna.trim().toLowerCase() : '#ffffff',
    bayangan: s.bayangan !== false,
  };
}

export function sanitasiGaya(g) {
  if (!g || typeof g !== 'object' || Array.isArray(g)) return {};
  const hasil = {};
  for (const k of Object.keys(g).slice(0, 40)) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
    const v = g[k];
    if (typeof v === 'string') hasil[k.slice(0, 30)] = v.slice(0, 80);
    else if (typeof v === 'number' && Number.isFinite(v)) hasil[k.slice(0, 30)] = v;
    else if (typeof v === 'boolean') hasil[k.slice(0, 30)] = v;
  }
  return hasil;
}

// Hanya keadaan visual yang boleh menyeberang ke jendela mini; tidak ada memori/izin.
export function sanitasiKeadaan(o = {}) {
  const s = o && typeof o === 'object' ? o : {};
  return {
    mood: teks(s.mood, 'santai', 40) || 'santai',
    status: STATUS.includes(s.status) ? s.status : 'siap',
    gestur: GESTUR.includes(s.gestur) || /^x_[a-z]{2,16}$/.test(s.gestur) ? s.gestur : null,
    ex: batas(angka(s.ex, 0), -1, 1),
    ey: batas(angka(s.ey, 0), -1, 1),
    mulut: batas(angka(s.mulut, 0), 0, 1),
    viseme: sanitasiViseme(s.viseme),
    tenang: !!s.tenang,
    gaya: sanitasiGaya(s.gaya),
    tata: sanitasiTata(s.tata),
    putar: sanitasiPutar(s.putar),
    orbit: sanitasiOrbit(s.orbit),
    panggung: sanitasiPanggung(s.panggung),
  };
}

export function urlMini({gaya = 'chibi', transparan = true, dasar = ''} = {}) {
  const p = new URLSearchParams({
    renderer: RENDERER.includes(gaya) ? gaya : 'chibi',
    transparan: transparan ? '1' : '0',
  });
  return (dasar || '') + '/mini.html?' + p.toString();
}

export async function bukaPip({jendela = globalThis.window, kanvas, transparan = true, saatTutup = () => {}} = {}) {
  const dpip = jendela?.documentPictureInPicture;
  if (!dpip?.requestWindow) throw new Error('Document Picture-in-Picture tidak tersedia');
  if (!kanvas?.ownerDocument) throw new Error('Kanvas karakter tidak ditemukan');
  const pip = await dpip.requestWindow({width: 300, height: 340});
  const doc = pip.document;
  if (!doc?.body) throw new Error('Jendela Picture-in-Picture tidak siap');
  const asal = kanvas.ownerDocument;
  const induk = kanvas.parentNode || null;
  const sibling = kanvas.nextSibling || null;
  const gayaAsal = kanvas.getAttribute?.('style') || kanvas.style?.cssText || '';
  const latar = transparan ? 'transparent' : '#0d0a12';
  if (doc.documentElement?.style) doc.documentElement.style.cssText = 'margin:0;height:100%;background:' + latar + ';';
  doc.body.style.cssText = 'margin:0;height:100vh;overflow:hidden;background:' + latar + ';font:12px/1.4 system-ui,sans-serif;';
  if (kanvas.style) kanvas.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;display:block;background:transparent;';
  const info = doc.createElement?.('div');
  if (info) {
    info.textContent = 'Ringly · karakter AI';
    info.setAttribute?.('aria-label', 'Ringly, karakter AI; bukan orang nyata');
    info.style.cssText = 'position:fixed;left:50%;bottom:6px;transform:translateX(-50%);padding:2px 8px;border-radius:99px;background:rgba(12,9,17,.55);color:#ffd6e9;font:11px system-ui,sans-serif;pointer-events:none;white-space:nowrap;';
  }
  if (info) doc.body.append(info, kanvas); else doc.body.append(kanvas);
  let selesai = false;
  const tutup = () => {
    if (selesai) return;
    selesai = true;
    try {
      if (kanvas.ownerDocument !== asal) asal.adoptNode?.(kanvas);
      if (induk) {
        if (sibling && sibling.parentNode === induk) induk.insertBefore(kanvas, sibling);
        else induk.appendChild?.(kanvas);
      }
      if (kanvas.style) kanvas.style.cssText = gayaAsal;
    } catch {}
    try { pip.close?.(); } catch {}
    try { saatTutup(); } catch {}
  };
  pip.addEventListener?.('pagehide', tutup);
  return {mode: 'pip', jendela: pip, tutup};
}

export function buatPengendaliMini({jendela = globalThis.window, kanvas = null,
  gaya = () => 'chibi', transparan = () => true, Channel = globalThis.BroadcastChannel || null,
  saatStatus = () => {}, pipFn = bukaPip, bukaJendela = null} = {}) {
  let aktif = null, simpul = null, kanal = null, terakhir = -1e9, timer = null;
  const pilihanGaya = () => typeof gaya === 'function' ? gaya() : gaya;
  const pilihanTransparan = () => typeof transparan === 'function' ? !!transparan() : !!transparan;

  function pastikanKanal() {
    if (!kanal && Channel) {
      try { kanal = new Channel(KANAL); } catch { kanal = null; }
    }
    return kanal;
  }
  function bersih() {
    if (kanal) { try { kanal.close?.(); } catch {} kanal = null; }
    terakhir = -1e9;
  }
  function frame(o = {}) {
    if (!aktif || aktif.mode !== 'popup') return;
    const t = typeof o.t === 'number' && Number.isFinite(o.t) ? o.t : Date.now();
    if (t >= terakhir && t - terakhir < 33) return;
    terakhir = t;
    const ch = pastikanKanal();
    if (!ch) return;
    try { ch.postMessage({jenis: 'keadaan', ...sanitasiKeadaan(o)}); } catch {}
  }
  // Renderer berlapis (3D/Hiyori) menggambar di kanvas overlay yang tidak bisa ikut pindah ke PiP;
  // pakai jendela mini popup yang memuat renderer penuh dengan import map sendiri.
  function adaLapisanLuar() {
    const d = jendela?.document;
    return !!(d?.getElementById?.('tigad') || d?.getElementById?.('hiyori'));
  }
  async function buka({pilihan = 'auto', transparan: opsiTransparan} = {}) {
    if (aktif) return aktif;
    const trans = opsiTransparan === undefined ? pilihanTransparan() : !!opsiTransparan;
    const g = pilihanGaya();
    if (pilihan !== 'popup' && kanvas && !adaLapisanLuar() && jendela?.documentPictureInPicture?.requestWindow) {
      let ditutup = false;
      try {
        const p = await pipFn({jendela, kanvas, transparan: trans, saatTutup: () => {
          if (ditutup) return;
          ditutup = true;
          if (aktif === simpul) aktif = null;
          bersih();
          saatStatus('Jendela karakter ditutup.');
        }});
        if (ditutup) return null;
        simpul = aktif = p;
        saatStatus('Jendela karakter (PiP) terbuka.');
        return p;
      } catch (e) {
        saatStatus('Picture-in-Picture gagal (' + (e?.message || e) + '); mencoba jendela mini.');
      }
    }
    const bukaFn = bukaJendela || ((url, nama, fitur) => jendela?.open?.(url, nama, fitur));
    const url = urlMini({gaya: g, transparan: trans});
    let popup = null;
    try { popup = bukaFn(url, 'ringly-mini', 'popup=yes,width=320,height=360'); } catch { popup = null; }
    if (!popup) { saatStatus('Jendela mini diblokir browser; izinkan popup untuk lokal ini.'); return null; }
    const node = {mode: 'popup', jendela: popup, transparan: trans, url,
      tutup() { try { popup.close?.(); } catch {} }};
    simpul = aktif = node;
    pastikanKanal();
    clearInterval(timer);
    timer = setInterval(() => {
      if (aktif === node && popup.closed) {
        aktif = null; simpul = null;
        clearInterval(timer); timer = null;
        bersih();
        saatStatus('Jendela mini ditutup.');
      }
    }, 500);
    timer?.unref?.();
    saatStatus('Jendela mini terbuka' + (trans ? ' (transparan).' : '.'));
    return node;
  }
  function tutup() {
    if (!aktif) { bersih(); return false; }
    const a = aktif;
    aktif = null; simpul = null;
    clearInterval(timer); timer = null;
    bersih();
    try { a.tutup?.(); } catch {}
    if (a.mode === 'popup') saatStatus('Jendela mini ditutup.');
    return true;
  }
  return {
    buka, tutup, frame,
    get aktif() { return !!aktif; },
    get mode() { return aktif?.mode || null; },
    get kanal() { return kanal; },
    get jendela() { return aktif?.jendela || null; },
  };
}

async function pilihRenderer(gaya) {
  let r = null;
  try {
    if (gaya === 'kaomoji') return buatKaomoji(MOODS_MINI);
    if (gaya === 'live2d') r = await muatLive2d();
    else if (gaya === 'nyata') r = await muatNyata();
    else if (gaya === '3d') r = await muat3d();
    if (!r) r = await muatChibi();
  } catch (e) {
    console.warn?.('Renderer mini gagal:', e?.message || e);
  }
  if (r) return r;
  try { return await muatChibi(); } catch {}
  return buatKaomoji(MOODS_MINI);
}

export function pasangKlikTembus({jendela = globalThis.window, kanvas, konteks: g, transparan = true,
  dokumen = globalThis.document, sekarang = () => Date.now()} = {}) {
  const api = jendela?.ringlyDesktop;
  if (!transparan || !api?.setClickThrough || !kanvas || !g?.getImageData) return () => {};
  let terakhir = 0, tembus = null;
  const atur = v => { if (v === tembus) return; tembus = v; try { api.setClickThrough(v); } catch {} };
  const cek = e => {
    const now = sekarang();
    if (now - terakhir < 50) return;
    terakhir = now;
    try {
      const r = kanvas.getBoundingClientRect?.() || {left: 0, top: 0, width: kanvas.clientWidth || 1, height: kanvas.clientHeight || 1};
      const x = Math.round((e.clientX - r.left) * ((kanvas.width || 1) / Math.max(1, r.width)));
      const y = Math.round((e.clientY - r.top) * ((kanvas.height || 1) / Math.max(1, r.height)));
      let pegang = false;
      if (x >= 0 && y >= 0 && x < kanvas.width && y < kanvas.height) pegang = g.getImageData(x, y, 1, 1).data[3] > 24;
      const atas = dokumen?.elementFromPoint?.(e.clientX, e.clientY);
      if (atas && atas !== kanvas && atas.id !== 'c') pegang = true;
      atur(!pegang);
    } catch { atur(false); }
  };
  try { jendela.addEventListener?.('mousemove', cek); } catch {}
  atur(false);
  return () => { try { jendela.removeEventListener?.('mousemove', cek); } catch {} atur(false); };
}

export function mulaiMini(opsi = {}) {
  const win = opsi.jendela || globalThis.window;
  const doc = opsi.dokumen || globalThis.document;
  if (!win || !doc) throw new Error('Jendela mini butuh dokumen');
  const params = new URLSearchParams(win.location?.search || '');
  const gaya = RENDERER.includes(params.get('renderer')) ? params.get('renderer') : 'chibi';
  const transparan = params.get('transparan') !== '0';
  doc.body?.classList?.toggle?.('solid', !transparan);
  const cv = opsi.kanvas || doc.getElementById?.('c');
  if (!cv) throw new Error('Kanvas mini tidak ditemukan');
  const g = cv.getContext('2d');
  const info = doc.getElementById?.('miniinfo');
  if (info) info.textContent = 'Ringly · karakter AI';
  if (win.ringlyDesktop) {
    doc.body?.classList?.add?.('desktop');
    const lama = doc.getElementById?.('minidrag');
    if (!lama && doc.createElement && doc.body?.append) {
      const bar = doc.createElement('div');
      bar.id = 'minidrag';
      bar.textContent = '⋮⋮';
      bar.setAttribute?.('title', 'Seret untuk memindahkan jendela');
      doc.body.append(bar);
    }
  }
  let keadaan = sanitasiKeadaan({mood: 'santai', status: 'siap', gestur: 'diam'});
  let renderer = null, hancur = false, hentikanKlik = null, gambarPaksa = null, gambarTertunda = null;
  let kanal = opsi.kanal !== undefined ? opsi.kanal : null;
  const Channel = opsi.Channel || globalThis.BroadcastChannel || null;
  if (kanal === null && Channel) { try { kanal = new Channel(KANAL); } catch { kanal = null; } }
  if (kanal) {
    kanal.onmessage = e => {
      if (!e?.data || e.data.jenis !== 'keadaan') return;
      keadaan = sanitasiKeadaan(e.data);
      gambarPaksa?.();
    };
  }
  const rAF = opsi.rAF || (fn => win.requestAnimationFrame ? win.requestAnimationFrame(fn) : setTimeout(() => fn(0), 16));
  const pilih = opsi.pilihRenderer || pilihRenderer;
  const sekarang = opsi.sekarang || (() => {
    const p = win.performance || (typeof performance !== 'undefined' ? performance : null);
    return p && typeof p.now === 'function' ? p.now() : Date.now();
  });
  let ex = 0, ey = 0;
  const siap = (async () => {
    try { renderer = await pilih(gaya); } catch { renderer = null; }
    if (!renderer) { try { renderer = buatKaomoji(MOODS_MINI); } catch {} }
    if (transparan) hentikanKlik = pasangKlikTembus({jendela: win, kanvas: cv, konteks: g, transparan, dokumen: doc});
    let gambarTerakhir = -1e9;
    const gambar = t => {
      if (hancur) return;
      const w = cv.width = cv.clientWidth || 320;
      const h = cv.height = cv.clientHeight || 320;
      ex += (keadaan.ex - ex) * .12;
      ey += (keadaan.ey - ey) * .12;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      try {
        renderer?.gambar?.(g, w, h, {mood: keadaan.mood, status: keadaan.status,
          gestur: keadaan.gestur || undefined, t, ex, ey, mulut: keadaan.mulut,
          viseme: keadaan.viseme, tenang: keadaan.tenang, gaya: keadaan.gaya, tata: keadaan.tata, putar: keadaan.putar, orbit: keadaan.orbit, panggung: keadaan.panggung});
      } catch (e) { console.warn?.('Mini menggambar gagal:', e?.message || e); }
    };
    gambarPaksa = () => {
      if (hancur) return;
      const mentah = sekarang();
      const t = typeof mentah === 'number' && Number.isFinite(mentah) ? mentah : 0;
      const sisa = 30 - (t - gambarTerakhir);
      if (sisa > 0) {
        if (gambarTertunda === null && typeof setTimeout === 'function') {
          gambarTertunda = setTimeout(() => { gambarTertunda = null; gambarPaksa?.(); }, Math.max(8, sisa));
        }
        return;
      }
      gambarTerakhir = t;
      gambar(t);
    };
    const frame = ts => {
      if (hancur) return;
      const t = typeof ts === 'number' ? ts : 0;
      if (gambarTertunda !== null && typeof clearTimeout === 'function') { clearTimeout(gambarTertunda); gambarTertunda = null; }
      gambarTerakhir = t;
      gambar(t);
      rAF(frame);
    };
    rAF(frame);
    return true;
  })();
  return {
    siap,
    get keadaan() { return keadaan; },
    get renderer() { return renderer; },
    hentikan() {
      if (hancur) return;
      hancur = true;
      gambarPaksa = null;
      if (gambarTertunda !== null && typeof clearTimeout === 'function') { clearTimeout(gambarTertunda); gambarTertunda = null; }
      try { hentikanKlik?.(); } catch {}
      try { kanal?.close?.(); } catch {}
      try { renderer?.hentikan?.(); } catch {}
    },
  };
}

if (typeof document !== 'undefined' && document.documentElement?.dataset?.mini === '1') {
  mulaiMini();
}
