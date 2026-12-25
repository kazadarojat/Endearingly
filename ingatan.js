import {boleh} from './kebijakan.js';

let data = null, antrean = Promise.resolve();
// Operasi tulis menghormati izin menyimpan; operasi baca, hapus, dan pengaturan izin tetap boleh.
const OPERASI_TULIS = new Set(['message', 'fact_add', 'fact_edit', 'fact_delete', 'preference', 'preference_edit', 'preference_delete', 'persona', 'summary', 'summary_edit', 'summary_delete', 'emotion', 'activity', 'task_start', 'task_action', 'task_finish', 'import', 'migrate', 'journal_add', 'journal_edit', 'keepsake_save', 'riwayat_ganti']);

export async function lokal(op, args = {}, waktuMs = 10000) {
  const r = await fetch('/api/local', {method: 'POST', headers: {'content-type': 'application/json', 'X-Ringly-Local': '1'},
    body: JSON.stringify({op, args}), signal: AbortSignal.timeout(waktuMs)});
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

const OPERASI_AGENT_BACA = new Set(['kb_cari', 'kb_daftar', 'agent_task_list']);
const OPERASI_AGENT = new Set([
  'live_web_cari', 'live_http_permintaan', 'live_berkas_daftar', 'live_berkas_baca', 'live_berkas_tulis', 'live_epub_baca',
  'live_terminal_jalankan', 'live_desktop_tangkapan', 'live_desktop_gerak', 'live_desktop_klik', 'live_desktop_tarik',
  'live_desktop_gulir', 'live_desktop_ketik', 'live_desktop_tombol', 'live_browser_daftar', 'live_browser_buka',
  'live_browser_isi', 'live_browser_eval', 'live_browser_tangkapan', 'live_gambar_buat', 'live_jembatan_kirim',
  'kb_tambah', 'kb_cari', 'kb_daftar', 'kb_hapus', 'agent_task_create', 'agent_task_list', 'agent_task_cancel',
  'agent_task_delete', 'agent_task_klaim', 'agent_task_selesai',
]);
export function agent(op, args = {}) {
  if (typeof op !== 'string' || !OPERASI_AGENT.has(op)) return Promise.reject(new Error('Operasi Live Agent tidak diizinkan'));
  const job = antrean.then(async () => {
    if (!OPERASI_AGENT_BACA.has(op) && !boleh('simpan')) {
      const e = new Error('Izin menyimpan lokal dimatikan');
      e.kode = 'IZIN_SIMPAN';
      throw e;
    }
    const j = await lokal(op, args, 60000);
    if (j.state) data = j.state;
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
export const cadangkan = () => operasi('backup');
export const tambahFakta = (teks, sumber = 'manual') => operasi('fact_add', {teks, sumber});
export const faktaInfo = () => (data?.faktaInfo || (data?.fakta || []).map(teks => ({teks, sumber: 'manual', waktu: 0}))).map(x => ({...x}));
export const ubahFakta = (i, baru) => operasi('fact_edit', {lama: data.fakta[i], baru});
export const hapusFakta = i => operasi('fact_delete', {teks: data.fakta[i]});
export const preferensi = (key, value) => operasi('preference', {key, value});
export const ubahPreferensi = (lama, baru, value) => operasi('preference_edit', {lama, baru, value});
export const hapusPreferensi = key => operasi('preference_delete', {key});
export const persona = (nama, sifat) => operasi('persona', {nama, sifat});
export const pengalaman = teks => operasi('summary', {teks});
export const pengalamanInfo = () => (data?.pengalamanInfo || (data?.pengalaman || []).map(teks => ({teks, waktu: 0}))).map(x => ({...x}));
export const ubahPengalaman = (i, teks) => operasi('summary_edit', {indeks: i, teks});
export const hapusPengalaman = i => operasi('summary_delete', {indeks: i});
export const simpanEmosi = data => operasi('emotion', {data});
export const resetEmosi = () => operasi('emotion_reset');
export const izin = (agent, proaktif) => operasi('permissions', {agent, proaktif});
export const aktivitas = (jenis, teks) => operasi('activity', {jenis, teks});
export const profil = () => operasi('profile');
export const cari = query => operasi('search', {query});
export const mulaiTugas = (tujuan, langkah) => operasi('task_start', {tujuan, langkah});
export const catatTindakan = (id, tool, sukses, hasil) => operasi('task_action', {id, tool, sukses, hasil});
export const evaluasi = (id, terhenti = false) => operasi('task_finish', {id, terhenti});
export const riwayatLengkap = () => (data?.riwayat || []).map(({role, content}) => ({role, content}));
export const potongRiwayat = jumlah => operasi('riwayat_potong', {jumlah});
export const gantiRiwayat = pesan => operasi('riwayat_ganti', {pesan: (Array.isArray(pesan) ? pesan : []).map(m => ({role: m?.role, content: m?.content}))});
export async function hapusBalasanTerakhir() {
  const rows = data?.riwayat || [];
  const n = rows.length;
  if (!n || rows[n - 1].role !== 'assistant') return 0;
  return operasi('riwayat_potong', {jumlah: n - 1});
}
export const jurnal = () => (data?.jurnal || []).map(x => ({...x}));
export const simpanJurnal = (hari, teks) => operasi('journal_add', {hari, teks});
export const ubahJurnal = (id, teks) => operasi('journal_edit', {id, teks});
export const hapusJurnal = id => operasi('journal_delete', {id});
export const kenangan = () => (data?.kenangan || []).map(x => ({...x}));
export const tugasAgent = () => (data?.tugasAgent || []).map(x => ({...x}));
export const pengetahuan = () => (data?.pengetahuan || []).map(x => ({...x}));
export const simpanKenangan = (nama, base64) => operasi('keepsake_save', {nama, data: base64});
export const hapusKenangan = id => operasi('keepsake_delete', {id});
export async function bersihkan() {
  const hasil = await operasi('reset');
  localStorage.removeItem('ingatan1');
  return hasil;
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
export function pratinjauKonteks(query = '') {
  const teks = konteks(query);
  if (!teks) return null;
  try { return JSON.parse(teks); } catch { return null; }
}

export async function ekspor(pilihan = {}) {
  await operasi('state');
  const {izin, tugas, jurnal, kenangan, faktaInfo, pengalamanInfo, ...memori} = data;
  const keluaran = {aplikasi: 'Endearingly', jenis: 'ringly-memori', diekspor: new Date().toISOString(), ...memori};
  if (pilihan?.sertakanJurnal === true) keluaran.jurnal = jurnal || [];
  if (pilihan?.sertakanKenangan === true) keluaran.kenangan = kenangan || [];
  return JSON.stringify(keluaran, null, 2);
}

export async function impor(teks) {
  let j;
  try { j = JSON.parse(teks); } catch { throw new Error('File bukan JSON yang valid'); }
  await operasi('import', {data: j});
  localStorage.removeItem('ingatan1');
  return jumlah();
}
