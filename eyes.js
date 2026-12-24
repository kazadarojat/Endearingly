// Penglihatan Ringly dengan Human (github.com/vladmandic/human, MIT): wajah, emosi, tubuh, tangan, benda.
import {cocokkan} from './kenalan.js';

export async function muat() {
  let worker, tunggu = null;
  const kirim = (pesan, transfer, batas) => new Promise((ok, gagal) => {
    const habis = setTimeout(() => { tunggu = null; gagal(new Error('pengenalan macet')); }, batas);
    tunggu = data => { clearTimeout(habis); tunggu = null; data.galat ? gagal(new Error(data.galat)) : ok(data); };
    worker.postMessage(pesan, transfer);
  });
  async function nyalakan() {
    worker?.terminate();
    worker = new Worker('/eyes-worker.js', {type: 'module'});
    worker.onmessage = e => tunggu?.(e.data);
    await kirim({muat: true}, [], 90000);
  }
  await nyalakan();
  let pertama = true;
  return {
    async detect(video, opsi = {}) {
      if (!worker) throw new Error('penglihatan sudah dihentikan');
      const gambar = await createImageBitmap(video);
      try {
        const {hasil} = await kirim({gambar, emb: !!opsi.embedding}, [gambar], pertama ? 60000 : 8000);
        pertama = false;
        return hasil;
      } catch (e) {
        // macet (misalnya memori grafis penuh): nyalakan ulang, jangan diam selamanya
        if (e.message === 'pengenalan macet') { await nyalakan(); pertama = true; }
        throw e;
      }
    },
    stop() {
      try { worker?.terminate(); } catch {}
      worker = null;
      tunggu = null;
    },
  };
}

const EMOSI = {happy: 'senang', sad: 'sedih', angry: 'marah', surprise: 'kaget', fear: 'takut', disgust: 'jijik', neutral: 'biasa'};
const BENDA = {'cell phone': 'HP', cup: 'gelas', bottle: 'botol', laptop: 'laptop', book: 'buku', cat: 'kucing', dog: 'anjing',
  chair: 'kursi', bed: 'kasur', tv: 'TV', keyboard: 'keyboard', mouse: 'mouse', remote: 'remote', backpack: 'tas', 'teddy bear': 'boneka',
  banana: 'pisang', apple: 'apel', spoon: 'sendok', fork: 'garpu', bowl: 'mangkuk', clock: 'jam', 'potted plant': 'tanaman'};
const GERAK = [[/i give up/, 'dua tangan diangkat'], [/raise (left|right) hand/, 'tangan diangkat'],
  [/leaning/, 'badan miring'], [/blink/, 'kedip'], [/mouth ([3-9]\d|100)% open/, 'mulut terbuka'], [/facing (left|right)/, 'menoleh'],
  [/looking (left|right|up|down)/, 'melirik']];
const NAMA_JARI = ['jempol', 'telunjuk', 'tengah', 'manis', 'kelingking'];
const jauh = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// 21 titik tangan: 0 pergelangan, lalu 4 titik per jari mulai dari jempol
export function jari(k) {
  if (!k || k.length < 21) return [];
  const lurus = [jauh(k[4], k[17]) > jauh(k[2], k[17]) * 1.2,
    ...[5, 9, 13, 17].map(m => jauh(k[m + 3], k[0]) > jauh(k[m + 1], k[0]) * 1.15)];
  return NAMA_JARI.filter((_, i) => lurus[i]);
}
export function isyaratTangan(k) {
  const j = jari(k), ada = n => j.includes(n);
  const lain = NAMA_JARI.slice(1).filter(ada);
  if (ada('jempol') && !lain.length && k[4][1] < k[2][1] - jauh(k[0], k[9]) * .25 && k[4][1] < Math.min(k[5][1], k[9][1], k[13][1], k[17][1])) return 'jempol';
  if (lain.join() === 'telunjuk,tengah') return 'peace';
  if (lain.length === 4) return 'telapak terbuka';
  return null;
}

