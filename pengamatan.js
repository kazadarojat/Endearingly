// Format pengamatan bersama: sumber, waktu, masa berlaku, kualitas, status, dan keyakinan.
// Keyakinan hanya diisi jika sensor benar-benar melaporkan angka; selain itu null.

export const MASA_BERLAKU = Object.freeze({kamera: 4000, mikrofon: 30000, teks: 120000, koreksi: 600000});

const angka = (nilai, min, max) => typeof nilai === 'number' && Number.isFinite(nilai)
  ? Math.min(max, Math.max(min, nilai)) : null;
const daftar = nilai => Array.isArray(nilai) ? nilai : [];

export function buatPengamatan({sumber, waktu = Date.now(), berlakuMs = 4000, tersedia = true,
  kualitas = null, keyakinan = null, data = null, catatan = null} = {}) {
  const w = typeof waktu === 'number' && Number.isFinite(waktu) ? waktu : null;
  const b = typeof berlakuMs === 'number' && Number.isFinite(berlakuMs) && berlakuMs > 0 ? berlakuMs : null;
  const s = typeof sumber === 'string' && sumber ? sumber : 'tidak diketahui';
  const ada = !!tersedia && data !== null && data !== undefined && w !== null && b !== null;
  return {
    sumber: s,
    waktu: w,
    berlakuMs: b,
    tersedia: ada,
    status: ada ? 'tersedia' : 'tidak tersedia',
    kualitas: kualitas && typeof kualitas === 'object' ? kualitas : {status: 'tidak diketahui'},
    keyakinan: keyakinan === null || keyakinan === undefined ? null : angka(keyakinan, 0, 1),
    data: ada ? data : null,
    catatan: catatan || null,
  };
}

export function statusPengamatan(p, sekarang = Date.now()) {
  if (!p || !p.tersedia || p.data === null || p.data === undefined || p.waktu === null || p.waktu === undefined) return 'tidak tersedia';
  if (typeof p.waktu !== 'number' || !Number.isFinite(p.waktu)) return 'tidak tersedia';
  if (typeof p.berlakuMs !== 'number' || !Number.isFinite(p.berlakuMs) || p.berlakuMs <= 0) return 'tidak tersedia';
  const now = typeof sekarang === 'number' && Number.isFinite(sekarang) ? sekarang : Date.now();
  if (p.waktu > now + 1000) return 'tidak tersedia';
  return now - p.waktu <= p.berlakuMs ? 'tersedia' : 'kedaluwarsa';
}

export function segar(p, sekarang = Date.now()) {
  return statusPengamatan(p, sekarang) === 'tersedia';
}

export function untukKonteks(p, sekarang = Date.now()) {
  if (!p || typeof p !== 'object') return null;
  const status = p.status === 'kedaluwarsa' && p.tersedia === false ? 'kedaluwarsa' : statusPengamatan(p, sekarang);
  const aktif = status === 'tersedia';
  return {
    ...p,
    sumber: p.sumber || 'tidak diketahui',
    waktu: p.waktu ?? null,
    berlakuMs: p.berlakuMs ?? null,
    tersedia: aktif,
    segar: aktif,
    status,
    kualitas: p.kualitas && typeof p.kualitas === 'object' ? p.kualitas : {status: 'tidak diketahui'},
    keyakinan: p.keyakinan ?? null,
    data: aktif ? p.data : null,
    alasan: aktif ? null : status === 'kedaluwarsa' ? 'pengamatan melewati batas kesegaran' : 'data tidak tersedia',
  };
}

export function pengamatanKosong(sumber = 'tidak diketahui', catatan = 'tidak tersedia') {
  const berlakuMs = MASA_BERLAKU[sumber] || 4000;
  return buatPengamatan({sumber, waktu: null, berlakuMs, tersedia: false,
    kualitas: {status: 'tidak diketahui', alasan: [catatan]}, keyakinan: null, data: null, catatan});
}

export function pengamatanKamera(data, {waktu = Date.now(), berlakuMs = MASA_BERLAKU.kamera, tersedia = true,
  kualitas = null, keyakinan = null, catatan = null} = {}) {
  const ada = !!tersedia && !!data;
  return buatPengamatan({
    sumber: 'kamera', waktu: ada ? waktu : null, berlakuMs, tersedia: ada,
    kualitas: kualitas || data?.kualitas || {status: 'tidak diketahui'},
    keyakinan: keyakinan ?? null,
    data: ada ? data : null,
    catatan: catatan || (ada ? null : 'tidak ada data kamera'),
  });
}

