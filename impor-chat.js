/* Impor riwayat dan profil dari ekspor aplikasi AI lain.
   Modul murni: tidak memakai jaringan, localStorage, atau API server.
   Konsep sumber terinspirasi AIRI (MIT); parser ditulis ulang secara independen untuk Ringly. */

export const SUMBER = Object.freeze(['chatgpt', 'claude', 'deepseek', 'grok', 'sillytavern']);
export const LABEL_SUMBER = Object.freeze({
  chatgpt: 'ChatGPT',
  claude: 'Claude',
  deepseek: 'DeepSeek',
  grok: 'Grok',
  sillytavern: 'SillyTavern',
});

export class GalatEksporTidakDikenal extends Error {
  constructor(pesan = 'Format ekspor tidak dikenali. Pilih ekspor ChatGPT, Claude, DeepSeek, Grok, atau SillyTavern.') {
    super(pesan);
    this.name = 'GalatEksporTidakDikenal';
  }
}

function normalPath(path) {
  return String(path || '').replace(/\\/g, '/').replace(/^\.\/+/, '').replace(/^\/+/, '').trim();
}

function basename(path) {
  const p = normalPath(path);
  return p.slice(p.lastIndexOf('/') + 1);
}

function bacaJson(teks) {
  try { return JSON.parse(teks); } catch { return undefined; }
}

function rapikanTeks(nilai) {
  return typeof nilai === 'string' ? nilai.replace(/\r\n?/g, '\n').trim() : '';
}

function objek(nilai) {
  return nilai && typeof nilai === 'object' && !Array.isArray(nilai) ? nilai : null;
}

/* ---------- waktu ---------- */

const BATAS_WAKTU = 4102444800000; // 2100-01-01

function waktuValid(ms) {
  return Number.isFinite(ms) && ms >= 0 && ms <= BATAS_WAKTU ? Math.trunc(ms) : undefined;
}

function waktuDariTeks(teks) {
  const t = teks.trim();
  if (!t)
    return undefined;
  if (/^\d+(?:\.\d+)?$/.test(t))
    return waktuDari(Number(t));

  let m = /^(\d{4})-(\d{2})-(\d{2})@(\d{2})h(\d{2})m(\d{2})s$/i.exec(t);
  if (m) {
    const d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
    return Number.isNaN(d.getTime()) ? undefined : waktuValid(d.getTime());
  }
  m = /^(\d{4})-(\d{2})-(\d{2})\s*@(\d{2})h\s*(\d{2})m\s*(\d{2})s(?:\s*(\d{1,3})ms)?$/i.exec(t);
  if (m) {
    const d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6], m[7] ? +m[7] : 0);
    return Number.isNaN(d.getTime()) ? undefined : waktuValid(d.getTime());
  }
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?$/i.exec(t);
  if (m) {
    let jam = +m[4];
    if (m[7] && /pm/i.test(m[7]) && jam < 12) jam += 12;
    if (m[7] && /am/i.test(m[7]) && jam === 12) jam = 0;
    const d = new Date(+m[3], +m[1] - 1, +m[2], jam, +m[5], m[6] ? +m[6] : 0);
    return Number.isNaN(d.getTime()) ? undefined : waktuValid(d.getTime());
  }
  m = /^([A-Za-z]+)\s+(\d{1,2}),\s+(\d{4})\s+(\d{1,2}):(\d{2})\s*(am|pm)$/i.exec(t);
  if (m) {
    const bulan = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'].indexOf(m[1].toLowerCase());
    if (bulan >= 0) {
      let jam = +m[4];
      if (/pm/i.test(m[6]) && jam < 12) jam += 12;
      if (/am/i.test(m[6]) && jam === 12) jam = 0;
      const d = new Date(+m[3], bulan, +m[2], jam, +m[5]);
      return Number.isNaN(d.getTime()) ? undefined : waktuValid(d.getTime());
    }
  }
  const ms = Date.parse(t);
  return Number.isNaN(ms) ? undefined : waktuValid(ms);
}

function waktuDari(nilai) {
  if (nilai == null)
    return undefined;
  if (typeof nilai === 'number')
    return waktuValid(Math.abs(nilai) < 1e11 ? nilai * 1000 : nilai);
  if (typeof nilai === 'string')
    return waktuDariTeks(nilai);
  const o = objek(nilai);
  if (o) {
    if (o.$date != null)
      return waktuDari(o.$date);
    if (o.$numberLong != null)
      return waktuDari(String(o.$numberLong));
  }
  return undefined;
}

/* ---------- pesan netral ---------- */

function tambahPesan(daftar, role, teks, reasoning, waktu) {
  const isi = rapikanTeks(teks);
  const pikir = rapikanTeks(reasoning) || undefined;
  if (!isi && !pikir)
    return;
  const akhir = daftar[daftar.length - 1];
  if (akhir && akhir.role === role) {
    if (isi)
      akhir.text = akhir.text ? `${akhir.text}\n${isi}` : isi;
    if (pikir)
      akhir.reasoning = akhir.reasoning ? `${akhir.reasoning}\n${pikir}` : pikir;
    if (!akhir.createdAt && waktu)
      akhir.createdAt = waktu;
    return;
  }
  daftar.push({
    role,
    text: isi,
    ...(pikir ? { reasoning: pikir } : {}),
    ...(waktu ? { createdAt: waktu } : {}),
  });
}

function cabangPohon(mapping, akhir) {
  const peta = objek(mapping);
  if (!peta)
    return [];
  const ids = Object.keys(peta);
  if (!ids.length)
    return [];
  let mulai = typeof akhir === 'string' && objek(peta[akhir]) ? akhir : null;
  if (!mulai) {
    const anak = new Map();
    const akar = [];
    for (const id of ids) {
      const node = objek(peta[id]);
      if (!node) continue;
      const induk = typeof node.parent === 'string' ? node.parent : null;
      if (induk && objek(peta[induk])) {
        if (!anak.has(induk)) anak.set(induk, []);
        anak.get(induk).push(id);
      } else if (induk === null || !objek(peta[induk])) {
        akar.push(id);
      }
    }
    let cur = akar[0] || ids[0];
    let langkah = 0;
    while (cur && langkah++ <= ids.length) {
      const children = anak.get(cur) || [];
      if (!children.length) break;
      cur = children[children.length - 1];
    }
    mulai = cur;
  }
  const urutan = [];
  const terlihat = new Set();
  let cur = mulai;
  while (cur && !terlihat.has(cur)) {
    const node = objek(peta[cur]);
    if (!node) break;
    terlihat.add(cur);
    urutan.push(node);
    cur = typeof node.parent === 'string' ? node.parent : null;
  }
  return urutan.reverse();
}

