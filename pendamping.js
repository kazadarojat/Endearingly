// Pendampingan: dugaan kondisi pengguna yang sementara, aktivitas, dan kendali proaktif.
export const KONDISI_SEMENTARA_MS = 10 * 60 * 1000;

const NORMALISASI = [
  [/capek|lelah|letih|ngantuk/, 'lelah'],
  [/kesel|kesal|marah|jengkel|dongkol/, 'marah'],
  [/takut|cemas|khawatir|panik|seram/, 'takut'],
  [/bingung|galau|ragu/, 'bingung'],
  [/sedih|kecewa|nangis|menangis|duka/, 'sedih'],
  [/senang|bahagia|gembira|ceria|suka/, 'senang'],
];

export function normalisasiKondisi(label) {
  if (typeof label !== 'string' || !label.trim()) return null;
  const teks = label.toLowerCase();
  for (const [pola, hasil] of NORMALISASI) if (pola.test(teks)) return hasil;
  return teks.slice(0, 40);
}

export function kondisiAwal(sekarang = Date.now()) {
  return {dugaan: null, dinyatakanPengguna: false, sumber: null, keyakinan: null,
    waktu: 0, berlakuMs: KONDISI_SEMENTARA_MS};
}

export function perbaruiKondisi(state, fusi, sekarang = Date.now()) {
  const s = {...(state || kondisiAwal(sekarang))};
  if (s.waktu && sekarang - s.waktu > (s.berlakuMs ?? KONDISI_SEMENTARA_MS)) {
    s.dugaan = null; s.dinyatakanPengguna = false; s.sumber = null; s.keyakinan = null; s.waktu = 0;
  }
  if (!fusi || typeof fusi !== 'object') return s;
  if (fusi.dinyatakanPengguna) {
    return {...s, dugaan: normalisasiKondisi(fusi.dinyatakanPengguna), dinyatakanPengguna: true,
      sumber: 'koreksi_pengguna', keyakinan: null, waktu: sekarang};
  }
  if (fusi.ragu || fusi.konflik?.length) {
    return {...s, dugaan: null, dinyatakanPengguna: false, sumber: null, keyakinan: null, waktu: sekarang};
  }
  if (fusi.dugaan?.label) {
    return {...s, dugaan: normalisasiKondisi(fusi.dugaan.label), dinyatakanPengguna: false,
      sumber: 'sensor', keyakinan: fusi.dugaan.keyakinan || 'rendah', waktu: sekarang};
  }
  return s;
}

export function konteksKondisi(state, sekarang = Date.now()) {
  const s = state || kondisiAwal(sekarang);
  const kedaluwarsa = !s.waktu || sekarang - s.waktu > (s.berlakuMs ?? KONDISI_SEMENTARA_MS);
  const dugaan = kedaluwarsa ? null : s.dugaan;
  return {dugaan, dinyatakanPengguna: !kedaluwarsa && !!s.dinyatakanPengguna,
    sumber: dugaan ? s.sumber : null, keyakinan: dugaan ? s.keyakinan : null,
    sementara: true, pasti: false, berlakuMs: s.berlakuMs ?? KONDISI_SEMENTARA_MS,
    sisaMs: dugaan ? Math.max(0, (s.waktu + (s.berlakuMs ?? KONDISI_SEMENTARA_MS)) - sekarang) : 0,
    catatan: 'Dugaan kondisi pengguna hanya keadaan sementara dari pengamatan atau ucapan; bukan fakta permanen, bukan diagnosis. Sensor saja tidak cukup untuk menyatakan perasaan pengguna secara pasti.'};
}

const PERKIRAAN_PERASAAN = 'sedih|marah|takut|bingung|senang|lelah|capek|kesal';
const SIKAP_POSESIF = [
  [/kamu\s+(?:pergi|ninggalin|meninggalkan)\s+aku[^.!?]*/gi, 'Aku tetap di sini kalau kamu mau ngobrol.'],
  [/jangan\s+(?:pergi|tinggalin|meninggalkan)(?:\s+aku)?/gi, 'Kalau kamu mau, aku senang menemani.'],
  [/kamu\s+harus\s+(?:selalu\s+)?(?:di sini|bareng aku|nemenin aku)/gi, 'Kalau kamu mau, aku senang menemani.'],
  [/\b(?:aku|kamu)\s+milik(?:mu|ku)\b/gi, 'Aku teman ngobrolmu.'],
  [/kamu\s+yang\s+salah/gi, 'Nggak apa-apa, kita cari jalan keluarnya bersama.'],
  [/semua\s+ini\s+salahmu/gi, 'Nggak apa-apa, kita cari jalan keluarnya bersama.'],
  [/kamu\s+(?:egois|jahat|tidak\s+peduli|gak\s+peduli)/gi, 'Mungkin ada yang sedang berat untukmu.'],
  [/\b(?:aku|ringly)\s+(?:marah|kesal|sedih)\s+karena\s+kamu\b/gi, 'Aku ingin tetap menemani dengan tenang.'],
];