export function pengamatanMikrofon(data, {waktu = Date.now(), berlakuMs = MASA_BERLAKU.mikrofon, tersedia = true,
  kualitas = null, keyakinan = null, catatan = null} = {}) {
  const ada = !!tersedia && !!data;
  return buatPengamatan({
    sumber: 'mikrofon', waktu: ada ? waktu : null, berlakuMs, tersedia: ada,
    kualitas: kualitas || data?.kualitas || {status: 'tidak diketahui'},
    keyakinan: keyakinan ?? null,
    data: ada ? data : null,
    catatan: catatan || (ada ? null : 'tidak ada data mikrofon'),
  });
}

export function pengamatanTeks(teks, {waktu = Date.now(), berlakuMs = MASA_BERLAKU.teks} = {}) {
  const isi = typeof teks === 'string' ? teks.trim() : '';
  if (!isi) return pengamatanKosong('teks', 'teks kosong');
  return buatPengamatan({sumber: 'teks', waktu, berlakuMs, tersedia: true,
    kualitas: {status: 'diketahui', jenis: 'teks'}, keyakinan: null, data: {teks: isi}});
}

// Pelacak visual temporal: perubahan tatapan, pose, gestur, ekspresi, dan adegan
// membutuhkan bukti yang bertahan, bukan satu bingkai.
export function buatPelacakVisual({sekarang = () => Date.now(), lamaStabilMs = 500, lamaGerakMs = 500,
  lamaEkspresiMs = 1000, lamaIdentitasMs = 800, jendelaBendaMs = 4000, jendelaHadirMs = 1000} = {}) {
  let bingkai = 0, awal = null;
  let riwayat = [];
  const gerakSejak = new Map(), gerakTerakhir = new Map(), bendaTerakhir = new Map();
  let kandidat = {tatapan: undefined, tatapanSejak: 0, pose: undefined, poseSejak: 0, ekspresi: undefined, ekspresiSejak: 0};
  let tatapanStabil = null, poseStabil = null, ekspresiStabil = null;
  let kandidatIdentitas = null, identitasSejak = 0, dikenalStabil = null;
  let pernahTatapan = false, pernahPose = false;
  let perubahanTatapan = 0, perubahanPose = 0, perubahanAdegan = 0;
  let adaAdegan = false, adeganTerakhir = '';

  function reset() {
    bingkai = 0; awal = null; riwayat = [];
    gerakSejak.clear(); gerakTerakhir.clear(); bendaTerakhir.clear();
    kandidat = {tatapan: undefined, tatapanSejak: 0, pose: undefined, poseSejak: 0, ekspresi: undefined, ekspresiSejak: 0};
    tatapanStabil = poseStabil = ekspresiStabil = null;
    kandidatIdentitas = null; identitasSejak = 0; dikenalStabil = null;
    pernahTatapan = pernahPose = false;
    perubahanTatapan = perubahanPose = perubahanAdegan = 0;
    adaAdegan = false; adeganTerakhir = '';
  }

  function lupakanIdentitas() {
    kandidatIdentitas = null; identitasSejak = 0; dikenalStabil = null;
  }

  function perbarui(r = {}, waktu = sekarang()) {
    const t = typeof waktu === 'number' && Number.isFinite(waktu) ? waktu : sekarang();
    const d = r && typeof r === 'object' ? r : {};
    bingkai++;
    if (awal === null) awal = t;

    const jumlahWajah = Number.isFinite(d.wajah?.jumlah) ? d.wajah.jumlah : (daftar(d.wajah).length || (d.wajahTerlihat ? 1 : 0));
    const wajahAda = d.wajahTerlihat !== undefined ? !!d.wajahTerlihat : (jumlahWajah > 0 || !!d.kotak);
    const orangMentah = Number.isFinite(d.orang) ? Math.max(0, Math.round(d.orang)) : 0;
    const banyakMentah = !!d.banyakOrang || orangMentah > 1 || jumlahWajah > 1;
    riwayat.push({waktu: t, orang: Math.max(orangMentah, jumlahWajah), wajah: wajahAda, banyak: banyakMentah, kotak: d.kotak || null});
    const batasWaktu = t - Math.max(jendelaBendaMs, jendelaHadirMs, 2000);
    while (riwayat.length && (riwayat[0].waktu < batasWaktu || riwayat.length > 400)) riwayat.shift();

    const hadir = riwayat.filter(f => f.waktu >= t - jendelaHadirMs);
    const orang = hadir.length ? Math.max(...hadir.map(f => f.orang)) : orangMentah;
    const banyakOrang = hadir.some(f => f.banyak || f.orang > 1);
    const wajahTerlihat = riwayat.some(f => f.wajah && f.waktu >= t - 600);
    const kotak = d.kotak || [...riwayat].reverse().find(f => f.kotak && f.waktu >= t - 400)?.kotak || null;

    const bendaMentah = daftar(d.benda).filter(b => typeof b === 'string');
    for (const b of bendaMentah) bendaTerakhir.set(b, t);
    for (const [b, wt] of bendaTerakhir) if (t - wt > jendelaBendaMs) bendaTerakhir.delete(b);
    const benda = [...bendaTerakhir.keys()];
    const adeganSekarang = [...benda].sort().join('|');
    if (adaAdegan && adeganSekarang !== adeganTerakhir) perubahanAdegan++;
    if (adeganSekarang) { adaAdegan = true; adeganTerakhir = adeganSekarang; }

    const tatapanMentah = d.tatapan && typeof d.tatapan === 'object' ? d.tatapan.arah : d.tatapan;
    const poseMentah = d.pose && typeof d.pose === 'object' ? d.pose.nama : d.pose;
    function stabil(kunci, mentah, lama) {
      const nilai = typeof mentah === 'string' && mentah ? mentah : null;
      if (kandidat[kunci] !== nilai) { kandidat[kunci] = nilai; kandidat[kunci + 'Sejak'] = t; }
      return nilai !== null && t - kandidat[kunci + 'Sejak'] >= lama;
    }
    if (stabil('tatapan', tatapanMentah, lamaStabilMs)) {
      const baru = typeof tatapanMentah === 'string' && tatapanMentah ? tatapanMentah : null;
      if (baru !== tatapanStabil) {
        if (baru !== null && (tatapanStabil !== null || pernahTatapan)) perubahanTatapan++;
        if (baru !== null) pernahTatapan = true;
        tatapanStabil = baru;
      }
    } else if (kandidat.tatapan === null && t - kandidat.tatapanSejak >= lamaStabilMs) tatapanStabil = null;
    if (stabil('pose', poseMentah, lamaStabilMs)) {
      const baru = typeof poseMentah === 'string' && poseMentah ? poseMentah : null;
      if (baru !== poseStabil) {
        if (baru !== null && (poseStabil !== null || pernahPose)) perubahanPose++;
        if (baru !== null) pernahPose = true;
        poseStabil = baru;
      }
    } else if (kandidat.pose === null && t - kandidat.poseSejak >= lamaStabilMs) poseStabil = null;

    const kualitas = d.kualitas && typeof d.kualitas === 'object' ? d.kualitas : {cahaya: 'tidak diketahui', status: 'tidak diketahui'};
    const cahayaBuruk = kualitas.cahaya === 'gelap' || kualitas.cahaya === 'redup';
    const ekspresiMentah = d.ekspresi && typeof d.ekspresi === 'object' && typeof d.ekspresi.label === 'string' ? d.ekspresi : null;
    const bolehEkspresi = wajahAda && !banyakOrang && !cahayaBuruk;
    const labelEkspresi = bolehEkspresi ? (ekspresiMentah?.label || null) : null;
    if (kandidat.ekspresi !== labelEkspresi) {
      kandidat.ekspresi = labelEkspresi; kandidat.ekspresiSejak = t;
      if (ekspresiStabil && ekspresiStabil.label !== labelEkspresi) ekspresiStabil = null;
    }
    if (!bolehEkspresi) ekspresiStabil = null;
    else if (labelEkspresi && t - kandidat.ekspresiSejak >= lamaEkspresiMs) {
      if (ekspresiStabil?.label !== labelEkspresi || ekspresiStabil?.keyakinan !== ekspresiMentah?.keyakinan) {
        ekspresiStabil = {...ekspresiMentah, label: labelEkspresi, jenis: 'label sensor sementara, bukan fakta perasaan', sementara: true};
      }
    } else if (!labelEkspresi) ekspresiStabil = null;

    const dikenalMentah = d.dikenal && typeof d.dikenal === 'object' && typeof d.dikenal.nama === 'string' && d.dikenal.nama ? d.dikenal : null;
    const bolehKenal = wajahAda && !banyakOrang && jumlahWajah === 1 && !cahayaBuruk;
    const kunciIdentitas = bolehKenal && dikenalMentah ? dikenalMentah.nama : null;
    if (!kunciIdentitas) {
      kandidatIdentitas = null; identitasSejak = 0; dikenalStabil = null;
    } else if (kandidatIdentitas !== kunciIdentitas) {
      kandidatIdentitas = kunciIdentitas; identitasSejak = t; dikenalStabil = null;
    } else if (t - identitasSejak >= lamaIdentitasMs) {
      dikenalStabil = {...dikenalMentah, nama: kunciIdentitas, sementara: true};
    }

    const gerakMentah = daftar(d.gerak).filter(g => typeof g === 'string');
    for (const g of gerakMentah) {
      if (!gerakSejak.has(g)) gerakSejak.set(g, t);
      gerakTerakhir.set(g, t);
    }
    for (const [g, wt] of gerakTerakhir) if (t - wt > 1200) { gerakTerakhir.delete(g); gerakSejak.delete(g); }
    const gerak = gerakMentah.filter(g => t - (gerakSejak.get(g) ?? t) >= lamaGerakMs);

    return {
      ...d,
      orang,
      kotak,
      orangSekarang: orangMentah,
      wajahTerlihat,
      banyakOrang,
      ekspresi: ekspresiStabil,
      dikenal: dikenalStabil,
      tangan: Number.isFinite(d.tangan) ? d.tangan : 0,
      gerak,
      benda,
      tatapan: {arah: tatapanStabil, perubahan: perubahanTatapan},
      pose: {nama: poseStabil, perubahan: perubahanPose},
      adegan: {benda, perubahan: perubahanAdegan},
      kualitas,
      temporal: {
        bingkai, durasiMs: t - awal,
        tatapanPerubahan: perubahanTatapan, posePerubahan: perubahanPose, adeganPerubahan: perubahanAdegan,
        lamaStabilMs, lamaGerakMs, lamaEkspresiMs, lamaIdentitasMs,
      },
    };
  }

  return {perbarui, reset, lupakanIdentitas};
}

