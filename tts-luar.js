// Mesin suara tambahan untuk paritas Project Riko: GPT-SoVITS (lokal) dan Fish Audio (cloud).
// Supertonic tetap mesin bawaan; modul ini hanya menyimpan pengaturan dan memanggil /api/tts.
export const KUNCI = 'ringly-tts-luar-v1';
export const MESIN = ['supertonic', 'sovits', 'fish'];
export const URL_SOVITS = 'http://127.0.0.1:9880/tts';
export const BAHASA = ['auto', 'id', 'en', 'zh', 'ja', 'ko', 'yue'];
export const BAWAAN = {
  mesin: 'supertonic',
  sovits: {url: URL_SOVITS, refAudio: '', promptText: '', textLang: 'auto', promptLang: 'auto'},
  fish: {kunci: '', voiceId: '', model: 's2.1-pro'},
};

const teksBersih = (v, maks = 500) => typeof v === 'string' ? v.trim().slice(0, maks) : '';
const gudangBawaan = () => typeof localStorage === 'undefined' ? null : localStorage;

// GPT-SoVITS hanya boleh diarahkan ke laptop ini, bukan URL sembarang.
export function urlLoopback(v) {
  try {
    const u = new URL(String(v).trim());
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    if (u.username || u.password) return null;
    if (!['127.0.0.1', 'localhost', '[::1]', '::1'].includes(u.hostname.toLowerCase())) return null;
    return u.href;
  } catch { return null; }
}

export function bersihkan(nilai = {}) {
  const s = nilai?.sovits || {}, f = nilai?.fish || {};
  return {
    mesin: MESIN.includes(nilai?.mesin) ? nilai.mesin : 'supertonic',
    sovits: {
      url: urlLoopback(s.url) || URL_SOVITS,
      refAudio: teksBersih(s.refAudio, 1000),
      promptText: teksBersih(s.promptText, 1000),
      textLang: BAHASA.includes(s.textLang) ? s.textLang : 'auto',
      promptLang: BAHASA.includes(s.promptLang) ? s.promptLang : 'auto',
    },
    fish: {
      kunci: teksBersih(f.kunci, 256),
      voiceId: teksBersih(f.voiceId, 128),
      model: teksBersih(f.model, 64) || BAWAAN.fish.model,
    },
  };
}

export function muat(gudang = gudangBawaan()) {
  try { return bersihkan(JSON.parse(gudang?.getItem(KUNCI) || '{}')); }
  catch { return bersihkan(); }
}

export function simpan(nilai, gudang = gudangBawaan()) {
  const bersih = bersihkan(nilai);
  try { gudang?.setItem(KUNCI, JSON.stringify(bersih)); } catch {}
  return bersih;
}

export function siapPakai(nilai, {cloudTeks = true} = {}) {
  const c = bersihkan(nilai);
  if (c.mesin === 'sovits') {
    if (!c.sovits.refAudio) return {siap: false, alasan: 'Path audio referensi GPT-SoVITS belum diisi.'};
    return {siap: true, alasan: 'GPT-SoVITS lokal siap dicoba lewat ' + c.sovits.url + '.'};
  }
  if (c.mesin === 'fish') {
    if (!c.fish.kunci) return {siap: false, alasan: 'Kunci API Fish Audio belum diisi.'};
    if (!c.fish.voiceId) return {siap: false, alasan: 'Voice ID Fish Audio belum diisi.'};
    if (!cloudTeks) return {siap: false, alasan: 'Izin "Kirim teks ke cloud" mati, jadi Fish Audio tidak dipakai.'};
    return {siap: true, alasan: 'Fish Audio siap dicoba; teks akan dikirim ke cloud.'};
  }
  return {siap: true, alasan: 'Supertonic lokal (bawaan).'};
}

