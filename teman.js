// Fitur "teman": rutinitas harian, reaksi ekspresi, mode proyektor, mode hemat,
// sentuhan lewat kamera, cadangan harian, dan suasana busana.
// Semua ajakan bicara tetap lewat saranProaktif (izin, jam tenang, frekuensi).

export const KUNCI_TEMAN = 'ringly-teman-v1';
export const BAWAAN_TEMAN = Object.freeze({rutin: true, ekspresi: true, sentuhKamera: false, hemat: false, redupMalam: true});
export const DIAM_MS = 20 * 60 * 1000;

export const tanggalLokal = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

// Satu ajakan yang pantas untuk saat ini, atau null. `selesai` berisi kunci yang sudah dipakai hari ini.
export function tawaranRutin(waktu, {selesai = [], diamMs = 0, hadir = true} = {}) {
  if (!hadir) return null;
  const d = new Date(waktu), jam = d.getHours() + d.getMinutes() / 60;
  const calon = [
    [jam >= 5 && jam < 10.5, 'pagi', 'Pagi! Tidurnya nyenyak nggak?'],
    [jam >= 12 && jam < 13.5, 'makansiang', 'Udah jam makan siang. Kamu udah makan belum?'],
    [jam >= 16 && jam < 18, 'sore', 'Sore. Hari ini gimana, capek nggak?'],
    [jam >= 18.5 && jam < 20, 'makanmalam', 'Jangan lupa makan malam, ya.'],
    [jam >= 22.5 || jam < 3, 'tidur', 'Udah malam, lho. Jangan begadang terus, ya.'],
  ];
  for (const [kena, nama, teks] of calon) {
    if (kena && !selesai.includes(nama)) return {kunci: 'rutin:' + nama, nama, teks, alasan: 'rutinitas ' + nama};
  }
  if (diamMs >= DIAM_MS) return {kunci: 'rutin:diam', nama: null, teks: 'Kok diam aja? Aku temenin, ya. Mau cerita apa?', alasan: 'lama tidak mengobrol'};
  return null;
}

// Label ekspresi kamera hanya dugaan sensor, jadi kalimatnya bertanya, bukan menyimpulkan.
export const EKSPRESI = {
  senang: {kunci: 'ekspresi:senang', teks: 'Eh, kayaknya kamu lagi senyum. Ada kabar bagus?'},
  sedih: {kunci: 'ekspresi:sedih', teks: 'Kamu kelihatan agak lesu. Mau cerita? Nggak cerita juga nggak apa-apa.'},
  marah: {kunci: 'ekspresi:marah', teks: 'Mukamu kayak lagi kesal. Tarik napas dulu, yuk.'},
  kaget: {kunci: 'ekspresi:kaget', teks: 'Kok kaget gitu? Ada apa?'},
};

// Ujung telunjuk (titik 8) ke koordinat kanvas. Kamera dicerminkan, dan tepi bingkai
// dipangkas supaya seluruh karakter terjangkau tanpa tangan keluar dari pandangan.
export function titikTelunjuk(hasil, lebarVideo, tinggiVideo, lebar, tinggi) {
  const tangan = (hasil?.hand || []).find(h => (h.score ?? 0) >= .6 && h.keypoints?.length >= 21);
  if (!tangan || !lebarVideo || !tinggiVideo) return null;
  const [x, y] = tangan.keypoints[8];
  const rentang = v => Math.max(0, Math.min(1, (v - .2) / .6));
  return {x: rentang(1 - x / lebarVideo) * lebar, y: rentang(y / tinggiVideo) * tinggi};
}

export const BUSANA = {
  marun: {nama: 'Marun (bawaan)', gaya: {}},
  malam: {nama: 'Malam biru', gaya: {warnaAtasan: '#1b2036', warnaRok: '#141a2e', aksen: '#4a6fb5', gradasi: '#33487d', latar: 'gelap'}},
  sakura: {nama: 'Sakura', gaya: {warnaAtasan: '#f4dbe4', warnaRok: '#8f4a66', aksen: '#d9668f', gradasi: '#c4708f', latar: 'langit'}},
  hutan: {nama: 'Hijau hutan', gaya: {warnaAtasan: '#1f2a22', warnaRok: '#18211b', aksen: '#4f8a5e', gradasi: '#3f6b4a', latar: 'gelap'}},
};

