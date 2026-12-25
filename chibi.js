// Mode Chibi: Ringly digambar langsung di kanvas. Titik (0,0) = tengah kepala.
// Busana Ringly selalu kemeja atau blus. Jangan menambahkan hoodie atau kaos.
const GARIS = '#3a2236', TEPI = '#94606f', KULIT = '#ffe3d3';

export const PILIHAN = {
  rambut:      {label: 'Model rambut', opsi: {panjang: 'Panjang', kembar: 'Kuncir dua', kuda: 'Ekor kuda', bob: 'Bob'}},
  warnaRambut: {label: 'Warna rambut'},
  gradasi:     {label: 'Gradasi rambut'},
  hiasan:      {label: 'Hiasan kepala', opsi: {pita: 'Pita', bando: 'Bando', jepit: 'Jepit bunga', tanpa: 'Tanpa'}},
  kacamata:    {label: 'Kacamata', opsi: {tidak: 'Tidak', ya: 'Ya'}},
  mata:        {label: 'Warna mata'},
  atasan:      {label: 'Atasan', opsi: {pita: 'Kemeja pita', renda: 'Blus renda', rompi: 'Kemeja rompi', blazer: 'Kemeja blazer'}},
  punggung:    {label: 'Pita punggung', opsi: {tidak: 'Tidak', ya: 'Ya'}},
  latar:       {label: 'Latar', opsi: {gelap: 'Gelap', langit: 'Langit'}},
  warnaAtasan: {label: 'Warna atasan'},
  rok:         {label: 'Rok', opsi: {lipit: 'Rok lipit', mekar: 'Rok mekar', panjang: 'Rok panjang'}},
  warnaRok:    {label: 'Warna rok'},
  aksen:       {label: 'Warna pita & aksen'},
};
export const BAWAAN = {
  rambut: 'panjang', warnaRambut: '#1b141c', gradasi: '#8a2440', hiasan: 'pita', kacamata: 'tidak', mata: '#a3304f',
  atasan: 'pita', punggung: 'tidak', latar: 'gelap', warnaAtasan: '#201a22', rok: 'lipit', warnaRok: '#1f1a22', aksen: '#8f1f38',
};

// mata, mulut, alis, rona pipi, pose tangan, efek, miring kepala
const RUPA = {
  tidur:     ['tutup', 'kecil', null, 0, 'diam', 'zzz', .13],
  ngantuk:   ['setengah', 'kecil', 'sedih', 0, 'diam', 'zzz', .11],
  santai:    ['buka', 'senyum', null, 0, 'diam'],
  senyum:    ['buka', 'lebar', null, 1, 'diam', null, -.05],
  kalem:     ['tutup', 'senyum', null, 1, 'dada', null, .07],
  melamun:   ['setengah', 'datar', null, 0, 'dagu', 'pikir', -.11],
  nyanyi:    ['senang', 'o', null, 1, 'girang', 'not'],
  penasaran: ['buka', 'o', 'naik', 0, 'dagu', 'tanya', .15],
  nguap:     ['tutup', 'nguap', 'sedih', 0, 'mulut', 'air', -.06],
  kedipgoda: ['kedip1', 'kucing', 'naik', 1, 'pipi', 'kilau', -.12],
  lirik:     ['setengah', 'kucing', 'naik', 1, 'pinggang'],
  lihat:     ['buka', 'senyum', null, 1, 'diam'],
  hangat:    ['buka', 'lebar', null, 1, 'dada', null, .06],
  bicara:    ['buka', 'senyum', null, 1, 'bicara'],
  mikir:     ['buka', 'datar', 'naik', 0, 'dagu', 'pikir', .11],
  senang:    ['bintang', 'lebar', 'naik', 1, 'girang', 'kilau'],
  sapa:      ['senang', 'lebar', null, 1, 'lambai', 'kilau', .08],
  sayang:    ['hati', 'lebar', null, 2, 'malu', 'hati'],
  malu:      ['gembira', 'kucing', 'sedih', 2, 'malu', 'keringat', -.08],
  kaget:     ['kaget', 'o', 'naik', 0, 'kaget', 'seru'],
  sedih:     ['berkaca', 'sedih', 'sedih', 0, 'dada', 'air', .09],
  peluk:     ['senang', 'senyum', null, 1, 'peluk', 'hati'],
  ketawa:    ['gembira', 'nguap', null, 1, 'perut', 'kilau'],
  ngambek:   ['setengah', 'manyun', 'marah', 1, 'pinggang', 'marah', -.1],
  semangat:  ['bintang', 'lebar', 'marah', 1, 'semangat', 'kilau'],
  makan:     ['senang', 'kucing', null, 1, 'makan', 'not'],
  jaga:      ['buka', 'datar', 'marah', 0, 'silang'],
  bangga:    ['senang', 'kucing', 'naik', 1, 'pinggang', 'kilau', -.09],
  jahil:     ['kedip1', 'melet', 'naik', 1, 'pipi', null, .12],
  nangis:    ['nangis', 'nangis', 'sedih', 1, 'mata', null, .05],
  terharu:   ['berkaca', 'senyum', 'sedih', 2, 'dada', 'kilau', .07],
  takut:     ['kaget', 'gelombang', 'sedih', 0, 'dada', 'suram', -.05],
  bingung:   ['buka', 'gelombang', 'naik', 0, 'kepala', 'tanya', .15],
  pusing:    ['pusing', 'gelombang', 'sedih', 0, 'kepala', 'putar'],
  bosan:     ['garis', 'datar', null, 0, 'dagu', 'titik', .1],
  cemburu:   ['setengah', 'manyun', 'marah', 1, 'dada', 'marah', .11],
  marah:     ['buka', 'teriak', 'marah', 2, 'kepal', 'marah'],
  kecewa:    ['tutup', 'sedih', 'sedih', 0, 'diam', 'suram', .09],
  kagum:     ['bintang', 'o', 'naik', 1, 'dada', 'kilau'],
  lapar:     ['bintang', 'ngiler', null, 1, 'perut', null, .05],
  jempol:    ['kedip1', 'lebar', null, 1, 'jempol', 'kilau', .08],
  peace:     ['senang', 'lebar', null, 1, 'peace', 'kilau', -.08],
  cium:      ['kedip1', 'cium', null, 2, 'mulut', 'hati', -.08],
  manja:     ['berkaca', 'kucing', 'sedih', 2, 'malu', 'hati', .13],
  curiga:    ['setengah', 'datar', 'naik', 0, 'pinggang', 'tanya', .11],
  kesal:     ['setengah', 'manyun', 'marah', 1, 'pinggang', 'keringat', -.07],
  gugup:     ['buka', 'gelombang', 'sedih', 2, 'dada', 'keringat', .04],
  lega:      ['senang', 'lebar', 'naik', 1, 'dada', 'kilau', .04],
  rindu:     ['berkaca', 'kecil', 'sedih', 2, 'dada', 'hati', -.08],
  murung:    ['setengah', 'sedih', 'sedih', 0, 'dagu', 'suram', .1],
  panik:     ['kaget', 'teriak', 'sedih', 0, 'kaget', 'seru', 0],
  sombong:   ['setengah', 'kucing', 'naik', 1, 'pinggang', 'kilau', -.11],
  heran:     ['buka', 'datar', 'naik', 0, 'pipi', 'tanya', -.1],
  berharap:  ['bintang', 'senyum', 'sedih', 2, 'dada', 'kilau', .08],
  kucing:    ['senang', 'kucing', 'naik', 2, 'pipi', 'hati', -.08],
  kenyang:   ['tutup', 'kucing', null, 2, 'perut', 'kilau', -.05],
  canggung:  ['buka', 'gelombang', 'sedih', 2, 'kepala', 'keringat', -.08],
  jijik:     ['setengah', 'melet', 'marah', 0, 'silang', 'suram', -.09],
  bengong:   ['buka', 'datar', null, 0, 'dagu', 'titik', .09],
  takjub:    ['bintang', 'o', 'naik', 2, 'pipi', 'kilau', -.07],
  menyesal:  ['berkaca', 'sedih', 'sedih', 1, 'dada', 'suram', .08],
  cuek:      ['setengah', 'datar', 'naik', 0, 'silang', 'titik', -.08],
  menolak:   ['tutup', 'manyun', 'marah', 0, 'silang', 'marah', -.06],
  setuju:    ['senang', 'lebar', 'naik', 1, 'dagu', 'kilau', .04],
  terpesona: ['hati', 'kucing', 'naik', 2, 'pipi', 'hati', .07],
  menang:    ['bintang', 'lebar', 'naik', 1, 'girang', 'kilau', -.04],
  hormat:    ['tutup', 'senyum', null, 1, 'hormat', null, .12],
  berdoa:    ['tutup', 'kecil', null, 1, 'doa', null, .1],
  tunduk:    ['setengah', 'kecil', 'sedih', 1, 'tunduk', 'suram', .2],
  kedinginan:['garis', 'gelombang', 'sedih', 0, 'gigil', 'keringat', -.06],
  kegerahan: ['setengah', 'o', 'sedih', 2, 'kipas', 'keringat', .08],
  berbisik:  ['kedip1', 'kecil', 'naik', 1, 'bisik', null, .14],
  merajuk:   ['tutup', 'manyun', 'marah', 1, 'pinggang', 'titik', -.11],
  menunjuk:  ['buka', 'o', 'naik', 0, 'tunjuk', 'seru', .04],
  menari:    ['senang', 'lebar', null, 1, 'tari', 'not', 0],
  genit:     ['kedip1', 'kucing', 'naik', 2, 'pipi', 'hati', -.13],
  menghibur: ['gembira', 'lebar', 'naik', 1, 'tepuk', 'kilau', .06],
  gemas:     ['gembira', 'kucing', 'sedih', 2, 'x_tutuptelinga', 'hati', .06],
  tersipu:   ['tutup', 'gelombang', 'sedih', 2, 'malu', 'bunga', .1],
  ngakak:    ['gembira', 'nguap', 'naik', 1, 'perut', 'konfeti', -.12],
  sinis:     ['lirik', 'miring', 'marah', 0, 'silang', 'titik', -.07],
  syok:      ['titik', 'teriak', 'naik', 0, 'kaget', 'petir'],
  melotot:   ['kaget', 'kertak', 'marah', 0, 'pinggang', 'sorot', .05],
  patahhati: ['patah', 'sedih', 'sedih', 0, 'dada', 'retak', .12],
  jatuhcinta:['hati', 'lebar', 'naik', 2, 'hati', 'bunga', -.06],
  ngorok:    ['tutup', 'ngiler', null, 0, 'x_bantal', 'zzz', .17],
  sakit:     ['lelah', 'gelombang', 'sedih', 2, 'kepala', 'uap', .12],
  fokus:     ['buka', 'datar', 'marah', 0, 'x_laptop', 'sorot'],
  tekad:     ['api', 'gigi', 'marah', 1, 'kepal', 'api'],
  pasrah:    ['garis', 'miring', 'sedih', 0, 'x_angkatbahu', 'titik', .1],
  lelah:     ['silang', 'o', 'sedih', 0, 'tunduk', 'uap', .16],
  ceria:     ['senang', 'gigi', 'naik', 1, 'x_hore', 'bunga', .05],
  damai:     ['tutup', 'senyum', null, 1, 'doa', 'bunga', -.05],
  nakal:     ['kedip1', 'taring', 'marah', 1, 'x_tunjukatas', 'kilau', .1],
  iri:       ['lirik', 'gembung', 'marah', 1, 'kepal', 'api', -.08],
  waspada:   ['lirik', 'kertak', 'naik', 0, 'x_lindung', 'seru', -.04],
  merinding: ['titik', 'gelombang', 'sedih', 0, 'gigil', 'suram'],
  terkesima: ['bintang', 'ngiler', 'naik', 2, 'x_tutuptelinga', 'bunga', .05],
  ngopi:     ['tutup', 'senyum', null, 1, 'x_minum', 'uap', .05],
  membaca:   ['setengah', 'kecil', null, 0, 'x_baca', 'pikir', .08],
  pamit:     ['berkaca', 'senyum', 'sedih', 1, 'lambai', 'hati', .1],
  pesta:     ['bintang', 'gigi', 'naik', 1, 'x_hore', 'konfeti'],
  ngintip:   ['lirik', 'o', 'naik', 1, 'x_teropong', 'tanya', .12],
  mewek:     ['nangis', 'gembung', 'sedih', 2, 'x_bantal', 'air', -.07],
  detektif:  ['hitam', 'miring', 'naik', 0, 'x_kaca', 'tanya', .08],
  main:      ['bintang', 'gigi', 'marah', 1, 'x_main', 'petir', -.04],
  selfie:    ['kedip1', 'cium', 'naik', 2, 'x_selfie', 'kilau', .13],
  syukur:    ['senang', 'senyum', 'sedih', 2, 'mohon', 'bunga', .09],
  menyemangati: ['api', 'lebar', 'naik', 1, 'semangat', 'konfeti', .05],
};

