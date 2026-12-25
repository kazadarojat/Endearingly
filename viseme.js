// Peta viseme sederhana: vokal A/I/U/E/O dari teks + amplitudo audio.
// Modul murni tanpa DOM atau penyimpanan; dipakai renderer dan tes.
export const VOKAL = Object.freeze(['a', 'i', 'u', 'e', 'o']);

const BENTUK = Object.freeze({
  a: Object.freeze({faktor: 1, lebar: .7, bulat: .1}),
  i: Object.freeze({faktor: .52, lebar: 1, bulat: 0}),
  u: Object.freeze({faktor: .58, lebar: .12, bulat: 1}),
  e: Object.freeze({faktor: .72, lebar: .78, bulat: .05}),
  o: Object.freeze({faktor: .82, lebar: .3, bulat: .8}),
});
const NETRAL = Object.freeze({faktor: .45, lebar: .45, bulat: .15});

const batas = (v, min, max) => Math.max(min, Math.min(max, v));
const angka = (v, bawaan) => typeof v === 'number' && Number.isFinite(v) ? v : bawaan;
const positif = (v, bawaan) => typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : bawaan;

function normalTeks(teks) {
  return typeof teks === 'string'
    ? teks.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    : '';
}

export function bobotVokal(kata = '') {
  const hasil = {a: 0, i: 0, u: 0, e: 0, o: 0};
  for (const ch of normalTeks(kata)) if (VOKAL.includes(ch)) hasil[ch]++;
  return hasil;
}

// perkiraan garis waktu suku kata vokal; satuan ms per huruf dapat diatur untuk tes
export function urutanViseme(teks, opsi = {}) {
  const unit = positif(opsi.msPerUnit, 85);
  const jedaKata = positif(opsi.jedaKata, 110);
  const jedaTanda = positif(opsi.jedaTanda, 220);
  const s = normalTeks(teks);
  const hasil = [];
  let kursor = 0;
  for (const ch of s) {
    if (VOKAL.includes(ch)) {
      const b = BENTUK[ch];
      const durasi = 2.2 * unit;
      hasil.push({vokal: ch, mulai: Math.round(kursor), selesai: Math.round(kursor + durasi),
        faktor: b.faktor, lebar: b.lebar, bulat: b.bulat, bentuk: ch});
      kursor += durasi;
    } else if (/[a-z0-9]/.test(ch)) {
      kursor += .5 * unit;
    } else if (/\s/.test(ch)) {
      kursor += jedaKata;
    } else if (/[.,!?;:…]/.test(ch)) {
      kursor += jedaTanda;
    }
  }
  return hasil;
}

function bentukDari(vokal, amp) {
  const b = vokal ? BENTUK[vokal] : NETRAL;
  const buka = batas(amp * b.faktor, 0, 1);
  return {vokal: vokal || null, buka, lebar: b.lebar, bulat: b.bulat, faktor: b.faktor,
    bentuk: vokal || 'netral'};
}

// viseme aktif untuk teks pada waktu ms dengan amplitudo buka (0..1); null berarti diam
export function bentukMulut(teks, buka, opsi = {}) {
  const amp = batas(angka(buka, 0), 0, 1);
  if (amp <= .06) return null;
  const urut = Array.isArray(opsi.urutan) ? opsi.urutan : urutanViseme(teks, opsi);
  if (!urut.length) return null;
  const ms = Math.max(0, angka(opsi.ms, 0));
  const akhir = urut[urut.length - 1].selesai + positif(opsi.ekor, 180);
  if (ms > akhir) return null;
  let vokal = null;
  for (const u of urut) {
    if (ms >= u.mulai && ms < u.selesai) { vokal = u.vokal; break; }
  }
  return bentukDari(vokal, amp);
}

export function vrmViseme(viseme) {
  const vokal = viseme && VOKAL.includes(viseme.vokal) ? viseme.vokal : null;
  const buka = batas(angka(viseme?.buka, 0), 0, 1);
  if (!vokal || buka <= 0) return {aa: 0, ih: 0, ou: 0};
  if (vokal === 'a') return {aa: buka, ih: 0, ou: 0};
  if (vokal === 'i') return {aa: 0, ih: buka, ou: 0};
  if (vokal === 'e') return {aa: 0, ih: buka * .65, ou: 0};
  if (vokal === 'u') return {aa: 0, ih: 0, ou: buka};
  return {aa: 0, ih: 0, ou: buka * .8};
}

export const RinglyViseme = Object.freeze({VOKAL, bobotVokal, urutanViseme, bentukMulut, vrmViseme});

if (typeof globalThis !== 'undefined') globalThis.RinglyViseme = RinglyViseme;
