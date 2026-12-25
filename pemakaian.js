/* Pencatatan pemakaian token dan perkiraan biaya untuk Ringly.
   Gagasan paritas dari OpenAmika (MIT, MekaHime Inc.) tentang normalisasi usage penyedia dan harga;
   ditulis ulang secara independen. Modul murni; tanpa jaringan atau DOM.
   Ledger hanya ada di memori sesi: tidak menyimpan prompt, jawaban, atau kunci API. */

export const KUNCI_HARGA = 'ringly-harga-api-v1';
export const BAWAAN_HARGA = Object.freeze({masukan: 0, keluaran: 0});

const MAKS_HARGA = 100000, MAKS_BARIS = 1000;

function bulat(nilai, faktor) {
  return Math.round(nilai * faktor) / faktor;
}

function angkaToken(nilai) {
  if (typeof nilai === 'number') return Number.isFinite(nilai) && nilai >= 0 ? Math.round(nilai) : null;
  if (typeof nilai === 'string' && nilai.trim() !== '') {
    const n = Number(nilai);
    return Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
  }
  return null;
}

function angkaBiaya(nilai) {
  if (typeof nilai === 'number') return Number.isFinite(nilai) && nilai >= 0 ? bulat(nilai, 1e10) : null;
  if (typeof nilai === 'string' && nilai.trim() !== '') {
    const n = Number(nilai);
    return Number.isFinite(n) && n >= 0 ? bulat(n, 1e10) : null;
  }
  return null;
}

function angkaHarga(nilai) {
  if (nilai === null || nilai === undefined || typeof nilai === 'boolean') return 0;
  if (typeof nilai === 'string' && nilai.trim() === '') return 0;
  const n = Number(nilai);
  if (!Number.isFinite(n) || n < 0) return 0;
  return bulat(Math.min(MAKS_HARGA, n), 1e6);
}

export function bersihkanHarga(nilai) {
  const o = nilai && typeof nilai === 'object' ? nilai : {};
  return {
    masukan: angkaHarga(o.masukan ?? o.input),
    keluaran: angkaHarga(o.keluaran ?? o.output),
  };
}

export function muatHarga(penyimpanan) {
  try {
    const gudang = penyimpanan ?? globalThis.localStorage;
    const mentah = gudang?.getItem?.(KUNCI_HARGA);
    if (!mentah) return bersihkanHarga(null);
    return bersihkanHarga(JSON.parse(mentah));
  } catch {
    return bersihkanHarga(null);
  }
}

export function simpanHarga(nilai, penyimpanan) {
  const bersih = bersihkanHarga(nilai);
  try {
    const gudang = penyimpanan ?? globalThis.localStorage;
    gudang?.setItem?.(KUNCI_HARGA, JSON.stringify(bersih));
  } catch {}
  return bersih;
}

/** Perkiraan kasar token dari panjang teks (sekitar 4 karakter per token); bukan tokenizer nyata. */
export function perkiraanToken(teks) {
  const s = String(teks ?? '');
  if (!s.trim()) return 0;
  return Math.max(1, Math.ceil(s.length / 4));
}

function objekWadah(mentah) {
  if (!mentah || typeof mentah !== 'object') return [];
  return [mentah.usage, mentah.message?.usage, mentah.usageMetadata, mentah.response?.usage, mentah.response?.usageMetadata]
    .filter(o => o && typeof o === 'object');
}

function ambilToken(wadah, keys) {
  for (const u of wadah) {
    for (const key of keys) {
      if (Object.hasOwn(u, key)) {
        const n = angkaToken(u[key]);
        if (n !== null) return {nilai: n, kunci: key};
      }
    }
  }
  return {nilai: null, kunci: null};
}

function ambilCache(wadah) {
  for (const u of wadah) {
    const langsung = ambilToken([u], ['cache_read_input_tokens', 'cached_tokens', 'cachedContentTokenCount']);
    if (langsung.nilai !== null) return langsung.nilai;
    for (const detailKey of ['prompt_tokens_details', 'input_tokens_details']) {
      const detail = u[detailKey];
      if (detail && typeof detail === 'object') {
        const n = angkaToken(detail.cached_tokens);
        if (n !== null) return n;
      }
    }
  }
  return null;
}

