// Penglihatan Ringly dengan Human (github.com/vladmandic/human, MIT): wajah, emosi, tubuh, tangan, benda.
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
    async detect(video) {
      const gambar = await createImageBitmap(video);
      try {
        const {hasil} = await kirim({gambar}, [gambar], pertama ? 60000 : 8000);
        pertama = false;
        return hasil;
      } catch (e) {
        // macet (misalnya memori grafis penuh): nyalakan ulang, jangan diam selamanya
        if (e.message === 'pengenalan macet') { await nyalakan(); pertama = true; }
        throw e;
      }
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

export function rangkum(hasil) {
  const wajah = [...hasil.face].sort((a, z) => z.box[2] - a.box[2])[0] || null;
  const emosi = wajah?.emotion?.[0];
  return {
    orang: Math.max(hasil.face.length, hasil.body.filter(b => b.score > 0.4).length),
    kotak: wajah?.box || null,
    emosi: emosi && emosi.score > 0.5 ? EMOSI[emosi.emotion] : null,
    umur: wajah?.age ? Math.round(wajah.age) : null,
    tangan: hasil.hand.length,
    gerak: [...new Set([...hasil.hand.filter(h => h.score >= .5).map(h => isyaratTangan(h.keypoints)),
      ...hasil.gesture.map(g => GERAK.find(([pola]) => pola.test(g.gesture))?.[1])].filter(Boolean))],
    benda: [...new Set(hasil.object.map(o => BENDA[o.label]).filter(Boolean))],
  };
}

export function kalimat(p) {
  if (!p || (!p.orang && !p.benda.length)) return 'tidak melihat siapa-siapa';
  return [p.orang ? `${p.orang} orang` : null, p.emosi && `wajah ${p.emosi}`, p.umur && `kira-kira ${p.umur} tahun`,
    p.tangan && `${p.tangan} tangan`, p.gerak.length && p.gerak.join(', '), p.benda.length && 'benda: ' + p.benda.join(', ')]
    .filter(Boolean).join(' · ');
}

// semua data mentah dari Human, dalam bentuk teks
export function rinci(hasil) {
  const persen = v => Math.round((v || 0) * 100) + '%', derajat = v => Math.round((v || 0) * 180 / Math.PI) + '°';
  const baris = [];
  hasil.face.forEach((f, i) => {
    baris.push(`WAJAH ${i + 1} · ${persen(f.score)} · ${Math.round(f.box[2])}×${Math.round(f.box[3])} px`);
    if (f.age) baris.push(`umur ±${Math.round(f.age)} · ${f.gender === 'female' ? 'perempuan' : f.gender === 'male' ? 'laki-laki' : '?'} ${persen(f.genderScore)}`);
    if (f.emotion?.length) baris.push('emosi ' + f.emotion.slice(0, 3).map(e => `${EMOSI[e.emotion]} ${persen(e.score)}`).join(', '));
    if (f.sudut) baris.push(`kepala: toleh ${derajat(f.sudut.yaw)}, angguk ${derajat(f.sudut.pitch)}, miring ${derajat(f.sudut.roll)}`);
    if (f.pandang) baris.push(`pandangan: arah ${derajat(f.pandang.bearing)}, kuat ${persen(f.pandang.strength)}`);
    if (f.jarak) baris.push(`jarak ±${Math.round(f.jarak * 100)} cm`);
    baris.push(`titik wajah: ${f.mesh?.length || 0}`);
  });
  hasil.body.forEach(b => {
    const n = b.keypoints.filter(p => p.score > 0.3);
    baris.push(`TUBUH · ${persen(b.score)} · ${n.length}/${b.keypoints.length} titik`);
  });
  hasil.hand.forEach((h, i) => {
    baris.push(`TANGAN ${i + 1} · ${persen(h.score)} · ${isyaratTangan(h.keypoints) || 'tanpa isyarat'}`);
    baris.push('jari lurus: ' + (jari(h.keypoints).join(', ') || 'tidak ada'));
  });
  if (hasil.object.length) baris.push('BENDA · ' + hasil.object.map(o => `${BENDA[o.label] || o.label} ${persen(o.score)}`).join(', '));
  if (hasil.gesture.length) baris.push('ISYARAT MENTAH · ' + hasil.gesture.map(g => g.gesture).join(', '));
  if (hasil.ms) baris.push(`waktu deteksi ${Math.round(hasil.ms)} ms`);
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
