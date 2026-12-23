export const DIMENSI = ['senang', 'marah', 'takut', 'bingung', 'sedih', 'jijik'];
export const DASAR = {senang: 40, marah: 8, takut: 10, bingung: 18, sedih: 16, jijik: 8};
const NARASI = {
  senang: 'Aku ingin menyambut percakapan ini dengan hangat dan sedikit ceria.',
  marah: 'Aku ingin menjaga batas dengan tenang, tanpa membalas dengan kasar.',
  takut: 'Aku ingin merespons dengan hati-hati dan mengutamakan rasa aman.',
  bingung: 'Aku ingin meminta penjelasan dengan ramah agar obrolannya lebih jelas.',
  sedih: 'Aku ingin memberi ruang untuk cerita yang berat dan menemani dengan lembut.',
  jijik: 'Aku ingin menjaga kenyamanan tanpa menghakimi siapa pun.',
};
const ATURAN = [
  ['senang', /\b(halo|hai|makasih|terima kasih|sayang|suka|lucu|hebat|keren|senang|bahagia|berhasil|happy|thanks)\b/, 90, 'sapaan atau kata positif'],
  ['marah', /\b(kamu|ringly)\s+(?:itu\s+)?(?:bodoh|bego|jelek|payah|nyebelin)\b|\bbenci kamu\b/, 150, 'ucapan menyerang karakter'],
  ['takut', /\b(takut|seram|serem|bahaya|ancaman|panik|scared)\b/, 130, 'situasi mengkhawatirkan'],
  ['bingung', /\b(bingung|kenapa|gimana|bagaimana|apa maksud|tidak paham|confused)\b|\?/, 75, 'pertanyaan atau ketidakjelasan'],
  ['sedih', /\b(sedih|kecewa|gagal|nangis|menangis|kesepian|kehilangan|duka|sad)\b/, 130, 'cerita bernuansa berat'],
  ['jijik', /\b(jijik|jorok|bau|muak|menjijikkan|disgusting)\b/, 140, 'hal yang terasa tidak nyaman'],
];
const ISYARAT = {kepala: 'senang', elus: 'senang', pipi: 'senang', tangan: 'senang', peluk: 'senang', manja: 'senang', sayang: 'senang', jaga: 'marah'};
const batas = (n, min, max) => Math.min(max, Math.max(min, n));

export function normalisasi(raw) {
  const values = DIMENSI.map(k => typeof raw?.[k] === 'number' && Number.isFinite(raw[k]) ? Math.max(0, raw[k]) : 0);
  const largest = Math.max(...values);
  if (!largest) return {...DASAR};
  const scaled = values.map(n => n / largest), total = scaled.reduce((a, b) => a + b, 0);
  const exact = scaled.map(n => n / total * 100), result = exact.map(Math.floor);
  const order = exact.map((n, i) => ({i, fraction: n - result[i]})).sort((a, b) => b.fraction - a.fraction || a.i - b.i);
  const remaining = 100 - result.reduce((a, b) => a + b, 0);
  for (let i = 0; i < remaining; i++) result[order[i].i]++;
  return Object.fromEntries(DIMENSI.map((k, i) => [k, result[i]]));
}

export function awal(sekarang = Date.now()) {
  return {nilai: {...DASAR}, reaktivitas: 1, inersia: 0.45, waktu: sekarang, riwayat: []};
}

export function intensitas(teks) {
  const s = teks.trim();
  if (!s) return {skor: 0, label: 'rendah'};
  const letters = s.match(/[a-z]/gi) || [], capitals = s.match(/[A-Z]/g) || [];
  let score = 25 + Math.min(20, (s.match(/[!?]/g) || []).length * 8);
  if (letters.length >= 6 && capitals.length / letters.length > 0.5) score += 25;
  if (/\b(banget|sangat|sekali|benci|takut|sedih|sayang|jijik)\b/i.test(s)) score += 18;
  if (s.length > 160) score += 12;
  score = batas(score, 0, 100);
  return {skor: score, label: score >= 80 ? 'ekstrem' : score >= 60 ? 'tinggi' : score >= 40 ? 'sedang' : 'rendah'};
}

export function pulih(state, sekarang = Date.now()) {
  const s = state || awal(sekarang);
  const elapsed = Math.max(0, sekarang - s.waktu);
  const keep = Math.exp(-elapsed / 900000);
  return {...s, nilai: normalisasi(Object.fromEntries(DIMENSI.map(k => [k, DASAR[k] + (s.nilai[k] - DASAR[k]) * keep])))};
}

export function dominan(state) {
  return DIMENSI.reduce((top, k) => state.nilai[k] > state.nilai[top] ? k : top, DIMENSI[0]);
}

export function ubah(state, teks, isyarat = null, sekarang = Date.now()) {
  const current = pulih(state, sekarang), level = intensitas(teks);
  const cleaned = teks.toLowerCase().replace(/\b(?:tidak|nggak|gak|bukan|tak|jangan)\s+(?:lagi\s+|merasa\s+)?(?:sedih|marah|takut|benci|jijik|kesal|senang|suka|sayang)\b/g, '');
  const target = {...DASAR}, reasons = [];
  for (const [key, pattern, boost, reason] of ATURAN) {
    if (pattern.test(cleaned)) { target[key] += boost; reasons.push(reason); }
  }
  if (ISYARAT[isyarat]) { target[ISYARAT[isyarat]] += 100; reasons.push(isyarat === 'jaga' ? 'batas sentuhan karakter' : 'interaksi sentuhan ramah'); }
  const desired = normalisasi(target);
  const alpha = batas((1 - current.inersia) * current.reaktivitas * (0.7 + level.skor / 100 * 0.6), 0.05, 0.95);
  const nilai = normalisasi(Object.fromEntries(DIMENSI.map(k => [k, current.nilai[k] * (1 - alpha) + desired[k] * alpha])));
  const next = {...current, nilai, waktu: sekarang};
  const entry = {nilai, waktu: sekarang, sumber: isyarat ? 'sentuhan' : 'percakapan', intensitas: level.skor,
    alasan: reasons.join(', ') || 'percakapan netral', narasi: NARASI[dominan(next)]};
  next.riwayat = [...current.riwayat, entry].slice(-30);
  return next;
}

export function ekspresi(state) {
  if (!state) return null;
  const key = dominan(state);
  if (key === 'senang') return state.nilai.senang >= 50 ? 'senang' : null;
  return {marah: 'ngambek', takut: 'takut', bingung: 'bingung', sedih: 'sedih', jijik: 'kecewa'}[key];
}

export function konteks(state, sekarang = Date.now()) {
  const s = pulih(state, sekarang), key = dominan(s);
  return {jenis: 'simulasi emosi karakter, bukan perasaan sadar', nilai: s.nilai, dominan: key,
    reaktivitas: s.reaktivitas, inersia: s.inersia, narasi: NARASI[key],
    intensitas: s.riwayat.at(-1)?.intensitas || 0,
    batas: 'Bukan diagnosis pengguna. Tidak mengubah izin. Jangan bersikap posesif, menyalahkan pengguna yang pergi, atau merendahkan siapa pun.'};
}

export function balasan(state) {
  const key = dominan(pulih(state));
  return 'Dalam simulasi karakterku, nuansanya sedang ' + key + '. ' + NARASI[key];
}
