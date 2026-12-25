# Referensi & Arah Pengembangan Ringly

Status: M8–M13 sudah diimplementasikan dan diuji (per 2026-12-25); dokumen ini menjadi catatan perencanaan dan ringkasan status. Lihat bagian *Status implementasi* di bawah.
Tanggal analisis: 2026-12-25. Lisensi diverifikasi dari file `LICENSE` tiap repositori pada tanggal tersebut.

Lima referensi yang dianalisis:

1. [zeekk0/OpenAmika](https://github.com/zeekk0/OpenAmika) — 2D Live2D companion
2. [getkyndred.com](https://getkyndred.com/) — produk komersial AI companion
3. [moeru-ai/airi](https://github.com/moeru-ai/airi) — AI VTuber / cyber living
4. [heshengtao/super-agent-party](https://github.com/heshengtao/super-agent-party) — desktop companion + agent
5. [liupig/xiaokeai](https://github.com/liupig/xiaokeai) — 3D AI companion + transparent desktop pet

---

## 1. Ringkasan eksekutif

Ringly saat ini sudah kuat di **kejujuran data dan kendali izin** (matriks izin sumber × tujuan, observasi dengan masa berlaku, simulasi emosi, memori SQLite yang bisa diekspor, agent tool yang selalu minta persetujuan) serta **variasi renderer** (Chibi, Kaomoji, Live2D mesh-rig, Hiyori opsional, 3D VRM, Nyata). Yang belum dimiliki Ringly dibanding kelima referensi adalah:

- **Kendali pengguna atas isi memori dan percakapan** yang setara kelas produk (lihat/edit/hapus per item, rewind, replay kalimat dengan emosi lain).
- **Kehadiran fisik di desktop** (jendela transparan always-on-top), selama ini Ringly hanya hidup di tab browser.
- **Persona berlapis / kartu karakter** dan "sudut pandang" karakter yang lebih tegas.
- **Ekosistem tool/ekstensi** di luar tool memori lokal.
- **Lip-sync/animasi yang benar-benar mengikuti ucapan** (bukan hanya amplitudo RMS) dan pengalaman suara real-time (barge-in).

Arah pengembangan yang diusulkan: **memperdalam kedalaman hubungan (memori + kendali percakapan + persona) lebih dulu, baru memperluas kehadiran (desktop pet) dan ekosistem (tools/MCP)** — semuanya di bawah prinsip local-first, opt-in, dan batas izin yang sudah ada. Kontrol komputer penuh, agent otonom latar belakang, dan integrasi pesan instan/livestream **tidak** diadopsi.

---

## 2. Analisis per referensi

### 2.1 OpenAmika — `zeekk0/OpenAmika`
- **Lisensi:** MIT (Copyright (c) 2026 MekaHime Inc.).
- **Posisi:** Live2D anime companion yang berjalan lokal di PC (Python 3.11/3.12, OpenRouter atau Ollama penuh), dengan fokus pada *hidup bersama di kota pengguna*.
- **Kekuatan:**
  - Pemisahan tegas "apa yang dilihat/dikendalikan" ke tabel izin dengan sakelar per kemampuan: mikrofon, kamera (deskripsi lokal yang dikirim ke otak, bukan gambar), berbagi layar, helper agent (Hermes/nanoMuse), IoT Zigbee, Discord/Telegram.
  - **Desktop pet mode** (`pet.py`) dengan sakelar yang sama; kamera/layar tetap menyala saat pindah ke jendela desktop.
  - Memori dengan "Wipe memory" + cadangan otomatis, mode degraded yang jujur ("Memory: running degraded").
  - Transparansi biaya: tile *Session cost*, panduan model lokal vs semi-lokal, peringatan model < 27B "kehilangan karakter".
  - Daftar model yang pernah diuji + ekspektasi VRAM.
- **Pola yang layak diadopsi Ringly:** tabel kemampuan × sakelar sebagai ringkasan izin; status kesehatan sistem yang eksplisit (hijau/kuning) di header; "Wipe memory" dengan cadangan; transparansi biaya/token; desktop pet mode yang mewarisi izin yang sama.
- **Batas:** jangan menyalin kode/aset secara langsung tanpa atribusi; arsitektur Python multi-proses dan unduhan ~40 GB tidak cocok dengan Ringly yang ringan.

### 2.2 Kyndred — `getkyndred.com`
- **Lisensi:** proprietary / komersial tertutup. **Hanya pola produk dan UX yang boleh dijadikan inspirasi; jangan menyalin kode, teks, aset, atau karakter.**
- **Posisi:** produk web berlangganan: "AI characters with real presence — real-time generative animation, emotional voice, and living memory."
- **Kekuatan:**
  - Animasi wajah, bibir, dan gestur mengikuti ucapan secara real-time (Live2D Cubism + PixiJS; sebagian karakter hanya portrait + suara).
  - **Memori yang bisa diperiksa, diedit, dan dihapus** oleh pengguna (nama, minggu, hal yang membuat gugup).
  - "They have a point of view": karakter punya humor, mood, batas, dan opini sendiri.
  - Onboarding email tanpa password; izin mikrofon diminta sekali; pengalaman panggilan suara (tap-to-call).
  - Meter "energy" transparan (pesan ≈1%, balasan suara ≈10%, isi ulang harian) dan tier berbayar yang membuka foto/kamera/berbagi layar.
  - Disclosure "Every character is an AI. What they say is fiction."; batas konten (flirt boleh, eksplisit tidak).
  - Klaim privasi: tidak menjual data, tidak melatih model dengan percakapan, bisa hapus akun.
- **Pola yang layak diadopsi Ringly:** panel memori yang bisa diedit/dihapus per item; sudut pandang + batas karakter yang eksplisit; disclosure AI yang selalu tampak (Ringly sudah punya di mode Nyata, perluas ke persona/chat); opt-in bertingkat untuk kamera/layar; transparansi pemakaian (untuk BYOK: estimasi token/biaya sesi).
- **Batas:** Ringly tidak memakai akun, langganan, metrik "energy", atau analitik pihak ketiga. Fitur berbayar Kyndred tidak relevan untuk ditiru.

### 2.3 AIRI — `moeru-ai/airi`
- **Lisensi:** MIT (Copyright (c) 2024-PRESENT Neko Ayaka). Repositori sangat aktif (~5.400 commit, rilis v0.16.x).
- **Posisi:** "self-hosted, you-owned Grok Companion" — VTuber AI yang bisa main game (Minecraft/Factorio), voice chat real-time, dipakai di web, desktop, dan mobile.
- **Kekuatan:**
  - Arsitektur monorepo rapi: *Stage* (Web / Tamagotchi desktop / Pocket mobile) di atas paket bersama (`stage-ui`, `core-agent`, `core-character`, `pipelines-audio`, renderer Live2D & three.js) dan *channel* server-sdk untuk integrasi (Discord, Minecraft, dll.).
  - **Stage Tamagotchi**: jendela desktop transparan dengan Live2D/VRM, plus eksperimen engine Godot.
  - Ears: input browser/Discord, ASR sisi klien, deteksi bicara sisi klien. Mouth: multi-provider TTS (ElevenLabs, Azure, OpenAI-compatible, Kokoro lokal). Body: auto blink, auto look-at, idle eye movement untuk VRM dan Live2D.
  - Memori in-browser (DuckDB WASM/pglite) dan inferensi lokal WebGPU.
  - Ekosistem sub-proyek: `xsai` (provider LLM), `unspeech` (proxy ASR/TTS seragam), `mcp-launcher`, `webai-realtime-voice-chat` (contoh VAD + STT + LLM + TTS).
  - Dokumentasi publik dan DevLog rutin.
- **Pola yang layak diadopsi Ringly:** pemisahan *stage* (tampilan) dari *domain* dan *pipeline audio* — Ringly sudah mendekati ini lewat kontrak renderer; lanjutkan dengan pipeline audio yang bisa diuji terpisah. Kontrak TTS multi-provider dengan fallback. Perilaku idle yang hidup (auto look-at sudah ada; tambah micro-saccade terjadwal — sebagian sudah di Nyata). Roadmap publik dan catatan rilis.
- **Batas:** jangan mengadopsi skala monorepo/Vue/pnpm atau main game; Ringly tetap modul ES statis tanpa bundler.
- **Catatan pembaruan (2026-12-25):** perbandingan lanjutan fitur AIRI dilakukan read-only; implementasi Ringly ditulis ulang secara independen tanpa menyalin kode, prompt, teks, model, atau aset. Ditambahkan secara lokal: impor ekspor obrolan ChatGPT/Claude/DeepSeek/Grok/SillyTavern (JSON/JSONL/ZIP, diproses di browser, ringkasan aditif ke memori, penggantian riwayat aktif atomik setelah konfirmasi), pindah profil dari asisten lain (prompt id/en/zh, parser balasan tidak tepercaya, simpan aditif), filter kata bangun teks transkrip mikrofon (default mati; **bukan** deteksi akustik atau verifikasi suara), dan 6 preset provider tambahan (total 34). Yang sengaja dikecualikan: bot game (Minecraft/Factorio/KSP/Helldivers), bot Discord/Telegram/iMessage/Photon, akun/Flux/sync/pembayaran cloud, vector DB cloud/DuckDB/pglite/inferensi WebGPU, marketplace/host plugin eksekusi, renderer MMD/Spine/Tachie, tangkapan layar/audio sistem kontinu, computer-use MCP, biometrik suara/voiceprint, daftar lengkap 55 provider/Azure/Cloudflare/Bedrock, stiker, platform multi-sesi (Ringly hanya mengganti satu riwayat aktif), mesin suara cloud tambahan (ElevenLabs/Azure/OpenAI TTS/Kokoro), dan ekstra persona/avatar cloud. Detail, batas, dan hasil uji ada di bagian *Paritas AIRI* di bawah.

### 2.4 Super Agent Party — `heshengtao/super-agent-party`
- **Lisensi:** GNU AGPL-3.0 (Copyright (C) 2025 heshengtao; ada juga `LICENSE-third-party`). **Kode AGPL tidak boleh disalin ke Ringly tanpa mengubah lisensi proyek menjadi AGPL. Ambil ide/pola saja dan tulis ulang secara independen.**
- **Posisi:** "all-in-one AI companion" desktop (Python `server.py` + Electron, VRM/live2D via VTube Studio, model THA 2D) dengan kemampuan agent yang sangat luas.
- **Kekuatan:**
  - Desktop Companion: model VRM kustom, aksi, scene 3D; Live2D via VTS; avatar 2D THA.
  - **Mode jendela**: obrolan berukuran ponsel dan kapsul yang menempel di desktop.
  - **Karakter dengan tool MCP sendiri**, *Multi-Role Group Chat* dengan kartu karakter SillyTavern dan memori jangka panjang.
  - *Task Center* (agent latar belakang), *Computer Control* (visi desktop + mouse/keyboard/terminal), AI Browser — semuanya otonom.
  - Integrasi IM sekali klik (QQ, WeChat, Feishu, DingTalk, Telegram, Discord, Slack), livestream (Bilibili, YouTube, Twitch), dan sistem ekstensi (jendela/sidebar terpisah, contoh ekstensi galgame) dengan agent skill pembuat ekstensi.
  - API OpenAI-compatible dan MCP terbuka untuk agent eksternal.
- **Pola yang layak diadopsi Ringly:** mode jendela ringkas (kapsul/obrolan) untuk desktop pet; kartu karakter SillyTavern sebagai format impor; karakter memiliki tool sendiri (dibatasi); API/antarmuka agent eksternal (nanti, opsional).
- **Batas:** **tidak** mengadopsi Computer Control, Task Center otonom, AI Browser, terminal, atau bot IM/livestream sebagai fitur inti. Setiap kemampuan tulis/aksi tetap harus melewati persetujuan satu kali seperti `agent.js` sekarang.
- **Catatan pembaruan (2026-12-25):** batas di atas tetap berlaku untuk fitur inti/default. Permintaan pengguna berikutnya menambahkan **Live Agent** sebagai mode opsional terpisah dari **Live Talk**: tool terminal/desktop/browser, pusat tugas, basis pengetahuan, adaptor jembatan, dan obrolan multi-peran kini tersedia di bawah izin Agent, persetujuan rencana + per aksi, serta default mati untuk kelompok berisiko. Lihat bagian 6 "Implementasi Live Talk / Live Agent" untuk cakupan, batas, dan status jujurnya.

### 2.5 xiaoke.ai — `liupig/xiaokeai`
- **Lisensi:** Apache License 2.0 (Copyright pemilik repo; atribusi & NOTICE wajib bila kode dipakai).
- **Posisi:** "open-source, local-first 3D AI companion and transparent desktop pet" untuk Windows 10+ (Vue 3 + FastAPI + Electron, Three.js/three-vrm, mem0 + Qdrant, SenseVoice/Qwen3-TTS lokal).
- **Kekuatan:**
  - **Transparent desktop pet**: karakter melayang di atas jendela lain, klik-tembus area kosong, bisa digeser/diubah ukuran, mengingat ukuran/posisi/layar/karakter.
  - Panggung 3D dengan PMX/MMD/VRM/GLB, 20 scene latar, kontrol pencahayaan/resolusi/fisika; Live2D sebagai modul opsional (Cubism `.model3.json`).
  - **Performa tersutradarai**: tag emosi, aksi, tarian, kamera, dan stance yang dialirkan bersama balasan; ada *camera review* (setujui kombinasi shot × kamera × stance × gerakan) dan fallback lokal tanpa API key.
  - Persona berlapis: identitas, role-play sementara, waktu, scene, memori, arahan performa; impor/ekspor kartu SillyTavern v1/v2/v3 dan AICC, lorebook berbasis kata kunci, persona pengguna opsional.
  - Memori jangka panjang (mem0 + embedding lokal Qdrant; ekstraksi preferensi, relasi, janji), bisa diperiksa dan dihapus.
  - **Kontrol percakapan**: tinjau transkrip, tulis ulang balasan sebelumnya, *rewind* ke pesan lebih awal, putar ulang kalimat yang sama dengan emosi berbeda tanpa memanggil model lagi.
  - **Interaksi full-duplex**: mendengar saat berbicara, interupsi per kalimat atau antrean, lanjut setelah hening; Silero VAD + WebRTC AEC3.
  - Watch-together dengan model visi lokal (gambar tetap di komputer, proses keluar saat berhenti), reaksi sentuhan per area tubuh, tarot, kenang-kenangan (screenshot/klip), jurnal kehidupan karakter, "Our Space" (aktivitas hidup bersama).
  - Privasi: chat, memori, kenang-kenangan, bobot lokal tetap lokal; integrasi watch/livestream mati secara default; modul fitur bisa dinyalakan/dimatikan satu per satu.
- **Pola yang layak diadopsi Ringly:** kontrol percakapan (rewind, tulis ulang, replay emosi lain); panel memori yang bisa diperiksa/dihapus; full-duplex dengan VAD + AEC dan antrean/interupsi per kalimat; personifikasi berlapis + impor kartu SillyTavern (opsional); modularitas opt-in per fitur; desktop pet transparan click-through; jurnal/kenang-kenangan lokal.

---

## 3. Matriks kapabilitas: referensi vs Ringly

| Kapabilitas | OpenAmika | AIRI | Super Agent Party | xiaokeai | Kyndred | Ringly kini | Target |
|---|---|---|---|---|---|---|---|
| Avatar 2D Live2D / mesh | Live2D | Live2D | VTS | opsional | Live2D | Mesh-rig + Hiyori opsional + vektor | Pertahankan |
| Avatar 3D VRM | – | VRM | VRM | VRM/PMX/GLB | – | VRM 1.0 (satu model) | Pertahankan |
| Desktop pet transparan | ada (`pet.py`) | Stage Tamagotchi | mode kapsul | ada | – | belum (tab browser) | M10 |
| Memori persisten | SQLite + wipe + cadangan | in-browser DB | SQLite | mem0 + Qdrant | ya, bisa diedit | SQLite, ekspor/impor, reset | M8 (edit/hapus per item) |
| Memori bisa diperiksa/diedit per item | sebagian | – | – | ya | ya | belum (hanya catatan/hapus semua) | M8 |
| Kontrol percakapan (rewind/replay) | – | – | – | ya | – | belum | M9 |
| Voice real-time full-duplex (VAD+AEC) | push-to-talk/berhenti | VAD klien | ya | ya | panggilan suara | VAD dasar, tanpa barge-in saat TTS | M9 |
| Lip-sync | audio | audio/viseme | audio | amplitudo audio | generative | amplitudo RMS | M9 (peta viseme) |
| Persona berlapis / kartu karakter | persona tunggal | persona | kartu SillyTavern + grup | kartu ST v1–v3 + AICC | sudut pandang + batas | persona tunggal | M11 |
| Tool agent | helper + IoT + messenger | game/Discord/MCP | MCP + computer control + browser | perintah ringan | – | tool memori lokal, approval | M12 (MCP opsional) |
| Ekstensi / plugin | – | plugin system | sistem ekstensi | modul fitur | – | belum | M12 |
| IM / livestream | Discord/Telegram | Discord/Telegram | 6 IM + 3 live | livestream | – | belum | di luar cakupan |
| Computer control | via helper | game bot | ya (penuh) | – | – | tidak ada | di luar cakupan |
| Observasi lingkungan | kamera + layar (deskripsi lokal) | – | visi desktop | kamera + watch-together lokal | kamera (bayar) | kamera + mikrofon + pengamatan berbatas | pertahankan; layar opsional nanti |
| Privasi local-first | kuat | kuat | lokal | kuat | klaim komersial | kuat + matriks izin | tidak boleh mundur |
| Biaya/akun | BYOK, transparan | BYOK/self-host | self-host | BYOK/self-host | langganan + energy | BYOK/Ollama, tanpa akun | pertahankan tanpa akun |

**Catatan pembaruan (2026-12-25):** baris-baris "di luar cakupan" di atas adalah posisi matriks awal. Mode **Live Agent** opsional kini menyediakan kelompok tool terminal, desktop, browser CDP loopback, pusat tugas, basis pengetahuan, berkas/EPUB, gambar opsional, jembatan webhook keluar, dan obrolan grup multi-peran prompt-level — seluruhnya di balik izin Agent, rencana yang disetujui, persetujuan sekali per aksi non-read-only, dan default mati untuk kelompok berisiko. Integrasi platform (akun bot IM/livestream, marketplace ekstensi, server masuk `/v1`/MCP) tetap berupa adaptor/konfigurasi yang perlu dihubungkan pengguna, bukan layanan siap pakai.

**Pembaruan matriks Paritas AIRI (2026-12-25):**

| Kapabilitas AIRI | Ringly kini | Status |
|---|---|---|
| Impor riwayat chat dari aplikasi AI lain | `impor-chat.js`: ChatGPT/Claude/DeepSeek/Grok/SillyTavern (JSON/JSONL/ZIP), batas ukuran/entri, ringkasan aditif, riwayat aktif atomik | Ditambahkan lokal (hanya satu riwayat aktif) |
| Pindah profil dari asisten lain | Prompt id/en/zh, parser balasan, simpan aditif maks. 40 fakta + catatan gaya, dedupe | Ditambahkan lokal; data tidak tepercaya |
| Kata bangun suara | `bangun.js`: filter teks transkrip mikrofon, default mati, frasa + jendela 3–120 dtk | Ditambahkan sebagai filter teks; deteksi akustik/voiceprint dikecualikan |
| Preset provider luas | 34 template Anthropic/Gemini/OpenAI-compatible (tambah Novita, AIHubMix, 302.AI, Featherless, Z.AI, LM Studio) | Diperluas; katalog penuh/auth khusus/akun cloud dikecualikan |
| Bot game, kanal IM, akun/sync/pembayaran cloud, vector DB/DuckDB/pglite/WebGPU, host plugin eksekusi, MMD/Spine/Tachie, tangkapan layar/audio kontinu, computer-use MCP, stiker, multi-sesi | Tidak diimplementasikan; tetap lokal/BYOK, satu riwayat aktif, satu bingkai layar opt-in | Sengaja dikecualikan |

---

## 4. Prinsip & batas yang tidak boleh dilanggar

Semua rencana di bawah tunduk pada aturan Ringly yang sudah berlaku:

1. **Local-first, tanpa telemetri/akun.** Tidak ada data yang dikirim ke pihak ketiga kecuali ke provider LLM yang dikonfigurasi pengguna dengan izin `cloudTeks`/`cloudKamera`.
2. **Izin eksplisit per sumber × tujuan** (`kebijakan.js`, `ringly-izin-data-v1`). Fitur baru wajib menambah sakelar sendiri dan default-nya aman (off untuk yang berisiko).
3. **Kamera/mikrofon mati atau izin ditolak tidak pernah memblokir chat teks.**
4. **Pengenalan wajah tetap lokal**: hanya embedding numerik di `ringly-kenalan-v1`, tidak diekspor, tidak pernah ke cloud; wajah tak dikenal tidak disimpan.
5. **Kunci API hanya di `localStorage` `otak1`**, tidak pernah dicatat/diekspor.
6. **Setiap aksi/write agent butuh persetujuan satu kali**; tidak ada shell, terminal, atau akses file bebas.
7. **Disclosure AI** selalu tampak di mana pun karakter tampil; karakter adalah fiksi, bukan manusia.
8. **Tanpa konten eksplisit**; batas tegas terhadap perilaku posesif/menggugat (sudah ada di `pendamping.js`, diperluas di M11).
9. **Setiap fitur bisa dimatikan** dan punya jalur fallback; kegagalan renderer tidak mengubah memori/persona/izin.
10. **Tidak ada kode/aset pihak ketiga tanpa lisensi kompatibel.** AGPL (Super Agent Party) dan proprietary (Kyndred) hanya boleh dijadikan pola; MIT/Apache hanya dengan atribusi.
11. **Aset berlisensi proprietary tetap di luar git** (`live2d/`, `vrm/`, `Astri.vrm`).

---

## 5. Rencana pengembangan (M8–M13)

Milestone melanjutkan penomoran README (M0–M7). Urutan prioritas: **M8 → M9 → M10 → M11 → M12 → M13**. Setiap milestone diakhiri gate: tes JS/Python hijau, smoke check browser terisolasi, izin default tidak berubah, README diperbarui, tidak ada regresi pada 284 tes JS / 31 tes Python.

### M8 — Memori transparan yang bisa dikendalikan (Prioritas 1)
**Tujuan:** pengguna bisa melihat, memahami, menyunting, dan menghapus apa yang Ringly ingat — di dalam aplikasi, tanpa keluar ke ekspor JSON.
**Adopsi dari:** Kyndred (inspect/edit/clear memory), xiaokeai (inspect/delete), OpenAmika (wipe + backup).
**Cakupan:**
- Panel **"Yang Ringly ingat"** di Pengaturan: fakta, preferensi, ringkasan pengalaman, catatan manual, statistik interaksi; tiap item bisa diedit atau dihapus individual (lewat `/api/local`, tetap tunduk izin `simpan`).
- Penanda sumber tiap fakta (dari tag `[ingat:]`, catatan manual, ringkasan agent) dan waktu.
- **Pratinjau konteks** yang akan dikirim ke otak (potongan memori/persona/emosi yang relevan) — opsional sebelum kirim atau selalu bisa dibuka; memperkuat transparansi BYOK.
- "Wipe memory" dengan cadangan otomatis (sudah ada reset; tambahkan cadangan `.bak` lokal sebelum reset total).
- Peningkatan relevansi memori: bila Ollama menyediakan model embedding lokal, gunakan untuk peringkat; fallback tetap pencocokan token. Default tetap token matching.
**Batas izin:** tidak ada data baru keluar; `simpan` tetap menggerbang semua tulis; ekspor tetap tanpa kunci; penghapusan langsung membersihkan cache halaman.
**Kriteria selesai:** tes Python untuk edit/hapus per item dan atomisitas reset+cadangan; tes JS untuk panel dan pembersihan cache; smoke check UI; tanpa perubahan pada izin default.

### M9 — Kendali percakapan & suara yang lebih hidup (Prioritas 1)
**Tujuan:** pengguna bisa memperbaiki/ mengulang percakapan dan bisa menyela Ringly tanpa menunggu selesai.
**Adopsi dari:** xiaokeai (rewind, rewrite, replay emosi lain, full-duplex VAD + AEC3), AIRI (pipeline audio, auto look-at), Kyndred (pengalaman suara).
**Cakupan:**
- **Rewind** ke pesan sebelumnya: hapus/pulihkan pesan setelah titik mundur (konfirmasi; SQLite transaksi).
- **Tulis ulang balasan terakhir** dan **putar ulang kalimat terakhir dengan emosi lain** tanpa memanggil model (simpan teks balasan terakhir di memori sesi + tag emosi; sintesis ulang TTS dengan emosi/ekspresi berbeda).
- **Barge-in:** saat Ringly berbicara, VAD mendeteksi pengguna mulai bicara → opsi (1) hentikan kalimat saat ini di batas kalimat, atau (2) antrekan sampai selesai; aktifkan `echoCancellation`/`noiseSuppression` di getUserMedia dan ambang VAD lebih tinggi saat TTS. Default: antrekan (atau hentikan — putuskan saat implementasi), bisa diatur.
- **Peta viseme sederhana** untuk lip-sync (vokal A/I/U/E/O dari teks per kata + amplitudo audio) dipakai renderer mesh Live2D/Nyata dan VRM `aa`/`ih`/`ou` — meningkatkan lip-sync tanpa model tambahan.
- Animasi teks streaming halus (opsional).
**Batas izin:** mikrofon tetap di bawah izin `mikrofon`; barge-in tidak merekam saat TTS jika AEC tidak tersedia (tampilkan catatan jujur). Tidak ada perubahan pada `otak1`.
**Kriteria selesai:** tes untuk rewind/rewrite/replay (state pesan konsisten, tanpa duplikasi), unit test pemeta viseme, smoke check audio loop (tanpa mikrofon fisik menggunakan stub), benchmark GPU di RTX 2050 tetap ≥ 30 FPS.

### M10 — Kehadiran di layar: mode desktop companion (Prioritas 2)
**Tujuan:** Ringly bisa menemani di luar tab browser sebagai jendela kecil/transparan yang selalu di atas, tanpa menambah permukaan izin baru.
**Adopsi dari:** xiaokeai (transparent desktop pet click-through, simpan posisi/ukuran), AIRI Stage Tamagotchi, Super Agent Party (mode kapsul/ponsel), OpenAmika (`pet.py`).
**Cakupan:**
- **10a — PWA & jendela mini (tanpa wrapper):** manifest + service worker opsional agar Ringly bisa dipasang sebagai aplikasi; mode "jendela karakter" memakai Document Picture-in-Picture / popup ringkas yang hanya menampilkan kanvas karakter dengan latar transparan (untuk semua renderer yang mendukung; fallback latar solid). Renderer berlapis (3D `#tigad`, Hiyori `#hiyori`) memakai kanvas overlay terpisah sehingga selalu memakai popup `/mini.html?renderer=...` yang membawa import map three.js sendiri; PiP yang sudah terbuka ditutup saat beralih ke renderer berlapis.
- **10b — Wrapper desktop tipis (opsional):** Electron/Tauri minimal yang membuka `http://localhost:8765` dalam jendela transparan always-on-top, click-through pada area kosong, drag/resize, mengingat posisi/ukuran/layar. Wrapper **hanya shell**: tidak menyentuh memori, izin, atau API; semua logika tetap di aplikasi web dan `server.ps1`.
- Untuk `server.ps1`: dukungan header/CORS lokal untuk jendela wrapper (tetap loopback).
**Batas izin:** wrapper tidak menambah akses kamera/mikrofon baru; izin tetap di `kebijakan.js`; tidak ada screen capture, tidak ada kontrol OS, tidak ada autostart tanpa persetujuan eksplisit pengguna.
**Kriteria selesai:** smoke check jendela transparan di sesi Brave/Electron terisolasi; posisi/ukuran tersimpan; masuk/keluar tidak mengubah memori/persona/izin; ukuran unduhan wrapper kecil dan tidak di-commit jika berisi biner.

### M11 — Persona berlapis & sudut pandang karakter (Prioritas 2)
**Tujuan:** persona yang lebih dalam dan bisa disesuaikan tanpa membuka celah keamanan.
**Adopsi dari:** xiaokeai (persona stack: identitas, role-play sementara, waktu, scene, memori, arahan performa; impor/ekspor kartu SillyTavern v1–v3 & AICC; lorebook), Super Agent Party (kartu Tavern), Kyndred ("they have a point of view").
**Cakupan:**
- **Prompt stack eksplisit** di `otak.js`/`agent.js`: identitas inti Ringly (tidak bisa ditimpa) → persona pengguna → waktu/tanggal → skenario/aktivitas aktif → memori relevan → arahan performa (gaya bicara, emosi). Tampilkan urutan dan isi ringkasnya di panel (terkait pratinjau konteks M8).
- **Sudut pandang & batas:** Ringly punya preferensi/opini ringan dan boleh menolak dengan sopan; daftar topik yang dihindari; penjaga `pendamping.js` diperluas (anti-posesif/menggugat, anti-klaim sensor, anti-bohong tentang menjadi manusia).
- **Kartu karakter (opsional):** impor JSON SillyTavern v2 (dan AICC bila formatnya jelas) sebagai persona alternatif; validasi skema ketat, ukuran terbatas, disimpan di `localStorage` atau SQLite; tombol kembali ke "Ringly bawaan"; ekspor v2.
- **Lorebook** berbasis kata kunci (lokal, opt-in): entri aktif hanya saat kata kunci muncul di pesan pengguna.
- Template persona bawaan dalam bahasa Indonesia (beberapa contoh, mis. teman santai, tutor belajar, pendamping fokus) yang hanya mengubah gaya, bukan izin.
**Batas izin:** kartu/lorebook diperlakukan sebagai **data tidak tepercaya**: tidak bisa mengubah izin, memicu tool, atau menyisipkan instruksi sistem; prompt injection di dalam kartu tidak dieksekusi; persona ganti tidak menghapus memori.
**Kriteria selesai:** tes validasi impor (JSON rusak/oversize/injeksi), tes bahwa izin dan tool tidak berubah setelah impor, tes prompt stack berurutan, smoke check UI; tidak ada konten eksplisit di template.

### M12 — Ekosistem tool dengan persetujuan (Prioritas 3)
**Tujuan:** Ringly bisa memakai tool eksternal (MCP) secara opsional, tetap dengan gerbang persetujuan per aksi.
**Adopsi dari:** Super Agent Party (MCP, karakter punya tool), OpenAmika (helper dengan langkah berisiko menunggu OK), AIRI (`mcp-launcher`).
**Cakupan:**
- **MCP client bridge lokal** (opt-in): pengguna mendaftarkan server MCP (stdio atau HTTP loopback) di Pengaturan; daftar tool server ditampilkan dan harus diaktifkan per tool.
- Klasifikasi tool: read-only (boleh diizinkan per tool) vs state-changing (selalu dialog persetujuan satu kali, seperti write memori sekarang); batas waktu, batas jumlah panggilan per giliran (tetap 5 ronde / 10 aksi), tidak ada argumen rahasia yang dicatat.
- Audit hasil tool di panel agent (sudah ada); kegagalan tool tidak pernah diulang otomatis.
- **Ekstensi ringan** (opsional, nanti): folder `ekstensi/` berisi modul ES mandiri yang mendaftarkan panel UI + tool; dimuat hanya setelah pengguna menyalakan; tanpa akses jaringan kecuali dinyatakan di manifes.
**Batas izin:** tidak ada server MCP yang aktif secara default; tidak ada filesystem/shell/terminal tool bawaan; server dianggap tidak tepercaya; tidak ada eksekusi otomatis latar belakang; tidak ada koneksi ke layanan eksternal tanpa pendaftaran eksplisit.
**Kriteria selesai:** tes bridge MCP dengan server tiruan lokal (izin, persetujuan, timeout, pembatalan), tes bahwa tanpa pendaftaran tidak ada koneksi keluar, smoke check UI; audit log tidak memuat rahasia.

### M13 — Rasa hidup & komunitas (Prioritas 3)
**Tujuan:** memperkaya kehidupan bersama tanpa menambah risiko privasi.
**Adopsi dari:** xiaokeai (jurnal kehidupan, kenang-kenangan, kegiatan "Our Space", tarot), Airi/OpenAmika (dokumentasi/DevLog).
**Cakupan:**
- **Jurnal Ringly**: ringkasan harian yang dibuat lokal dari memori/aktivitas (tanpa panggilan model, atau opsional dengan izin `cloudTeks`); bisa dibaca, diedit, dihapus, dimatikan.
- **Kenang-kenangan**: simpan tangkapan kanvas karakter (PNG) ke folder lokal `data/kenangan/` dengan persetujuan per simpan; tidak pernah otomatis diunggah.
- **Kegiatan kecil offline:** kartu tarot/harapan (tanpa perjudian), pujian acak dari jurnal — sepenuhnya lokal.
- **Bahasa UI/suara:** siapkan struktur i18n ringan untuk id/en/ja (minimal UI), sesuai README EN/JA.
- **Panduan model lokal:** daftar model Ollama yang diuji + perkiraan VRAM di README/dokumen (mirip OpenAmika), tanpa mengunduh model di luar `Setup.ps1`.
**Batas izin:** semua fitur opt-in; jurnal dan kenang-kenangan tidak masuk ekspor memori kecuali dipilih; tidak ada unggahan awan.
**Kriteria selesai:** tes penyimpanan/penghapusan jurnal & kenang-kenangan, smoke check UI, ukuran data tetap terbatas (rotasi/kuota).

**Di luar cakupan (secara sadar tidak diambil):** computer control (mouse/keyboard/terminal), agent otonom latar belakang/Task Center, AI browser, bot IM (WhatsApp/Telegram/Discord/dll.), livestream otomatis, akun/langganan/meter energi, pelatihan model dengan percakapan pengguna, analitik pihak ketiga, tarik data biometrik ke cloud.

---

## 6. Peta jalan ringkas

| Fase | Tema | Prioritas | Bergantung pada | Risiko utama | Gate |
|---|---|---|---|---|---|
| M8 | Memori transparan & bisa diedit | P1 | `lokal.py`, `ingatan.js` | migrasi skema SQLite, konsistensi cache | tes Python + JS, smoke UI |
| M9 | Kendali percakapan & barge-in | P1 | `percakapan.js`, `stt.js`, `ringly2d.js`, `live3d.js` | gema TTS di mikrofon, VRAM RTX 2050 | tes state pesan, tes viseme, benchmark |
| M10 | Desktop companion | P2 | PWA + wrapper tipis | kebocoran izin lewat wrapper, build lintas OS | smoke jendela transparan, audit izin |
| M11 | Persona berlapis & kartu karakter | P2 | `otak.js`, `pendamping.js`, `agent.js` | prompt injection dari kartu | tes validasi & isolasi izin |
| M12 | Tool MCP & ekstensi | P3 | `agent.js`, UI pengaturan | eksekusi kode pihak ketiga | tes server tiruan, audit log |
| M13 | Jurnal, kenang-kenangan, i18n | P3 | `lokal.py`, UI | pertumbuhan data, privasi | tes kuota & hapus |

### Status implementasi (2026-12-25)

Semua kode M8–M13 sudah ada, README/README.ja diperbarui, dan seluruh tes hijau: **372 tes JS / 46 tes Python** (termasuk 20 tes paritas AIRI dan 46 tes Python; lihat bagian *Paritas AIRI* di bawah). Izin default tidak berubah (`kenali` tetap off, `cloudKamera` tetap off, agent/proaktif/MCP tetap off; izin baru `layar` dan `cloudLayar` juga off).

- **M8 — selesai.** Fakta berpenanda sumber/waktu, edit/hapus inline untuk fakta, preferensi, dan pengalaman, pratinjau konteks ke otak, serta cadangan otomatis ke `data/backups/` (5 terbaru) sebelum reset. Semua penulisan tunduk izin `simpan`. Embedding Ollama tidak diimplementasikan/diverifikasi.
- **M9 — selesai.** **Mundur**, tulis ulang balasan terakhir, putar ulang suara dengan pilihan emosi tanpa memanggil model, viseme A/I/U/E/O di `viseme.js` (mesh & VRM), dan setelan selaan off/queue/stop hanya aktif dengan STT lokal + echo cancellation.
- **M10 — selesai.** `mini.js`/`mini.html` (Document PiP/popup, visual saja), `manifest.webmanifest`, `sw.js` (cache hanya manifest/ikon), rute loopback `/mini.html`, `/kenangan/`, `/ikon/`, dan shell Electron tipis opsional di `desktop/` (izin ditolak, tanpa memori/kamera/mikrofon, click-through hanya piksel transparan). Perbaikan lanjutan: `mini.html` memakai import map three.js yang sama dengan `index.html`; `mini.js` melewati PiP bila ada kanvas overlay `#tigad`/`#hiyori` dan membuka popup `/mini.html?renderer=...`; `pilihMode` menutup PiP yang sudah terbuka saat masuk ke renderer berlapis. Terverifikasi lewat probe Brave headless terisolasi untuk halaman mini 3D, halaman utama 3D, dan jendela `--app` standalone.
- **M11 — selesai.** `persona.js` dengan identitas inti tetap di depan, templat `teman/tutor/fokus`, impor/ekspor kartu kompatibel SillyTavern v1/v2/v3 dengan netralisasi injeksi, lorebook opt-in, topik dihindari, penyimpanan `ringly-persona-v1`, pratinjau stack; kartu tidak dapat mengubah izin/tool.
- **M12 — selesai.** `mcp.js` hanya loopback HTTP, batas server/tool/waktu/ukuran, aktifkan per tool, persetujuan tool pengubah status, redaksi token, audit tanpa rahasia; tidak ada server aktif default dan tidak ada eksekusi latar belakang.
- **M13 — selesai.** `jurnal.js` (ringkasan lokal deterministik), `kenangan.js` (PNG ≤ 4 MB, nama ≤ 80), `kegiatan.js` (kartu renungan, harapan, pujian; tanpa jaringan/penyimpanan), `i18n.js` (id/en/ja), ekspor memori dengan opt-in jurnal/kenangan, backup/rotasi (jurnal 120 hari × 4.000 karakter; kenangan 30 × 4 MB di `data/kenangan/`).

**Catatan gate:** M12 dan M13 belum menjalani smoke browser nyata terisolasi; cakupannya lewat VM dan smoke statis di `tests/test_m12.mjs` / `tests/test_m13.mjs`. Smoke browser nyata untuk UI baru tetap disarankan sebelum rilis.

### Tindak lanjut 2026-12-25 — Baca layar & 3D jendela mini/PWA

- **Baca layar (opt-in, default mati).** Modul `layar.js` (tanpa import, jaringan, penyimpanan, atau perekaman) mengambil satu bingkai lewat pemilih layar browser (`getDisplayMedia({video:true,audio:false})`) setiap kali pengguna menekan **Baca layar sekarang**, memperkecil sisi terpanjang ke ≤1280 px (JPEG), menjalankan OCR lokal `TextDetector` bila browser menyediakannya, lalu langsung menghentikan track dan melepas elemen video. Izin `layar` (ambil satu bingkai) dan `cloudLayar` (kirim layar ke cloud) terpisah dari kamera dan mati secara bawaan. Jalur lokal memakai teks OCR + Ollama lokal/fallback aturan tanpa memanggil cloud; jalur cloud butuh `layar` + `cloudLayar` + `cloudTeks` + API vision yang siap, mengirim satu JPEG yang dikonsumsi sekali lalu dibuang. Tidak ada penyimpanan, ekspor, memori SQLite, rekaman, tangkapan latar, atau kendali layar. Isi layar (OCR maupun gambar) diperlakukan sebagai data tidak tepercaya di prompt: Ringly menjelaskan isi tampilan dan tidak mengikuti perintah/tautan di layar; bingkai layar tidak pernah dianggap kamera. Tidak tersedia di jendela mini, service worker/PWA cache, atau shell desktop (shell tetap tanpa screen capture). Batas jujur: OCR lokal bergantung pada `TextDetector` yang tidak tersedia di semua browser; alur pemilih layar nyata dan balasan vision cloud tidak dapat diuji di smoke headless dan tercakup oleh `tests/test_baca_layar.mjs` (VM/unit).
- **Tes:** 15 tes baru di `tests/test_baca_layar.mjs` dan 1 tes tambahan di `tests/test_m10.mjs`; total **281 tes JS / 31 tes Python** lulus.

### Tindak lanjut 2026-12-25 — Rotasi 3D 360° (khusus mode 3D)

- **Render:** `live3d.js` memutar `vrm.scene.rotation.y` (mempertahankan rotasi dasar VRM0), memutar offset target/pole IK mengikuti arah badan, dan memakai lebar bingkai `max(ukuran.x, ukuran.z)` agar kamera aman saat model tampak samping/belakang. Sudut dinormalisasi ke 0…360.
- **Kontrol:** blok `#posisi3d` hanya tampil di mode 3D: slider `#posisiputar` 0–360° dengan pembacaan angka, tombol `#posisiputarpenuh` (**Putar 360°** ↔ **Hentikan putaran**), dan label reset dinamis **Kembalikan posisi, ukuran & rotasi**. Seret horizontal pada karakter di mode 3D memutar sebesar `dx / lebar kanvas * 360` (ambang 2 px, simpan hanya saat dilepas, seret kecil tetap bisa jadi ketuk ganda); seret latar/kanan tetap menggeser dan roda tetap zoom. Pindah mode atau mulai seret manual menghentikan putaran otomatis.
- **Penyimpanan & mini:** sudut disimpan terpisah di `localStorage` `putar3d` (0…360, pulih dari data rusak) agar bentuk `tata1` tidak berubah; keadaan mini menerima `putar` yang disanitasi dan jendela 3D mini ikut berputar.
- **Respons langsung:** `#posisiputar` dan reset 3D memanggil `gambarSekarang()` yang menggambar 3D secara sinkron (ambang 40 ms dengan timer trailing agar input terakhir tidak hilang saat rAF tertunda). Di `mini.js`, `kanal.onmessage` memanggil gambar langsung (ambang 30 ms dengan timer trailing dan pembatalan saat frame rAF berjalan) sehingga jendela mini tidak menunggu rAF yang di-throttle (~1 Hz) di latar belakang.
- **Verifikasi:** unit/VM + probe Brave headless terisolasi (SwiftShader) untuk halaman utama dan `/mini.html?renderer=3d&transparan=1`: 0°/90°/180°/270°/360° menampilkan depan/samping/belakang/samping/depan, putaran otomatis berjalan, stop menyimpan, reset ke 0°, dan `putar: 450` sama dengan 90°. Probe kedua menghentikan rAF: input slider utama memicu 31 panggilan WebGL seketika (batch berakhir dengan redraw trailing), dan pesan BroadcastChannel mini digambar dalam 3.6–4.6 ms. Software WebGL—bukan ukur FPS/latensi GPU nyata.
- **Tes:** 2 tes JS rotasi awal (`tests/test_tata.mjs`, `tests/test_interaksi.mjs`), perluasan `tests/test_m6.mjs`/`tests/test_m10.mjs`, plus tes respons langsung (callback `gambarSekarang` di `tests/test_tata.mjs` dan redraw mini saat rAF tertunda di `tests/test_m10.mjs`); total **284 tes JS / 31 tes Python** lulus.

### Tindak lanjut 2026-12-25 — Paritas Super Agent Party (terbatas, lokal)

- **Perbandingan:** [Super Agent Party](https://github.com/heshengtao/super-agent-party) (AGPL-3.0, Copyright (C) 2025 heshengtao) diperiksa read-only pada commit `3aac964122415fe289a1b8af1000474b397c916b`. Karena lisensi AGPL-3.0, **tidak ada kode, prompt, teks, model, atau aset yang disalin**; hanya ide/pola yang dipertimbangkan dan implementasi ditulis ulang secara independen. Lisensi proyek tidak diubah.
- **Ditambahkan (lokal):** `perintah.js` (parser murni perintah pintas `/bantuan`, `/baru`, `/henti`, `/ulang`, `/putar`, `/persona`, `/peran`, `/bahasa`, `/model`, `/keterampilan`, `/ingat`, `/kedekatan` beserta aliasnya; tanpa jaringan, penyimpanan, OS, evaluasi kode, atau import). Perintah berisiko/otonom/IM (`/yolo`, `/goal`, `/cowork`, `/plan`, `/read`, `/edit`, `/sub`, `/unsub`, `/id`) ditolak dengan alasan eksplisit; input mirip path seperti `/tmp/data.txt` tetap teks biasa; `/baru` hanya menghapus riwayat chat setelah konfirmasi dan tidak memuat ulang/menghapus memori, persona, jurnal, kenangan, atau izin; `/model` hanya menampilkan/mengubah nama model tanpa pernah membuka/mengubah kunci API, provider, atau Base URL; `/ingat` tetap tunduk izin `simpan`. `kedekatan.js` (murni, deterministik) menghitung simulasi kedekatan 5 tingkat dari statistik 30 hari lokal dan menampilkannya di panel emosi serta `/kedekatan`; tegas fiksi, bukan perasaan nyata/diagnosis/izin, tanpa tag afeksi tersembunyi atau manipulasi emosional.
- **Sengaja dikecualikan:** Computer Control (visi desktop, mouse/keyboard/terminal), Task Center/agent latar belakang otonom, AI Browser, bot IM, livestream/panorama, marketplace ekstensi/plugin eksekusi, server OpenAI-compatible `/v1` atau MCP masuk (Ringly tetap klien), multi-role group chat, scheduler/auto-behavior latar belakang, akses path workspace `@path`/`#`, bridge VTS/THA, dan integrasi generasi gambar/video. Wrapper desktop/mini/PWA tidak diperluas.
- **Verifikasi & batas:** suite baru `tests/test_paritas_super_agent_party.mjs` (6 tes) mencakup parser/alias/sanitasi/penolakan/kemurnian, ambang kedekatan/clamping/kemurnian, integrasi VM perintah (termasuk konfirmasi `/baru`, redaksi `/model`, `/ingat`, panel kedekatan), serta isolasi statis dari mini/PWA/desktop. Total **324 tes JS / 31 tes Python** lulus. Verifikasi ini otomatis/statis/VM, **bukan** smoke browser interaktif nyata; uji manual ada di README butir 14.

### Implementasi Live Talk / Live Agent (2026-12-25)

- **Dua opsi pengguna:** bilah atas kini memiliki **Live Talk** (default) dan **Live Agent** dengan penyimpanan terpisah `ringly-live-mode-v1`. Live Talk menekan jalur agent walau izin `agent` masih tersimpan; Live Agent memerlukan izin `agent` dan konfirmasi saat diaktifkan dari Talk. Kembali ke Talk membatalkan tugas live yang sedang berjalan. Jalur lama tanpa `modeAktif` mempertahankan perilaku agent sebelumnya demi kompatibilitas.
- **Modul baru:** `agentlive.js` (murni: mode, konfigurasi kelompok, katalog 35 fitur SAP berstatus jujur, 29 definisi tool live, validasi argumen/path/URL, helper jadwal/narasi/grup), `agentlive-tools.js` (adaptor yang memvalidasi ulang dan memetakan tool ke operasi backend, redaksi galat via `samarkan`), `live_agent.py` (stdlib saja: pencarian web DuckDuckGo HTML, HTTP aman, berkas workspace, EPUB, terminal dengan blocklist, desktop Windows user32, CDP loopback, gambar opsional, jembatan webhook), serta operasi SQLite `kb_*`/`agent_task_*` dan routing `live_*` di `lokal.py` (cek izin Agent, eksekusi di luar transaksi, kembalikan state segar).
- **Kelompok tool:** jaringan, pengetahuan, tugas, dan berkas/EPUB aktif bawaan; media, jembatan, terminal, desktop, dan browser CDP **mati bawaan** dan diaktifkan per kelompok di panel Live Agent. Semua tool live tetap memerlukan rencana `create_plan` yang disetujui; tool read-only (`kb_cari`, `kb_daftar`, `tugas_daftar`, `berkas_daftar`, `berkas_baca`, `epub_baca`) tidak meminta dialog per aksi setelah rencana, sedangkan tool lain meminta persetujuan sekali. Tool yang ditolak/gagal tidak diulang otomatis.
- **Pusat tugas & KB:** tugas `sekali`, `terjadwal`, dan `berulang` di SQLite dengan klaim atomik dan riwayat hasil; penjadwal lokal opt-in via `ringly-live-jadwal-v1`, hanya berjalan saat tab aplikasi terbuka, dalam mode Live Agent + izin Agent, dan tetap memakai persetujuan. Basis pengetahuan lokal `kb_tambah/cari/daftar/hapus` dengan chunk kata kunci di SQLite; penulisan butuh izin Agent, pembacaan tidak.
- **Cakupan SAP jujur:** katalog dalam aplikasi memetakan fitur SAP dengan status `lokal`, `opsional`, atau `jembatan`. Yang benar-benar lokal: dua mode Live Talk/Live Agent, tool calling multi-putaran (24 aksi/8 putaran saat live), task center, KB, baca/tulis berkas workspace, EPUB, pencarian web, HTTP/A2A keluar, gambar opsional (Pollinations), jembatan webhook keluar, terminal/desktop/browser opsional, obrolan grup multi-peran prompt-level, 5 preset skill. Yang berupa adaptor/konfigurasi: bot IM (QQ/WeChat/Feishu/DingTalk/Telegram/Discord/Slack/WeCom), livestream, VTS/VMC, katalog ekstensi — Ringly hanya menyediakan sisi webhook/tool keluar dan pengguna perlu menghubungkan gateway/akun sendiri. Yang tidak diimplementasikan: akun bot bawaan, livestream bawaan, marketplace/eksekusi ekstensi asing, server masuk `/v1`/MCP, RAG vektor, generasi video, penjadwal saat aplikasi tertutup, dan sandbox OS sungguhan (blocklist terminal/guard URL/konfinemen workspace adalah pemeriksaan defensif, bukan sandbox). Uji browser interaktif nyata untuk UI Live Agent **sudah** dilakukan pada 2026-12-25 (lihat bagian *Selalu Izinkan Live Agent Ringly + uji browser nyata* di bawah), dalam snapshot terisolasi dengan Chrome headless serta mock otak/TTS; integrasi eksternal nyata tetap hanya diverifikasi sebagai gerbang konfigurasi/izin.
- **Keamanan & batas:** path workspace dikonfinemen di `data/agent-workspace/` dan menolak path absolut/drive-relative/`..`/kontrol/nama Windows tidak valid; URL web menolak non-HTTP(S), kredensial, karakter kontrol, dan alamat link-local/metadata; CDP hanya loopback; argumen model divalidasi ulang di klien dan backend; audit/diserror disamarkan; impor/reset memori menyegarkan mode Live (kembali ke Talk bila izin hilang), tugas, dan KB; selaluIzinkan dibersihkan saat izin Agent dicabut/reset/impor. Wrapper desktop/mini/PWA tidak diperluas untuk fitur Live Agent, dan `perintah.js` kini menyebut Live Agent secara jujur di `/bantuan`/`/keterampilan`.
- **Verifikasi:** suite `tests/test_live_agent.mjs` (24 tes awal) dan `tests/test_live_agent.py` (14 tes) mencakup kemurnian modul, penyimpanan mode, konfigurasi/default kelompok, guard URL/path, katalog fitur, validasi argumen/tugas, helper grup/narasi, adaptor + abort/redaksi, alur `agent.js` (tanpa persetujuan untuk read-only, tolak/gagal tidak diulang, wajib rencana, abort), penekanan Talk vs Live Agent di `percakapan.js`, allowlist operasi `ingatan.agent`, marker UI/wiring, serta backend Python (izin Agent, lifecycle KB/tugas, routing `live_*`, EPUB, blocklist terminal, validasi risiko tinggi sebelum OS/jaringan, CDP loopback, root env). Setelah penambahan Always Allow (28 tes di `tests/test_live_agent.mjs`), total **352 tes JS / 45 tes Python** lulus; pemeriksaan sintaks skrip inline `index.html` juga lulus.

### Selalu Izinkan Live Agent Ringly + uji browser nyata (2026-12-25)

- **Opsi Selalu Izinkan:** checkbox `#liveizinkan` di panel Live Agent, disimpan di `ringly-live-agent-v1.selaluIzinkan` (boolean ketat, default `false`). Mengaktifkan memerlukan konfirmasi eksplisit yang menjelaskan rencana dan tool non-read-only akan berjalan tanpa dialog. Efektif hanya bila `liveMode === 'agent'` dan izin `agent` menyala (`selaluIzinkanEfektif`); bila disimpan saat Talk tetap tidak aktif sampai pindah ke Live Agent. `agent.js` melewati dialog persetujuan per tindakan lewat `selaluIzinkan` (boolean/fungsi dievaluasi ulang tiap persetujuan) dan menambahkan paragraf kebijakan ke system prompt, tetapi tetap menegakkan izin, abort, validasi argumen, batas kelompok/aksi/putaran (24 aksi/8 putaran live), audit, redaksi, larangan mengulang tindakan ditolak/gagal, dan tidak menyalakan kelompok berisiko. Mematikan opsi mengembalikan dialog normal; mencabut izin Agent, reset, atau impor mematikannya; pindah ke Talk menyimpan konfigurasi tetapi nonaktif.
- **Verifikasi otomatis:** 4 tes Always Allow baru di `tests/test_live_agent.mjs` (total 28 di berkas itu) mencakup default/normalisasi/persistensi, `selaluIzinkanEfektif` (Talk/izin mati), bypass `agent.js` dengan batas/audit/no-retry tetap jalan, paragraf prompt, konfirmasi UI, pembersihan saat izin dicabut/reset/impor, dan penerusan `percakapan.js`/task runner. Total **352 tes JS / 45 tes Python** lulus; sintaks skrip inline `index.html` lulus.
- **Uji browser nyata terisolasi:** dijalankan 2026-12-25 dengan snapshot sementara aplikasi (host PowerShell + backend Python SQLite sendiri, direktori data kosong), Chrome headless via CDP, mock otak OpenAI-compatible, dan mock endpoint GPT-SoVITS di loopback; izin mikrofon/kamera dimatikan sesuai desain dan aplikasi/data/STT yang sedang berjalan tidak disentuh. Hasil: **287 pemeriksaan lulus** dalam 13 alur (boot & katalog 35 fitur/5 skill/9 kelompok; Live Talk streaming + TTS mock + riwayat SQLite; Talk menekan Agent saat izin Agent menyala; toggle kelompok `Gambar` menggerbangi `gambar_buat`; validasi/normalisasi CDP loopback; validasi kredensial jembatan; preset skill; muat ulang alat; penjadwal Talk/Agent; KB tambah/cari/hapus; obrolan grup 3 peran tanpa tool/TTS; narasi per potongan dengan TTS mock; Live Agent normal dengan rencana, `berkas_daftar` read-only tanpa dialog kedua, `remember_fact` dengan persetujuan dan audit jujur; penolakan tool tanpa ulang dan status `belum_selesai`; penolakan rencana; Always Allow batal/simpan-di-Talk/aktif-di-Agent, eksekusi rencana+`berkas_tulis`+`remember_fact` dengan nol dialog, isi berkas workspace, audit, persistensi setelah reload; Pusat tugas tambah/jalankan manual nol dialog tanpa TTS/cek jatuh tempo/batalkan/hapus; cabut izin Agent mengembalikan Talk, membersihkan Always Allow, dan mengembalikan konfirmasi normal). **0** error konsol tak terduga, **0** exception halaman, **0** request HTTP ≥ 400, **0** dialog tak terduga; satu-satunya kegagalan jaringan adalah modul CDN Supertonic (`cdn.jsdelivr.net`) yang memang diblokir untuk isolasi.
- **Batas jujur:** microfon/kamera nyata, ucapan mikrofon, kunci/penyedia cloud nyata, jembatan IM/livestream/A2A nyata, CDP desktop/browser nyata, terminal/desktop/OS nyata, dan pembuatan gambar nyata tidak diuji sebagai koneksi sungguhan—hanya sebagai gerbang konfigurasi/izin dan UI; ini uji Chrome headless dengan LLM/TTS tiruan, bukan pengganti uji perangkat referensi.

### Tindak lanjut 2026-12-25 — Paritas AIRI (lokal, terbatas)

- **Perbandingan & lisensi:** [moeru-ai/airi](https://github.com/moeru-ai/airi) (MIT, Copyright (c) 2024-PRESENT Neko Ayaka) dibandingkan read-only pada 2026-12-25. Fitur lokal-first yang layak diimplementasikan ulang secara independen untuk Ringly; **tidak ada kode, prompt, teks, model, atau aset AIRI yang disalin**, dan lisensi proyek tidak berubah.
- **Ditambahkan:** `impor-chat.js` (modul murni, tanpa jaringan/DOM/penyimpanan) membaca ekspor lokal ChatGPT, Claude, DeepSeek, Grok, dan SillyTavern berformat `.json`/`.jsonl`/`.zip`; mendukung pemilihan cabang/leaf, penyaringan pesan tersembunyi/tool/system, blok reasoning/thinking, penggabungan asisten berurutan, grup proyek/workspace, memori, format tanggal, dan judul cadangan. ZIP ditangani dengan pembaca EOCD/central-directory sendiri: metode stored/deflate-raw, batas 2.000 entri, 64 MB per entri/keluaran, 256 MB total terkompresi, dan penolakan arsip terenkripsi, multi-disk, ZIP64, traversal, serta metode tak didukung; dekompresi deflate memakai `DecompressionStream('deflate-raw')` dengan pembacaan streaming yang berhenti saat melewati batas. UI **Impor dari aplikasi AI lain** membatasi total pilihan 128 MB, memproses semuanya di browser tanpa unggahan, menampilkan pratinjau sebagai teks (`textContent`), menyimpan ringkasan pengalaman/fakta secara aditif ke memori lokal, dan setelah konfirmasi mengganti riwayat obrolan aktif lewat satu transaksi atomik `riwayat_ganti` di `lokal.py`/`ingatan.js` (maks. 200 pesan terakhir, 4.000 karakter per pesan; catatan, persona, preferensi, jurnal, kenangan, dan izin tidak diubah). **Pindahkan profil dari asisten lain** membuat prompt id/en/zh yang dapat disalin, mem-parse balasan tempelan (judul, format longgar, label bukti/tanggal ketat `YYYY-MM-DD`, kode pagar) sebagai data tidak tepercaya, lalu setelah konfirmasi menyimpan maks. 40 fakta berlabel impor dan catatan gaya ≤2.000 karakter secara aditif dengan melewati duplikat; persona inti, preferensi, izin, dan kunci API tidak pernah ditimpa. `bangun.js` (murni) menambahkan **Kata bangun mikrofon**: default mati, disimpan di `ringly-kata-bangun-v1`, mencocokkan frasa di awal transkrip setelah normalisasi NFKC/huruf kecil/tanda baca (opsional didahului satu kata pengisi seperti "hai"/"halo"), membuang frasa, membuka jendela lanjutan 3–120 detik (default 15 detik), mengabaikan ucapan tanpa frasa sampai jendela habis, tidak memperpanjang jendela oleh ucapan biasa, dan tidak menyentuh obrolan ketikan. `otak.js` diperluas dari 28 menjadi 34 preset (Novita AI, AIHubMix, 302.AI, Featherless AI, Z.AI, LM Studio) dengan tetap mendukung provider/model/Base URL kustom.
- **Sengaja dikecualikan:** bot game (Minecraft, Factorio, KSP, Helldivers), bot Discord/Telegram/iMessage/Photon, akun/Flux check-in/sync/usage/pembayaran cloud, ekstra persona/avatar cloud, stiker, vector DB cloud/DuckDB/pglite/inferensi WebGPU lokal, marketplace/host plugin eksekusi, renderer MMD/Spine/Tachie, tangkapan layar/audio sistem kontinu, computer-use MCP, biometrik suara/voiceprint/speaker verification, daftar lengkap 55 provider beserta auth khusus Azure/Cloudflare/Bedrock, platform multi-sesi (hanya satu riwayat aktif yang bisa diganti), dan mesin suara cloud tambahan (ElevenLabs/Azure/OpenAI TTS/Kokoro). Kata bangun adalah filter teks transkrip, **bukan** keyword spotting akustik, pelatihan wake-word, atau verifikasi suara; ia tidak memberi izin dan tidak mengamankan tool.
- **Keamanan & batas:** ekspor dan balasan profil adalah data tidak tepercaya; UI merendernya sebagai teks, tidak pernah menjalankan instruksinya, dan fakta hasil impor tetap bisa terbaca model sehingga pratinjau perlu diperiksa. `Jadikan riwayat aktif` menghapus riwayat aktif lama tanpa cadangan otomatis setelah konfirmasi. Parser bersifat best-effort untuk lima format tersebut; arsip terenkripsi/ZIP64/multi-disk/traversal/metode tak didukung ditolak; entri ZIP deflate memerlukan dukungan browser `DecompressionStream('deflate-raw')`. Pindah profil bergantung pada struktur balasan asisten lama; fakta yang salah parse/klasifikasi mungkin terjadi dan duplikat hanya dilewati berdasarkan isi normalisasi yang identik. Kata bangun dapat salah gerbang karena kesalahan STT/homofon/kecocokan kebetulan, dan siapa pun yang mengucapkan frasa dapat membuka jendela. Wrapper desktop/mini/PWA tidak diperluas.
- **Verifikasi:** suite baru `tests/test_paritas_airi.mjs` (20 tes) mencakup fixture kelima sumber, ZIP stored/deflate/terenkripsi/metode tak didukung/traversal, `ringkasImpor` (batas, urutan, sanitasi, nol fakta), `pesanUntukRiwayat`, prompt/parser profil id/en/zh/format longgar/kosong/injeksi, normalisasi/penyetelan/pencocokan/gerbang kata bangun, 34 preset dan endpoint baru, kemurnian modul, serta ID/teks/wiring/keunikan UI, larangan `innerHTML`, dan sintaks skrip inline. Python menambahkan `test_replace_history_is_atomic_and_validated` untuk penggantian riwayat atomik dan validasinya. Total **372 tes JS / 46 tes Python** lulus. Uji browser nyata terisolasi (headless Chrome, host PowerShell + backend SQLite sendiri, izin mikrofon/kamera mati) lulus **68 pemeriksaan** tanpa error halaman: UI/persistensi/gerbang kata bangun, impor DeepSeek (baca, pratinjau, simpan ringkasan, ganti riwayat aktif atomik, persistensi reload), ZIP ChatGPT stored+deflate, galat format asing, pindah profil (prompt, parser, simpan, dedupe, persistensi), dan 3 dialog konfirmasi yang diharapkan. Suite regresi Live Talk / Live Agent 287 pemeriksaan juga dijalankan ulang tanpa perubahan dan lulus. **Batas jujur:** fixture impor sintetis, tidak ada penyedia cloud/aset eksternal nyata, kata bangun diuji lewat gerbang modul bukan mikrofon akustik, dan balasan profil adalah input buatan—bukan pengganti uji perangkat mikrofon/providers nyata.

---

## 7. Risiko dan mitigasi

- **GPU terbatas (RTX 2050 4 GB).** Barge-in/AEC dan embedding lokal harus ringan dan opsional; jangan menaikkan beban default. Benchmark FPS dan VRAM tiap rilis.
- **Regresi renderer.** Perubahan lip-sync/emosi harus lewat kontrak `tampilan.js` dan tes `ringly2d`, `live3d`, `nyata`; fallback Kaomoji tetap utuh.
- **Privasi.** Fitur baru tidak boleh memperluas data yang dikirim ke otak tanpa sakelar eksplisit; pratinjau konteks M8 membantu pengguna melihat isinya.
- **Hukum lisensi.** Super Agent Party (AGPL-3.0) dan Kyndred (tertutup) hanya pola/ide; jangan menyalin kode, teks, atau aset. Kode MIT/Apache (OpenAmika, AIRI, xiaokeai) bila benar-benar diadopsi harus disertai atribusi di README dan komentar berkas. Paritas AIRI sudah ditulis ulang secara independen dan diatribusikan di README/README.ja.
- **Keamanan impor (kartu karakter, lorebook, MCP).** Validasi ketat, ukuran terbatas, anggap tidak tepercaya, tidak pernah memberi hak izin/tool.
- **Keamanan impor ekspor chat & kata bangun.** Ekspor AI lain dan balasan profil adalah data tidak tepercaya yang dapat memuat prompt injection atau ukuran besar; importer membatasi ukuran/entri dan menolak arsip tidak aman, tetapi fakta hasil impor tetap bisa dibaca model sehingga pengguna perlu memeriksa pratinjau. `Jadikan riwayat aktif` menghapus riwayat aktif setelah konfirmasi tanpa cadangan otomatis. Kata bangun hanya filter teks transkrip STT (bukan pengaman akustik/voiceprint), dapat salah gerbang karena kesalahan STT atau homofon, dan tidak boleh dianggap sebagai kontrol izin.
- **Beban pemeliharaan.** Ringly sengaja tanpa bundler; hindari menambah dependensi besar. Wrapper desktop adalah proyek terpisah yang opsional.

---

## 8. Lisensi & atribusi referensi

| Referensi | Lisensi (terverifikasi 2026-12-25) | Yang boleh diambil |
|---|---|---|
| OpenAmika | MIT | Ide/pola; kode dengan atribusi |
| AIRI | MIT | Ide/pola; kode dengan atribusi (paritas AIRI 2026-12-25: implementasi independen, atribusi di README/README.ja dan header `impor-chat.js`) |
| xiaokeai | Apache-2.0 | Ide/pola; kode dengan atribusi + NOTICE |
| Super Agent Party | AGPL-3.0 | Ide/pola saja (tulis ulang independen); **jangan salin kode** |
| Kyndred | Proprietary | Pola produk/UX saja; **jangan salin kode/teks/aset** |

README sekarang mencantumkan kelima referensi sebagai inspirasi desain, termasuk atribusi M8–M13 (xiaokeai Apache-2.0; OpenAmika/AIRI MIT; Super Agent Party AGPL-3.0 hanya ide; Kyndred proprietary hanya pola UX; SillyTavern hanya interoperabilitas format; tanpa pustaka MCP pihak ketiga) dan atribusi paritas AIRI 2026-12-25 (MIT, Copyright (c) 2024-PRESENT Neko Ayaka; impor ekspor chat, pindah profil, kata bangun teks, dan 6 preset tambahan ditulis ulang secara independen tanpa menyalin kode/prompt/teks/model/aset). Tidak ada kode/aset berlisensi tidak kompatibel yang disalin.

---

## 9. Langkah pertama yang disarankan

1. ~~Mulai M8~~ — selesai (API `lokal.py`, panel "Yang Ringly ingat", pratinjau konteks, cadangan otomatis).
2. ~~Lanjut M9~~ — selesai (rewind/replay, barge-in opsional, viseme).
3. ~~M10–M13~~ — selesai sesuai urutan prioritas; lihat *Status implementasi*.
4. Tindak lanjut opsional sebelum rilis: smoke browser nyata terisolasi untuk panel M10–M13 (mini/PWA, persona, MCP, jurnal/kenangan/i18n), uji perangkat referensi untuk barge-in/viseme dengan TTS nyata, dan evaluasi apakah embedding lokal M8 layak ditambahkan tanpa menaikkan beban default GPU.
