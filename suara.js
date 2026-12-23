// Analisis fitur suara: tempo, jeda, energi relatif, dan intonasi.
// Modul ini tidak memetakan suara ke emosi; volume keras bukan bukti marah,
// dan kebisingan/musik tidak ditafsirkan sebagai keadaan pengguna.

import {buatPengamatan, MASA_BERLAKU} from './pengamatan.js';

export const LAJU = 16000;
const FRAME = 320; // 20 ms
const HOP = 160; // 10 ms
const NADA_FRAME = 512;
const NADA_HOP = 160;
const MIN_LAG = Math.floor(LAJU / 350);
const MAX_LAG = Math.ceil(LAJU / 65);

const median = arr => {
  if (!arr.length) return null;
  const s = [...arr].sort((a, b) => a - b);
  const t = Math.floor(s.length / 2);
  return s.length % 2 ? s[t] : (s[t - 1] + s[t]) / 2;
};
const persentil = (arr, p) => {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.max(0, Math.floor(p * (s.length - 1))))];
};
const rata = arr => arr.length ? arr.reduce((a, v) => a + v, 0) / arr.length : 0;
const db = v => 20 * Math.log10(Math.max(v, 1e-6));
const bulat = (v, n = 2) => typeof v === 'number' && Number.isFinite(v) ? Number(v.toFixed(n)) : null;

function bingkaiRms(sampel, ukuran, hop) {
  const out = [];
  for (let i = 0; i + ukuran <= sampel.length; i += hop) {
    let jumlah = 0;
    for (let j = 0; j < ukuran; j++) jumlah += sampel[i + j] * sampel[i + j];
    out.push(Math.sqrt(jumlah / ukuran));
  }
  if (!out.length && sampel.length) {
    let jumlah = 0;
    for (let j = 0; j < sampel.length; j++) jumlah += sampel[j] * sampel[j];
    out.push(Math.sqrt(jumlah / sampel.length));
  }
  return out;
}

function periodeFrame(sampel, ukuran, hop, ambang) {
  const hasil = [];
  for (let i = 0; i + ukuran <= sampel.length; i += hop) {
    let energi = 0;
    for (let j = 0; j < ukuran; j++) energi += sampel[i + j] * sampel[i + j];
    const rms = Math.sqrt(energi / ukuran);
    if (rms < ambang) continue;
    let rataFrame = 0;
    for (let j = 0; j < ukuran; j++) rataFrame += sampel[i + j];
    rataFrame /= ukuran;
    const x = new Float32Array(ukuran);
    for (let j = 0; j < ukuran; j++) x[j] = sampel[i + j] - rataFrame;
    let terbaik = 0, lagTerbaik = 0;
    for (let lag = MIN_LAG; lag <= Math.min(MAX_LAG, ukuran - 2); lag++) {
      let num = 0, e1 = 0, e2 = 0;
      for (let j = 0; j + lag < ukuran; j++) {
        num += x[j] * x[j + lag];
        e1 += x[j] * x[j];
        e2 += x[j + lag] * x[j + lag];
      }
      const korelasi = num / (Math.sqrt(e1 * e2) + 1e-9);
      if (korelasi > terbaik) { terbaik = korelasi; lagTerbaik = lag; }
    }
    if (lagTerbaik && terbaik >= 0.55) {
      const f0 = LAJU / lagTerbaik;
      if (f0 >= 60 && f0 <= 400) hasil.push({t: i / LAJU, f0});
    }
  }
  return hasil;
}

function analisisIntonasi(nada, cukup) {
  if (!cukup) return {tersedia: false, arah: null, rentangSemiton: null, variasiSemiton: null, alasan: 'kualitas rekaman belum memadai'};
  if (nada.length < 4) return {tersedia: false, arah: null, rentangSemiton: null, variasiSemiton: null, alasan: 'tidak cukup bingkai bersuara'};
  const med = median(nada.map(v => v.f0));
  if (!med || med <= 0) return {tersedia: false, arah: null, rentangSemiton: null, variasiSemiton: null, alasan: 'pitch tidak stabil'};
  const titik = nada.map(v => ({t: v.t, s: 12 * Math.log2(v.f0 / med)}));
  const n = titik.length;
  const rataT = rata(titik.map(p => p.t)), rataS = rata(titik.map(p => p.s));
  let num = 0, den = 0;
  for (const p of titik) { num += (p.t - rataT) * (p.s - rataS); den += (p.t - rataT) ** 2; }
  const kemiringan = den > 1e-9 ? num / den : 0;
  const semiton = titik.map(p => p.s);
  const rentang = Math.max(...semiton) - Math.min(...semiton);
  const variasi = Math.sqrt(rata(semiton.map(s => (s - rataS) ** 2)));
  let arah;
  if (rentang < 1.2) arah = 'datar';
  else if (kemiringan > 1.2) arah = 'naik';
  else if (kemiringan < -1.2) arah = 'turun';
  else arah = 'bervariasi';
  return {tersedia: true, arah, rentangSemiton: bulat(rentang, 2), variasiSemiton: bulat(variasi, 2), kemiringanPerDetik: bulat(kemiringan, 2), bingkaiBersuara: n};
}

