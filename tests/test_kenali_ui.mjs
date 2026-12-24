import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
function section(start, end) {
  const from = html.indexOf(start), to = html.indexOf(end, from);
  assert.ok(from >= 0 && to > from, 'UI section must exist: ' + start);
  return html.slice(from, to);
}

test('gesture preview buttons expose every visual pose and reset automatically', () => {
  const panel = section('<details id="panelekspresi">', '</details>');
  assert.match(panel, /<div id="ekspresi"><\/div>/);
  assert.match(panel, /<p>Pose tubuh<\/p>/);
  assert.match(panel, /<div id="gestur" role="group" aria-label="Coba pose tubuh"><\/div>/);
  assert.match(html, /siapTampilan = import\('\/tampilan\.js'\)\.then\(m => \{ modulTampilan = m; isiGestur\(\); return m; \}\)/);
  assert.match(html, /S\.previewGestur \|\| gesturWajah\(status, name\)/);
  assert.match(html, /b\.onclick = \(\) => \{ S\.preview = nama; S\.previewGestur = null;/);

  const wadah = {children: [], append(b) { this.children.push(b); }};
  const timers = [];
  const tombol = [];
  const sandbox = {
    S: {preview: null, previewGestur: null},
    modulTampilan: {
      GESTUR_VISUAL: ['diam', 'dengar', 'pikir', 'bicara', 'lambai', 'tepuk', 'hormat', 'tunduk',
        'doa', 'tunjuk', 'hati', 'buka', 'tari', 'tutupmuka', 'mohon'],
    },
    $: id => id === 'gestur' ? wadah : {},
    document: {
      createElement() {
        const b = {attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }};
        tombol.push(b);
        return b;
      },
    },
    setTimeout(fn) { timers.push(fn); return timers.length; },
    clearTimeout() {},
  };
  vm.runInNewContext(section('function isiGestur(){', 'function setEmo'), sandbox);
  vm.runInContext('isiGestur()', sandbox);
  assert.equal(wadah.children.length, 15);
  assert.equal(wadah.children.find(b => b.textContent === 'menari'), tombol[12]);
  assert.equal(wadah.children.find(b => b.textContent === 'berdoa'), tombol[8]);
  assert.equal(wadah.children.find(b => b.textContent === 'tutup muka'), tombol[13]);
  const tari = wadah.children.find(b => b.textContent === 'menari');
  tari.onclick();
  assert.equal(sandbox.S.previewGestur, 'tari');
  assert.equal(sandbox.S.preview, null);
  assert.equal(tari.attrs['aria-pressed'], 'true');
  assert.ok(wadah.children.filter(b => b !== tari).every(b => b.attrs['aria-pressed'] === 'false'));
  assert.equal(typeof timers.at(-1), 'function');
  timers.at(-1)();
  assert.equal(sandbox.S.previewGestur, null);
  assert.equal(tari.attrs['aria-pressed'], 'false');
});

test('registration hint explains readiness without exposing face embeddings', () => {
  const el = {textContent: ''};
  let izin = {kamera: false, kenali: false};
  let potret = {ok: false, alasan: 'Belum ada wajah yang bisa didaftarkan.'};
  const sandbox = {
    $: id => id === 'kenalsiap' ? el : {},
    kebijakan: {},
    boleh: k => izin[k] !== false,
    kamera: {aktif: false, potret: () => potret},
  };
  vm.runInNewContext(section("let siapKenalanTeks = '';", 'function tampilKenalan'), sandbox);
  const perbarui = () => vm.runInContext('perbaruiSiapKenalan()', sandbox);

  perbarui();
  assert.match(el.textContent, /Nyalakan kamera/);

  izin = {kamera: true, kenali: false};
  sandbox.kamera.aktif = true;
  perbarui();
  assert.match(el.textContent, /Aktifkan izin "Kenali orang di kamera"/);

  izin = {kamera: true, kenali: true};
  potret = {ok: false, alasan: 'Terlalu banyak orang; hadapkan satu wajah saja.'};
  perbarui();
  assert.match(el.textContent, /Terlalu banyak orang/);

  const embedding = Array.from({length: 1024}, (_, i) => (i + 0.123456));
  potret = {ok: true, embedding};
  perbarui();
  assert.match(el.textContent, /Wajah siap didaftarkan/);
  assert.doesNotMatch(el.textContent, /0\.123456|123456/);
  assert.ok(!el.textContent.includes(String(embedding[0])));

  izin = {kamera: false, kenali: true};
  perbarui();
  assert.match(el.textContent, /Nyalakan kamera/);
});

