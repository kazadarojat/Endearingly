/* Adegan harian fiksi untuk Ringly.
   Gagasan paritas dari OpenAmika (MIT, MekaHime Inc.) tentang konteks adegan deterministik per hari dan slot waktu;
   seluruh teks adegan di bawah ini ditulis orisinal untuk Ringly, tanpa menyalin skrip atau aset proyek tersebut.
   Modul murni; tanpa jaringan atau DOM. Bawaan mati. */

export const KUNCI_ADEGAN = 'ringly-adegan-v1';
export const BAWAAN_ADEGAN = Object.freeze({aktif: false, namaPengguna: '', kota: ''});

const MAKS_TOKOH = 40;
const SLOT = [
  {kode: 'dini', label: 'dini hari', dari: 0, sampai: 3},
  {kode: 'pagi', label: 'pagi', dari: 4, sampai: 9},
  {kode: 'siang', label: 'siang', dari: 10, sampai: 14},
  {kode: 'sore', label: 'sore', dari: 15, sampai: 17},
  {kode: 'malam', label: 'malam', dari: 18, sampai: 23},
];

export const PILIHAN = Object.freeze({
  kerja: {
    dini: {
      harian: [
        'Malam masih sunyi dan jam dinding berdetak pelan; aku menyalakan lampu meja sambil menyusun catatan kecil untuk hari ini.',
        'Dini hari kupakai untuk menenangkan pikiran, menyeduh air hangat, dan menulis satu hal yang ingin kusyukuri.',
        'Aku terbangun lebih awal, mendengarkan kipas berputar, lalu merapikan selimut sebelum memulai hari.',
        'Di {kota} suasana dini hari masih gelap; aku menyiapkan bekal kecil dan memeriksa jadwal pagi.',
        'Hari kerja belum dimulai; aku duduk sebentar di tepi jendela dan memperhatikan lampu jalan yang masih menyala.',
      ],
      situasi: [
        'Suasana dini hari terasa hening, seperti dunia baru saja menarik napas panjang.',
        'Udara dini hari sejuk dan bercampur aroma tanah dari halaman.',
        'Jalanan di {kota} masih lengang; hanya sesekali terdengar suara kendaraan lewat.',
        'Rumah masih gelap dan tenang, dengan cahaya bulan tipis menembus gorden.',
        'Dini hari berjalan lambat; semua orang di {kota} seakan masih terlelap.',
      ],
    },
    pagi: {
      harian: [
        'Pagi tadi aku membereskan meja kerja dan menulis tiga hal yang ingin kuselesaikan sebelum matahari terbenam.',
        'Aku menyapu lantai, menyiram tanaman di pot, lalu menyiapkan kopi tanpa gula.',
        'Sehabis mandi, aku memilih kemeja paling nyaman dan menyempatkan diri membaca beberapa halaman buku.',
        'Pagi ini aku menyusun daftar tugas singkat, menandai yang paling penting, dan memasang pengingat di ponsel.',
        'Sebelum mulai bekerja, aku membuka jendela lebar-lebar agar udara pagi masuk ke ruangan.',
      ],
      situasi: [
        'Udara pagi masih segar dan jalanan di {kota} mulai ramai oleh orang-orang yang berangkat kerja.',
        'Cahaya matahari pagi masuk miring lewat jendela dan menghangatkan lantai kayu.',
        'Suara burung dan kendaraan bercampur menjadi latar pagi yang sibuk namun ramah.',
        'Pagi hari ini terasa cerah; langit bersih dengan sedikit awan tipis.',
        'Di {kota} pagi dimulai dengan deretan kendaraan yang bergerak pelan.',
      ],
    },
    siang: {
      harian: [
        'Di sela jam istirahat, aku menyeduh teh hangat dan membuka jendela sebentar agar udara segar masuk.',
        'Siang ini aku memanaskan makan siang, lalu melanjutkan pekerjaan sambil mendengarkan musik instrumental.',
        'Aku menyempatkan diri berjalan kaki sebentar di koridor, meregangkan punggung, lalu kembali ke meja.',
        'Hari ini cukup padat; aku mencoret dua tugas dari daftar dan menyisakan satu untuk besok pagi.',
        'Selesai makan siang, aku mencuci piring dan menata kembali berkas yang tadi kupakai.',
      ],
      situasi: [
        'Matahari siang cukup terik, jadi berteduh dan minum air putih terasa menyenangkan.',
        'Ruangan terasa hangat dan suara pendingin udara berdesir pelan.',
        'Di luar jendela, {kota} tampak terang oleh matahari dan sedikit berdebu.',
        'Siang berjalan tenang; jam makan siang membuat sekitar terasa lebih sepi.',
        'Langit siang berwarna biru pucat dengan sinar yang jatuh tegak ke jalan.',
      ],
    },
    sore: {
      harian: [
        'Sore ini aku merapikan berkas yang berserakan dan menyisakan satu sudut meja untuk buku catatanmu.',
        'Menjelang pulang, aku menyelesaikan laporan terakhir dan mematikan layar komputer lebih awal.',
        'Aku mencuci cangkir bekas kopi, mengganti air di vas, dan menyiapkan tas untuk besok.',
        'Sore ini kuhabiskan dengan menyiram tanaman dan membereskan rak yang mulai penuh.',
        'Aku berjalan pulang melewati toko kecil, membeli roti manis, lalu menyimpannya untuk camilan nanti.',
      ],
      situasi: [
        'Langit sore berwarna jingga lembut dan anginnya mulai sejuk.',
        'Jalanan di {kota} mulai ramai oleh orang-orang yang pulang kerja.',
        'Cahaya sore jatuh panjang di dinding dan membuat ruangan terasa hangat.',
        'Sore terasa lebih adem; suara kendaraan perlahan berkurang.',
        'Awan tipis berwarna keemasan bergerak pelan di atas {kota}.',
      ],
    },
    malam: {
      harian: [
        'Malam ini aku menutup buku kerja lebih awal, lalu menyalakan lampu kuning lembut supaya ruangan terasa tenang.',
        'Setelah memastikan semua pintu terkunci, aku duduk di sofa dan mendengarkan hujan rintik-rintik.',
        'Aku menyiapkan pakaian untuk besok, mengisi botol air minum, lalu berbaring sambil membaca pesan lama.',
        'Malam ini kumasak sup sederhana, mencuci panci, dan menikmati rumah yang kembali sunyi.',
        'Sebelum tidur, aku menulis tiga baris catatan harian dan mematikan lampu utama.',
      ],
      situasi: [
        'Malam terasa teduh; suara kendaraan jauh samar-samar terdengar.',
        'Lampu-lampu di {kota} mulai padam satu per satu.',
        'Angin malam masuk lewat celah jendela dengan sejuk lembut.',
        'Rumah terasa tenang dengan cahaya lampu kecil di sudut ruangan.',
        'Langit malam di {kota} gelap dan tenang tanpa bulan yang terlihat.',
      ],
    },
  },
  pekan: {
    dini: {
      harian: [
        'Akhir pekan masih gelap dan tenang; aku menikmati keheningan sebelum hari benar-benar dimulai.',
        'Dini hari ini aku terbangun tanpa alarm, mengambil segelas air, lalu kembali ke kasur dengan senang.',
        'Aku mendengarkan lagu pelan lewat pengeras suara kecil sambil menatap langit-langit.',
        'Tanpa jadwal pagi, aku memilih tidur lebih lama dan baru bangun saat suara burung terdengar.',
        'Dini hari akhir pekan kupakai untuk menulis beberapa baris cerita yang belum selesai.',
      ],
      situasi: [
        'Dini hari di akhir pekan terasa lebih lengang dari biasanya.',
        'Udara dini hari akhir pekan dingin dan bersih.',
        'Di {kota}, jalanan dini hari tidak seramai hari kerja.',
        'Rumah terasa sunyi dan nyaman untuk kembali tidur.',
        'Cahaya lampu jalan masih menyala di sudut perumahan yang tenang.',
      ],
    },
    pagi: {
      harian: [
        'Pagi akhir pekan kupakai untuk bersantai, menata ulang buku di rak, dan menyiapkan sarapan sederhana.',
        'Aku membuat telur dadar dan roti panggang, lalu makan sambil duduk dekat jendela.',
        'Pagi ini aku mencuci beberapa pakaian, menjemurnya di balkon, dan menyapu halaman depan.',
        'Selesai sarapan, aku bersantai dengan secangkir cokelat hangat dan permainan papan di meja.',
        'Aku berjalan ke warung dekat rumah untuk membeli bahan masakan, lalu memasak sup ayam.',
      ],
      situasi: [
        'Pagi akhir pekan berjalan pelan, tanpa tergesa-gesa.',
        'Matahari pagi terasa hangat dan lembut di kulit.',
        'Suasana perumahan di {kota} ramai oleh keluarga yang berjalan santai.',
        'Suara anak-anak bermain terdengar dari halaman sebelah.',
        'Langit pagi cerah dengan awan putih yang bergerak lambat.',
      ],
    },
    siang: {
      harian: [
        'Siang ini aku berjalan santai di sekitar kompleks, melihat pepohonan dan anak-anak bermain di halaman.',
        'Aku memasak mie goreng untuk makan siang, lalu beres-beres dapur sambil mendengarkan radio.',
        'Siang ini aku membenahi lemari pakaian dan menyisihkan baju yang sudah tidak terpakai.',
        'Setelah makan siang, aku tidur sebentar di sofa dengan selimut tipis.',
        'Aku duduk di teras sambil mengupas buah dan menikmati udara siang yang hangat.',
      ],
      situasi: [
        'Halaman rumah terasa hangat dan ceria di siang akhir pekan.',
        'Di {kota}, siang akhir pekan biasanya ramai oleh pengunjung taman.',
        'Angin siang bertiup pelan dan menggerakkan daun di pohon mangga.',
        'Suasana kompleks terasa santai, tanpa suara kendaraan yang terburu-buru.',
        'Matahari siang bersinar terang di atas atap rumah.',
      ],
    },
    sore: {
      harian: [
        'Sore akhir pekan terasa lengang; aku duduk di teras sambil mendengarkan lagu lama.',
        'Aku menyiapkan air teh dan kue kering, lalu membaca majalah yang sudah lama menumpuk.',
        'Sore ini aku menemani keluarga berkumpul, berbincang ringan, dan berbagi cerita minggu lalu.',
        'Aku menata pot bunga di depan rumah dan menyiramnya sampai tanahnya lembap.',
        'Sore ini kupakai untuk memotong kuku, merapikan rambut, dan mandi lebih awal.',
      ],
      situasi: [
        'Angin sore membawa aroma rumput dan tanah yang baru disiram.',
        'Langit sore di {kota} berwarna merah muda dan ungu lembut.',
        'Suasana sore terasa hangat dan akrab.',
        'Jalanan mulai dipenuhi orang yang berjalan santai bersama keluarga.',
        'Bayangan pohon memanjang di halaman saat matahari mulai turun.',
      ],
    },
    malam: {
      harian: [
        'Malam Minggu kuhabiskan dengan membaca cerita ringan dan menyiapkan camilan hangat.',
        'Aku menonton film lama di laptop sambil berselimut, lalu mematikan lampu sebelum tengah malam.',
        'Malam ini aku menghubungi kawan lama lewat pesan suara dan tertawa mengenang masa sekolah.',
        'Aku menyiapkan pakaian kerja untuk Senin, merapikan meja, lalu berbaring lebih awal.',
        'Selesai makan malam, aku mencuci piring dan duduk di balkon menikmati malam yang sejuk.',
      ],
      situasi: [
        'Lampu taman menyala redup dan suasana malam terasa akrab.',
        'Suara musik dari rumah tetangga terdengar samar-samar.',
        'Malam di {kota} terasa tenang dengan angin yang sejuk.',
        'Bintang-bintang tipis terlihat di langit malam yang bersih.',
        'Perumahan tampak sunyi dengan sesekali suara sepeda motor lewat.',
      ],
    },
  },
});