function ambilBiaya(mentah, wadah) {
  const sumber = [...wadah, mentah, mentah?.message, mentah?.response].filter(o => o && typeof o === 'object');
  for (const o of sumber) {
    if (Object.hasOwn(o, 'cost')) {
      const n = angkaBiaya(o.cost);
      if (n !== null) return n;
    }
  }
  for (const o of sumber) {
    if (Object.hasOwn(o, 'cost_in_usd_ticks')) {
      const n = angkaBiaya(o.cost_in_usd_ticks);
      if (n !== null) return bulat(n / 1e10, 1e12);
    }
  }
  return null;
}

/** Menormalkan objek usage dari format Anthropic, OpenAI, Gemini, OpenRouter, atau xAI. */
export function normalisasiUsage(mentah) {
  const wadah = objekWadah(mentah);
  if (!wadah.length) return null;
  const masukan = ambilToken(wadah, ['input_tokens', 'prompt_tokens', 'promptTokenCount', 'inputTokens']).nilai;
  const keluaranMentah = ambilToken(wadah, ['output_tokens', 'completion_tokens', 'candidatesTokenCount', 'outputTokens']);
  let keluaran = keluaranMentah.nilai;
  const pikir = ambilToken(wadah, ['thoughtsTokenCount', 'thoughts_tokens']).nilai;
  if (pikir !== null && (keluaran === null || keluaranMentah.kunci === 'candidatesTokenCount')) {
    keluaran = (keluaran ?? 0) + pikir;
  }
  const total = ambilToken(wadah, ['total_tokens', 'totalTokenCount', 'totalTokens']).nilai;
  const cache = ambilCache(wadah);
  const biayaLangsung = ambilBiaya(mentah, wadah);
  if (masukan === null && keluaran === null && total === null && cache === null && biayaLangsung === null) return null;
  return {masukan, keluaran, total, cache, biayaLangsung};
}

/** Menggabungkan usage bertahap (misal message_start + message_delta Anthropic); nilai baru yang valid menang. */
export function gabungUsage(akumulasi, baru) {
  const a = akumulasi && typeof akumulasi === 'object' ? akumulasi : null;
  const b = baru && typeof baru === 'object' ? baru : null;
  if (!a && !b) return null;
  const pilih = key => (b && b[key] !== null && b[key] !== undefined ? b[key] : (a && a[key] !== null && a[key] !== undefined ? a[key] : null));
  return {
    masukan: pilih('masukan'),
    keluaran: pilih('keluaran'),
    total: pilih('total'),
    cache: pilih('cache'),
    biayaLangsung: pilih('biayaLangsung'),
  };
}

/** Merangkum usage terakumulasi; token yang tidak dilaporkan penyedia ditandai perkiraan. */
export function ringkasPemakaian(akumulasi, teksMasuk = '', teksKeluar = '') {
  const a = akumulasi && typeof akumulasi === 'object' ? akumulasi : {};
  const angka = v => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);
  const masukanPenyedia = angka(a.masukan), keluaranPenyedia = angka(a.keluaran);
  const totalPenyedia = angka(a.total);
  const masukan = masukanPenyedia !== null ? masukanPenyedia : perkiraanToken(teksMasuk);
  const keluaran = keluaranPenyedia !== null ? keluaranPenyedia : perkiraanToken(teksKeluar);
  const total = totalPenyedia !== null ? totalPenyedia : masukan + keluaran;
  const perkiraan = masukanPenyedia === null || keluaranPenyedia === null;
  const sumber = perkiraan ? (masukanPenyedia === null && keluaranPenyedia === null ? 'perkiraan' : 'campuran') : 'penyedia';
  return {
    masukan,
    keluaran,
    total,
    cache: angka(a.cache),
    biayaLangsung: angka(a.biayaLangsung),
    perkiraan,
    sumber,
  };
}

