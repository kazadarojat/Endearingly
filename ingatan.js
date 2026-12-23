import {boleh} from './kebijakan.js';

let data = null, antrean = Promise.resolve();
// Operasi tulis menghormati izin menyimpan; operasi baca, hapus, dan pengaturan izin tetap boleh.
const OPERASI_TULIS = new Set(['message', 'fact_add', 'fact_delete', 'preference', 'preference_delete', 'persona', 'summary', 'emotion', 'activity', 'task_start', 'task_action', 'task_finish', 'import', 'migrate']);

export async function lokal(op, args = {}) {
  const r = await fetch('/api/local', {method: 'POST', headers: {'content-type': 'application/json', 'X-Ringly-Local': '1'},
    body: JSON.stringify({op, args}), signal: AbortSignal.timeout(10000)});
  const j = await r.json();
  if (!r.ok) throw new Error(j.error || 'Database lokal gagal');
  return j;
}

function operasi(op, args = {}) {
  const job = antrean.then(async () => {
    if (OPERASI_TULIS.has(op) && !boleh('simpan')) {
      const e = new Error('Izin menyimpan lokal dimatikan');
      e.kode = 'IZIN_SIMPAN';
      throw e;
    }
    const j = await lokal(op, args);
    data = j.state;
    return j.result;
  });
  antrean = job.catch(() => {});
  return job;
}

export async function muat() {
  await operasi('state');
  const lama = localStorage.getItem('ingatan1');
  if (lama) {
    let j;
    try { j = JSON.parse(lama); } catch { return data; }
    if (j && Array.isArray(j.fakta) && Array.isArray(j.riwayat)) {
      const migrated = await operasi('migrate', {data: {...j, jenis: 'ringly-memori'}});
      if (migrated) localStorage.removeItem('ingatan1');
    }
  }
  return data;
}

export const siap = () => data !== null;
export const fakta = () => [...(data?.fakta || [])];
export const jumlah = () => ({fakta: data?.fakta.length || 0, pesan: data?.riwayat.length || 0});
export const riwayat = () => (data?.riwayat || []).slice(-12).map(({role, content}) => ({role, content}));
export const keadaan = () => structuredClone(data);
export const catatPesan = (role, content) => operasi('message', {role, content});
export const tambahFakta = teks => operasi('fact_add', {teks});
export const hapusFakta = i => operasi('fact_delete', {teks: data.fakta[i]});
export const preferensi = (key, value) => operasi('preference', {key, value});
export const hapusPreferensi = key => operasi('preference_delete', {key});
export const persona = (nama, sifat) => operasi('persona', {nama, sifat});
export const pengalaman = teks => operasi('summary', {teks});
export const simpanEmosi = data => operasi('emotion', {data});
export const resetEmosi = () => operasi('emotion_reset');
export const izin = (agent, proaktif) => operasi('permissions', {agent, proaktif});
export const aktivitas = (jenis, teks) => operasi('activity', {jenis, teks});
export const profil = () => operasi('profile');
export const cari = query => operasi('search', {query});
export const mulaiTugas = (tujuan, langkah) => operasi('task_start', {tujuan, langkah});
export const catatTindakan = (id, tool, sukses, hasil) => operasi('task_action', {id, tool, sukses, hasil});
export const evaluasi = (id, terhenti = false) => operasi('task_finish', {id, terhenti});
export async function bersihkan() {
  await operasi('reset');
  localStorage.removeItem('ingatan1');
}

const KATA_UMUM = new Set(['yang', 'dan', 'aku', 'kamu', 'saya', 'itu', 'ini', 'ada', 'dengan', 'untuk', 'dari', 'pada', 'atau', 'juga', 'lagi', 'sudah', 'belum', 'tidak', 'nggak', 'gak', 'bukan', 'suka', 'mau', 'bisa', 'dalam', 'akan', 'nya', 'the', 'and', 'you', 'that', 'this']);
export function pengalamanRelevan(query) {
  const teks = typeof query === 'string' ? query.toLowerCase() : '';
  const kata = [...new Set((teks.match(/[a-z0-9]+/g) || []).filter(k => k.length >= 3 && !KATA_UMUM.has(k)))];
  const daftar = data?.pengalaman || [];
  if (!kata.length) return [];
  return daftar.map((isi, urutan) => {
    const kecil = isi.toLowerCase();
    return {isi, urutan, skor: kata.filter(k => kecil.includes(k)).length};
  }).filter(x => x.skor > 0).sort((a, b) => b.skor - a.skor || b.urutan - a.urutan).slice(0, 3).map(x => x.isi);
}
export function konteks(query = '') {
  if (!data) return '';
  return JSON.stringify({fakta: data.fakta, preferensi: data.preferensi, persona: data.persona,
    pengalaman: pengalamanRelevan(query), aktivitas: data.aktivitas.slice(-8)});
}

export async function ekspor() {
  await operasi('state');
  const {izin, tugas, ...memori} = data;
  return JSON.stringify({aplikasi: 'Endearingly', jenis: 'ringly-memori', diekspor: new Date().toISOString(), ...memori}, null, 2);
}

export async function impor(teks) {
  let j;
  try { j = JSON.parse(teks); } catch { throw new Error('File bukan JSON yang valid'); }
  await operasi('import', {data: j});
  localStorage.removeItem('ingatan1');
  return jumlah();
}