// posisi tangan [kiri x, y, kanan x, y]
const POSE = {
  diam:     [-64, 214, 64, 214],
  lambai:   [-64, 214, 118, 62],
  girang:   [-108, 60, 108, 60],
  peluk:    [-126, 134, 126, 134],
  semangat: [-34, 172, 102, 74],
  dagu:     [-16, 170, 24, 102],
  malu:     [-50, 72, 50, 72],
  makan:    [-18, 98, 18, 98],
  kaget:    [-88, 122, 88, 122],
  dada:     [-9, 142, 9, 142],
  perut:    [-20, 176, 20, 176],
  pinggang: [-40, 186, 40, 186],
  mulut:    [-64, 214, 14, 84],
  bicara:   [-64, 214, 84, 146],
  pipi:     [-64, 214, 76, 66],
  mata:     [-34, 70, 34, 70],
  silang:   [20, 136, -20, 140],
  kepala:   [-64, 214, 82, 6],
  kepal:    [-58, 150, 58, 150],
  jempol:   [-64, 214, 76, 126],
  peace:    [-64, 214, 80, 84],
  dengar:   [-64, 214, 90, 68],
  pikir:    [-16, 170, 24, 102],
  tepuk:    [-22, 142, 22, 142],
  hormat:   [-64, 214, 58, 58],
  tunduk:   [-16, 150, 16, 150],
  doa:      [-12, 132, 12, 132],
  tunjuk:   [-64, 214, 108, 118],
  hati:     [-24, 118, 24, 118],
  buka:     [-112, 118, 112, 118],
  tari:     [-112, 70, 104, 92],
  tutupmuka:[-36, 76, 36, 76],
  mohon:    [-14, 104, 14, 116],
  gigil:    [24, 156, -24, 164],
  kipas:    [-64, 214, 62, 82],
  bisik:    [-64, 214, 26, 92],
  // pose khusus chibi, sebagian membawa benda
  x_hore:         [-96, 26, 96, 26],
  x_angkatbahu:   [-100, 138, 100, 138],
  x_tutuptelinga: [-80, 58, 80, 58],
  x_lindung:      [26, 104, -26, 104],
  x_tunjukatas:   [-40, 186, 92, 34],
  x_oke:          [-30, -58, 30, -58],
  x_sayap:        [-108, 172, 108, 172],
  x_selfie:       [-72, 92, 108, 44],
  x_telepon:      [-40, 186, 76, 62],
  x_teropong:     [-36, 50, 36, 50],
  x_kaca:         [-40, 186, 72, 92],
  x_minum:        [-17, 116, 17, 116],
  x_baca:         [-38, 150, 38, 150],
  x_laptop:       [-26, 172, 26, 172],
  x_main:         [-27, 146, 27, 146],
  x_bantal:       [-32, 150, 32, 158],
  x_bunga:        [-10, 158, 10, 164],
  x_kado:         [-36, 160, 36, 160],
  x_es:           [-64, 214, 48, 112],
  x_mikrofon:     [-92, 120, 24, 108],
};
export const POSE_KHUSUS = {
  x_hore: 'hore', x_angkatbahu: 'angkat bahu', x_tutuptelinga: 'pegang pipi', x_lindung: 'berlindung', x_tunjukatas: 'ide!',
  x_oke: 'tanda oke', x_sayap: 'terbang', x_selfie: 'selfie', x_telepon: 'menelepon', x_teropong: 'teropong', x_kaca: 'kaca pembesar',
  x_minum: 'minum kopi', x_baca: 'baca buku', x_laptop: 'main laptop', x_main: 'main game', x_bantal: 'peluk bantal',
  x_bunga: 'bawa bunga', x_kado: 'bawa kado', x_es: 'es krim', x_mikrofon: 'karaoke',
};
// bentuk telapak [kiri, kanan]
const TELAPAK = {
  x_hore: ['buka', 'buka'], x_angkatbahu: ['buka', 'buka'], x_sayap: ['buka', 'buka'], x_selfie: ['peace', null],
  x_tunjukatas: [null, 'tunjuk'], x_mikrofon: ['buka', null], x_lindung: ['buka', 'buka'],
};
const RIANG = ['senang', 'ketawa', 'semangat', 'lega', 'setuju', 'menang', 'menari', 'menghibur', 'ngakak', 'tekad', 'ceria', 'pesta', 'menyemangati', 'gemas'];
const LAYU = ['sedih', 'ngantuk', 'tidur', 'murung', 'menyesal', 'rindu', 'patahhati', 'sakit', 'lelah', 'pasrah', 'mewek', 'ngorok'];
const TEGAK = ['kaget', 'senang', 'semangat', 'takjub', 'panik', 'berharap', 'syok', 'melotot', 'ceria', 'pesta', 'tekad', 'waspada'];
const tangan = [...POSE.diam];
let lalu = 0, moodLalu = '', ganti = 0, gaya = BAWAAN;

// sentuhan: posisi bagian tubuh diingat dari bingkai terakhir
let mBadan = null, mKepala = null, pegangan = null;
let tarikAwal = null, tarikBagian = null;
const tarikK = {x: 0, y: 0, putar: 0}, tujuK = {x: 0, y: 0, putar: 0};
const tarikB = {x: 0, y: 0, putar: 0}, tujuB = {x: 0, y: 0, putar: 0};
const nolTarik = (a, b) => { a.x = 0; a.y = 0; a.putar = 0; if (b) { b.x = 0; b.y = 0; b.putar = 0; } };
const KEPALA_TARIK = ['kepala', 'pita'];
const BADAN_TARIK = ['wajah', 'hidung', 'bahu', 'kaki'];
const tataDari = t => {
  const n = (v, b) => typeof v === 'number' && Number.isFinite(v) ? v : b;
  const o = t && typeof t === 'object' ? t : {};
  return {
    x: Math.max(-50, Math.min(50, n(o.x, 0))),
    y: Math.max(-50, Math.min(50, n(o.y, 0))),
    skala: Math.max(.5, Math.min(2, n(o.skala, 1))),
  };
};

const lokal = (m, x, y) => m.inverse().transformPoint(new DOMPoint(x, y));
export function kena(x, y) {
  if (!mKepala) return null;
  const k = lokal(mKepala, x, y), b = lokal(mBadan, x, y);
  // tangan hanya dihitung kalau sedang tidak berada di depan badan
  for (const i of [0, 1]) if (Math.abs(tangan[i * 2]) > 40 && Math.hypot(b.x - tangan[i * 2], b.y - tangan[i * 2 + 1]) < 22) return {zona: 'tangan', sisi: i ? 1 : -1};
  if (gaya.hiasan !== 'tanpa' && Math.hypot(k.x + 74, k.y + 84) < 34) return {zona: 'pita'};
  if ((k.x / 112) ** 2 + ((k.y + 18) / 112) ** 2 < 1) {
    if (k.y < -30) return {zona: 'kepala'};
    if (Math.abs(k.x) < 20 && k.y > 26 && k.y < 52) return {zona: 'hidung'};
    if (Math.abs(k.x) >= 30 && k.y >= 25) return {zona: 'pipi', sisi: Math.sign(k.x)};
    return {zona: 'wajah'};
  }
  if (b.y > 95 && b.y < 320 && Math.abs(b.x) < 66) return {zona: b.y < 130 && Math.abs(b.x) > 20 ? 'bahu' : 'jaga'};
  if (b.y >= 320 && b.y < 378 && Math.abs(b.x) < 46) return {zona: 'kaki'};
  return null;
}
export const pegang = (hit, x, y) => {
  if (!hit) { pegangan = null; return; }
  const sama = pegangan && pegangan.zona === hit.zona && (pegangan.sisi ?? 0) === (hit.sisi ?? 0);
  if (!sama) tarikAwal = {x, y};
  pegangan = {...hit, x, y};
  const dx = Math.max(-1, Math.min(1, (x - tarikAwal.x) / 120));
  const dy = Math.max(-1, Math.min(1, (y - tarikAwal.y) / 120));
  if (KEPALA_TARIK.includes(hit.zona)) {
    tarikBagian = 'kepala';
    tujuK.x = dx * 16; tujuK.y = dy * 10; tujuK.putar = dx * .34;
    nolTarik(tujuB);
  } else if (BADAN_TARIK.includes(hit.zona)) {
    tarikBagian = 'badan';
    tujuB.x = dx * 12; tujuB.y = dy * 6; tujuB.putar = dx * .14;
    nolTarik(tujuK);
  } else {
    tarikBagian = null;
    nolTarik(tujuK, tujuB);
  }
};
export const lepas = () => { pegangan = null; tarikAwal = null; tarikBagian = null; nolTarik(tujuK, tujuB); };
export function hentikan() {
  pegangan = null;
  tarikAwal = null; tarikBagian = null;
  nolTarik(tarikK, tarikB); nolTarik(tujuK, tujuB);
  for (let i = 0; i < 4; i++) tangan[i] = POSE.diam[i];
  lalu = 0; moodLalu = ''; ganti = 0; gaya = BAWAAN;
  mBadan = mKepala = null;
}

