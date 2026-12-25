// Shell desktop tipis opsional. Hanya membuka jendela transparan ke server lokal Ringly.
// Tidak ada akses memori, izin, camera/mic, screen capture, shell, atau autostart.
const {app, BrowserWindow, ipcMain, screen, session} = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const URL_MIN = 'http://localhost:8765/?mini=1&transparan=1';
const BOX_BAWAAN = {width: 320, height: 380};
let win = null;
let simpanTimer = null;

function berkasPosisi() {
  return path.join(app.getPath('userData'), 'ringly-shell.json');
}

function bacaPosisi() {
  try {
    const data = JSON.parse(fs.readFileSync(berkasPosisi(), 'utf8'));
    if (!data || typeof data !== 'object') return {};
    const box = {};
    for (const k of ['x', 'y', 'width', 'height']) {
      if (typeof data[k] === 'number' && Number.isFinite(data[k])) box[k] = Math.round(data[k]);
    }
    if (box.width) box.width = Math.max(200, Math.min(1200, box.width));
    if (box.height) box.height = Math.max(220, Math.min(1200, box.height));
    return box;
  } catch { return {}; }
}

function posisiTerlihat(box) {
  if (typeof box.x !== 'number' || typeof box.y !== 'number') return false;
  return screen.getAllDisplays().some(d => {
    const a = d.workArea;
    return box.x + 60 >= a.x && box.x <= a.x + a.width - 60 &&
      box.y + 40 >= a.y && box.y <= a.y + a.height - 40;
  });
}

function simpanPosisi() {
  if (!win || win.isDestroyed()) return;
  const b = win.getBounds();
  try { fs.writeFileSync(berkasPosisi(), JSON.stringify(b), 'utf8'); } catch {}
}

function jadwalkanSimpan() {
  clearTimeout(simpanTimer);
  simpanTimer = setTimeout(simpanPosisi, 250);
}

function buatJendela() {
  const tersimpan = bacaPosisi();
  const box = {...BOX_BAWAAN, ...tersimpan};
  if (!posisiTerlihat({...box, width: box.width || BOX_BAWAAN.width, height: box.height || BOX_BAWAAN.height})) {
    delete box.x; delete box.y;
  }
  win = new BrowserWindow({
    ...box,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    hasShadow: false,
    resizable: true,
    skipTaskbar: false,
    backgroundColor: '#00000000',
    title: 'Ringly',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      backgroundThrottling: false,
    },
  });
  win.setAlwaysOnTop(true, 'floating');
  win.setMenuBarVisibility(false);

  const sesi = session.defaultSession;
  sesi.setPermissionRequestHandler((wc, permission, callback) => callback(false));
  sesi.setPermissionCheckHandler(() => false);

  win.webContents.setWindowOpenHandler(() => ({action: 'deny'}));
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('http://localhost:8765/')) e.preventDefault();
  });
  win.webContents.on('will-attach-webview', e => e.preventDefault());

  win.on('move', jadwalkanSimpan);
  win.on('resize', jadwalkanSimpan);
  win.on('closed', () => { clearTimeout(simpanTimer); win = null; });
  win.loadURL(URL_MIN);
}

const kunci = app.requestSingleInstanceLock();
if (!kunci) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win && !win.isDestroyed()) {
      if (win.isMinimized()) win.restore();
      win.show();
      win.focus();
    }
  });
  app.whenReady().then(() => {
    ipcMain.on('ringly:klik-tembus', (event, tembus) => {
      if (!win || win.isDestroyed() || event.sender !== win.webContents) return;
      win.setIgnoreMouseEvents(!!tembus, {forward: true});
    });
    buatJendela();
  });
  app.on('window-all-closed', () => app.quit());
}
