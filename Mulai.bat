@echo off
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Setup.ps1" -Check
if errorlevel 1 (
  echo.
  echo Model Ringly belum lengkap ^(llama-server, Qwen3-ASR, atau Supertonic^).
  choice /c YN /m "Unduh model sekarang? Sekitar 3 GB, butuh internet"
  if errorlevel 2 exit /b 1
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Setup.ps1"
  if errorlevel 1 (
    echo.
    echo Pengaturan gagal. Baca README.md bagian Setup lalu coba lagi.
    pause
    exit /b 1
  )
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server.ps1" -Buka
