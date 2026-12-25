# Shell desktop tipis Ringly (opsional)

Folder ini hanya berisi shell Electron minimal untuk menampilkan karakter Ringly sebagai jendela transparan yang selalu di atas. Semua percakapan, memori, izin, suara, dan API tetap berjalan di aplikasi web dan `server.ps1`; shell ini tidak punya logika Ringly sendiri.

## Batas izin
- Wrapper hanya memuat `http://localhost:8765/?mini=1&transparan=1` (halaman mini lokal).
- Semua permintaan izin Electron (kamera, mikrofon, clipboard, notifikasi, dll.) ditolak.
- Tidak ada screen capture, kontrol OS, shell/terminal, atau akses filesystem selain menyimpan posisi/ukuran jendela di `userData/ringly-shell.json`.
- Tidak ada autostart; tidak ada akses ke `localStorage` memori atau API dari proses utama.
- Halaman mini tidak menjalankan mikrofon, kamera, memori, atau panggilan API.
- Biner/`node_modules` tidak di-commit; wrapper memakai dependensi pengembangan Electron yang diunduh terpisah.

## Menjalankan
1. Jalankan Ringly seperti biasa (`Mulai.bat` atau `powershell -File server.ps1 -Buka`), biarkan server di `http://localhost:8765` hidup.
2. Di folder ini:
   ```powershell
   npm install
   npm start
   ```
3. Jendela transparan muncul selalu di atas. Seret bilah `⋮⋮` di atas karakter untuk memindahkan; area transparan di sekitar karakter meneruskan klik ke jendela lain (klik-tembus). Posisi dan ukuran terakhir diingat.
4. Tutup jendela untuk keluar. Menutup wrapper tidak menghentikan server atau mengubah memori/izin.

## Catatan
- Renderer bawaan jendela mini adalah Chibi. Bila ingin mode lain lewat wrapper, ubah const `URL_MIN` di `main.js` menjadi `...?mini=1&transparan=1&renderer=live2d` (atau `kaomoji`, `3d`, `nyata`).
- Jika ingin latar solid, muat `transparan=0`.
- Electron adalah proyek terpisah; tidak ada biner yang disertakan di repositori.