function judulChat(nilai, cadangan) {
  const t = rapikanTeks(typeof nilai === 'string' ? nilai : '');
  if (t)
    return t.slice(0, 160);
  return cadangan;
}

function tanggalChat(chat, pesan) {
  const dariPesan = pesan.find(p => p.createdAt)?.createdAt;
  return chat.createdAt ?? dariPesan;
}

/* ---------- DeepSeek ---------- */

function parseDeepseek(files) {
  const kandidat = files
    .filter(f => /^conversations(?:-\d+)?\.json$/i.test(basename(f.path)))
    .sort((a, b) => a.path.localeCompare(b.path));
  const chats = [];
  let dikenal = false;
  let kosong = 0;
  for (const file of kandidat) {
    const j = bacaJson(file.teks);
    const daftar = Array.isArray(j) ? j : (objek(j) && Array.isArray(j.conversations) ? j.conversations : null);
    if (!daftar) continue;
    for (const c of daftar) {
      const map = objek(c?.mapping);
      if (!map) continue;
      const nodes = Object.values(map).map(objek).filter(Boolean);
      const ciri = nodes.some(n => Array.isArray(n.message?.fragments) && n.message.content == null && n.message.author == null);
      if (!ciri) continue;
      dikenal = true;
      const pesan = [];
      for (const node of cabangPohon(map, c.current_node)) {
        const msg = objek(node.message);
        if (!msg || !Array.isArray(msg.fragments)) continue;
        const waktu = waktuDari(msg.inserted_at ?? msg.create_time ?? c.inserted_at);
        let user = [];
        let asisten = [];
        let pikir = [];
        let ada = false;
        for (const frag of msg.fragments) {
          if (!objek(frag)) continue;
          const tipe = String(frag.type || '').toUpperCase();
          const isi = rapikanTeks(frag.content);
          if (tipe === 'REQUEST') { ada = true; if (isi) user.push(isi); }
          else if (tipe === 'THINK') { ada = true; if (isi) pikir.push(isi); }
          else if (tipe === 'RESPONSE') { ada = true; if (isi) asisten.push(isi); }
        }
        if (!ada) continue;
        if (user.length) tambahPesan(pesan, 'user', user.join('\n'), undefined, waktu);
        if (asisten.length || pikir.length) tambahPesan(pesan, 'assistant', asisten.join('\n'), pikir.join('\n'), waktu);
      }
      const id = String(c.id || c.conversation_id || `deepseek-${chats.length + 1}`);
      const chat = {
        id,
        ...(judulChat(c.title) ? { title: judulChat(c.title) } : {}),
        ...(tanggalChat({ createdAt: waktuDari(c.inserted_at ?? c.create_time) }, pesan) ? { createdAt: tanggalChat({ createdAt: waktuDari(c.inserted_at ?? c.create_time) }, pesan) } : {}),
        ...(waktuDari(c.updated_at ?? c.update_time) ?? pesan.at(-1)?.createdAt ? { updatedAt: waktuDari(c.updated_at ?? c.update_time) ?? pesan.at(-1)?.createdAt } : {}),
        messages: pesan,
      };
      if (!pesan.length) kosong++;
      chats.push(chat);
    }
  }
  if (!dikenal) return undefined;
  return { source: 'deepseek', chats, groups: [], ...(kosong ? { emptyChats: kosong } : {}) };
}

/* ---------- ChatGPT ---------- */

function teksBagian(parts) {
  if (!Array.isArray(parts)) return '';
  const potongan = [];
  for (const part of parts) {
    if (typeof part === 'string') potongan.push(part);
    else if (objek(part) && typeof part.text === 'string') potongan.push(part.text);
  }
  return potongan.join('\n').trim();
}

function parseChatgpt(files) {
  const kandidat = files
    .filter(f => /^conversations(?:-\d+)?\.json$/i.test(basename(f.path)))
    .sort((a, b) => a.path.localeCompare(b.path));
  const chats = [];
  const groups = new Map();
  let dikenal = false;
  let kosong = 0;
  for (const file of kandidat) {
    const j = bacaJson(file.teks);
    if (!Array.isArray(j) || !j.some(c => objek(c) && objek(c.mapping))) continue;
    dikenal = true;
    for (const c of j) {
      const map = objek(c?.mapping);
      if (!map) continue;
      const nodes = Object.values(map).map(objek).filter(Boolean);
      if (nodes.some(n => Array.isArray(n.message?.fragments) && n.message.content == null && n.message.author == null))
        continue; // ekspor DeepSeek dibaca oleh parser DeepSeek
      const pesan = [];
      let pikirTertunda = [];
      for (const node of cabangPohon(map, c.current_node)) {
        const msg = objek(node.message);
        if (!msg) continue;
        const role = msg.author?.role;
        if (role !== 'user' && role !== 'assistant') continue;
        if (msg.metadata?.is_visually_hidden_from_conversation || msg.metadata?.is_user_system_message) continue;
        const konten = objek(msg.content);
        if (!konten) continue;
        const tipe = konten.content_type;
        const waktu = waktuDari(msg.create_time ?? c.create_time);
        if (role === 'assistant' && tipe === 'thoughts') {
          const isi = Array.isArray(konten.thoughts) ? konten.thoughts.map(t => rapikanTeks(t?.content ?? t?.text)).filter(Boolean).join('\n') : '';
          if (isi) pikirTertunda.push(isi);
          continue;
        }
        if (role === 'assistant' && msg.recipient && msg.recipient !== 'all') continue;
        const tipeDikenal = new Set(['text', 'multimodal_text']);
        if (tipe && !tipeDikenal.has(tipe)) continue;
        if (tipe === 'user_system' || (role === 'user' && msg.metadata?.is_user_system_message)) continue;
        const teks = teksBagian(konten.parts);
        if (role === 'user') {
          tambahPesan(pesan, 'user', teks, undefined, waktu);
          pikirTertunda = [];
        } else {
          const reasoning = pikirTertunda.join('\n');
          pikirTertunda = [];
          tambahPesan(pesan, 'assistant', teks, reasoning, waktu);
        }
      }
      const gizmoId = c.gizmo_id || c.gizmo?.id;
      let groupId;
      if (gizmoId) {
        groupId = String(gizmoId);
        if (!groups.has(groupId)) {
          const kind = c.gizmo_type === 'snorlax' || groupId.startsWith('g-p-') ? 'project' : 'gpt';
          const nama = rapikanTeks(c.gizmo?.display?.name ?? c.gizmo?.name ?? c.gizmo?.short_name);
          groups.set(groupId, { id: groupId, kind, ...(nama ? { name: nama } : {}) });
        }
      }
      const id = String(c.id || c.conversation_id || `chatgpt-${chats.length + 1}`);
      const createdAt = waktuDari(c.create_time) ?? pesan.find(p => p.createdAt)?.createdAt;
      const updatedAt = waktuDari(c.update_time) ?? [...pesan].reverse().find(p => p.createdAt)?.createdAt;
      const chat = {
        id,
        ...(judulChat(c.title) ? { title: judulChat(c.title) } : {}),
        ...(createdAt ? { createdAt } : {}),
        ...(updatedAt ? { updatedAt } : {}),
        ...(groupId ? { groupId } : {}),
        messages: pesan,
      };
      if (!pesan.length) kosong++;
      chats.push(chat);
    }
  }
  if (!dikenal) return undefined;
  return { source: 'chatgpt', chats, groups: [...groups.values()], ...(kosong ? { emptyChats: kosong } : {}) };
}

