// Adaptor klien tool Live Agent. Modul ini tidak menghubungi jaringan sendiri:
// semua operasi dikirim lewat fungsi `kirim(op, args, {signal})` yang disuntikkan
// oleh aplikasi (SQLite lokal / backend live). Argumen model selalu divalidasi
// ulang sebelum dikirim.

import {
  definisiAlat, adalahToolLive, readOnlyLive, validasiArgumen, validasiTugas,
  normalisasiKonfigurasi, urlHttpAman,
} from './agentlive.js';
import {samarkan} from './mcp.js';

const OPERASI = Object.freeze({
  web_cari: 'live_web_cari',
  http_permintaan: 'live_http_permintaan',
  kb_tambah: 'kb_tambah',
  kb_cari: 'kb_cari',
  kb_daftar: 'kb_daftar',
  kb_hapus: 'kb_hapus',
  tugas_buat: 'agent_task_create',
  tugas_daftar: 'agent_task_list',
  tugas_batalkan: 'agent_task_cancel',
  berkas_daftar: 'live_berkas_daftar',
  berkas_baca: 'live_berkas_baca',
  berkas_tulis: 'live_berkas_tulis',
  epub_baca: 'live_epub_baca',
  gambar_buat: 'live_gambar_buat',
  jembatan_kirim: 'live_jembatan_kirim',
  terminal_jalankan: 'live_terminal_jalankan',
  desktop_tangkapan: 'live_desktop_tangkapan',
  desktop_gerak: 'live_desktop_gerak',
  desktop_klik: 'live_desktop_klik',
  desktop_tarik: 'live_desktop_tarik',
  desktop_gulir: 'live_desktop_gulir',
  desktop_ketik: 'live_desktop_ketik',
  desktop_tombol: 'live_desktop_tombol',
  browser_daftar: 'live_browser_daftar',
  browser_buka: 'live_browser_buka',
  browser_isi: 'live_browser_isi',
  browser_eval: 'live_browser_eval',
  browser_tangkapan: 'live_browser_tangkapan',
});

function galatBatal() {
  const e = new Error('dibatalkan');
  e.name = 'AbortError';
  return e;
}

export function namaOperasi(nama) {
  return OPERASI[nama] || null;
}

export function buatAlatLive({konfigurasi, kirim} = {}) {
  const konfig = normalisasiKonfigurasi(konfigurasi);
  const definisi = definisiAlat(konfig);
  const namaAktif = new Set(definisi.map(t => t.name));

  async function panggil(op, data, signal) {
    if (typeof kirim !== 'function') throw new Error('Pengirim operasi Live Agent belum siap');
    if (signal?.aborted) throw galatBatal();
    const hasil = await kirim(op, data, {signal});
    if (signal?.aborted) throw galatBatal();
    return hasil;
  }

  async function panggilTool(nama, args, {signal} = {}) {
    args = validasiArgumen(nama, args, konfig);
    const op = OPERASI[nama];
    if (!op) throw new Error('Tool Live Agent tidak diimplementasikan: ' + nama);
    switch (nama) {
      case 'tugas_buat': {
        const tugas = validasiTugas({
          judul: args.judul,
          deskripsi: args.deskripsi || '',
          jenis: args.jenis || 'sekali',
          waktu: args.waktu,
          interval_menit: args.interval_menit,
        });
        return panggil('agent_task_create', {
          judul: tugas.judul, deskripsi: tugas.deskripsi, jenis: tugas.jenis,
          waktu: tugas.waktu, intervalMenit: tugas.intervalMenit,
        }, signal);
      }
      case 'jembatan_kirim': {
        const url = urlHttpAman(konfig.jembatan?.[args.saluran]);
        if (!url) throw new Error('Jembatan "' + args.saluran + '" belum diatur ke URL http/https yang valid');
        return panggil('live_jembatan_kirim', {saluran: args.saluran, teks: args.teks, url}, signal);
      }
      case 'browser_daftar':
      case 'browser_buka':
      case 'browser_isi':
      case 'browser_eval':
      case 'browser_tangkapan':
        return panggil(op, {...args, endpoint: konfig.cdpUrl}, signal);
      default:
        return panggil(op, args, signal);
    }
  }

  return {
    konfigurasi: konfig,
    definisi,
    ada: nama => namaAktif.has(nama) && adalahToolLive(nama),
    readOnly: nama => namaAktif.has(nama) && readOnlyLive(nama, konfig),
    validasi: (nama, args) => {
      if (!namaAktif.has(nama)) throw new Error('Tool Live Agent tidak aktif atau tidak dikenal');
      return validasiArgumen(nama, args, konfig);
    },
    panggil: async (nama, args, opsi = {}) => {
      if (!namaAktif.has(nama)) throw new Error('Tool Live Agent tidak aktif atau tidak dikenal');
      try {
        return await panggilTool(nama, args, opsi);
      } catch (err) {
        if (err?.name === 'AbortError' || opsi?.signal?.aborted) throw galatBatal();
        const pesan = samarkan(String(err?.message ?? err ?? ''), '').trim().slice(0, 2000);
        throw new Error(pesan || 'Tool Live Agent gagal');
      }
    },
  };
}

export {OPERASI as OPERASI_TOOL};
