// Pendengaran Ringly: potong ucapan dari mikrofon, lalu tuliskan lewat Qwen3-ASR lokal (llama-server).
const URL_STT = 'http://127.0.0.1:8766';
const RATE = 16000, CHUNK = 2048, DETIK = CHUNK / RATE;

export async function siap(tunggu = 60000, signal) {
  const batas = Date.now() + tunggu;
  do {
    if (signal?.aborted) return false;
    try {
      const sinyal = signal ? AbortSignal.any([signal, AbortSignal.timeout(2000)]) : AbortSignal.timeout(2000);
      const r = await fetch(URL_STT + '/health', {signal: sinyal});
      if (r.ok) return true;          // 503 = model masih dimuat
    } catch { }                       // server mungkin belum selesai menyala
    if (signal?.aborted) return false;
    await new Promise(r => setTimeout(r, 1000));
  } while (Date.now() < batas);
  return false;
}

export function wav(samples) {
  const v = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const tulis = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  tulis(0, 'RIFF'); v.setUint32(4, 36 + samples.length * 2, true); tulis(8, 'WAVEfmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  tulis(36, 'data'); v.setUint32(40, samples.length * 2, true);
  samples.forEach((s, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 32767, true));
  return new Uint8Array(v.buffer);
}

export async function tulisUcapan(samples, signal) {
  const bytes = wav(samples);
  let biner = '';
  for (let i = 0; i < bytes.length; i += 32768) biner += String.fromCharCode(...bytes.subarray(i, i + 32768));
  const sinyal = signal ? AbortSignal.any([signal, AbortSignal.timeout(30000)]) : AbortSignal.timeout(30000);
  const r = await fetch(URL_STT + '/v1/chat/completions', {
    method: 'POST', headers: {'Content-Type': 'application/json'}, signal: sinyal,
    body: JSON.stringify({temperature: 0, max_tokens: 256, messages: [{role: 'user', content: [
      {type: 'input_audio', input_audio: {data: btoa(biner), format: 'wav'}}]}]})});
  if (!r.ok) throw new Error('STT ' + r.status);
  const teks = (await r.json()).choices[0].message.content;
  // jawaban model: "language Indonesian<asr_text>isi ucapan"
  const isi = (teks.includes('<asr_text>') ? teks.split('<asr_text>')[1] : teks).trim();
  return /[a-z0-9]/i.test(isi) ? isi : '';   // hening kadang ditulis sebagai aksara lain
}

// pemotong ucapan: mulai saat suara jelas di atas kebisingan, selesai setelah hening 0,8 detik
export function pemotong(selesai) {
  let lantai = 0.004, awal = [], rekam = null, hening = 0, bersuara = 0, keras = 0;
  const ulang = () => { awal = []; rekam = null; hening = bersuara = keras = 0; };
  const gabung = () => { const h = new Float32Array(rekam.length * CHUNK); rekam.forEach((p, i) => h.set(p, i * CHUNK)); return h; };
  return {
    ulang,
    get menangkap() { return !!rekam; },
    sejauhIni() { return rekam && gabung(); },
    masuk(data) {
      const rms = Math.sqrt(data.reduce((a, v) => a + v * v, 0) / data.length);
      const bunyi = rms > Math.max(lantai * 3, 0.012);
      const potong = data.slice();
      if (!rekam) {
        if (!bunyi) lantai = lantai * 0.95 + rms * 0.05;
        awal.push(potong);
        if (awal.length > 4) awal.shift();
        keras = bunyi ? keras + 1 : 0;
        if (keras >= 2) { rekam = awal; awal = []; bersuara = keras; hening = 0; }
        return rms;
      }
      rekam.push(potong);
      if (bunyi) { bersuara++; hening = 0; } else hening++;
      if (hening * DETIK >= 0.8 || rekam.length * DETIK >= 20) {
        const hasil = gabung();
        const cukup = bersuara * DETIK >= 0.3;   // abaikan ketukan dan klik
        ulang();
        if (cukup) selesai(hasil);
      }
      return rms;
    }
  };
}

export async function mulaiRekam(tiapPotong) {
  const stream = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: true, noiseSuppression: true, autoGainControl: true}});
  const ctx = new AudioContext({sampleRate: RATE});
  const node = ctx.createScriptProcessor(CHUNK, 1, 1);
  node.onaudioprocess = e => tiapPotong(e.inputBuffer.getChannelData(0));
  ctx.createMediaStreamSource(stream).connect(node);
  node.connect(ctx.destination);
  await ctx.resume();
  return {stream, ctx, node};
}