/* ---------- Claude ---------- */

function blockClaude(blok) {
  const teks = [];
  const pikir = [];
  if (!Array.isArray(blok)) return { teks: teks.join('\n'), pikir: pikir.join('\n') };
  for (const b of blok) {
    if (!objek(b)) continue;
    if (b.type === 'text' && typeof b.text === 'string') teks.push(b.text);
    else if (b.type === 'thinking' && typeof b.thinking === 'string') pikir.push(b.thinking);
  }
  return { teks: teks.join('\n').trim(), pikir: pikir.join('\n').trim() };
}

function parseClaude(files) {
  let dikenal = false;
  const chats = [];
  let kosong = 0;
  for (const file of files) {
    if (basename(file.path).toLowerCase() !== 'conversations.json') continue;
    const j = bacaJson(file.teks);
    if (!Array.isArray(j)) continue;
    const tampak = j.some(c => objek(c) && Array.isArray(c.chat_messages));
    if (!tampak && j.length) continue;
    dikenal = true;
    for (let i = 0; i < j.length; i++) {
      const c = j[i];
      if (!objek(c) || !Array.isArray(c.chat_messages)) continue;
      const pesan = [];
      for (const m of c.chat_messages) {
        if (!objek(m)) continue;
        const pengirim = String(m.sender || '').toLowerCase();
        let role;
        if (pengirim === 'human' || pengirim === 'user') role = 'user';
        else if (pengirim === 'assistant') role = 'assistant';
        else continue;
        const bagian = blockClaude(m.content);
        const teks = bagian.teks || (typeof m.text === 'string' ? m.text.trim() : '');
        tambahPesan(pesan, role, teks, bagian.pikir, waktuDari(m.created_at ?? c.created_at));
      }
      const id = String(c.uuid || `claude-${i + 1}`);
      const createdAt = waktuDari(c.created_at) ?? pesan.find(p => p.createdAt)?.createdAt;
      const updatedAt = waktuDari(c.updated_at) ?? [...pesan].reverse().find(p => p.createdAt)?.createdAt;
      chats.push({
        id,
        ...(judulChat(c.name) ? { title: judulChat(c.name) } : {}),
        ...(createdAt ? { createdAt } : {}),
        ...(updatedAt ? { updatedAt } : {}),
        messages: pesan,
      });
      if (!pesan.length) kosong++;
    }
  }

  const groups = new Map();
  for (const file of files) {
    const base = basename(file.path).toLowerCase();
    const diProyek = /^projects\/[^/]+\.json$/i.test(normalPath(file.path));
    if (base !== 'projects.json' && !diProyek) continue;
    const j = bacaJson(file.teks);
    const daftar = Array.isArray(j) ? j : (objek(j) ? [j] : []);
    for (const p of daftar) {
      if (!objek(p) || typeof p.uuid !== 'string' || !p.uuid.trim()) continue;
      if (!('prompt_template' in p) && !('name' in p) && !('is_starter_project' in p)) continue;
      dikenal = true;
      if (p.is_starter_project) continue;
      const id = p.uuid.trim();
      const nama = rapikanTeks(p.name);
      const instruksi = rapikanTeks(p.prompt_template);
      groups.set(id, {
        id,
        kind: 'project',
        ...(nama ? { name: nama.slice(0, 160) } : {}),
        ...(instruksi ? { instructions: instruksi } : {}),
      });
    }
  }

  let memori;
  for (const file of files) {
    if (basename(file.path).toLowerCase() !== 'memories.json') continue;
    const j = bacaJson(file.teks);
    const data = Array.isArray(j) ? objek(j[0]) : objek(j);
    if (!data) continue;
    dikenal = true;
    if (typeof data.conversations_memory === 'string' && data.conversations_memory.trim())
      memori = data.conversations_memory.trim();
    const perProyek = objek(data.project_memories);
    if (perProyek) {
      for (const [id, isi] of Object.entries(perProyek)) {
        if (typeof isi !== 'string' || !isi.trim()) continue;
        const group = groups.get(id);
        if (group)
          group.memory = isi.trim();
      }
    }
  }

  if (!dikenal) return undefined;
  return {
    source: 'claude',
    chats,
    groups: [...groups.values()],
    ...(memori ? { memory: memori } : {}),
    ...(kosong ? { emptyChats: kosong } : {}),
  };
}

/* ---------- Grok ---------- */

