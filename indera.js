// Sensor Ringly: kamera dan mikrofon sebagai dua subsistem terpisah yang dapat dihentikan sendiri.
// Modul ini tidak mengurus memori, izin tindakan, atau renderer; izin data diperiksa lewat fungsi boleh().

import {buatPengamatan, buatPelacakVisual, MASA_BERLAKU, segar} from './pengamatan.js';
import {analisisSuara} from './suara.js';

export const AMBANG_BARGE_IN = 0.09;
export const DURASI_BARGE_IN = 0.35;

// Barge-in hanya mendeteksi suara saat Ringly bicara pada mode 'henti' dengan echo cancellation.
export function bargeInDideteksi({rms = 0, mode = 'antre', talking = false, aec = false, akumulasi = 0, dt = 0.02} = {}) {
  if (!talking || mode !== 'henti') return {akumulasi: 0, sela: false, aecKurang: false};
  if (!aec) return {akumulasi: 0, sela: false, aecKurang: true};
  const langkah = Math.max(0, dt);
  const naik = rms > AMBANG_BARGE_IN ? akumulasi + langkah : Math.max(0, akumulasi - langkah * .5);
  return {akumulasi: naik >= DURASI_BARGE_IN ? 0 : naik, sela: naik >= DURASI_BARGE_IN, aecKurang: false};
}

