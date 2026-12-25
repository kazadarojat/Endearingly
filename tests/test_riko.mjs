import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import * as tts from '../tts-luar.js';
import * as sttLuar from '../stt-luar.js';
import vm from 'node:vm';

const baca = nama => readFileSync(new URL('../' + nama, import.meta.url), 'utf8');

function wavPalsu(samples = 160, spoof = true) {
  const buf = new ArrayBuffer(44 + samples * 2);
  const v = new DataView(buf);
  const tulis = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  tulis(0, 'RIFF'); v.setUint32(4, spoof ? 0xFFFFFFFF : 36 + samples * 2, true); tulis(8, 'WAVEfmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  tulis(36, 'data'); v.setUint32(40, spoof ? 100000000 : samples * 2, true);
  for (let i = 0; i < samples; i++) v.setInt16(44 + i * 2, i - 80, true);
  return new Uint8Array(buf);
}

test('riiko TTS settings sanitize engine, loopback URL and keys', () => {
  const gudang = new Map();
  const ls = {getItem: k => gudang.get(k) ?? null, setItem: (k, v) => gudang.set(k, String(v))};
  assert.equal(tts.muat(ls).mesin, 'supertonic');
  const bersih = tts.bersihkan({
    mesin: 'fish',
    sovits: {url: 'https://evil.example/tts', refAudio: ' C:\\suara\\ref.wav ', promptText: ' halo ', textLang: 'xx', promptLang: 'en'},
    fish: {kunci: 'fk-rahasia-123', voiceId: 'v1', model: ''},
  });
  assert.equal(bersih.mesin, 'fish');
  assert.equal(bersih.sovits.url, tts.URL_SOVITS, 'URL non-loopback ditolak');
  assert.equal(bersih.sovits.refAudio, 'C:\\suara\\ref.wav');
  assert.equal(bersih.sovits.promptText, 'halo');
  assert.equal(bersih.sovits.textLang, 'auto');
  assert.equal(bersih.sovits.promptLang, 'en');
  assert.equal(bersih.fish.model, 's2.1-pro');
  const simpan = tts.simpan({mesin: 'tidak-ada', fish: {kunci: 'fk-rahasia-123'}}, ls);
  assert.equal(simpan.mesin, 'supertonic');
  assert.equal(tts.muat(ls).fish.kunci, 'fk-rahasia-123');
  assert.equal(tts.urlLoopback('http://localhost:9880/tts'), 'http://localhost:9880/tts');
  assert.equal(tts.urlLoopback('http://127.0.0.1:9880/tts'), 'http://127.0.0.1:9880/tts');
  assert.equal(tts.urlLoopback('http://user:pass@localhost:9880/tts'), null);
  assert.equal(tts.urlLoopback('ftp://localhost/tts'), null);
  assert.equal(tts.urlLoopback('http://192.168.1.5:9880/tts'), null);
  gudang.set(tts.KUNCI, '{rusak');
  assert.equal(tts.muat(ls).mesin, 'supertonic');
});

test('riiko TTS readiness gives actionable reasons', () => {
  assert.equal(tts.siapPakai({mesin: 'supertonic'}).siap, true);
  assert.match(tts.siapPakai({mesin: 'sovits', sovits: {}}).alasan, /Path audio referensi/);
  assert.equal(tts.siapPakai({mesin: 'sovits', sovits: {url: 'http://127.0.0.1:9880/tts', refAudio: 'C:\\ref.wav'}}).siap, true);
  assert.match(tts.siapPakai({mesin: 'fish', fish: {kunci: '', voiceId: 'v'}}).alasan, /Kunci API Fish/);
  assert.match(tts.siapPakai({mesin: 'fish', fish: {kunci: 'k', voiceId: ''}}).alasan, /Voice ID/);
  assert.match(tts.siapPakai({mesin: 'fish', fish: {kunci: 'k', voiceId: 'v'}}, {cloudTeks: false}).alasan, /Kirim teks ke cloud/);
  assert.equal(tts.siapPakai({mesin: 'fish', fish: {kunci: 'k', voiceId: 'v'}}).siap, true);
});

test('riiko TTS repairs Fish-style WAV headers so browsers can finish playback', () => {
  const palsu = wavPalsu(160, true);
  const benar = tts.perbaikiWav(palsu.buffer);
  assert.ok(benar instanceof Uint8Array);
  assert.equal(benar.length, 44 + 160 * 2);
  const v = new DataView(benar.buffer, benar.byteOffset, benar.byteLength);
  assert.equal(v.getUint32(4, true), benar.length - 8, 'ukuran RIFF dihitung ulang');
  assert.equal(v.getUint32(40, true), 160 * 2, 'ukuran data dihitung ulang');
  assert.deepEqual([...benar.slice(44, 52)], [...palsu.slice(44, 52)], 'sampel PCM tidak berubah');
  const normal = wavPalsu(40, false);
  assert.deepEqual([...tts.perbaikiWav(normal.buffer)], [...normal]);
  assert.equal(tts.perbaikiWav(new TextEncoder().encode('bukan wav sama sekali').buffer), null);
  assert.equal(tts.perbaikiWav(new ArrayBuffer(10)), null);
});

test('riiko TTS synthesizes via local /api/tts and never logs or leaks the Fish key', async () => {
  const panggilan = [];
  const fetchPalsu = async (url, opsi) => {
    panggilan.push({url, opsi});
    return new Response(wavPalsu(80, true), {status: 200, headers: {'Content-Type': 'audio/wav'}});
  };
  const cfg = tts.bersihkan({mesin: 'sovits', sovits: {url: 'http://127.0.0.1:9880/tts', refAudio: 'C:\\ref.wav', promptText: 'halo', textLang: 'id', promptLang: 'id'}});
  const hasil = await tts.sintesis(cfg, 'Halo Ringly', {fetchImpl: fetchPalsu});
  assert.equal(hasil.mesin, 'sovits');
  assert.equal(hasil.rate, 1);
  assert.equal(await hasil.blob.arrayBuffer().then(b => b.byteLength), 44 + 80 * 2);
  assert.equal(panggilan.length, 1);
  assert.equal(panggilan[0].url, '/api/tts');
  assert.equal(panggilan[0].opsi.method, 'POST');
  assert.equal(panggilan[0].opsi.headers['X-Ringly-Local'], '1');
  const body = JSON.parse(panggilan[0].opsi.body);
  assert.deepEqual(body, {mesin: 'sovits', url: 'http://127.0.0.1:9880/tts', text: 'Halo Ringly',
    text_lang: 'id', ref_audio_path: 'C:\\ref.wav', prompt_text: 'halo', prompt_lang: 'id'});

  const kunci = 'fk-rahasia-sekali-999';
  const cfgFish = tts.bersihkan({mesin: 'fish', fish: {kunci, voiceId: 'v1', model: 's2.1-pro'}});
  const panggilanIkan = [];
  const hasilIkan = await tts.sintesis(cfgFish, 'Hai dari awan', {fetchImpl: async (url, opsi) => {
    panggilanIkan.push(JSON.parse(opsi.body));
    return new Response(wavPalsu(20, false), {status: 200});
  }});
  assert.equal(hasilIkan.mesin, 'fish');
  assert.equal(panggilanIkan[0].kunci, kunci);
  assert.equal(panggilanIkan[0].voiceId, 'v1');
  assert.equal(panggilanIkan[0].model, 's2.1-pro');

  await assert.rejects(tts.sintesis(cfgFish, 'Hai', {cloudTeks: false, fetchImpl: fetchPalsu}), /Kirim teks ke cloud/);
  await assert.rejects(tts.sintesis(cfgFish, 'Hai', {fetchImpl: async () => new Response('kunci salah ' + kunci, {status: 401})}),
    e => !e.message.includes(kunci) && e.message.includes('[kunci disembunyikan]') && e.message.includes('(401)'));
  await assert.rejects(tts.sintesis(cfg, 'Hai', {fetchImpl: async () => new Response('nope', {status: 502})}), /GPT-SoVITS gagal \(502\)/);
  await assert.rejects(tts.sintesis(cfg, 'Hai', {fetchImpl: async () => new Response(new TextEncoder().encode('bukan wav'), {status: 200})}), /bukan WAV/);
  await assert.rejects(tts.sintesis(tts.bersihkan({mesin: 'sovits', sovits: {refAudio: 'x'}}), '   ', {fetchImpl: fetchPalsu}), /Teks kosong/);
  await assert.rejects(tts.sintesis({mesin: 'supertonic'}, 'Hai', {fetchImpl: fetchPalsu}), /Supertonic diputar/);
  await assert.rejects(tts.sintesis(cfg, 'Hai', {fetchImpl: async () => { throw new TypeError('offline'); }}), /server\.ps1/i);
});

test('riiko TTS preflight checks GPT-SoVITS through the loopback proxy', async () => {
  let urlDiminta = '';
  const ok = await tts.cekSovits({mesin: 'sovits', sovits: {url: 'http://localhost:9880/tts'}}, {
    fetchImpl: async (url, opsi) => { urlDiminta = url; assert.equal(opsi.headers['X-Ringly-Local'], '1'); return new Response(JSON.stringify({ok: true, status: 404})); },
  });
  assert.equal(ok.ok, true);
  assert.match(urlDiminta, /^\/api\/tts\?cek=sovits&url=http%3A%2F%2Flocalhost%3A9880%2Ftts$/);
  const gagal = await tts.cekSovits({mesin: 'sovits'}, {
    fetchImpl: async () => new Response(JSON.stringify({ok: false, alasan: 'GPT-SoVITS belum menjawab.'})),
  });
  assert.equal(gagal.ok, false);
  assert.match(gagal.alasan, /belum menjawab/);
});

test('riiko STT settings sanitize engine, model, language and keys', () => {
  const gudang = new Map();
  const ls = {getItem: k => gudang.get(k) ?? null, setItem: (k, v) => gudang.set(k, String(v))};
  assert.equal(sttLuar.muat(ls).mesin, 'lokal');
  const bersih = sttLuar.bersihkan({mesin: 'groq', groq: {kunci: '  gsk-rahasia  ', model: '  ', bahasa: 'ID'}});
  assert.equal(bersih.mesin, 'groq');
  assert.equal(bersih.groq.kunci, 'gsk-rahasia');
  assert.equal(bersih.groq.model, sttLuar.BAWAAN.groq.model);
  assert.equal(bersih.groq.bahasa, 'id');
  assert.equal(sttLuar.bersihkan({mesin: 'lain', groq: {bahasa: 'bukan kode!'}}).mesin, 'lokal');
  assert.equal(sttLuar.bersihkan({groq: {bahasa: 'bukan kode!'}}).groq.bahasa, 'id');
  const simpan = sttLuar.simpan({mesin: 'groq', groq: {kunci: 'gsk-rahasia', bahasa: 'en-US'}}, ls);
  assert.equal(simpan.mesin, 'groq');
  assert.equal(sttLuar.muat(ls).groq.bahasa, 'en-us');
  gudang.set(sttLuar.KUNCI, '{rusak');
  assert.equal(sttLuar.muat(ls).mesin, 'lokal');
});

test('riiko STT readiness requires explicit mic and cloud permissions before Groq', () => {
  assert.equal(sttLuar.siapPakai({mesin: 'lokal'}).siap, true);
  const cfg = sttLuar.bersihkan({mesin: 'groq', groq: {kunci: 'gsk-1'}});
  assert.match(sttLuar.siapPakai({mesin: 'groq', groq: {kunci: ''}}).alasan, /Kunci API Groq/);
  assert.match(sttLuar.siapPakai(cfg, {bolehAmbil: false}).alasan, /Ambil mikrofon/);
  const cloudMati = sttLuar.siapPakai(cfg, {bolehCloud: false});
  assert.equal(cloudMati.siap, false);
  assert.match(cloudMati.alasan, /Kirim teks ke cloud/);
  assert.match(cloudMati.alasan, /Kirim audio mikrofon ke cloud \(STT Groq\)/);
  assert.equal(sttLuar.siapPakai(cfg).siap, true);
  assert.equal(sttLuar.aktif(cfg), true);
  assert.equal(sttLuar.aktif(cfg, {bolehCloud: false}), false);
  assert.equal(sttLuar.aktif({mesin: 'lokal'}), false);
});

test('riiko STT sends Groq Whisper audio only when ready and redacts its key', async () => {
  const samples = new Float32Array([0.1, -0.2, 0.3]);
  const key = 'gsk-rahasia-sekali-777';
  const cfg = sttLuar.bersihkan({mesin: 'groq', groq: {kunci: key, model: 'whisper-large-v3-turbo', bahasa: 'id'}});
  let panggilan = null;
  const hasil = await sttLuar.transkripsi(samples, cfg, {fetchImpl: async (url, opsi) => {
    panggilan = {url, opsi};
    return new Response(JSON.stringify({text: '  Halo   dari \n Groq  '}), {status: 200});
  }});
  assert.equal(hasil, 'Halo dari Groq');
  assert.equal(panggilan.url, sttLuar.URL_GROQ);
  assert.equal(panggilan.opsi.method, 'POST');
  assert.equal(panggilan.opsi.headers.Authorization, 'Bearer ' + key);
  assert.ok(panggilan.opsi.body instanceof FormData);
  assert.equal(panggilan.opsi.body.get('model'), 'whisper-large-v3-turbo');
  assert.equal(panggilan.opsi.body.get('language'), 'id');
  const file = panggilan.opsi.body.get('file');
  assert.equal(file.type, 'audio/wav');
  const bytes = new Uint8Array(await file.arrayBuffer());
  assert.equal(String.fromCharCode(...bytes.slice(0, 4)), 'RIFF');
  assert.equal(bytes.length, 44 + samples.length * 2);

  let dipanggil = false;
  await assert.rejects(sttLuar.transkripsi(samples, cfg, {bolehCloud: false, fetchImpl: async () => { dipanggil = true; }}), /Kirim teks ke cloud/);
  await assert.rejects(sttLuar.transkripsi(samples, cfg, {bolehAmbil: false, fetchImpl: async () => { dipanggil = true; }}), /Ambil mikrofon/);
  assert.equal(dipanggil, false, 'permintaan tidak dikirim sebelum izin lengkap');
  await assert.rejects(sttLuar.transkripsi(samples, {mesin: 'lokal'}, {fetchImpl: async () => { dipanggil = true; }}), /bukan Groq/);
  await assert.rejects(sttLuar.transkripsi(samples, cfg, {fetchImpl: async () => new Response('ditolak ' + key, {status: 401})}),
    e => !e.message.includes(key) && e.message.includes('[kunci disembunyikan]') && e.message.includes('(401)'));
  await assert.rejects(sttLuar.transkripsi(samples, cfg, {fetchImpl: async () => { throw new TypeError('jaringan ' + key); }}),
    e => !e.message.includes(key) && e.message.includes('[kunci disembunyikan]') && /tidak bisa dihubungi/.test(e.message));
  const src = baca('stt-luar.js');
  assert.ok(!src.includes('console.'), 'adaptor STT tidak mencetak log/kunci');
});

test('riiko parity UI wires push-to-talk, Groq STT and the readiness check safely', () => {
  const html = baca('index.html');
  assert.match(html, /<button id="ptt"[^>]*aria-pressed="false"[^>]*>Tahan untuk bicara<\/button>/);
  assert.match(html, /id="panelstt"/);
  assert.match(html, /id="groqkunci"[^>]*type="password"/);
  assert.match(html, /id="periksasekarang"/);
  assert.match(html, /import\('\/stt-luar\.js'\)/);
  assert.match(html, /mulaiPTT/);
  assert.match(html, /selesaiPTT/);
  assert.match(html, /if \(mikrofon\.pastikanSiap\) \{[\s\S]*await mikrofon\.pastikanSiap\(\);[\s\S]*mikrofon\.mulaiPTT\(\)/);
  assert.match(html, /addEventListener\?\.\('pointerdown'/);
  assert.match(html, /addEventListener\?\.\('keydown'/);
  assert.match(html, /periksaKesiapan/);
  const awal = html.indexOf('function tampilHasilPeriksa(');
  const akhir = html.indexOf("$('periksasekarang').onclick = periksaKesiapan;", awal);
  assert.ok(awal > 0 && akhir > awal);
  const potong = html.slice(awal, akhir);
  assert.ok(!potong.includes('innerHTML'), 'hasil pemeriksaan dibuat lewat DOM API, bukan innerHTML');
  assert.match(potong, /otak\.siap/);
  assert.match(potong, /findModel/);
  assert.match(potong, /siapPakai/);
  assert.match(potong, /cekSovits/);
  assert.match(potong, /Qwen3-ASR/);
  const dok = {daftar: {children: [], replaceChildren(...isi) { this.children = isi; }}, status: {textContent: '', className: ''}};
  const el = id => id === 'periksadaftar' ? dok.daftar : id === 'periksastatus' ? dok.status : null;
  const sandbox = {
    $: el,
    document: {createElement: () => ({className: '', textContent: '', children: [], append(...isi) { this.children.push(...isi); }})},
  };
  const context = vm.createContext(sandbox);
  vm.runInContext(potong, context);
  vm.runInContext(`tampilHasilPeriksa([
    {status: 'ok', judul: 'Otak', detail: 'siap'},
    {status: 'gagal', judul: '<b>Suara</b>', detail: '<img src=x onerror=alert(1)>'},
  ])`, context);
  assert.equal(dok.daftar.children.length, 2);
  assert.equal(dok.daftar.children[0].className, 'ok');
  assert.equal(dok.daftar.children[1].className, 'gagal');
  assert.equal(dok.daftar.children[1].children[0].textContent, '<b>Suara</b>: ');
  assert.equal(dok.daftar.children[1].children[1].textContent, '<img src=x onerror=alert(1)>');
  assert.match(dok.status.textContent, /1 masalah perlu diperbaiki/);
  assert.equal(dok.status.className, 'gagal');
});

test('riiko TTS proxy is guarded in server.ps1', () => {
  const server = baca('server.ps1');
  assert.match(server, /if \(\$path -eq '\/api\/tts'\)/);
  assert.match(server, /Baca-UriLoopback/);
  assert.match(server, /X-Ringly-Local/);
  assert.match(server, /api\.fish\.audio\/v1\/tts/);
  assert.match(server, /ContentLength64 -gt 32KB/);
  assert.ok(server.includes("if ($u.UserInfo) { return $null }"), 'URL dengan kredensial ditolak');
  const mulai = server.indexOf("if ($path -eq '/api/tts')");
  const akhir = server.indexOf("if ($path -eq '/stat')", mulai);
  const blok = server.slice(mulai, akhir);
  assert.ok(!blok.includes('Write-Host'), 'proxy tidak mencetak permintaan atau kunci');
  assert.ok(!blok.includes('Authorization') || blok.includes("'Bearer ' + $kunci"), 'header Authorization hanya dibentuk untuk Fish');
  assert.ok(blok.includes("error = 'Fish Audio tidak bisa dihubungi.'") && !blok.includes('$_.Exception.Message'), 'galat Fish tidak membocorkan detail/kunci');
});
