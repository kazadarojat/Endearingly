/* Kata bangun untuk transkrip mikrofon.
   Bukan keyword spotting akustik dan bukan verifikasi suara: hanya menyaring teks hasil STT.
   Modul murni; tidak menyentuh jaringan, kamera, atau API server. */

export const KUNCI_BANGUN = 'ringly-kata-bangun-v1';
export const BAWAAN = Object.freeze({ aktif: false, frasa: 'ringly', jendelaDetik: 15 });

const PENGISI_AWAL = new Set(['hai', 'halo', 'hei', 'hey', 'hi', 'oke', 'ok', 'eh', 'um', 'hmm']);

/** Menormalkan teks untuk perbandingan: NFKC, huruf kecil, tanda baca menjadi spasi. */
export function normalisasiTeks(teks) {
  return String(teks ?? '')
    .normalize('NFKC')
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function bersihkanPengaturan(nilai) {
  const o = nilai && typeof nilai === 'object' ? nilai : {};
  const frasa = normalisasiTeks(o.frasa).slice(0, 40);
  const jendela = Number(o.jendelaDetik);
  return {
    aktif: o.aktif === true,
    frasa: frasa || BAWAAN.frasa,
    jendelaDetik: Number.isFinite(jendela) ? Math.max(3, Math.min(120, Math.round(jendela))) : BAWAAN.jendelaDetik,
  };
}

export function muatPengaturan(penyimpanan = globalThis.localStorage) {
  try {
    const mentah = penyimpanan?.getItem?.(KUNCI_BANGUN);
    if (!mentah) return { ...BAWAAN };
    return bersihkanPengaturan(JSON.parse(mentah));
  } catch {
    return { ...BAWAAN };
  }
}

export function simpanPengaturan(nilai, penyimpanan = globalThis.localStorage) {
  const bersih = bersihkanPengaturan(nilai);
  try { penyimpanan?.setItem?.(KUNCI_BANGUN, JSON.stringify(bersih)); } catch {}
  return bersih;
}

/**
 * Mencocokkan frasa bangun di awal ucapan, dengan sedikit kata pengisi seperti "hai" atau "halo".
 * Mengembalikan sisa ucapan setelah frasa agar bisa langsung diproses sebagai permintaan.
 */
export function cekKataBangun(teks, frasa) {
  const asli = String(teks ?? '').trim();
  const target = normalisasiTeks(frasa).split(' ').filter(Boolean);
  const kata = [];
  for (const mentah of asli.split(/\s+/).filter(Boolean)) {
    const normal = normalisasiTeks(mentah);
    if (normal) kata.push({ mentah, normal });
  }
  if (!target.length || kata.length < target.length)
    return { cocok: false, sisa: asli, hanyaFrasa: false };

  const sisaDari = mulai => kata.slice(mulai + target.length).map(k => k.mentah).join(' ').trim();
  for (let mulai = 0; mulai <= Math.min(2, kata.length - target.length); mulai++) {
    if (mulai > 0 && !PENGISI_AWAL.has(kata[mulai - 1].normal))
      break;
    let cocok = true;
    for (let i = 0; i < target.length; i++) {
      if (kata[mulai + i].normal !== target[i]) { cocok = false; break; }
    }
    if (cocok) {
      const sisa = sisaDari(mulai);
      return { cocok: true, sisa, hanyaFrasa: !sisa };
    }
  }
  return { cocok: false, sisa: asli, hanyaFrasa: false };
}

/**
 * Gerbang stateful untuk satu sesi mikrofon. Saat fitur mati, semua ucapan diterima.
 * Saat aktif, ucapan tanpa kata bangun diabaikan sampai jendela aktif habis.
 */
export function buatGerbang(opsi = {}) {
  const muat = typeof opsi.muat === 'function' ? opsi.muat : () => muatPengaturan();
  const sekarang = typeof opsi.sekarang === 'function' ? opsi.sekarang : Date.now;
  let terbukaSampai = 0;

  function periksa(teks) {
    const asli = String(teks ?? '').trim();
    const setelan = bersihkanPengaturan(muat());
    if (!setelan.aktif)
      return { terima: true, teks: asli, alasan: 'nonaktif', frasa: setelan.frasa };
    const cek = cekKataBangun(asli, setelan.frasa);
    if (cek.cocok) {
      terbukaSampai = sekarang() + setelan.jendelaDetik * 1000;
      if (cek.hanyaFrasa)
        return { terima: false, teks: '', alasan: 'hanya-kata-bangun', frasa: setelan.frasa };
      return { terima: true, teks: cek.sisa, alasan: 'kata-bangun', frasa: setelan.frasa };
    }
    if (sekarang() < terbukaSampai)
      return { terima: true, teks: asli, alasan: 'jendela', frasa: setelan.frasa };
    return { terima: false, teks: asli, alasan: 'tanpa-kata-bangun', frasa: setelan.frasa };
  }

  function tutup() {
    terbukaSampai = 0;
  }

  function tersisa() {
    return Math.max(0, Math.round((terbukaSampai - sekarang()) / 1000));
  }

  return { periksa, tutup, tersisa };
}