export function gambar(g, w, h, o = {}) {
  let {mood, status = null, t = 0, ex = 0, ey = 0, mulut = 0, gestur = null, tenang = false, gaya: pilihan} = o;
  if (mood === 'kedip') mood = 'santai';
  gaya = {...BAWAAN, ...pilihan};
  const [mata, bibir, alis, rona = 0, poseMood = 'diam', efek = null, condong = 0] = RUPA[mood] || RUPA.santai;
  const pose = gestur && gestur !== 'diam' && POSE[gestur] ? gestur : poseMood;
  const buka = (status === null || status === 'berbicara') && Number.isFinite(mulut) ? Math.max(0, Math.min(1, mulut)) : 0;
  const d = tenang ? 0 : t / 1000, jeda = Math.max(0, Math.min(80, t - lalu));
  const halus = tenang ? 1 : Math.min(1, jeda / 110);
  lalu = t;
  const lajuK = tenang ? 1 : 1 - Math.exp(-jeda / (tarikBagian === 'kepala' ? 55 : 150));
  const lajuB = tenang ? 1 : 1 - Math.exp(-jeda / (tarikBagian === 'badan' ? 55 : 150));
  tarikK.x += (tujuK.x - tarikK.x) * lajuK; tarikK.y += (tujuK.y - tarikK.y) * lajuK; tarikK.putar += (tujuK.putar - tarikK.putar) * lajuK;
  tarikB.x += (tujuB.x - tarikB.x) * lajuB; tarikB.y += (tujuB.y - tarikB.y) * lajuB; tarikB.putar += (tujuB.putar - tarikB.putar) * lajuB;
  if (mood !== moodLalu) { moodLalu = mood; ganti = tenang ? -1e9 : t; }
  const kedip = !tenang && (((t + 320) % 4600) < 140);
  const tuju = [...POSE[pose]];
  if (pegangan?.zona === 'tangan' && mBadan) {
    // tangan yang dipegang mengikuti penunjuk, tidak sampai menyilang badan
    const p = lokal(mBadan, pegangan.x, pegangan.y), i = pegangan.sisi > 0 ? 2 : 0;
    tuju[i] = pegangan.sisi * Math.max(44, Math.min(130, pegangan.sisi * p.x));
    tuju[i + 1] = Math.max(70, Math.min(240, p.y));
  }
  for (let i = 0; i < 4; i++) tangan[i] += (tuju[i] - tangan[i]) * halus;

  // setiap ganti suasana badannya memantul sebentar
  const umur = tenang ? 0 : Math.max(0, t - ganti), pantul = !tenang && umur < 600 ? Math.sin(umur / 600 * Math.PI * 3) * (1 - umur / 600) : 0;
  const riang = !tenang && (RIANG.includes(mood) || pose === 'x_hore');
  const lompat = tenang ? 0 : (riang ? -Math.abs(Math.sin(d * 5)) * 18 : 0) + ((mood === 'kaget' || mood === 'syok') && umur < 500 ? -Math.sin(umur / 500 * Math.PI) * 34 : (mood === 'takjub' || mood === 'panik') && umur < 500 ? -Math.sin(umur / 500 * Math.PI) * 14 : 0);
  const ayun = tenang ? 0 : mood === 'nyanyi' || mood === 'peluk' || mood === 'sayang' || mood === 'rindu' || mood === 'terpesona' || mood === 'menari' || mood === 'jatuhcinta' || mood === 'pamit' || pose === 'x_mikrofon' || pose === 'x_sayap' ? Math.sin(d * 2) * .075 : mood === 'malu' || mood === 'gugup' ? Math.sin(d * 3) * .045 : 0;
  const getar = tenang ? 0 : mood === 'ngambek' || mood === 'kesal' ? Math.sin(d * 26) * (Math.sin(d * 2.2) > .5 ? 3 : 0) : mood === 'takut' || mood === 'marah' || mood === 'gugup' || mood === 'panik' || mood === 'canggung' || mood === 'merinding' || mood === 'melotot' || mood === 'mewek' ? Math.sin(d * 34) * 2.5 : mood === 'kedinginan' ? Math.sin(d * 38) * 1.4 : 0;
  const nafas = tenang ? 0 : Math.sin(d * 1.8) * 2;
  const tata = tataDari(o.tata);
  const skala = Math.min(w / 340, h / 500) * tata.skala;

  if (gaya.latar === 'langit') langit(g, w, h, d);

  g.save();
  g.translate(w / 2 + ex * w * .03 + tata.x / 100 * w, h * .5 - tata.y / 100 * h);
  g.scale(skala, skala);
  g.translate(getar, -135);
  if (mood === 'jaga') { g.translate(0, 135); g.scale(.93, .93); g.translate(0, -135); } // mundur sedikit
  g.lineJoin = g.lineCap = 'round';
  g.shadowBlur = 0;

  // cahaya lembut di belakang, supaya rambut dan rok hitam tetap terlihat di proyektor
  const sinar = g.createRadialGradient(0, 135, 20, 0, 135, 260);
  sinar.addColorStop(0, 'rgba(255,205,215,.3)'); sinar.addColorStop(1, 'rgba(255,205,215,0)');
  if (gaya.latar !== 'langit') bulat(g, 0, 135, 260, 260, sinar);
  bulat(g, 0, 368, 70 + lompat * .8, 8, 'rgba(255,150,170,.3)');

  g.translate(0, 368 + lompat);
  g.rotate(ayun + tarikB.putar);
  g.scale(1 + pantul * .035, 1 - pantul * .05);
  g.translate(0, -368);
  if (tarikB.x || tarikB.y) g.translate(tarikB.x, tarikB.y);

  // kepala menoleh dan miring mengikuti arah pandang dan suasana
  const miring = tenang ? ex * .08 + condong + (pose === 'tunduk' ? .16 : pose === 'doa' ? .08 : pose === 'tutupmuka' ? -.06 : 0)
    : ex * .08 + Math.sin(d * .7) * .022 + condong + (pose === 'tunduk' ? .16 : pose === 'doa' ? .08 : pose === 'tutupmuka' ? -.06 : 0)
      + (mood === 'ngantuk' || mood === 'tidur' ? Math.sin(d * 1.1) * .03 : 0)
      + (mood === 'bicara' ? Math.sin(d * 2.3) * .035 : 0) + (mood === 'pusing' ? Math.sin(d * 3) * .13 : 0);
  const kepala = isi => {
    g.save();
    g.translate(0, 90); g.rotate(miring + tarikK.putar);
    g.translate(ex * 5 + tarikK.x, ey * 4 + nafas * .6 + (pose === 'tunduk' ? 10 : pose === 'doa' ? 4 : pose === 'mohon' ? 5 : 0) + (mood === 'bicara' ? Math.sin(d * 4.6) * 1.2 : 0) + (!tenang && buka > 0 ? -buka * 2.4 : 0) + tarikK.y);
    g.scale(.8, .8); g.translate(0, -90); // kepala lebih kecil dari badan
    mKepala = g.getTransform();
    isi();
    g.restore();
  };
  const goyang = Math.sin(d * 1.5) * 6 - ex * 9 + lompat * .25 + pantul * 9;

  if (gaya.punggung === 'ya') pita(g, 0, 160 + nafas, 4.1, 0, false);
  kepala(() => rambutBelakang(g, goyang));
  mBadan = g.getTransform();
  badan(g, nafas, goyang + ayun * 80, lompat);
  kepala(() => {
    wajah(g, {mata, bibir, alis, rona, ex, ey, mulut: buka, kedip, d});
    rambutDepan(g, ex, d, goyang, mood, umur);
  });
  const gerak = tenang ? [0, 0, 0, 0]
    : pose === 'lambai' ? [Math.sin(d * 10) * 18, 0, 0, 0]
    : pose === 'bicara' ? [Math.sin(d * 3) * 10 + buka * 14, Math.sin(d * 4.7) * 12 - buka * 4, Math.sin(d * 2.7) * 8 + buka * 9, Math.cos(d * 3.4) * 7 - buka * 3]
    : pose === 'semangat' ? [0, Math.sin(d * 9) * 9, 0, 0]
    : pose === 'tepuk' ? [0, Math.sin(d * 9) * 4, 0, Math.sin(d * 9) * 4]
    : pose === 'tari' ? [Math.sin(d * 5) * 20, Math.sin(d * 6) * 12, -Math.sin(d * 5) * 20, Math.sin(d * 6 + 1) * 12]
    : pose === 'kipas' ? [Math.sin(d * 9) * 14, Math.cos(d * 9) * 8, 0, 0]
    : pose === 'gigil' ? [Math.sin(d * 30) * 2, 0, -Math.sin(d * 30) * 2, 0]
    : pose === 'mohon' ? [0, Math.sin(d * 7) * 4, 0, Math.sin(d * 7) * 4]
    : pose === 'x_hore' ? [Math.sin(d * 9) * 10, Math.cos(d * 9) * 6, -Math.sin(d * 9) * 10, Math.cos(d * 9) * 6]
    : pose === 'x_sayap' ? [0, Math.sin(d * 5) * 16, 0, Math.sin(d * 5) * 16]
    : pose === 'x_angkatbahu' ? [0, -Math.max(0, Math.sin(d * 1.6)) * 9, 0, -Math.max(0, Math.sin(d * 1.6)) * 9]
    : pose === 'x_minum' ? [0, -Math.max(0, Math.sin(d * 1.1)) * 14, 0, -Math.max(0, Math.sin(d * 1.1)) * 14]
    : pose === 'x_main' ? [Math.sin(d * 5) * 4, Math.sin(d * 17) * 1.6, Math.sin(d * 5) * 4, Math.cos(d * 19) * 1.6]
    : pose === 'x_laptop' ? [0, Math.sin(d * 16) * 2.4, 0, Math.cos(d * 16) * 2.4]
    : pose === 'x_kaca' ? [Math.sin(d * 1.3) * 16, Math.cos(d * 1.3) * 6, 0, 0]
    : pose === 'x_mikrofon' ? [0, 0, Math.sin(d * 3) * 10, Math.cos(d * 3) * 8]
    : pose === 'x_tunjukatas' ? [0, Math.abs(Math.sin(d * 4)) * -6, 0, 0]
    : pose === 'x_es' ? [0, -Math.max(0, Math.sin(d * 1.7)) * 16, 0, 0]
    : [0, 0, 0, 0];
  if (!tenang && pose === 'tepuk') {
    const rapat = Math.abs(Math.sin(d * 9)) * 14;
    gerak[0] = -rapat; gerak[2] = rapat;
  }
  const kiX = tangan[0] + gerak[2], kiY = tangan[1] + gerak[3], kaX = tangan[2] + gerak[0], kaY = tangan[3] + gerak[1];
  const telapak = TELAPAK[pose] || [pose === 'buka' || pose === 'tepuk' ? 'buka' : pose === 'hati' ? 'hati' : null,
    ['jempol', 'peace', 'tunjuk', 'hati', 'buka'].includes(pose) ? pose : null];
  if (pose.startsWith('x_')) benda(g, pose, kiX, kiY, kaX, kaY, d);
  lengan(g, -1, kiX, kiY, nafas, telapak[0]);
  lengan(g, 1, kaX, kaY, nafas, telapak[1]);
  if (efek) { g.translate(0, 90); g.scale(.8, .8); g.translate(0, -90); hiasanEfek(g, efek, d); }
  g.restore();
}

