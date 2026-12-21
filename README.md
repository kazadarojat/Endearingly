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

- **Vision** — face mesh, iris, emotion, age/gender estimation, body pose, hand landmarks with gesture recognition (thumbs-up, peace, open palm), and object detection via [Human](https://github.com/vladmandic/human) in a Web Worker.
- **Hearing** — voice activity detection and speech-to-text using **Qwen3-ASR 1.7B** served locally by `llama-server`. Falls back to the browser Web Speech API when the local server is unavailable.
- **Brain** — bring-your-own-key chat with Claude (Anthropic), Gemini (Google), or any OpenAI-compatible endpoint (OpenRouter, Groq, …), streamed token by token so Ringly starts speaking sentence by sentence. Without a key it uses any model served through [Ollama](http://localhost:11434), then a rule-based fallback. Replies can be interrupted with **Hentikan** or `Esc`.
- **Memory** — persistent facts about you and conversation history stored in this browser. Ringly can record important facts automatically (`[ingat: ...]`), and you can add or delete notes by hand, export everything to JSON, import a previous export, or forget it all.
- **Voice** — local neural TTS using [Supertonic](https://github.com/supertone-inc/supertonic) (ONNX Runtime Web, WebGPU with WASM fallback), pitch/tempo/volume controls, 5 voice styles, and lip-sync driven by the audio output. Falls back to Edge `speechSynthesis`, resuming from the failed sentence without repeating earlier ones.
- **Character** — hand-drawn-style chibi rendered procedurally on canvas: ~50 expressions, gestures, head tracking that follows your face, touch reactions (including a "personal space" zone), and full customization of hair, eyes, outfits, and accessories.
- **Kaomoji mode** — alternate text-face mode as a lightweight fallback.
- **Monitor panel** — live FPS, detection/STT/TTS/response latency, RAM/VRAM/GPU stats.
- **Local-first and private by default** — no telemetry, no accounts, no image is sent anywhere unless you explicitly turn on **Kirim kamera** for the cloud brain. Your API key stays in this browser's `localStorage` and is sent only to the provider you choose. The local STT server only accepts requests from the app's own origin.

## Architecture

```
Mulai.bat -> Setup.ps1 -Check (offers model download when missing)
          -> server.ps1 (HttpListener :8765)
              |- serves index.html, JS modules, /supertonic/*
              |- spawns llama-server.exe :8766 (Qwen3-ASR 1.7B, CUDA, CORS limited to :8765)
              \- /stat -> CPU/RAM/VRAM/GPU metrics (separate runspace, only while Monitor panel is open)

Browser (Edge / Chrome)
  |- Vision    : eyes-worker.js (Web Worker, Human.js, WebGL) -> face, emotion, body, hands, objects
  |- Brain     : otak.js -> external API with your key (Claude / Gemini / OpenAI-compatible, SSE streaming)
  |              fallback: Ollama localhost:11434 -> regex-based simpleReply
  |- Memory    : ingatan.js (localStorage facts + conversation history, JSON export/import)
  |- Voice     : Supertonic TTS in-browser (ONNX Runtime WebGPU -> WASM) -> fallback Edge speechSynthesis
  |- Hearing   : stt.js (VAD + WAV chunks -> llama-server) -> fallback Web Speech API
  \- Rendering : chibi.js (procedural canvas character) or Kaomoji mode
```

## Project structure

| File | Role |
|---|---|
| `Mulai.bat` | Launcher — checks models via `Setup.ps1 -Check`, then runs `server.ps1 -Buka` |
| `Setup.ps1` | Downloads llama-server, Qwen3-ASR, and Supertonic models; supports `-Check`, `-Rencana`, `-Cpu`, `-Force` |
| `server.ps1` | Local static server on `localhost:8765`, starts/stops llama-server, serves `/stat` metrics |
| `index.html` | Main app: state, TTS pipeline, STT, brain orchestration, vision loop, touch handling, moods, UI |
| `otak.js` | Cloud brain client (BYOK): Anthropic / Gemini / OpenAI-compatible streaming, reply and expression-tag parsing |
| `ingatan.js` | Persistent memory: facts and chat history in `localStorage`, context builder, JSON export/import |
| `stt.js` | Microphone capture (16 kHz), VAD speech cutter, WAV encoding, transcription request |
| `eyes.js` | Vision wrapper: gesture detection, summaries, canvas overlay, worker restart on hang |
| `eyes-worker.js` | Web Worker that loads and runs Human.js |
| `chibi.js` | Procedural chibi character: expressions, poses, clothing/hair options, touch hit zones |
| `monitor.js` | Monitor panel data collection and rendering |
| `supertonic/` | Vendored Supertonic TTS scripts, voice styles `F1`–`F5`, and (not in git) ONNX models |

## Requirements

- Windows 10/11 with PowerShell
- Microsoft Edge or Google Chrome (Web Speech API / WebGPU)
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

1. Double-click `Mulai.bat` (opens Edge at `http://localhost:8765`), or run manually:

   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File server.ps1 -Buka
   ```

2. Click **Bangunkan** ("Wake up"). Ringly greets you, then loads hearing, brain, camera, and vision.
3. Talk, type in the message box, or interact with the character.

Close the PowerShell window to stop everything, including llama-server.

### How it works at runtime

- Every 150 ms a camera frame is sent to the vision worker. Results update the face/emotion/body/hand/object state, drive head tracking, and trigger contextual reactions (greeting when you return, thumbs-up reply, "too close" surprise, etc.) with built-in anti-repeat cooldowns.
- Microphone audio is cut into utterances by an adaptive VAD (starts after two loud chunks, ends after 0.8 s of silence or at 20 s). Interim transcriptions are requested roughly every second while you speak and cancelled as soon as the final utterance is sent. The final transcript is sent to `hear()` and saved to memory.
- `feel()` maps keywords to an expression; the reply comes from the configured cloud brain (streamed over SSE) or Ollama (system prompt in Indonesian, max two sentences), then the regex fallback. Each completed sentence is queued for TTS immediately while the rest of the reply is still streaming.
- Supertonic synthesizes sentence *n+1* while sentence *n* is playing, the mouth follows the output audio's RMS level, and the next utterance is only captured after speech and echo have finished. If Supertonic fails mid-reply, the browser voice continues from the current sentence.
- The reply text carries an expression tag (`[senang]`, …) and optionally one `[ingat: fact]` tag. The expression drives the face; the fact is added to persistent memory. Both tags are stripped before speaking.

### Side panel

The side panel has two tabs: **Masukan** (input) and **Pengaturan** (settings).

**Masukan**
- Camera preview — click to enlarge, click again to restore.
- Live "what Ringly sees" summary and raw detection details.
- Microphone state, active brain indicator, live partial transcript, transcript history (last 30 utterances).
- Message box and **Hentikan (Esc)** button while Ringly is thinking or speaking.
- **Monitor** — performance and hardware stats.

**Pengaturan**
- Display modes: **Chibi** and **Kaomoji** (Live2D, 3D, and Real are placeholders).
- **Tampilan Chibi** — hair, eyes, outfit, skirt, colors, background.
- **Coba ekspresi** — preview any of the expressions for a few seconds.
- **Otak** — provider selection, API key, model, custom Base URL, opt-in camera image sending, test and delete-key buttons.
- **Memori** — remembered facts with delete buttons, manual note entry, **Ekspor memori**, **Impor memori**, and **Lupakan semua**.
- **Pengaturan suara** — voice style F1–F5, volume, pitch, tempo, voice test.
- Fullscreen button; keyboard: `H` hides/shows the side panel, `Esc` stops the current reply.

## Configuration

- App origin and port: `$port = 8765` in `server.ps1`.
- STT server URL: `URL_STT` in `stt.js` (`http://127.0.0.1:8766`).
- Brain providers and default models: `PENYEDIA` in `otak.js`; settings (`otak1`) hold provider, key, model, Base URL, and the camera toggle — the camera image is **off** by default.
- Memory: `ingatan.js`; stored under `ingatan1` with limits of 40 facts and 60 messages. Export files use `jenis: "ringly-memori"` and contain both facts and history.
- Ollama endpoint: `http://localhost:11434` in `index.html` (`findModel`, `jawabLokal`). Embedding-only models are skipped automatically.
- Character defaults: `BAWAAN` and `PILIHAN` in `chibi.js`; user overrides are saved in `localStorage` (`gaya`).
- Speech settings (`vol`, `pit`, `spd`, `svoice`), display mode, and active side tab are persisted in `localStorage`.

## Troubleshooting

- **API error / "Otak API gagal ..."** — check the key, model name, and Base URL in **Pengaturan → Otak**, then use **Simpan dan tes**. Answers fall back to Ollama or simple replies.
- **"Model wajib diisi untuk Base URL kustom"** — a custom Base URL requires an explicit model name.
- **"STT lokal belum jalan, pakai pendengaran Edge"** — llama-server was not found on port 8766 or the model files are missing. Check `stt/llama/llama-server.exe` and `stt/model/`.
- **"Supertonic gagal ... pakai suara Edge"** — model files missing in `supertonic/onnx/` or GPU memory exhausted; the app falls back to the browser voice automatically.
- **"Penglihatan gagal / pengenalan macet"** — GPU out of memory. The vision worker restarts itself; close other GPU-heavy apps or reduce other loads.
- **No full replies** — neither an API key nor a working Ollama model is available. Check the brain line in the **Masukan** tab.
- **Import failed** — the file must be a JSON memory export from this app (`jenis: "ringly-memori"`) and not empty.
- **No internet on first run** — Human.js models and ONNX Runtime are loaded from jsDelivr, so vision and TTS loading will fail.

## Limitations

- Desktop-focused: Windows + Edge/Chrome; no mobile layout or mobile speech recognition support is guaranteed.
- Large local models: expect several GB of downloads and significant GPU/VRAM use when STT, TTS, and vision run together.
- Memory is per browser profile on this machine; it is not synced between devices. Export it if you want a backup.
- A cloud brain means your text (and camera frames, if enabled) leaves the machine. Use a restricted/spend-limited API key.
- Live2D, 3D, and "Nyata" display modes are placeholders, not implemented.

## Credits and licenses

- [Human](https://github.com/vladmandic/human) — MIT license.
- [Supertonic](https://github.com/supertone-inc/supertonic) — bundled under the BigScience Open RAIL-M License (see `supertonic/LICENSE`); model weights are not included in this repository.
- [llama.cpp](https://github.com/ggml-org/llama.cpp) — MIT license; Qwen3-ASR model weights are distributed under their own license.
- [ONNX Runtime Web](https://onnxruntime.ai) and [Poppins](https://fonts.google.com/specimen/Poppins) are loaded from CDNs.
