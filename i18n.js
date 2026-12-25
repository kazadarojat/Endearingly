// i18n ringan untuk UI minimal (id/en/ja/ko); preferensi hanya di browser ini.
export const KUNCI = 'ringly-bahasa-v1';
export const BAWAAN = 'id';
export const BAHASA = ['id', 'en', 'ja', 'ko'];

export const TERJEMAHAN = {
  id: {
    pendampingLokal: 'Pendamping lokal', bangunkan: 'Bangunkan', tabMasukan: 'Masukan', tabSetelan: 'Pengaturan',
    riwayatChat: 'Riwayat chat', chatKosong: 'Belum ada percakapan. Ketik pesan untuk mulai menemani Ringly.',
    ketikPesan: 'Ketik pesan', kirim: 'Kirim', aktivitasPendampingan: 'Aktivitas pendampingan', monitor: 'Monitor',
    grupBahasa: 'Bahasa', bahasaJudul: 'Bahasa antarmuka', bahasaLabel: 'Bahasa',
    bahasaCatatan: 'Mengubah label antarmuka dasar. Balasan Ringly, jurnal, dan data lokal tetap memakai bahasa aslinya; preferensi disimpan di browser ini saja.',
    grupJurnal: 'Jurnal & kenangan', jurnalJudul: 'Jurnal Ringly', jurnalOtomatis: 'Susun jurnal otomatis sekali sehari',
    jurnalBuat: 'Susun jurnal sekarang', jurnalMuat: 'Muat ulang daftar',
    jurnalCatatan: 'Jurnal disusun lokal dari memori dan aktivitas, tanpa memanggil model, dan tidak pernah diunggah. Kamera dan suara mentah tidak disimpan. Jurnal tidak ikut ekspor memori kecuali kamu mencentangnya. Kamu bisa membaca, menyunting, atau menghapus tiap jurnal. Maksimal 120 hari disimpan; hari terlama dirotasi otomatis.',
    kenanganJudul: 'Kenang-kenangan', kenanganNama: 'Nama kenangan', kenanganSimpan: 'Simpan tangkapan kanvas',
    kenanganMuat: 'Muat ulang daftar',
    kenanganCatatan: 'Setiap penyimpanan meminta persetujuan dan menyimpan PNG (maksimal 4 MB) ke folder lokal data/kenangan/. Tidak pernah diunggah otomatis. Maksimal 30 kenangan; yang tertua dirotasi. Metadata kenangan tidak ikut ekspor memori kecuali kamu mencentangnya.',
    grupKegiatan: 'Kegiatan offline', kegiatanJudul: 'Kegiatan kecil offline', kegiatanTarot: 'Kartu renungan', kegiatanHarapan: 'Harapan kecil',
    kegiatanPujian: 'Pujian dari jurnal',
    kegiatanCatatan: 'Semua kegiatan berjalan lokal tanpa jaringan dan tanpa disimpan. Kartu renungan bersifat refleksi, bukan ramalan atau perjudian; harapan dan pujian bukan nasihat medis.',
    memoEksporJurnal: 'Sertakan jurnal saat ekspor', memoEksporKenangan: 'Sertakan metadata kenangan saat ekspor',
  },
  en: {
    pendampingLokal: 'Local companion', bangunkan: 'Wake up', tabMasukan: 'Input', tabSetelan: 'Settings',
    riwayatChat: 'Chat history', chatKosong: 'No conversation yet. Type a message to start hanging out with Ringly.',
    ketikPesan: 'Type a message', kirim: 'Send', aktivitasPendampingan: 'Companionship activity', monitor: 'Monitor',
    grupBahasa: 'Language', bahasaJudul: 'Interface language', bahasaLabel: 'Language',
    bahasaCatatan: 'Changes basic interface labels. Ringly replies, journals, and local data keep their original language; this preference stays in this browser only.',
    grupJurnal: 'Journal & keepsakes', jurnalJudul: 'Ringly journal', jurnalOtomatis: 'Compose an automatic journal once a day',
    jurnalBuat: 'Compose journal now', jurnalMuat: 'Reload list',
    jurnalCatatan: 'The journal is composed locally from memory and activity without calling a model and is never uploaded. Raw camera and audio are not stored. The journal is not included in memory export unless you tick the option. You can read, edit, or delete each entry. Up to 120 days are kept; the oldest days rotate out automatically.',
    kenanganJudul: 'Keepsakes', kenanganNama: 'Keepsake name', kenanganSimpan: 'Save canvas snapshot',
    kenanganMuat: 'Reload list',
    kenanganCatatan: 'Every save asks for approval and stores a PNG (max 4 MB) in the local data/kenangan/ folder. Nothing is uploaded automatically. Up to 30 keepsakes are kept; the oldest rotate out. Keepsake metadata is not included in memory export unless you tick the option.',
    grupKegiatan: 'Offline activities', kegiatanJudul: 'Small offline activities', kegiatanTarot: 'Reflection card', kegiatanHarapan: 'Small hope',
    kegiatanPujian: 'Praise from journal',
    kegiatanCatatan: 'All activities run locally without a network and are not stored. Reflection cards are for pondering, not fortune-telling or gambling; hopes and praise are not medical advice.',
    memoEksporJurnal: 'Include journal in export', memoEksporKenangan: 'Include keepsake metadata in export',
  },
  ja: {
    pendampingLokal: 'ローカルコンパニオン', bangunkan: '起こして', tabMasukan: '入力', tabSetelan: '設定',
    riwayatChat: 'チャット履歴', chatKosong: 'まだ会話がありません。メッセージを入力して Ringly と始めましょう。',
    ketikPesan: 'メッセージを入力', kirim: '送信', aktivitasPendampingan: '同伴アクティビティ', monitor: 'モニター',
    grupBahasa: '言語', bahasaJudul: '表示言語', bahasaLabel: '言語',
    bahasaCatatan: '基本の UI ラベルを切り替えます。Ringly の返答・日誌・ローカルデータは元の言語のままで、この設定はこのブラウザにのみ保存されます。',
    grupJurnal: '日誌と記念', jurnalJudul: 'Ringly の日誌', jurnalOtomatis: '1 日 1 回、日誌を自動作成する',
    jurnalBuat: '今すぐ日誌を作成', jurnalMuat: '一覧を再読み込み',
    jurnalCatatan: '日誌はモデルを呼ばずにメモリとアクティビティからローカルで作成され、アップロードされません。カメラや音声の生データは保存しません。チェックを入れない限りメモリのエクスポートには含まれません。各日誌は閲覧・編集・削除できます。最大 120 日分を保持し、古い日から自動で入れ替わります。',
    kenanganJudul: '記念スナップショット', kenanganNama: '記念の名前', kenanganSimpan: 'キャンバスを保存',
    kenanganMuat: '一覧を再読み込み',
    kenanganCatatan: '保存のたびに確認し、PNG（最大 4 MB）をローカルの data/kenangan/ フォルダに保存します。自動アップロードはありません。最大 30 件を保持し、古いものから入れ替わります。チェックを入れない限りメタデータはエクスポートに含まれません。',
    grupKegiatan: 'オフラインの遊び', kegiatanJudul: 'オフラインの小さな遊び', kegiatanTarot: '省察カード', kegiatanHarapan: '小さな願い',
    kegiatanPujian: '日誌からのほめ言葉',
    kegiatanCatatan: 'すべてネットワークなしでローカルに動き、保存もされません。省察カードは占いや賭け事ではなく、願いやほめ言葉は医療助言ではありません。',
    memoEksporJurnal: 'エクスポートに日誌を含める', memoEksporKenangan: 'エクスポートに記念のメタデータを含める',
  },
  ko: {
    pendampingLokal: '로컬 컴패니언', bangunkan: '깨우기', tabMasukan: '입력', tabSetelan: '설정',
    riwayatChat: '채팅 기록', chatKosong: '아직 대화가 없습니다. 메시지를 입력해 Ringly와 함께 시작해 보세요.',
    ketikPesan: '메시지 입력', kirim: '보내기', aktivitasPendampingan: '함께하는 활동', monitor: '모니터',
    grupBahasa: '언어', bahasaJudul: '인터페이스 언어', bahasaLabel: '언어',
    bahasaCatatan: '기본 UI 라벨을 바꿉니다. Ringly의 답장, 일지, 로컬 데이터는 원래 언어를 유지하며, 이 설정은 이 브라우저에만 저장됩니다.',
    grupJurnal: '일지 & 추억', jurnalJudul: 'Ringly 일지', jurnalOtomatis: '하루에 한 번 일지 자동 작성',
    jurnalBuat: '지금 일지 작성', jurnalMuat: '목록 새로고침',
    jurnalCatatan: '일지는 모델을 호출하지 않고 메모리와 활동으로 로컬에서 작성되며 업로드되지 않습니다. 원본 카메라와 음성은 저장되지 않습니다. 옵션을 선택하지 않으면 메모리 내보내기에 일지가 포함되지 않습니다. 각 일지를 읽고, 편집하고, 삭제할 수 있습니다. 최대 120일까지 보관하며 오래된 날부터 자동으로 순환됩니다.',
    kenanganJudul: '추억 스냅숏', kenanganNama: '추억 이름', kenanganSimpan: '캔버스 스냅숏 저장',
    kenanganMuat: '목록 새로고침',
    kenanganCatatan: '저장할 때마다 확인하며 PNG(최대 4 MB)를 로컬 data/kenangan/ 폴더에 저장합니다. 자동 업로드는 없습니다. 최대 30개까지 보관하며 오래된 것부터 순환됩니다. 옵션을 선택하지 않으면 메타데이터는 내보내기에 포함되지 않습니다.',
    grupKegiatan: '오프라인 활동', kegiatanJudul: '작은 오프라인 활동', kegiatanTarot: '성찰 카드', kegiatanHarapan: '작은 소원',
    kegiatanPujian: '일지에서 온 칭찬',
    kegiatanCatatan: '모든 활동은 네트워크 없이 로컬에서 실행되며 저장되지 않습니다. 성찰 카드는 점이나 도박이 아니며, 소원과 칭찬은 의학적 조언이 아닙니다.',
    memoEksporJurnal: '내보내기에 일지 포함', memoEksporKenangan: '내보내기에 추억 메타데이터 포함',
  },
};

