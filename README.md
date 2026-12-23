# Endearingly — Ringly

**English** | [日本語](README.ja.md)

Ringly is a local virtual companion that lives in your browser. She sees through your webcam, hears you through your microphone, chats using a local LLM or your own cloud API key, and talks back with a local text-to-speech engine — all while being drawn as a procedural chibi character on a canvas.

Almost everything runs on your own machine. Only the vision models and runtime libraries are fetched from CDNs, and cloud chat providers are contacted only when you configure an API key. The app UI and source comments are written in Indonesian.

![Ringly running in the browser](docs/screenshot.png)

## Quick start

1. On Windows, double-click **`Mulai.bat`**. If models are missing, it offers to download them automatically (~3 GB).
2. Click **Bangunkan** ("Wake up"), then talk, type, or touch the character.
3. Optional: add an API key in **Pengaturan → Otak**, or run Ollama locally.

## Features

- **Vision** — face mesh, iris, emotion, age/gender estimation, body pose, hand landmarks with gesture recognition (thumbs-up, peace, open palm), and object detection via [Human](https://github.com/vladmandic/human) in a Web Worker. Brightness is measured per frame, and summaries are temporal and cautious: gaze, pose, gestures, expressions, and scene changes must persist across frames; face loss, poor lighting, and multiple people are handled; the largest face is never treated as identity, and expression labels are tentative sensor labels, not inner feelings.
- **Hearing** — voice activity detection and speech-to-text using **Qwen3-ASR 1.7B** served locally by `llama-server`. Falls back to the browser Web Speech API when the local server is unavailable. Utterances also receive a timestamped observation with relative energy, tempo, pauses, and intonation when recording quality is adequate; noise and music are not treated as emotion, loud volume is not anger, and partial indicators still work.
- **Brain** — bring-your-own-key chat with Claude (Anthropic), Gemini (Google), or any OpenAI-compatible endpoint (OpenRouter, Groq, …), streamed token by token so Ringly starts speaking sentence by sentence. Without a key it uses any model served through [Ollama](http://localhost:11434), then a rule-based fallback. Replies can be interrupted with **Hentikan** or `Esc`.
- **Simulated emotions and feelings** — six percentages (happy, angry, afraid, confused, sad, disgusted) totaling 100%, conversation/touch reactions, message intensity, configurable reactivity/inertia, and gradual recovery toward a warm baseline. The settings panel shows meters and fictional character narration; SQLite keeps the latest 30 emotion records. State influences idle expressions and cloud/Ollama/agent context without extra model requests.
- **Persistent memory** — SQLite stores facts, up to 1,000 messages, explicit preferences, persona identity/style, 30 experience summaries, and 500 activity records. Supports manual notes, JSON export/import, reset, and migration from older browser memory. Deleted facts and preferences leave the in-page cache immediately, and only experiences relevant to the current message are attached to model context.
- **Modular runtime and data permissions** — conversation orchestration (`percakapan.js`), SQLite memory (`ingatan.js`), emotions (`perasaan.js`), companionship (`pendamping.js`), sensors (`indera.js`), permission policy (`kebijakan.js`), and rendering (`tampilan.js`) are separate modules. Permissions distinguish camera/microphone capture, cloud sending (`cloudTeks`, `cloudKamera`), local SQLite storage (`simpan`), and agent/proactive actions. Camera and microphone stop independently; revoking a permission stops related capture or in-flight cloud work without wiping memory. Provider errors redact API keys, and exports exclude keys, permissions, and task audits.
- **Agent engine and tool calling** — native Claude, Gemini, and OpenAI-compatible tools for planning, reading context, searching memory, remembering facts, setting preferences, and summarizing experiences. Plans and each write require one-time approval. Execution is bounded to five rounds and ten actions, with recorded results and honest evaluation; agent errors never retry through ordinary chat.
- **Multimodal context and observation boundaries** — every camera, voice, and text observation carries source, time, validity window, quality, availability status, and confidence only when a real number exists (otherwise `null`). Camera observations expire after 4 seconds, microphone observations after 30 seconds, text observations after 120 seconds, and user corrections after 10 minutes; stale data is never presented as current; old transcriptions are dropped instead of becoming new speech. Fusion combines text cues, tentative camera labels, and voice features: conflicting evidence stays `ragu` with no definite conclusion, user corrections override sensor guesses, and camera or microphone being off never blocks text companionship. Recent conversation, memory, activity, and observed interaction statistics are included alongside these observations.
- **Companionship activities and temporary user condition** — three activities: **Menemani diam** (quiet companionship), **Sesi fokus** (focus session), and **Percakapan santai** (casual chat), with start, pause, resume, stop, and activity switching that keeps conversation context. Silent and focus activities never fill time with repeated chat invitations. Guesses about the user's condition from sensors or text are temporary (10-minute expiry), separate from Ringly's simulated emotion, and never automatically saved as permanent facts. A reply guard prevents Ringly from asserting feelings from sensor readings alone or becoming possessive/blaming when her simulated mood is negative.
- **Proactive intelligence** — opt-in local suggestions on return, gestures, seeing a cup, or a long session. One suggestion per cooldown window (low/normal/high = 15/5/2 minutes), suppressed while busy, talking, typing, speaking/listening, hidden, during enabled quiet hours (default 22:00–07:00), or during silent/focus activities. A refused suggestion is not offered again in the same session, and proactive can be turned off completely. No tools or automatic writes beyond the suggestion activity log.
- **User modeling** — explicit preferences and observed interaction counts, active days, and frequent hours over the last 30 days. No inferred personality, medical diagnosis, or preferences guessed from camera emotions.
- **Voice** — local neural TTS using [Supertonic](https://github.com/supertone-inc/supertonic) (ONNX Runtime Web, WebGPU with WASM fallback), pitch/tempo/volume controls, 5 voice styles, and lip-sync driven by the audio output. Falls back to Edge `speechSynthesis`, resuming from the failed sentence without repeating earlier ones.
- **Character** — hand-drawn-style chibi rendered procedurally on canvas: ~50 expressions, gestures, head tracking that follows your face, touch reactions (including a "personal space" zone), and full customization of hair, eyes, outfits, and accessories.
- **Kaomoji mode** — alternate text-face mode as a lightweight fallback.
- **Shared renderer contract and accessibility** — Chibi and Kaomoji consume the same visual contract (expression, status `tidur`/`siap`/`mendengarkan`/`berpikir`/`berbicara`, gaze, mouth, gesture, reduced motion) and have no access to memory, permissions, sensors, or conversation. Switching modes or a renderer failure never changes memory, persona, or permissions; the old renderer is released and Kaomoji remains usable when Chibi cannot load. Nonverbal behavior is deterministic and follows the turn and activity rather than randomness: listening, thinking, and speaking have distinct poses, gestures, and captions, the mouth closes when audio stops, and expressions follow the response emotion. Mode and tab buttons support arrow, Home, and End keys with visible focus, and **Kurangi animasi** (or the system `prefers-reduced-motion` setting) stops decorative motion, blinking, and crossfade.
- **Monitor panel** — live FPS, detection/STT/TTS/response latency, RAM/VRAM/GPU stats.
- **Local-first and private by default** — no telemetry, no accounts, no image is sent anywhere unless you explicitly turn on **Kirim kamera** for the cloud brain. Your API key stays in this browser's `localStorage` and is sent only to the provider you choose. The local STT server only accepts requests from the app's own origin.

## Architecture

```
Mulai.bat -> Setup.ps1 -Check (offers model download when missing)
          -> server.ps1 (HttpListener :8765)
              |- serves index.html, JS modules, /supertonic/*
              |- starts lokal.py on an available internal port; /api/local proxy adds a per-launch secret token
              |- spawns llama-server.exe :8766 (Qwen3-ASR 1.7B, CUDA, CORS limited to :8765)
              \- /stat -> CPU/RAM/VRAM/GPU metrics (separate runspace, only while Monitor panel is open)

Browser (Brave / Edge / Chrome)
  |- Vision    : eyes-worker.js (Web Worker, Human.js, WebGL) -> raw face, emotion, body, hands, objects, brightness
  |- Observation: pengamatan.js -> shared observation format, freshness, visual temporal tracker, conflict fusion
  |               suara.js -> acoustic features (energy, tempo, pauses, intonation) without emotion labels
  |- Brain     : otak.js -> external API with your key (Claude / Gemini / OpenAI-compatible, SSE streaming)
  |              fallback: Ollama localhost:11434 -> regex-based simpleReply
  |- Memory    : ingatan.js -> /api/local proxy -> lokal.py (Python + SQLite, internal loopback port)
  |- Permissions: kebijakan.js -> source × destination permission matrix (capture / cloud / storage / action)
  |- Emotions  : perasaan.js -> six-state simulation, inertia/recovery, SQLite emotion history
  |- Companionship: pendamping.js -> temporary user condition, safe-reply guard, activity modes, proactive timing helpers
  |- Agent     : agent.js -> native provider tools, one-time approvals, task/action audit
  |- Conversation: percakapan.js -> hear -> reply/agent -> speech orchestration with cancellation
  |- Sensors   : indera.js -> camera/vision and microphone/STT lifecycles, independently stoppable
  |- Voice     : Supertonic TTS in-browser (ONNX Runtime WebGPU -> WASM) -> fallback Edge speechSynthesis
  |- Hearing   : stt.js (VAD + WAV chunks -> llama-server) -> fallback Web Speech API
  \- Rendering : tampilan.js contract -> chibi.js (procedural canvas) or Kaomoji mode
```

## Project structure

| File | Role |
|---|---|
| `Mulai.bat` | Launcher — checks models via `Setup.ps1 -Check`, then runs `server.ps1 -Buka` |
| `Setup.ps1` | Downloads llama-server, Qwen3-ASR, and Supertonic models; supports `-Check`, `-Rencana`, `-Cpu`, `-Force` |
| `server.ps1` | Local static server on `localhost:8765`, starts/stops llama-server, serves `/stat` metrics |
| `index.html` | Main app: state, TTS pipeline, brain/vision wiring, touch handling, moods, permission panel, and thin module wrappers |
| `otak.js` | Cloud brain client (BYOK): Anthropic / Gemini / OpenAI-compatible streaming, reply and expression-tag parsing, API-key redaction |
| `ingatan.js` | Serialized SQLite API client, cached state, storage-permission gate, browser-memory migration, JSON export/import |
| `kebijakan.js` | Source × destination data permission matrix in `localStorage` (`ringly-izin-data-v1`) for capture, cloud, storage, and action boundaries |
| `percakapan.js` | Conversation orchestration (`hear` → cloud/agent/local fallback → speech), cancellation, stale-transcript rejection, cloud/storage permission gates, and no automatic replay of failed agent actions |
| `indera.js` | Camera/vision and microphone/STT sensor lifecycles with independent stop, revocation guards, temporal vision summaries, and timestamped microphone observations |
| `pengamatan.js` | Shared observation format and freshness/expiry rules, visual temporal tracker, text cue parser, and conservative text/camera/voice conflict fusion |
| `suara.js` | Audio feature extraction (relative energy, tempo, pauses, intonation), quality checks, and speech/noise/music classification without emotion inference |
| `tampilan.js` | Renderer contract and Chibi adapter; no imports from memory, permission, sensor, or conversation modules |
| `lokal.py` | Standard-library Python service: SQLite transactions, input validation, token authentication, interaction profile and task evaluation |
| `agent.js` | Whitelisted local tools, approval gates, bounded planning/execution, multimodal context, proactive permission guards |
| `pendamping.js` | Temporary user-condition state, safe-reply guard for sensor claims and possessive/blaming text, quiet/focus/casual activity state machine, quiet-hours, frequency, cooldown and refusal helpers |
| `perasaan.js` | Deterministic six-emotion simulation, intensity, inertia, recovery, expression mapping and fictional narration |
| `tests/` | Python persistence/API tests, Node unit/integration tests for M0–M4, and the mixed-session soak harness in `tests/soak/run.mjs` |
| `stt.js` | Microphone capture (16 kHz), VAD speech cutter, WAV encoding, transcription request |
| `eyes.js` | Vision wrapper: cautious temporal-safe summaries, tentative expression labels, gesture detection, canvas overlay, worker restart on hang |
| `eyes-worker.js` | Web Worker that loads and runs Human.js and measures frame brightness |
| `chibi.js` | Procedural chibi character: expressions, poses, clothing/hair options, touch hit zones |
| `monitor.js` | Monitor panel data collection and rendering |
| `supertonic/` | Vendored Supertonic TTS scripts, voice styles `F1`–`F5`, and (not in git) ONNX models |

## Requirements

- Windows 10/11 with PowerShell
- Python 3.10+ for SQLite memory and agent features; no Python packages required. The launcher checks `py`, `python`, and standard per-user Python installs.
- Brave (opened by default), Microsoft Edge, or Google Chrome (Web Speech API / WebGPU)
- An NVIDIA GPU with CUDA 13 drivers (strongly recommended — four workloads share one GPU)
- Internet access on first load (Human.js models, ONNX Runtime Web, Poppins font are loaded from CDNs)
- Optional: an API key from Anthropic, Google AI Studio, or an OpenAI-compatible provider, **or** [Ollama](https://ollama.com) with a chat model pulled for full conversations

## Setup

Large model files are excluded from git because they exceed GitHub size limits.

**Automatic (recommended):**

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File Setup.ps1
```

`Setup.ps1` downloads the official llama.cpp Windows CUDA build, the Qwen3-ASR 1.7B Q8_0 GGUF weights, and the Supertonic ONNX models into the right folders. Useful switches: `-Check` only verifies completeness, `-Rencana` prints the download plan without downloading, `-Cpu` picks the CPU-only llama.cpp build, `-Force` redownloads everything.

**Manual:** create the following folders and place the files as shown:

```text
stt/
  llama/   llama-server.exe + its DLLs (llama.cpp Windows CUDA 13.5 x64 release build)
  model/   Qwen3-ASR-1.7B-Q8_0.gguf
           mmproj-Qwen3-ASR-1.7B-Q8_0.gguf
supertonic/
  onnx/    duration_predictor.onnx
           text_encoder.onnx
           vector_estimator.onnx
           vocoder.onnx
           tts.json
           unicode_indexer.json
```

- `stt/llama/` comes from the official llama.cpp Windows CUDA release (`llama-*-bin-win-cuda-13.5-x64.zip` plus the matching `cudart-llama-bin-win-cuda-13.5-x64.zip`, extracted together).
- `stt/model/` comes from the Qwen3-ASR 1.7B GGUF Q8_0 distribution (model + `mmproj` vision/audio projector).
- `supertonic/onnx/` comes from the Supertonic repository (`web/onnx` assets).

Optional — for full conversational replies, pick either:

- **Cloud API key (BYOK)** — open **Pengaturan → Otak**, choose a provider, paste your key, then **Simpan dan tes**. The key is stored only in this browser and sent directly to that provider. Keys can be removed with **Hapus kunci**.
- **Ollama (local)**:

  ```bash
  ollama pull <any chat model>
  ```

## Running

1. Double-click `Mulai.bat` (opens Brave at `http://localhost:8765`, or the system default browser if Brave is not found), or run manually:

   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File server.ps1 -Buka
   ```

2. Click **Bangunkan** ("Wake up"). Ringly greets you, then loads hearing, brain, camera, and vision.
3. Talk, type in the message box, or interact with the character.

Close the PowerShell window to stop everything, including llama-server.

### How it works at runtime

- Every 150 ms a camera frame is sent to the vision worker. Brightness and detections update a temporal tracker so gaze, pose, gesture, expression, and scene observations require sustained evidence rather than one frame. Spoken return/gesture/cup suggestions require proactive permission and the shared five-minute cooldown; camera labels are tentative and never infer identity, preferences, or inner feelings.
- Microphone audio is cut into utterances by an adaptive VAD (starts after two loud chunks, ends after 0.8 s of silence or at 20 s). Each utterance is timestamped and analyzed for relative energy, tempo, pauses, and intonation when recording quality is adequate; noise and music are rejected as speech, and features are not mapped to emotions. Interim transcriptions are requested roughly every second while you speak and cancelled as soon as the final utterance is sent. A final transcript is sent to `hear()` only if its observation is still fresh; stale results are discarded, and typed messages clear old microphone speech state.
- `perasaan.js` updates the simulated character emotion from each message or friendly/boundary touch; intensity and inertia control its size, and idle time restores the baseline. Emotion guides idle expressions and the combined model context; explicit reply tags can override the expression temporarily. Replies come from the configured cloud brain (SSE) or Ollama, then the regex fallback. Completed sentences are queued for TTS while the reply is still streaming.
- Supertonic synthesizes sentence *n+1* while sentence *n* is playing, the mouth follows the output audio's RMS level, and the next utterance is only captured after speech and echo have finished. If Supertonic fails mid-reply, the browser voice continues from the current sentence.
- The reply text carries an expression tag (`[senang]`, …) and optionally one `[ingat: fact]` tag. The expression drives the face; the fact is added to persistent memory. Both tags are stripped before speaking.

### Side panel

The side panel has two tabs: **Masukan** (input) and **Pengaturan** (settings).

**Masukan**
- Camera preview — click to enlarge, click again to restore.
- Live "what Ringly sees" summary and raw detection details.
- Microphone state, active brain indicator, live partial transcript, transcript history (last 30 utterances).
- Message box and **Hentikan (Esc)** button while Ringly is thinking or speaking.
- **Aktivitas pendampingan** — start/pause/resume/stop **Menemani diam**, **Sesi fokus**, or **Percakapan santai**, with active duration and switch history; switching keeps the chat history and context.
- **Monitor** — performance and hardware stats.

**Pengaturan**
- Display modes: **Chibi** and **Kaomoji** (Live2D, 3D, and Real are placeholders).
- **Tampilan Chibi** — hair, eyes, outfit, skirt, colors, background.
- **Coba ekspresi** — preview any of the expressions for a few seconds.
- **Emosi dan perasaan Ringly** — six emotion meters, fictional narration, reactivity/inertia sliders, recent history, and a separate emotion reset that preserves conversation memory.
- **Izin data dan perangkat** — separate switches for camera capture, microphone capture, SQLite local storage, cloud text, and cloud camera. Revoking capture stops the matching sensor; revoking cloud text or camera aborts matching in-flight work; action permissions stay in the Agent panel.
- **Otak** — provider selection, API key, model, custom Base URL, opt-in camera image sending, test and delete-key buttons.
- **Memori** — SQLite-backed notes, manual entry, **Ekspor memori**, **Impor memori**, and **Lupakan semua**.
- **Agent dan model pengguna** — separate agent/proactive opt-ins, proactive quiet hours and frequency (low/normal/high), one-time plan/action approval dialogs, audit results, persona name/style, explicit preferences, experience summaries, and observed interaction profile.
- **Pengaturan suara** — voice style F1–F5, volume, pitch, tempo, voice test.
- **Kurangi animasi** — manual reduced-motion switch (remembered in this browser); follows the system `prefers-reduced-motion` setting unless overridden.
- Fullscreen button; keyboard: `H` hides/shows the side panel, `Esc` stops the current reply, and arrow/Home/End keys move between tabs and display modes.

## Configuration

- App origin and port: `$port = 8765` in `server.ps1`.
- STT server URL: `URL_STT` in `stt.js` (`http://127.0.0.1:8766`).
- Brain providers and default models: `PENYEDIA` in `otak.js`; settings (`otak1`) hold provider, key, model, Base URL, and the camera toggle — the camera image is **off** by default.
- Memory: `data/ringly.sqlite3`, shared by browser profiles using this project folder, not synced between machines. Limits: 100 facts, 1,000 messages, 50 preferences, 30 summaries, 500 activity records. Old `ingatan1` memory migrates only into an empty database and is removed only after success.
- Emotion settings/history are stored in the same SQLite database and included in memory exports. Older exports without emotions restore the baseline. Emotion reset preserves chat; full memory reset also clears emotions. Without SQLite, simulation remains temporary in the page.
- JSON exports use `jenis: "ringly-memori"`, `versi: 2`, and omit API keys, permissions, and task audits. Import accepts versions 1/2 up to 64 MB, validates before replacing data, and disables agent/proactive permissions. Exports contain personal data; protect backups. `data/` and SQLite files are excluded from git.
- Data permissions: `ringly-izin-data-v1` in `localStorage`, defaults `{kamera: true, mikrofon: true, simpan: true, cloudTeks: true, cloudKamera: false}`. Camera-to-cloud requires `kamera && cloudKamera`; microphone-to-cloud requires `mikrofon && cloudTeks`; text-to-cloud requires `cloudTeks`; `simpan` gates every SQLite write (messages, facts, emotion, agent writes). Agent/proactive action permissions remain in SQLite (`izin.agent`, `izin.proaktif`) and default off. API keys stay only in `otak1`; provider error messages redact keys, and exports never read `otak1`.
- Agent and proactive permissions default to off and are controlled in **Pengaturan → Agent dan model pengguna**. Only approved local memory tools run; there is no shell, arbitrary file access, app launching, or external messaging. Native tool support and a cloud API key are required; ordinary Ollama chat does not use tools.
- Proactive timing settings are stored in `localStorage` (`proaktif1`): quiet hours `{aktif, mulai, selesai}` (default disabled, 22:00–07:00) and `frekuensi` (`rendah` / `normal` / `tinggi`, default `normal`). Refusals are kept only in the page session. Current activity state is in-memory and resets on reload; conversation context and memory remain in SQLite.
- Ollama endpoint: `http://localhost:11434` in `index.html` (`findModel`, `jawabLokal`). Embedding-only models are skipped automatically.
- Character defaults: `BAWAAN` and `PILIHAN` in `chibi.js`; user overrides are saved in `localStorage` (`gaya`).
- Speech settings (`vol`, `pit`, `spd`, `svoice`), display mode, and active side tab are persisted in `localStorage`.

## Troubleshooting

- **API error / "Otak API gagal ..."** — check the key, model name, and Base URL in **Pengaturan → Otak**, then use **Simpan dan tes**. Ordinary chat falls back to Ollama/simple replies; agent mode deliberately stops without repeating actions.
- **"SQLite/agent tidak tersedia"** — install Python 3.10+, restart `Mulai.bat`, and ensure the project folder is writable. Do not use a plain static server for SQLite features.
- **Agent tool errors** — the selected provider/model must support native tool calling; approve the plan and each proposed write. Rejected actions are not repeated within the same request.
- **"Model wajib diisi untuk Base URL kustom"** — a custom Base URL requires an explicit model name.
- **"STT lokal belum jalan, pakai pendengaran Edge"** — llama-server was not found on port 8766 or the model files are missing. Check `stt/llama/llama-server.exe` and `stt/model/`.
- **"Supertonic gagal ... pakai suara Edge"** — model files missing in `supertonic/onnx/` or GPU memory exhausted; the app falls back to the browser voice automatically.
- **"Penglihatan gagal / pengenalan macet"** — GPU out of memory. The vision worker restarts itself; close other GPU-heavy apps or reduce other loads.
- **No full replies** — neither an API key nor a working Ollama model is available. Check the brain line in the **Masukan** tab.
- **Import failed** — the file must be a JSON memory export from this app (`jenis: "ringly-memori"`) and not empty.
- **No internet on first run** — Human.js models and ONNX Runtime are loaded from jsDelivr, so vision and TTS loading will fail.
- **Permission or sensor errors** — restore the switch in **Pengaturan → Izin data dan perangkat**. `Coba kamera lagi` / `Coba mikrofon lagi` retry after a failure; typed chat continues while camera or microphone is unavailable. Revoked cloud permissions stop matching in-flight requests without deleting memory.

## Limitations

- Desktop-focused: Windows + Brave/Edge/Chrome; no mobile layout or mobile speech recognition support is guaranteed.
- Large local models: expect several GB of downloads and significant GPU/VRAM use when STT, TTS, and vision run together.
- SQLite memory is shared within the project folder, not isolated per browser profile or synced between devices. JSON export is a backup, not encryption; reset is logical deletion, not guaranteed forensic erasure.
- A cloud brain receives conversation, memory, simulated emotion context, textual camera observations, microphone/transcript state, activity, and interaction statistics. Raw camera frames are sent only if enabled. Raw camera/audio are never persisted by the memory service. Use a restricted/spend-limited API key.
- Proactive suggestions are local rules, not autonomous general-purpose reasoning. User modeling is observed statistics and explicit preferences, not inferred needs or health/personality analysis.
- Observation limits: camera expressions are tentative labels, not facts about inner feelings; the largest face is not an identity; voice features (including loud volume) are not emotions; brightness, quality, and stability thresholds are heuristics and can misclassify noisy or unusual input. When evidence conflicts, the fused result stays uncertain (`ragu`) rather than guessing. Stale sensor data is ignored, and camera or microphone can be off while text companionship continues.
- Emotion is a local heuristic simulation, not consciousness, actual feelings, user diagnosis, or hidden model reasoning. Keywords and negations can be misunderstood. Camera emotion does not train this state, and negative mood never grants permissions or justifies possessive behavior. User-condition guesses are temporary, uncertain, and not diagnosis; the safe-reply guard is a pattern filter, not a guarantee against every phrasing. Memory relevance uses simple token matching, not semantic understanding.
- Tool success is recorded evidence, not proof every goal is complete. Evaluation is marked for review; rejected or failed actions remain incomplete.
- Live2D, 3D, and "Nyata" display modes are placeholders, not implemented.

## Tests

```bash
python -m unittest discover -s tests -v
node --test tests/*.mjs

# Short soak smoke (validates the harness; not an 8-hour gate result)
node tests/soak/run.mjs --seconds 20 --tick-ms 40 --warmup 4 --sample 2 --max-growth-mb 24

# M1 1.3 gate on the reference device (8 hours)
node tests/soak/run.mjs --minutes 480 --warmup 60 --sample 30 --max-growth-mb 24
```

Python tests use temporary SQLite databases and an ephemeral HTTP server, including conversation/emotion round trips, reopening the database, resets, atomic import validation, and 24 memory-continuity scenarios covering remember, duplicate, correction, delete, search, export/import, reset, and persistence after reopening. JavaScript tests execute the actual inline UI functions in a VM with simulated browser services, covering chat-to-speech flow, startup input preservation, unavailable SQLite/Ollama, provider/TTS failures, permission denial and cancellation, alongside emotion, agent, module-boundary, permission-matrix, sensor-revocation, API-key redaction, renderer, M2 observation tests (shared observation metadata and expiry, lack of fabricated confidence, synthetic voice cases, cautious face/light summaries, temporal tracking, stale transcript rejection, 26 fusion/conflict scenarios), and M3 tests: temporary user condition and expiry, safe-reply guard, 30-minute silent activity without invitations, focus start/pause/resume/stop and context-preserving switching, proactive typing/speaking/quiet-hours/cooldown/frequency/refusal/off gates, relevant-experience context, and cache alignment after deletion, import, and reset. M4 tests cover visual-contract normalization, deterministic turn status and expression, distinct speaking/listening/thinking poses and captions, mouth closure when audio is silent, reduced-motion system/manual behavior, renderer switching cleanup and failure fallback to Kaomoji, keyboard navigation, accessibility markup, and a CPU benchmark of the Chibi renderer (fake canvas, not a real browser/GPU FPS measurement). These simulations do not prove real device or full browser interaction success.

`tests/soak/run.mjs` starts the real `lokal.py` backend on a temporary SQLite database and runs a mixed session: cloud replies, provider failure/recovery, cloud-text denial, storage revocation, agent permission gates, camera/vision/microphone start-stop and revocation, in-flight camera-cloud cancellation, memory search/export, and renderer frames. It samples `heapUsed` only after warm-up with garbage collection forced (the harness re-executes itself with `--expose-gc` when needed), records net/trend growth against `--max-growth-mb`, then stops and restarts the backend on the same database and reloads a fresh `ingatan.js` module to verify facts, messages, preferences, persona, emotion, bounded lists, and that exports/logs contain no API key. Any hang beyond `--timeout-ms`, runtime error, backend crash, memory growth above the limit, missing recovery path, or failed restart check returns a nonzero exit code with a JSON summary.

A short smoke run only validates the harness. The 8-hour reference-device run is still required before marking milestone M1 1.3 as passed; record its JSON summary and device details.

Repeatable browser smoke checks (use a separate project copy so its SQLite database is isolated):
1. Send a typed greeting; confirm a reply, audio output and two stored messages. Reload and verify both messages remain.
2. Switch Chibi/Kaomoji, save an explicit fact and emotion dynamics, then export/import the memory and verify the values return.
3. Wake Ringly with camera/microphone permission denied; verify typed chat still works and the error is visible.
4. In the test copy, stop its own SQLite backend and use an unavailable custom provider; verify errors are visible, chat recovers, and agent actions are not replayed. Do not stop processes belonging to another session.
5. Monitor browser errors and distinguish expected failure-test errors from unexpected exceptions. Real provider and device accuracy checks remain separate.
6. M4 display checks: switch Chibi ↔ Kaomoji and confirm memory, persona, and permissions stay unchanged; verify listening/thinking/speaking show distinct poses/captions and the mouth closes after speech stops; enable **Kurangi animasi** and confirm motion stops while status remains visible.
7. Tab to the tabs and display-mode buttons and move with arrow/Home/End keys; measure Chibi FPS in the real browser with the main features active against the 30 FPS gate.

## Credits and licenses

- Emotion-feature inspiration: [Nurani](https://github.com/kazadarojat/nurani) and [Kanjou](https://kazadarojat.github.io/kanjou/). Ringly uses its own local simulation integrated with existing expressions and memory.
- [Human](https://github.com/vladmandic/human) — MIT license.
- [Supertonic](https://github.com/supertone-inc/supertonic) — bundled under the BigScience Open RAIL-M License (see `supertonic/LICENSE`); model weights are not included in this repository.
- [llama.cpp](https://github.com/ggml-org/llama.cpp) — MIT license; Qwen3-ASR model weights are distributed under their own license.
- [ONNX Runtime Web](https://onnxruntime.ai) and [Poppins](https://fonts.google.com/specimen/Poppins) are loaded from CDNs.