function parseGrok(files) {
  const kandidat = files.filter(f => basename(f.path).toLowerCase() === 'prod-grok-backend.json');
  for (const file of kandidat) {
    const j = objek(bacaJson(file.teks));
    if (!j || !Array.isArray(j.conversations)) continue;
    const groups = new Map();
    for (const daftar of [j.projects, j.workspaces]) {
      if (!Array.isArray(daftar)) continue;
      for (const item of daftar) {
        const o = objek(item);
        if (!o) continue;
        const id = String(o.project_id || o.workspace_id || o.id || '').trim();
        if (!id) continue;
        const nama = rapikanTeks(o.name);
        const instruksi = rapikanTeks(o.instructions ?? o.custom_instructions);
        if (!groups.has(id)) {
          groups.set(id, {
            id,
            kind: 'project',
            ...(nama ? { name: nama.slice(0, 160) } : {}),
            ...(instruksi ? { instructions: instruksi } : {}),
          });
        }
      }
    }
    const chats = [];
    let kosong = 0;
    for (let i = 0; i < j.conversations.length; i++) {
      const entri = objek(j.conversations[i]);
      if (!entri) continue;
      const conv = objek(entri.conversation) || {};
      const responses = (Array.isArray(entri.responses) ? entri.responses : [])
        .map(r => objek(objek(r)?.response) || objek(r))
        .filter(r => objek(r) && !r.soft_deleted);
      const nodeMap = new Map();
      for (let n = 0; n < responses.length; n++) {
        const r = responses[n];
        const id = String(r._id || r.id || `grok-node-${n}`);
        const waktu = waktuDari(r.create_time);
        nodeMap.set(id, { id, r, waktu, parent: r.parent_response_id != null ? String(r.parent_response_id) : null });
      }
      const punyaAnak = new Set();
      for (const node of nodeMap.values()) {
        if (node.parent && nodeMap.has(node.parent))
          punyaAnak.add(node.parent);
      }
      const daun = [...nodeMap.values()].filter(n => !punyaAnak.has(n.id));
      daun.sort((a, b) => (b.waktu ?? 0) - (a.waktu ?? 0));
      let pilih = daun[0];
      const urutan = [];
      const dilihat = new Set();
      while (pilih && !dilihat.has(pilih.id)) {
        dilihat.add(pilih.id);
        urutan.push(pilih.r);
        pilih = pilih.parent ? nodeMap.get(pilih.parent) : undefined;
      }
      urutan.reverse();
      const pesan = [];
      for (const r of urutan) {
        const sender = String(r.sender || '').toLowerCase();
        let role;
        if (sender === 'human' || sender === 'user') role = 'user';
        else if (sender === 'assistant') role = 'assistant';
        else continue;
        tambahPesan(pesan, role, rapikanTeks(r.message), rapikanTeks(r.thinking_trace), waktuDari(r.create_time));
      }
      const groupId = String(conv.project_id || conv.workspace_id || '').trim() || undefined;
      const id = String(conv._id || conv.id || entri.conversation_id || `grok-${i + 1}`);
      const createdAt = waktuDari(conv.create_time) ?? pesan.find(p => p.createdAt)?.createdAt;
      const updatedAt = waktuDari(conv.modify_time ?? conv.update_time ?? conv.updated_at) ?? [...pesan].reverse().find(p => p.createdAt)?.createdAt;
      chats.push({
        id,
        ...(judulChat(conv.title ?? conv.name) ? { title: judulChat(conv.title ?? conv.name) } : {}),
        ...(createdAt ? { createdAt } : {}),
        ...(updatedAt ? { updatedAt } : {}),
        ...(groupId && groups.has(groupId) ? { groupId } : {}),
        messages: pesan,
      });
      if (!pesan.length) kosong++;
    }
    return {
      source: 'grok',
      chats,
      groups: [...groups.values()],
      ...(kosong ? { emptyChats: kosong } : {}),
    };
  }
  return undefined;
}

/* ---------- SillyTavern ---------- */

function parseSillytavern(files) {
  const kandidat = files
    .filter(f => /\.jsonl$/i.test(f.path) && !normalPath(f.path).split('/').includes('__MACOSX') && !basename(f.path).startsWith('._'))
    .sort((a, b) => a.path.localeCompare(b.path));
  const chats = [];
  for (const file of kandidat) {
    const baris = file.teks.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    if (!baris.length) continue;
    const isi = [];
    for (const line of baris) {
      const o = objek(bacaJson(line));
      if (o) isi.push(o);
      else if (!isi.length) break;
    }
    if (!isi.length) continue;
    let header = null;
    let awal = 0;
    if (typeof isi[0].is_user !== 'boolean' && ('user_name' in isi[0] || 'character_name' in isi[0] || objek(isi[0].chat_metadata) || 'create_date' in isi[0])) {
      header = isi[0];
      awal = 1;
    }
    const pesan = [];
    for (let i = awal; i < isi.length; i++) {
      const m = isi[i];
      if (typeof m.is_user !== 'boolean' || typeof m.mes !== 'string') continue;
      if (m.is_system === true) continue;
      const role = m.is_user ? 'user' : 'assistant';
      const reasoning = role === 'assistant' ? rapikanTeks(m.extra?.reasoning) : '';
      tambahPesan(pesan, role, m.mes, reasoning, waktuDari(m.send_date));
    }
    if (!header && !pesan.length) continue;
    const stem = basename(file.path).replace(/\.jsonl$/i, '');
    const judul = rapikanTeks(header?.chat_metadata?.title) || rapikanTeks(header?.character_name) || stem;
    const createdAt = waktuDari(header?.create_date) ?? pesan.find(p => p.createdAt)?.createdAt;
    const updatedAt = [...pesan].reverse().find(p => p.createdAt)?.createdAt;
    chats.push({
      id: normalPath(file.path),
      ...(judul ? { title: judul.slice(0, 160) } : {}),
      ...(createdAt ? { createdAt } : {}),
      ...(updatedAt ? { updatedAt } : {}),
      messages: pesan,
    });
  }
  if (!chats.length) return undefined;
  return { source: 'sillytavern', chats, groups: [], emptyChats: 0 };
}

/* ---------- baca ekspor ---------- */

async function kumpulkanBerkas(masukan) {
  if (Array.isArray(masukan)) {
    return masukan.map(item => ({
      path: normalPath(item?.path ?? item?.nama ?? item?.name),
      teks: String(item?.teks ?? item?.text ?? ''),
    })).filter(f => f.path);
  }
  const o = objek(masukan);
  if (o && Array.isArray(o.paths) && typeof o.readText === 'function') {
    const files = [];
    for (const p of o.paths) {
      const path = normalPath(p);
      if (!path) continue;
      try {
        files.push({ path, teks: String(await o.readText(p)) });
      } catch {}
    }
    return files;
  }
  throw new GalatEksporTidakDikenal();
}

