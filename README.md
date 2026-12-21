# Endearingly — Ringly

**English** | [日本語](README.ja.md)

Ringly is a local virtual companion that lives in your browser. She sees through your webcam, hears you through your microphone, chats using a local LLM, and talks back with a local text-to-speech engine — all while being drawn as a procedural chibi character on a canvas.

Almost everything runs on your own machine. Only the vision models and runtime libraries are fetched from CDNs. The app UI and source comments are written in Indonesian.

## Features

- **Vision** — face mesh, iris, emotion, age/gender estimation, body pose, hand landmarks with gesture recognition (thumbs-up, peace, open palm), and object detection via [Human](https://github.com/vladmandic/human) in a Web Worker.
- **Hearing** — voice activity detection and speech-to-text using **Qwen3-ASR 1.7B** served locally by `llama-server`. Falls back to the browser Web Speech API when the local server is unavailable.
- **Brain** — chat powered by any model served through [Ollama](http://localhost:11434), with a rule-based fallback when Ollama is not running.
- **Voice** — local neural TTS using [Supertonic](https://github.com/supertone-inc/supertonic) (ONNX Runtime Web, WebGPU with WASM fallback), pitch/tempo/volume controls, 5 voice styles, and lip-sync driven by the audio output. Falls back to Edge `speechSynthesis`.
- **Character** — hand-drawn-style chibi rendered procedurally on canvas: ~50 expressions, gestures, head tracking that follows your face, touch reactions (including a "personal space" zone), and full customization of hair, eyes, outfits, and accessories.
- **Kaomoji mode** — alternate text-face mode as a lightweight fallback.
- **Monitor panel** — live FPS, detection/STT/TTS/response latency, RAM/VRAM/GPU stats.
- **Local-first** — no telemetry, no accounts, and the local STT server only accepts requests from the app's own origin.

## Architecture

```
Mulai.bat -> server.ps1 (HttpListener :8765)
              |- serves index.html, JS modules, /supertonic/*
              |- spawns llama-server.exe :8766 (Qwen3-ASR 1.7B, CUDA, CORS limited to :8765)
              \- /stat -> CPU/RAM/VRAM/GPU metrics (separate runspace, only while Monitor panel is open)

Browser (Edge / Chrome)
  |- Vision    : eyes-worker.js (Web Worker, Human.js, WebGL) -> face, emotion, body, hands, objects
  |- Brain     : Ollama localhost:11434 (fallback: regex-based simpleReply)
  |- Voice     : Supertonic TTS in-browser (ONNX Runtime WebGPU -> WASM) -> fallback Edge speechSynthesis
  |- Hearing   : stt.js (VAD + WAV chunks -> llama-server) -> fallback Web Speech API
  \- Rendering : chibi.js (procedural canvas character) or Kaomoji mode
```

## Project structure

| File | Role |
|---|---|
| `Mulai.bat` | Launcher — runs `server.ps1 -Buka` |
| `server.ps1` | Local static server on `localhost:8765`, starts/stops llama-server, serves `/stat` metrics |
| `index.html` | Main app: state, TTS, STT, brain, vision loop, touch handling, moods, UI |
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
- Optional: [Ollama](https://ollama.com) with a chat model pulled for full conversations

## Setup

Large model files are excluded from git because they exceed GitHub size limits. Create the following folders and place the files as shown:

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

Optional — for full conversational replies:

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
- Microphone audio is cut into utterances by an adaptive VAD (starts after two loud chunks, ends after 0.8 s of silence or at 20 s). Interim transcriptions are requested roughly every second while you speak. The final transcript is sent to `hear()`.
- `feel()` maps keywords to an expression; the reply comes from Ollama (system prompt in Indonesian, max two sentences) or the regex fallback.
- The reply is split into sentences. Supertonic synthesizes sentence *n+1* while sentence *n* is playing, the mouth follows the output audio's RMS level, and the next utterance is only captured after speech and echo have finished.

### Side panel

- Camera preview — click to enlarge, click again to restore.
- Live "what Ringly sees" summary and raw detection details.
- Microphone state, live partial transcript, transcript history (last 30 utterances).
- Display modes: **Chibi** and **Kaomoji** (Live2D, 3D, and Real are placeholders).
- **Tampilan Chibi** — hair, eyes, outfit, skirt, colors, background.
- **Coba ekspresi** — preview any of the expressions for a few seconds.
- **Monitor** — performance and hardware stats.
- **Pengaturan** — voice style F1–F5, volume, pitch, tempo, voice test, fullscreen.
- Keyboard: `H` hides/shows the side panel. Touch/click the character's head, cheeks, nose, hand, etc. for reactions.

## Configuration

- App origin and port: `$port = 8765` in `server.ps1`.
- STT server URL: `URL_STT` in `stt.js` (`http://127.0.0.1:8766`).
- Ollama endpoint: `http://localhost:11434` in `index.html` (`findModel`, `reply`).
- Character defaults: `BAWAAN` and `PILIHAN` in `chibi.js`; user overrides are saved in `localStorage` (`gaya`).
- Speech settings (`vol`, `pit`, `spd`, `svoice`) and display mode are persisted in `localStorage`.

## Troubleshooting

- **"STT lokal belum jalan, pakai pendengaran Edge"** — llama-server was not found on port 8766 or the model files are missing. Check `stt/llama/llama-server.exe` and `stt/model/`.
- **"Supertonic gagal ... pakai suara Edge"** — model files missing in `supertonic/onnx/` or GPU memory exhausted; the app falls back to the browser voice automatically.
- **"Penglihatan gagal / pengenalan macet"** — GPU out of memory. The vision worker restarts itself; close other GPU-heavy apps or reduce other loads.
- **No full replies** — Ollama is not running or has no model. Check the status line; Ringly falls back to simple rule-based answers.
- **No internet on first run** — Human.js models and ONNX Runtime are loaded from jsDelivr, so vision and TTS loading will fail.

## Credits and licenses

- [Human](https://github.com/vladmandic/human) — MIT license.
- [Supertonic](https://github.com/supertone-inc/supertonic) — bundled under the BigScience Open RAIL-M License (see `supertonic/LICENSE`); model weights are not included in this repository.
- [llama.cpp](https://github.com/ggml-org/llama.cpp) — MIT license; Qwen3-ASR model weights are distributed under their own license.
- [ONNX Runtime Web](https://onnxruntime.ai) and [Poppins](https://fonts.google.com/specimen/Poppins) are loaded from CDNs.