export function analisisSuara(sampel, {teks = null, waktu = Date.now(), berlakuMs = MASA_BERLAKU.mikrofon} = {}) {
  const batas = 'Fitur akustik bukan emosi. Volume keras tidak otomatis berarti marah; kebisingan dan musik tidak ditafsirkan sebagai keadaan pengguna.';
  if (!(sampel instanceof Float32Array) || !sampel.length) {
    const kualitas = {cukup: false, jenis: 'tidak diketahui', alasan: ['tidak ada sampel audio'], durasiMs: 0};
    return buatPengamatan({sumber: 'mikrofon', waktu, berlakuMs, tersedia: false, kualitas, keyakinan: null, data: null,
      catatan: 'tidak ada sampel audio'});
  }
  const durasiMs = sampel.length / LAJU * 1000;
  const rms = bingkaiRms(sampel, FRAME, HOP);
  const lantai = persentil(rms, 0.1), p95 = persentil(rms, 0.95), maks = Math.max(...rms);
  const snrDb = Math.max(0, Math.min(60, db(p95) - db(lantai)));
  let kliping = 0;
  for (let i = 0; i < sampel.length; i++) if (Math.abs(sampel[i]) >= 0.999) kliping++;
  const rasioKliping = kliping / sampel.length;
  const ambangAktif = Math.max(lantai * 2.2, p95 * 0.12, 0.0015);
  const aktif = rms.map(v => v > ambangAktif);
  const nilaiAktif = rms.filter((_, i) => aktif[i]);
  const jumlahAktif = nilaiAktif.length, rasioAktif = jumlahAktif / Math.max(1, rms.length);
  const rataAktif = rata(nilaiAktif);
  const modulasi = jumlahAktif >= 2 && rataAktif > 0
    ? Math.sqrt(rata(nilaiAktif.map(v => (v - rataAktif) ** 2))) / rataAktif : 0;

  const nada = periodeFrame(sampel, NADA_FRAME, NADA_HOP, Math.max(lantai * 1.5, p95 * 0.25, 0.001));
  const rasioPeriodik = nada.length / Math.max(1, Math.ceil(Math.max(1, sampel.length - NADA_FRAME + 1) / NADA_HOP));
  const alasan = [];
  let jenis;
  if (durasiMs < 150) { jenis = 'terlalu pendek'; alasan.push('durasi terlalu pendek'); }
  else if (modulasi < 0.12 && rasioPeriodik > 0.5) { jenis = 'musik'; alasan.push('sinyal periodik dengan amplitudo stabil (musik/nada, bukan ucapan)'); }
  else if (snrDb < 6 && rasioPeriodik > 0.5 && modulasi < 0.25) { jenis = 'musik'; alasan.push('sinyal periodik tanpa variasi ucapan'); }
  else if (snrDb < 6 || rasioAktif < 0.05) { jenis = 'bising'; alasan.push('rasio sinyal terhadap bising rendah'); }
  else if (modulasi < 0.12) { jenis = 'tidak seperti ucapan'; alasan.push('modulasi amplitudo terlalu rata'); }
  else { jenis = 'ucapan'; }
  if (durasiMs < 250 && jenis !== 'terlalu pendek') { alasan.push('durasi singkat'); }
  if (rasioKliping > 0.1) alasan.push('sinyal terpotong sebagian');
  const cukup = durasiMs >= 250 && snrDb >= 6 && rasioAktif >= 0.05 && modulasi >= 0.12 && rasioKliping <= 0.25 && jenis === 'ucapan';
  const kualitas = {
    cukup, jenis, durasiMs: bulat(durasiMs, 1), snrDb: bulat(snrDb, 1), modulasi: bulat(modulasi, 3),
    kliping: bulat(rasioKliping, 4), rasioAktif: bulat(rasioAktif, 3), alasan,
  };

  let pertama = -1, terakhir = -1;
  for (let i = 0; i < aktif.length; i++) if (aktif[i]) { if (pertama < 0) pertama = i; terakhir = i; }
  const adaAktivitas = pertama >= 0 && terakhir >= pertama;

  const energiRms = jumlahAktif >= 1 ? rataAktif : p95;
  const energiDb = db(energiRms);
  const relatifDb = Math.max(0, energiDb - db(Math.max(lantai, 1e-5)));
  const energi = Number.isFinite(energiDb)
    ? {tersedia: true, db: bulat(energiDb, 1), relatifDb: bulat(relatifDb, 1),
        label: energiDb < -30 ? 'pelan' : energiDb <= -14 ? 'sedang' : 'keras'}
    : {tersedia: false, db: null, relatifDb: null, label: null, alasan: 'energi tidak dapat dihitung'};

  let tempo = {tersedia: false, onsetsPerDetik: null, label: null, jumlahPuncak: 0, alasan: 'tidak ada aktivitas suara'};
  let jeda = {tersedia: false, jumlah: 0, terpanjangMs: null, rasioHening: null, terputus: false, alasan: 'tidak ada aktivitas suara'};
  if (adaAktivitas) {
    const spanMs = ((terakhir - pertama) * HOP + FRAME) / LAJU * 1000;
    const spanDetik = Math.max(0.05, spanMs / 1000);
    const halus = rms.map((_, i) => (rms[i - 1] ?? rms[i]) * 0.25 + rms[i] * 0.5 + (rms[i + 1] ?? rms[i]) * 0.25);
    const ambangPuncak = Math.max(ambangAktif, p95 * 0.28);
    const kandidat = [];
    for (let i = pertama; i <= terakhir; i++) {
      const kiri = i > 0 ? halus[i - 1] : -1, kanan = i + 1 < halus.length ? halus[i + 1] : -1;
      if (halus[i] >= ambangPuncak && halus[i] >= kiri && halus[i] > kanan) kandidat.push({i, v: halus[i]});
    }
    const puncak = [];
    for (const c of kandidat) {
      if (puncak.length && c.i - puncak[puncak.length - 1].i < 8) {
        if (c.v > puncak[puncak.length - 1].v) puncak[puncak.length - 1] = c;
      } else puncak.push(c);
    }
    if (puncak.length >= 2 || (puncak.length === 1 && spanDetik > 0.4)) {
      const onset = puncak.length / spanDetik;
      tempo = {tersedia: true, onsetsPerDetik: bulat(onset, 2), jumlahPuncak: puncak.length,
        label: onset < 2.6 ? 'lambat' : onset <= 5.5 ? 'sedang' : 'cepat'};
    } else tempo = {tersedia: false, onsetsPerDetik: null, label: null, jumlahPuncak: puncak.length, alasan: 'tidak cukup puncak ucapan'};

    const ambangHening = Math.max(lantai * 1.8, p95 * 0.08, 0.0015);
    const hening = [];
    for (let i = pertama; i <= terakhir; i++) hening.push(rms[i] < ambangHening);
    const jedaMs = [];
    let run = 0;
    for (let i = 0; i <= hening.length; i++) {
      if (i < hening.length && hening[i]) run++;
      else {
        const ms = run * HOP / LAJU * 1000;
        if (ms >= 180) jedaMs.push(ms);
        run = 0;
      }
    }
    const totalHening = hening.filter(Boolean).length;
    const terpanjang = jedaMs.length ? Math.max(...jedaMs) : 0;
    jeda = {tersedia: true, jumlah: jedaMs.length, terpanjangMs: bulat(terpanjang, 1),
      rasioHening: bulat(totalHening / hening.length, 3), terputus: terpanjang >= 500, ambangMs: 180};
  }

  const intonasi = analisisIntonasi(nada, cukup);
  const fitur = {tempo, jeda, energi, intonasi};
  const data = {
    teks: typeof teks === 'string' && teks.trim() ? teks.trim() : null,
    fitur,
    emosi: null,
    durasiMs: bulat(durasiMs, 1),
    batas,
  };
  return buatPengamatan({sumber: 'mikrofon', waktu, berlakuMs, tersedia: true, kualitas, keyakinan: null, data});
}
