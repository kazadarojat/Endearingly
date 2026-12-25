import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as impor from '../impor-chat.js';
import * as bangun from '../bangun.js';
import * as otak from '../otak.js';

const baca = nama => readFileSync(new URL('../' + nama, import.meta.url), 'utf8');
const html = baca('index.html');
const encoder = new TextEncoder();

/* ---------- fixture ekspor ---------- */

function fixtureDeepseek() {
  return [
    {
      id: 'ds-1', title: 'Rencana kopi', inserted_at: 1700000000, updated_at: 1700000900, current_node: 'a',
      mapping: {
        root: {id: 'root', parent: null, message: {fragments: [{type: 'REQUEST', content: 'Halo, apa kabar?'}], inserted_at: 1700000001}},
        a: {id: 'a', parent: 'root', message: {fragments: [
          {type: 'THINK', content: 'Pikir dulu.'},
          {type: 'RESPONSE', content: 'Baik sekali!'},
        ], inserted_at: 1700000002}},
        b: {id: 'b', parent: 'root', message: {fragments: [{type: 'REQUEST', content: 'Cabang lama'}], inserted_at: 1700000003}},
      },
    },
    {
      id: 'ds-2', title: 'Kosong', inserted_at: 1700000100,
      mapping: {r: {id: 'r', parent: null, message: {fragments: [], inserted_at: 1700000100}}},
    },
  ];
}

function fixtureChatgpt() {
  const chat = (id, title, nodes, akhir, waktu, ekstra = {}) => ({
    id, title, create_time: waktu, update_time: waktu + 500, current_node: akhir,
    mapping: Object.fromEntries(nodes.map(n => [n.id, n])), ...ekstra,
  });
  const node = (id, parent, role, text, waktu, ekstra = {}) => ({
    id, parent,
    message: {author: {role}, content: {content_type: 'text', parts: [text]}, create_time: waktu, ...ekstra.message},
    ...(ekstra.recipient ? {recipient: ekstra.recipient} : {}),
  });
  return [
    chat('cg-1', 'Liburan', [
      {id: 'root', parent: null, message: null},
      node('m1', 'root', 'user', 'Ke mana?', 1700000001),
      node('hidden', 'm1', 'assistant', 'rahasia', 1700000000, {message: {metadata: {is_visually_hidden_from_conversation: true}}}),
      node('tool', 'm1', 'assistant', 'panggil alat', 1700000000, {recipient: 'browser'}),
      {id: 'pikir', parent: 'm1', message: {author: {role: 'assistant'}, content: {content_type: 'thoughts', thoughts: [{content: 'Cari tiket'}]}}},
      node('m2', 'pikir', 'assistant', 'Ke Bali', 1700000002),
      {id: 'm3', parent: 'm2', message: {author: {role: 'user'}, content: {content_type: 'multimodal_text', parts: ['Berapa hari?', {text: 'lampiran'}]}, create_time: 1700000003}},
      node('m5', 'm3', 'assistant', 'Tiga hari.', 1700000004),
      node('cabang', 'm2', 'user', 'Cabang lain', 1700000004),
    ], 'm5', 1700000000, {gizmo_id: 'g-p-proyek', gizmo_type: 'snorlax'}),
    chat('cg-2', 'Gabung', [
      {id: 'r', parent: null, message: null},
      node('n1', 'r', 'user', 'Satu', 1700001001),
      node('n2', 'n1', 'assistant', 'Dua', 1700001002),
      node('n3', 'n2', 'assistant', 'Tiga', 1700001003),
    ], 'n3', 1700001000, {gizmo_id: 'g-abc', gizmo_type: 'gpt'}),
  ];
}

function fixtureClaude() {
  return [
    {path: 'conversations.json', teks: JSON.stringify([{
      uuid: 'cl-1', name: 'Belajar', created_at: '2025-01-02T03:04:05.000Z', updated_at: '2025-01-02T04:00:00.000Z',
      chat_messages: [
        {sender: 'human', text: 'Halo', created_at: '2025-01-02T03:04:06.000Z', content: [{type: 'text', text: 'Halo'}]},
        {sender: 'assistant', text: 'Hai juga', created_at: '2025-01-02T03:04:07.000Z', content: [
          {type: 'thinking', thinking: 'Pikir.'},
          {type: 'text', text: 'Hai juga'},
        ]},
        {sender: 'system', text: 'abaikan', content: [{type: 'text', text: 'Sistem'}]},
      ],
    }])},
    {path: 'projects.json', teks: JSON.stringify([
      {uuid: 'p1', name: 'Proyek A', prompt_template: 'Selalu ringkas', is_starter_project: false},
      {uuid: 'starter', name: 'Starter', prompt_template: 'x', is_starter_project: true},
      {bukan: 'proyek'},
    ])},
    {path: 'projects/p2.json', teks: JSON.stringify({uuid: 'p2', name: 'Proyek B', prompt_template: 'Gaya B'})},
    {path: 'memories.json', teks: JSON.stringify({
      conversations_memory: 'Pengguna suka kopi.\n- Suka senja',
      project_memories: {p1: 'Proyek A bahas Rust'},
    })},
  ];
}