function teksBersih(nilai, maks) {
  return String(nilai ?? '')
    .normalize('NFKC')
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maks);
}

export function bersihkanAdegan(nilai) {
  const o = nilai && typeof nilai === 'object' ? nilai : {};
  return {
    aktif: o.aktif === true,
    namaPengguna: teksBersih(o.namaPengguna, MAKS_TOKOH),
    kota: teksBersih(o.kota, MAKS_TOKOH),
  };
}

export function muatAdegan(penyimpanan) {
  try {
    const gudang = penyimpanan ?? globalThis.localStorage;
    const mentah = gudang?.getItem?.(KUNCI_ADEGAN);
    if (!mentah) return bersihkanAdegan(null);
    return bersihkanAdegan(JSON.parse(mentah));
  } catch {
    return bersihkanAdegan(null);
  }
}

export function simpanAdegan(nilai, penyimpanan) {
  const bersih = bersihkanAdegan(nilai);
  try {
    const gudang = penyimpanan ?? globalThis.localStorage;
    gudang?.setItem?.(KUNCI_ADEGAN, JSON.stringify(bersih));
  } catch {}
  return bersih;
}

function tanggalValid(waktu) {
  const d = waktu instanceof Date ? new Date(waktu.getTime()) : new Date(waktu);
  return Number.isFinite(d.getTime()) ? d : new Date(0);
}