export function normalisasiBahasa(nilai) {
  const kode = typeof nilai === 'string' ? nilai.trim().toLowerCase() : '';
  return BAHASA.includes(kode) ? kode : BAWAAN;
}

export function terjemahanUntuk(bahasa) {
  return TERJEMAHAN[normalisasiBahasa(bahasa)] || TERJEMAHAN[BAWAAN];
}

export function teks(kunci, bahasa = BAWAAN, cadangan = '') {
  const kamus = terjemahanUntuk(bahasa);
  if (Object.hasOwn(kamus, kunci)) return kamus[kunci];
  return Object.hasOwn(TERJEMAHAN[BAWAAN], kunci) ? TERJEMAHAN[BAWAAN][kunci] : cadangan;
}

export function muatBahasa(storage) {
  try {
    const s = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    return normalisasiBahasa(s?.getItem?.(KUNCI));
  } catch { return BAWAAN; }
}

export function simpanBahasa(bahasa, storage) {
  const kode = normalisasiBahasa(bahasa);
  try {
    const s = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    s?.setItem?.(KUNCI, kode);
  } catch {}
  return kode;
}

export function pasang(root, bahasa = BAWAAN, doc = null) {
  const kode = normalisasiBahasa(bahasa);
  const kamus = terjemahanUntuk(kode);
  if (!root || typeof root.querySelectorAll !== 'function') return kode;
  for (const el of root.querySelectorAll('[data-i18n]')) {
    const kunci = el.getAttribute?.('data-i18n');
    if (kunci && Object.hasOwn(kamus, kunci)) el.textContent = kamus[kunci];
  }
  for (const el of root.querySelectorAll('[data-i18n-placeholder]')) {
    const kunci = el.getAttribute?.('data-i18n-placeholder');
    if (kunci && Object.hasOwn(kamus, kunci)) el.setAttribute('placeholder', kamus[kunci]);
  }
  if (doc?.documentElement) doc.documentElement.lang = kode;
  return kode;
}