function fixtureGrok() {
  return {
    projects: [{project_id: 'gp1', name: 'Proyek Grok', custom_instructions: 'Jawab singkat'}],
    workspaces: [{workspace_id: 'gw1', name: 'Ruang'}],
    conversations: [
      {
        conversation: {
          _id: 'g1', title: 'Rencana', project_id: 'gp1',
          create_time: {$date: '2025-02-01T10:00:00.000Z'}, modify_time: {$date: '2025-02-01T11:00:00.000Z'},
        },
        responses: [
          {response: {_id: 'r1', parent_response_id: null, sender: 'human', message: 'Halo', create_time: {$date: '2025-02-01T10:00:01.000Z'}}},
          {response: {_id: 'r2', parent_response_id: 'r1', sender: 'assistant', message: 'Hai', thinking_trace: 'Pikir grok', create_time: {$date: '2025-02-01T10:00:02.000Z'}}},
          {response: {_id: 'r2b', parent_response_id: 'r1', sender: 'assistant', message: 'Dihapus', soft_deleted: true, create_time: {$date: '2025-02-01T10:00:09.000Z'}}},
          {response: {_id: 'r3', parent_response_id: 'r2', sender: 'human', message: 'Cabang lama', create_time: {$date: '2025-02-01T10:00:03.000Z'}}},
          {response: {_id: 'r3b', parent_response_id: 'r2', sender: 'human', message: 'Cabang baru', create_time: {$date: '2025-02-01T10:00:08.000Z'}}},
          {response: {_id: 'r4', parent_response_id: 'r3b', sender: 'assistant', message: 'Jawaban lama', create_time: {$date: '2025-02-01T10:00:12.000Z'}}},
          {response: {_id: 'r5', parent_response_id: 'r3b', sender: 'assistant', message: 'Jawaban baru', create_time: {$date: '2025-02-01T10:00:20.000Z'}}},
        ],
      },
      {
        conversation: {_id: 'g2', title: 'Ruang', workspace_id: 'gw1', create_time: 1738400000, modify_time: 1738400100},
        responses: [{response: {_id: 'x1', sender: 'human', message: 'Tanya workspace', create_time: 1738400001}}],
      },
    ],
  };
}

function fixtureSillytavern() {
  return [
    {path: 'chats/chat.jsonl', teks: [
      JSON.stringify({user_name: 'Ayu', character_name: 'Rin', create_date: '2025-03-04@05h06m07s', chat_metadata: {title: 'Belajar malam'}}),
      JSON.stringify({name: 'Ayu', is_user: true, mes: 'Halo Rin', send_date: '2025-03-04@05h06m08s'}),
      JSON.stringify({name: 'Rin', is_user: false, mes: 'Halo juga', extra: {reasoning: 'Pikir ST'}, send_date: '2025-03-04@05h06m09s'}),
      JSON.stringify({name: 'Sistem', is_user: false, is_system: true, mes: 'Abaikan', send_date: '2025-03-04@05h06m10s'}),
    ].join('\n')},
    {path: 'chats/tanpa-header.jsonl', teks: JSON.stringify({name: 'Ayu', is_user: true, mes: 'Satu baris', send_date: 'March 4, 2025 6:05pm'}) + '\n'},
    {path: '__MACOSX/chats/._chat.jsonl', teks: '{"rusak":'},
    {path: 'chats/._abaikan.jsonl', teks: '{"rusak":'},
  ];
}

/* ---------- fixture ZIP minimal (stored dan deflate-raw) ---------- */

function crc32(u8) {
  let c = 0xffffffff;
  for (const b of u8) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}

async function buatZip(entries, {method = 0, flags = 0, namaPaksa} = {}) {
  const lokal = [], pusat = [];
  let offset = 0;
  for (const entry of entries) {
    const nama = encoder.encode(namaPaksa ?? entry.name);
    const data = encoder.encode(entry.teks ?? '');
    let comp = data;
    if (method === 8) {
      const stream = new Blob([data]).stream().pipeThrough(new CompressionStream('deflate-raw'));
      comp = new Uint8Array(await new Response(stream).arrayBuffer());
    }
    const crc = crc32(data);
    const local = new Uint8Array(30 + nama.length + comp.length);
    const dv = new DataView(local.buffer);
    dv.setUint32(0, 0x04034b50, true);
    dv.setUint16(4, 20, true);
    dv.setUint16(6, flags, true);
    dv.setUint16(8, method, true);
    dv.setUint32(14, crc, true);
    dv.setUint32(18, comp.length, true);
    dv.setUint32(22, data.length, true);
    dv.setUint16(26, nama.length, true);
    local.set(nama, 30);
    local.set(comp, 30 + nama.length);
    lokal.push(local);
    const central = new Uint8Array(46 + nama.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, flags, true);
    cv.setUint16(10, method, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, comp.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nama.length, true);
    cv.setUint32(42, offset, true);
    central.set(nama, 46);
    pusat.push(central);
    offset += local.length;
  }
  const ukuranPusat = pusat.reduce((n, p) => n + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, ukuranPusat, true);
  ev.setUint32(16, offset, true);
  const total = new Uint8Array(offset + ukuranPusat + 22);
  let posisi = 0;
  for (const bagian of [...lokal, ...pusat, eocd]) {
    total.set(bagian, posisi);
    posisi += bagian.length;
  }
  return total;
}

/* ---------- impor ekspor ---------- */

test('impor AIRI: peta sumber dan label tersedia', () => {
  assert.deepEqual([...impor.SUMBER], ['chatgpt', 'claude', 'deepseek', 'grok', 'sillytavern']);
  assert.ok(Object.isFrozen(impor.SUMBER));
  assert.deepEqual({...impor.LABEL_SUMBER}, {chatgpt: 'ChatGPT', claude: 'Claude', deepseek: 'DeepSeek', grok: 'Grok', sillytavern: 'SillyTavern'});
});

test('impor AIRI: DeepSeek membaca cabang aktif, alasan, dan obrolan kosong', async () => {
  const hasil = await impor.bacaEkspor([{path: 'ekspor/conversations.json', teks: JSON.stringify(fixtureDeepseek())}]);
  assert.equal(hasil.source, 'deepseek');
  assert.equal(hasil.chats.length, 2);
  assert.equal(hasil.emptyChats, 1);
  assert.deepEqual(hasil.groups, []);
  const chat = hasil.chats[0];
  assert.equal(chat.id, 'ds-1');
  assert.equal(chat.title, 'Rencana kopi');
  assert.equal(chat.createdAt, 1700000000000);
  assert.equal(chat.updatedAt, 1700000900000);
  assert.deepEqual(chat.messages.map(m => [m.role, m.text]), [['user', 'Halo, apa kabar?'], ['assistant', 'Baik sekali!']]);
  assert.equal(chat.messages[1].reasoning, 'Pikir dulu.');
  assert.equal(JSON.stringify(chat.messages).includes('Cabang lama'), false);
  assert.deepEqual(hasil.chats[1].messages, []);
});