export async function bacaEkspor(masukan) {
  const files = await kumpulkanBerkas(masukan);
  if (!files.length)
    throw new GalatEksporTidakDikenal();
  for (const parser of [parseDeepseek, parseChatgpt, parseClaude, parseGrok, parseSillytavern]) {
    const hasil = parser(files);
    if (hasil) return hasil;
  }
  throw new GalatEksporTidakDikenal();
}

/* ---------- ZIP ---------- */

function bacaDirektoriZip(u8) {
  if (u8.length < 22) throw new Error('Berkas ZIP tidak valid atau terpotong.');
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let eocd = -1;
  const bawah = Math.max(0, u8.length - 22 - 65535);
  for (let i = u8.length - 22; i >= bawah; i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('Berkas ZIP tidak valid atau terpotong.');
  const disk = dv.getUint16(eocd + 4, true);
  const cdDisk = dv.getUint16(eocd + 6, true);
  const totalDisk = dv.getUint16(eocd + 8, true);
  const total = dv.getUint16(eocd + 10, true);
  const cdSize = dv.getUint32(eocd + 12, true);
  const cdOffset = dv.getUint32(eocd + 16, true);
  if (disk || cdDisk || (totalDisk && totalDisk !== total)) throw new Error('ZIP multi-disk tidak didukung.');
  if (total === 0xffff || totalDisk === 0xffff || cdSize === 0xffffffff || cdOffset === 0xffffffff) throw new Error('ZIP64 tidak didukung; ekstrak dulu berkasnya lalu pilih JSON/JSONL-nya.');
  if (cdOffset + cdSize > u8.length) throw new Error('Direktori ZIP rusak.');
  const out = [];
  let totalByte = 0;
  let p = cdOffset;
  const akhir = cdOffset + cdSize;
  for (let n = 0; n < total; n++) {
    if (p + 46 > akhir || dv.getUint32(p, true) !== 0x02014b50) throw new Error('Direktori ZIP rusak.');
    const flags = dv.getUint16(p + 8, true);
    const method = dv.getUint16(p + 10, true);
    const compSize = dv.getUint32(p + 20, true);
    const nameLen = dv.getUint16(p + 28, true);
    const extraLen = dv.getUint16(p + 30, true);
    const commentLen = dv.getUint16(p + 32, true);
    const localOffset = dv.getUint32(p + 42, true);
    if (p + 46 + nameLen + extraLen + commentLen > akhir) throw new Error('Direktori ZIP rusak.');
    const nama = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nameLen)).replace(/\\/g, '/');
    p += 46 + nameLen + extraLen + commentLen;
    if (nama.endsWith('/')) continue;
    if (flags & 1) throw new Error('ZIP terenkripsi tidak didukung.');
    if (!/\.(json|jsonl|txt)$/i.test(nama)) continue;
    if (nama.startsWith('__MACOSX/') || nama.split('/').pop().startsWith('._')) continue;
    if (nama.startsWith('/') || nama.split('/').includes('..')) throw new Error('Path di dalam ZIP tidak aman.');
    if (method !== 0 && method !== 8) throw new Error('Metode kompresi ZIP tidak didukung: ' + method);
    if (out.length >= 2000) throw new Error('Terlalu banyak berkas di dalam ZIP.');
    if (compSize > 64 * 1024 * 1024) throw new Error('Satu berkas di ZIP melebihi 64 MB.');
    totalByte += compSize;
    if (totalByte > 256 * 1024 * 1024) throw new Error('Total isi ZIP melebihi 256 MB.');
    if (localOffset + 30 > u8.length || dv.getUint32(localOffset, true) !== 0x04034b50) throw new Error('Header lokal ZIP rusak.');
    const lName = dv.getUint16(localOffset + 26, true);
    const lExtra = dv.getUint16(localOffset + 28, true);
    const dataStart = localOffset + 30 + lName + lExtra;
    if (dataStart + compSize > u8.length) throw new Error('Isi berkas di ZIP terpotong.');
    out.push({ name: nama, method, comp: u8.subarray(dataStart, dataStart + compSize) });
  }
  return out;
}

