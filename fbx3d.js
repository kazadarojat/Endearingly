// Mengubah karakter FBX menjadi objek yang bentuknya sama dengan VRM (scene, humanoid,
// expressionManager, update) supaya mode 3D bisa memakainya tanpa jalur gambar terpisah.

const AWALAN = /^(mixamorig\d*|(?:cc_base|j_bip|j_sec|def|org|rig|armature|character\d*|valvebiped)[_ .-]+|bip\d*[_ .-]*)/i;
const ABAIKAN = new Set(['c', 'f', 'jnt', 'joint', 'bone', 'bind', 'skin']);

/** Memecah nama tulang menjadi {sisi: 'left'|'right'|null, inti}. */
export function bacaNamaTulang(nama) {
  let s = String(nama || '').replace(/^.*[:|]/, '');
  for (let i = 0; i < 2; i++) s = s.replace(AWALAN, '');
  let sisi = null;
  const sisa = [];
  for (const mentah of s.replace(/([a-z0-9])([A-Z])/g, '$1_$2').split(/[_\s.-]+/)) {
    let t = mentah.toLowerCase();
    const m = /^(left|right)(.*)$/.exec(t) || /^([lr])(\d*)$/.exec(t);
    if (m && !sisi) { sisi = m[1][0] === 'l' ? 'left' : 'right'; t = m[2]; }
    if (t && !ABAIKAN.has(t)) sisa.push(t);
  }
  return {sisi, inti: sisa.join('')};
}

const JARI = {index: 'Index', middle: 'Middle', mid: 'Middle', ring: 'Ring', pinky: 'Little', little: 'Little'};
const RUAS = ['Proximal', 'Intermediate', 'Distal'];

/** daftar: [{nama, kedalaman}] → {namaTulangVRM: indeks}. Nama Mixamo, Biped, Blender, Unreal, CC, dan MMD Inggris dikenali. */
export function petaTulang(daftar) {
  const hasil = {}, tulang = daftar.map((d, i) => ({i, k: d.kedalaman || 0, ...bacaNamaTulang(d.nama)})).sort((a, b) => a.k - b.k || a.i - b.i);
  const cari = (pola, sisi = null) => tulang.find(t => t.sisi === sisi && pola.test(t.inti))?.i;
  const isi = (nama, i) => { if (i !== undefined && hasil[nama] === undefined) hasil[nama] = i; };
  isi('hips', cari(/^(hips?|pelvis)$/));
  const punggung = tulang.filter(t => !t.sisi && /^(spine\d*|chest|upperchest|abdomen|torso|waist)$/.test(t.inti)).map(t => t.i);
  if (hasil.hips === undefined && punggung.length > 2) hasil.hips = punggung.shift();
  isi('spine', punggung[0]); isi('chest', punggung[1]);
  if (punggung.length > 2) isi('upperChest', punggung[punggung.length - 1]);
  isi('neck', cari(/^neck\d*$/)); isi('head', cari(/^head\d*$/));
  for (const s of ['left', 'right']) {
    const bahu = cari(/^(shoulder|clavicle|collar(bone)?)$/, s), atas = cari(/^(upper_?arm|uparm|armupper|arm)$/, s);
    isi(s + 'UpperArm', atas ?? bahu);
    if (atas !== undefined) isi(s + 'Shoulder', bahu);
    isi(s + 'LowerArm', cari(/^(forearm|lowerarm|lowarm|armlower|elbow)$/, s));
    isi(s + 'Hand', cari(/^(hand|wrist|palm)$/, s));
    const paha = cari(/^(upleg|upperleg|thigh|hip)$/, s), betis = cari(/^(lowerleg|lowleg|shin|calf|knee)$/, s), kaki = cari(/^leg$/, s);
    isi(s + 'UpperLeg', paha ?? kaki); isi(s + 'LowerLeg', betis ?? (paha !== undefined ? kaki : undefined));
    isi(s + 'Foot', cari(/^(foot|ankle)$/, s)); isi(s + 'Toes', cari(/^(toebase|toes?\d*|ball)$/, s));
    for (const t of tulang) {
      if (t.sisi !== s) continue;
      const m = /^(?:hand)?(index|middle|mid|ring|pinky|little)(?:finger)?0*([1-3])$/.exec(t.inti);
      if (m) { isi(s + JARI[m[1]] + RUAS[m[2] - 1], t.i); continue; }
      const b = /^finger([1-4])([12])?$/.exec(t.inti);
      if (b) isi(s + ['Index', 'Middle', 'Ring', 'Little'][b[1] - 1] + RUAS[+(b[2] || 0)], t.i);
    }
  }
  return hasil;
}
export const cukupHumanoid = p => ['hips', 'head', 'leftUpperArm', 'rightUpperArm', 'leftLowerArm', 'rightLowerArm', 'leftHand', 'rightHand'].every(n => p[n] !== undefined);

