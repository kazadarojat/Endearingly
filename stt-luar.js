// Pendengaran tambahan: Groq Whisper (cloud) sebagai alternatif Qwen3-ASR lokal,
// mengikuti pilihan asr local|groq milik Project Riko. Bawaan tetap lokal.
import {wav} from './stt.js';

export const KUNCI = 'ringly-stt-luar-v1';
export const URL_GROQ = 'https://api.groq.com/openai/v1/audio/transcriptions';
export const MESIN = ['lokal', 'groq'];
export const BAWAAN = {mesin: 'lokal', groq: {kunci: '', model: 'whisper-large-v3-turbo', bahasa: 'id'}};

const teksBersih = (v, maks = 500) => typeof v === 'string' ? v.trim().slice(0, maks) : '';
const gudangBawaan = () => typeof localStorage === 'undefined' ? null : localStorage;

export function bersihkan(nilai = {}) {
  const g = nilai?.groq || {};
  const bahasa = teksBersih(g.bahasa, 12).toLowerCase();
  return {
    mesin: MESIN.includes(nilai?.mesin) ? nilai.mesin : 'lokal',
    groq: {
      kunci: teksBersih(g.kunci, 256),
      model: teksBersih(g.model, 80) || BAWAAN.groq.model,
      bahasa: /^[a-z]{2,3}(-[a-z0-9]{2,8})?$/.test(bahasa) ? bahasa : BAWAAN.groq.bahasa,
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

export function siapPakai(nilai, {bolehAmbil = true, bolehCloud = true} = {}) {
  const c = bersihkan(nilai);
  if (c.mesin !== 'groq') return {siap: true, alasan: 'Qwen3-ASR lokal (bawaan).'};
  if (!bolehAmbil) return {siap: false, alasan: 'Izin "Ambil mikrofon" mati.'};
  if (!bolehCloud) return {siap: false, alasan: 'Izin "Kirim teks ke cloud" dan "Kirim audio mikrofon ke cloud (STT Groq)" belum aktif.'};
  if (!c.groq.kunci) return {siap: false, alasan: 'Kunci API Groq belum diisi.'};
  if (!c.groq.model) return {siap: false, alasan: 'Model Groq belum diisi.'};
  return {siap: true, alasan: 'Groq Whisper siap; potongan audio akan dikirim ke cloud.'};
}

export function aktif(nilai, izin = {}) {
  return bersihkan(nilai).mesin === 'groq' && siapPakai(nilai, izin).siap;
}

const samarkan = (pesan, kunci) => kunci ? String(pesan).split(kunci).join('[kunci disembunyikan]') : String(pesan);

export async function transkripsi(samples, nilai, {fetchImpl = globalThis.fetch, signal, bolehAmbil = true, bolehCloud = true} = {}) {
  const c = bersihkan(nilai);
  if (c.mesin !== 'groq') throw new Error('Mesin STT bukan Groq.');
  const cek = siapPakai(c, {bolehAmbil, bolehCloud});
  if (!cek.siap) throw new Error(cek.alasan);
  if (typeof fetchImpl !== 'function') throw new Error('fetch tidak tersedia.');
  const bytes = wav(samples);
  const form = new FormData();
  form.append('file', new Blob([bytes], {type: 'audio/wav'}), 'ringly.wav');
  form.append('model', c.groq.model);
  if (c.groq.bahasa) form.append('language', c.groq.bahasa);
  const batas = AbortSignal.timeout(60000);
  const sinyal = signal ? AbortSignal.any([signal, batas]) : batas;
  let r;
  try {
    r = await fetchImpl(URL_GROQ, {
      method: 'POST', headers: {Authorization: 'Bearer ' + c.groq.kunci}, body: form, signal: sinyal,
    });
  } catch (e) {
    if (e?.name === 'AbortError') throw e;
    throw new Error(samarkan('STT Groq tidak bisa dihubungi: ' + (e?.message || 'jaringan gagal'), c.groq.kunci).slice(0, 240));
  }
  const mentah = await r.text();
  let json = null;
  try { json = JSON.parse(mentah); } catch {}
  if (!r.ok) {
    const pesan = json?.error?.message || mentah || 'permintaan ditolak';
    throw new Error(samarkan('STT Groq gagal (' + r.status + '): ' + pesan, c.groq.kunci).slice(0, 240));
  }
  const teks = typeof json?.text === 'string' ? json.text : mentah;
  return teks.replace(/\s+/g, ' ').trim();
}
