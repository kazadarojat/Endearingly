// Baca layar satu kali: hanya dipicu klik eksplisit pengguna lewat pemilih layar browser.
// Tidak merekam, tidak menyimpan, tidak mengekspor, dan tidak mengirim apa pun ke jaringan.
// Satu bingkai diambil, seluruh track langsung dihentikan, lalu bingkai discan lokal bila
// browser menyediakan TextDetector.
export const BATAS_TEKS = 4000;
export const MAKS_SISI = 1280;
export const UMUR_BINGKAI_MS = 120000;

export function izinLayar(izin = {}) {
  return {bolehAmbil: !!izin.layar, bolehCloud: !!izin.layar && !!izin.cloudLayar};
}

export function rapikanTeksLayar(teks, batas = BATAS_TEKS) {
  if (typeof teks !== 'string') return '';
  return teks.replace(/\s+/g, ' ').trim().slice(0, Math.max(0, batas));
}

// Menggabungkan hasil TextDetector (rawText) menjadi satu teks terbatas.
export function gabungTeksDeteksi(daftar, batas = BATAS_TEKS) {
  if (!Array.isArray(daftar)) return '';
  const bagian = [];
  let total = 0;
  for (const b of daftar) {
    const mentah = typeof b?.rawText === 'string' ? b.rawText : (typeof b?.text === 'string' ? b.text : '');
    const rapi = rapikanTeksLayar(mentah, batas);
    if (!rapi) continue;
    const sisa = batas - total - (bagian.length ? 1 : 0);
    if (sisa <= 0) break;
    bagian.push(rapi.slice(0, sisa));
    total += rapi.length + (bagian.length > 1 ? 1 : 0);
    if (total >= batas) break;
  }
  return rapikanTeksLayar(bagian.join(' '), batas);
}

function hentikanStream(stream) {
  try {
    for (const track of stream?.getTracks?.() || []) {
      try { track.stop(); } catch {}
    }
  } catch {}
}

async function teksLokal(kanvas, Deteksi) {
  if (typeof Deteksi !== 'function') return {teks: '', ocr: false};
  try {
    const detektor = new Deteksi();
    const blok = await detektor.detect(kanvas);
    return {teks: gabungTeksDeteksi(blok), ocr: true};
  } catch {
    return {teks: '', ocr: false};
  }
}

export async function tangkapLayar(opsi = {}) {
  const {
    mediaDevices = globalThis.navigator?.mediaDevices,
    dokumen = globalThis.document,
    Deteksi = globalThis.TextDetector,
    sekarang = () => Date.now(),
    maksSisi = MAKS_SISI,
    kualitas = .72,
    tungguMs = 6000,
  } = opsi;
  if (!mediaDevices?.getDisplayMedia) throw new Error('Browser ini tidak mendukung pemilih layar (getDisplayMedia).');
  if (!dokumen?.createElement) throw new Error('Dokumen tidak tersedia untuk membaca layar.');
  let stream = null, video = null;
  try {
    stream = await mediaDevices.getDisplayMedia({video: true, audio: false});
    const tracks = stream?.getTracks?.() || [];
    if (!tracks.length || !tracks.some(t => t.readyState !== 'ended')) throw new Error('Tidak ada bingkai layar yang tersedia.');
    video = dokumen.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.setAttribute?.('playsinline', '');
    video.srcObject = stream;
    await new Promise((ok, gagal) => {
      let selesai = false, timer = null;
      const beres = (fn, arg) => {
        if (selesai) return;
        selesai = true;
        clearTimeout(timer);
        video.onloadeddata = video.oncanplay = video.onerror = null;
        fn(arg);
      };
      const siap = () => beres(ok);
      video.onloadeddata = siap;
      video.oncanplay = siap;
      video.onerror = () => beres(gagal, new Error('Bingkai layar gagal dimuat.'));
      timer = setTimeout(() => beres(gagal, new Error('Waktu membaca bingkai layar habis.')), Math.max(1, tungguMs));
      try { const p = video.play?.(); if (p?.catch) p.catch(() => {}); } catch {}
      if (video.readyState >= 2 && video.videoWidth) siap();
    });
    const lw = video.videoWidth, lh = video.videoHeight;
    if (!(lw > 0 && lh > 0)) throw new Error('Layar tidak memberikan ukuran bingkai.');
    const skala = Math.min(1, Math.max(1, maksSisi) / Math.max(lw, lh));
    const lebar = Math.max(1, Math.round(lw * skala));
    const tinggi = Math.max(1, Math.round(lh * skala));
    const kanvas = dokumen.createElement('canvas');
    kanvas.width = lebar;
    kanvas.height = tinggi;
    const ctx = kanvas.getContext?.('2d');
    if (!ctx) throw new Error('Kanvas tidak tersedia untuk membaca layar.');
    ctx.drawImage(video, 0, 0, lebar, tinggi);
    let dataJpeg = '';
    try { dataJpeg = String(kanvas.toDataURL?.('image/jpeg', kualitas) || ''); } catch { dataJpeg = ''; }
    const gambar = dataJpeg.includes(',') ? dataJpeg.slice(dataJpeg.indexOf(',') + 1) : '';
    if (!gambar) throw new Error('Bingkai layar gagal diubah menjadi gambar.');
    const {teks, ocr} = await teksLokal(kanvas, Deteksi);
    return {ok: true, waktu: sekarang(), lebar, tinggi, gambar, teks, ocr};
  } catch (err) {
    if (err && (err.name === 'NotAllowedError' || err.name === 'AbortError' || err.name === 'SecurityError')) {
      throw new Error('Pembacaan layar dibatalkan; tidak ada bingkai yang diambil.');
    }
    if (err && err.name === 'NotFoundError') throw new Error('Tidak ada layar yang bisa dipilih.');
    throw err instanceof Error ? err : new Error('Gagal membaca layar.');
  } finally {
    try {
      if (video) {
        video.onloadeddata = video.oncanplay = video.onerror = null;
        video.pause?.();
        video.srcObject = null;
      }
    } catch {}
    hentikanStream(stream);
  }
}
