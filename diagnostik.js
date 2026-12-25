/* Diagnostik lokal Ringly.
   Gagasan paritas dari OpenAmika (MIT, MekaHime Inc.) tentang health/diagnose yang bisa diunduh;
   ditulis ulang secara independen dengan penyamaran ketat. Modul murni; tanpa jaringan, DOM, atau penyimpanan.
   Hasil tidak memuat kunci API, token, URL kustom, isi memori, riwayat obrolan, atau data biometrik. */

export const FORMAT_DIAGNOSTIK = 1;
export const SENSITIF = /(kunci|api[_-]?key|token|secret|rahasia|password|sandi|authorization|cookie|session)/i;

const PENGGANTI = '[disamarkan]';
const MAKS_KEDALAMAN = 6, MAKS_ITEM = 60, MAKS_TEKS = 500, MAKS_KUNCI = 80;

export function samarkanTeks(teks, maksTeks = MAKS_TEKS) {
  let s = String(teks ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();
  s = s.replace(/\bBearer\s+[A-Za-z0-9._~+/=-]{6,}/gi, 'Bearer ' + PENGGANTI);
  s = s.replace(/https?:\/\/[^\s"'<>]+/gi, '[url disamarkan]');
  s = s.replace(/\b(api[_-]?key|token|secret|password|sandi|authorization)\b(\s*[:=]\s*)([^\s,;]+)/gi, '$1$2' + PENGGANTI);
  s = s.replace(/\bsk-[A-Za-z0-9_-]{8,}\b/g, PENGGANTI);
  s = s.replace(/\bgsk_[A-Za-z0-9_-]{8,}\b/g, PENGGANTI);
  s = s.replace(/\bAIza[0-9A-Za-z_-]{10,}\b/g, PENGGANTI);
  s = s.replace(/\b(?:sk|rk|pk)_(?:live|test)_[A-Za-z0-9]{8,}\b/g, PENGGANTI);
  s = s.replace(/\bxox[baprs]-[A-Za-z0-9-]{8,}\b/g, PENGGANTI);
  s = s.replace(/\bgh[pousr]_[A-Za-z0-9]{12,}\b/g, PENGGANTI);
  const batas = Number.isFinite(Number(maksTeks)) ? Math.max(20, Math.min(4000, Math.round(Number(maksTeks)))) : MAKS_TEKS;
  return s.length > batas ? s.slice(0, batas) : s;
}

function namaAman(kunci) {
  return String(kunci ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, MAKS_KUNCI);
}

function angkaBatas(nilai, bawaan, min, maks) {
  const n = Number(nilai);
  if (!Number.isFinite(n)) return bawaan;
  return Math.max(min, Math.min(maks, Math.round(n)));
}

export function samarkanDiagnostik(nilai, opsi = {}) {
  const o = opsi && typeof opsi === 'object' ? opsi : {};
  const batas = {
    kedalaman: angkaBatas(o.kedalaman, MAKS_KEDALAMAN, 0, 12),
    item: angkaBatas(o.item, MAKS_ITEM, 1, 500),
    teks: angkaBatas(o.teks, MAKS_TEKS, 20, 4000),
  };

  function bersih(v, kedalaman, jalur, kunci) {
    if (kunci !== undefined && SENSITIF.test(kunci)) return undefined;
    if (v === null || v === undefined) return null;
    const t = typeof v;
    if (t === 'boolean') return v;
    if (t === 'number') return Number.isFinite(v) ? v : null;
    if (t === 'string') return samarkanTeks(v, batas.teks);
    if (t === 'bigint') return samarkanTeks(String(v), batas.teks);
    if (t === 'function' || t === 'symbol') return undefined;
    if (v instanceof Date) return Number.isFinite(v.getTime()) ? v.toISOString() : null;
    if (kedalaman > batas.kedalaman) return '[terlalu dalam]';
    if (jalur.has(v)) return '[siklus]';
    jalur.add(v);
    try {
      if (Array.isArray(v)) {
        const keluar = [];
        const total = v.length;
        const ambil = total > batas.item ? Math.max(0, batas.item - 1) : total;
        for (let i = 0; i < ambil; i++) {
          const bersihItem = bersih(v[i], kedalaman + 1, jalur);
          if (bersihItem !== undefined) keluar.push(bersihItem);
        }
        if (total > batas.item) keluar.push('[+' + (total - ambil) + ' lainnya]');
        return keluar;
      }
      if (t === 'object') {
        const keluar = {};
        const semua = Object.keys(v);
        const ambil = semua.length > batas.item ? Math.max(0, batas.item - 1) : semua.length;
        let terpakai = 0;
        for (let i = 0; i < semua.length && terpakai < ambil; i++) {
          const k = semua[i];
          if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
          if (SENSITIF.test(k)) continue;
          let isi;
          try { isi = v[k]; } catch { continue; }
          const bersihIsi = bersih(isi, kedalaman + 1, jalur, k);
          if (bersihIsi === undefined) continue;
          keluar[namaAman(k) || 'field'] = bersihIsi;
          terpakai++;
        }
        if (semua.length > batas.item) keluar.kterpotong = '+' + (semua.length - ambil) + ' kunci lainnya';
        return keluar;
      }
      return null;
    } finally {
      jalur.delete(v);
    }
  }

  return bersih(nilai, 0, new WeakSet());
}

function tanggalIso(sekarang) {
  const d = sekarang instanceof Date ? new Date(sekarang.getTime()) : new Date(sekarang);
  return Number.isFinite(d.getTime()) ? d.toISOString() : null;
}

export function buatDiagnostik({kesiapan = [], konfigurasi = {}, lingkungan = {}, sekarang = Date.now()} = {}) {
  const baris = [];
  const daftar = Array.isArray(kesiapan) ? kesiapan : [];
  for (const item of daftar) {
    if (baris.length >= 30) break;
    if (!item || typeof item !== 'object') continue;
    const judul = samarkanTeks(item.judul ?? '', 120);
    const detail = samarkanTeks(item.detail ?? '', 300);
    if (!judul && !detail) continue;
    const status = ['ok', 'peringatan', 'gagal'].includes(item.status) ? item.status : 'peringatan';
    baris.push({status, judul, detail});
  }
  return {
    aplikasi: 'Ringly',
    format: FORMAT_DIAGNOSTIK,
    dibuat: tanggalIso(sekarang),
    catatan: 'Diagnostik lokal tanpa kunci API, token, URL kustom, isi memori, riwayat obrolan, atau data biometrik.',
    kesiapan: baris,
    lingkungan: samarkanDiagnostik(lingkungan, {kedalaman: 3, item: 40, teks: 200}),
    konfigurasi: samarkanDiagnostik(konfigurasi, {kedalaman: 5, item: 60, teks: 300}),
  };
}

export function namaBerkasDiagnostik(sekarang = Date.now()) {
  const d = sekarang instanceof Date ? new Date(sekarang.getTime()) : new Date(sekarang);
  const aman = Number.isFinite(d.getTime()) ? d : new Date(0);
  const p2 = n => String(n).padStart(2, '0');
  return 'ringly-diagnostik-' + aman.getFullYear() + p2(aman.getMonth() + 1) + p2(aman.getDate()) + '-' +
    p2(aman.getHours()) + p2(aman.getMinutes()) + p2(aman.getSeconds()) + '.json';
}
