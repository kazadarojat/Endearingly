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
    '.vrm' = 'model/gltf-binary'
}
while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    try {
        $path = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath)
        if ($path -eq '/api/local') {
            $ctx.Response.ContentType = 'application/json; charset=utf-8'
            $ctx.Response.Headers.Add('Cache-Control', 'no-store')
            if ($ctx.Request.HttpMethod -ne 'POST' -or $ctx.Request.Headers['Origin'] -ne "http://localhost:$port" -or $ctx.Request.Headers['X-Ringly-Local'] -ne '1') {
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
                $req.Method = 'POST'; $req.ContentType = 'application/json'; $req.Timeout = 7000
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
    if ($lokal -and -not $lokal.HasExited) { $lokal.Kill() }
}