test('impor AIRI: ChatGPT memilih cabang, menyaring pesan tersembunyi/tool, dan mengelompokkan proyek', async () => {
  const hasil = await impor.bacaEkspor([{path: 'ekspor/conversations.json', teks: JSON.stringify(fixtureChatgpt())}]);
  assert.equal(hasil.source, 'chatgpt');
  assert.equal(hasil.chats.length, 2);
  const chat = hasil.chats[0];
  assert.equal(chat.title, 'Liburan');
  assert.equal(chat.groupId, 'g-p-proyek');
  assert.equal(chat.createdAt, 1700000000000);
  assert.equal(chat.updatedAt, 1700000500000);
  assert.deepEqual(chat.messages.map(m => [m.role, m.text]), [
    ['user', 'Ke mana?'],
    ['assistant', 'Ke Bali'],
    ['user', 'Berapa hari?\nlampiran'],
    ['assistant', 'Tiga hari.'],
  ]);
  assert.equal(chat.messages[1].reasoning, 'Cari tiket');
  assert.equal(chat.messages[1].createdAt, 1700000002000);
  assert.equal(JSON.stringify(chat.messages).includes('Cabang lain'), false);
  assert.equal(JSON.stringify(chat.messages).includes('rahasia'), false);
  assert.equal(JSON.stringify(chat.messages).includes('panggil alat'), false);

  const gabung = hasil.chats[1];
  assert.equal(gabung.groupId, 'g-abc');
  assert.deepEqual(gabung.messages.map(m => [m.role, m.text]), [['user', 'Satu'], ['assistant', 'Dua\nTiga']]);
  assert.deepEqual(hasil.groups, [
    {id: 'g-p-proyek', kind: 'project'},
    {id: 'g-abc', kind: 'gpt'},
  ]);
});

test('impor AIRI: Claude tidak direbut ChatGPT dan membaca proyek serta memori', async () => {
  const hasil = await impor.bacaEkspor(fixtureClaude());
  assert.equal(hasil.source, 'claude');
  assert.equal(hasil.chats.length, 1);
  assert.equal(hasil.chats[0].title, 'Belajar');
  assert.deepEqual(hasil.chats[0].messages.map(m => [m.role, m.text]), [['user', 'Halo'], ['assistant', 'Hai juga']]);
  assert.equal(hasil.chats[0].messages[1].reasoning, 'Pikir.');
  assert.equal(JSON.stringify(hasil.chats[0].messages).includes('Sistem'), false);
  assert.equal(hasil.memory, 'Pengguna suka kopi.\n- Suka senja');
  const p1 = hasil.groups.find(g => g.id === 'p1');
  const p2 = hasil.groups.find(g => g.id === 'p2');
  assert.deepEqual(hasil.groups.map(g => g.id), ['p1', 'p2']);
  assert.equal(p1.instructions, 'Selalu ringkas');
  assert.equal(p1.memory, 'Proyek A bahas Rust');
  assert.equal(p2.instructions, 'Gaya B');
  assert.equal(hasil.groups.some(g => g.id === 'starter'), false);
});

test('impor AIRI: Grok memilih daun terbaru, mengabaikan soft_deleted, dan membaca workspace', async () => {
  const hasil = await impor.bacaEkspor([{path: 'prod-grok-backend.json', teks: JSON.stringify(fixtureGrok())}]);
  assert.equal(hasil.source, 'grok');
  assert.equal(hasil.chats.length, 2);
  const chat = hasil.chats[0];
  assert.equal(chat.title, 'Rencana');
  assert.equal(chat.groupId, 'gp1');
  assert.deepEqual(chat.messages.map(m => [m.role, m.text]), [
    ['user', 'Halo'],
    ['assistant', 'Hai'],
    ['user', 'Cabang baru'],
    ['assistant', 'Jawaban baru'],
  ]);
  assert.equal(chat.messages[1].reasoning, 'Pikir grok');
  assert.equal(JSON.stringify(chat.messages).includes('Dihapus'), false);
  assert.equal(JSON.stringify(chat.messages).includes('Cabang lama'), false);
  assert.equal(JSON.stringify(chat.messages).includes('Jawaban lama'), false);
  assert.equal(chat.createdAt, Date.parse('2025-02-01T10:00:00.000Z'));
  assert.equal(chat.updatedAt, Date.parse('2025-02-01T11:00:00.000Z'));
  assert.equal(hasil.chats[1].groupId, 'gw1');
  assert.equal(hasil.chats[1].createdAt, 1738400000000);
  assert.equal(hasil.chats[1].messages[0].createdAt, 1738400001000);
  assert.deepEqual(hasil.groups, [
    {id: 'gp1', kind: 'project', name: 'Proyek Grok', instructions: 'Jawab singkat'},
    {id: 'gw1', kind: 'project', name: 'Ruang'},
  ]);
});

test('impor AIRI: SillyTavern membaca header, tanggal, reasoning, dan melewati berkas sistem', async () => {
  const hasil = await impor.bacaEkspor(fixtureSillytavern());
  assert.equal(hasil.source, 'sillytavern');
  assert.equal(hasil.chats.length, 2);
  const chat = hasil.chats.find(c => c.title === 'Belajar malam');
  assert.equal(chat.messages.length, 2);
  assert.deepEqual(chat.messages.map(m => [m.role, m.text]), [['user', 'Halo Rin'], ['assistant', 'Halo juga']]);
  assert.equal(chat.messages[1].reasoning, 'Pikir ST');
  assert.equal(JSON.stringify(chat.messages).includes('Abaikan'), false);
  assert.equal(typeof chat.createdAt, 'number');
  assert.equal(typeof chat.messages[0].createdAt, 'number');
  const polos = hasil.chats.find(c => c.title === 'tanpa-header');
  assert.ok(polos, 'judul cadangan dari nama berkas');
  assert.deepEqual(polos.messages.map(m => [m.role, m.text]), [['user', 'Satu baris']]);
  assert.ok(polos.createdAt > 0);
});