const EKSPRESI = [
  ['blink', /blink|wink|eyes?_?clos|close_?eye|まばたき/i], ['aa', /(^|[_.\s])(a|aa|ah)\d*$|jaw_?open|mouth_?open|^あ$/i],
  ['ih', /(^|[_.\s])(i|ih)\d*$|^い$/i], ['ou', /(^|[_.\s])(u|ou)\d*$|mouth_?pucker|^う$/i], ['ee', /(^|[_.\s])(e|ee|eh)\d*$|^え$/i], ['oh', /(^|[_.\s])(o|oh)\d*$|mouth_?funnel|^お$/i],
  ['angry', /ang(ry|er)|brow_?down/i], ['sad', /sad|sorrow|frown|trouble/i], ['surprised', /surpris|brow_?(inner_?)?up/i], ['happy', /happy|joy|smil|fun/i], ['relaxed', /relax/i],
];
export const ekspresiMorph = nama => EKSPRESI.find(([, pola]) => pola.test(nama))?.[0] || null;

const dasar = p => decodeURIComponent(String(p).replace(/%(?![0-9a-f]{2})/gi, '%25')).split(/[\\/]/).pop().toLowerCase();
const tanpaExt = n => n.replace(/\.[a-z0-9]+$/, '');
const BUKAN_WARNA = /normal|_n\.|rough|metal|spec|occlusion|_ao|height|emis|mask|lightmap|shadow|ramp|detail/i;
// "Tex_Hair_Diffuse.png" dan "Tex_Hair_.png" dianggap gambar warna yang sama
const batang = n => tanpaExt(n).replace(/[_\s.-]*(diffuse|base_?colou?r|albedo|colou?r)?[_\s.-]*$/, '');