async function bacaIsiZip(entries) {
  if (typeof DecompressionStream === 'undefined')
    throw new Error('Browser ini tidak mendukung dekompresi ZIP; ekstrak dulu berkasnya lalu pilih JSON/JSONL-nya.');
  const dec = new TextDecoder();
  const out = [];
  const maks = 64 * 1024 * 1024;
  for (const entry of entries) {
    let bytes = entry.comp;
    if (entry.method === 8) {
      const reader = new Blob([entry.comp]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
      const potongan = [];
      let total = 0;
      for (;;) {
        const {done, value} = await reader.read();
        if (done) break;
        total += value.length;
        if (total > maks) {
          await reader.cancel().catch(() => {});
          throw new Error('Berkas hasil dekompresi melebihi 64 MB.');
        }
        potongan.push(value);
      }
      bytes = new Uint8Array(total);
      let posisi = 0;
      for (const p of potongan) {
        bytes.set(p, posisi);
        posisi += p.length;
      }
    }
    out.push({ path: entry.name, teks: dec.decode(bytes) });
  }
  return out;
}

/** Membaca isi teks dari ZIP ekspor (JSON/JSONL) tanpa menulis ke disk. */
export async function ekstrakZip(masukan) {
  const u8 = masukan instanceof Uint8Array ? masukan : new Uint8Array(masukan);
  return bacaIsiZip(bacaDirektoriZip(u8));
}

/** Mengubah daftar File dari input berkas menjadi entri teks; ZIP diekstrak di memori. */
export async function bacaBerkasImpor(daftar) {
  const entri = [];
  for (const item of Array.from(daftar || [])) {
    const nama = String(item?.name || item?.nama || '');
    if (!nama) continue;
    if (typeof item.teks === 'string' && typeof item.arrayBuffer !== 'function') {
      entri.push({ path: normalPath(nama), teks: item.teks });
      continue;
    }
    const buf = new Uint8Array(await item.arrayBuffer());
    if (/\.zip$/i.test(nama)) {
      entri.push(...await ekstrakZip(buf));
    } else {
      entri.push({ path: normalPath(nama), teks: new TextDecoder().decode(buf) });
    }
  }
  return entri;
}

/* ---------- ringkasan untuk memo lokal ---------- */

function potong(teks, maks) {
  const t = String(teks || '').replace(/\s+/g, ' ').trim();
  return t.length > maks ? t.slice(0, Math.max(0, maks - 1)).trimEnd() + '…' : t;
}

function tanggalIso(ms) {
  if (!ms) return '';
  try { return new Date(ms).toISOString().slice(0, 10); } catch { return ''; }
}

function pecahCatatan(teks) {
  return String(teks || '')
    .split(/\r?\n+/)
    .map(s => s.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').trim())
    .filter(s => s.length >= 3);
}

/**
 * Ringkasan yang aman ditampilkan dan disimpan sebagai data lokal. Isi ekspor tidak pernah
 * dijalankan atau dianggap sebagai instruksi; semua teks dipotong dan dinormalkan.
 */
export function ringkasImpor(hasil, opsi = {}) {
  const angka = (v, b) => v !== undefined && v !== null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : b;
  const maksChat = Math.max(1, Math.min(50, angka(opsi.maksChat, 12)));
  const maksFakta = Math.max(0, Math.min(50, angka(opsi.maksFakta, 12)));
  const label = LABEL_SUMBER[hasil?.source] || String(hasil?.source || 'Aplikasi');
  const daftar = Array.isArray(hasil?.chats) ? hasil.chats : [];
  const urut = daftar.map((chat, i) => ({ chat, i })).sort((a, b) => {
    const beda = ((b.chat.updatedAt || b.chat.createdAt || 0) - (a.chat.updatedAt || a.chat.createdAt || 0));
    return beda || a.i - b.i;
  }).map(x => x.chat);
  const pengalaman = [];
  for (const chat of urut.slice(0, maksChat)) {
    if (!Array.isArray(chat.messages) || !chat.messages.length) continue;
    const user = [...chat.messages].reverse().find(m => m.role === 'user' && rapikanTeks(m.text));
    const asisten = [...chat.messages].reverse().find(m => m.role === 'assistant' && rapikanTeks(m.text));
    const tanggal = tanggalIso(chat.updatedAt || chat.createdAt);
    const bagian = [];
    bagian.push(`[Impor ${label}] "${potong(chat.title || 'Tanpa judul', 80)}" (${chat.messages.length} pesan${tanggal ? ', ' + tanggal : ''})`);
    if (user) bagian.push(`Pengguna: "${potong(user.text, 160)}"`);
    if (asisten) bagian.push(`Asisten: "${potong(asisten.text, 160)}"`);
    pengalaman.push(potong(bagian.join(' · '), 600));
  }
  const fakta = [];
  const dilihat = new Set();
  for (const baris of pecahCatatan(hasil?.memory)) {
    if (fakta.length >= maksFakta) break;
    const isi = potong(baris, 460);
    const kalimat = potong(`[Impor ${label}] ${isi}`, 480);
    if (dilihat.has(kalimat)) continue;
    dilihat.add(kalimat);
    fakta.push(kalimat);
  }
  const jumlahPesan = daftar.reduce((n, c) => n + (Array.isArray(c.messages) ? c.messages.length : 0), 0);
  return {
    sumber: hasil?.source,
    label,
    jumlahChat: daftar.length,
    jumlahPesan,
    kosong: Number(hasil?.emptyChats) || 0,
    grup: Array.isArray(hasil?.groups) ? hasil.groups.length : 0,
    adaMemori: Boolean(rapikanTeks(hasil?.memory)),
    pengalaman,
    fakta,
  };
}

/** Pesan terakhir dari satu chat untuk dijadikan riwayat aktif; hanya role user/assistant dengan teks. */
export function pesanUntukRiwayat(chat, maks = 200) {
  const batas = Math.max(1, Math.min(1000, Number(maks) || 200));
  const pesan = Array.isArray(chat?.messages) ? chat.messages : [];
  return pesan
    .filter(m => (m.role === 'user' || m.role === 'assistant') && rapikanTeks(m.text))
    .slice(-batas)
    .map(m => ({ role: m.role, content: rapikanTeks(m.text).slice(0, 4000) }));
}

/* ---------- pindah profil ---------- */

const HEADING = Object.freeze({
  id: {
    demographics: 'data diri',
    interests: 'minat dan preferensi',
    relationships: 'hubungan',
    events: 'peristiwa, proyek, dan rencana bertanggal',
    instructions: 'instruksi',
    assistant: 'tentang kamu',
  },
  en: {
    demographics: 'demographics',
    interests: 'interests and preferences',
    relationships: 'relationships',
    events: 'dated events, projects, and plans',
    instructions: 'instructions',
    assistant: 'about you',
  },
  zh: {
    demographics: '人口统计信息',
    interests: '兴趣和偏好',
    relationships: '人际关系',
    events: '标注日期的事件、项目和计划',
    instructions: '指令',
    assistant: '关于你',
  },
});

const TEKS = Object.freeze({
  id: { evidence: 'bukti', source: 'sumber impor' },
  en: { evidence: 'evidence', source: 'import source' },
  zh: { evidence: '依据', source: '导入来源' },
});

function promptIndonesia(t) {
  return `Bantu saya memindahkan konteks dari satu asisten AI ke asisten AI lain. Tinjau percakapan kita dan ingatanmu, lalu rangkum apa yang kamu ketahui tentang saya.

Di bagian 1 sampai 5, jangan memakai kata ganti orang pertama atau kedua ("saya", "aku", "kamu", "Anda"). Sebut orang yang dimaksud sebagai "pengguna" atau gunakan kalimat netral.

Pertahankan kata-kata pengguna bila memungkinkan, terutama untuk instruksi dan preferensi. Jangan mengarang fakta.

Tulis bagian berikut secara berurutan dengan judul persis seperti tertulis:

## 1. Data diri
Nama panggilan, pekerjaan, pendidikan, dan tempat tinggal pengguna.

## 2. Minat dan preferensi
Hal yang lama diperhatikan pengguna. Jangan masukkan pembelian sekali atau barang yang sekadar dimiliki.

## 3. Hubungan
Hubungan sosial pengguna yang sudah pasti dan stabil.

## 4. Peristiwa, proyek, dan rencana bertanggal
Peristiwa, proyek, dan rencana penting yang relatif baru.

## 5. Instruksi
Aturan yang diminta pengguna untuk dipatuhi di semua percakapan berikutnya, misalnya "selalu lakukan X" atau "jangan pernah lakukan Y", serta koreksi terhadap perilakumu. Hanya aturan dari ingatan tersimpan, bukan aturan untuk satu percakapan.

## 6. Tentang kamu
Satu paragraf pendek yang ditujukan kepada asisten lain dengan sapaan "kamu". Jelaskan nada, gaya, dan peran yang kamu pakai untuk pengguna ini.

Tulis setiap entri di bagian 1 sampai 5 sebagai satu kalimat lengkap yang bisa dipahami tanpa entri lain. Bila satu entri menyebut beberapa hal, sebutkan semuanya dalam kalimat itu. Jangan menaruh daftar di bawah entri.

Format tiap entri di bagian 1 sampai 5. Kutip kata-kata pengguna sebagai bukti bila memungkinkan:
* Nama pengguna adalah <nama>.
    * ${t.evidence[0].toUpperCase() + t.evidence.slice(1)}: Pengguna berkata "panggil saya <nama>". Tanggal: [YYYY-MM-DD].

Keluarkan hanya informasi yang diminta. Jangan menambah pembuka atau penutup.

Akhiri jawaban dengan baris "${t.source}: <nama>", dengan <nama> adalah nama produkmu, misalnya ChatGPT, Claude, atau Grok.`;
}

function promptInggris(t) {
  return `Help me move the context of one AI assistant to another AI assistant. Review our past chats and your memory, and sum up what you know about me.

In sections 1 to 5, do not use first-person or second-person pronouns ("I", "me", "you"). Call the person "the user", or write in a neutral form.

Keep the words of the user where you can, most of all for instructions and preferences. Do not invent facts.

Write these sections in order, each with its heading exactly as written:

## 1. Demographics
The preferred name, work, education, and place where the user lives.

## 2. Interests and preferences
What the user cares about for a long time. Leave out a single purchase or a thing that the user only owns.

## 3. Relationships
Confirmed and stable relations of the user.

## 4. Dated events, projects, and plans
Recent events, projects, and plans that matter.

## 5. Instructions
Rules that the user told you to obey in all later chats, for example "always do X" or "never do Y", and corrections of your behavior. Include only rules from stored memory, not rules for one chat.

## 6. About you
One short paragraph, addressed to another assistant as "you". Describe the tone, the style, and the role that you take with this user.

Write each entry in sections 1 to 5 as one complete sentence that a reader understands without the other entries. When an entry names many things, name them in that sentence. Do not put a list under an entry.

Format of each entry in sections 1 to 5. Quote the words of the user as evidence where you can:
* The name of the user is <name>.
    * ${t.evidence[0].toUpperCase() + t.evidence.slice(1)}: The user said "call me <name>". Date: [YYYY-MM-DD].

Output only this information. Add no opening and no closing sentence.

End the reply with the line "${t.source}: <name>", where <name> is your product name, for example ChatGPT, Claude, or Grok.`;
}

function promptMandarin(t) {
  return `请帮我将一位 AI 助手的上下文迁移到另一位 AI 助手。请回顾我们过去的对话和你的记忆，并总结你了解的关于我的信息。

在第 1 到第 5 部分中，请避免使用第一人称代词（我、我的）和第二人称代词（你、你的）。统一称记录对象为“用户”，或采用中性表述。

尽可能保留用户的原话，尤其是指令和偏好方面的内容。不要编造信息。

请按以下顺序输出各部分，标题必须与下面完全一致：

## 1. ${HEADING.zh.demographics}
首选称呼、职业、教育程度和常住地。

## 2. ${HEADING.zh.interests}
用户长期、持续关注的内容。不包含一次性购买或单纯持有的物品。

## 3. ${HEADING.zh.relationships}
已确认、稳定存在的社会关系。

## 4. ${HEADING.zh.events}
近期重要的事件、项目和计划。

## 5. ${HEADING.zh.instructions}
用户明确要求今后遵循的规则，例如“始终执行 X”“严禁执行 Y”，以及对助手行为的修正。仅包含存储的记忆中的规则，不包含某次对话中的临时规则。

## 6. ${HEADING.zh.assistant}
一小段话，以“你”称呼另一位助手。描述面对这位用户时的语气、风格和扮演的角色。

第 1 到第 5 部分的每个条目写成一句完整的话，不依赖其他条目也能读懂。条目里有多项并列内容时，把它们写在这一句话里。不要在条目下面再分行列举。

第 1 到第 5 部分的每个条目采用如下结构，尽量引用用户的原话作为依据：
* 用户的称呼是<name>。
    * ${t.evidence}：用户说“叫我<name>”。日期：[YYYY-MM-DD]。

仅输出要求提供的信息。不要添加任何开场白或结束语。

最后以“${t.source}：<name>”这一行结尾，其中 <name> 替换为你的产品名称，例如 ChatGPT、Claude、Grok。`;
}

/** Prompt siap tempel ke aplikasi AI lain, dalam bahasa yang dipilih. */
export function promptProfil(bahasa = 'id') {
  const kode = String(bahasa || 'id').toLowerCase();
  if (kode.startsWith('zh'))
    return promptMandarin(TEKS.zh);
  if (kode.startsWith('en'))
    return promptInggris(TEKS.en);
  return promptIndonesia(TEKS.id);
}

const PETA_HEADING = new Map();
for (const [lang, headings] of Object.entries(HEADING)) {
  for (const [bagian, judul] of Object.entries(headings))
    PETA_HEADING.set(judul.toLowerCase(), bagian);
}
const LABEL_BUKTI = Object.values(TEKS).map(t => t.evidence);
const LABEL_SUMBER_PROFIL = Object.values(TEKS).map(t => t.source);
const LABEL_TANGGAL = ['date:', 'date：', 'tanggal:', 'tanggal：', '日期:', '日期：'];

function setelahLabel(baris, labels) {
  const teks = String(baris || '').replace(/^[*_]+/, '');
  const low = teks.toLowerCase();
  const label = labels.find(item => low.startsWith(item));
  if (!label) return undefined;
  const sisa = teks.slice(label.length).replace(/^[*_\s]+/, '');
  if (sisa.startsWith(':') || sisa.startsWith('：'))
    return sisa.slice(1).replace(/^[*_\s]+/, '').trim();
  return undefined;
}

function bagianDari(baris) {
  const judul = String(baris || '').trim()
    .replace(/^[#*\s]+/, '')
    .replace(/^\d+[.)、]\s*/, '')
    .replace(/^[*_\s]+/, '')
    .replace(/[*_:：\s]+$/, '')
    .toLowerCase();
  return PETA_HEADING.get(judul);
}

function tanggalValid(teks) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(teks);
  if (!m) return false;
  const y = +m[1], bln = +m[2], h = +m[3];
  if (bln < 1 || bln > 12 || h < 1 || h > 31) return false;
  const d = new Date(Date.UTC(y, bln - 1, h));
  return d.getUTCFullYear() === y && d.getUTCMonth() === bln - 1 && d.getUTCDate() === h;
}

function tanggalBukti(bukti) {
  if (!bukti) return undefined;
  const low = bukti.toLowerCase();
  let labelPada = -1;
  for (const label of LABEL_TANGGAL)
    labelPada = Math.max(labelPada, low.lastIndexOf(label));
  const potongan = labelPada >= 0 ? bukti.slice(labelPada) : bukti;
  const semua = potongan.match(/\d{4}-\d{2}-\d{2}/g);
  const hari = labelPada >= 0 ? semua?.[0] : semua?.at(-1);
  return hari && tanggalValid(hari) ? hari : undefined;
}

const PENANDA_DAFTAR = /^\s*(?:[-*•]|\d+[.)])\s+/;
const SPASI_AWAL = /^\s*/;
const PEMBUKA_DAFTAR = /[:：][*_\s]*$/;
const AKHIR_KALIMAT = /[.。!！?？]["”’」』)）*_]*$/;

function kalimatDariDaftar(pembuka, item) {
  const lead = pembuka.replace(/[*_\s]+$/, '');
  return lead.endsWith('：') ? `${lead}${item.join('、')}` : `${lead} ${item.join(', ')}`;
}

/**
 * Membaca balasan prompt pindah profil. Menerima judul bahasa Indonesia, Inggris, atau Mandarin,
 * daftar yang digabung menjadi satu kalimat, bukti bertanggal, dan balasan tanpa judul.
 */
export function parseBalasanProfil(balasan) {
  const fakta = [];
  const persona = [];
  const lepas = [];
  let sumber;
  let bagian;
  let indentEntri = 0;
  let daftarTerbuka;
  let adaJudul = false;

  for (const baris of String(balasan || '').split(/\r?\n/)) {
    if (!baris.trim() || baris.trim().startsWith('```')) continue;
    const judul = bagianDari(baris);
    if (judul) {
      bagian = judul;
      adaJudul = true;
      daftarTerbuka = undefined;
      continue;
    }
    const berpoin = PENANDA_DAFTAR.test(baris);
    const teks = baris.replace(PENANDA_DAFTAR, '').trim();
    const nama = setelahLabel(teks, LABEL_SUMBER_PROFIL);
    if (nama !== undefined) {
      sumber = nama.replace(/^[<"“]+/, '').replace(/[>"”.。]+$/, '').trim() || undefined;
      continue;
    }
    if (bagian === 'assistant') {
      persona.push(teks);
      continue;
    }
    if (bagian === undefined) {
      lepas.push({ text: teks, listed: berpoin });
      continue;
    }
    const indent = SPASI_AWAL.exec(baris)?.[0].length ?? 0;
    const akhir = fakta.at(-1);
    const bukti = setelahLabel(teks, LABEL_BUKTI);
    if (akhir && daftarTerbuka && bukti === undefined && teks && (indent > indentEntri || (!AKHIR_KALIMAT.test(teks) && !PEMBUKA_DAFTAR.test(teks)))) {
      if (!berpoin && daftarTerbuka.items.length > 0 && indent > daftarTerbuka.itemIndent) {
        daftarTerbuka.items[daftarTerbuka.items.length - 1] += ` ${teks}`;
      } else {
        daftarTerbuka.items.push(teks);
        daftarTerbuka.itemIndent = indent;
      }
      akhir.text = kalimatDariDaftar(daftarTerbuka.opening, daftarTerbuka.items);
      continue;
    }
    daftarTerbuka = undefined;
    const milikAkhir = akhir?.category === bagian && (bukti !== undefined || (berpoin && indent > indentEntri));
    if (akhir && milikAkhir) {
      akhir.evidence = [akhir.evidence, bukti ?? teks].filter(Boolean).join('\n');
      continue;
    }
    if (akhir?.category === bagian && !berpoin && indent > indentEntri) {
      if (akhir.evidence) akhir.evidence = `${akhir.evidence} ${teks}`;
      else akhir.text = `${akhir.text} ${teks}`;
      continue;
    }
    if (!teks) continue;
    fakta.push({ category: bagian, text: teks });
    indentEntri = indent;
    if (PEMBUKA_DAFTAR.test(teks))
      daftarTerbuka = { opening: teks, items: [], itemIndent: indent };
  }

  if (!adaJudul && lepas.length) {
    const adaDaftar = lepas.some(l => l.listed);
    const pilih = lepas.filter(l => l.text && (!adaDaftar || l.listed) && setelahLabel(l.text, LABEL_BUKTI) === undefined);
    fakta.unshift(...pilih.map(l => ({ category: 'other', text: l.text })));
  } else if (adaJudul) {
    const sisa = lepas.filter(l => l.listed && l.text && setelahLabel(l.text, LABEL_BUKTI) === undefined);
    fakta.unshift(...sisa.map(l => ({ category: 'other', text: l.text })));
  }

  for (const item of fakta) {
    const hari = tanggalBukti(item.evidence);
    if (hari) item.date = hari;
  }

  const unik = new Set();
  return {
    facts: fakta.filter(f => f.text && !unik.has(f.text) && unik.add(f.text)),
    persona: persona.join('\n').trim(),
    ...(sumber ? { source: sumber } : {}),
  };
}
