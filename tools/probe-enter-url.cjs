/* Kullanıcının şikâyeti: adres çubuğuna yazınca sayfa F5 atmış gibi oluyor.
   Ölçüm: webview'e kaç kez loadURL gidiyor, kaç kez did-start-loading geliyor? */
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path'), os = require('os');
const log = (...a) => console.log('[P]', ...a);

app.setPath('userData', path.join(os.tmpdir(), 'probe-enter-' + Date.now()));
ipcMain.handle('settings:get', () => ({ theme: 'orange-flat', backdrop: 'flat', blockAds: true, homepage: 'https://www.google.com' }));
ipcMain.handle('settings:set', (_e, v) => v);
ipcMain.handle('bookmarks:get', () => []);
ipcMain.handle('history:add', () => true);
ipcMain.handle('history:list', () => []);
ipcMain.handle('downloads:list', () => []);
ipcMain.handle('ext:list', () => []);
ipcMain.handle('profile:get', () => ({}));
ipcMain.handle('win:maximize', () => false);

app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false, width: 1100, height: 800,
    webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), contextIsolation: true, sandbox: false, webviewTag: true } });
  w.webContents.on('will-attach-webview', (_e, wp) => { wp.preload = path.join(__dirname, '..', 'preload.js'); wp.contextIsolation = true; wp.sandbox = false; });
  await w.loadFile(path.join(__dirname, '..', 'ui', 'index.html'));
  await new Promise(r => setTimeout(r, 4000));

  const r = await w.webContents.executeJavaScript(`(async () => {
    const wv = document.querySelector('webview');
    const counts = { loadURL: 0, start: 0, stop: 0, navigate: 0 };
    const orig = wv.loadURL.bind(wv);
    wv.loadURL = (u) => { counts.loadURL++; return orig(u); };
    wv.addEventListener('did-start-loading', () => counts.start++);
    wv.addEventListener('did-stop-loading', () => counts.stop++);
    wv.addEventListener('did-navigate', () => counts.navigate++);
    const omni = document.getElementById('omni');
    omni.focus();
    omni.value = 'youtube';
    omni.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await new Promise(r => setTimeout(r, 6000));
    return JSON.stringify({ counts, url: wv.getURL ? wv.getURL() : '', omniVal: omni.value, tabs: document.querySelectorAll('.tab').length });
  })()`).catch(e => 'hata: ' + e.message);
  log('SONUC', r);
  app.exit(0);
});
setTimeout(() => { log('ZAMAN AŞIMI'); app.exit(1); }, 40000);
