import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {deflateRawSync} from 'node:zlib';
import {bacaZip, siapkanKarakter, rapikanLive2d, periksaVrm, periksaFbx} from '../karakter.js';
import {bacaNamaTulang, petaTulang, cukupHumanoid, ekspresiMorph} from '../fbx3d.js';
import {kameraKarakter, kenaKarakter} from '../hiyori.js';
import {PILIHAN_KAOMOJI, BAWAAN_KAOMOJI} from '../tampilan.js';
import {POSE_KHUSUS} from '../chibi.js';

const baca = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const teks = s => new TextEncoder().encode(s);

function buatZip(isi, {tanda = 0x800, simpan = false} = {}) {
  const lokal = [], pusat = [];
  let posisi = 0;
  for (const [nama, data] of Object.entries(isi)) {
    const n = Buffer.from(nama), asli = Buffer.from(data), d = simpan ? asli : deflateRawSync(asli);
    const l = Buffer.alloc(30), c = Buffer.alloc(46);
    l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(tanda, 6); l.writeUInt16LE(simpan ? 0 : 8, 8);
    l.writeUInt32LE(d.length, 18); l.writeUInt32LE(asli.length, 22); l.writeUInt16LE(n.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(tanda, 8); c.writeUInt16LE(simpan ? 0 : 8, 10);
    c.writeUInt32LE(d.length, 20); c.writeUInt32LE(asli.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(posisi, 42);
    lokal.push(l, n, d); pusat.push(c, n);
    posisi += 30 + n.length + d.length;
  }
  const p = Buffer.concat(pusat), e = Buffer.alloc(22), jumlah = Object.keys(isi).length;
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(jumlah, 8); e.writeUInt16LE(jumlah, 10);
  e.writeUInt32LE(p.length, 12); e.writeUInt32LE(posisi, 16);
  return new Uint8Array(Buffer.concat([...lokal, p, e]));
}
function buatVrm(ekstensi) {
  const j = Buffer.from(JSON.stringify({extensions: ekstensi})), h = Buffer.alloc(20);
  h.write('glTF', 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(20 + j.length, 8); h.writeUInt32LE(j.length, 12); h.write('JSON', 16);
  return new Uint8Array(Buffer.concat([h, j]));
}
const fbx = (versi, isi = 40) => {
  const b = Buffer.alloc(27 + isi);
  b.write('Kaydara FBX Binary  ', 0, 'latin1'); b.writeUInt32LE(versi, 23);
  return new Uint8Array(b);
};

test('ZIP: deflate dan stored terbaca, path berbahaya, sandi, dan berkas rusak ditolak', async () => {
  for (const simpan of [false, true]) {
    const z = await bacaZip(buatZip({'a/b.txt': 'halo '.repeat(50), '__MACOSX/a': 'x', 'c.txt': 'dua'}, {simpan}));
    assert.deepEqual([...z.keys()], ['a/b.txt', 'c.txt']);
    assert.equal(new TextDecoder().decode(z.get('a/b.txt')), 'halo '.repeat(50));
  }
  await assert.rejects(bacaZip(buatZip({'../luar.txt': 'x'})), /tidak aman/);
  await assert.rejects(bacaZip(buatZip({'a.txt': 'x'}, {tanda: 1})), /sandi/);
  await assert.rejects(bacaZip(teks('bukan zip sama sekali, sungguh')), /tidak valid/);
});

test('VRM dan FBX diperiksa dari isinya, bukan dari nama berkas', () => {
  assert.equal(periksaVrm(buatVrm({VRMC_vrm: {meta: {name: 'Sari'}}})), 'Sari');
  assert.equal(periksaVrm(buatVrm({VRM: {meta: {title: 'Lama'}}})), 'Lama');
  assert.throws(() => periksaVrm(buatVrm({})), /bukan VRM/);
  assert.throws(() => periksaVrm(teks('x'.repeat(40))), /tidak valid/);
  periksaFbx(fbx(7400));
  assert.throws(() => periksaFbx(fbx(6100)), /versi lama/);
  assert.throws(() => periksaFbx(teks('bukan fbx')), /tidak valid/);
});

test('unggahan 3D: ZIP memilih VRM lebih dulu, FBX membawa tekstur, arsip lain ditolak jelas', async () => {
  const vrm = buatVrm({VRMC_vrm: {meta: {name: 'Sari'}}});
  const a = await siapkanKarakter([new File([buatZip({'m/x.fbx': fbx(7400), 'm/y.vrm': vrm})], 'k.zip')], '3d');
  assert.equal(a.format, 'vrm'); assert.equal(a.nama, 'Sari'); assert.deepEqual(Object.keys(a.berkas), ['m/y.vrm']);
  const b = await siapkanKarakter([new File([buatZip({'s/kecil.fbx': fbx(7400), 's/badan.fbx': fbx(7400, 900), 't/baju.png': 'p', 'baca.txt': 'x'})], 'k.zip')], '3d');
  assert.equal(b.format, 'fbx'); assert.equal(b.utama, 's/badan.fbx');
  assert.deepEqual(Object.keys(b.berkas).sort(), ['s/badan.fbx', 't/baju.png']);
  await assert.rejects(siapkanKarakter([new File(['x'], 'a.rar')], '3d'), /RAR/);
  await assert.rejects(siapkanKarakter([new File([buatZip({'a.png': 'x'})], 'k.zip')], '3d'), /Tidak ada berkas \.vrm atau \.fbx/);
});

test('unggahan Live2D: rujukan dirapikan, Cubism 2 dan tekstur hilang diberi pesan', () => {
  const model = {Version: 3, FileReferences: {Moc: 'Tokoh.moc3', Textures: ['Tex 4096/T_00.png'], Motions: {Idle: [{File: 'motion/a.motion3.json', Sound: 'a.wav'}, {File: 'hilang.motion3.json'}]}}};
  const isi = new Map([['p/tokoh.model3.json', teks(JSON.stringify(model))], ['p/tokoh.moc3', teks('m')], ['p/tex 4096/t_00.png', teks('t')], ['p/motion/a.motion3.json', teks('{}')]]);
  const r = rapikanLive2d(isi);
  const j = JSON.parse(new TextDecoder().decode(r.berkas.get(r.utama)));
  assert.equal(r.nama, 'tokoh');
  assert.equal(j.FileReferences.Motions.Idle.length, 1);
  assert.equal(j.FileReferences.Motions.Idle[0].Sound, undefined);
  for (const n of [j.FileReferences.Moc, ...j.FileReferences.Textures, j.FileReferences.Motions.Idle[0].File]) assert.ok(r.berkas.has(n), n);
  assert.throws(() => rapikanLive2d(new Map([['a.model.json', teks('{}')], ['a.moc', teks('')]])), /Cubism 2/);
  isi.delete('p/tex 4096/t_00.png');
  assert.throws(() => rapikanLive2d(isi), /Tekstur Live2D tidak ditemukan/);
});

test('nama tulang dari berbagai aplikasi dipetakan ke humanoid', () => {
  const kasus = {
    mixamo: ['mixamorigHips', 'mixamorigSpine', 'mixamorigSpine1', 'mixamorigSpine2', 'mixamorigNeck', 'mixamorigHead', ...['Left', 'Right'].flatMap(s => ['Shoulder', 'Arm', 'ForeArm', 'Hand', 'UpLeg', 'Leg', 'Foot'].map(n => 'mixamorig' + s + n))],
    biped: ['Bip001 Pelvis', 'Bip001 Spine', 'Bip001 Neck', 'Bip001 Head', ...['L', 'R'].flatMap(s => ['Clavicle', 'UpperArm', 'Forearm', 'Hand', 'Thigh', 'Calf', 'Foot'].map(n => `Bip001 ${s} ${n}`))],
    unreal: ['pelvis', 'spine_01', 'spine_02', 'neck_01', 'head', ...['l', 'r'].flatMap(s => ['clavicle', 'upperarm', 'lowerarm', 'hand', 'thigh', 'calf', 'foot'].map(n => `${n}_${s}`))],
    blender: ['hips', 'spine', 'chest', 'neck', 'head', ...['L', 'R'].flatMap(s => ['shoulder', 'upper_arm', 'forearm', 'hand', 'thigh', 'shin', 'foot'].map(n => `${n}.${s}`))],
  };
  for (const [nama, daftar] of Object.entries(kasus)) {
    const p = petaTulang(daftar.map((n, kedalaman) => ({nama: n, kedalaman})));
    assert.ok(cukupHumanoid(p), nama + ' ' + JSON.stringify(p));
    assert.equal(new Set(Object.values(p)).size, Object.keys(p).length, nama + ': satu tulang tidak dipakai dua kali');
    for (const s of ['left', 'right']) for (const n of ['UpperLeg', 'LowerLeg', 'Foot', 'Shoulder']) assert.ok(p[s + n] !== undefined, nama + ' ' + s + n);
    assert.equal(bacaNamaTulang(daftar[p.leftHand]).sisi, 'left');
  }
  assert.equal(cukupHumanoid(petaTulang([{nama: 'Bone001'}, {nama: 'roda'}])), false);
  assert.equal(ekspresiMorph('Eye_WinkA'), 'blink');
  assert.equal(ekspresiMorph('Mouth_A01'), 'aa');
  assert.equal(ekspresiMorph('Mouth_Default'), null);
});

test('kamera dan sentuhan Live2D unggahan mengikuti kotak karakternya', () => {
  const kotak = {x: 400, y: 100, lebar: 800, tinggi: 2400}, W = 1600, H = 2600, w = 600, h = 700;
  const k = kameraKarakter(w, h, W, H, kotak);
  const y = ny => k.cy + (kotak.y + ny * kotak.tinggi - H / 2) * k.s;
  assert.ok(y(0) > 0 && y(0) < h * .15, 'puncak kepala terlihat');
  assert.equal(kenaKarakter(w / 2, y(.05), w, h, W, H, kotak).zona, 'kepala');
  assert.equal(kenaKarakter(w / 2, y(.18), w, h, W, H, kotak).zona, 'wajah');
  assert.equal(kenaKarakter(2, 2, w, h, W, H, kotak), null);
});

test('Kaomoji punya banyak bentuk dan Chibi punya pose tambahan yang sah', () => {
  assert.equal(Object.keys(PILIHAN_KAOMOJI.bentuk.opsi).length, 16);
  for (const [k, v] of Object.entries(BAWAAN_KAOMOJI)) assert.ok(v in PILIHAN_KAOMOJI[k].opsi, k);
  const pose = Object.keys(POSE_KHUSUS);
  assert.ok(pose.length >= 20);
  for (const p of pose) assert.match(p, /^x_[a-z]{2,16}$/, 'nama pose diterima mode mini');
});

test('Setup mengunduh pustaka FBX dan karakter tidak pernah dikirim keluar', () => {
  const setup = baca('Setup.ps1');
  for (const f of ['FBXLoader.js', 'fflate.module.js', 'NURBSCurve.js', 'NURBSUtils.js']) assert.ok(setup.includes(f), f);
  for (const f of ['karakter.js', 'fbx3d.js']) assert.doesNotMatch(baca(f), /fetch\(|XMLHttpRequest|\/api\/|sendBeacon|WebSocket/, f);
});