export function rangkum(hasil, opsi = {}) {
  const wajahSemua = Array.isArray(hasil?.face) ? hasil.face : [];
  const tubuhSemua = Array.isArray(hasil?.body) ? hasil.body : [];
  const tanganSemua = Array.isArray(hasil?.hand) ? hasil.hand : [];
  const bendaSemua = Array.isArray(hasil?.object) ? hasil.object : [];
  const gesturSemua = Array.isArray(hasil?.gesture) ? hasil.gesture : [];
  const tubuh = tubuhSemua.filter(b => (b.score ?? 0) > 0.4);
  const wajah = [...wajahSemua].sort((a, z) => (z.box?.[2] ?? 0) - (a.box?.[2] ?? 0))[0] || null;
  const jumlahWajah = wajahSemua.length;
  const orang = Math.max(jumlahWajah, tubuh.length);
  const banyakOrang = jumlahWajah > 1 || tubuh.length > 1;
  const mentahCahaya = opsi.cahaya ?? (typeof hasil?.cahaya === 'number' ? hasil.cahaya : hasil?.cahaya?.nilai);
  const nilaiCahaya = typeof mentahCahaya === 'number' && Number.isFinite(mentahCahaya) ? Math.min(1, Math.max(0, mentahCahaya)) : null;
  const cahaya = nilaiCahaya === null ? 'tidak diketahui' : nilaiCahaya < 0.12 ? 'gelap' : nilaiCahaya < 0.25 ? 'redup' : 'baik';
  const emosiMentah = wajah?.emotion?.[0];
  const labelEmosi = emosiMentah && emosiMentah.score > 0.5 ? EMOSI[emosiMentah.emotion] : null;
  const bolehEkspresi = !!labelEmosi && !banyakOrang && jumlahWajah === 1 && cahaya !== 'gelap' && cahaya !== 'redup';
  const ekspresi = bolehEkspresi ? {
    label: labelEmosi,
    keyakinan: typeof emosiMentah.score === 'number' && Number.isFinite(emosiMentah.score) ? emosiMentah.score : null,
    jenis: 'label sensor sementara, bukan fakta perasaan',
  } : null;
  const tatapan = (() => {
    if (!wajah || banyakOrang || jumlahWajah !== 1) return null;
    const b = wajah.pandang?.bearing;
    if (typeof b !== 'number' || !Number.isFinite(b)) return null;
    const derajat = b * 180 / Math.PI;
    if (Math.abs(derajat) < 12) return 'depan';
    return derajat < 0 ? 'kiri' : 'kanan';
  })();
  const pose = (() => {
    if (!wajah || banyakOrang || jumlahWajah !== 1) return null;
    const a = wajah.sudut || {};
    const nilai = v => typeof v === 'number' && Number.isFinite(v) ? v * 180 / Math.PI : null;
    const yaw = nilai(a.yaw), pitch = nilai(a.pitch), roll = nilai(a.roll);
    if (yaw === null && pitch === null && roll === null) return null;
    if (yaw !== null && Math.abs(yaw) > 15) return yaw < 0 ? 'kepala menoleh kiri' : 'kepala menoleh kanan';
    if (pitch !== null && Math.abs(pitch) > 12) return pitch > 0 ? 'kepala menunduk' : 'kepala mendongak';
    if (roll !== null && Math.abs(roll) > 12) return roll < 0 ? 'kepala miring kiri' : 'kepala miring kanan';
    return 'kepala di tengah';
  })();
  const dikenal = (() => {
    if (!opsi.kenali || !wajah || jumlahWajah !== 1 || banyakOrang || cahaya !== 'baik') return null;
    if ((wajah.score ?? 0) < 0.6) return null;
    const b = wajah.box;
    if (!Array.isArray(b) || !((b[2] ?? 0) >= 80) || !((b[3] ?? 0) >= 80)) return null;
    const daftar = Array.isArray(opsi.daftarKenalan) ? opsi.daftarKenalan : [];
    if (!daftar.length || !Array.isArray(wajah.embedding)) return null;
    try {
      const c = cocokkan(wajah.embedding, daftar);
      return c ? {nama: c.nama, skor: c.skor, jenis: 'kecocokan lokal dengan wajah terdaftar; bisa salah'} : null;
    } catch { return null; }
  })();
  return {
    orang,
    kotak: wajah?.box || null,
    wajah: {jumlah: jumlahWajah, terlihat: jumlahWajah > 0},
    wajahTerlihat: jumlahWajah > 0,
    banyakOrang,
    ekspresi,
    dikenal,
    kualitas: {cahaya, nilaiCahaya, status: nilaiCahaya === null ? 'tidak diketahui' : 'teramati'},
    keyakinan: null,
    tangan: tanganSemua.length,
    gerak: [...new Set([...tanganSemua.filter(h => (h.score ?? 0) >= .5).map(h => isyaratTangan(h.keypoints)),
      ...gesturSemua.map(g => GERAK.find(([pola]) => pola.test(g.gesture))?.[1])].filter(Boolean))],
    benda: [...new Set(bendaSemua.map(o => BENDA[o.label]).filter(Boolean))],
    tatapan,
    pose,
    catatan: 'Label ekspresi adalah prediksi sensor sementara, bukan fakta keadaan batin. Wajah terbesar hanya dipakai untuk arah pandang. Pengenalan orang bersifat opsional, lokal, dan bisa salah; bukan identitas pasti.',
  };
}