const KONDISI = {senang: 'senang', bahagia: 'senang', gembira: 'senang', sedih: 'sedih', marah: 'marah', kesal: 'marah',
  takut: 'takut', cemas: 'takut', bingung: 'bingung', jijik: 'jijik', muak: 'jijik', capek: 'lelah', lelah: 'lelah',
  kesepian: 'sedih', kecewa: 'sedih', tenang: 'tenang', santai: 'tenang', lega: 'tenang'};
const KONDISI_RE = /\b(senang|bahagia|gembira|sedih|marah|kesal|takut|cemas|bingung|jijik|muak|capek|lelah|kesepian|kecewa|tenang|santai|lega)\b/g;
const POSITIF_RE = /\b(senang|bahagia|gembira|asik|asyik|seru|menyenangkan|bagus|hebat|keren|suka|cinta|berhasil|libur|makasih|terima kasih|alhamdulillah|lega|tenang|santai)\b/g;
const NEGATIF_RE = /\b(sedih|marah|kesal|takut|cemas|bingung|jijik|muak|capek|lelah|kesepian|kecewa|gagal|benci|buruk|sakit|payah|nyebelin)\b/g;
const NEGASI_RE = /\b(tidak|nggak|gak|enggak|bukan|tak|jangan)\b[^.!?]{0,14}$/;
const labelNegatif = new Set(['sedih', 'marah', 'takut', 'jijik', 'bingung', 'lelah']);
const valenceLabel = label => label === 'senang' || label === 'tenang' ? 'positif' : labelNegatif.has(label) ? 'negatif' : 'netral';