const tepiBaju = () => { const n = parseInt(gaya.warnaAtasan.slice(1), 16); return (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11 > 120 ? GARIS : TEPI; };
function bulat(g, x, y, rx, ry, warna) {
  g.beginPath(); g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, 7);
  g.fillStyle = warna; g.fill();
}
function bentuk(g, isi, jalur, tebal = 2.5, garis = GARIS) {
  g.beginPath(); jalur(); g.closePath();
  g.fillStyle = isi; g.fill();
  if (tebal) { g.strokeStyle = garis; g.lineWidth = tebal; g.stroke(); }
}
function goresan(g, warna, tebal, jalur) {
  g.beginPath(); jalur(); g.strokeStyle = warna; g.lineWidth = tebal; g.stroke();
}
function warnaRambut(g) {
  const gr = g.createLinearGradient(0, -130, 0, 165);
  gr.addColorStop(0, gaya.warnaRambut); gr.addColorStop(.6, gaya.warnaRambut); gr.addColorStop(1, gaya.gradasi);
  return gr;
}
const helai = (g, jalur) => bentuk(g, warnaRambut(g), jalur, 2.5, TEPI);

// pita besar dengan dua ekor
function pita(g, x, y, s, putar = 0, ekor = true) {
  g.save(); g.translate(x, y); g.rotate(putar); g.scale(s, s);
  if (ekor) for (const k of [-1, 1]) bentuk(g, gaya.aksen, () => { g.moveTo(k * 3, 3); g.quadraticCurveTo(k * 16, 16, k * 13, 34); g.lineTo(k * 7, 29); g.lineTo(k * 2, 33); g.quadraticCurveTo(k * 4, 18, 0, 6); }, 2, TEPI);
  for (const k of [-1, 1]) {
    bentuk(g, gaya.aksen, () => { g.moveTo(0, 0); g.bezierCurveTo(k * 10, -18, k * 32, -18, k * 30, -2); g.bezierCurveTo(k * 32, 14, k * 12, 14, 0, 4); }, 2, TEPI);
    goresan(g, 'rgba(255,255,255,.28)', 2, () => { g.moveTo(k * 7, -1); g.quadraticCurveTo(k * 16, -8, k * 24, -5); });
  }
  bentuk(g, gaya.aksen, () => g.ellipse(0, 2, 6.5, 7.5, 0, 0, 7), 2, TEPI);
  g.restore();
}

function rambutBelakang(g, go) {
  if (gaya.rambut === 'panjang') {
    return helai(g, () => {
      g.moveTo(0, -126);
      g.bezierCurveTo(96, -128, 132, -52, 118, 24);
      g.bezierCurveTo(116, 96, 132 + go, 150, 108 + go, 200);
      g.quadraticCurveTo(92 + go, 174, 72 + go, 190);
      g.quadraticCurveTo(38, 150, 0, 154);
      g.quadraticCurveTo(-38, 150, -72 + go, 190);
      g.quadraticCurveTo(-92 + go, 174, -108 + go, 200);
      g.bezierCurveTo(-132 + go, 150, -116, 96, -118, 24);
      g.bezierCurveTo(-132, -52, -96, -128, 0, -126);
    });
  }
  const bawah = gaya.rambut === 'bob' ? 92 : 56;
  if (gaya.rambut === 'kembar') {
    for (const s of [-1, 1]) {
      helai(g, () => {
        g.moveTo(s * 88, -46);
        g.bezierCurveTo(s * 168, -50, s * 150 + go, 50, s * 164 + go, 136);
        g.quadraticCurveTo(s * 138 + go, 116, s * 128 + go, 144);
        g.bezierCurveTo(s * 96 + go, 80, s * 128, 16, s * 88, -10);
      });
    }
  }
  if (gaya.rambut === 'kuda') {
    helai(g, () => {
      g.moveTo(34, -112);
      g.bezierCurveTo(130, -170, 176 + go, -60, 146 + go, 40);
      g.bezierCurveTo(138 + go, 82, 160 + go, 108, 150 + go, 140);
      g.bezierCurveTo(104 + go, 110, 108 + go, 56, 110, 0);
      g.bezierCurveTo(112, -60, 80, -92, 54, -86);
    });
  }
  helai(g, () => {
    g.moveTo(0, -126);
    g.bezierCurveTo(100, -128, 122, -40, 112 + go * .3, bawah);
    g.quadraticCurveTo(84, bawah + 20, 60, bawah - 6);
    g.lineTo(-60, bawah - 6);
    g.quadraticCurveTo(-84, bawah + 20, -112 + go * .3, bawah);
    g.bezierCurveTo(-122, -40, -100, -128, 0, -126);
  });
}

function langit(g, w, h, d) {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#a9dbf7'); gr.addColorStop(1, '#eaf6ff');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    const x = w * ((i * .381) % 1), y = h * (((i * .617) - d * .012 * (1 + i % 3)) % 1 + 1) % h;
    bulat(g, x, y, 8 + (i * 7) % 26, 8 + (i * 7) % 26, `rgba(255,255,255,${.25 + (i % 4) * .12})`);
  }
}

function rok(g, go) {
  const jenis = gaya.rok, bawah = jenis === 'panjang' ? 306 : jenis === 'mekar' ? 256 : 254;
  const lebar = jenis === 'mekar' ? 80 : jenis === 'panjang' ? 56 : 62, k = go * .5;
  const jalur = () => {
    g.moveTo(-29, 180); g.lineTo(29, 180);
    g.quadraticCurveTo(42, 204, lebar + k, bawah - 3);
    g.quadraticCurveTo(k, bawah + 9, -lebar + k, bawah - 3);
    g.quadraticCurveTo(-42, 204, -29, 180);
  };
  bentuk(g, gaya.warnaRok, jalur, 2, TEPI);
  g.save();
  g.beginPath(); jalur(); g.clip();
  // dua garis aksen dekat ujung rok
  for (const [naik, tebal] of [[10, 4], [18, 2]]) goresan(g, gaya.aksen, tebal, () => { g.moveTo(-lebar + k - 6, bawah - naik - 4); g.quadraticCurveTo(k, bawah - naik + 9, lebar + k + 6, bawah - naik - 4); });
  if (jenis === 'lipit') for (let i = -3; i <= 3; i++) goresan(g, TEPI, 1.5, () => { g.moveTo(i * 8.5, 198); g.lineTo(i * 18 + k, bawah + 12); });
  if (jenis === 'panjang') for (let i = -1; i <= 1; i++) goresan(g, TEPI, 1.5, () => { g.moveTo(i * 14, 192); g.quadraticCurveTo(i * 20, 248, i * 28 + k, bawah + 10); });
  if (jenis === 'lipit') goresan(g, TEPI, 1.5, () => { g.moveTo(-42, 198); g.lineTo(42, 198); });
  g.restore();
  if (jenis === 'mekar') for (let i = -5; i <= 5; i++) bulat(g, i * 14 + k, bawah + 3 - (i * i) * .24, 6, 4, gaya.aksen);
  bentuk(g, gaya.aksen, () => g.roundRect(-30, 177, 60, 8, 4), 1.8);
}

const warnaLengan = () => gaya.atasan === 'blazer' ? gaya.warnaRok : gaya.warnaAtasan;

function badan(g, nafas, go, lompat) {
  // kaki jenjang, kaus kaki, dan sepatu berpita
  const angkat = lompat < -4 ? Math.min(12, -lompat * .5) : 0;
  for (const s of [-1, 1]) {
    bentuk(g, KULIT, () => {
      g.moveTo(s * 6, 232); g.lineTo(s * 29, 232);
      g.bezierCurveTo(s * 29, 272, s * 19, 312, s * 22, 348 - angkat);
      g.lineTo(s * 9, 348 - angkat);
      g.bezierCurveTo(s * 9, 312, s * 6, 272, s * 6, 232);
    }, 2);
    bentuk(g, '#fbf4f1', () => g.roundRect(s * 15.5 - 9, 326 - angkat, 18, 23, 6), 1.8);
    goresan(g, gaya.aksen, 3.5, () => { g.moveTo(s * 15.5 - 8, 331 - angkat); g.lineTo(s * 15.5 + 8, 331 - angkat); });
    bentuk(g, '#241a22', () => g.ellipse(s * 18, 355 - angkat, 16, 11, 0, 0, 7), 2, TEPI);
    pita(g, s * 18, 348 - angkat, .34);
  }
  // leher dan kemeja ramping
  bentuk(g, KULIT, () => g.roundRect(-10, 70, 20, 40, 8), 1.8);
  bentuk(g, gaya.warnaAtasan, () => {
    g.moveTo(-22, 101 + nafas);
    g.quadraticCurveTo(-40, 106, -36, 126);
    g.quadraticCurveTo(-28, 154, -28, 182);
    g.lineTo(28, 182);
    g.quadraticCurveTo(28, 154, 36, 126);
    g.quadraticCurveTo(40, 106, 22, 101 + nafas);
  }, 2, tepiBaju());
  goresan(g, tepiBaju(), 1.2, () => { g.moveTo(0, 116); g.lineTo(0, 176); });
  for (const y of [132, 148, 164]) bulat(g, 0, y, 2.8, 2.8, gaya.aksen);
  rok(g, go);

  if (gaya.atasan === 'rompi') {
    for (const s of [-1, 1]) {
      bentuk(g, gaya.warnaRok, () => { g.moveTo(s * 18, 104 + nafas); g.quadraticCurveTo(s * 36, 112, s * 31, 140); g.lineTo(s * 29, 176); g.lineTo(s * 2, 176); g.lineTo(s * 7, 144); }, 2, TEPI);
      goresan(g, gaya.aksen, 2.5, () => { g.moveTo(s * 17, 106 + nafas); g.lineTo(s * 7, 144); g.lineTo(s * 3, 174); });
    }
  }
  if (gaya.atasan === 'blazer') {
    for (const s of [-1, 1]) {
      bentuk(g, gaya.warnaRok, () => {
        g.moveTo(s * 15, 100 + nafas); g.quadraticCurveTo(s * 42, 106, s * 38, 132);
        g.quadraticCurveTo(s * 36, 180, s * 52, 226); g.quadraticCurveTo(s * 32, 236, s * 14, 222);
        g.lineTo(s * 9, 150);
      }, 2, TEPI);
      goresan(g, gaya.aksen, 4, () => { g.moveTo(s * 16, 103 + nafas); g.lineTo(s * 25, 136); g.lineTo(s * 10, 154); g.lineTo(s * 15, 219); g.quadraticCurveTo(s * 32, 231, s * 49, 223); });
      for (const y of [164, 188]) bulat(g, s * 20, y, 3.2, 3.2, gaya.aksen);
    }
  }
  if (gaya.atasan === 'renda') {
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) bentuk(g, gaya.warnaAtasan, () => g.arc(s * 6, 118 + i * 7.5, 4, 0, 7), 1.2, tepiBaju());
    for (let i = -2; i <= 2; i++) bentuk(g, gaya.warnaAtasan, () => g.arc(i * 10, 108 + nafas - Math.abs(i) * 2, 6.5, 0, 7), 1.5, tepiBaju());
    goresan(g, gaya.aksen, 3.5, () => { g.moveTo(-22, 101 + nafas); g.quadraticCurveTo(0, 112 + nafas, 22, 101 + nafas); });
    pita(g, 0, 113 + nafas, .55);
  } else {
    for (const s of [-1, 1]) {
      bentuk(g, gaya.warnaAtasan, () => { g.moveTo(0, 108 + nafas); g.lineTo(s * 16, 96 + nafas); g.quadraticCurveTo(s * 29, 108, s * 21, 120 + nafas); g.quadraticCurveTo(s * 9, 121, 0, 108 + nafas); }, 2, tepiBaju());
      goresan(g, gaya.aksen, 1.8, () => { g.moveTo(s * 3, 111 + nafas); g.quadraticCurveTo(s * 10, 117 + nafas, s * 20, 116 + nafas); });
    }
    pita(g, 0, 115 + nafas, .78);
  }
}

