# Endearingly — Ringly

**English** | [日本語](README.ja.md)

Ringly is a local virtual companion that lives in your browser. She sees through your webcam, hears you through your microphone, chats using a local LLM or your own cloud API key, and talks back with a local text-to-speech engine — all while appearing as a chibi, a text kaomoji, a Live2D Hiyori avatar, or an animated 3D VRM avatar.

Almost everything runs on your own machine. Vision models and runtime libraries such as ONNX Runtime Web load from CDNs, the 3D avatar runtime and sample VRM are downloaded locally by `Setup.ps1`, and cloud chat providers are contacted only when you configure an API key. The app UI and source comments are written in Indonesian.

![Ringly running in the browser](docs/screenshot.png)

## Quick start

1. On Windows, double-click **`Mulai.bat`**. If models are missing, it offers to download them automatically (~3 GB plus ~12 MB for the 3D avatar).
2. Click **Bangunkan** ("Wake up"), then talk, type, or touch the character.
3. Optional: add an API key in **Pengaturan → Otak**, or run Ollama locally.

## Features

- **Vision** — face mesh, iris, emotion, age/gender estimation, body pose, hand landmarks with gesture recognition (thumbs-up, peace, open palm), and object detection via [Human](https://github.com/vladmandic/human) in a Web Worker. Brightness is measured per frame, and summaries are temporal and cautious: gaze, pose, gestures, expressions, and scene changes must persist across frames; face loss, poor lighting, and multiple people are handled; the largest face is never treated as identity, and expression labels are tentative sensor labels, not inner feelings.
- **Local camera person recognition (optional)** — off by default (`kenali` permission). You can register a face manually by name; up to 20 people with 3 numeric face embeddings each are stored only in this browser's `localStorage` (`ringly-kenalan-v1`), never as images, never exported with memory, and never sent to the cloud. Unregistered faces are not stored. Matching runs locally against the same Human.js pipeline, requires sustained evidence, reports uncertainty (`bisa salah`), and a readiness hint tells you when a face is ready to register. A recognized greeting is a proactive suggestion (off unless proactive permission is enabled; once per person per 10 minutes, suppressed while talking, busy, hidden, typing, or during quiet hours) and never triggers actions or tools. If **Kirim kamera ke cloud** is also on, the recognized name may appear in the textual camera summary sent to the provider.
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
- **Character** — hand-drawn-style chibi rendered procedurally on canvas: 78 expressions, 15 body poses (idle, listening, thinking, talking, wave, clap, salute, bow, praying, pointing, heart, open arms, dance, covering face, pleading), head tracking that follows your face, touch reactions (including a "personal space" zone), and full customization of hair, eyes, outfits, and accessories.
- **Kaomoji mode** — alternate text-face mode as a lightweight fallback, with all 78 expressions.
- **Live2D mode** — a VTuber-style Live2D avatar. When the optional Hiyori Cubism assets are present under `live2d/` (Live2D Cubism Core, pixi-live2d-display, and `hiyori_free_t08.model3.json`; not committed because of their licenses), Ringly renders and animates the Hiyori model with expressions, gaze, blinking, lip-sync, body-pose gestures, and touch zones. If those assets are absent or a script fails to load, the mode falls back to Ringly's built-in vector rig drawn on canvas (layered vector character, inverse-kinematics arms, blinking, gaze, lip-sync, 78 mood poses and expressions, 15 body poses, effects, touch zones, draggable hands). Ringly also includes her own original vector and canvas rendering; the built-in vector rig is not a `.moc3` model.
- **3D mode** — a local VRM 1.0 avatar rendered with three.js and `@pixiv/three-vrm` loaded from the local `/vrm/` runtime (no CDN needed at runtime). When `vrm/models/Astri.vrm` is present locally it is used as the primary avatar; otherwise the adapter falls back to the bundled sample `VRM1_Constraint_Twist_Sample.vrm` (pixiv). All 78 app moods map to VRM expression presets plus head, eye, and body poses; mouth (`aa`) follows speech amplitude only while speaking; body gestures cover the same 15 poses as the other renderers using two-bone arm IK from wrist targets and elbow poles plus wrist twist (angry mood rests hands on hips), bounded and frozen under reduced motion (the wave finishes as a one-shot). The camera frames the full body and honors the per-mode pan/zoom controls, touch zones are projected from the actual pose, rendering quality lowers pixel ratio in controlled steps when frames run slow, and switching away disposes the scene and WebGL context so Kaomoji responsiveness returns. The 3D module has no access to memory, conversation, or network APIs and failed loads fall back to Kaomoji.
- **Shared renderer contract and accessibility** — Chibi, Kaomoji, Live2D, and 3D consume the same visual contract (expression, status `tidur`/`siap`/`mendengarkan`/`berpikir`/`berbicara`, gaze, mouth, gesture, reduced motion) and have no access to memory, permissions, sensors, or conversation. All four modes share the **Posisi & ukuran karakter** controls (horizontal/vertical shift and character size, clamped, saved per mode in `localStorage`, and reflected in touch hit zones), with a separate reset for the active mode. Switching modes or a renderer failure never changes memory, persona, or permissions; the old renderer is released and Kaomoji remains usable when a heavier renderer cannot load. Nonverbal behavior is deterministic and follows the turn and activity rather than randomness: listening, thinking, and speaking have distinct poses, gestures, and captions, the mouth closes when audio stops, and expressions follow the response emotion. Mode and tab buttons support arrow, Home, and End keys with visible focus, and **Kurangi animasi** (or the system `prefers-reduced-motion` setting) stops decorative motion, blinking, and crossfade.
- **Monitor panel** — live FPS, detection/STT/TTS/response latency, RAM/VRAM/GPU stats.
- **Local-first and private by default** — no telemetry, no accounts, no image is sent anywhere unless you explicitly turn on **Kirim kamera** for the cloud brain. Your API key stays in this browser's `localStorage` and is sent only to the provider you choose. The local STT server only accepts requests from the app's own origin.

## Architecture

```
Mulai.bat -> Setup.ps1 -Check (offers model download when missing)
          -> server.ps1 (HttpListener :8765)
              |- serves index.html, JS modules, /supertonic/*, and guarded /live2d/* and /vrm/* assets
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
  \- Rendering : tampilan.js contract -> chibi.js / hiyori.js (Hiyori Cubism) / live2d.js (vector fallback) / live3d.js (VRM 1.0 via local import map) or Kaomoji mode
```

## Project structure

| File | Role |
|---|---|
| `Mulai.bat` | Launcher — checks models via `Setup.ps1 -Check`, then runs `server.ps1 -Buka` |
| `Setup.ps1` | Downloads llama-server, Qwen3-ASR, Supertonic models, and local three.js / three-vrm 3D assets; supports `-Check`, `-Rencana`, `-Cpu`, `-Force` |
| `server.ps1` | Local static server on `localhost:8765`, starts/stops llama-server, guarded `/live2d/` and `/vrm/` asset routes, `/stat` metrics |
| `index.html` | Main app: state, TTS pipeline, brain/vision wiring, touch handling, moods, permission panel, and thin module wrappers |
| `otak.js` | Cloud brain client (BYOK): Anthropic / Gemini / OpenAI-compatible streaming, reply and expression-tag parsing, API-key redaction |
| `ingatan.js` | Serialized SQLite API client, cached state, storage-permission gate, browser-memory migration, JSON export/import |
| `kebijakan.js` | Source × destination data permission matrix in `localStorage` (`ringly-izin-data-v1`) for capture, cloud, storage, and action boundaries |
| `percakapan.js` | Conversation orchestration (`hear` → cloud/agent/local fallback → speech), cancellation, stale-transcript rejection, cloud/storage permission gates, and no automatic replay of failed agent actions |
| `indera.js` | Camera/vision and microphone/STT sensor lifecycles with independent stop, revocation guards, temporal vision summaries, and timestamped microphone observations |
| `pengamatan.js` | Shared observation format and freshness/expiry rules, visual temporal tracker, text cue parser, and conservative text/camera/voice conflict fusion |
| `suara.js` | Audio feature extraction (relative energy, tempo, pauses, intonation), quality checks, and speech/noise/music classification without emotion inference |
| `tampilan.js` | Renderer contract, Kaomoji renderer, and Chibi / Live2D (Hiyori with vector fallback) / 3D adapters; no imports from memory, permission, sensor, or conversation modules |
| `lokal.py` | Standard-library Python service: SQLite transactions, input validation, token authentication, interaction profile and task evaluation |
| `agent.js` | Whitelisted local tools, approval gates, bounded planning/execution, multimodal context, proactive permission guards |
| `pendamping.js` | Temporary user-condition state, safe-reply guard for sensor claims and possessive/blaming text, quiet/focus/casual activity state machine, quiet-hours, frequency, cooldown and refusal helpers |
| `perasaan.js` | Deterministic six-emotion simulation, intensity, inertia, recovery, expression mapping and fictional narration |
| `tests/` | Python persistence/API tests, Node unit/integration tests for M0–M6, and the mixed-session soak harness in `tests/soak/run.mjs` |
| `stt.js` | Microphone capture (16 kHz), VAD speech cutter, WAV encoding, transcription request |
| `eyes.js` | Vision wrapper: cautious temporal-safe summaries, tentative expression labels, gesture detection, canvas overlay, worker restart on hang |
| `eyes-worker.js` | Web Worker that loads and runs Human.js and measures frame brightness |
| `chibi.js` | Procedural chibi character: expressions, poses, clothing/hair options, touch hit zones |
| `hiyori.js` | Live2D Cubism Hiyori adapter: loads PIXI + Cubism Core + pixi-live2d-display from `/live2d/`, maps all app moods to model parameters, camera/view mapping, touch zones, cleanup |
| `live2d.js` | Built-in VTuber-style vector rig drawn on canvas (fallback when Hiyori assets are unavailable): poses, IK arms, expressions, effects, touch zones, draggable hands |
| `live3d.js` | 3D VRM adapter: lazy three.js / three-vrm imports, VRM loading and cleanup, mood-to-expression mapping, pose/gesture animation, camera framing, projected touch zones, adaptive quality |
| `monitor.js` | Monitor panel data collection and rendering |
| `supertonic/` | Vendored Supertonic TTS scripts, voice styles `F1`–`F5`, and (not in git) ONNX models |
| `vrm/` | Local three.js / three-vrm runtime (`core/`) and sample VRM model (`models/`), downloaded by `Setup.ps1`; excluded from git |
| `live2d/` | Optional Live2D Cubism runtime (`core/`) and Hiyori model (`models/hiyori/`), provided manually after accepting Live2D licenses; excluded from git |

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

`Setup.ps1` downloads the official llama.cpp Windows CUDA build, the Qwen3-ASR 1.7B Q8_0 GGUF weights, the Supertonic ONNX models, and the local 3D avatar runtime (three.js 0.180.0, `@pixiv/three-vrm` 3.4.4, and the sample VRM model, about 12 MB) into the right folders. Useful switches: `-Check` only verifies completeness, `-Rencana` prints the download plan without downloading, `-Cpu` picks the CPU-only llama.cpp build, `-Force` redownloads everything.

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
vrm/                        (prepared automatically by Setup.ps1)
  core/    three.module.min.js, three.core.min.js
           jsm/loaders/GLTFLoader.js, jsm/utils/BufferGeometryUtils.js
           three-vrm.module.min.js
  models/  Astri.vrm (optional local avatar, preferred when present)
           VRM1_Constraint_Twist_Sample.vrm
live2d/                     (optional, manual for Hiyori Cubism mode)
  core/    pixi.min.js, live2dcubismcore.min.js, pixi-live2d-display-cubism4.min.js
  models/hiyori/hiyori_free_t08.model3.json (+ model textures/moc3)
```

- `stt/llama/` comes from the official llama.cpp Windows CUDA release (`llama-*-bin-win-cuda-13.5-x64.zip` plus the matching `cudart-llama-bin-win-cuda-13.5-x64.zip`, extracted together).
- `stt/model/` comes from the Qwen3-ASR 1.7B GGUF Q8_0 distribution (model + `mmproj` vision/audio projector).
- `supertonic/onnx/` comes from the Supertonic repository (`web/onnx` assets).
- `vrm/core/` comes from jsDelivr (`three@0.180.0/build/three.module.min.js`, `three.core.min.js`, `examples/jsm/loaders/GLTFLoader.js`, `examples/jsm/utils/BufferGeometryUtils.js`, `@pixiv/three-vrm@3.4.4/lib/three-vrm.module.min.js`); `vrm/models/VRM1_Constraint_Twist_Sample.vrm` comes from the `pixiv/three-vrm` examples. `vrm/core/` and `vrm/models/` are excluded from git and served only through `server.ps1`'s guarded `/vrm/` route. To use a different avatar, place a VRM 1.0 file at `vrm/models/Astri.vrm` (the primary slot) or edit `MODEL` in `live3d.js`; if the primary file is missing or fails to load, the sample model is used instead.
- `live2d/` is **not** downloaded by `Setup.ps1`. To use the Hiyori Cubism model you must obtain the Live2D Cubism Core files, `pixi-live2d-display`, and the Hiyori free model yourself and accept the Live2D "Free Material License Agreement" and "Terms of Use". Without these files, Live2D mode still works using the built-in vector rig in `live2d.js`.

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
- Display modes: **Chibi**, **Kaomoji**, **Live2D**, and **3D** (**Nyata** is still a placeholder).
- **Posisi & ukuran karakter** — per-mode horizontal shift, vertical shift (−50%…+50%), and character size (50%…200%), clamped, saved automatically per mode, and respected by both drawing and touch hit zones; **Kembalikan posisi & ukuran** resets only the active mode.
- **Tampilan Chibi** — hair, eyes, outfit, skirt, colors, background.
- **Coba ekspresi** — preview any of the 78 expressions and 15 body poses for a few seconds; the pose preview resets automatically.
- **Emosi dan perasaan Ringly** — six emotion meters, fictional narration, reactivity/inertia sliders, recent history, and a separate emotion reset that preserves conversation memory.
- **Kenali orang lewat kamera (lokal)** — optional person registration: enable **Kenali orang di kamera**, type a name, click **Daftarkan wajah yang terlihat**, and remove individual names or forget all faces. A readiness line explains whether the camera is off, permission is disabled, a face is too small/too many faces are visible, or a face is ready to register.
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
- Data permissions: `ringly-izin-data-v1` in `localStorage`, defaults `{kamera: true, mikrofon: true, simpan: true, cloudTeks: true, cloudKamera: false, kenali: false}`. Camera-to-cloud requires `kamera && cloudKamera`; microphone-to-cloud requires `mikrofon && cloudTeks`; text-to-cloud requires `cloudTeks`; `simpan` gates every SQLite write (messages, facts, emotion, agent writes). Agent/proactive action permissions remain in SQLite (`izin.agent`, `izin.proaktif`) and default off. Registered faces live separately in `localStorage` under `ringly-kenalan-v1` (up to 20 people, 3 embeddings each; numeric vectors only, not images), are never exported, and are never deleted by memory reset. API keys stay only in `otak1`; provider error messages redact keys, and exports never read `otak1`.
- Agent and proactive permissions default to off and are controlled in **Pengaturan → Agent dan model pengguna**. Only approved local memory tools run; there is no shell, arbitrary file access, app launching, or external messaging. Native tool support and a cloud API key are required; ordinary Ollama chat does not use tools.
- Proactive timing settings are stored in `localStorage` (`proaktif1`): quiet hours `{aktif, mulai, selesai}` (default disabled, 22:00–07:00) and `frekuensi` (`rendah` / `normal` / `tinggi`, default `normal`). Refusals are kept only in the page session. Current activity state is in-memory and resets on reload; conversation context and memory remain in SQLite.
- Ollama endpoint: `http://localhost:11434` in `index.html` (`findModel`, `jawabLokal`). Embedding-only models are skipped automatically.
- Character defaults: `BAWAAN` and `PILIHAN` in `chibi.js`; user overrides are saved in `localStorage` (`gaya`).
- Speech settings (`vol`, `pit`, `spd`, `svoice`), display mode (`mode2`), per-mode character position/size (`tata1`), and active side tab are persisted in `localStorage`. 3D runtime and model files live under `vrm/`; the page maps bare `three`, `three/addons/`, and `@pixiv/three-vrm` imports to `/vrm/core/` in its import map.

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
- **"Mode 3D gagal dimuat ... kembali ke Kaomoji"** — the local 3D runtime/model is missing (`vrm/core/`, `vrm/models/`) or WebGL is unavailable. Run `Setup.ps1 -Check`; the app automatically falls back to Kaomoji without changing memory, persona, or permissions.
- **3D mode feels slow** — close other GPU-heavy apps or switch to Kaomoji; the 3D renderer already lowers its pixel ratio in controlled steps when frames run slow, and leaving 3D disposes the scene, canvas, and WebGL context.
- **Live2D shows the vector rig instead of Hiyori** — the optional `live2d/core/` and `live2d/models/hiyori/` assets are missing or failed to load (see Setup). The console reports `Hiyori tidak tersedia, memakai rig vektor`; the vector fallback remains fully usable.
- **No internet on first run** — Human.js models and ONNX Runtime are loaded from jsDelivr, so vision and TTS loading will fail (the 3D runtime itself is local inside `vrm/`).
- **Permission or sensor errors** — restore the switch in **Pengaturan → Izin data dan perangkat**. `Coba kamera lagi` / `Coba mikrofon lagi` retry after a failure; typed chat continues while camera or microphone is unavailable. Revoked cloud permissions stop matching in-flight requests without deleting memory.

## Limitations

- Desktop-focused: Windows + Brave/Edge/Chrome; no mobile layout or mobile speech recognition support is guaranteed.
- Large local models: expect several GB of downloads and significant GPU/VRAM use when STT, TTS, and vision run together.
- SQLite memory is shared within the project folder, not isolated per browser profile or synced between devices. JSON export is a backup, not encryption; reset is logical deletion, not guaranteed forensic erasure.
- A cloud brain receives conversation, memory, simulated emotion context, textual camera observations, microphone/transcript state, activity, and interaction statistics. Raw camera frames are sent only if enabled. Raw camera/audio are never persisted by the memory service. Use a restricted/spend-limited API key.
- Proactive suggestions are local rules, not autonomous general-purpose reasoning. User modeling is observed statistics and explicit preferences, not inferred needs or health/personality analysis.
- Observation limits: camera expressions are tentative labels, not facts about inner feelings; the largest face is not an identity; optional registered-face matching is a local similarity guess that can be wrong (for example under poor light, with similar-looking people, or at an angle), requires 1.5 seconds of sustained detection, is subject to proactive permission and cooldowns, and never grants permissions or runs tools; voice features (including loud volume) are not emotions; brightness, quality, and stability thresholds are heuristics and can misclassify noisy or unusual input. When evidence conflicts, the fused result stays uncertain (`ragu`) rather than guessing. Stale sensor data is ignored, and camera or microphone can be off while text companionship continues.
- Emotion is a local heuristic simulation, not consciousness, actual feelings, user diagnosis, or hidden model reasoning. Keywords and negations can be misunderstood. Camera emotion does not train this state, and negative mood never grants permissions or justifies possessive behavior. User-condition guesses are temporary, uncertain, and not diagnosis; the safe-reply guard is a pattern filter, not a guarantee against every phrasing. Memory relevance uses simple token matching, not semantic understanding.
- Tool success is recorded evidence, not proof every goal is complete. Evaluation is marked for review; rejected or failed actions remain incomplete.
- Live2D mode uses the Hiyori Cubism model only when its assets and the required Live2D licenses are provided locally; otherwise it uses Ringly's built-in vector rig, which is not a `.moc3` model. The 3D mode is a VRM 1.0 adapter built on the shared renderer contract (expressions, head/eye look, lip-sync, gestures, touch zones, quality scaling) using a redistributable sample avatar, not a custom rigging/physics system or face-capture animation; the "Nyata" display mode remains a placeholder. Large 3D models other than the bundled sample are not shipped or tested, and headless browser checks cannot validate real-webcam interactions or final visual taste. Registered-face matching cannot prove identity, and stored embeddings are low-dimensional biometric-like data in browser storage: remove them with **Lupakan semua wajah** or clear site data if desired.

## Tests

```bash
python -m unittest discover -s tests -v
node --test tests/*.mjs

# Short soak smoke (validates the harness; not an 8-hour gate result)
node tests/soak/run.mjs --seconds 20 --tick-ms 40 --warmup 4 --sample 2 --max-growth-mb 24

# M1 1.3 gate on the reference device (8 hours)
node tests/soak/run.mjs --minutes 480 --warmup 60 --sample 30 --max-growth-mb 24
```

Python tests use temporary SQLite databases and an ephemeral HTTP server, including conversation/emotion round trips, reopening the database, resets, atomic import validation, and 24 memory-continuity scenarios covering remember, duplicate, correction, delete, search, export/import, reset, and persistence after reopening. JavaScript tests execute the actual inline UI functions in a VM with simulated browser services, covering chat-to-speech flow, startup input preservation, unavailable SQLite/Ollama, provider/TTS failures, permission denial and cancellation, alongside emotion, agent, module-boundary, permission-matrix, sensor-revocation, API-key redaction, renderer, M2 observation tests (shared observation metadata and expiry, lack of fabricated confidence, synthetic voice cases, cautious face/light summaries, temporal tracking, stale transcript rejection, 26 fusion/conflict scenarios), and M3 tests: temporary user condition and expiry, safe-reply guard, 30-minute silent activity without invitations, focus start/pause/resume/stop and context-preserving switching, proactive typing/speaking/quiet-hours/cooldown/frequency/refusal/off gates, relevant-experience context, and cache alignment after deletion, import, and reset. M4 tests cover visual-contract normalization, deterministic turn status and expression, distinct speaking/listening/thinking poses and captions, mouth closure when audio is silent, reduced-motion system/manual behavior, renderer switching cleanup and failure fallback to Kaomoji, keyboard navigation, accessibility markup, all 78 expressions and 15 body poses across Chibi, Live2D, and 3D (distinctness, bounds, reduced-motion freezing, gesture preview UI reset), camera-recognition readiness text without embedding leakage, cautious sustained and throttled recognized-name greetings, and CPU benchmarks of the Chibi and Live2D renderers (fake canvas, not a real browser/GPU FPS measurement). Live2D tests also cover all app moods, 15 distinct gesture silhouettes, touch/drag zones, normalized adapter input, source isolation, and absence of Cubism/Haru assets. M5 tests cover the guarded `/live2d/` asset route and ignore rules, 24 repeated three-mode switches with renderer cleanup and unchanged memory/persona/permissions, and a Kaomoji CPU benchmark. M6 tests cover the import map and local `/vrm/` route guard, icon/mode button and asset provisioning in `Setup.ps1`, every app mood's expression weights and mouth gating, distinct/bounded/cancellable gestures, deterministic and reduced-motion poses, camera pan/zoom clamping, projected touch zones, adaptive quality steps, source-level WebGL cleanup and optimization checks, the cached `muat3d` wrapper, 20 cross-mode switches with renderer disposal and unchanged memory/persona/permissions, same-mode reuse, 3D-failure fallback to Kaomoji with a clear note, and presence/size of the local 3D assets (skipped only when the assets are absent). The suite currently contains 190 JavaScript tests and 19 Python tests. These simulations do not prove real device or full browser interaction success; reference-device browser measurements are recorded below.

`tests/soak/run.mjs` starts the real `lokal.py` backend on a temporary SQLite database and runs a mixed session: cloud replies, provider failure/recovery, cloud-text denial, storage revocation, agent permission gates, camera/vision/microphone start-stop and revocation, in-flight camera-cloud cancellation, memory search/export, and renderer frames. It samples `heapUsed` only after warm-up with garbage collection forced (the harness re-executes itself with `--expose-gc` when needed), records net/trend growth against `--max-growth-mb`, then stops and restarts the backend on the same database and reloads a fresh `ingatan.js` module to verify facts, messages, preferences, persona, emotion, bounded lists, and that exports/logs contain no API key. Any hang beyond `--timeout-ms`, runtime error, backend crash, memory growth above the limit, missing recovery path, or failed restart check returns a nonzero exit code with a JSON summary.

A short smoke run only validates the harness. The 8-hour reference-device run is still required before marking milestone M1 1.3 as passed; record its JSON summary and device details.

### M5 reference-device measurements

Measured on 2026-12-24 (WIB) with Brave 159.1.101.67 headless, GPU enabled, an isolated temporary profile, a 1280×800 viewport, and the real page/canvas loop on the Windows reference machine (NVIDIA GeForce RTX 2050 4 GB; WebGL reports ANGLE/Direct3D11 on the RTX 2050). Main visual features were active: gaze, cycling expressions, speaking gesture, and audio-driven mouth amplitude.

- **Live2D FPS**: 60.4 FPS over 5 s cold (302 frames; draw work 1.63 ms average, 4.7 ms p95, 5.8 ms max) and 60.3 FPS after 24 mode switches (1.63 ms average, 4.0 ms p95). Direct synchronous real-canvas throughput was 1,838 draw calls/s. The 30 FPS gate is met; 60 FPS was the vsync ceiling.
- **Load time**: a saved-Live2D cold reload reached the Live2D renderer at 169 ms and the first frame at 202 ms after navigation (load event 186 ms). Switching Chibi → Live2D took 266 ms.
- **Mode switching**: 24 switches across Chibi, Live2D, and Kaomoji all succeeded (34.3 ms average and 62.4 ms max in the second batch of 12). Canvases stayed at 2 (`#c`, `#view`), DOM nodes 1,399, event listeners 127, and documents 1 throughout.
- **Memory**: JS heap was 1.69 MB after Chibi loaded, 2.33 MB after the Live2D module loaded, 2.37 MB after 12 switches, and 2.33 MB after 24 switches. The isolated Brave process tree used about 562 MB working set (including a 139 MB GPU process); per-process VRAM attribution was unavailable from `nvidia-smi` on Windows.
- **Fallback and errors**: forcing `muatLive2d` to fail switched to Kaomoji, persisted `mode2=kaomoji`, and displayed `Mode Live2D gagal dimuat: ...; kembali ke Kaomoji.` with zero console errors or failed network requests. Chibi measured 58.4 FPS with one 182 ms initial outlier (p95 frame gap 16.8 ms); Kaomoji has a separate CPU benchmark in `tests/test_m5.mjs`.

These measurements cover the real browser rendering loop on the reference GPU, but headless automation does not replace a manual interactive session with a physical display, live camera, microphone, and TTS output.

### M6 isolated browser smoke check

Run on 2026-12-24 in an isolated headless Brave 159 session (temporary profile, 1200×800 window; canvas 862×654) against a local static server, without touching the live app, SQLite backend, or STT process. WebGL 2.0 was available. This is a smoke check in a headless environment, not a reference-GPU benchmark.

- **Load and cleanup**: selecting **3D** loaded the VRM in about 1.1 s (1.5–1.8 s including the switch and first frames). Repeated switches across Chibi → 3D → Kaomoji → Live2D → 3D and two extra round trips left only the expected canvases (`#c` + `#tigad` in 3D, `#c` + `#hiyori` in Live2D, 2 canvases otherwise) and zero exceptions.
- **Rendering**: frame loop ran at 61 rAF ticks/s; full `gambar` work (background 2D + VRM update + WebGL render + projection) averaged 1.1 ms per call in the headless run. Screenshots confirmed the VRM renders in frame with visible expressions for `senang`, `marah`, `sedih`, `kaget`, `tidur`, and `bicara`, plus distinct thinking (hand near face), listening (tilted head, bent arm), and waving (arm raised, one-shot return) poses. Overriding the mouth amplitude for speaking visibly opened the VRM `aa` mouth; with **Kurangi animasi** the pose froze while mouth input still applied.
- **Position/size**: setting 3D shift X=+25%, Y=−10%, size 140% moved and zoomed the model as expected, and `kena` hit-testing followed the projected pose. Hover/center probes mapped head, torso, and leg zones and returned `null` outside the character.
- **Fallback**: forcing a missing 3D module produced the fallback note `Mode 3D gagal dimuat: ...; kembali ke Kaomoji.`, switched `mode2` to `kaomoji`, removed `#tigad`, and preserved memory/persona/permissions (also covered by `tests/test_m6.mjs`). The only console errors were expected from the temporary static server (no `/api/local` POST handler and no `favicon.ico`).

Repeatable browser smoke checks (use a separate project copy so its SQLite database is isolated):
1. Send a typed greeting; confirm a reply, audio output and two stored messages. Reload and verify both messages remain.
2. Switch Chibi/Kaomoji/Live2D, save an explicit fact and emotion dynamics, then export/import the memory and verify the values return.
3. Wake Ringly with camera/microphone permission denied; verify typed chat still works and the error is visible.
4. In the test copy, stop its own SQLite backend and use an unavailable custom provider; verify errors are visible, chat recovers, and agent actions are not replayed. Do not stop processes belonging to another session.
5. Monitor browser errors and distinguish expected failure-test errors from unexpected exceptions. Real provider and device accuracy checks remain separate.
6. M4 display checks: switch Chibi ↔ Kaomoji ↔ Live2D and confirm memory, persona, and permissions stay unchanged; verify listening/thinking/speaking show distinct poses/captions and the mouth closes after speech stops; enable **Kurangi animasi** and confirm motion stops while status remains visible.
7. Tab to the tabs and display-mode buttons and move with arrow/Home/End keys; re-check Chibi and Live2D FPS in the real browser on the target display with the main features active against the 30 FPS gate (automated reference-device measurements are recorded above).
8. M6 display checks: switch to **3D**, confirm the VRM loads quickly, speaking/listening/thinking poses and expressions match the turn, the mouth moves only while speaking, the wave finishes and does not stack, and **Posisi & ukuran karakter** shifts/scales the character and touch zones per mode; switch to **Kaomoji** and confirm responsiveness returns; verify a failed 3D load shows the fallback note and leaves memory/persona/permissions intact.
9. Expression and pose checks: open **Coba ekspresi**, preview new moods such as `hormat`, `berdoa`, `menari`, `genit`, `menunjuk`, and `kedinginan`, and all 15 **Pose tubuh** buttons in Chibi, Live2D (Hiyori or vector fallback), and 3D; confirm the pose preview resets and **Kurangi animasi** freezes motion while keeping the pose. In a separate test copy, enable **Kenali orang lewat kamera**, register a face, and confirm the readiness hint, cautious greeting (`Kayaknya kamu deh`), and that **Lupakan semua wajah** removes saved faces.

## Credits and licenses

- Emotion-feature inspiration: [Nurani](https://github.com/kazadarojat/nurani) and [Kanjou](https://kazadarojat.github.io/kanjou/). Ringly uses its own local simulation integrated with existing expressions and memory.
- [Human](https://github.com/vladmandic/human) — MIT license.
- [Supertonic](https://github.com/supertone-inc/supertonic) — bundled under the BigScience Open RAIL-M License (see `supertonic/LICENSE`); model weights are not included in this repository.
- [llama.cpp](https://github.com/ggml-org/llama.cpp) — MIT license; Qwen3-ASR model weights are distributed under their own license.
- [ONNX Runtime Web](https://onnxruntime.ai) and [Poppins](https://fonts.google.com/specimen/Poppins) are loaded from CDNs.
- [three.js](https://threejs.org) 0.180.0 and [@pixiv/three-vrm](https://github.com/pixiv/three-vrm) 3.4.4 — MIT license; downloaded locally by `Setup.ps1`, excluded from git under `vrm/core/`.
- `VRM1_Constraint_Twist_Sample.vrm` — (c) 2022 pixiv Inc., distributed under the [VRM Public License 1.0](https://vrm.dev/licenses/1.0/) with redistribution allowed; downloaded by `Setup.ps1`, excluded from git under `vrm/models/`.
- `Astri.vrm` — user-supplied VRM 1.0 model (author: linska; VRM license: credit required, non-redistribution, personal non-profit, modification prohibited). It is not included in this repository and stays excluded from git under `vrm/models/`.
- Live2D Cubism Core, PIXI, `pixi-live2d-display`, and the Hiyori model are **not** included in this repository; if you place them in `live2d/`, their own Live2D Free Material License Agreement and Terms of Use apply.
