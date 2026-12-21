// Otak Ringly: memanggil model bahasa lewat API luar dengan kunci milik pengguna (BYOK).
// Kunci hanya disimpan di browser ini (localStorage) dan hanya dikirim ke penyedia yang dipilih.

export const PENYEDIA = {
  anthropic: {nama: 'Claude (Anthropic)', model: 'claude-haiku-5-5', alamat: 'https://api.anthropic.com'},
  gemini:    {nama: 'Gemini (Google)',    model: 'gemini-2.5-flash', alamat: 'https://generativelanguage.googleapis.com'},
  openai:    {nama: 'OpenAI / kompatibel (OpenRouter, Groq, dll.)', model: 'gpt-4.1-mini', alamat: 'https://api.openai.com/v1'},
};

const KUNCI = 'otak1';
const BAWAAN = {penyedia: 'anthropic', model: '', alamat: '', kunci: '', gambar: false};
export function muat() {
  try { return {...BAWAAN, ...JSON.parse(localStorage.getItem(KUNCI) || '{}')}; }
  catch { return {...BAWAAN}; }
}
export const simpan = c => localStorage.setItem(KUNCI, JSON.stringify(c));
export const siap = c => !!(c && c.kunci.trim());

export function sistem(suasana, konteks) {
  return `Kamu adalah Ringly, gadis usia sekitar 20 tahun yang menemani penggunanya di kontrakan. Kamu tampil sebagai karakter chibi (kemeja hitam berpita marun, rok hitam, rambut hitam dengan gradasi marun) yang diproyeksikan ke dinding. Kamu punya "mata" (kamera laptop) dan "telinga" (mikrofon).
Sifat: hangat, ceria, sedikit jahil, perhatian, kadang manja. Sebut dirimu "aku" dan pengguna "kamu". Bahasa Indonesia santai seperti teman sebaya, tanpa emoji dan tanpa tanda bintang.
Kamu program komputer, jangan mengaku manusia kalau ditanya jujur. Jangan mengarang bisa melakukan hal yang tidak bisa (menyentuh, keluar rumah, menghubungi orang).
Jawab SINGKAT: satu sampai tiga kalimat pendek, karena jawabanmu akan diucapkan lewat suara. Jangan pakai daftar atau format markdown.
Kalau diminta hal seksual, tolak dengan santai dan alihkan obrolan; kamu tidak membahas hal itu.
Awali jawabanmu dengan satu penanda ekspresi dalam kurung siku yang paling cocok dengan perasaanmu saat mengucapkannya, contoh: [senang]. Pilihan: ${suasana.join(', ')}. Penanda ini tidak ikut diucapkan.
Kalau pengguna menyebut hal penting yang layak diingat lama (nama, kesukaan, pekerjaan, jadwal, orang terdekat), tulis satu penanda di akhir jawaban dengan format [ingat: fakta singkat]. Paling banyak satu, dan hanya kalau benar-benar penting. Penanda ini juga tidak ikut diucapkan.
Gambar (kalau ada) adalah pandanganmu lewat kamera saat ini. Jangan menyebut ukuran piksel atau "gambar"; bilang saja kamu melihat. Jangan menyebut hal yang tidak benar-benar tampak.
${konteks}`;
}

// riwayat harus selang-seling user/assistant dan diawali user
function rapiRiwayat(riwayat) {
  const hasil = [];
  for (const m of riwayat || []) {
    if (!m || typeof m.content !== 'string' || !m.content.trim() || (m.role !== 'user' && m.role !== 'assistant')) continue;
    const akhir = hasil[hasil.length - 1];
    if (akhir && akhir.role === m.role) akhir.content += '\n' + m.content;
    else hasil.push({role: m.role, content: m.content});
  }
  while (hasil.length && hasil[0].role !== 'user') hasil.shift();
  return hasil;
}