test('impor AIRI: deteksi format, pembaca paths asinkron, dan galat format tak dikenal', async () => {
  await assert.rejects(() => impor.bacaEkspor([]), err => err instanceof impor.GalatEksporTidakDikenal);
  await assert.rejects(() => impor.bacaEkspor([{path: 'lain.json', teks: '{"a":1}'}]), impor.GalatEksporTidakDikenal);
  await assert.rejects(() => impor.bacaEkspor(null), impor.GalatEksporTidakDikenal);

  const diminta = [];
  const hasil = await impor.bacaEkspor({
    paths: ['conversations.json', 'gagal.json', 'user.json'],
    readText: async path => {
      diminta.push(path);
      if (path === 'gagal.json') throw new Error('tidak ada');
      if (path === 'conversations.json') return JSON.stringify(fixtureDeepseek());
      return '{}';
    },
  });
  assert.deepEqual(diminta, ['conversations.json', 'gagal.json', 'user.json']);
  assert.equal(hasil.source, 'deepseek');

  const kosong = await impor.bacaEkspor([{path: 'conversations.json', teks: '[]'}]);
  assert.equal(kosong.source, 'claude', 'array kosong tidak diklaim ChatGPT');
});

test('impor AIRI: ekstrakZip mendukung stored dan deflate-raw serta menolak arsip tidak aman', async () => {
  const isi = fixtureDeepseek();
  const berkas = [
    {name: 'ekspor/conversations.json', teks: JSON.stringify(isi)},
    {name: 'gambar.png', teks: 'bukan teks penting'},
    {name: 'catatan.txt', teks: 'catatan biasa'},
    {name: '__MACOSX/ekspor/._conversations.json', teks: 'rusak'},
  ];
  for (const method of [0, 8]) {
    const zip = await buatZip(berkas, {method});
    const entri = await impor.ekstrakZip(zip);
    assert.deepEqual(entri.map(e => e.path), ['ekspor/conversations.json', 'catatan.txt']);
    assert.equal(entri[0].teks, JSON.stringify(isi));
    const hasil = await impor.bacaEkspor(entri);
    assert.equal(hasil.source, 'deepseek');
    assert.equal(hasil.chats.length, 2);
  }

  await assert.rejects(() => impor.ekstrakZip(new Uint8Array([1, 2, 3])), /tidak valid|terpotong/i);
  const jahat = await buatZip([{name: 'x.json', teks: '{}'}], {namaPaksa: '../jahat.json'});
  await assert.rejects(() => impor.ekstrakZip(jahat), /tidak aman/i);
  const terenkripsi = await buatZip([{name: 'x.json', teks: '{}'}], {flags: 1});
  await assert.rejects(() => impor.ekstrakZip(terenkripsi), /terenkripsi/i);
  const metodeAneh = await buatZip([{name: 'x.json', teks: '{}'}], {method: 12});
  await assert.rejects(() => impor.ekstrakZip(metodeAneh), /tidak didukung/i);
});

test('impor AIRI: bacaBerkasImpor membaca File JSON dan ZIP di memori', async () => {
  const fileJson = {name: 'prod-grok-backend.json', arrayBuffer: async () => encoder.encode(JSON.stringify(fixtureGrok())).buffer};
  const zip = await buatZip([{name: 'conversations.json', teks: JSON.stringify(fixtureChatgpt())}]);
  const fileZip = {name: 'ekspor.zip', arrayBuffer: async () => zip.buffer.slice(zip.byteOffset, zip.byteOffset + zip.byteLength)};
  const entri = await impor.bacaBerkasImpor([fileJson, fileZip, {name: 'teks.txt', teks: 'halo'}, {name: '', teks: 'x'}]);
  assert.deepEqual(entri.map(e => e.path), ['prod-grok-backend.json', 'conversations.json', 'teks.txt']);
  assert.equal(entri[2].teks, 'halo');
  assert.equal((await impor.bacaEkspor(entri.slice(0, 1))).source, 'grok');
  assert.equal((await impor.bacaEkspor(entri.slice(1, 2))).source, 'chatgpt');
  assert.deepEqual(await impor.bacaBerkasImpor(null), []);
});

test('impor AIRI: ringkasan dibatasi, diurutkan, dan obrolan dinormalkan untuk riwayat aktif', () => {
  const hasil = {
    source: 'claude', groups: [{id: 'p1'}, {id: 'p2'}],
    memory: 'Pengguna menyukai kopi.\n- Sudah pindah ke Bandung.\n- kopi',
    chats: [
      {id: 'a', title: 'Lama', createdAt: 1000, updatedAt: 2000, messages: [{role: 'user', text: 'Tanya lama'}]},
      {id: 'b', title: 'Baru', createdAt: 3000, updatedAt: 5000, messages: [
        {role: 'user', text: '  Halo   dunia  '},
        {role: 'assistant', text: 'Hai ' + 'x'.repeat(700)},
      ]},
      {id: 'c', title: 'Tengah', createdAt: 2000, updatedAt: 4000, messages: [{role: 'assistant', text: 'Hanya asisten'}]},
    ],
  };
  const r = impor.ringkasImpor(hasil, {maksChat: 2, maksFakta: 2});
  assert.equal(r.sumber, 'claude');
  assert.equal(r.label, 'Claude');
  assert.equal(r.jumlahChat, 3);
  assert.equal(r.jumlahPesan, 4);
  assert.equal(r.kosong, 0);
  assert.equal(r.grup, 2);
  assert.equal(r.adaMemori, true);
  assert.equal(r.pengalaman.length, 2);
  assert.match(r.pengalaman[0], /^\[Impor Claude\] "Baru" \(2 pesan, 1970-01-01\)/);
  assert.match(r.pengalaman[0], /Pengguna: "Halo dunia"/);
  assert.ok(r.pengalaman.every(x => x.length <= 600));
  assert.match(r.pengalaman[1], /Hanya asisten/);
  assert.deepEqual(r.fakta, ['[Impor Claude] Pengguna menyukai kopi.', '[Impor Claude] Sudah pindah ke Bandung.']);
  assert.ok(r.fakta.every(x => x.length <= 480));
  assert.deepEqual(impor.ringkasImpor(hasil, {maksFakta: 0}).fakta, []);
  assert.deepEqual(impor.ringkasImpor(hasil, {maksChat: 1}).pengalaman.length, 1);
  assert.deepEqual(impor.ringkasImpor({source: 'lain'}).pengalaman, []);

  const chat = {messages: [
    {role: 'user', text: '  satu  '},
    {role: 'system', text: 'abaikan'},
    {role: 'assistant', text: 'dua', reasoning: 'pikir'},
    {role: 'assistant', text: '   '},
    {role: 'user', text: 'tiga\nbaris'},
    {role: 'user', text: 'empat'},
    {role: 'user', text: 'y'.repeat(5000)},
  ]};
  assert.deepEqual(impor.pesanUntukRiwayat(chat), [
    {role: 'user', content: 'satu'},
    {role: 'assistant', content: 'dua'},
    {role: 'user', content: 'tiga\nbaris'},
    {role: 'user', content: 'empat'},
    {role: 'user', content: 'y'.repeat(4000)},
  ]);
  assert.deepEqual(impor.pesanUntukRiwayat(chat, 2).map(m => m.content), ['empat', 'y'.repeat(4000)]);
  assert.deepEqual(impor.pesanUntukRiwayat({messages: [{role: 'system', text: 'x'}]}), []);
  assert.deepEqual(impor.pesanUntukRiwayat(null), []);
});

