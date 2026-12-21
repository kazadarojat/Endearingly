// Panel Monitor: angka dari halaman (FPS, latensi) digabung angka dari server (VRAM, RAM, CPU).
export function mulaiMonitor(kotak, M, video) {
  let waktu = performance.now();
  const hitungKamera = () => { M.kamera++; video.requestVideoFrameCallback(hitungKamera); };
  video.requestVideoFrameCallback?.(hitungKamera);

  const dtk = ms => ms == null ? '-' : ms < 1000 ? Math.round(ms) + ' ms' : (ms / 1000).toFixed(1) + ' dtk';
  const gb = mb => (mb / 1024).toFixed(1);

  async function segarkan() {
    const kini = performance.now(), lama = (kini - waktu) / 1000;
    const laju = n => (n / lama).toFixed(0);
    const baris = [
      ['FPS wajah', laju(M.wajah)],
      ['FPS kamera', M.kamera ? laju(M.kamera) : '-'],
      ['Deteksi', M.deteksi ? `${(M.deteksi / lama).toFixed(1)}/dtk · ${dtk(M.deteksiMs)}` : '-'],
      ['Dengar (STT)', dtk(M.sttMs)],
      ['Buat suara', dtk(M.suaraMs)],
      ['Respons', dtk(M.responMs)],
    ];
    M.wajah = M.kamera = M.deteksi = 0;
    waktu = kini;
    if (!kotak.closest('details').open || document.hidden) return;
    try {
      const s = await (await fetch('/stat', {signal: AbortSignal.timeout(3000)})).json();
      if (s.vram) baris.push(
        ['VRAM', `${gb(s.vram[0])} / ${gb(s.vram[1])} GB`, s.vram[0] / s.vram[1]],
        ['GPU', `${s.gpu}% · ${s.suhu}°C`]);
      if (!s.ram) baris.push(['Server', 'mengumpulkan...']);
      else baris.push(['RAM', `${gb(s.ram[0])} / ${gb(s.ram[1])} GB`, s.ram[0] / s.ram[1]],
        ['CPU', s.cpu + '%'],
        ['Server STT', s.llama ? `jalan · ${gb(s.llama)} GB RAM` : 'mati']);
    } catch { baris.push(['Server', 'tidak menjawab']); }
    if (performance.memory) baris.push(['Memori halaman', Math.round(performance.memory.usedJSHeapSize / 1048576) + ' MB']);

    kotak.replaceChildren(...baris.flatMap(([nama, nilai, isi]) => {
      const k = document.createElement('span'), v = document.createElement('b');
      k.textContent = nama; v.textContent = nilai;
      if (isi > 0.9) v.className = 'penuh';
      return [k, v];
    }));
  }
  setInterval(segarkan, 2000);
  kotak.closest('details').addEventListener('toggle', segarkan);
}
