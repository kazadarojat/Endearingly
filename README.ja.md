# Endearingly — Ringly

[English](README.md) | **日本語**

Ringly は、ブラウザの中で暮らすローカルなバーチャルコンパニオンです。Web カメラで見て、マイクで聞いて、ローカルの LLM または自分のクラウド API キーで会話し、ローカルの音声合成エンジンで話します。キャラクターは Canvas 上にプロシージャルに描かれるチビキャラです。

ほぼすべてが自分のマシン上で動作します。CDN から取得するのはビジョンモデルとランタイムライブラリのみで、クラウドのチャット先には API キーを設定したときだけ接続します。アプリの UI とソースコードのコメントはインドネシア語で書かれています。

![ブラウザで動作する Ringly](docs/screenshot.png)

## クイックスタート

1. Windows で **`Mulai.bat`** をダブルクリックします。モデルが不足している場合は自動ダウンロード（約 3 GB）を提案します。
2. **Bangunkan**（「起こして」）をクリックし、話す・入力する・キャラクターに触れて操作します。
3. 任意：**Pengaturan → Otak** で API キーを追加するか、ローカルの Ollama を実行します。

## 機能

- **視覚 (Vision)** — [Human](https://github.com/vladmandic/human) を Web Worker 内で実行し、顔メッシュ、虹彩、感情、年齢・性別推定、姿勢推定、手のランドマークとジェスチャー認識（サムズアップ、ピース、開いた手のひら）、物体検出を行います。
- **聴覚 (Hearing)** — `llama-server` でローカルに提供される **Qwen3-ASR 1.7B** による VAD と音声認識。ローカルサーバーが利用できない場合はブラウザの Web Speech API にフォールバックします。
- **頭脳 (Brain)** — 自分の API キーで Claude (Anthropic)、Gemini (Google)、または OpenAI 互換エンドポイント（OpenRouter、Groq など）とチャット。SSE ストリーミングで文単位に合成・再生するため、Ringly は返答の途中から話し始めます。キー未設定時は [Ollama](http://localhost:11434) のモデル、さらにルールベースの簡易応答へフォールバックします。**Hentikan** または `Esc` で返答を中断できます。
- **記憶 (Memory)** — ユーザーに関する事実と会話履歴をこのブラウザに永続保存します。Ringly は重要な事実を自動で記録でき（`[ingat: ...]`）、手動での追加・削除、JSON へのエクスポート、エクスポートファイルのインポート、全消去にも対応します。
- **音声 (Voice)** — [Supertonic](https://github.com/supertone-inc/supertonic) によるローカルニューラル TTS（ONNX Runtime Web、WebGPU 優先・WASM フォールバック）。ピッチ・テンポ・音量の調整、5 種類の声質 (F1–F5)、音声出力の RMS に連動したリップシンク。失敗時は Edge の `speechSynthesis` にフォールバックし、失敗した文から再開します（それまでの文を繰り返しません）。
- **キャラクター** — Canvas 上にプロシージャルに描かれる手描き風チビキャラ。約 50 種類の表情、ジェスチャー、顔を追従する首の動き、タッチへの反応（パーソナルスペースのゾーンを含む）、髪型・瞳・衣装・アクセサリーのカスタマイズに対応。
- **Kaomoji モード** — 軽量なフォールバックとしての顔文字モード。
- **モニターパネル** — FPS、検出・STT・TTS・応答のレイテンシ、RAM / VRAM / GPU 使用率をリアルタイム表示。
- **ローカルファーストと既定のプライバシー** — テレメトリやアカウントは不要。クラウド頭脳で **Kirim kamera** を明示的に有効にしない限り、画像はどこにも送信されません。API キーはこのブラウザの `localStorage` にのみ保存され、選択したプロバイダーにだけ送信されます。ローカル STT サーバーはアプリ自身のオリジンからのリクエストのみ受け付けます。

## アーキテクチャ

```
Mulai.bat -> Setup.ps1 -Check（不足時はモデルのダウンロードを提案）
          -> server.ps1 (HttpListener :8765)
              |- index.html、JS モジュール、/supertonic/* を配信
              |- llama-server.exe :8766 を起動（Qwen3-ASR 1.7B、CUDA、CORS は :8765 に限定）
              \- /stat -> CPU/RAM/VRAM/GPU のメトリクス（別 runspace、モニターパネル表示中のみ収集）

ブラウザ (Edge / Chrome)
  |- 視覚   : eyes-worker.js（Web Worker、Human.js、WebGL）-> 顔・感情・身体・手・物体
  |- 頭脳   : otak.js -> 自分のキーで外部 API（Claude / Gemini / OpenAI 互換、SSE ストリーミング）
  |            フォールバック: Ollama localhost:11434 -> 正規表現ベースの simpleReply
  |- 記憶   : ingatan.js（localStorage に事実と会話履歴、JSON エクスポート/インポート）
  |- 音声   : ブラウザ内 Supertonic TTS（ONNX Runtime WebGPU -> WASM）-> Edge speechSynthesis へフォールバック
  |- 聴覚   : stt.js（VAD + WAV チャンク -> llama-server）-> Web Speech API へフォールバック
  \- 描画   : chibi.js（プロシージャルな Canvas キャラクター）または Kaomoji モード
```

## プロジェクト構成

| ファイル | 役割 |
|---|---|
| `Mulai.bat` | ランチャー — `Setup.ps1 -Check` でモデルを確認し、`server.ps1 -Buka` を実行 |
| `Setup.ps1` | llama-server、Qwen3-ASR、Supertonic のモデルをダウンロード。`-Check`・`-Rencana`・`-Cpu`・`-Force` に対応 |
| `server.ps1` | `localhost:8765` のローカル静的サーバー、llama-server の起動・停止、`/stat` メトリクス |
| `index.html` | メインアプリ：状態管理、TTS パイプライン、STT、頭脳の制御、視覚ループ、タッチ処理、ムード、UI |
| `otak.js` | クラウド頭脳クライアント (BYOK)：Anthropic / Gemini / OpenAI 互換のストリーミング、返答と表情タグの解析 |
| `ingatan.js` | 永続記憶：`localStorage` の事実とチャット履歴、コンテキスト生成、JSON エクスポート/インポート |
| `stt.js` | マイク入力（16 kHz）、VAD による発話切り出し、WAV エンコード、文字起こしリクエスト |
| `eyes.js` | 視覚ラッパー：ジェスチャー判定、要約、Canvas オーバーレイ、ハング時の Worker 再起動 |
| `eyes-worker.js` | Human.js を読み込んで実行する Web Worker |
| `chibi.js` | プロシージャルなチビキャラ：表情、ポーズ、髪型・衣装オプション、タッチ判定ゾーン |
| `monitor.js` | モニターパネルのデータ収集と描画 |
| `supertonic/` | 同梱の Supertonic TTS スクリプト、声質 `F1`–`F5`、および（git 管理外の）ONNX モデル |

## 動作環境

- Windows 10/11 と PowerShell
- Microsoft Edge または Google Chrome（Web Speech API / WebGPU）
- NVIDIA GPU と CUDA 13 ドライバー（強く推奨 — 4 つの処理が 1 枚の GPU を共有します）
- 初回読み込み時にインターネット接続が必要（Human.js のモデル、ONNX Runtime Web、Poppins フォントを CDN から取得）
- 任意：Anthropic・Google AI Studio・OpenAI 互換プロバイダーの API キー、**または** [Ollama](https://ollama.com) といずれかのチャットモデル

## セットアップ

モデルの大容量ファイルは GitHub のサイズ制限を超えるため git から除外されています。

**自動（推奨）：**

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File Setup.ps1
```

`Setup.ps1` は llama.cpp の公式 Windows CUDA ビルド、Qwen3-ASR 1.7B Q8_0 の GGUF、Supertonic の ONNX モデルを正しいフォルダへダウンロードします。スイッチ：`-Check` は確認のみ、`-Rencana` はダウンロードせず計画を表示、`-Cpu` は CPU 版 llama.cpp を選択、`-Force` は全て再ダウンロード。

**手動：** 以下のフォルダを作成し、図のようにファイルを配置してください。

```text
stt/
  llama/   llama-server.exe とその DLL 群（llama.cpp の Windows CUDA 13.5 x64 リリースビルド）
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

- `stt/llama/` は llama.cpp 公式の Windows CUDA リリース（`llama-*-bin-win-cuda-13.5-x64.zip` と対応する `cudart-llama-bin-win-cuda-13.5-x64.zip` を同じフォルダに展開）から取得します。
- `stt/model/` は Qwen3-ASR 1.7B の GGUF Q8_0 配布物（モデル本体と `mmproj` プロジェクター）から取得します。
- `supertonic/onnx/` は Supertonic リポジトリの `web/onnx` アセットから取得します。

任意 — 本格的な会話応答には、次のいずれかを用意します：

- **クラウド API キー (BYOK)** — **Pengaturan → Otak** を開き、プロバイダーを選んでキーを貼り付け、**Simpan dan tes** を押します。キーはこのブラウザにのみ保存され、そのプロバイダーへ直接送信されます。**Hapus kunci** で削除できます。
- **Ollama（ローカル）**：

  ```bash
  ollama pull <任意のチャットモデル>
  ```

## 実行方法

1. `Mulai.bat` をダブルクリック（Edge で `http://localhost:8765` が開きます）。または手動で実行：

   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File server.ps1 -Buka
   ```

2. **Bangunkan**（「起こして」）をクリック。Ringly が挨拶し、聴覚・頭脳・カメラ・視覚を読み込みます。
3. 話しかける、メッセージ欄に入力する、キャラクターに触れるなどして操作します。

PowerShell ウィンドウを閉じると、llama-server を含むすべてのプロセスが停止します。

### 実行時の流れ

- 150 ms ごとにカメラのフレームが視覚 Worker に送られます。結果は顔・感情・身体・手・物体の状態を更新し、首の追従や状況に応じたリアクション（戻ってきたときの挨拶、サムズアップへの返答、「近すぎる」驚きなど）をクールダウン付きで発動させます。
- マイク音声は適応型 VAD（大きなチャンクが 2 回続くと開始、0.8 秒の無音または 20 秒で終了）で発話ごとに切り出されます。発話中は約 1 秒ごとに中間文字起こしを要求し、確定した発話を送るときに中断します。確定した文字起こしは `hear()` に渡され、記憶に保存されます。
- `feel()` がキーワードから表情を選び、応答は設定済みのクラウド頭脳（SSE ストリーミング）または Ollama（インドネシア語のシステムプロンプト、最大 2 文）、次いで正規表現フォールバックから生成されます。文が完成するたびに TTS のキューへ入り、返答の残りが届く間に再生が始まります。
- 文 *n* を再生しながら Supertonic が文 *n+1* を合成し、口の動きは出力音声の RMS に追従します。次の発話の取り込みは発話とエコーが収まってから再開します。Supertonic が途中で失敗した場合は、ブラウザの音声が現在の文から続けます。
- 返答には表情タグ（`[senang]` など）と、任意で 1 つの `[ingat: 事実]` タグが含まれます。表情タグは顔に反映され、事実は永続記憶に追加されます。どちらのタグも読み上げ前に取り除かれます。

### サイドパネル

サイドパネルは **Masukan**（入力）と **Pengaturan**（設定）の 2 つのタブに分かれています。

**Masukan**
- カメラプレビュー — クリックで拡大、もう一度クリックで元に戻る。
- Ringly が見ているものの要約と検出の詳細。
- マイクの状態、使用中の頭脳の表示、リアルタイムの中間文字起こし、文字起こし履歴（直近 30 件）。
- メッセージ欄と、考え中・発話中に表示される **Hentikan (Esc)** ボタン。
- **Monitor** — パフォーマンスとハードウェアの統計。

**Pengaturan**
- 表示モード：**Chibi** と **Kaomoji**（Live2D・3D・Real は未実装のプレースホルダー）。
- **Tampilan Chibi** — 髪型、瞳、服、スカート、色、背景。
- **Coba ekspresi** — 任意の表情を数秒間プレビュー。
- **Otak** — プロバイダー選択、API キー、モデル、カスタム Base URL、カメラ画像送信のオプトイン、テストとキー削除ボタン。
- **Memori** — 記憶した事実の一覧（削除ボタン付き）、手動での追記、**Ekspor memori**、**Impor memori**、**Lupakan semua**。
- **Pengaturan suara** — 声質 F1–F5、音量、ピッチ、テンポ、音声テスト。
- フルスクリーンボタン。キーボード：`H` でサイドパネルの表示切替、`Esc` で返答を停止。

## 設定

- アプリのオリジンとポート：`server.ps1` の `$port = 8765`。
- STT サーバーの URL：`stt.js` の `URL_STT`（`http://127.0.0.1:8766`）。
- 頭脳のプロバイダーと既定モデル：`otak.js` の `PENYEDIA`。設定（`otak1`）はプロバイダー、キー、モデル、Base URL、カメラ送信のオン/オフを保持します（カメラ画像の送信は**既定でオフ**）。
- 記憶：`ingatan.js`。`ingatan1` に保存され、上限は事実 40 件・メッセージ 60 件。エクスポートファイルは `jenis: "ringly-memori"` で、事実と履歴の両方を含みます。
- Ollama のエンドポイント：`index.html` の `findModel` / `jawabLokal`（`http://localhost:11434`）。埋め込み専用モデルは自動的に除外されます。
- キャラクターの既定値：`chibi.js` の `BAWAAN` と `PILIHAN`。ユーザーの変更は `localStorage`（`gaya`）に保存されます。
- 音声設定（`vol`、`pit`、`spd`、`svoice`）、表示モード、選択中のサイドタブも `localStorage` に保存されます。

## トラブルシューティング

- **API エラー /「Otak API gagal ...」** — **Pengaturan → Otak** でキー、モデル名、Base URL を確認し、**Simpan dan tes** を試してください。応答は Ollama または簡易応答にフォールバックします。
- **「Model wajib diisi untuk Base URL kustom」** — カスタム Base URL ではモデル名の指定が必須です。
- **「STT lokal belum jalan, pakai pendengaran Edge」** — ポート 8766 で llama-server が見つからない、またはモデルファイルが不足しています。`stt/llama/llama-server.exe` と `stt/model/` を確認してください。
- **「Supertonic gagal ... pakai suara Edge」** — `supertonic/onnx/` にモデルがない、または GPU メモリ不足です。自動的にブラウザの音声にフォールバックします。
- **「Penglihatan gagal / pengenalan macet」** — GPU のメモリ不足です。視覚 Worker は自動で再起動します。他の GPU 負荷の高いアプリを閉じてください。
- **本格的な応答がない** — API キーも動作中の Ollama モデルもありません。**Masukan** タブの頭脳表示を確認してください。
- **インポートに失敗する** — このアプリのメモリエクスポート（`jenis: "ringly-memori"`）かつ空でない JSON である必要があります。
- **初回起動時にインターネットがない** — Human.js のモデルと ONNX Runtime は jsDelivr から読み込まれるため、視覚と音声の読み込みに失敗します。

## 制限事項

- デスクトップ向け：Windows + Edge/Chrome。モバイルレイアウトやモバイル音声認識の動作は保証しません。
- 大型ローカルモデル：数 GB のダウンロードが必要で、STT・TTS・視覚を同時に動かすと GPU/VRAM を大きく消費します。
- 記憶はこのマシンのブラウザープロファイルごとに保存され、デバイス間で同期されません。バックアップにはエクスポートを使ってください。
- クラウド頭脳を使う場合、テキスト（カメラ送信を有効にした場合は画像も）がマシンの外へ送信されます。利用制限付きの API キーを推奨します。
- Live2D・3D・「Nyata」表示モードはプレースホルダーで、未実装です。

## クレジットとライセンス

- [Human](https://github.com/vladmandic/human) — MIT ライセンス。
- [Supertonic](https://github.com/supertone-inc/supertonic) — BigScience Open RAIL-M ライセンスで同梱（`supertonic/LICENSE` を参照）。モデルの重みはこのリポジトリに含まれません。
- [llama.cpp](https://github.com/ggml-org/llama.cpp) — MIT ライセンス。Qwen3-ASR のモデル重みは各自のライセンスに従います。
- [ONNX Runtime Web](https://onnxruntime.ai) と [Poppins](https://fonts.google.com/specimen/Poppins) は CDN から読み込まれます。