export function buatKamera({video, kanvas, state: S, boleh, saatPengamatan = () => {}, saatStatus = () => {},
  imporEyes = null, daftarKenalan = () => []}) {
  let stream = null, modul = null, detektor = null, melihat = false, hasilAkhir = null;
  let loopGambar = null, loopLihat = null, generasi = 0;
  let lajuLihat = 150;
  const pelacak = buatPelacakVisual();
  const bolehKenali = () => boleh('kamera') && boleh('kenali');
  const hapusEmbedding = hasil => {
    if (Array.isArray(hasil?.face)) for (const f of hasil.face) if (f && typeof f === 'object') delete f.embedding;
  };

  const hentikanLoop = () => {
    if (loopGambar) { clearInterval(loopGambar); loopGambar = null; }
    if (loopLihat) { clearInterval(loopLihat); loopLihat = null; }
  };

  function hentikanPenglihatan() {
    const lama = detektor;
    try { lama?.stop?.(); } catch {}
    detektor = null;
    if (S.detector === lama) S.detector = null;
    hasilAkhir = null;
    pelacak.reset();
  }

  function hentikan() {
    generasi++;
    hentikanLoop();
    hapusEmbedding(hasilAkhir);
    pelacak.reset();
    if (S.sight && typeof S.sight === 'object') S.sight.dikenal = null;
    if (stream) {
      try { stream.getTracks().forEach(t => t.stop()); } catch {}
      stream = null;
    }
    if (S.stream) S.stream = null;
    try { video.srcObject = null; } catch {}
  }

  function matikan() {
    hentikan();
    hentikanPenglihatan();
    S.sight = null;
    S.sightAt = 0;
  }

  function lupakanWajah() {
    hapusEmbedding(hasilAkhir);
    if (S.sight && typeof S.sight === 'object') S.sight.dikenal = null;
    pelacak.lupakanIdentitas?.();
  }

  function potret() {
    if (!boleh('kamera') || !stream || !detektor) return {ok: false, alasan: 'Kamera belum aktif.'};
    if (!boleh('kenali')) return {ok: false, alasan: 'Aktifkan izin "Kenali orang di kamera" dulu.'};
    if (!hasilAkhir || Date.now() - (S.sightAt || 0) > 1500) return {ok: false, alasan: 'Belum ada tangkapan wajah terbaru.'};
    const wajah = Array.isArray(hasilAkhir.face) ? hasilAkhir.face.filter(Boolean) : [];
    if (!wajah.length) return {ok: false, alasan: 'Wajah belum terlihat.'};
    if (wajah.length !== 1) return {ok: false, alasan: 'Hanya boleh ada satu orang saat mendaftarkan wajah.'};
    const f = wajah[0];
    if ((f.score ?? 0) < 0.6) return {ok: false, alasan: 'Wajah belum jelas; coba lagi.'};
    const b = f.box;
    if (!Array.isArray(b) || !((b[2] ?? 0) >= 120) || !((b[3] ?? 0) >= 120)) return {ok: false, alasan: 'Dekatkan wajah ke kamera.'};
    if (S.sight?.banyakOrang || (S.sight?.wajah?.jumlah ?? 1) !== 1) return {ok: false, alasan: 'Pastikan hanya satu orang di depan kamera.'};
    if (S.sight?.kualitas?.cahaya !== 'baik') return {ok: false, alasan: 'Pencahayaan belum cukup baik.'};
    if (!Array.isArray(f.embedding) || f.embedding.length < 64) return {ok: false, alasan: 'Ciri wajah belum siap; tunggu sebentar lalu coba lagi.'};
    return {ok: true, embedding: f.embedding};
  }

  async function mulai(id) {
    if (!boleh('kamera')) throw new Error('Izin kamera dimatikan');
    hentikan();
    const g = ++generasi;
    const s = await navigator.mediaDevices.getUserMedia({video: id ? {deviceId: {exact: id}} : true});
    if (g !== generasi || !boleh('kamera')) {
      try { s.getTracks().forEach(t => t.stop()); } catch {}
      throw new Error('Izin kamera dimatikan');
    }
    stream = s;
    S.stream = s;
    video.srcObject = s;
    await video.play();
    if (!loopGambar) loopGambar = setInterval(() => {
      if (modul && stream && boleh('kamera') && video.readyState >= 2) modul.gambar(kanvas, video, hasilAkhir);
    }, 50);
    if (!loopLihat) loopLihat = setInterval(lihat, lajuLihat);
    return s;
  }

  // mode hemat: jarak antar pengamatan bisa diperlebar tanpa mematikan kamera
  function setLaju(ms) {
    lajuLihat = Math.max(100, Number(ms) || 150);
    if (loopLihat) { clearInterval(loopLihat); loopLihat = setInterval(lihat, lajuLihat); }
  }

  async function muatPenglihatan() {
    if (!boleh('kamera')) throw new Error('Izin kamera dimatikan');
    modul ||= await (imporEyes ? imporEyes() : import('/eyes.js'));
    if (!boleh('kamera')) throw new Error('Izin kamera dimatikan');
    detektor = await modul.muat();
    S.detector = detektor;
    if (!boleh('kamera')) { hentikanPenglihatan(); throw new Error('Izin kamera dimatikan'); }
    return modul;
  }

  async function lihat() {
    if (!boleh('kamera') || !stream || !modul || !detektor || video.readyState < 2 || melihat) return;
    melihat = true;
    const g = generasi;
    try {
      const t0 = performance.now();
      const izinAwal = bolehKenali();
      const hasil = await detektor.detect(video, {embedding: izinAwal});
      if (g !== generasi || !boleh('kamera') || !stream) return;
      const izinSekarang = bolehKenali();
      if (!izinSekarang) hapusEmbedding(hasil);
      hasilAkhir = hasil;
      let ringkasan;
      try {
        ringkasan = izinSekarang
          ? modul.rangkum(hasil, {kenali: true, daftarKenalan: daftarKenalan() || []})
          : modul.rangkum(hasil);
      } catch {
        ringkasan = modul.rangkum(hasil);
      }
      S.sight = pelacak.perbarui(ringkasan, Date.now());
      S.sightAt = Date.now();
      saatPengamatan(hasil, S.sight, performance.now() - t0);
    } catch (e) {
      if (g === generasi && boleh('kamera') && stream) saatStatus('Penglihatan gagal: ' + e.message);
    } finally { melihat = false; }
  }

  return {
    mulai, muatPenglihatan, setLaju, lihat, hentikan, hentikanPenglihatan, matikan, potret, lupakanWajah,
    get nama() { return 'kamera'; },
    get aktif() { return !!stream && boleh('kamera'); },
    get stream() { return stream; },
    get modul() { return modul; },
    get detektor() { return detektor; },
  };
}