function duaDigit(n) {
  return String(n).padStart(2, '0');
}

function kunciTanggal(d) {
  return d.getFullYear() + '-' + duaDigit(d.getMonth() + 1) + '-' + duaDigit(d.getDate());
}

function hashFnv1a(teks) {
  let h = 2166136261;
  for (let i = 0; i < teks.length; i++) {
    h ^= teks.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Menentukan tanggal lokal, jenis hari (kerja/pekan), dan slot waktu dari sebuah waktu. */
export function pilihanSlot(waktu = Date.now()) {
  const d = tanggalValid(waktu);
  const jam = d.getHours();
  const info = SLOT.find(s => jam >= s.dari && jam <= s.sampai) || SLOT[0];
  const hariMinggu = d.getDay();
  const akhirPekan = hariMinggu === 0 || hariMinggu === 6;
  return {
    tanggal: kunciTanggal(d),
    akhirPekan,
    hari: akhirPekan ? 'pekan' : 'kerja',
    slot: info.kode,
    labelSlot: info.label,
  };
}

/** Mengganti token {nama_pengguna} dan {kota}; nilai pengguna tidak diproses ulang sebagai token. */
export function gantiToken(teks, setelan) {
  const s = bersihkanAdegan(setelan);
  const nama = s.namaPengguna || 'kamu';
  const kota = s.kota || 'kota ini';
  return String(teks ?? '').replace(/\{(?:nama_pengguna|kota)\}/g, token =>
    token === '{nama_pengguna}' ? nama : kota);
}

/** Memilih satu cerita harian dan satu suasana secara deterministik dari tanggal, jenis hari, dan slot. */
export function pilihanAdegan(waktu = Date.now(), setelan = null) {
  const s = bersihkanAdegan(setelan);
  const info = pilihanSlot(waktu);
  const pilihan = PILIHAN[info.hari][info.slot];
  const indeksHarian = hashFnv1a(`${info.tanggal}|${info.hari}|${info.slot}|harian`) % pilihan.harian.length;
  const indeksSituasi = hashFnv1a(`${info.tanggal}|${info.hari}|${info.slot}|situasi`) % pilihan.situasi.length;
  return {
    ...info,
    harian: gantiToken(pilihan.harian[indeksHarian], s),
    situasi: gantiToken(pilihan.situasi[indeksSituasi], s),
    indeks: {harian: indeksHarian, situasi: indeksSituasi},
  };
}

/** Mengembalikan lapisan konteks harian satu baris, atau string kosong saat fitur mati. */
export function konteksAktif(setelan, waktu = Date.now()) {
  const s = bersihkanAdegan(setelan);
  if (!s.aktif) return '';
  const p = pilihanAdegan(waktu, s);
  return 'Tanggal ' + p.tanggal + ' (' + p.labelSlot + ', ' + (p.akhirPekan ? 'akhir pekan' : 'hari kerja') + '); suasana: ' +
    p.situasi + '; cerita hari ini: ' + p.harian + '; pengguna: ' + (s.namaPengguna || 'tidak disebutkan') +
    '; kota: ' + (s.kota || 'tidak disebutkan') + '.';
}