// benda yang dibawa; digambar sebelum lengan supaya jari terlihat menggenggam
function benda(g, pose, kx, ky, x, y, d) {
  const cx = (kx + x) / 2, cy = (ky + y) / 2, aksen = gaya.aksen;
  const kotak = (isi, a, b, l, t, r = 4, tebal = 2.2) => bentuk(g, isi, () => g.roundRect(a, b, l, t, r), tebal);
  if (pose === 'x_minum') {
    goresan(g, GARIS, 9, () => g.arc(cx + 21, cy, 9, -1.4, 1.4)); goresan(g, '#fff4ee', 5, () => g.arc(cx + 21, cy, 9, -1.4, 1.4));
    kotak('#fff4ee', cx - 20, cy - 19, 40, 38, 9);
    bulat(g, cx, cy - 16, 16, 4, '#6b3f2a');
    bentuk(g, aksen, () => jalurHati(g, cx, cy + 3, .42), 0);
    for (const s of [-1, 1]) { g.globalAlpha = .55; goresan(g, '#fff', 3, () => { const o = Math.sin(d * 2 + s) * 3; g.moveTo(cx + s * 7, cy - 24); g.quadraticCurveTo(cx + s * 7 + 6 + o, cy - 32, cx + s * 7, cy - 40); }); g.globalAlpha = 1; }
  } else if (pose === 'x_baca') {
    kotak(aksen, cx - 47, cy - 25, 94, 46, 5);
    for (const s of [-1, 1]) {
      bentuk(g, '#fff8f0', () => { g.moveTo(cx, cy - 19); g.quadraticCurveTo(cx + s * 20, cy - 31, cx + s * 42, cy - 23); g.lineTo(cx + s * 42, cy + 14); g.quadraticCurveTo(cx + s * 20, cy + 7, cx, cy + 17); }, 1.8);
      for (let i = 0; i < 3; i++) goresan(g, '#c9aeb5', 1.6, () => { g.moveTo(cx + s * 9, cy - 13 + i * 8); g.lineTo(cx + s * 34, cy - 17 + i * 8); });
    }
  } else if (pose === 'x_laptop') {
    kotak('#4a4452', cx - 46, cy - 46, 92, 54, 6); kotak('#2c2733', cx - 41, cy - 41, 82, 44, 3, 0);
    bentuk(g, aksen, () => jalurHati(g, cx, cy - 18, .5), 0);
    bentuk(g, '#6a6374', () => { g.moveTo(cx - 48, cy + 8); g.lineTo(cx + 48, cy + 8); g.lineTo(cx + 56, cy + 17); g.lineTo(cx - 56, cy + 17); });
  } else if (pose === 'x_main') {
    bentuk(g, '#f6eef2', () => { g.moveTo(cx - 24, cy - 14); g.lineTo(cx + 24, cy - 14); g.bezierCurveTo(cx + 46, cy - 14, cx + 46, cy + 24, cx + 30, cy + 20); g.quadraticCurveTo(cx + 20, cy + 6, cx, cy + 7); g.quadraticCurveTo(cx - 20, cy + 6, cx - 30, cy + 20); g.bezierCurveTo(cx - 46, cy + 24, cx - 46, cy - 14, cx - 24, cy - 14); });
    goresan(g, GARIS, 3.5, () => { g.moveTo(cx - 14, cy - 8); g.lineTo(cx - 14, cy + 2); g.moveTo(cx - 19, cy - 3); g.lineTo(cx - 9, cy - 3); });
    bulat(g, cx + 11, cy - 1, 3, 3, aksen); bulat(g, cx + 17, cy - 6, 3, 3, '#5aa9e6');
  } else if (pose === 'x_bantal') {
    bentuk(g, '#ffd9e4', () => { g.moveTo(-44, 118); g.quadraticCurveTo(0, 128, 44, 118); g.quadraticCurveTo(50, 118, 48, 126); g.quadraticCurveTo(40, 158, 48, 190); g.quadraticCurveTo(50, 200, 42, 198); g.quadraticCurveTo(0, 190, -42, 198); g.quadraticCurveTo(-50, 200, -48, 190); g.quadraticCurveTo(-40, 158, -48, 126); g.quadraticCurveTo(-50, 118, -44, 118); });
    bentuk(g, aksen, () => jalurHati(g, 0, 160, .8), 0);
  } else if (pose === 'x_kado') {
    kotak('#ffe9ef', cx - 34, cy - 30, 68, 52, 4); kotak(aksen, cx - 7, cy - 30, 14, 52, 0, 0); kotak('#ffd3de', cx - 38, cy - 38, 76, 15, 4);
    pita(g, cx, cy - 42, .8);
  } else if (pose === 'x_bunga') {
    for (const [a, b] of [[-20, -44], [0, -54], [20, -44], [-10, -32], [11, -31]]) {
      goresan(g, '#5c9c62', 3, () => { g.moveTo(cx + a, cy + b); g.lineTo(cx, cy + 8); });
      for (let i = 0; i < 5; i++) { const p = i * 1.257 + a; bulat(g, cx + a + Math.cos(p) * 6.5, cy + b + Math.sin(p) * 6.5, 5.5, 5.5, a % 20 ? '#ffd3de' : '#ff8fae'); }
      bulat(g, cx + a, cy + b, 4, 4, '#ffd76b');
    }
    bentuk(g, '#fff4ee', () => { g.moveTo(cx - 24, cy - 24); g.quadraticCurveTo(cx, cy - 14, cx + 24, cy - 24); g.lineTo(cx + 7, cy + 26); g.lineTo(cx - 7, cy + 26); });
    pita(g, cx, cy + 2, .55);
  } else if (pose === 'x_es') {
    bentuk(g, '#e0a35c', () => { g.moveTo(x - 12, y - 16); g.lineTo(x + 12, y - 16); g.lineTo(x, y + 20); });
    bentuk(g, '#ffc2d3', () => g.arc(x, y - 24, 14, 0, 7)); bentuk(g, '#fff4ee', () => g.arc(x, y - 42, 11, 0, 7)); bulat(g, x + 2, y - 54, 4, 4, '#d9304f');
  } else if (pose === 'x_mikrofon') {
    goresan(g, GARIS, 11, () => { g.moveTo(x, y + 12); g.lineTo(x - 8, y - 14); }); goresan(g, '#5b5464', 7, () => { g.moveTo(x, y + 12); g.lineTo(x - 8, y - 14); });
    bentuk(g, '#d8d2de', () => g.arc(x - 10, y - 21, 10, 0, 7)); goresan(g, aksen, 3, () => { g.moveTo(x - 17, y - 14); g.lineTo(x - 2, y - 17); });
  } else if (pose === 'x_selfie' || pose === 'x_telepon') {
    g.save(); g.translate(x, y - 8); g.rotate(pose === 'x_selfie' ? -.16 : .22);
    kotak('#2c2733', -12, -26, 24, 46, 5); bulat(g, -5, -19, 3, 3, '#8fc7ff');
    bentuk(g, aksen, () => jalurHati(g, 1, 0, .28), 0);
    if (pose === 'x_selfie' && (d % 2.4) < .16) { g.globalAlpha = .9; bentuk(g, '#fffbe0', () => jalurKilau(g, -5, -19, 34), 0); g.globalAlpha = 1; }
    g.restore();
  } else if (pose === 'x_kaca') {
    goresan(g, GARIS, 11, () => { g.moveTo(x, y + 6); g.lineTo(x - 14, y - 16); }); goresan(g, aksen, 7, () => { g.moveTo(x, y + 6); g.lineTo(x - 14, y - 16); });
    g.beginPath(); g.arc(x - 28, y - 38, 24, 0, 7); g.fillStyle = 'rgba(190,230,255,.35)'; g.fill();
    goresan(g, GARIS, 9, () => g.arc(x - 28, y - 38, 24, 0, 7)); goresan(g, '#e8c46a', 5, () => g.arc(x - 28, y - 38, 24, 0, 7));
    goresan(g, 'rgba(255,255,255,.8)', 3, () => g.arc(x - 28, y - 38, 16, 3.4, 4.5));
  } else if (pose === 'x_teropong') {
    kotak('#4a4452', cx - 10, cy - 10, 20, 12, 3);
    for (const p of [kx, x]) { kotak('#4a4452', p - 19, cy - 26, 38, 34, 8); bulat(g, p, cy - 9, 13, 13, '#241c2c'); bulat(g, p - 4, cy - 13, 5, 4, 'rgba(170,220,255,.8)'); }
  }
}

