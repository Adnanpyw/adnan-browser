/* Ayarlar simgesi panele bağlı mı? Tıklama sonrası panel görünüyor mu? */
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path'), os = require('os');
const log = (...a) => console.log('[P]', ...a);
app.setPath('userData', path.join(os.tmpdir(), 'probe-panel-' + Date.now()));
for (const ch of ['settings:get','settings:set','bookmarks:get','history:add','history:list','downloads:list','ext:list','profile:get','win:maximize','sys:sample','sys:gpu','app:new-window','app:quit'])
  ipcMain.handle(ch, () => (ch === 'settings:get' ? { theme: 'orange-flat', backdrop: 'flat', blockAds: true, homepage: 'https://www.google.com' } : true));
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false, width: 1200, height: 800,
    webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), contextIsolation: true, sandbox: false, webviewTag: true } });
  w.webContents.on('will-attach-webview', (_e, wp) => { wp.preload = path.join(__dirname, '..', 'preload.js'); wp.contextIsolation = true; wp.sandbox = false; });
  await w.loadFile(path.join(__dirname, '..', 'ui', 'index.html'));
  await new Promise(r => setTimeout(r, 3500));
  const r = await w.webContents.executeJavaScript(`(async () => {
    const p = document.getElementById('settingsPanel');
    const before = p ? p.hidden : 'panel yok';
    document.getElementById('btnSettings').click();
    await new Promise(r => setTimeout(r, 300));
    const rect = p ? p.getBoundingClientRect() : null;
    return JSON.stringify({ before, after: p ? p.hidden : 'yok',
      rect: rect ? { top: Math.round(rect.top), right: Math.round(window.innerWidth - rect.right), w: Math.round(rect.width) } : null,
      rows: document.querySelectorAll('#setList .setrow').length });
  })()`).catch(e => 'hata: ' + e.message);
  log('PANEL', r);
  app.exit(0);
});
setTimeout(() => { log('ZAMAN'); app.exit(1); }, 30000);