// Fish Audio mengirim WAV dengan ukuran data/RIFF palsu; browser percaya header itu lalu tidak pernah
// mengakhiri audio. Salin potongan PCM yang benar-benar ada dan tulis ulang ukuran RIFF/data.
export function perbaikiWav(arrayBuffer) {
  const b = new Uint8Array(arrayBuffer);
  if (b.length < 44) return null;
  const dv = new DataView(arrayBuffer);
  const tag = (o, s) => [...s].every((c, i) => b[o + i] === c.charCodeAt(0));
  if (!tag(0, 'RIFF') || !tag(8, 'WAVE')) return null;
  let offset = 12, dataOffset = -1, dataSize = 0;
  while (offset + 8 <= b.length) {
    const id = String.fromCharCode(b[offset], b[offset + 1], b[offset + 2], b[offset + 3]);
    const size = dv.getUint32(offset + 4, true);
    if (id === 'data') {
      dataOffset = offset + 8;
      const tersisa = b.length - dataOffset;
      dataSize = (size === 0 || size === 0xFFFFFFFF || size > tersisa) ? tersisa : size;
      break;
    }
    const lompat = 8 + size + (size % 2);
    if (!Number.isFinite(lompat) || lompat <= 0 || offset + lompat > b.length) break;
    offset += lompat;
  }
  if (dataOffset < 0 || dataSize <= 0) return null;
  const salin = b.slice(0, dataOffset + dataSize);
  const out = new DataView(salin.buffer);
  out.setUint32(4, salin.length - 8, true);
  out.setUint32(dataOffset - 4, dataSize, true);
  return salin;
}

export async function sintesis(nilai, teks, {fetchImpl = globalThis.fetch, signal, cloudTeks = true} = {}) {
  const c = bersihkan(nilai);
  const bersih = typeof teks === 'string' ? teks.trim() : '';
  if (!bersih) throw new Error('Teks kosong.');
  if (c.mesin === 'supertonic') throw new Error('Supertonic diputar lewat jalur lokal bawaan.');
  const cek = siapPakai(c, {cloudTeks});
  if (!cek.siap) throw new Error(cek.alasan);
  if (typeof fetchImpl !== 'function') throw new Error('fetch tidak tersedia.');
  const body = c.mesin === 'sovits'
    ? {mesin: 'sovits', url: c.sovits.url, text: bersih, text_lang: c.sovits.textLang,
        ref_audio_path: c.sovits.refAudio, prompt_text: c.sovits.promptText, prompt_lang: c.sovits.promptLang}
    : {mesin: 'fish', kunci: c.fish.kunci, voiceId: c.fish.voiceId, model: c.fish.model, text: bersih};
  const batas = AbortSignal.timeout(120000);
  const sinyal = signal ? AbortSignal.any([signal, batas]) : batas;
  let r;
  try {
    r = await fetchImpl('/api/tts', {
      method: 'POST', headers: {'Content-Type': 'application/json', 'X-Ringly-Local': '1'},
      body: JSON.stringify(body), signal: sinyal,
    });
  } catch (e) {
    if (e?.name === 'AbortError') throw e;
    throw new Error('Server suara lokal tidak bisa dihubungi. Jalankan Ringly lewat server.ps1.');
  }
  if (!r.ok) {
    let pesan = '';
    try { pesan = (await r.text()).slice(0, 180); } catch {}
    if (c.fish.kunci) pesan = pesan.split(c.fish.kunci).join('[kunci disembunyikan]');
    const nama = c.mesin === 'fish' ? 'Fish Audio' : 'GPT-SoVITS';
    throw new Error(nama + ' gagal' + (r.status ? ' (' + r.status + ')' : '') + (pesan ? ': ' + pesan : ''));
  }
  const buf = await r.arrayBuffer();
  const benar = perbaikiWav(buf);
  if (!benar || benar.length <= 44) throw new Error('Balasan mesin suara bukan WAV yang valid.');
  return {blob: new Blob([benar], {type: 'audio/wav'}), rate: 1, mesin: c.mesin};
}

export async function cekSovits(nilai, {fetchImpl = globalThis.fetch, signal} = {}) {
  const c = bersihkan(nilai);
  const url = c.sovits.url;
  if (typeof fetchImpl !== 'function') return {ok: false, alasan: 'fetch tidak tersedia.'};
  const sinyal = signal ? AbortSignal.any([signal, AbortSignal.timeout(3500)]) : AbortSignal.timeout(3500);
  try {
    const r = await fetchImpl('/api/tts?cek=sovits&url=' + encodeURIComponent(url), {
      headers: {'X-Ringly-Local': '1'}, signal: sinyal,
    });
    const j = await r.json().catch(() => null);
    if (r.ok && j?.ok) return {ok: true, alasan: 'GPT-SoVITS menjawab di ' + url + '.'};
    return {ok: false, alasan: j?.alasan || 'GPT-SoVITS belum menjawab di ' + url + '.'};
  } catch {
    return {ok: false, alasan: 'Server Ringly tidak bisa memeriksa GPT-SoVITS.'};
  }
}