test('camera recognition greets a registered person cautiously, only after sustained evidence and throttled', () => {
  let now = 1_000_000;
  const spoken = [], notes = [];
  const sandbox = {
    S: {awake: true, talking: false, busy: false, lastSeen: now, face: null, happyUntil: 0},
    video: {videoWidth: 640, videoHeight: 480},
    pendamping: null,
    pengaturanProaktif: {},
    agent: {bolehProaktif: () => true},
    ingatan: {keadaan: () => ({izin: {proaktif: true}}), aktivitas: () => Promise.resolve()},
    document: {hidden: false, activeElement: null},
    $: () => ({value: ''}),
    note: t => notes.push(t),
    speak: t => spoken.push(t),
    tawaranProaktifDitolak: new Set(),
    tawaranProaktifAktif: null,
    Date: {now: () => now},
  };
  vm.createContext(sandbox);
  vm.runInContext(section('const sejak = {}, akhir = {}, lagi = {};', 'setInterval(() => {'), sandbox);
  const react = vm.runInContext('react', sandbox);
  const kotak = [100, 80, 200, 220];
  const lihat = dikenal => react({kotak, dikenal, gerak: [], benda: []});

  lihat(null);
  assert.equal(spoken.length, 0, 'wajah tak dikenal tidak memicu sapaan');

  now += 600;
  lihat({nama: 'Budi'});
  assert.equal(spoken.length, 0, 'butuh bukti yang bertahan, bukan satu bingkai');
  now += 800;
  lihat({nama: 'Budi'});
  assert.equal(spoken.length, 0, '0,8 detik belum cukup');
  now += 710;
  lihat({nama: 'Budi'});
  assert.equal(spoken.length, 1, 'sapaan muncul setelah pengenalan bertahan 1,5 detik');
  assert.match(spoken[0], /^Hai, Budi!/);
  assert.match(spoken[0], /Kayaknya kamu deh/);
  assert.match(notes.join(' '), /cocok lokal dengan Budi \(bisa salah\)/);
  assert.ok(sandbox.S.happyUntil > now, 'sapaan sedikit mencerahkan ekspresi');

  now += 30000;
  sandbox.S.lastSeen = now;
  lihat({nama: 'Budi'});
  assert.equal(spoken.length, 1, 'tidak mengulang sapaan dalam masa jeda');
  lihat(null);
  now += 1000;
  lihat({nama: 'Budi'});
  assert.equal(spoken.length, 1, 'jeda tetap berlaku setelah wajah sempat hilang');

  sandbox.S.talking = true;
  now += 700000;
  sandbox.S.lastSeen = now;
  lihat({nama: 'Budi'});
  assert.equal(spoken.length, 1, 'tidak menyapa saat Ringly sedang bicara');
  sandbox.S.talking = false;
  now += 1600;
  lihat({nama: 'Budi'});
  assert.equal(spoken.length, 2, 'setelah masa jeda dan tenang, sapaan boleh muncul lagi');
  assert.match(spoken[1], /Budi/);

  now += 800000;
  sandbox.S.lastSeen = now;
  lihat({nama: 'Sari'});
  assert.equal(spoken.length, 2);
  now += 1600;
  lihat({nama: 'Sari'});
  assert.equal(spoken.length, 3);
  assert.match(spoken[2], /Sari/);
});
