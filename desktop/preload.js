// Preload minimal: hanya saklar klik-tembus untuk area transparan.
const {contextBridge, ipcRenderer} = require('electron');

contextBridge.exposeInMainWorld('ringlyDesktop', {
  versi: 1,
  setClickThrough: nilai => ipcRenderer.send('ringly:klik-tembus', !!nilai),
});