function lengan(g, sisi, x, y, nafas, isyarat) {
  const bx = sisi * 29, by = 113 + nafas;
  // tangan di atas kepala: siku dibuka lebar supaya wajah tidak tertutup
  const cx = (bx + x) / 2 + sisi * (y < 0 ? 128 : 16), cy = (by + y) / 2 + 9;
  const jalur = () => { g.moveTo(bx, by); g.quadraticCurveTo(cx, cy, x, y); };
  const warna = warnaLengan(), tepi = gaya.atasan === 'blazer' ? TEPI : tepiBaju();
  goresan(g, tepi, 19, jalur);
  goresan(g, warna, 15.5, jalur);
  const jarak = Math.hypot(x - cx, y - cy) || 1, ux = (x - cx) / jarak, uy = (y - cy) / jarak;
  goresan(g, tepi, 21, () => { g.moveTo(x - ux * 16, y - uy * 16); g.lineTo(x - ux * 8, y - uy * 8); });
  goresan(g, gaya.aksen, 18, () => { g.moveTo(x - ux * 15, y - uy * 15); g.lineTo(x - ux * 9, y - uy * 9); });
  // tangan kecil dengan ibu jari, searah lengannya
  g.save();
  g.translate(x, y);
  if (isyarat === 'jempol') {
    bentuk(g, KULIT, () => g.roundRect(-5, -25, 9, 22, 4.5), 1.6);
    bentuk(g, KULIT, () => g.roundRect(-10, -9, 20, 18, 7), 1.6);
    for (const y2 of [-3, 3]) goresan(g, GARIS, 1.2, () => { g.moveTo(-1, y2); g.lineTo(10, y2); });
    return g.restore();
  }
  if (isyarat === 'peace') {
    for (const k of [-1, 1]) { g.save(); g.rotate(k * .28); bentuk(g, KULIT, () => g.roundRect(-4, -28, 8, 24, 4), 1.6); g.restore(); }
    bentuk(g, KULIT, () => g.ellipse(0, 0, 10, 10, 0, 0, 7), 1.6);
    return g.restore();
  }
  if (isyarat === 'hati') {
    bentuk(g, '#ff7da8', () => jalurHati(g, 0, -2, .42), 1.8, TEPI);
    goresan(g, 'rgba(255,255,255,.45)', 1.6, () => { g.moveTo(-6, -8); g.quadraticCurveTo(-2, -13, 2, -11); });
    return g.restore();
  }
  if (isyarat === 'buka') {
    for (const k of [-1, 0, 1]) { g.save(); g.rotate(k * .32); bentuk(g, KULIT, () => g.roundRect(-3.5, -25, 7, 21, 3.5), 1.5); g.restore(); }
    bentuk(g, KULIT, () => g.ellipse(0, 0, 10.5, 10.5, 0, 0, 7), 1.6);
    return g.restore();
  }
  g.rotate(Math.atan2(uy, ux));
  if (isyarat === 'tunjuk') {
    bentuk(g, KULIT, () => g.roundRect(2, -4.5, 27, 9, 4.4), 1.6);
    bentuk(g, KULIT, () => g.ellipse(0, 1, 10, 8.5, 0, 0, 7), 1.6);
    goresan(g, GARIS, 1.2, () => { g.moveTo(8, 2); g.lineTo(16, 2); });
    g.restore();
    return;
  }
  bentuk(g, KULIT, () => g.ellipse(2, -sisi * 6, 6, 3.4, -sisi * .6, 0, 7), 1.6);
  bentuk(g, KULIT, () => g.ellipse(3, 0, 10, 7, 0, 0, 7), 1.6);
  g.restore();
}
function wajah(g, {mata, bibir, alis, rona, ex, ey, mulut, kedip, d}) {
  bentuk(g, KULIT, () => {
    g.moveTo(0, -100);
    g.bezierCurveTo(78, -100, 104, -46, 100, 8);
    g.bezierCurveTo(96, 62, 54, 88, 0, 90);
    g.bezierCurveTo(-54, 88, -96, 62, -100, 8);
    g.bezierCurveTo(-104, -46, -78, -100, 0, -100);
  });
  const fx = ex * 11, fy = ey * 8;
  if (pegangan?.zona === 'pipi' && mKepala) {
    const p = lokal(mKepala, pegangan.x, pegangan.y), s = pegangan.sisi, ax = s * 90, ay = 45;
    const jauh = Math.hypot(p.x - ax, p.y - ay) || 1, batas = Math.min(1, 46 / jauh);
    const tx = ax + (p.x - ax) * batas, ty = ay + (p.y - ay) * batas;
    bentuk(g, KULIT, () => { g.moveTo(s * 86, 18); g.quadraticCurveTo(tx, ty - 14, tx, ty); g.quadraticCurveTo(tx, ty + 14, s * 74, 72); }, 2);
    bulat(g, tx - s * 4, ty, 9, 8, 'rgba(255,100,135,.5)');
  }

  for (const s of [-1, 1]) {
    bulat(g, s * 64 + fx * .6, 47 + fy * .6, 17 + rona * 2, 9 + rona, `rgba(255,100,135,${[.22, .45, .72][rona]})`);
    if (rona === 2) goresan(g, '#d9466a', 2, () => { for (let i = -1; i < 2; i++) { g.moveTo(s * 64 + i * 8 + fx + 3, 42 + fy); g.lineTo(s * 64 + i * 8 + fx - 3, 52 + fy); } });

    const x = s * 43 + fx, y = 17 + fy;
    let jenis = mata === 'kedip1' ? (s > 0 ? 'senang' : 'buka') : mata;
    if (kedip && (jenis === 'buka' || jenis === 'setengah')) jenis = 'tutup';
    satuMata(g, jenis, x, y, ex, ey, s, d);
  }
  if (gaya.kacamata === 'ya') {
    for (const s of [-1, 1]) goresan(g, '#241620', 6, () => g.arc(s * 43 + fx, 18 + fy, 34, 0, 7));
    goresan(g, '#241620', 5, () => { g.moveTo(fx - 9, 12 + fy); g.quadraticCurveTo(fx, 5 + fy, fx + 9, 12 + fy); });
  }
  if (rona === 2) for (let i = 0; i < 3; i++) goresan(g, 'rgba(225,70,100,.6)', 2.5, () => { g.moveTo(fx - 22, 41 + i * 6 + fy); g.lineTo(fx + 22, 41 + i * 6 + fy); });
  gambarAlis(g, alis, fx, fy);
  mulutnya(g, bibir, fx, 58 + fy, mulut, d);
}

function gambarAlis(g, alis, fx, fy) {
  const [dalam, luar] = alis === 'sedih' ? [-10, 4] : alis === 'marah' ? [11, -6] : alis === 'naik' ? [-10, -10] : [0, 0];
  for (const s of [-1, 1]) {
    const x = s * 43 + fx, a = fy - 23;
    goresan(g, gaya.warnaRambut, 4.5, () => { g.moveTo(x - s * 17, a + dalam); g.quadraticCurveTo(x, a - 5 + (dalam + luar) / 2, x + s * 17, a + luar); });
  }
}

function jalurHati(g, x, y, s) {
  g.moveTo(x, y + 20 * s);
  g.bezierCurveTo(x - 34 * s, y - 4 * s, x - 14 * s, y - 30 * s, x, y - 9 * s);
  g.bezierCurveTo(x + 14 * s, y - 30 * s, x + 34 * s, y - 4 * s, x, y + 20 * s);
}
// kilau empat sudut
function jalurKilau(g, x, y, r) {
  g.moveTo(x, y - r);
  g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r);
  g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r);
}

function satuMata(g, jenis, x, y, ex, ey, s, d) {
  if (jenis === 'senang') return goresan(g, GARIS, 6, () => { g.moveTo(x - 19, y + 7); g.quadraticCurveTo(x, y - 20, x + 19, y + 7); });
  if (jenis === 'tutup') return goresan(g, GARIS, 5, () => { g.moveTo(x - 19, y); g.quadraticCurveTo(x, y + 15, x + 19, y); });
  if (jenis === 'garis') return goresan(g, GARIS, 6, () => { g.moveTo(x - 19, y + 2); g.lineTo(x + 19, y + 2); });
  if (jenis === 'pusing') return goresan(g, GARIS, 3.5, () => { for (let a = 0; a < 15; a += .25) { const r = a * 1.35, p = a + d * 8 * s; a ? g.lineTo(x + Math.cos(p) * r, y + Math.sin(p) * r) : g.moveTo(x, y); } });
  if (jenis === 'nangis') {
    const alir = y + 3;
    bentuk(g, 'rgba(150,210,255,.85)', () => { g.moveTo(x - 9, alir); g.quadraticCurveTo(x - 13 + Math.sin(d * 9) * 3, y + 35, x - 10, y + 66); g.lineTo(x + 10, y + 66); g.quadraticCurveTo(x + 13 + Math.sin(d * 9 + 2) * 3, y + 35, x + 9, alir); }, 0);
    return goresan(g, GARIS, 6, () => { g.moveTo(x - 19, y + 6); g.quadraticCurveTo(x, y - 12, x + 19, y + 6); });
  }
  if (jenis === 'gembira') return goresan(g, GARIS, 6, () => { g.moveTo(x + s * 17, y - 13); g.lineTo(x - s * 13, y); g.lineTo(x + s * 17, y + 13); });
  if (jenis === 'hati') return bentuk(g, '#e8335f', () => jalurHati(g, x, y, 1 + Math.sin(d * 8) * .09), 2.5);
  if (jenis === 'kaget') {
    bentuk(g, '#fff', () => g.ellipse(x, y, 22, 27, 0, 0, 7));
    return bulat(g, x + ex * 7 + Math.sin(d * 30) * 1.5, y + ey * 6, 6, 8, GARIS);
  }
  if (jenis === 'silang') return goresan(g, GARIS, 6, () => { g.moveTo(x - 13, y - 13); g.lineTo(x + 13, y + 13); g.moveTo(x + 13, y - 13); g.lineTo(x - 13, y + 13); });
  if (jenis === 'titik') { bentuk(g, '#fff', () => g.ellipse(x, y, 21, 25, 0, 0, 7), 4); return bulat(g, x + ex * 7 + Math.sin(d * 26), y + ey * 6, 3.4, 3.4, GARIS); }
  if (jenis === 'patah') {
    bentuk(g, '#8d6f86', () => jalurHati(g, x, y, 1), 2.5);
    return goresan(g, KULIT, 4, () => { g.moveTo(x + 1, y - 13); g.lineTo(x - 5, y - 3); g.lineTo(x + 5, y + 4); g.lineTo(x - 1, y + 19); });
  }
  if (jenis === 'api') {
    const n = Math.sin(d * 12 + s) * 3;
    bentuk(g, '#ff7a2e', () => { g.moveTo(x, y + 24); g.bezierCurveTo(x - 30, y + 20, x - 20, y - 8, x - 11, y - 14); g.quadraticCurveTo(x - 8, y - 5, x - 3, y - 6); g.quadraticCurveTo(x - 6, y - 24, x + 6 + n, y - 32); g.quadraticCurveTo(x + 5, y - 14, x + 15, y - 9); g.bezierCurveTo(x + 24, y + 4, x + 24, y + 22, x, y + 24); }, 2.5);
    return bentuk(g, '#ffe27a', () => { g.moveTo(x, y + 20); g.bezierCurveTo(x - 15, y + 17, x - 9, y + 2, x - n * .5, y - 8); g.bezierCurveTo(x + 6, y + 2, x + 15, y + 15, x, y + 20); }, 0);
  }
  if (jenis === 'hitam') {
    bentuk(g, '#17111a', () => g.roundRect(x - 31, y - 19, 62, 38, 13), 3);
    goresan(g, '#17111a', 6, () => { g.moveTo(x - s * 28, y - 10); g.lineTo(x - s * 46, y - 10); });
    return goresan(g, 'rgba(255,255,255,.55)', 4, () => { g.moveTo(x - 17, y + 6); g.lineTo(x - 5, y - 10); });
  }
  if (jenis === 'lelah') {
    goresan(g, 'rgba(120,80,130,.55)', 4, () => { g.moveTo(x - 16, y + 32); g.quadraticCurveTo(x, y + 39, x + 16, y + 32); });
    jenis = 'setengah';
  }
  g.save();
  if (jenis === 'setengah') { g.beginPath(); g.rect(x - 30, y - 6, 60, 50); g.clip(); }
  bentuk(g, '#fff', () => g.ellipse(x, y, 22, 28, 0, 0, 7), 2);
  g.beginPath(); g.ellipse(x, y, 22, 28, 0, 0, 7); g.clip();
  const px = x + (jenis === 'lirik' ? 10 : 0) + ex * (jenis === 'lirik' ? 3 : 7), py = y + 2 + ey * 7;
  const gr = g.createLinearGradient(0, py - 22, 0, py + 24);
  gr.addColorStop(0, '#22101a'); gr.addColorStop(.55, gaya.mata); gr.addColorStop(1, '#ffb3c4');
  bulat(g, px, py, 18, 24, gr);
  bulat(g, px, py, 8, 11, '#1a0a12');
  if (jenis === 'bintang') {
    bentuk(g, '#fff', () => jalurKilau(g, px - 4, py - 6, 13 + Math.sin(d * 9) * 2), 0);
    bentuk(g, '#fff', () => jalurKilau(g, px + 8, py + 11, 6), 0);
  } else {
    bulat(g, px - 6, py - 9, 6.5, 7.5, '#fff');
    bulat(g, px + 7, py + 10, 3, 3, '#fff');
  }
  if (jenis === 'berkaca') {
    bulat(g, px + Math.sin(d * 11) * 1.5, py + 17, 14, 6, 'rgba(255,255,255,.75)');
    bulat(g, px + 8, py - 10 + Math.sin(d * 13), 3.5, 3.5, '#fff');
  }
  g.restore();
  const atas = jenis === 'setengah' ? y - 6 : y - 26;
  goresan(g, GARIS, 6.5, () => { g.moveTo(x - 22, atas + 9); g.quadraticCurveTo(x, atas - 8, x + 22, atas + 9); g.lineTo(x + s * 29, atas + 5); });
}