export function kalimat(p) {
  const benda = Array.isArray(p?.benda) ? p.benda : [];
  const gerak = Array.isArray(p?.gerak) ? p.gerak : [];
  if (!p || (!p.orang && !benda.length)) return 'tidak melihat siapa-siapa';
  const tatapan = p.tatapan && typeof p.tatapan === 'object' ? p.tatapan.arah : p.tatapan;
  const pose = p.pose && typeof p.pose === 'object' ? p.pose.nama : p.pose;
  const dikenal = typeof p.dikenal?.nama === 'string' && p.dikenal.nama ? p.dikenal.nama : null;
  const bagian = [
    p.orang ? `${p.orang} orang` : null,
    dikenal ? `orang yang dikenal: ${dikenal} (kecocokan lokal, bisa salah)` : null,
    p.banyakOrang ? 'beberapa orang; ekspresi tidak ditafsirkan' : null,
    p.wajahTerlihat === false && p.orang > 0 ? 'wajah tidak terlihat' : null,
    p.kualitas?.cahaya === 'gelap' || p.kualitas?.cahaya === 'redup' ? `pencahayaan ${p.kualitas.cahaya}; ekspresi tidak ditafsirkan` : null,
    p.ekspresi?.label ? `label ekspresi teramati: ${p.ekspresi.label} (sementara, bukan fakta perasaan)` : null,
    p.tangan ? `${p.tangan} tangan` : null,
    gerak.length ? gerak.join(', ') : null,
    tatapan ? `tatapan ${tatapan}` : null,
    pose ? `pose ${pose}` : null,
    benda.length ? 'benda: ' + benda.join(', ') : null,
  ];
  return bagian.filter(Boolean).join(' · ');
}

// semua data mentah dari Human, dalam bentuk teks
export function rinci(hasil) {
  const persen = v => Math.round((v || 0) * 100) + '%', derajat = v => Math.round((v || 0) * 180 / Math.PI) + '°';
  const baris = ['Data mentah sensor; bukan identitas atau fakta keadaan batin.'];
  const wajah = Array.isArray(hasil?.face) ? hasil.face : [];
  const tubuh = Array.isArray(hasil?.body) ? hasil.body : [];
  const tangan = Array.isArray(hasil?.hand) ? hasil.hand : [];
  const objek = Array.isArray(hasil?.object) ? hasil.object : [];
  const gestur = Array.isArray(hasil?.gesture) ? hasil.gesture : [];
  if (hasil?.cahaya !== undefined && hasil?.cahaya !== null) {
    const c = typeof hasil.cahaya === 'number' ? hasil.cahaya : hasil.cahaya?.nilai;
    if (typeof c === 'number') baris.push('cahaya ' + persen(c));
  }
  wajah.forEach((f, i) => {
    baris.push(`WAJAH ${i + 1} · ${persen(f.score)} · ${Math.round(f.box[2])}×${Math.round(f.box[3])} px`);
    if (f.age) baris.push(`umur ±${Math.round(f.age)} · ${f.gender === 'female' ? 'perempuan' : f.gender === 'male' ? 'laki-laki' : '?'} ${persen(f.genderScore)}`);
    if (f.emotion?.length) baris.push('emosi ' + f.emotion.slice(0, 3).map(e => `${EMOSI[e.emotion]} ${persen(e.score)}`).join(', '));
    if (f.sudut) baris.push(`kepala: toleh ${derajat(f.sudut.yaw)}, angguk ${derajat(f.sudut.pitch)}, miring ${derajat(f.sudut.roll)}`);
    if (f.pandang) baris.push(`pandangan: arah ${derajat(f.pandang.bearing)}, kuat ${persen(f.pandang.strength)}`);
    if (f.jarak) baris.push(`jarak ±${Math.round(f.jarak * 100)} cm`);
    baris.push(`titik wajah: ${f.mesh?.length || 0}`);
  });
  tubuh.forEach(b => {
    const kp = Array.isArray(b.keypoints) ? b.keypoints : [];
    const n = kp.filter(p => p.score > 0.3);
    baris.push(`TUBUH · ${persen(b.score)} · ${n.length}/${kp.length} titik`);
  });
  tangan.forEach((h, i) => {
    baris.push(`TANGAN ${i + 1} · ${persen(h.score)} · ${isyaratTangan(h.keypoints) || 'tanpa isyarat'}`);
    baris.push('jari lurus: ' + (jari(h.keypoints).join(', ') || 'tidak ada'));
  });
  if (objek.length) baris.push('BENDA · ' + objek.map(o => `${BENDA[o.label] || o.label} ${persen(o.score)}`).join(', '));
  if (gestur.length) baris.push('ISYARAT MENTAH · ' + gestur.map(g => g.gesture).join(', '));
  if (hasil?.ms) baris.push(`waktu deteksi ${Math.round(hasil.ms)} ms`);
  return baris.join('\n');
}

