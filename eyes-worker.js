// Pengenalan gambar berjalan di sini supaya kamera dan wajah Ringly tidak ikut tersendat.
const BASE = 'https://cdn.jsdelivr.net/npm/@vladmandic/human@3.3.6';
let human = null;

self.onmessage = async ({data}) => {
  try {
    if (data.muat) {
      const {default: Human} = await import(BASE + '/dist/human.esm.js');
      human = new Human({
        modelBasePath: BASE + '/models/', backend: 'webgl',
        filter: {enabled: true}, gesture: {enabled: true}, segmentation: {enabled: false},
        face: {enabled: true, detector: {maxDetected: 2}, mesh: {enabled: true}, iris: {enabled: true},
          emotion: {enabled: true}, description: {enabled: true, skipTime: 5000, skipFrames: 99},
          antispoof: {enabled: false}, liveness: {enabled: false}},
        body: {enabled: true, modelPath: 'movenet-lightning.json', maxDetected: 1},
        // tangan diperiksa tiap bingkai supaya isyarat tidak terlewat
        hand: {enabled: true, maxDetected: 2, minConfidence: 0.5, skipTime: 100, skipFrames: 1},
        // pengenalan benda paling berat, cukup sesekali
        object: {enabled: true, maxDetected: 5, minConfidence: 0.4, skipTime: 3000, skipFrames: 99},
      });
      await human.load();
      return self.postMessage({siap: true});
    }
    const r = await human.detect(data.gambar);
    data.gambar.close();
    self.postMessage({hasil: {
      face: r.face.map(f => ({box: f.box, score: f.score, age: f.age, gender: f.gender, genderScore: f.genderScore, emotion: f.emotion,
        sudut: f.rotation?.angle, pandang: f.rotation?.gaze, jarak: f.distance, mesh: f.mesh})),
      body: r.body.map(b => ({score: b.score, keypoints: b.keypoints.map(p => ({part: p.part, score: p.score, position: p.position}))})),
      hand: r.hand.map(h => ({keypoints: h.keypoints, box: h.box, score: h.score})),
      object: r.object.map(o => ({label: o.label, box: o.box, score: o.score})),
      gesture: r.gesture.map(g => ({gesture: g.gesture})),
      ms: r.performance?.total,
    }});
  } catch (e) {
    data.gambar?.close();
    self.postMessage({galat: e.message});
  }
};