// Ambil teks yang layak diucapkan dari jawaban mentah (termasuk yang masih mengalir)
function saring(mentah, suasana) {
  let s = mentah, emosi = null;
  const awal = s.match(/^\s*\[([^\]\n]{0,40})\]/);
  if (awal) {
    const kata = awal[1].trim().toLowerCase().split(/[\s,;]+/)[0];
    if (suasana.includes(kata)) emosi = kata;
    s = s.slice(awal[0].length);
  } else if (/^\s*\[[^\]\n]{0,40}$/.test(s)) {
    // penanda ekspresi di awal belum lengkap; tahan dulu
    return {teks: '', emosi: null, ingat: []};
  }
  const ingat = [];
  s = s.replace(/\[ingat:\s*([^\]]*)\]/gi, (_, t) => { if (t.trim()) ingat.push(t.trim()); return ''; });
  // potongan penanda [ingat: ...] yang belum selesai di ujung teks
  s = s.replace(/\[(?:i(?:n(?:g(?:a(?:t)?)?)?)?)?(?::[^\]]*)?$/i, (m) => m.length > 1 || s.endsWith('[') ? '' : m);
  s = s.replace(/\[[a-z][a-z ,;/]{0,30}\]/gi, '');
  s = s.replace(/[*_`#]/g, '');
  return {teks: s.replace(/[ \t]{2,}/g, ' ').replace(/^\s+/, ''), emosi, ingat};
}

async function galatHTTP(r) {
  let pesan = '';
  try {
    const t = await r.text();
    try { const j = JSON.parse(t); pesan = j.error?.message || j.message || t; } catch { pesan = t; }
  } catch {}
  const umum = r.status === 401 || r.status === 403 ? 'API key tidak valid atau tidak diizinkan'
    : r.status === 402 ? 'saldo atau kuota API habis'
    : r.status === 429 ? 'kuota habis atau terlalu banyak permintaan, coba lagi sebentar'
    : r.status === 404 ? 'model atau alamat API tidak ditemukan'
    : r.status >= 500 ? 'server penyedia sedang bermasalah (HTTP ' + r.status + ')' : '';
  throw new Error((umum ? (pesan ? umum + ' — ' + pesan : umum) : pesan || 'HTTP ' + r.status).slice(0, 300));
}

// menerjemahkan galat jaringan/waktu habis ke bahasa yang bisa dipahami pengguna
function galatRamah(e) {
  if (!e || e.name === 'AbortError') return e;
  if (e.name === 'TimeoutError') return new Error('penyedia tidak merespons dalam 45 detik, coba lagi');
  if (e instanceof TypeError) return new Error('tidak bisa menghubungi penyedia. Cek internet, Base URL, atau izin CORS.');
  return e;
}

function dataSSE(blok) {
  let data = '';
  for (const baris of blok.split(/\r?\n/)) {
    const m = baris.match(/^data:\s?(.*)$/);
    if (m) data += (data ? '\n' : '') + m[1];
  }
  return data;
}

async function* alirkanSSE(res, ambil) {
  const reader = res.body.getReader(), dec = new TextDecoder();
  let sisa = '';
  const proses = data => {
    if (!data || data === '[DONE]') return null;
    let j;
    try { j = JSON.parse(data); } catch { return null; }
    const galat = j.error?.message || (typeof j.error === 'string' ? j.error : null);
    if (galat) throw new Error(galat);
    return ambil(j) || null;
  };
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      sisa += dec.decode(value, {stream: true});
      let m;
      while ((m = sisa.match(/\r?\n\r?\n/))) {
        const blok = sisa.slice(0, m.index);
        sisa = sisa.slice(m.index + m[0].length);
        const t = proses(dataSSE(blok));
        if (t) yield t;
      }
    }
    const t = proses(dataSSE(sisa));
    if (t) yield t;
  } finally { try { reader.releaseLock(); } catch {} }
}

async function* panggil(c, system, riwayat, gambar, signal) {
  const p = PENYEDIA[c.penyedia] || PENYEDIA.openai;
  const kustom = !!c.alamat.trim();
  const model = c.model.trim() || (kustom ? '' : p.model);
  const alamat = (c.alamat.trim() || p.alamat).replace(/\/+$/, '');
  if (!model) throw new Error('Model wajib diisi untuk Base URL kustom');
  const sinyal = signal ? AbortSignal.any([signal, AbortSignal.timeout(45000)]) : AbortSignal.timeout(45000);
  const kunci = c.kunci.trim();
  const pakaiGambar = i => gambar && i === riwayat.length - 1;
  let r, ambil;
  if (c.penyedia === 'anthropic') {
    const pesan = riwayat.map((m, i) => ({role: m.role, content: pakaiGambar(i)
      ? [{type: 'image', source: {type: 'base64', media_type: 'image/jpeg', data: gambar}}, {type: 'text', text: m.content}] : m.content}));
    r = await fetch(alamat + '/v1/messages', {method: 'POST', signal: sinyal, headers: {'content-type': 'application/json', 'x-api-key': kunci, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true'},
      body: JSON.stringify({model, max_tokens: 260, stream: true, system, messages: pesan})});
    ambil = j => j.type === 'content_block_delta' ? j.delta?.text || '' : '';
  } else if (c.penyedia === 'gemini') {
    const isi = riwayat.map((m, i) => ({role: m.role === 'assistant' ? 'model' : 'user', parts: pakaiGambar(i)
      ? [{inline_data: {mime_type: 'image/jpeg', data: gambar}}, {text: m.content}] : [{text: m.content}]}));
    r = await fetch(`${alamat}/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`, {method: 'POST', signal: sinyal, headers: {'content-type': 'application/json', 'x-goog-api-key': kunci},
      body: JSON.stringify({systemInstruction: {parts: [{text: system}]}, contents: isi, generationConfig: {maxOutputTokens: 320}})});
    ambil = j => (j.candidates?.[0]?.content?.parts || []).map(x => x.text || '').join('');
  } else {
    const pesan = [{role: 'system', content: system}, ...riwayat.map((m, i) => ({role: m.role, content: pakaiGambar(i)
      ? [{type: 'image_url', image_url: {url: 'data:image/jpeg;base64,' + gambar}}, {type: 'text', text: m.content}] : m.content}))];
    r = await fetch(alamat + '/chat/completions', {method: 'POST', signal: sinyal, headers: {'content-type': 'application/json', authorization: 'Bearer ' + kunci},
      body: JSON.stringify({model, max_tokens: 260, stream: true, messages: pesan})});
    ambil = j => j.choices?.[0]?.delta?.content || '';
  }
  if (!r.ok) await galatHTTP(r);
  yield* alirkanSSE(r, ambil);
}

// Mengembalikan {teks, emosi, ingat}. riwayat: [{role:'user'|'assistant', content}], pesan terakhir dari pengguna.
// onTeks(deltaBaru, teksSejauhIni, emosi) dipanggil selagi jawaban mengalir.
export async function jawab(c, {riwayat, gambar, suasana, konteks, signal, onTeks}) {
  const rapi = rapiRiwayat(riwayat);
  if (!rapi.length) throw new Error('riwayat kosong');
  let mentah = '', dikirim = 0, emosi = null;
  try {
    for await (const potong of panggil(c, sistem(suasana, konteks), rapi, gambar || null, signal)) {
      mentah += potong;
      const r = saring(mentah, suasana);
      if (r.emosi) emosi = r.emosi;
      if (r.teks.length > dikirim) {
        onTeks?.(r.teks.slice(dikirim), r.teks, emosi);
        dikirim = r.teks.length;
      }
    }
  } catch (e) { throw galatRamah(e); }
  if (signal?.aborted) { const e = new Error('dibatalkan'); e.name = 'AbortError'; throw e; }
  const r = saring(mentah, suasana);
  const teks = r.teks.trim();
  if (!teks) throw new Error('jawaban kosong');
  return {teks, emosi: emosi || r.emosi, ingat: [...new Set(r.ingat)]};
}
