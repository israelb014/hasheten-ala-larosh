const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktop', {
  checkUpdates: () => ipcRenderer.send('check-updates'),
  onUpdate: (cb) => ipcRenderer.on('update-available', (_e, u) => cb(u)),
  openExternal: (url) => ipcRenderer.send('open-external', url),
});