/** Menghitung biaya: biaya dari penyedia diutamakan; jika tidak ada, pakai harga pengguna (0 = belum dihitung). */
export function hitungBiaya(pemakaian, harga) {
  const p = pemakaian && typeof pemakaian === 'object' ? pemakaian : {};
  const langsung = angkaBiaya(p.biayaLangsung);
  if (langsung !== null) return {biaya: langsung, sumber: 'penyedia'};
  const h = bersihkanHarga(harga);
  if (h.masukan === 0 && h.keluaran === 0) return {biaya: null, sumber: null};
  const masuk = angkaToken(p.masukan) ?? 0;
  const keluar = angkaToken(p.keluaran) ?? 0;
  const biaya = bulat((masuk / 1e6) * h.masukan + (keluar / 1e6) * h.keluaran, 1e8);
  return {biaya, sumber: 'perkiraan-harga'};
}

/** Ledger sesi di memori; harga dihitung ulang saat ringkasan diminta. */
export function buatLedger() {
  let baris = [];

  function catat(pemakaian, opsi = {}) {
    if (!pemakaian || typeof pemakaian !== 'object') return null;
    const o = opsi && typeof opsi === 'object' ? opsi : {};
    const sumber = ['penyedia', 'campuran', 'perkiraan'].includes(pemakaian.sumber) ? pemakaian.sumber : 'perkiraan';
    const entri = {
      waktu: Number.isFinite(Number(o.waktu)) ? Number(o.waktu) : Date.now(),
      penyedia: String(o.penyedia ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, 40),
      model: String(o.model ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, 120),
      masukan: angkaToken(pemakaian.masukan) ?? 0,
      keluaran: angkaToken(pemakaian.keluaran) ?? 0,
      total: angkaToken(pemakaian.total) ?? ((angkaToken(pemakaian.masukan) ?? 0) + (angkaToken(pemakaian.keluaran) ?? 0)),
      cache: angkaToken(pemakaian.cache),
      biayaLangsung: angkaBiaya(pemakaian.biayaLangsung),
      perkiraan: pemakaian.perkiraan === true || sumber !== 'penyedia',
      sumber,
    };
    baris.push(entri);
    if (baris.length > MAKS_BARIS) baris = baris.slice(-MAKS_BARIS);
    return {...entri};
  }

  function ringkasan(harga) {
    const h = bersihkanHarga(harga);
    let masukan = 0, keluaran = 0, total = 0, cache = 0, perkiraanPanggilan = 0;
    let panggilanBerbiaya = 0, panggilanTanpaHarga = 0, jumlahBiaya = 0;
    const jenis = new Set();
    for (const e of baris) {
      masukan += e.masukan;
      keluaran += e.keluaran;
      total += e.total;
      if (e.cache !== null) cache += e.cache;
      if (e.perkiraan) perkiraanPanggilan++;
      const b = hitungBiaya(e, h);
      if (b.biaya === null) {
        panggilanTanpaHarga++;
      } else {
        panggilanBerbiaya++;
        jumlahBiaya += b.biaya;
        jenis.add(b.sumber);
      }
    }
    let biaya = null, sumberBiaya = null;
    if (panggilanBerbiaya > 0) {
      biaya = bulat(jumlahBiaya, 1e8);
      if (panggilanTanpaHarga > 0 || jenis.size > 1) sumberBiaya = 'campuran';
      else sumberBiaya = [...jenis][0];
    }
    return {
      panggilan: baris.length,
      masukan,
      keluaran,
      total,
      cache,
      perkiraanPanggilan,
      biaya,
      panggilanBerbiaya,
      panggilanTanpaHarga,
      sumberBiaya,
      terakhir: baris.length ? {...baris[baris.length - 1]} : null,
    };
  }

  function reset() {
    baris = [];
  }

  return {catat, ringkasan, reset, get jumlah() { return baris.length; }};
}