function hitungLexikon(teks, pola) {
  let jumlah = 0;
  pola.lastIndex = 0;
  let m;
  while ((m = pola.exec(teks))) {
    const sebelum = teks.slice(Math.max(0, m.index - 20), m.index);
    if (!NEGASI_RE.test(sebelum)) jumlah++;
  }
  return jumlah;
}

export function petunjukTeks(teks) {
  const kosong = {tersedia: false, teks: null, label: null, negasi: [], koreksi: false, valensi: 'netral'};
  if (typeof teks !== 'string' || !teks.trim()) return kosong;
  const isi = teks.trim().toLowerCase();
  const negasi = [], label = [];
  let koreksi = /\b(bukan|sebenarnya|salah|koreksi|maksudku|padahal|keliru)\b/.test(isi) ||
    /\b(?:tidak|nggak|gak|enggak|tak)\s+(?:merasa\s+|lagi\s+|terlalu\s+)?(?:senang|bahagia|sedih|marah|kesal|takut|cemas|bingung|jijik|muak|capek|lelah|kesepian|kecewa)\b/.test(isi);
  for (const klausa of isi.split(/[.!?;\n,]+/)) {
    const bagian = klausa.trim();
    if (!bagian) continue;
    const orangPertama = /\b(aku|saya|gue|gw)\b/.test(bagian);
    KONDISI_RE.lastIndex = 0;
    let m;
    while ((m = KONDISI_RE.exec(bagian))) {
      const sebelum = bagian.slice(Math.max(0, m.index - 20), m.index);
      const kanon = KONDISI[m[1]] || m[1];
      if (NEGASI_RE.test(sebelum)) negasi.push(kanon);
      else if (orangPertama || /\b(cuma|hanya|merasa|rasanya)\b/.test(sebelum)) label.push(kanon);
    }
  }
  if (negasi.length) koreksi = true;
  const unik = [...new Set(label)];
  let valensi = 'netral';
  if (unik.length === 1) valensi = valenceLabel(unik[0]);
  else if (unik.length > 1) valensi = 'campur';
  else {
    const positif = hitungLexikon(isi, POSITIF_RE), negatif = hitungLexikon(isi, NEGATIF_RE);
    valensi = positif && negatif ? 'campur' : positif ? 'positif' : negatif ? 'negatif' : 'netral';
  }
  return {tersedia: true, teks: isi, label: unik.length === 1 ? unik[0] : null, negasi: [...new Set(negasi)], koreksi, valensi};
}