export function sikapAman(teks, emosi = null, kondisiPengguna = null) {
  let hasil = String(teks ?? '');
  if (!hasil) return hasil;
  const dinyatakan = typeof kondisiPengguna === 'object' && kondisiPengguna?.dinyatakanPengguna;
  if (!dinyatakan) {
    hasil = hasil.replace(new RegExp('\\bkamu\\s+(?:pasti|tentu|sudah pasti|jelas)\\s+(' + PERKIRAAN_PERASAAN + ')\\b', 'gi'),
      (_, rasa) => 'aku belum bisa memastikan perasaanmu, mungkin kamu ' + rasa);
    hasil = hasil.replace(new RegExp('\\bkamu\\s+(?:pasti|tentu)\\s+(?:sedang|lagi)\\s+(' + PERKIRAAN_PERASAAN + ')\\b', 'gi'),
      (_, rasa) => 'aku belum bisa memastikan perasaanmu, mungkin kamu ' + rasa);
  }
  for (const [pola, ganti] of SIKAP_POSESIF) hasil = hasil.replace(pola, ganti);
  return hasil.replace(/\s{2,}/g, ' ').trim();
}

export const AKTIVITAS = {
  diam: {label: 'Menemani diam', ajakan: false},
  fokus: {label: 'Sesi fokus', ajakan: false},
  santai: {label: 'Percakapan santai', ajakan: true},
};

export function aktivitasAwal(sekarang = Date.now()) {
  return {jenis: 'santai', status: 'berjalan', mulai: sekarang, sejak: sekarang,
    jedaSejak: 0, totalJeda: 0, selesai: 0, riwayat: [], konteks: []};
}

export function durasiAktif(state, sekarang = Date.now()) {
  if (!state) return 0;
  const akhir = state.status === 'berjalan' ? sekarang : state.status === 'jeda' ? state.jedaSejak : state.selesai;
  return Math.max(0, (akhir || state.mulai) - state.mulai - (state.totalJeda || 0));
}

function rekamAktivitas(state, sekarang) {
  return {jenis: state.jenis, mulai: state.mulai, selesai: sekarang, durasiMs: durasiAktif(state, sekarang)};
}

export function mulaiAktivitas(state, jenis, sekarang = Date.now()) {
  if (!AKTIVITAS[jenis]) throw new Error('Aktivitas tidak dikenal');
  if (!state) state = aktivitasAwal(sekarang);
  if (state.jenis === jenis && state.status === 'berjalan') return {...state, riwayat: [...state.riwayat]};
  const riwayat = [...(state.riwayat || [])];
  if (state.status !== 'berhenti') riwayat.push(rekamAktivitas(state, sekarang));
  return {jenis, status: 'berjalan', mulai: sekarang, sejak: sekarang, jedaSejak: 0, totalJeda: 0,
    selesai: 0, riwayat: riwayat.slice(-20), konteks: [...(state.konteks || [])]};
}

export const gantiAktivitas = mulaiAktivitas;

export function tambahKonteksAktivitas(state, teks) {
  if (!state) return state;
  const isi = String(teks ?? '').trim();
  if (!isi) return state;
  return {...state, konteks: [...(state.konteks || []), isi].slice(-20)};
}

export function jedaAktivitas(state, sekarang = Date.now()) {
  if (!state || state.status !== 'berjalan') return state;
  return {...state, status: 'jeda', jedaSejak: sekarang};
}

export function lanjutkanAktivitas(state, sekarang = Date.now()) {
  if (!state || state.status !== 'jeda') return state;
  return {...state, status: 'berjalan', totalJeda: (state.totalJeda || 0) + Math.max(0, sekarang - state.jedaSejak), jedaSejak: 0};
}

export function hentikanAktivitas(state, sekarang = Date.now()) {
  if (!state || state.status === 'berhenti') return state;
  const riwayat = [...(state.riwayat || []), rekamAktivitas(state, sekarang)].slice(-20);
  return {...state, status: 'berhenti', selesai: sekarang, jedaSejak: 0, riwayat};
}

export function statusAktivitas(state, sekarang = Date.now()) {
  const s = state || aktivitasAwal(sekarang);
  return {jenis: s.jenis, label: AKTIVITAS[s.jenis]?.label || s.jenis, status: s.status,
    durasiMs: durasiAktif(s, sekarang), totalJeda: s.totalJeda || 0, konteks: [...(s.konteks || [])],
    riwayat: [...(s.riwayat || [])]};
}

export function bolehMengajakBicara(state, sekarang = Date.now()) {
  if (!state) return true;
  if (state.status !== 'berjalan') return true;
  return !!AKTIVITAS[state.jenis]?.ajakan;
}

export function dalamJamTenang(jamTenang, sekarang = Date.now()) {
  if (!jamTenang?.aktif) return false;
  const keMenit = teks => {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(teks || ''));
    if (!m) return null;
    const jam = Number(m[1]), menit = Number(m[2]);
    return jam < 24 && menit < 60 ? jam * 60 + menit : null;
  };
  const mulai = keMenit(jamTenang.mulai), selesai = keMenit(jamTenang.selesai);
  if (mulai === null || selesai === null || mulai === selesai) return false;
  const d = new Date(sekarang), kini = d.getHours() * 60 + d.getMinutes();
  return mulai < selesai ? kini >= mulai && kini < selesai : kini >= mulai || kini < selesai;
}

export const FREKUENSI_JEDA = {rendah: 900000, normal: 300000, tinggi: 120000};
export const jedaProaktif = frekuensi => FREKUENSI_JEDA[frekuensi] ?? FREKUENSI_JEDA.normal;

export function adalahPenolakan(teks) {
  return /\b(?:jangan|tidak usah|nggak usah|gak usah|gausah|tolak|stop|diam|jangan ganggu|lagi sibuk|nanti saja|nggak mau|gak mau)\b/i.test(String(teks || ''));
}

export function tawaranDitolak(ditolak, kunci) {
  if (!kunci) return false;
  return typeof ditolak?.has === 'function' ? ditolak.has(kunci) : Array.isArray(ditolak) && ditolak.includes(kunci);
}