function mulutnya(g, jenis, x, y, buka, d) {
  // saat bersuara, mulut mengikuti keras-lembut suaranya
  if (buka > .06) {
    bentuk(g, '#8c2f4e', () => g.ellipse(x, y + 3, 9 + buka * 6, 3 + buka * 14, 0, 0, 7), 2.5);
    return bulat(g, x, y + 4 + buka * 10, 6 + buka * 2, buka * 5, '#ff8aa5');
  }
  const garis = jalur => goresan(g, GARIS, 4, jalur);
  if (jenis === 'senyum') return garis(() => { g.moveTo(x - 12, y); g.quadraticCurveTo(x, y + 12, x + 12, y); });
  if (jenis === 'kecil') return garis(() => { g.moveTo(x - 6, y + 2); g.quadraticCurveTo(x, y + 7, x + 6, y + 2); });
  if (jenis === 'datar') return garis(() => { g.moveTo(x - 9, y + 3); g.lineTo(x + 9, y + 3); });
  if (jenis === 'sedih') return garis(() => { g.moveTo(x - 12, y + 10); g.quadraticCurveTo(x, y - 5, x + 12, y + 10); });
  if (jenis === 'manyun') {
    bentuk(g, KULIT, () => g.ellipse(x + 62, y - 3, 15, 13, 0, 0, 7), 0);
    bulat(g, x + 62, y - 3, 14, 11, 'rgba(255,100,135,.45)');
    return garis(() => { g.moveTo(x - 8, y + 4); g.quadraticCurveTo(x - 4, y - 3, x, y + 3); g.quadraticCurveTo(x + 4, y - 3, x + 8, y + 4); });
  }
  if (jenis === 'kucing') return garis(() => { g.moveTo(x - 14, y); g.quadraticCurveTo(x - 7, y + 10, x, y + 1); g.quadraticCurveTo(x + 7, y + 10, x + 14, y); });
  if (jenis === 'gelombang') return garis(() => { g.moveTo(x - 16, y + 4); for (let i = 1; i <= 4; i++) g.quadraticCurveTo(x - 20 + i * 8, y + (i % 2 ? -3 : 11), x - 16 + i * 8, y + 4); });
  if (jenis === 'cium') return garis(() => { g.moveTo(x - 3, y - 5); g.quadraticCurveTo(x + 10, y - 1, x - 1, y + 4); g.quadraticCurveTo(x + 10, y + 9, x - 3, y + 13); });
  if (jenis === 'melet') {
    bentuk(g, '#ff7f9c', () => { g.moveTo(x - 2, y + 4); g.quadraticCurveTo(x + 1, y + 23, x + 9, y + 20); g.quadraticCurveTo(x + 16, y + 16, x + 13, y + 3); }, 2);
    return garis(() => { g.moveTo(x - 14, y); g.quadraticCurveTo(x, y + 10, x + 15, y); });
  }
  if (jenis === 'gigi' || jenis === 'kertak') {
    const kertak = jenis === 'kertak';
    bentuk(g, '#fff', () => { if (kertak) g.roundRect(x - 17, y - 3, 34, 15, 6); else { g.moveTo(x - 19, y - 2); g.quadraticCurveTo(x, y + 3, x + 19, y - 2); g.quadraticCurveTo(x + 14, y + 18, x, y + 18); g.quadraticCurveTo(x - 14, y + 18, x - 19, y - 2); } }, 3);
    return goresan(g, 'rgba(58,34,54,.6)', 1.6, () => { if (kertak) { g.moveTo(x - 16, y + 4.5); g.lineTo(x + 16, y + 4.5); } for (const k of [-8, 0, 8]) { g.moveTo(x + k, y - 1); g.lineTo(x + k, y + (kertak ? 11 : 14)); } });
  }
  if (jenis === 'miring') return garis(() => { g.moveTo(x - 12, y + 5); g.quadraticCurveTo(x + 4, y + 8, x + 14, y - 4); });
  if (jenis === 'taring') {
    bentuk(g, '#8c2f4e', () => { g.moveTo(x - 17, y - 1); g.quadraticCurveTo(x, y + 4, x + 17, y - 3); g.quadraticCurveTo(x + 11, y + 17, x - 2, y + 15); g.quadraticCurveTo(x - 13, y + 12, x - 17, y - 1); }, 3);
    return bentuk(g, '#fff', () => { g.moveTo(x + 5, y + 1); g.lineTo(x + 13, y - 1); g.lineTo(x + 9, y + 8); }, 1.4);
  }
  if (jenis === 'gembung') {
    for (const s of [-1, 1]) { bentuk(g, KULIT, () => g.ellipse(x + s * 58, y - 2, 19, 16, 0, 0, 7), 0); bulat(g, x + s * 58, y - 2, 17, 13, 'rgba(255,100,135,.42)'); }
    return garis(() => { g.moveTo(x - 7, y + 5); g.quadraticCurveTo(x, y - 4, x + 7, y + 5); });
  }
  if (jenis === 'nangis' || jenis === 'teriak') {
    const buka2 = 15 + Math.sin(d * 10) * 3;
    return bentuk(g, '#8c2f4e', () => { g.moveTo(x - 17, y + buka2); g.quadraticCurveTo(x - 10, y - 9, x, y - 6); g.quadraticCurveTo(x + 10, y - 9, x + 17, y + buka2); g.quadraticCurveTo(x, y + buka2 - 6, x - 17, y + buka2); }, 2.5);
  }
  if (jenis === 'ngiler') {
    const turun = 8 + Math.abs(Math.sin(d * 2)) * 8;
    bentuk(g, '#9fd8ff', () => { g.moveTo(x + 7, y + 8); g.quadraticCurveTo(x + 8, y + 8 + turun, x + 13, y + 9 + turun); g.quadraticCurveTo(x + 18, y + 6 + turun, x + 14, y + 4); }, 1.5);
  }
  if (jenis === 'o') return bentuk(g, '#8c2f4e', () => g.ellipse(x, y + 4, 7.5, 9, 0, 0, 7), 2.5);
  const besar = jenis === 'nguap' ? 26 + Math.sin(d * 7) * 4 : 19;
  bentuk(g, '#8c2f4e', () => { g.moveTo(x - 17, y - 2); g.quadraticCurveTo(x, y + 2, x + 17, y - 2); g.quadraticCurveTo(x + 12, y + besar, x, y + besar); g.quadraticCurveTo(x - 12, y + besar, x - 17, y - 2); }, 2.5);
  bulat(g, x, y + besar - 5, 7, 3.5, '#ff8aa5');
}

