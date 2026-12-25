// Kedekatan simulasi lokal yang transparan. Dihitung deterministik dari statistik
// interaksi 30 hari; bukan perasaan nyata, bukan diagnosis, dan bukan izin.

export const TINGKAT = Object.freeze([
  Object.freeze({level: 1, id: 'baru', nama: 'Baru kenal', minimal: 0}),
  Object.freeze({level: 2, id: 'mulai', nama: 'Mulai akrab', minimal: 10}),
  Object.freeze({level: 3, id: 'akrab', nama: 'Akrab', minimal: 40}),
  Object.freeze({level: 4, id: 'dekat', nama: 'Dekat', minimal: 100}),
  Object.freeze({level: 5, id: 'sangat', nama: 'Sangat dekat', minimal: 200}),
]);

function angka(nilai, maks = 100000) {
  if (typeof nilai !== 'number' || !Number.isFinite(nilai)) return 0;
  return Math.max(0, Math.min(maks, Math.floor(nilai)));
}

export function skor(profil) {
  const interaksi = angka(profil?.interaksi);
  const hariAktif = Math.min(interaksi, angka(profil?.hariAktif));
  return interaksi + hariAktif * 2;
}

export function tingkat(profil) {
  const nilai = skor(profil);
  let kini = TINGKAT[0];
  for (const t of TINGKAT) if (nilai >= t.minimal) kini = t;
  const berikut = TINGKAT.find(t => t.minimal > kini.minimal) || null;
  const kemajuan = berikut
    ? Math.min(100, Math.max(0, Math.round((nilai - kini.minimal) / (berikut.minimal - kini.minimal) * 100)))
    : 100;
  return {
    level: kini.level, id: kini.id, nama: kini.nama, skor: nilai,
    kemajuan, berikut: berikut ? berikut.nama : null,
  };
}

export function ringkasan(profil) {
  const t = tingkat(profil);
  const interaksi = angka(profil?.interaksi);
  const hariAktif = Math.min(interaksi, angka(profil?.hariAktif));
  const lanjut = t.berikut ? ' (' + t.kemajuan + '% menuju ' + t.berikut + ')' : ' (tingkat tertinggi)';
  return 'Kedekatan simulasi: ' + t.nama + ' · tingkat ' + t.level + '/5' + lanjut + '. ' +
    'Dihitung lokal dari ' + interaksi + ' pesan pengguna dan ' + hariAktif + ' hari aktif dalam 30 hari terakhir. ' +
    'Ini fiksi karakter, bukan perasaan nyata dan bukan izin.';
}