function muat() {
  try { return {...BAWAAN_TEMAN, ...JSON.parse(localStorage.getItem(KUNCI_TEMAN) || '{}')}; }
  catch { return {...BAWAAN_TEMAN}; }
}

export function pasang(ctx) {
  const {S, $, cv, video} = ctx;
  const set = muat();
  const simpan = () => { try { localStorage.setItem(KUNCI_TEMAN, JSON.stringify(set)); } catch {} };
  let interaksi = Date.now();
  for (const jenis of ['pointerdown', 'keydown']) addEventListener(jenis, () => { interaksi = Date.now(); }, true);

  /* ---- gaya dan panel ---- */
  const gaya = document.createElement('style');
  gaya.textContent = 'body.proyektor{--lebar-sisi:0px}body.proyektor #side{display:none!important}' +
    'body.proyektor.diam,body.proyektor.diam #c{cursor:none!important}body.proyektor.redup #c{filter:brightness(.55)}' +
    '#jarikamera{position:fixed;width:22px;height:22px;margin:-11px 0 0 -11px;border:2px solid #ff8fc7;border-radius:50%;pointer-events:none;z-index:5}' +
    '#panelteman label{grid-template-columns:1fr auto}';
  document.head.append(gaya);

  const panel = document.createElement('details');
  panel.id = 'panelteman';
  panel.open = true;
  panel.innerHTML = '';
  const el = (tag, teks, sifat = {}) => Object.assign(document.createElement(tag), {textContent: teks || ''}, sifat);
  const status = el('p', '', {className: 'petunjuk-kecil'});
  status.setAttribute('role', 'status');
  const kabar = t => { status.textContent = t; };
  const centang = (nama, teks, saatUbah) => {
    const l = el('label'), c = el('input', '', {type: 'checkbox', id: 'teman-' + nama, checked: !!set[nama]});
    c.onchange = () => { set[nama] = c.checked; simpan(); saatUbah?.(c.checked); };
    l.append(el('span', teks), c);
    return l;
  };
  const tombol = (teks, aksi, id) => el('button', teks, {type: 'button', id, onclick: aksi});

  /* ---- mode proyektor ---- */
  let jedaKursor = null;
  const redupkan = () => {
    const jam = new Date().getHours();
    document.body.classList.toggle('redup', set.redupMalam && document.body.classList.contains('proyektor') && (jam >= 22 || jam < 6));
  };
  const proyektor = nyala => {
    document.body.classList.toggle('proyektor', nyala);
    document.body.classList.remove('diam');
    redupkan();
    if (nyala) document.documentElement.requestFullscreen?.().catch(() => {});
    else if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    dispatchEvent(new Event('resize'));
  };
  addEventListener('keydown', e => {
    const mengetik = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
    const aktif = document.body.classList.contains('proyektor');
    if (e.key === 'Escape' && aktif) proyektor(false);
    else if ((e.key === 'p' || e.key === 'P') && !mengetik && !e.ctrlKey && !e.metaKey && !e.altKey) proyektor(!aktif);
  });
  addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('proyektor')) proyektor(false); });
  addEventListener('pointermove', () => {
    document.body.classList.remove('diam');
    clearTimeout(jedaKursor);
    jedaKursor = setTimeout(() => document.body.classList.add('diam'), 3000);
  });

  /* ---- mode hemat ---- */
  const terapkanHemat = nyala => {
    ctx.lajuLihat(nyala ? 1000 : 150);
    const k = $('kurangigerak');
    if (k && k.checked !== nyala) { k.checked = nyala; k.dispatchEvent(new Event('change')); }
    kabar(nyala ? 'Mode hemat: animasi dan penglihatan diperlambat.' : 'Mode hemat mati.');
  };

  /* ---- cadangan ---- */
  const cadangkan = async diam => {
    try {
      const nama = await ctx.cadangkan();
      if (!nama) return;
      try { localStorage.setItem('ringly-cadangan', tanggalLokal(new Date())); } catch {}
      if (!diam) kabar('Cadangan tersimpan: data/backups/' + nama);
    } catch (e) { if (!diam) kabar('Cadangan gagal (mulai ulang Ringly bila baru diperbarui): ' + e.message); }
  };
  setTimeout(() => {
    let terakhir = null;
    try { terakhir = localStorage.getItem('ringly-cadangan'); } catch {}
    if (terakhir !== tanggalLokal(new Date())) cadangkan(true);
  }, 15000);

  /* ---- susun panel ---- */
  const busana = el('select', '', {id: 'teman-busana'});
  busana.add(new Option('Pilih suasana busana (mode Chibi)', ''));
  for (const [k, v] of Object.entries(BUSANA)) busana.add(new Option(v.nama, k));
  busana.onchange = () => { if (BUSANA[busana.value]) ctx.gantiBusana(BUSANA[busana.value].gaya); };

  panel.append(
    el('summary', 'Teman'),
    tombol('Aktifkan sapaan proaktif dan potong bicara', () => {
      const izin = $('izinproaktif');
      if (izin && !izin.checked) izin.click();
      const sela = $('bargein');
      if (sela) { sela.value = 'henti'; sela.dispatchEvent(new Event('change')); }
      kabar('Ringly boleh menyapa duluan. Potong bicara butuh mikrofon dengan peredam gema.');
    }, 'teman-aktif'),
    centang('rutin', 'Sapaan harian (pagi, makan, tidur)'),
    centang('ekspresi', 'Tanggapi ekspresi wajah'),
    centang('sentuhKamera', 'Sentuh pakai telunjuk di kamera', v => { if (!v) jari.hidden = true; }),
    centang('hemat', 'Mode hemat', terapkanHemat),
    centang('redupMalam', 'Proyektor redup di malam hari', redupkan),
    tombol('Mode proyektor (tombol P)', () => proyektor(true), 'teman-proyektor'),
    tombol('Cadangkan memori sekarang', () => cadangkan(false), 'teman-cadang'),
    busana, status,
    el('p', 'Sapaan hanya berjalan bila izin "Proaktif" aktif dan di luar jam tenang. Semua diproses di laptop ini.', {className: 'petunjuk-kecil'}),
  );
  $('tab-setelan')?.prepend(panel);

  /* ---- rutinitas ---- */
  setInterval(() => {
    redupkan();
    if (!set.rutin) return;
    const now = Date.now(), hari = tanggalLokal(new Date(now));
    let catatan = {tanggal: hari, selesai: []};
    try {
      const j = JSON.parse(localStorage.getItem('ringly-rutin-v1') || 'null');
      if (j?.tanggal === hari && Array.isArray(j.selesai)) catatan = j;
    } catch {}
    const tawaran = tawaranRutin(now, {selesai: catatan.selesai,
      diamMs: now - Math.max(interaksi, S.lastHeard || 0),
      hadir: !S.stream || now - (S.lastSeen || 0) < 60000});
    if (!tawaran || !ctx.saran(tawaran.kunci, tawaran.alasan, tawaran.teks)) return;
    interaksi = now;
    if (tawaran.nama) {
      catatan.selesai.push(tawaran.nama);
      try { localStorage.setItem('ringly-rutin-v1', JSON.stringify(catatan)); } catch {}
    }
  }, 30000);

  /* ---- sentuhan kamera ---- */
  const jari = el('div', '', {id: 'jarikamera', hidden: true});
  document.body.append(jari);
  let zona = null, sejak = 0, jedaSentuh = 0;
  const kamera = hasil => {
    if (!set.sentuhKamera) return;
    const t = titikTelunjuk(hasil, video.videoWidth, video.videoHeight, cv.clientWidth, cv.clientHeight);
    jari.hidden = !t;
    if (!t) { zona = null; return; }
    jari.style.left = t.x + 'px';
    jari.style.top = t.y + 'px';
    const kena = ctx.cari(t.x, t.y)?.zona || null, now = Date.now();
    // area pribadi tidak dipicu dari kamera: tangan yang lewat bukan sentuhan sengaja
    if (kena !== zona) { zona = kena; sejak = now; return; }
    if (zona && zona !== 'jaga' && now - sejak > 700 && now > jedaSentuh) { jedaSentuh = now + 4000; ctx.sentuh(zona); }
  };

  if (set.hemat) terapkanHemat(true);
  return {set, kamera, proyektor, ekspresi: label => set.ekspresi ? EKSPRESI[label] || null : null};
}
