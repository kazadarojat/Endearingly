// Orkestrasi percakapan Ringly: alur dengar → pikir → jawab → suara.
// Semua layanan lain (otak, memori, emosi, izin, sensor, TTS, UI) disuntikkan lewat env.
import {segar} from './pengamatan.js';

export function buatPercakapan(e) {
  let penghenti = null;
  const {S, M} = e;
  const sinyalGabung = (a, b) => b ? AbortSignal.any([a, b]) : a;
  const giliran = () => e.giliran();

  function hentikan() {
    if (!S.talking && !S.busy) return;
    penghenti?.abort();
    penghenti = null;
    e.giliranBaru();
    S.busy = false;
    S.talking = false;
    S.loading = false;
    S.emoUntil = 0;
    S.kameraDiCloud = null;
    e.hentikanSuara();
    M.mulaiRespon = 0;
    e.note('Dihentikan.');
    e.micState();
    e.listen();
  }

  // jawaban mengalir dari otak API: kalimat langsung masuk antrean begitu utuh
  async function alirkanJawaban(emoAwal, mine) {
    const ctl = new AbortController();
    penghenti = ctl;
    e.mulaiBicara(null);
    S.loading = true;
    const antrean = e.antreanTeks();
    ctl.signal.addEventListener('abort', () => antrean.batal(), {once: true});
    let emo = emoAwal || null, sisa = '';
    const gambar = e.bisaCloudKamera() ? e.bingkai() : null;
    const penandaGambar = gambar ? {} : null;
    if (penandaGambar) S.kameraDiCloud = penandaGambar;
    const putar = e.ucapkan(antrean.iterator(), () => emo, mine).catch(err => {
      if (mine === giliran()) e.note('Suara gagal: ' + err.message);
    });
    const otak = e.otak(), cfg = e.cfg(), ingatan = e.ingatan();
    try {
      const j = await otak.jawab(cfg, {
        riwayat: S.history,
        gambar,
        suasana: e.suasanaOtak(),
        konteks: e.konteksOtak(),
        persona: ingatan?.keadaan()?.persona,
        signal: ctl.signal,
        onTeks: (delta, total, emoBaru) => {
          if (emoBaru && emoBaru !== emo) { emo = emoBaru; e.setEmo(emo, 8000); }
          const rapikan = t => e.sikapAman ? e.sikapAman(t) : t;
          e.say('Ringly: ' + rapikan(total));
          if (!delta) return;
          const [kalimat, tenda] = e.potongKalimat(sisa + delta, false);
          sisa = tenda;
          if (kalimat.length) antrean.dorong(Array.isArray(kalimat) ? kalimat.map(rapikan) : rapikan(kalimat));
        },
      });
      if (mine !== giliran()) { antrean.batal(); return; }
      const rapikan = t => e.sikapAman ? e.sikapAman(t) : t;
      const [ekor] = e.potongKalimat(sisa, true);
      if (ekor.length) antrean.dorong(Array.isArray(ekor) ? ekor.map(rapikan) : rapikan(ekor));
      antrean.tutup();
      emo = j.emosi || emo;
      if (emo) e.setEmo(emo, 8000);
      const teksAman = rapikan(j.teks);
      let baru = 0;
      if (ingatan?.siap() && e.boleh('simpan')) {
        for (const f of j.ingat.slice(0, 1)) {
          try { if (await ingatan.tambahFakta(f)) baru++; }
          catch (err) { e.memoStatus('Catatan belum tersimpan: ' + err.message, true); }
        }
      }
      if (mine !== giliran()) return;
      if (baru) { e.tampilMemori(); e.memoStatus(baru + ' catatan baru diingat di SQLite.'); }
      await e.catatRiwayat('assistant', teksAman);
      if (mine !== giliran()) return;
      S.busy = false;
      if (penghenti === ctl) penghenti = null;
      await putar;
      e.selesaiBicara(emo, mine);
    } catch (err) {
      antrean.batal();
      if (penghenti === ctl) penghenti = null;
      if (ctl.signal.aborted || err?.name === 'AbortError') return;
      if (mine === giliran()) {
        S.talking = false;
        S.loading = false;
        e.hentikanSuara();
      }
      throw err;
    } finally {
      if (penandaGambar && S.kameraDiCloud === penandaGambar) S.kameraDiCloud = null;
    }
  }

  // Ollama lokal (cadangan kalau kunci API belum diatur atau cloud dimatikan)
  function promptLokal() {
    const otak = e.otak();
    return (otak?.sistem(e.suasanaOtak(), e.konteksOtak(), e.ingatan()?.keadaan()?.persona) || 'Kamu Ringly, program komputer. Jawab singkat dalam bahasa Indonesia.') + '\nUntuk jawaban lokal ini, jangan tulis penanda ekspresi atau ingat; jawab teks biasa.';
  }
  async function jawabLokal(t) {
    if (!S.model) return e.simpleReply(t);
    const ctl = penghenti = new AbortController();
    try {
      const r = await fetch('http://localhost:11434/api/chat', {method:'POST', signal: sinyalGabung(AbortSignal.timeout(90000), ctl.signal), body: JSON.stringify({
        model: S.model, stream:false,
        messages:[{role:'system', content: promptLokal()}, ...S.history]})});
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const answer = (await r.json()).message?.content?.trim();
      if (answer) return answer;
    } catch (err) {
      if (ctl.signal.aborted) { const error = new Error('dibatalkan'); error.name = 'AbortError'; throw error; }
    } finally { if (penghenti === ctl) penghenti = null; }
    return e.simpleReply(t);
  }

  async function jawabAgent(mine) {
    const ctl = penghenti = new AbortController();
    const cfg = e.cfg(), ingatan = e.ingatan();
    const gambar = e.bisaCloudKamera() ? e.bingkai() : null;
    const penandaGambar = gambar ? {} : null;
    if (penandaGambar) S.kameraDiCloud = penandaGambar;
    try {
      const j = await e.agent().jalankan(cfg, {memori: ingatan, konteks: e.konteksMultimodal(), riwayat: S.history,
        gambar, suasana: e.suasanaOtak(), signal: ctl.signal,
        setuju: e.persetujuanTool, onStatus: t => { if (mine === giliran()) e.$('agentstatus').textContent = t; }});
      if (mine !== giliran()) return;
      await e.catatRiwayat('assistant', j.teks);
      if (mine !== giliran()) return;
      e.tampilModelPengguna();
      e.$('agenthasil').textContent = j.evaluasi ? JSON.stringify(j.evaluasi, null, 2) : 'Jawaban tanpa tindakan.';
      e.$('agentstatus').textContent = 'Agent selesai; tinjau hasil tindakan di atas.';
      S.busy = false;
      await e.speak(j.teks, j.emosi);
    } finally {
      if (penandaGambar && S.kameraDiCloud === penandaGambar) S.kameraDiCloud = null;
      if (penghenti === ctl) penghenti = null;
    }
  }

  async function hear(t, pengamatan = null) {
    if (!t.trim() || S.busy || S.talking) return;
    if (pengamatan?.sumber === 'mikrofon' && !segar(pengamatan)) {
      return e.note('Transkripsi lama diabaikan; tidak dianggap ucapan baru.');
    }
    if (!e.siapMemori()) return e.note('Tunggu pemuatan memori lokal.');
    let mine = e.giliranBaru();
    S.busy = true;
    e.say('Kamu: ' + t);
    S.lastHeard = Date.now();
    if (pengamatan?.sumber === 'mikrofon' && segar(pengamatan)) {
      S.pengamatanSuara = pengamatan;
      S.ucapan = t; S.ucapanAt = pengamatan.waktu;
    } else {
      // teks ketikan bukan ucapan mikrofon; jangan bawa transkripsi lama sebagai ucapan baru
      S.pengamatanSuara = null; S.ucapan = null; S.ucapanAt = 0;
    }
    const emo = e.feel(t);
    if (emo) e.setEmo(emo, 2500);
    await e.catatRiwayat('user', t);
    if (mine !== giliran()) return;
    await e.ubahRasa(t);
    if (mine !== giliran()) return;
    await e.perbaruiProfil();
    if (mine !== giliran()) return;
    e.tampilModelPengguna();
    const ingatan = e.ingatan(), agent = e.agent(), cfg = e.cfg(), otak = e.otak();
    if (ingatan?.keadaan()?.izin.agent) {
      try {
        if (!e.boleh('teks', 'cloud')) throw new Error('Izin kirim teks ke cloud dimatikan');
        if (!e.boleh('simpan')) throw new Error('Mode agent membutuhkan izin menyimpan lokal');
        if (!cfg || !otak?.siap(cfg)) throw new Error('Mode agent membutuhkan API key dan model dengan tool calling');
        await jawabAgent(mine);
      } catch (err) {
        if (mine !== giliran()) return;
        S.busy = false; S.talking = false; S.loading = false;
        e.note('Agent berhenti: ' + err.message + '. Tidak mengulang tindakan secara otomatis.');
        e.$('agentstatus').textContent = 'Agent berhenti; tinjau hasil sebelum mencoba lagi.';
        e.listen();
      }
      return;
    }
    if (cfg && otak?.siap(cfg) && e.boleh('teks', 'cloud')) {
      try { await alirkanJawaban(emo, mine); return; }
      catch (err) {
        if (mine !== giliran()) return;
        mine = e.giliranBaru();
        S.talking = false; S.loading = false;
        e.note('Otak API gagal (' + err.message + '), pakai jawaban lokal');
      }
    } else if (cfg && otak?.siap(cfg) && !e.boleh('teks', 'cloud')) {
      e.note('Izin kirim teks ke cloud mati, pakai jawaban lokal.');
    }
    try {
      const answer = await jawabLokal(t);
      if (mine !== giliran()) return;
      await e.catatRiwayat('assistant', answer);
      if (emo) await e.tunda(900);
      if (mine !== giliran()) return;
      S.busy = false;
      e.speak(answer);
    } catch (err) {
      if (mine !== giliran()) return;
      S.busy = false;
      if (err?.name !== 'AbortError') e.note('Gagal menjawab: ' + err.message);
      e.listen();
    }
  }

  return {
    hear, hentikan, alirkanJawaban, jawabLokal, jawabAgent,
    get penghenti() { return penghenti; },
  };
}