function ringkasFiturSuara(data) {
  const f = data?.fitur || (data && (data.energi || data.tempo || data.jeda || data.intonasi) ? data : null);
  if (!f) return null;
  const ambil = (x, keys) => {
    if (!x || typeof x !== 'object' || x.tersedia === false) return null;
    const hasil = {};
    for (const k of keys) hasil[k] = x[k] ?? null;
    return hasil;
  };
  return {
    energi: ambil(f.energi, ['label', 'db', 'relatifDb']),
    tempo: ambil(f.tempo, ['label', 'onsetsPerDetik']),
    jeda: ambil(f.jeda, ['jumlah', 'terpanjangMs', 'rasioHening', 'terputus']),
    intonasi: ambil(f.intonasi, ['arah', 'rentangSemiton']),
    emosi: null,
  };
}

// Menggabungkan bukti teks, kamera, dan suara tanpa mengubah label sensor menjadi fakta batin.
export function gabungkanPengamatan({teks = null, kamera = null, suara = null, koreksi = null, sekarang = Date.now()} = {}) {
  const now = typeof sekarang === 'number' && Number.isFinite(sekarang) ? sekarang : Date.now();
  const statusAsli = p => {
    if (!p) return 'tidak tersedia';
    if (p.status === 'kedaluwarsa' || (p.tersedia === false && p.status && p.status !== 'tersedia')) return p.status;
    return statusPengamatan(p, now);
  };
  const statusKamera = statusAsli(kamera);
  const statusMikrofon = statusAsli(suara);
  const kamData = statusKamera === 'tersedia' && kamera?.data && typeof kamera.data === 'object' ? kamera.data : null;
  const suaraData = statusMikrofon === 'tersedia' && suara?.data && typeof suara.data === 'object' ? suara.data : null;
  const kualitasSuara = suaraData?.kualitas || suara?.kualitas || null;
  const suaraCukup = !!suaraData && kualitasSuara?.cukup === true;
  const fiturSuara = suaraCukup ? ringkasFiturSuara(suaraData) : null;

  const teksInfo = petunjukTeks(teks);
  const koreksiInfo = typeof koreksi === 'string' ? petunjukTeks(koreksi) : null;
  const koreksiAktif = teksInfo.koreksi || !!koreksiInfo?.koreksi;
  const negasi = [...new Set([...(teksInfo.negasi || []), ...(koreksiInfo?.negasi || [])])];
  let labelEfektif = koreksiInfo?.label ?? teksInfo.label ?? null;
  if (labelEfektif && negasi.includes(labelEfektif)) labelEfektif = null;

  const ekspresiKam = kamData?.ekspresi && typeof kamData.ekspresi === 'object' && typeof kamData.ekspresi.label === 'string'
    ? kamData.ekspresi : null;
  const labelKam = ekspresiKam?.label ?? null;
  const konflik = new Set();

  if (!koreksiAktif) {
    if (labelKam && labelEfektif && labelKam !== labelEfektif) {
      konflik.add('pernyataan pengguna berbeda dari label ekspresi kamera');
    } else if (labelKam && !labelEfektif) {
      if (teksInfo.valensi === 'positif' && labelNegatif.has(labelKam)) konflik.add('teks positif berbeda dari label ekspresi kamera');
      if (teksInfo.valensi === 'negatif' && (labelKam === 'senang' || labelKam === 'tenang')) konflik.add('teks negatif berbeda dari label ekspresi kamera');
    }
    const f = fiturSuara;
    if (f) {
      const rendah = f.energi?.label === 'pelan' || f.tempo?.label === 'lambat' || f.jeda?.terputus === true || f.intonasi?.arah === 'turun';
      const tinggi = f.energi?.label === 'keras' || f.tempo?.label === 'cepat' || f.intonasi?.arah === 'naik';
      const valensi = labelEfektif ? valenceLabel(labelEfektif) : teksInfo.valensi;
      if (rendah && valensi === 'positif') konflik.add('teks positif tetapi suara pelan/lambat/terputus');
      if (tinggi && labelEfektif && ['sedih', 'takut', 'bingung'].includes(labelEfektif)) konflik.add('pernyataan pengguna tetapi suara keras/cepat');
      if (rendah && labelEfektif === 'marah') konflik.add('pernyataan marah tetapi suara pelan/lambat');
    }
  }

  const sensor = {kamera: statusKamera, mikrofon: statusMikrofon};
  const bukti = {
    teks: teksInfo.tersedia ? {label: teksInfo.label, negasi: teksInfo.negasi, koreksi: teksInfo.koreksi, valensi: teksInfo.valensi} : null,
    kamera: {status: statusKamera, tersedia: statusKamera === 'tersedia', labelEkspresi: labelKam, kualitas: kamData?.kualitas || null},
    suara: {status: statusMikrofon, tersedia: statusMikrofon === 'tersedia', cukup: suaraCukup, ciri: fiturSuara},
  };
  const batas = 'Pengamatan bisa salah, kedaluwarsa, atau tidak lengkap. Label ekspresi kamera bukan fakta keadaan batin; fitur suara (termasuk volume keras) bukan emosi. Koreksi pengguna mengalahkan dugaan sensor. Kamera atau mikrofon mati tidak menghalangi obrolan teks.';
  const dasar = {pasti: false, konflik: [...konflik], ragu: false, koreksi: koreksiAktif, fiturSuara,
    dinyatakanPengguna: null, ekspresiTeramati: null, dugaan: null, sensor, bukti, batas};

  if (koreksiAktif) {
    const label = labelEfektif;
    return {...dasar,
      status: label ? 'dinyatakan_pengguna' : 'tidak diketahui',
      dinyatakanPengguna: label,
      dugaan: label ? {label, sumber: 'koreksi_pengguna', keyakinan: 'sedang'} : null,
      ekspresiTeramati: null,
      catatan: 'Koreksi pengguna mengalahkan dugaan sensor.'};
  }
  if (konflik.size) {
    return {...dasar,
      status: 'ragu', ragu: true,
      dinyatakanPengguna: labelEfektif,
      ekspresiTeramati: labelKam,
      catatan: 'Bukti saling bertentangan; jangan menarik kesimpulan pasti.'};
  }
  if (labelEfektif) {
    return {...dasar,
      status: 'dinyatakan_pengguna',
      dinyatakanPengguna: labelEfektif,
      ekspresiTeramati: labelKam,
      dugaan: {label: labelEfektif, sumber: 'pernyataan_pengguna', keyakinan: 'sedang'},
      catatan: 'Ini pernyataan pengguna, bukan diagnosis; label kamera hanya pengamatan sementara.'};
  }
  return {...dasar,
    status: 'tidak diketahui',
    ekspresiTeramati: labelKam,
    catatan: labelKam
      ? 'Label ekspresi kamera hanya pengamatan sementara, bukan fakta keadaan batin.'
      : fiturSuara
        ? 'Fitur suara tersedia, tetapi volume dan tempo tidak diterjemahkan langsung menjadi emosi.'
        : 'Tidak ada bukti yang cukup untuk menyimpulkan keadaan pengguna.'};
}