// Alpha tekstur kadang masker shader, bukan lubang. Kalau banyak segitiga seluruhnya jatuh
// di area transparan, artinya bagian itu memang seharusnya terlihat.
function alphaMasker(jala, bahan) {
  const img = bahan.map?.image, n = 256;
  if (!img?.width) return false;
  const c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d', {willReadFrequently: true});
  let data;
  try { g.drawImage(img, 0, 0, n, n); data = g.getImageData(0, 0, n, n).data; } catch { return false; }
  const bening = (u, v) => {
    const x = Math.floor((u - Math.floor(u)) * n), y = Math.floor((1 - (v - Math.floor(v))) * n);
    return data[(Math.min(n - 1, y) * n + Math.min(n - 1, x)) * 4 + 3] < 13;
  };
  let semua = 0, hilang = 0;
  for (const j of jala) {
    const uv = j.geometry.attributes.uv, idx = j.geometry.index;
    if (!uv) continue;
    const jumlah = idx ? idx.count : uv.count, grup = Array.isArray(j.material)
      ? j.geometry.groups.filter(k => j.material[k.materialIndex] === bahan) : j.material === bahan ? [{start: 0, count: jumlah}] : [];
    for (const k of grup) {
      const akhir = Math.min(jumlah, k.start + k.count), langkah = Math.max(1, Math.floor(k.count / 3 / 3000)) * 3;
      for (let i = k.start; i + 2 < akhir; i += langkah) {
        const t = [i, i + 1, i + 2].map(p => { const a = idx ? idx.getX(p) : p; return [uv.getX(a), uv.getY(a)]; });
        semua++;
        if (t.every(([u, v]) => bening(u, v)) && bening((t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3)) hilang++;
      }
    }
  }
  return semua > 0 && hilang / semua > .08;
}

export async function muatFbx({THREE, VRMHumanoid, karakter}) {
  const {FBXLoader} = await import('three/addons/loaders/FBXLoader.js');
  const url = new Map(), dibuat = [];
  for (const [nama, blob] of Object.entries(karakter.berkas)) {
    if (nama === karakter.utama) continue;
    const u = URL.createObjectURL(blob);
    dibuat.push(u); url.set(dasar(nama), u);
  }
  const KOSONG = 'data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAAAAAAALAAAAAABAAEAAAICRAEAOw==';
  const pengelola = new THREE.LoadingManager();
  pengelola.setURLModifier(u => {
    if (/^(blob|data):/.test(u)) return u;
    const n = dasar(u), sama = url.get(n) || [...url].find(([k]) => tanpaExt(k) === tanpaExt(n))?.[1];
    return sama || (BUKAN_WARNA.test(n) ? null : [...url].find(([k]) => !BUKAN_WARNA.test(k) && batang(k) === batang(n))?.[1]) || KOSONG;
  });
  let mulai = false, beres;
  const tekstur = new Promise(ok => { beres = ok; });
  pengelola.onStart = () => { mulai = true; };
  pengelola.onLoad = () => beres();
  const lepas = () => { for (const u of dibuat) URL.revokeObjectURL(u); };
  try {
    const objek = new FBXLoader(pengelola).parse(await karakter.berkas[karakter.utama].arrayBuffer(), '');
    const buang = [], jala = [], tulang = [];
    objek.traverse(o => {
      if (o.isLight || o.isCamera) buang.push(o);
      if (o.isMesh) jala.push(o);
    });
    for (const o of buang) o.removeFromParent();
    if (!jala.length) throw new Error('FBX ini hanya berisi animasi atau tulang, tidak ada bentuk karakternya');

    if (mulai) await Promise.race([tekstur, new Promise(ok => setTimeout(ok, 15000))]);
    // gambar yang tidak ada di paket dilepas; bahan tanpa warna dicarikan gambar yang namanya cocok
    const warna = [...url.keys()].filter(n => !BUKAN_WARNA.test(n));
    const pemuatTekstur = new THREE.TextureLoader(), dipakai = new Map();
    for (const m of new Set(jala.flatMap(j => j.material))) {
      if (!m) continue;
      for (const k of Object.keys(m)) if (m[k]?.isTexture && (!m[k].image || String(m[k].image.src || '').startsWith('data:image/gif'))) m[k] = null;
      if (!m.map && warna.length) {
        const kunci = String(m.name).toLowerCase();
        const cocok = (kunci.length > 2 && warna.find(n => n.includes(kunci) || kunci.includes(batang(n)))) || (warna.length === 1 ? warna[0] : null);
        if (cocok) {
          if (!dipakai.has(cocok)) {
            const t = await pemuatTekstur.loadAsync(url.get(cocok)).catch(() => null);
            if (t) { t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; }
            dipakai.set(cocok, t);
          }
          m.map = dipakai.get(cocok);
        }
      }
      // warna vertex pada model game biasanya masker shader, bukan warna yang dilihat
      if (m.map) m.vertexColors = false;
      if (m.map && m.color && m.color.r + m.color.g + m.color.b < .15) m.color.set(0xffffff);
      m.specular?.setScalar(.04);
      if (m.opacity < .02) { m.opacity = 1; m.transparent = false; }
      m.side = THREE.DoubleSide;
      if (m.map && !m.alphaMap) {
        if (alphaMasker(jala, m)) { m.transparent = false; m.alphaTest = 0; }
        else m.alphaTest = Math.max(m.alphaTest || 0, .05);
      }
      m.needsUpdate = true;
    }

    const scene = new THREE.Group(), tengah = new THREE.Group();
    scene.name = 'KarakterFbx';
    tengah.add(objek); scene.add(tengah);
    scene.updateMatrixWorld(true);
    const kedalaman = o => { let n = 0; for (let p = o.parent; p; p = p.parent) n++; return n; };
    const rangka = new Set(jala.flatMap(j => j.skeleton?.bones || []));
    objek.traverse(o => { if (o.isBone || rangka.has(o)) tulang.push(o); });
    const peta = petaTulang(tulang.map(o => ({nama: o.userData?.originalName || o.name, kedalaman: kedalaman(o)})));
    const humanoid = jala.some(j => j.isSkinnedMesh) && cukupHumanoid(peta);
    const node = n => tulang[peta[n]];

    if (humanoid) {
      // hadapkan ke kamera berdasarkan letak tulang, apa pun sumbu bawaan FBX-nya
      const pos = n => node(n).getWorldPosition(new THREE.Vector3());
      const sumbu = v => { const a = ['x', 'y', 'z'].sort((p, q) => Math.abs(v[q]) - Math.abs(v[p]))[0], r = new THREE.Vector3(); r[a] = Math.sign(v[a]) || 1; return r; };
      const atas = sumbu(pos('head').sub(pos('hips'))), kiri = sumbu(pos('leftUpperArm').sub(pos('rightUpperArm')));
      if (Math.abs(atas.dot(kiri)) < .5) {
        const depan = kiri.clone().cross(atas);
        tengah.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(kiri, atas, depan)).invert();
      }
    }
    const ukur = () => {
      scene.updateMatrixWorld(true);
      for (const j of jala) if (j.isSkinnedMesh) { j.skeleton.update(); j.boundingBox = null; }
      return new THREE.Box3().setFromObject(scene);
    };
    let kotak = ukur();
    const tinggi = kotak.max.y - kotak.min.y;
    if (!(tinggi > 0) || !Number.isFinite(tinggi)) throw new Error('Ukuran karakter FBX tidak terbaca');
    tengah.scale.setScalar(1.6 / tinggi);
    kotak = ukur();
    const tumpu = humanoid ? node('hips').getWorldPosition(new THREE.Vector3()) : kotak.getCenter(new THREE.Vector3());
    tengah.position.set(-tumpu.x, -kotak.min.y, -tumpu.z);
    scene.updateMatrixWorld(true);

    let rig = null;
    if (humanoid) {
      rig = new VRMHumanoid(Object.fromEntries(Object.keys(peta).map(n => [n, {node: node(n)}])), {autoUpdateHumanBones: true});
      scene.add(rig.normalizedHumanBonesRoot);
    }
    const morph = {};
    for (const j of jala) {
      // satu bentuk per ekspresi (berikut pasangan kiri-kanannya); varian lain tidak ditumpuk
      const terpilih = {};
      for (const [nama, i] of Object.entries(j.morphTargetDictionary || {})) {
        const pokok = nama.replace(/([_.\s]?(left|right)|[_.\s][lr])$/i, ''), e = ekspresiMorph(pokok);
        if (e && (terpilih[e] ??= pokok) === pokok) (morph[e] ||= []).push([j, i]);
      }
    }
    let animasi = null;
    if (!humanoid && objek.animations?.length) {
      animasi = new THREE.AnimationMixer(objek);
      animasi.clipAction(objek.animations[0]).play();
    }
    return {
      scene, humanoid: rig, lookAt: null, meta: {metaVersion: 'fbx'}, lepas,
      expressionManager: {
        getExpression: n => morph[n] || null,
        setValue: (n, v) => { for (const [j, i] of morph[n] || []) j.morphTargetInfluences[i] = v; },
      },
      update(dt) { rig?.update(); animasi?.update(dt); },
    };
  } catch (e) { lepas(); throw e; }
}