const TULANG = [['nose', 'leftEye'], ['nose', 'rightEye'], ['leftEye', 'leftEar'], ['rightEye', 'rightEar'],
  ['leftShoulder', 'rightShoulder'], ['leftShoulder', 'leftElbow'], ['leftElbow', 'leftWrist'], ['rightShoulder', 'rightElbow'],
  ['rightElbow', 'rightWrist'], ['leftShoulder', 'leftHip'], ['rightShoulder', 'rightHip'], ['leftHip', 'rightHip'],
  ['leftHip', 'leftKnee'], ['leftKnee', 'leftAnkle'], ['rightHip', 'rightKnee'], ['rightKnee', 'rightAnkle']];

// gambar kamera apa adanya (sudut pandang Ringly) ditambah apa yang dikenalinya
export function gambar(kanvas, video, hasil) {
  const x = kanvas.getContext('2d'), W = video.videoWidth, H = video.videoHeight;
  if (kanvas.width !== W || kanvas.height !== H) { kanvas.width = W; kanvas.height = H; }
  x.drawImage(video, 0, 0);
  if (!hasil) return;
  const s = W / 640; // tebal garis mengikuti resolusi
  const titik = (p, r) => { x.beginPath(); x.arc(p[0], p[1], r * s, 0, 7); x.fill(); };
  const garis = daftar => { x.beginPath(); daftar.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); };
  x.lineWidth = 2 * s; x.font = `${15 * s}px Poppins,sans-serif`;
  const kotak = (b, teks) => { x.strokeRect(...b); x.fillText(teks, b[0] + 4 * s, Math.max(14 * s, b[1] - 5 * s)); };
  for (const f of hasil.face) {
    x.fillStyle = 'rgba(125,255,178,.8)'; f.mesh?.forEach((p, i) => titik(p, i >= 468 ? 2 : .9));
    x.strokeStyle = x.fillStyle = '#ff8fc7'; kotak(f.box, 'wajah ' + Math.round(f.score * 100) + '%');
  }
  x.strokeStyle = x.fillStyle = '#8fd3ff';
  for (const b of hasil.body) {
    const p = Object.fromEntries(b.keypoints.filter(k => k.score > 0.3).map(k => [k.part, k.position]));
    for (const [a, z] of TULANG) if (p[a] && p[z]) garis([p[a], p[z]]);
    Object.values(p).forEach(k => titik(k, 3.5));
  }
  x.strokeStyle = x.fillStyle = '#ffd479';
  for (const h of hasil.hand) {
    if (h.keypoints.length >= 21) for (let a = 1; a < 21; a += 4) garis([h.keypoints[0], ...h.keypoints.slice(a, a + 4)]);
    h.keypoints.forEach(p => titik(p, 3));
    if (h.box) kotak(h.box, isyaratTangan(h.keypoints) || 'tangan');
  }
  x.strokeStyle = x.fillStyle = '#c9a6ff';
  for (const o of hasil.object) kotak(o.box, `${BENDA[o.label] || o.label} ${Math.round(o.score * 100)}%`);
}
