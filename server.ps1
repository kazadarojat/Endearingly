param([switch]$Buka, [int]$Port = 8765)
$lokal = $null; $llama = $null; $listener = $null; $pengumpul = $null
try {
$python = Get-Command py -ErrorAction SilentlyContinue
$pythonArgs = '-3 '
if (-not $python) { $python = Get-Command python -ErrorAction SilentlyContinue; $pythonArgs = '' }
if (-not $python) {
    $python = Get-ChildItem "$env:LOCALAPPDATA\Programs\Python\Python*\python.exe" -ErrorAction SilentlyContinue | Sort-Object FullName -Descending | Select-Object -First 1
}
$lokal = $null
$tokenLokal = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
if ($python) {
    $lokalInfo = New-Object Diagnostics.ProcessStartInfo
    $lokalInfo.FileName = if ($python.Source) { $python.Source } else { $python.FullName }
    $socketLokal = New-Object Net.Sockets.TcpListener([Net.IPAddress]::Loopback, 0)
    $socketLokal.Start()
    $portLokal = $socketLokal.LocalEndpoint.Port
    $socketLokal.Stop()
    $lokalInfo.Arguments = $pythonArgs + '"' + (Join-Path $PSScriptRoot 'lokal.py') + '" --port ' + $portLokal
    $lokalInfo.UseShellExecute = $false
    $lokalInfo.CreateNoWindow = $true
    $lokalInfo.EnvironmentVariables['RINGLY_LOCAL_TOKEN'] = $tokenLokal
    $lokal = [Diagnostics.Process]::Start($lokalInfo)
} else { Write-Warning 'Pasang Python 3.10+ untuk memori SQLite dan agent lokal.' }
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$port/")
$listener.Start()
Write-Host "Ringly jalan di http://localhost:$port  (tutup jendela ini untuk berhenti)"
if ($Buka) {
    $brave = @(
        (Join-Path $env:ProgramFiles 'BraveSoftware\Brave-Browser\Application\brave.exe'),
        (Join-Path ${env:ProgramFiles(x86)} 'BraveSoftware\Brave-Browser\Application\brave.exe'),
        (Join-Path $env:LOCALAPPDATA 'BraveSoftware\Brave-Browser\Application\brave.exe')
    ) | Where-Object { $_ -and (Test-Path -LiteralPath $_) } | Select-Object -First 1
    if (-not $brave) {
        $perintah = Get-Command brave -ErrorAction SilentlyContinue
        if ($perintah) { $brave = $perintah.Source }
    }
    if ($brave) { Start-Process -FilePath $brave -ArgumentList "http://localhost:$port" }
    else {
        Write-Warning 'Brave tidak ditemukan; membuka browser default sistem.'
        Start-Process "http://localhost:$port"
    }
}
$root = Join-Path $PSScriptRoot 'supertonic'
$live2dRoot = Join-Path $PSScriptRoot 'live2d'
$vrmRoot = Join-Path $PSScriptRoot 'vrm'
$nyataRoot = Join-Path $PSScriptRoot 'nyata'
$avatarRoot = Join-Path $PSScriptRoot 'avatar'
$ikonRoot = Join-Path $PSScriptRoot 'ikon'
$kenanganRoot = Join-Path $PSScriptRoot 'data\kenangan'
$asalLokal = @("http://localhost:$port", "http://127.0.0.1:$port")
# pendengaran: Qwen3-ASR lewat llama-server, hanya bisa diakses dari laptop ini
$stt = Join-Path $PSScriptRoot 'stt'
$exe = Join-Path $stt 'llama\llama-server.exe'
$llama = $null
if ((Test-Path -LiteralPath $exe) -and -not (Get-NetTCPConnection -LocalPort 8766 -State Listen -ErrorAction SilentlyContinue)) {
    $llama = Start-Process -FilePath $exe -WorkingDirectory $stt -NoNewWindow -PassThru `
        -ArgumentList '-m model\Qwen3-ASR-1.7B-Q8_0.gguf --mmproj model\mmproj-Qwen3-ASR-1.7B-Q8_0.gguf --host 127.0.0.1 --port 8766 -c 2048 -np 1 -ngl 99 --no-ui --cors-origins http://localhost:8765' `
        -RedirectStandardOutput (Join-Path $stt 'llama.out.log') -RedirectStandardError (Join-Path $stt 'llama.log')
}
# angka untuk panel Monitor, dikumpulkan di jalur terpisah supaya server tidak tertahan
$stat = [hashtable]::Synchronized(@{ json = '{}'; diminta = [DateTime]::MinValue })
$pengumpul = [PowerShell]::Create().AddScript({
    param($stat)
    Add-Type -AssemblyName Microsoft.VisualBasic
    $pc = New-Object Microsoft.VisualBasic.Devices.ComputerInfo
    $cpu = New-Object Diagnostics.PerformanceCounter('Processor', '% Processor Time', '_Total')
    while ($true) {
        # hanya bekerja selama panel Monitor dibuka
        if (((Get-Date) - $stat.diminta).TotalSeconds -lt 8) {
            try {
                $s = @{ ram = @([int](($pc.TotalPhysicalMemory - $pc.AvailablePhysicalMemory) / 1MB), [int]($pc.TotalPhysicalMemory / 1MB)); cpu = [int]$cpu.NextValue() }
                $p = Get-Process llama-server -ErrorAction SilentlyContinue | Select-Object -First 1
                if ($p) { $s.llama = [int]($p.WorkingSet64 / 1MB) }
                $g = & nvidia-smi --query-gpu=memory.used,memory.total,utilization.gpu,temperature.gpu --format=csv,noheader,nounits 2>$null | Select-Object -First 1
                if ($g) { $v = $g -split ',\s*'; $s.vram = @([int]$v[0], [int]$v[1]); $s.gpu = [int]$v[2]; $s.suhu = [int]$v[3] }
                $stat.json = $s | ConvertTo-Json -Compress
            } catch { $stat.json = '{}' }
        } else { $stat.json = '{}' }
        Start-Sleep -Milliseconds 1500
    }
}).AddArgument($stat)
$null = $pengumpul.BeginInvoke()
$types = @{
    '.js' = 'text/javascript'; '.json' = 'application/json'; '.onnx' = 'application/octet-stream'
    '.moc3' = 'application/octet-stream'; '.png' = 'image/png'; '.jpg' = 'image/jpeg'; '.jpeg' = 'image/jpeg'
    '.wav' = 'audio/wav'; '.mp3' = 'audio/mpeg'; '.ogg' = 'audio/ogg'
    '.vert' = 'text/plain; charset=utf-8'; '.frag' = 'text/plain; charset=utf-8'; '.wasm' = 'application/wasm'
    '.vrm' = 'model/gltf-binary'; '.webmanifest' = 'application/manifest+json'
}
function Tulis-Json([System.Net.HttpListenerContext]$ctx, [int]$status, $obj) {
    $ctx.Response.StatusCode = $status
    $ctx.Response.ContentType = 'application/json; charset=utf-8'
    $b = [Text.Encoding]::UTF8.GetBytes(($obj | ConvertTo-Json -Compress -Depth 5))
    $ctx.Response.ContentLength64 = $b.Length
    $ctx.Response.OutputStream.Write($b, 0, $b.Length)
}
function Baca-UriLoopback([string]$teks) {
    try {
        $u = [Uri]$teks
        if ($u.Scheme -ne 'http' -and $u.Scheme -ne 'https') { return $null }
        if ($u.UserInfo) { return $null }
        if (@('127.0.0.1', 'localhost', '[::1]', '::1') -notcontains $u.Host.ToLowerInvariant()) { return $null }
        return $u
    } catch { return $null }
}
while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    try {
        $path = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath)
        if ($path -eq '/api/local') {
            $origin = $ctx.Request.Headers['Origin']
            $ctx.Response.ContentType = 'application/json; charset=utf-8'
            $ctx.Response.Headers.Add('Cache-Control', 'no-store')
            if ($asalLokal -contains $origin) {
                $ctx.Response.Headers.Add('Access-Control-Allow-Origin', $origin)
                $ctx.Response.Headers.Add('Vary', 'Origin')
            }
            if ($ctx.Request.HttpMethod -eq 'OPTIONS') {
                if ($asalLokal -contains $origin) {
                    $ctx.Response.Headers.Add('Access-Control-Allow-Methods', 'POST, OPTIONS')
                    $ctx.Response.Headers.Add('Access-Control-Allow-Headers', 'Content-Type, X-Ringly-Local')
                    $ctx.Response.Headers.Add('Access-Control-Max-Age', '600')
                    $ctx.Response.StatusCode = 204
                } else { $ctx.Response.StatusCode = 403 }
                $ctx.Response.Close()
                continue
            }
            if ($ctx.Request.HttpMethod -ne 'POST' -or ($asalLokal -notcontains $origin) -or $ctx.Request.Headers['X-Ringly-Local'] -ne '1') {
                $ctx.Response.StatusCode = 403
                $ctx.Response.Close()
                continue
            }
            if ($ctx.Request.ContentLength64 -le 0 -or $ctx.Request.ContentLength64 -gt 64MB -or $ctx.Request.ContentType -notlike 'application/json*') {
                $ctx.Response.StatusCode = 413
                $ctx.Response.Close()
                continue
            }
            try {
                if (-not $lokal -or $lokal.HasExited) { throw 'Backend lokal belum berjalan' }
                $isi = New-Object byte[] $ctx.Request.ContentLength64
                $offset = 0
                while ($offset -lt $isi.Length) {
                    $n = $ctx.Request.InputStream.Read($isi, $offset, $isi.Length - $offset)
                    if ($n -eq 0) { throw 'Permintaan terpotong' }
                    $offset += $n
                }
                $req = [Net.HttpWebRequest]::Create("http://127.0.0.1:$portLokal/api/local")
                $req.Method = 'POST'; $req.ContentType = 'application/json'; $req.Timeout = 65000; $req.ReadWriteTimeout = 65000
                $req.Headers['X-Ringly-Token'] = $tokenLokal
                $req.ContentLength = $isi.Length
                $output = $req.GetRequestStream()
                try { $output.Write($isi, 0, $isi.Length) } finally { $output.Close() }
                try { $res = $req.GetResponse() }
                catch [Net.WebException] { if ($_.Exception.Response) { $res = $_.Exception.Response } else { throw } }
                try {
                    $ctx.Response.StatusCode = [int]$res.StatusCode
                    $res.GetResponseStream().CopyTo($ctx.Response.OutputStream)
                } finally { $res.Close() }
            } catch {
                $ctx.Response.StatusCode = 503
                $bytes = [Text.Encoding]::UTF8.GetBytes('{"error":"Memori lokal gagal. Pastikan Python tersedia dan data masukan valid."}')
                $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
            }
            $ctx.Response.Close()
            continue
        }
        if ($path -eq '/api/tts') {
            # suara tambahan: GPT-SoVITS lokal (wajib loopback) atau Fish Audio atas permintaan pengguna
            $origin = $ctx.Request.Headers['Origin']
            $ctx.Response.Headers.Add('Cache-Control', 'no-store')
            if ($asalLokal -contains $origin) {
                $ctx.Response.Headers.Add('Access-Control-Allow-Origin', $origin)
                $ctx.Response.Headers.Add('Vary', 'Origin')
            }
            if ($ctx.Request.HttpMethod -eq 'OPTIONS') {
                if ($asalLokal -contains $origin) {
                    $ctx.Response.Headers.Add('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
                    $ctx.Response.Headers.Add('Access-Control-Allow-Headers', 'Content-Type, X-Ringly-Local')
                    $ctx.Response.Headers.Add('Access-Control-Max-Age', '600')
                    $ctx.Response.StatusCode = 204
                } else { $ctx.Response.StatusCode = 403 }
                $ctx.Response.Close()
                continue
            }
            if ($ctx.Request.HttpMethod -eq 'GET') {
                if (($origin -and ($asalLokal -notcontains $origin)) -or $ctx.Request.Headers['X-Ringly-Local'] -ne '1') {
                    Tulis-Json $ctx 403 @{ error = 'Asal permintaan tidak diizinkan.' }
                    $ctx.Response.Close()
                    continue
                }
                $uCek = Baca-UriLoopback ([string]$ctx.Request.QueryString['url'])
                if (-not $uCek) {
                    Tulis-Json $ctx 400 @{ error = 'URL GPT-SoVITS harus loopback http/https.' }
                    $ctx.Response.Close()
                    continue
                }
                $hidup = $false; $kode = 0
                try {
                    $reqCek = [Net.HttpWebRequest]::Create($uCek.AbsoluteUri)
                    $reqCek.Method = 'GET'; $reqCek.Timeout = 3000; $reqCek.ReadWriteTimeout = 3000
                    try { $resCek = $reqCek.GetResponse() }
                    catch [Net.WebException] { if ($_.Exception.Response) { $resCek = $_.Exception.Response } else { throw } }
                    if ($resCek) { $kode = [int]$resCek.StatusCode; $resCek.Close(); $hidup = $true }
                } catch { }
                if ($hidup) { Tulis-Json $ctx 200 @{ ok = $true; status = $kode } }
                else { Tulis-Json $ctx 200 @{ ok = $false; alasan = 'GPT-SoVITS belum menjawab di ' + $uCek.AbsoluteUri + '.' } }
                $ctx.Response.Close()
                continue
            }
            if ($ctx.Request.HttpMethod -ne 'POST' -or ($asalLokal -notcontains $origin) -or $ctx.Request.Headers['X-Ringly-Local'] -ne '1') {
                Tulis-Json $ctx 403 @{ error = 'Asal permintaan tidak diizinkan.' }
                $ctx.Response.Close()
                continue
            }
            if ($ctx.Request.ContentLength64 -le 0 -or $ctx.Request.ContentLength64 -gt 32KB -or $ctx.Request.ContentType -notlike 'application/json*') {
                Tulis-Json $ctx 413 @{ error = 'Data suara terlalu besar atau bukan JSON.' }
                $ctx.Response.Close()
                continue
            }
            try {
                $pembaca = New-Object IO.StreamReader($ctx.Request.InputStream, [Text.Encoding]::UTF8)
                try { $mentah = $pembaca.ReadToEnd() } finally { $pembaca.Close() }
                $data = $mentah | ConvertFrom-Json
            } catch {
                Tulis-Json $ctx 400 @{ error = 'Data suara tidak valid.' }
                $ctx.Response.Close()
                continue
            }
            $mesin = [string]$data.mesin
            $teks = [string]$data.text
            if (-not $teks.Trim() -or $teks.Length -gt 2000) {
                Tulis-Json $ctx 400 @{ error = 'Teks kosong atau terlalu panjang (maksimal 2000 karakter).' }
                $ctx.Response.Close()
                continue
            }
            $reqSuara = $null; $payload = ''
            if ($mesin -eq 'sovits') {
                $uSuara = Baca-UriLoopback ([string]$data.url)
                $ref = [string]$data.ref_audio_path
                if (-not $uSuara -or -not $ref.Trim() -or $ref.Length -gt 1000) {
                    Tulis-Json $ctx 400 @{ error = 'URL loopback dan path audio referensi GPT-SoVITS wajib diisi.' }
                    $ctx.Response.Close()
                    continue
                }
                $payload = @{ text = $teks; text_lang = [string]$data.text_lang; ref_audio_path = $ref; prompt_text = [string]$data.prompt_text; prompt_lang = [string]$data.prompt_lang } | ConvertTo-Json -Compress -Depth 5
                $reqSuara = [Net.HttpWebRequest]::Create($uSuara.AbsoluteUri)
                $reqSuara.Method = 'POST'; $reqSuara.ContentType = 'application/json'; $reqSuara.Timeout = 120000; $reqSuara.ReadWriteTimeout = 120000
            } elseif ($mesin -eq 'fish') {
                $kunci = [string]$data.kunci; $voice = [string]$data.voiceId; $model = [string]$data.model
                if (-not $kunci.Trim() -or -not $voice.Trim()) {
                    Tulis-Json $ctx 400 @{ error = 'Kunci dan voice ID Fish Audio wajib diisi.' }
                    $ctx.Response.Close()
                    continue
                }
                if (-not $model.Trim()) { $model = 's2.1-pro' }
                [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
                $payload = @{ text = $teks; format = 'wav'; reference_id = $voice } | ConvertTo-Json -Compress -Depth 5
                $reqSuara = [Net.HttpWebRequest]::Create('https://api.fish.audio/v1/tts')
                $reqSuara.Method = 'POST'; $reqSuara.ContentType = 'application/json'; $reqSuara.Timeout = 120000; $reqSuara.ReadWriteTimeout = 120000
                $reqSuara.Headers['Authorization'] = 'Bearer ' + $kunci
                $reqSuara.Headers['model'] = $model
            } else {
                Tulis-Json $ctx 400 @{ error = 'Mesin suara tidak dikenal.' }
                $ctx.Response.Close()
                continue
            }
            try {
                $bytesKirim = [Text.Encoding]::UTF8.GetBytes($payload)
                $reqSuara.ContentLength = $bytesKirim.Length
                $aliranReq = $reqSuara.GetRequestStream()
                try { $aliranReq.Write($bytesKirim, 0, $bytesKirim.Length) } finally { $aliranReq.Close() }
                try { $resSuara = $reqSuara.GetResponse() }
                catch [Net.WebException] { if ($_.Exception.Response) { $resSuara = $_.Exception.Response } else { throw } }
                $kodeSuara = [int]$resSuara.StatusCode
                if ($kodeSuara -ge 200 -and $kodeSuara -lt 300) {
                    $memori = New-Object IO.MemoryStream
                    $resSuara.GetResponseStream().CopyTo($memori)
                    $bytesSuara = $memori.ToArray()
                    $memori.Dispose()
                    $ctx.Response.StatusCode = 200
                    $tipeSuara = 'audio/wav'
                    if ($resSuara.ContentType) { $tipeSuara = $resSuara.ContentType }
                    $ctx.Response.ContentType = $tipeSuara
                    $ctx.Response.ContentLength64 = $bytesSuara.Length
                    $ctx.Response.OutputStream.Write($bytesSuara, 0, $bytesSuara.Length)
                } else {
                    Tulis-Json $ctx 502 @{ error = 'Mesin suara menolak permintaan (status ' + $kodeSuara + ').' }
                }
                $resSuara.Close()
            } catch {
                if ($mesin -eq 'fish') { Tulis-Json $ctx 502 @{ error = 'Fish Audio tidak bisa dihubungi.' } }
                else { Tulis-Json $ctx 502 @{ error = 'GPT-SoVITS tidak bisa dihubungi. Pastikan API-nya berjalan di laptop ini.' } }
            }
            $ctx.Response.Close()
            continue
        }
        if ($path -eq '/stat') {
            $stat.diminta = Get-Date
            $bytes = [Text.Encoding]::UTF8.GetBytes($stat.json)
            $ctx.Response.ContentType = 'application/json'
            $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
            $ctx.Response.Close()
            continue
        }
        $file = Join-Path $PSScriptRoot 'index.html'
        $ctx.Response.ContentType = 'text/html; charset=utf-8'
        if ($path -eq '/' -and $ctx.Request.Url.Query -match '(^|&)mini=1(&|$)') {
            $file = Join-Path $PSScriptRoot 'mini.html'
        }
        if ($path.StartsWith('/supertonic/')) {
            # hanya file di dalam folder supertonic yang boleh dibaca
            $file = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot $path.TrimStart('/')))
            if (-not $file.StartsWith($root + '\') -or -not (Test-Path -LiteralPath $file -PathType Leaf)) {
                $ctx.Response.StatusCode = 404
                $ctx.Response.Close()
                continue
            }
            $ctx.Response.ContentType = $types[[IO.Path]::GetExtension($file)]
        }
        if ($path.StartsWith('/live2d/')) {
            # hanya aset Live2D dengan ekstensi yang dikenal yang boleh dibaca
            $file = [IO.Path]::GetFullPath((Join-Path $live2dRoot $path.Substring('/live2d/'.Length)))
            $ext = [IO.Path]::GetExtension($file).ToLowerInvariant()
            if (-not $file.StartsWith($live2dRoot + '\', [StringComparison]::OrdinalIgnoreCase) -or -not $types.ContainsKey($ext) -or -not (Test-Path -LiteralPath $file -PathType Leaf)) {
                $ctx.Response.StatusCode = 404
                $ctx.Response.Close()
                continue
            }
            $ctx.Response.ContentType = $types[$ext]
        }
        if ($path.StartsWith('/vrm/')) {
            # hanya aset runtime/model 3D dengan ekstensi yang dikenal yang boleh dibaca
            $file = [IO.Path]::GetFullPath((Join-Path $vrmRoot $path.Substring('/vrm/'.Length)))
            $ext = [IO.Path]::GetExtension($file).ToLowerInvariant()
            if (-not $file.StartsWith($vrmRoot + '\', [StringComparison]::OrdinalIgnoreCase) -or -not $types.ContainsKey($ext) -or -not (Test-Path -LiteralPath $file -PathType Leaf)) {
                $ctx.Response.StatusCode = 404
                $ctx.Response.Close()
                continue
            }
            $ctx.Response.ContentType = $types[$ext]
        }
        if ($path.StartsWith('/nyata/')) {
            # hanya aset potret Nyata dengan ekstensi yang dikenal yang boleh dibaca
            $file = [IO.Path]::GetFullPath((Join-Path $nyataRoot $path.Substring('/nyata/'.Length)))
            $ext = [IO.Path]::GetExtension($file).ToLowerInvariant()
            if (-not $file.StartsWith($nyataRoot + '\', [StringComparison]::OrdinalIgnoreCase) -or -not $types.ContainsKey($ext) -or -not (Test-Path -LiteralPath $file -PathType Leaf)) {
                $ctx.Response.StatusCode = 404
                $ctx.Response.Close()
                continue
            }
            $ctx.Response.ContentType = $types[$ext]
        }
        if ($path.StartsWith('/avatar/')) {
            # hanya aset avatar Ringly 2D dengan ekstensi yang dikenal yang boleh dibaca
            $file = [IO.Path]::GetFullPath((Join-Path $avatarRoot $path.Substring('/avatar/'.Length)))
            $ext = [IO.Path]::GetExtension($file).ToLowerInvariant()
            if (-not $file.StartsWith($avatarRoot + '\', [StringComparison]::OrdinalIgnoreCase) -or -not $types.ContainsKey($ext) -or -not (Test-Path -LiteralPath $file -PathType Leaf)) {
                $ctx.Response.StatusCode = 404
                $ctx.Response.Close()
                continue
            }
            $ctx.Response.ContentType = $types[$ext]
        }
        if ($path -match '^/[A-Za-z0-9_-]+\.js$') {
            # modul JS di folder utama (otak.js, ingatan.js, dst.)
            $file = Join-Path $PSScriptRoot $path.TrimStart('/')
            if (-not (Test-Path -LiteralPath $file -PathType Leaf)) {
                $ctx.Response.StatusCode = 404
                $ctx.Response.Close()
                continue
            }
            $ctx.Response.ContentType = 'text/javascript'
        }
        if ($path -eq '/manifest.webmanifest') {
            $file = Join-Path $PSScriptRoot 'manifest.webmanifest'
            $ctx.Response.ContentType = $types['.webmanifest']
        }
        if ($path -eq '/mini.html') {
            $file = Join-Path $PSScriptRoot 'mini.html'
            $ctx.Response.ContentType = 'text/html; charset=utf-8'
        }
        if ($path.StartsWith('/ikon/')) {
            # hanya ikon PNG lokal yang boleh dibaca
            $file = [IO.Path]::GetFullPath((Join-Path $ikonRoot $path.Substring('/ikon/'.Length)))
            $ext = [IO.Path]::GetExtension($file).ToLowerInvariant()
            if ($ext -ne '.png' -or -not $file.StartsWith($ikonRoot + '\', [StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path -LiteralPath $file -PathType Leaf)) {
                $ctx.Response.StatusCode = 404
                $ctx.Response.Close()
                continue
            }
            $ctx.Response.ContentType = 'image/png'
        }
        if ($path.StartsWith('/kenangan/')) {
            # hanya PNG kenang-kenangan lokal yang boleh dibaca
            $file = [IO.Path]::GetFullPath((Join-Path $kenanganRoot $path.Substring('/kenangan/'.Length)))
            $ext = [IO.Path]::GetExtension($file).ToLowerInvariant()
            if ($ext -ne '.png' -or -not $file.StartsWith($kenanganRoot + '\', [StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path -LiteralPath $file -PathType Leaf)) {
                $ctx.Response.StatusCode = 404
                $ctx.Response.Close()
                continue
            }
            $ctx.Response.ContentType = 'image/png'
        }
        $ctx.Response.Headers.Add('Cache-Control','no-store')
        $stream = [IO.File]::OpenRead($file)
        try {
            $ctx.Response.ContentLength64 = $stream.Length
            $stream.CopyTo($ctx.Response.OutputStream)
        } finally { $stream.Dispose() }
        $ctx.Response.Close()
    } catch { try { $ctx.Response.Abort() } catch { } }
}
} finally {
    if ($listener) { $listener.Close() }
    if ($pengumpul) { $pengumpul.Stop(); $pengumpul.Dispose() }
    if ($llama -and -not $llama.HasExited) { $llama.Kill() }
    # py.exe hanya peluncur: Kill() biasa meninggalkan python.exe yatim, jadi matikan seluruh pohon prosesnya.
    if ($lokal -and -not $lokal.HasExited) {
        try { & taskkill.exe /PID $lokal.Id /T /F *> $null } catch { }
        if (-not $lokal.HasExited) { try { $lokal.Kill() } catch { } }
    }
}