export function buatMikrofon({state: S, el, boleh, catat, dengar, berubah = () => {}, note = () => {},
  stt = null, recognition = null, mediaDevices = null, AudioContext: AudioCtx = null,
  analisis = analisisSuara, masaSuara = MASA_BERLAKU.mikrofon, sekarang = () => Date.now(),
  modeBargeIn = null, saatBargeIn = () => {}, aec = false, luar = null}) {
  let rec = null, rekam = null, meter = null, sementara = null, ucapan = 0;
  let transcribing = false, generasi = 0, siapCtl = null, timerLanjut = null;
  let pttRekam = null, pttRecAktif = false;
  let mulaiJanji = null, mulaiGen = -1;
  let aecTersedia = aec === true, catatanAec = false;
  const modeSela = () => typeof modeBargeIn === 'function' ? modeBargeIn() : (modeBargeIn || 'antre');
  const nav = mediaDevices || (typeof navigator !== 'undefined' ? navigator.mediaDevices : null);
  const CtxAudio = AudioCtx || (typeof AudioContext !== 'undefined' ? AudioContext : null);

  const hentikanRekam = () => {
    if (!rekam) return;
    const h = rekam;
    rekam = null;
    try { h.node?.disconnect?.(); } catch {}
    try { h.stream?.getTracks?.().forEach(t => t.stop()); } catch {}
    try { h.ctx?.close?.(); } catch {}
  };

  const stopMeter = () => {
    if (!meter) return;
    const m = meter;
    meter = null;
    clearInterval(m.timer);
    try { m.stream?.getTracks?.().forEach(t => t.stop()); } catch {}
    try { m.ctx?.close?.(); } catch {}
  };

  function setupRecognition() {
    if (rec) return true;
    if (recognition === false) return false;
    const R = recognition || (typeof SpeechRecognition !== 'undefined' && SpeechRecognition) ||
      (typeof webkitSpeechRecognition !== 'undefined' && webkitSpeechRecognition) || null;
    if (!R) { note('Browser ini tidak bisa mendengar; pakai Edge/Chrome, atau ketik saja.'); return false; }
    rec = new R();
    S.rec = rec;
    rec.lang = 'id-ID';
    rec.interimResults = true;
    rec.onstart = () => { S.listening = true; berubah(); };
    rec.onresult = e => {
      const r = e.results[e.results.length - 1], text = r[0].transcript;
      if (r.isFinal) {
        const waktu = sekarang();
        const keyakinan = typeof r[0]?.confidence === 'number' && Number.isFinite(r[0].confidence) ? r[0].confidence : null;
        const obs = buatPengamatan({sumber: 'mikrofon', waktu, berlakuMs: masaSuara, tersedia: true,
          kualitas: {status: 'terbatas', jenis: 'pengenalan_browser', cukup: false, alasan: ['tanpa fitur akustik dari pengenalan browser']},
          keyakinan, data: {teks: text || null, fitur: null, emosi: null, batas: 'Transkripsi browser tanpa fitur akustik; bukan emosi.'}});
        S.pengamatanSuara = obs; S.ucapan = text || null; S.ucapanAt = waktu;
        catat(text); dengar(text, obs);
      } else el('heard').textContent = text + ' …';
    };
    rec.onerror = e => {
      if (!['no-speech', 'aborted'].includes(e.error)) { S.micError = e.error; note('Mikrofon: ' + e.error); }
      if (e.error === 'not-allowed') { rec = null; S.rec = null; }
    };
    rec.onend = () => {
      S.listening = false;
      berubah();
      clearTimeout(timerLanjut);
      if (boleh('mikrofon')) timerLanjut = setTimeout(listen, 400);
    };
    return true;
  }

  function listen() {
    if (!boleh('mikrofon') || !S.awake || S.talking || S.busy || !rec) return;
    try { rec.start(); } catch {}
  }

  function mulaiLocal(m, g, {pratinjau = true} = {}) {
    let jeda = 0, terakhir = 0, selaAkumulasi = 0;
    let pttAktif = false, pttChunks = [];
    ucapan = 0;
    catatanAec = false;
    const proses = async samples => {
      if (g !== generasi || !boleh('mikrofon')) return;
      S.transcribing = transcribing = true;
      ucapan++;
      sementara?.abort(); sementara = null;
      const mulai = performance.now();
      const waktuUcap = sekarang();
      let hasilAnalisis = null;
      try { hasilAnalisis = analisis(samples, {teks: null, waktu: waktuUcap, berlakuMs: masaSuara}); }
      catch (err) { note('Analisis suara: ' + err.message); }
      try {
        const text = await m.tulisUcapan(samples);
        if (g !== generasi || !boleh('mikrofon')) { S.transcribing = transcribing = false; return; }
        S.transcribing = transcribing = false;
        S.sttMs = performance.now() - mulai;
        const teksBersih = typeof text === 'string' ? text.trim() : '';
        let dasar = hasilAnalisis;
        if (!dasar || dasar.sumber !== 'mikrofon' || !dasar.tersedia || dasar.waktu === null || dasar.waktu === undefined) {
          dasar = buatPengamatan({sumber: 'mikrofon', waktu: waktuUcap, berlakuMs: masaSuara, tersedia: true,
            kualitas: {status: 'tidak diketahui', cukup: false, alasan: ['analisis akustik tidak tersedia']},
            keyakinan: null, data: {teks: null, fitur: null, emosi: null, batas: 'Fitur akustik tidak tersedia; transkripsi tetap dipakai.'}});
        }
        const obs = {...dasar, data: {...(dasar.data || {}), teks: teksBersih || null}};
        if (!segar(obs, sekarang())) {
          el('heard').textContent = '';
          note('Transkripsi lama diabaikan; tidak dianggap ucapan baru.');
          return;
        }
        S.pengamatanSuara = obs;
        S.ucapan = teksBersih || null;
        S.ucapanAt = obs.waktu;
        S.mulaiRespon = teksBersih ? mulai : 0;
        catat(text, (samples.length / 16000).toFixed(1) + ' dtk suara, diproses ' + ((performance.now() - mulai) / 1000).toFixed(1) + ' dtk');
        if (teksBersih) dengar(teksBersih, obs);
      } catch (e) {
        if (g !== generasi) return;
        S.transcribing = transcribing = false;
        el('heard').textContent = '';
        note('STT: ' + e.message);
      }
    };
    const potong = m.pemotong(proses);
    const pttMulai = () => {
      if (pttAktif) return false;
      if (g !== generasi || !boleh('mikrofon')) return false;
      if (S.talking || S.busy || transcribing) return false;
      pttAktif = true;
      pttChunks = [];
      S.pttAktif = true;
      sementara?.abort(); sementara = null;
      jeda = 0;
      potong.ulang();
      S.listening = true;
      S.capturing = true;
      return true;
    };
    const pttSelesai = async () => {
      if (!pttAktif) return false;
      pttAktif = false;
      S.pttAktif = false;
      const potongan = pttChunks;
      pttChunks = [];
      S.capturing = false;
      let total = 0;
      for (const p of potongan) total += p.length;
      if (!potongan.length || total < 16000 * 0.2) {
        note('Tahan bicara terlalu singkat; tahan tombol sedikit lebih lama.');
        berubah();
        return false;
      }
      const samples = new Float32Array(total);
      let offset = 0;
      for (const p of potongan) { samples.set(p, offset); offset += p.length; }
      await proses(samples);
      berubah();
      return true;
    };
    return Promise.resolve(m.mulaiRekam(data => {
      if (g !== generasi || !boleh('mikrofon')) return;
      const rms = Math.sqrt(data.reduce((a, v) => a + v * v, 0) / data.length);
      el('level').style.width = Math.min(100, rms * 600) + '%';
      // tahan-untuk-bicara: semua potongan dikumpulkan utuh, VAD dan selaan dilewati
      if (pttAktif) {
        pttChunks.push(data.slice());
        S.listening = true;
        S.capturing = true;
        return;
      }
      const deteksi = bargeInDideteksi({rms, mode: modeSela(), talking: !!(S.talking && !S.busy),
        aec: aecTersedia, akumulasi: selaAkumulasi, dt: data.length / 16000});
      selaAkumulasi = deteksi.akumulasi;
      if (deteksi.aecKurang && !catatanAec) {
        catatanAec = true;
        note('Selaan nonaktif: browser tidak menyediakan echo cancellation; mikrofon tidak merekam saat Ringly bicara.');
      }
      if (deteksi.sela) {
        potong.ulang(); sementara?.abort(); sementara = null; jeda = 0;
        saatBargeIn();
      }
      if (S.talking || S.busy || transcribing) { jeda = Date.now() + 500; potong.ulang(); sementara?.abort(); sementara = null; }
      if (Date.now() >= jeda) potong.masuk(data);
      S.listening = true;
      S.capturing = potong.menangkap;
      if (pratinjau && S.capturing && !sementara && !transcribing && Date.now() - terakhir > 900) {
        const id = ucapan, bagian = potong.sejauhIni();
        if (bagian.length < 16000 * 0.8) return;
        terakhir = Date.now();
        const ctl = sementara = new AbortController();
        m.tulisUcapan(bagian, ctl.signal)
          .then(t => { if (id === ucapan && g === generasi && t) el('heard').textContent = t + ' …'; })
          .catch(() => {})
          .finally(() => { if (sementara === ctl) sementara = null; });
      }
    })).then(h => {
      if (g !== generasi || !boleh('mikrofon')) {
        try { h?.stream?.getTracks?.().forEach(t => t.stop()); } catch {}
        try { h?.ctx?.close?.(); } catch {}
        return;
      }
      const rangkaian = h?.stream?.getAudioTracks?.()?.[0];
      const setelan = rangkaian?.getSettings?.();
      if (typeof setelan?.echoCancellation === 'boolean') aecTersedia = setelan.echoCancellation;
      rekam = h;
      pttRekam = {mulai: pttMulai, selesai: pttSelesai};
    });
  }

  async function startMeter(g) {
    if (!boleh('mikrofon') || !nav) return;
    try {
      const stream = await nav.getUserMedia({audio: true});
      if (g !== generasi || !boleh('mikrofon')) { stream.getTracks().forEach(t => t.stop()); return; }
      const ctx = new CtxAudio(), an = ctx.createAnalyser();
      ctx.createMediaStreamSource(stream).connect(an);
      const data = new Float32Array(an.fftSize);
      const timer = setInterval(() => {
        if (!boleh('mikrofon')) return;
        an.getFloatTimeDomainData(data);
        const rms = Math.sqrt(data.reduce((a, v) => a + v * v, 0) / data.length);
        el('level').style.width = Math.min(100, rms * 600) + '%';
      }, 80);
      meter = {stream, ctx, timer};
    } catch (e) { S.micError = e.name; berubah(); }
  }

  function matikan() {
    generasi++;
    siapCtl?.abort(); siapCtl = null;
    clearTimeout(timerLanjut); timerLanjut = null;
    try { rec?.abort?.(); } catch {}
    sementara?.abort(); sementara = null;
    pttRekam = null;
    pttRecAktif = false;
    S.pttAktif = false;
    S.listening = false;
    S.capturing = false;
    S.transcribing = transcribing = false;
    S.sttWait = null;
    hentikanRekam();
    stopMeter();
    berubah();
  }

  async function mulaiInti() {
    if (!boleh('mikrofon')) {
      S.micError = 'izin';
      el('micstate').textContent = 'Mikrofon dimatikan oleh izin';
      berubah();
      return;
    }
    matikan();
    const g = ++generasi;
    S.micError = null;
    let m = stt;
    let pakaiLuarAsync = false;
    try {
      if (!m) {
        el('micstate').textContent = S.sttWait = 'Memuat pendengaran Ringly...';
        berubah();
        m = await import('/stt.js');
      }
      if (g !== generasi || !boleh('mikrofon')) return;
      const pakaiLuar = !!(luar && luar.aktif?.());
      if (luar?.dipilih?.() && !pakaiLuar) {
        note('STT cloud tidak aktif: ' + (luar.alasan?.() || 'izin atau kunci belum lengkap') + '; memakai STT lokal/Edge.');
      }
      if (pakaiLuar) {
        pakaiLuarAsync = true;
        S.sttWait = null;
        berubah();
        const adapter = {
          pemotong: m.pemotong, mulaiRekam: m.mulaiRekam,
          tulisUcapan: (samples, signal) => luar.transkripsi(samples, signal),
        };
        await mulaiLocal(adapter, g, {pratinjau: false});
        if (g !== generasi || !boleh('mikrofon')) return;
        berubah();
        return;
      }
      siapCtl = new AbortController();
      const tersedia = await m.siap(undefined, siapCtl.signal);
      siapCtl = null;
      if (g !== generasi || !boleh('mikrofon')) return;
      if (tersedia) {
        await mulaiLocal(m, g);
        if (g !== generasi || !boleh('mikrofon')) return;
        S.sttWait = null;
        berubah();
        return;
      }
      note('STT lokal belum jalan, pakai pendengaran Edge');
    } catch (e) {
      if (g !== generasi || !boleh('mikrofon')) return;
      note((pakaiLuarAsync ? 'STT cloud gagal' : 'STT lokal gagal') + ' (' + e.message + '), pakai pendengaran Edge');
    }
    S.sttWait = null;
    if (g !== generasi || !boleh('mikrofon')) return;
    if (setupRecognition()) { startMeter(g); listen(); }
  }

  function mulai() {
    const jalankan = mulaiInti();
    const gen = generasi;
    const selesai = jalankan.finally(() => { if (mulaiJanji === selesai) mulaiJanji = null; });
    mulaiJanji = selesai;
    mulaiGen = gen;
    return selesai;
  }

  async function pastikanSiap() {
    if (!boleh('mikrofon') || S.awake === false) return false;
    if (pttRekam || rec || rekam || meter) return true;
    if (S.talking || S.busy || S.transcribing) return false;
    let target = (mulaiJanji && mulaiGen === generasi) ? mulaiJanji : mulai();
    for (let putaran = 0; putaran < 3; putaran++) {
      try { await target; } catch { return false; }
      if (pttRekam || rec || rekam || meter) return true;
      if (!boleh('mikrofon') || S.awake === false) return false;
      if (mulaiJanji && mulaiGen === generasi && mulaiJanji !== target) { target = mulaiJanji; continue; }
      return false;
    }
    return !!(pttRekam || rec || rekam || meter);
  }

  function jedaBicara() {
    try { rec?.abort?.(); } catch {}
  }

  function mulaiPTT() {
    if (!boleh('mikrofon')) { note('Izin mikrofon mati.'); return false; }
    if (S.awake === false) { note('Bangunkan Ringly dulu sebelum bicara.'); return false; }
    if (S.talking || S.busy || S.transcribing || S.pttAktif) return false;
    if (pttRekam) {
      const ok = pttRekam.mulai();
      if (ok) { S.pttAktif = true; berubah(); }
      return ok;
    }
    if (rec && !pttRecAktif) {
      pttRecAktif = true;
      S.pttAktif = true;
      try { rec.start(); } catch {}
      berubah();
      return true;
    }
    note('Mikrofon belum siap; tunggu sebentar lalu tahan lagi.');
    return false;
  }

  async function selesaiPTT() {
    if (pttRekam) {
      const ok = await pttRekam.selesai();
      S.pttAktif = false;
      berubah();
      return ok;
    }
    if (pttRecAktif) {
      pttRecAktif = false;
      S.pttAktif = false;
      try { rec?.stop?.(); } catch {}
      berubah();
      return true;
    }
    return false;
  }

  return {
    mulai, pastikanSiap, setupRecognition, listen, jedaBicara, matikan, mulaiLocal, startMeter, mulaiPTT, selesaiPTT,
    lanjutDengar: listen,
    get nama() { return 'mikrofon'; },
    get aktif() { return (!!rec || !!rekam || !!meter) && boleh('mikrofon'); },
    get rec() { return rec; },
    get rekam() { return rekam; },
    get meter() { return meter; },
  };
}
