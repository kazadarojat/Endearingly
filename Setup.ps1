# Menyiapkan model Ringly: llama-server, Qwen3-ASR, dan Supertonic.
# -Check   : hanya memeriksa kelengkapan (keluar dengan kode 1 kalau ada yang kurang)
# -Rencana : menampilkan apa yang akan diunduh tanpa mengunduh
# -Cpu     : memakai llama.cpp versi CPU (lambat, untuk yang tidak punya GPU NVIDIA)
# -Force   : mengunduh ulang walaupun file sudah ada
param([switch]$Check, [switch]$Rencana, [switch]$Cpu, [switch]$Force)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue' # Invoke-WebRequest jauh lebih lambat dengan progress bar
$header = @{ 'User-Agent' = 'Endearingly-Setup' }
$model = @(
    @{ path = 'stt\model\Qwen3-ASR-1.7B-Q8_0.gguf';        url = 'https://huggingface.co/ggml-org/Qwen3-ASR-1.7B-GGUF/resolve/main/Qwen3-ASR-1.7B-Q8_0.gguf' },
    @{ path = 'stt\model\mmproj-Qwen3-ASR-1.7B-Q8_0.gguf'; url = 'https://huggingface.co/ggml-org/Qwen3-ASR-1.7B-GGUF/resolve/main/mmproj-Qwen3-ASR-1.7B-Q8_0.gguf' }
)
foreach ($f in 'duration_predictor.onnx', 'text_encoder.onnx', 'vector_estimator.onnx', 'vocoder.onnx', 'tts.json', 'unicode_indexer.json') {
    $model += @{ path = "supertonic\onnx\$f"; url = "https://huggingface.co/Supertone/supertonic/resolve/main/onnx/$f" }
}
foreach ($a in @(
    @{ path = 'vrm\core\three.module.min.js'; url = 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js' },
    @{ path = 'vrm\core\three.core.min.js'; url = 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.core.min.js' },
    @{ path = 'vrm\core\jsm\loaders\GLTFLoader.js'; url = 'https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/loaders/GLTFLoader.js' },
    @{ path = 'vrm\core\jsm\utils\BufferGeometryUtils.js'; url = 'https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/utils/BufferGeometryUtils.js' },
    @{ path = 'vrm\core\jsm\loaders\FBXLoader.js'; url = 'https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/loaders/FBXLoader.js' },
    @{ path = 'vrm\core\jsm\libs\fflate.module.js'; url = 'https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/libs/fflate.module.js' },
    @{ path = 'vrm\core\jsm\curves\NURBSCurve.js'; url = 'https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/curves/NURBSCurve.js' },
    @{ path = 'vrm\core\jsm\curves\NURBSUtils.js'; url = 'https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/curves/NURBSUtils.js' },
    @{ path = 'vrm\core\three-vrm.module.min.js'; url = 'https://cdn.jsdelivr.net/npm/@pixiv/three-vrm@3.4.4/lib/three-vrm.module.min.js' },
    @{ path = 'vrm\models\VRM1_Constraint_Twist_Sample.vrm'; url = 'https://raw.githubusercontent.com/pixiv/three-vrm/dev/packages/three-vrm/examples/models/VRM1_Constraint_Twist_Sample.vrm' }
)) { $model += $a }
$llamaExe = 'stt\llama\llama-server.exe'

function Ada($rel) {
    $p = Join-Path $PSScriptRoot $rel
    return (Test-Path -LiteralPath $p -PathType Leaf) -and (Get-Item -LiteralPath $p).Length -gt 0
}
function Unduh($url, $rel) {
    $tujuan = Join-Path $PSScriptRoot $rel
    $folder = Split-Path $tujuan
    if (-not (Test-Path -LiteralPath $folder)) { New-Item -ItemType Directory -Force -Path $folder | Out-Null }
    $tmp = "$tujuan.partial"
    Write-Host "Mengunduh $rel ..."
    Invoke-WebRequest -Uri $url -OutFile $tmp -UseBasicParsing -Headers $header
    if (-not (Test-Path -LiteralPath $tmp) -or (Get-Item -LiteralPath $tmp).Length -eq 0) { throw "Unduhan kosong: $url" }
    Move-Item -Force -LiteralPath $tmp -Destination $tujuan
}
# Mencari rilis llama.cpp terbaru yang punya paket Windows yang cocok.
function Cari-Llama {
    $rilis = Invoke-RestMethod -Uri 'https://api.github.com/repos/ggml-org/llama.cpp/releases?per_page=10' -Headers $header
    foreach ($r in $rilis) {
        $utama = $null
        if ($Cpu) {
            $utama = $r.assets | Where-Object { $_.name -match '^llama-.+-bin-win-cpu-x64\.zip$' } | Select-Object -First 1
        } else {
            $utama = $r.assets | Where-Object { $_.name -match '^llama-.+-bin-win-cuda-13\.[0-9]+-x64\.zip$' } | Select-Object -First 1
        }
        if (-not $utama) { continue }
        $paket = @($utama)
        if (-not $Cpu) {
            $crt = $r.assets | Where-Object { $_.name -match '^cudart-llama-bin-win-cuda-13\.[0-9]+-x64\.zip$' } | Select-Object -First 1
            if ($crt) { $paket += $crt }
        }
        Write-Host "Paket llama.cpp: $($r.tag_name)"
        return $paket
    }
    throw 'Tidak menemukan paket llama.cpp Windows yang cocok.'
}

$kurang = @()
if ($Force -or -not (Ada $llamaExe)) { $kurang += $llamaExe }
foreach ($m in $model) { if ($Force -or -not (Ada $m.path)) { $kurang += $m.path } }
foreach ($rel in @($llamaExe) + ($model | ForEach-Object { $_.path })) {
    if (Ada $rel) {
        $mb = [math]::Round((Get-Item -LiteralPath (Join-Path $PSScriptRoot $rel)).Length / 1MB, 1)
        Write-Host "OK       $rel ($mb MB)"
    } else {
        Write-Host "KURANG   $rel"
    }
}
if ($Check) { if ($kurang.Count) { exit 1 } else { exit 0 } }
if (-not $kurang.Count) { Write-Host 'Semua model sudah lengkap. Tidak ada yang perlu diunduh.'; exit 0 }

$paket = @()
if ($Force -or -not (Ada $llamaExe)) { $paket = Cari-Llama }
if ($Rencana) {
    Write-Host "`nRencana unduhan (tidak ada file yang diubah):"
    foreach ($p in $paket) { Write-Host "  $($p.browser_download_url)" }
    foreach ($m in $model) { if ($kurang -contains $m.path) { Write-Host "  $($m.url)" } }
    exit 0
}

Write-Host "`nTotal sekitar 3 GB untuk STT, beberapa ratus MB untuk suara, dan sekitar 12 MB untuk avatar 3D. Sambungkan internet yang stabil."
foreach ($p in $paket) {
    $zip = Join-Path $env:TEMP ("ringly-" + $p.name)
    $buka = Join-Path $env:TEMP ("ringly-llama-" + [guid]::NewGuid().ToString('N'))
    try {
        Write-Host "Mengunduh $($p.name) ..."
        Invoke-WebRequest -Uri $p.browser_download_url -OutFile $zip -UseBasicParsing -Headers $header
        Expand-Archive -LiteralPath $zip -DestinationPath $buka -Force
        $tujuan = Join-Path $PSScriptRoot 'stt\llama'
        if (-not (Test-Path -LiteralPath $tujuan)) { New-Item -ItemType Directory -Force -Path $tujuan | Out-Null }
        Get-ChildItem -LiteralPath $buka -Recurse -File | ForEach-Object { Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $tujuan $_.Name) -Force }
    } finally {
        Remove-Item -LiteralPath $zip -Force -ErrorAction SilentlyContinue
        Remove-Item -LiteralPath $buka -Recurse -Force -ErrorAction SilentlyContinue
    }
}
foreach ($m in $model) { if ($kurang -contains $m.path) { Unduh $m.url $m.path } }
Write-Host "`nSelesai. Jalankan Mulai.bat untuk membangunkan Ringly."
