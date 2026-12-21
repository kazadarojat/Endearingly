param([switch]$Buka)
$port = 8765
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$port/")
$listener.Start()
Write-Host "Ringly jalan di http://localhost:$port  (tutup jendela ini untuk berhenti)"
if ($Buka) { Start-Process "msedge" "http://localhost:$port" }
$root = Join-Path $PSScriptRoot 'supertonic'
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
$types = @{ '.js'='text/javascript'; '.json'='application/json'; '.onnx'='application/octet-stream' }
try {
while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    try {
        $path = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath)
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
} finally { if ($llama -and -not $llama.HasExited) { $llama.Kill() } }