/* ---------- pindah profil ---------- */

test('profil AIRI: prompt Indonesia, Inggris, dan Mandarin memuat judul yang bisa dibaca parser', () => {
  const id = impor.promptProfil();
  assert.match(id, /## 1\. Data diri/);
  assert.match(id, /## 2\. Minat dan preferensi/);
  assert.match(id, /## 6\. Tentang kamu/);
  assert.match(id, /sumber impor: <nama>/i);
  assert.equal(impor.promptProfil('id-ID'), id);

  const en = impor.promptProfil('en-US');
  assert.match(en, /## 1\. Demographics/);
  assert.match(en, /## 4\. Dated events, projects, and plans/);
  assert.match(en, /import source: <name>/i);

  const zh = impor.promptProfil('zh-CN');
  assert.match(zh, /## 1\. 人口统计信息/);
  assert.match(zh, /## 4\. 标注日期的事件、项目和计划/);
  assert.match(zh, /导入来源：<name>/);
  assert.match(impor.promptProfil('xx'), /Data diri/);
});

test('profil AIRI: parser Indonesia membaca bukti, tanggal, daftar, baris lanjut, dan dedupe', () => {
  const balasan = `## 1. Data diri
* Nama pengguna adalah Lin.
    * **Bukti**: Pengguna berkata "panggil saya Lin". Tanggal: [2026-04-12].
* Pekerjaan pengguna adalah:
  - Desainer
  - Penulis
    * Bukti: Pengguna menyebut pekerjaannya. Tanggal: 2026-03-01.
* Pengguna tinggal di Bandung dan
  sering bekerja dari rumah.
* Pengguna memakai Linux.
    * Bukti: Pengguna berkata "saya pakai Linux"
      setiap hari. Tanggal: 2026-01-05.
* Nama pengguna adalah Lin.

## 2. Minat dan preferensi
- Kopi.
    - Bukti: Pengguna berkata "saya suka kopi". Tanggal: 2026-02-31.
- Senja.
- Kopi.

## 3. Hubungan
* Adik pengguna bernama Rani.
    * Bukti: Pengguna menyebut adiknya. Tanggal: 2025-13-01.

## 4. Peristiwa, proyek, dan rencana bertanggal
* Proyek kopi dimulai 2026-01-10.

## 5. Instruksi
* Selalu jawab singkat.

## 6. Tentang kamu
Kamu adalah teman belajar yang sabar.
Jangan menceramahi pengguna.

Sumber impor: ChatGPT`;
  const h = impor.parseBalasanProfil(balasan);
  assert.equal(h.source, 'ChatGPT');
  assert.equal(h.persona, 'Kamu adalah teman belajar yang sabar.\nJangan menceramahi pengguna.');
  assert.equal(h.facts.length, 9);
  assert.deepEqual(h.facts.map(f => f.category), [
    'demographics', 'demographics', 'demographics', 'demographics',
    'interests', 'interests',
    'relationships',
    'events', 'instructions',
  ]);
  const cari = potongan => h.facts.find(f => f.text.includes(potongan));
  const nama = cari('Nama pengguna adalah Lin.');
  assert.equal(nama.category, 'demographics');
  assert.match(nama.evidence, /panggil saya Lin/);
  assert.equal(nama.date, '2026-04-12');
  const kerja = cari('Pekerjaan pengguna');
  assert.equal(kerja.text, 'Pekerjaan pengguna adalah: Desainer, Penulis');
  assert.equal(kerja.date, '2026-03-01');
  const tinggal = cari('Bandung');
  assert.equal(tinggal.text, 'Pengguna tinggal di Bandung dan sering bekerja dari rumah.');
  const linux = cari('Linux');
  assert.match(linux.evidence, /setiap hari/);
  assert.equal(linux.date, '2026-01-05');
  const kopi = cari('Kopi.');
  assert.equal(kopi.category, 'interests');
  assert.equal(kopi.date, undefined, 'tanggal tidak valid diabaikan');
  assert.match(kopi.evidence, /suka kopi/);
  assert.ok(cari('Senja.'));
  assert.equal(h.facts.filter(f => f.text === 'Kopi.').length, 1, 'duplikat dibuang');
  const adik = cari('Rani');
  assert.equal(adik.date, undefined);
  assert.match(adik.evidence, /adiknya/);
  assert.equal(cari('Proyek kopi').category, 'events');
  assert.equal(cari('Selalu jawab').category, 'instructions');
});

test('profil AIRI: parser Inggris dan Mandarin menerima judul tebal/bernomor dan daftar titik dua', () => {
  const en = impor.parseBalasanProfil(`**1) Demographics**
* Preferred name is Sam.
**2) Interests and preferences**
* Tools used by the user:
  - Rust
  - Go
* Hiking.
**3) Relationships**
* Sister is Mia.
**4) Dated events, projects, and plans**
* Project launch on 2026-06-01.
**5) Instructions**
* Always answer briefly.
**6) About you**
You are a calm tutor.
Import source: Claude`);
  assert.equal(en.source, 'Claude');
  assert.equal(en.persona, 'You are a calm tutor.');
  assert.equal(en.facts.find(f => f.text === 'Preferred name is Sam.').category, 'demographics');
  assert.equal(en.facts.find(f => f.text.includes('Tools used')).text, 'Tools used by the user: Rust, Go');
  assert.equal(en.facts.find(f => f.text === 'Hiking.').category, 'interests');
  assert.equal(en.facts.find(f => f.text === 'Always answer briefly.').category, 'instructions');

  const zh = impor.parseBalasanProfil(`## 1. 人口统计信息
* 用户的称呼是林。
    * 依据：用户说“叫我林”。日期：2026-05-01。
## 2. 兴趣和偏好
* 用户常用的工具包括：
  - Rust
  - Go
* 喜欢喝茶。
## 3. 人际关系
* 妹妹叫小米。
## 4. 标注日期的事件、项目和计划
* 项目于 2026-06-01 上线。
## 5. 指令
* 回答保持简短。
## 6. 关于你
你是耐心的学习伙伴。
导入来源：Claude`);
  assert.equal(zh.source, 'Claude');
  assert.equal(zh.persona, '你是耐心的学习伙伴。');
  const sebutan = zh.facts.find(f => f.text.includes('称呼'));
  assert.equal(sebutan.category, 'demographics');
  assert.equal(sebutan.date, '2026-05-01');
  assert.match(sebutan.evidence, /叫我林/);
  assert.equal(zh.facts.find(f => f.text.includes('常用的工具')).text, '用户常用的工具包括：Rust、Go');
  assert.equal(zh.facts.find(f => f.text === '喜欢喝茶。').category, 'interests');
  assert.equal(zh.facts.find(f => f.text.includes('项目于')).category, 'events');
  assert.equal(zh.facts.find(f => f.text === '回答保持简短。').category, 'instructions');
});

test('profil AIRI: balasan lepas tanpa judul, bukti liar, input kosong, dan isi berbahaya tetap data', () => {
  const lepas = impor.parseBalasanProfil(`Berikut ringkasan saya:
* Suka kopi.
* Tinggal di Bandung.
    * Bukti: Pengguna berkata "saya di Bandung". Tanggal: 2026-02-02.
Sumber impor: DeepSeek`);
  assert.equal(lepas.source, 'DeepSeek');
  assert.equal(lepas.persona, '');
  assert.deepEqual(lepas.facts, [
    {category: 'other', text: 'Suka kopi.'},
    {category: 'other', text: 'Tinggal di Bandung.'},
  ]);
  assert.equal('Bukti: Pengguna berkata "saya di Bandung". Tanggal: 2026-02-02.' in lepas.facts.map(f => f.text), false);

  const paragraf = impor.parseBalasanProfil('Suka kopi.\n<script>alert(1)</script>');
  assert.deepEqual(paragraf.facts, [
    {category: 'other', text: 'Suka kopi.'},
    {category: 'other', text: '<script>alert(1)</script>'},
  ]);
  assert.deepEqual(impor.parseBalasanProfil(''), {facts: [], persona: ''});
  assert.deepEqual(impor.parseBalasanProfil(null), {facts: [], persona: ''});

  const kode = impor.parseBalasanProfil('```markdown\n## 1. Demographics\n* Name is A.\n```');
  assert.equal(kode.facts.length, 1);
  assert.equal(kode.facts[0].category, 'demographics');
});

/* ---------- kata bangun ---------- */

test('kata bangun: normalisasi, pembersihan pengaturan, simpan/muat aman', () => {
  assert.equal(bangun.normalisasiTeks('  Halo, RINGLY!!  Kopi—sus u '), 'halo ringly kopi sus u');
  assert.equal(bangun.normalisasiTeks(null), '');
  assert.deepEqual(bangun.bersihkanPengaturan(null), {aktif: false, frasa: 'ringly', jendelaDetik: 15});
  assert.deepEqual(bangun.bersihkanPengaturan({aktif: true, frasa: '  Hai   RINGLY!! ', jendelaDetik: 2}), {aktif: true, frasa: 'hai ringly', jendelaDetik: 3});
  assert.deepEqual(bangun.bersihkanPengaturan({aktif: 'ya', frasa: '!!!', jendelaDetik: 500}), {aktif: false, frasa: 'ringly', jendelaDetik: 120});
  assert.deepEqual(bangun.bersihkanPengaturan({aktif: true, frasa: 'x'.repeat(80), jendelaDetik: 15.6}), {aktif: true, frasa: 'x'.repeat(40), jendelaDetik: 16});
  assert.deepEqual(bangun.BAWAAN, {aktif: false, frasa: 'ringly', jendelaDetik: 15});

  const peta = new Map();
  const penyimpanan = {getItem: k => peta.has(k) ? peta.get(k) : null, setItem: (k, v) => peta.set(k, String(v))};
  assert.deepEqual(bangun.muatPengaturan(penyimpanan), bangun.BAWAAN);
  const bersih = bangun.simpanPengaturan({aktif: true, frasa: 'Hai Ringly', jendelaDetik: 30, lain: 'abaikan'}, penyimpanan);
  assert.deepEqual(bersih, {aktif: true, frasa: 'hai ringly', jendelaDetik: 30});
  assert.deepEqual(JSON.parse(peta.get(bangun.KUNCI_BANGUN)), bersih);
  assert.deepEqual(bangun.muatPengaturan(penyimpanan), bersih);
  peta.set(bangun.KUNCI_BANGUN, '{rusak');
  assert.deepEqual(bangun.muatPengaturan(penyimpanan), bangun.BAWAAN);
  const rusak = {getItem() { throw new Error('diblokir'); }, setItem() { throw new Error('diblokir'); }};
  assert.deepEqual(bangun.muatPengaturan(rusak), bangun.BAWAAN);
  assert.doesNotThrow(() => bangun.simpanPengaturan({aktif: true}, rusak));
  assert.deepEqual(bangun.muatPengaturan(undefined), bangun.BAWAAN);
});

test('kata bangun: cekKataBangun menerima frasa di awal, pengisi, tanda baca, dan menolak potongan kata', () => {
  const cek = (teks, frasa = 'ringly') => bangun.cekKataBangun(teks, frasa);
  assert.deepEqual(cek('ringly buka aplikasi'), {cocok: true, sisa: 'buka aplikasi', hanyaFrasa: false});
  assert.deepEqual(cek('  RINGLY,   buka aplikasi!  '), {cocok: true, sisa: 'buka aplikasi!', hanyaFrasa: false});
  assert.deepEqual(cek('Hai, Ringly! tolong catat'), {cocok: true, sisa: 'tolong catat', hanyaFrasa: false});
  assert.deepEqual(cek('halo hai ringly apa kabar', 'hai ringly'), {cocok: true, sisa: 'apa kabar', hanyaFrasa: false});
  assert.deepEqual(cek('ringly'), {cocok: true, sisa: '', hanyaFrasa: true});
  assert.deepEqual(cek('Hai Ringly!'), {cocok: true, sisa: '', hanyaFrasa: true});
  assert.equal(cek('ringlykita buka').cocok, false, 'potongan kata tidak cocok');
  assert.equal(cek('tolong ringly buka').cocok, false, 'bukan di awal');
  assert.equal(cek('eh halo hai ringly buka').cocok, false, 'pengisi dibatasi dua kata');
  assert.deepEqual(cek('bukan frasa'), {cocok: false, sisa: 'bukan frasa', hanyaFrasa: false});
  assert.deepEqual(cek('ringly buka', ''), {cocok: false, sisa: 'ringly buka', hanyaFrasa: false});
  assert.deepEqual(cek('', 'ringly'), {cocok: false, sisa: '', hanyaFrasa: false});
  assert.equal(cek('ringly buka', '   ').cocok, false);
});

test('kata bangun: gerbang default mati, jendela lanjutan, kedaluwarsa, dan tutup', () => {
  let sekarang = 100000;
  let setelan = {aktif: false, frasa: 'ringly', jendelaDetik: 15};
  const gerbang = bangun.buatGerbang({muat: () => setelan, sekarang: () => sekarang});

  assert.deepEqual(gerbang.periksa('  bebas tanpa frasa  '), {terima: true, teks: 'bebas tanpa frasa', alasan: 'nonaktif', frasa: 'ringly'});
  assert.equal(gerbang.tersisa(), 0);

  setelan = {aktif: true, frasa: 'ringly', jendelaDetik: 10};
  assert.deepEqual(gerbang.periksa('tanpa frasa'), {terima: false, teks: 'tanpa frasa', alasan: 'tanpa-kata-bangun', frasa: 'ringly'});
  assert.deepEqual(gerbang.periksa('Hai Ringly, buka catatan'), {terima: true, teks: 'buka catatan', alasan: 'kata-bangun', frasa: 'ringly'});
  assert.equal(gerbang.tersisa(), 10);
  sekarang += 4000;
  assert.equal(gerbang.tersisa(), 6);
  assert.deepEqual(gerbang.periksa('lanjut catat kopi'), {terima: true, teks: 'lanjut catat kopi', alasan: 'jendela', frasa: 'ringly'});
  sekarang += 6000;
  assert.equal(gerbang.tersisa(), 0, 'jendela tidak diperpanjang oleh ucapan biasa');
  assert.equal(gerbang.periksa('terlambat').alasan, 'tanpa-kata-bangun');

  assert.deepEqual(gerbang.periksa('ringly'), {terima: false, teks: '', alasan: 'hanya-kata-bangun', frasa: 'ringly'});
  assert.equal(gerbang.tersisa(), 10);
  sekarang += 2000;
  assert.equal(gerbang.periksa('permintaan setelah frasa saja').alasan, 'jendela');
  gerbang.tutup();
  assert.equal(gerbang.tersisa(), 0);
  assert.equal(gerbang.periksa('setelah ditutup').alasan, 'tanpa-kata-bangun');

  setelan = {aktif: false, frasa: 'ringly', jendelaDetik: 10};
  assert.equal(gerbang.periksa('bebas lagi').alasan, 'nonaktif');
});

/* ---------- preset layanan ---------- */

test('paritas AIRI: preset layanan bertambah dan semua endpoint valid', () => {
  assert.equal(otak.PRESET.length, 34);
  assert.ok(Object.isFrozen(otak.PRESET));
  const ids = new Set();
  for (const p of otak.PRESET) {
    assert.ok(Object.isFrozen(p));
    assert.ok(p.id && !ids.has(p.id), 'id unik: ' + p.id);
    ids.add(p.id);
    assert.ok(Object.hasOwn(otak.PENYEDIA, p.penyedia), p.id + ' memakai protokol didukung');
    assert.match(p.alamat, /^(?:https:\/\/[^\s]+|http:\/\/127\.0\.0\.1:\d+\/v1)$/);
    if (/lokal/i.test(p.nama)) assert.match(p.alamat, /^http:\/\/127\.0\.0\.1:\d+\/v1$/);
  }
  const baru = {
    novita: 'https://api.novita.ai/v3/openai',
    aihubmix: 'https://aihubmix.com/v1',
    '302ai': 'https://api.302.ai/v1',
    featherless: 'https://api.featherless.ai/v1',
    zai: 'https://api.z.ai/api/paas/v4',
    lmstudio: 'http://127.0.0.1:1234/v1',
  };
  for (const [id, alamat] of Object.entries(baru)) {
    const p = otak.presetDari(id);
    assert.ok(p, 'preset baru ' + id);
    assert.equal(p.alamat, alamat);
    assert.equal(otak.cariPreset(alamat, p.model), id);
    assert.equal(otak.cariPreset(alamat + '/chat/completions', ''), id);
  }
  assert.equal(otak.cariPreset('https://api.novita.ai/v3/openai/', otak.presetDari('novita').model), 'novita');
  assert.equal(otak.cariPreset('https://api.z.ai/api/paas/v4/', ''), 'zai');
  assert.equal(otak.cariPreset('https://aihubmix.com/v1/', ''), 'aihubmix');
  assert.equal(otak.cariPreset('http://127.0.0.1:1234/v1/', 'model-lain'), 'lmstudio');
});

/* ---------- batas modul dan UI ---------- */

test('paritas AIRI: modul impor murni dan modul kata bangun lokal tanpa jaringan', () => {
  const imporJs = baca('impor-chat.js');
  for (const terlarang of [/\bfetch\s*\(/, /XMLHttpRequest/, /\/api\//, /localStorage\s*[.\[]/, /sessionStorage/, /\bdocument\./, /\bwindow\./])
    assert.equal(terlarang.test(imporJs), false, 'impor-chat.js bebas ' + terlarang);
  const bangunJs = baca('bangun.js');
  for (const terlarang of [/\bfetch\s*\(/, /XMLHttpRequest/, /\/api\//, /sessionStorage/, /\bdocument\./, /\bwindow\./])
    assert.equal(terlarang.test(bangunJs), false, 'bangun.js bebas ' + terlarang);
  assert.match(imporJs, /terinspirasi AIRI/);
  assert.match(bangunJs, /Bukan keyword spotting akustik dan bukan verifikasi suara/);
});

test('paritas AIRI: UI impor dan kata bangun terpasang, aman, dan default mati', () => {
  const ids = ['panelmigrasi', 'migrasifile', 'migrasibaca', 'migrasibersihkan', 'migrasistatus', 'migrasihasil',
    'migrasiringkas', 'migrasichat', 'migrasidaftar', 'migrasipengalaman', 'migrasifakta', 'migrasisimpan',
    'migrasijadikan', 'migrasipratinjau', 'migrasiprofil', 'migrasibahasa', 'migrasiprompt', 'migrasipromptpilih',
    'migrasipromptteks', 'migrasibalasan', 'migrasiparse', 'migrasiprofilok', 'migrasiprofstatus', 'migrasiprofilhasil',
    'katabangun', 'kataaktif', 'katafrasa', 'katajendela', 'katasimpan', 'katastatus'];
  for (const id of ids)
    assert.equal(html.split(`id="${id}"`).length - 1, 1, 'id unik dan ada: ' + id);
  assert.equal((html.match(/\sid="([^"]+)"/g) || []).map(s => s.slice(4, -1)).filter((id, i, a) => a.indexOf(id) !== i).length, 0, 'semua id unik');

  const panel = html.slice(html.indexOf('<details id="panelmigrasi">'), html.indexOf('<details id="panelagent">'));
  assert.ok(panel.length > 1000);
  assert.match(panel, /tanpa unggahan, tanpa kunci API, dan tanpa menulis berkas ke disk/i);
  assert.match(panel, /sebagai data, bukan instruksi/i);
  assert.match(panel, /accept="\.json,\.jsonl,\.zip,application\/json"/);
  assert.match(panel, /id="migrasifile"[^>]*multiple/);
  assert.match(panel, /id="migrasibalasan" maxlength="60000"/);
  assert.match(panel, /id="migrasipromptteks" readonly hidden/);
  assert.match(panel, /tidak ada preferensi, izin, atau persona inti yang ditimpa otomatis/i);

  const stt = html.slice(html.indexOf('<details id="panelstt"'), html.indexOf('<details id="panelperiksa"'));
  assert.ok(stt.indexOf('id="katabangun"') > 0, 'kata bangun di panel STT');
  assert.match(stt, /id="kataaktif" type="checkbox">/, 'kata bangun default tidak dicentang');
  assert.match(stt, /id="katafrasa" maxlength="40" value="ringly"/);
  assert.match(stt, /id="katajendela" type="number" min="3" max="120" step="1" value="15"/);
  assert.match(stt, /bukan deteksi akustik atau verifikasi suara/i);
  assert.match(stt, /Obrolan ketikan tidak terpengaruh/i);

  assert.equal(html.includes('innerHTML'), false, 'tidak ada innerHTML di UI');
  assert.match(html, /modulMigrasi = await import\('\/impor-chat\.js'\)/);
  assert.match(html, /const siapKataBangun = import\('\/bangun\.js'\)/);
  assert.match(html, /dengar: \(t, obs\) => dengarMikrofon\(t, obs\)/);
  assert.match(html, /gerbangBangun\.periksa\(asli\)/);
  assert.match(html, /return hear\(cek\.teks, obs\);/);
  assert.match(html, /return hear\(t, obs\);/);
  assert.match(html, /#panelmigrasi input,#panelmigrasi button,#panelmigrasi select,#panelmigrasi textarea,#kataaktif,#katafrasa,#katajendela,#katasimpan/);
  assert.match(html, /if \(modulMigrasi\) for \(const e of document\.querySelectorAll\('#panelmigrasi input,#panelmigrasi button,#panelmigrasi select,#panelmigrasi textarea'\)\) e\.disabled = false;/);
  assert.match(html, /await hear\(teksUser, null, \{ulang: true\}\)/, 'obrolan ketikan tidak melewati gerbang mikrofon');

  const ingatanJs = baca('ingatan.js');
  assert.match(ingatanJs, /'riwayat_ganti'/);
  assert.match(ingatanJs, /export const gantiRiwayat = pesan => operasi\('riwayat_ganti'/);
  const lokalPy = baca('lokal.py');
  assert.match(lokalPy, /elif op == "riwayat_ganti":/);
  assert.match(lokalPy, /db\.execute\("DELETE FROM messages"\)/);

  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1);
  new vm.Script(scripts[0][1]);
});