function rambutDepan(g, ex, d, go, mood, umur) {
  const gx = ex * 6, k = go * .4;
  // poni belah tengah, menyambung ke helai samping yang lurus
  helai(g, () => {
    g.moveTo(-108 + k, 82);
    g.bezierCurveTo(-120, -60, -82, -126, 0, -126);
    g.bezierCurveTo(82, -126, 120, -60, 108 + k, 82);
    g.lineTo(96 + k, 58); g.lineTo(86 + k, 86);
    g.quadraticCurveTo(76, 30, 78, -8);
    g.quadraticCurveTo(36 + gx, -26, 5 + gx, -72);
    g.lineTo(gx, -64); g.lineTo(-5 + gx, -72);
    g.quadraticCurveTo(-36 + gx, -26, -78, -8);
    g.quadraticCurveTo(-76, 30, -86 + k, 86);
    g.lineTo(-96 + k, 58);
  });
  for (const s of [-1, 1]) goresan(g, 'rgba(0,0,0,.28)', 3, () => { g.moveTo(s * 40, -98); g.quadraticCurveTo(s * 68, -60, s * 84, -6); g.moveTo(s * 92, -40); g.quadraticCurveTo(s * 100, 0, s * 95 + k, 50); });
  goresan(g, 'rgba(255,170,190,.38)', 7, () => { g.moveTo(-66, -90); g.quadraticCurveTo(-20 + gx, -112, 32, -102); });
  // antena rambut: layu saat sedih atau ngantuk, tegak saat kaget atau senang
  const layu = LAYU.includes(mood), tegak = TEGAK.includes(mood);
  const sentak = umur < 500 ? Math.sin(umur / 40) * 7 : 0, a = Math.sin(d * 2) * 3 + sentak;
  goresan(g, TEPI, 8, () => { g.moveTo(-4, -124); layu ? g.quadraticCurveTo(30, -146, 48 + a, -114) : tegak ? g.quadraticCurveTo(-10 + a, -152, 8 + a * 2, -166) : g.quadraticCurveTo(4 + a, -156, 30 + a, -144); });
  goresan(g, gaya.warnaRambut, 5, () => { g.moveTo(-4, -124); layu ? g.quadraticCurveTo(30, -146, 48 + a, -114) : tegak ? g.quadraticCurveTo(-10 + a, -152, 8 + a * 2, -166) : g.quadraticCurveTo(4 + a, -156, 30 + a, -144); });

  const h = gaya.hiasan;
  if (h === 'pita') pita(g, -74, -84, 1.3, -.38 - sentak * .02);
  if (h === 'bando') {
    goresan(g, gaya.aksen, 12, () => { g.moveTo(-96, -48); g.bezierCurveTo(-70, -126, 70, -126, 96, -48); });
    pita(g, -62, -96, .8, -.5);
  }
  if (h === 'jepit') {
    for (let i = 0; i < 5; i++) {
      const s = i * Math.PI * 2 / 5 - Math.PI / 2;
      bentuk(g, gaya.aksen, () => g.ellipse(70 + Math.cos(s) * 11, -68 + Math.sin(s) * 11, 11, 8, s, 0, 7), 2, TEPI);
    }
    bulat(g, 70, -68, 6, 6, '#ffd9a0');
  }
  if (gaya.rambut === 'kembar') for (const s of [-1, 1]) pita(g, s * 104, -40, .72, s * .45);
  if (gaya.rambut === 'kuda') pita(g, 56, -112, .72, .6);
}

// tanda-tanda di sekitar kepala
function hiasanEfek(g, efek, d) {
  const teks = (s, x, y, ukuran, warna) => {
    g.font = `600 ${ukuran}px Poppins, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 4; g.strokeStyle = GARIS; g.strokeText(s, x, y);
    g.fillStyle = warna; g.fillText(s, x, y);
  };
  const naik = i => (d * .55 + i / 3) % 1;
  if (efek === 'kilau') {
    [[-142, -50, 17], [146, -18, 13], [-132, 66, 11], [128, -104, 12]].forEach(([x, y, r], i) =>
      bentuk(g, '#ffe27a', () => jalurKilau(g, x, y, r * (.45 + .55 * Math.abs(Math.sin(d * 4 + i * 1.7)))), 2));
  } else if (efek === 'hati' || efek === 'not' || efek === 'zzz') {
    for (let i = 0; i < 3; i++) {
      const p = naik(i), x = (i === 1 ? -1 : 1) * (126 + Math.sin(d * 3 + i * 2) * 10), y = 30 - p * 150;
      g.globalAlpha = Math.sin(p * Math.PI);
      if (efek === 'hati') bentuk(g, '#ff5c85', () => jalurHati(g, x, y, .45 + p * .25), 2);
      else if (efek === 'not') teks(i % 2 ? '♫' : '♪', x, y, 34, '#ffc4d2');
      else teks('z', 96 + p * 60, -60 - p * 90, 18 + p * 22, '#c9d0ff');
    }
    g.globalAlpha = 1;
  } else if (efek === 'air') {
    const p = naik(0);
    for (const s of [-1, 1]) {
      const x = s * 66, y = 38 + p * 46;
      bentuk(g, '#9fd8ff', () => { g.moveTo(x, y - 14); g.quadraticCurveTo(x + 10, y + 2, x, y + 7); g.quadraticCurveTo(x - 10, y + 2, x, y - 14); }, 2);
    }
  } else if (efek === 'keringat') {
    const y = -44 + naik(0) * 22;
    bentuk(g, '#9fd8ff', () => { g.moveTo(108, y - 22); g.quadraticCurveTo(126, y + 6, 108, y + 12); g.quadraticCurveTo(90, y + 6, 108, y - 22); }, 2.5);
  } else if (efek === 'marah') {
    const r = 17 + Math.abs(Math.sin(d * 6)) * 5, x = 106, y = -86;
    goresan(g, '#ff4d5e', 7, () => { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(x + a * r, y + b * 5); g.quadraticCurveTo(x + a * 5, y + b * 5, x + a * 5, y + b * r); } });
  } else if (efek === 'tanya') {
    teks('?', 126, -86 + Math.sin(d * 3) * 6, 58, '#ffd479');
  } else if (efek === 'seru') {
    teks('!', 128, -90, 66, '#ff9d5c'); teks('!', -128, -70, 44, '#ff9d5c');
  } else if (efek === 'suram') {
    for (let i = 0; i < 5; i++) goresan(g, '#8fa3d6', 3.5, () => { const x = 30 + i * 14, y = -118 + Math.abs(i - 2) * 6; g.moveTo(x, y); g.lineTo(x, y + 26 + Math.sin(d * 3 + i) * 5); });
  } else if (efek === 'putar') {
    for (let i = 0; i < 4; i++) { const a = d * 4 + i * Math.PI / 2; bentuk(g, '#ffe27a', () => jalurKilau(g, Math.cos(a) * 80, -138 + Math.sin(a) * 18, 12), 1.5); }
  } else if (efek === 'titik') {
    for (let i = 0; i < 3; i++) if ((d * 1.5) % 4 > i) bentuk(g, '#fff', () => g.arc(108 + i * 20, -78, 6, 0, 7), 1.5);
  } else if (efek === 'bunga') {
    [[-138, -58, 1], [142, -34, 1.2], [-130, 52, .8], [126, 74, .9], [104, -112, .8]].forEach(([x, y, k], i) => {
      const r = 8 * k, a0 = d * .8 + i;
      for (let j = 0; j < 5; j++) { const a = a0 + j * 1.257; bulat(g, x + Math.cos(a) * r, y + Math.sin(a) * r, r * .82, r * .82, i % 2 ? '#ffd3de' : '#ff9ab8'); }
      bulat(g, x, y, r * .6, r * .6, '#ffe27a');
    });
  } else if (efek === 'konfeti') {
    const warna = ['#ff5c85', '#ffe27a', '#7fd4ff', '#8dffb2', '#c9a6ff'];
    for (let i = 0; i < 16; i++) {
      const p = (d * .35 + i * .137) % 1, x = -160 + (i * 73) % 320 + Math.sin(d * 3 + i) * 9;
      g.save(); g.translate(x, -140 + p * 270); g.rotate(d * 4 + i); g.globalAlpha = Math.min(1, (1 - p) * 3);
      g.fillStyle = warna[i % 5]; g.fillRect(-5, -3, 10, 6); g.restore();
    }
  } else if (efek === 'api') {
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) {
      const x = s * (122 + i * 22), y = 40 - i * 34, n = Math.sin(d * 11 + i + s) * 5, k = 1 - i * .25;
      bentuk(g, '#ff7a2e', () => { g.moveTo(x, y + 20 * k); g.bezierCurveTo(x - 24 * k, y + 14 * k, x - 10 * k, y - 8 * k, x + n, y - 34 * k); g.bezierCurveTo(x + 12 * k, y - 8 * k, x + 24 * k, y + 14 * k, x, y + 20 * k); }, 2);
      bentuk(g, '#ffe27a', () => { g.moveTo(x, y + 15 * k); g.bezierCurveTo(x - 11 * k, y + 10 * k, x - 4 * k, y, x + n * .4, y - 12 * k); g.bezierCurveTo(x + 5 * k, y, x + 11 * k, y + 10 * k, x, y + 15 * k); }, 0);
    }
  } else if (efek === 'petir') {
    const k = .85 + Math.abs(Math.sin(d * 8)) * .25;
    for (const [x, y, s] of [[-136, -70, 1], [138, -78, -1]]) bentuk(g, '#ffe14d', () => { g.moveTo(x + 8 * s * k, y - 28 * k); g.lineTo(x - 13 * s * k, y + 4 * k); g.lineTo(x - s * k, y + 4 * k); g.lineTo(x - 8 * s * k, y + 30 * k); g.lineTo(x + 15 * s * k, y - 6 * k); g.lineTo(x + 3 * s * k, y - 6 * k); }, 2.5);
  } else if (efek === 'retak') {
    const x = 128, y = -78, buka = 4 + Math.abs(Math.sin(d * 2)) * 5;
    for (const s of [-1, 1]) {
      g.save(); g.translate(x + s * buka, y); g.rotate(s * buka * .02);
      bentuk(g, '#ff5c85', () => { g.moveTo(0, 26); g.bezierCurveTo(s * 44, -5, s * 18, -39, 0, -12); g.lineTo(s * 6, -2); g.lineTo(-s * 4, 8); }, 2.5);
      g.restore();
    }
  } else if (efek === 'uap') {
    for (let i = 0; i < 3; i++) {
      const p = naik(i), x = (i - 1) * 46;
      g.globalAlpha = Math.sin(p * Math.PI) * .7;
      goresan(g, '#fff', 6, () => { const y = -128 - p * 34; g.moveTo(x, y); g.quadraticCurveTo(x + 12, y - 9, x, y - 18); g.quadraticCurveTo(x - 12, y - 27, x, y - 36); });
    }
    g.globalAlpha = 1;
  } else if (efek === 'sorot') {
    for (let i = 0; i < 18; i++) {
      const a = i * Math.PI / 9, r = 138 + (i % 3) * 8 + Math.sin(d * 14 + i * 2) * 4;
      if (a > .7 && a < 2.45) continue;
      goresan(g, 'rgba(255,245,250,.75)', 4, () => { g.moveTo(Math.cos(a) * r, -5 + Math.sin(a) * r * .95); g.lineTo(Math.cos(a) * (r + 26), -5 + Math.sin(a) * (r + 26) * .95); });
    }
  } else if (efek === 'pikir') {
    [[108, -66, 6], [124, -88, 9], [144, -116, 14]].forEach(([x, y, r], i) => {
      g.globalAlpha = .35 + .65 * Math.max(0, Math.sin(d * 3 - i));
      bentuk(g, '#fff', () => g.arc(x, y, r, 0, 7), 2);
    });
    g.globalAlpha = 1;
  }
}
