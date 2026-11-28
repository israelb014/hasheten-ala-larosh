// Desktop wrapper (Windows / Linux).
const { app, BrowserWindow, ipcMain, shell, Menu, net } = require('electron');
const path = require('path');

const REPO = 'israelb014/hasheten-ala-larosh';
const APP_NAME = 'השתן עלה לראש';
let win = null;

function createWindow() {
  win = new BrowserWindow({
    width: 480, height: 940, minWidth: 340, minHeight: 600,
    title: APP_NAME, backgroundColor: '#7CCBF2', autoHideMenuBar: true,
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false },
  });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.on('closed', () => { win = null; });
}

const cmp = (a, b) => {
  const p = (v) => String(v).replace(/^v/, '').split('.').map((x) => parseInt(x, 10) || 0);
  const x = p(a), y = p(b);
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
};

// The page asks for the update check, and only outside Shabbat / Yom Tov.
let checked = false;
ipcMain.on('check-updates', async () => {
  if (checked || !app.isPackaged) return;
  checked = true;
  try {
    if (process.env.PORTABLE_EXECUTABLE_FILE) {
      // The portable .exe cannot replace itself: show a card in the parent area instead.
      const r = await net.fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } });
      if (!r.ok) return;
      const j = await r.json();
      const asset = (j.assets || []).find((a) => /-portable\.exe$/.test(a.name));
      if (asset && cmp(j.tag_name, app.getVersion()) > 0 && win) win.webContents.send('update-available', { version: String(j.tag_name).replace(/^v/, ''), url: asset.browser_download_url });
    } else {
      // Installed Windows build and Linux AppImage: silent download, installed when the app is closed.
      const { autoUpdater } = require('electron-updater');
      autoUpdater.autoDownload = true;
      autoUpdater.autoInstallOnAppQuit = true;
      autoUpdater.on('error', () => {});
      await autoUpdater.checkForUpdates();
    }
  } catch { /* offline: try again on the next launch */ }
});
ipcMain.on('open-external', (_e, url) => {
  if (typeof url === 'string' && url.startsWith(`https://github.com/${REPO}/`)) shell.openExternal(url);
});

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(createWindow);
  app.on('window-all-closed', () => app.quit());
}
