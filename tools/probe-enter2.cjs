/* Enter iki kez mi işleniyor? navigate kaç kez çağrılıyor? */
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path'), os = require('os');
const log = (...a) => console.log('[P]', ...a);
app.setPath('userData', path.join(os.tmpdir(), 'probe-e2-' + Date.now()));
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
    let loadURL = 0;
    const orig = wv.loadURL.bind(wv);
    wv.loadURL = u => { loadURL++; return orig(u); };
    const omni = document.getElementById('omni');
    omni.focus(); omni.value = 'youtube';
    // gerçek kullanıcı gibi: önce submit, sonra keydown (tarayıcı ikisini de üretir)
    const form = document.getElementById('omniForm');
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    omni.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    await new Promise(r => setTimeout(r, 5000));
    return JSON.stringify({ loadURL });
  })()`).catch(e => 'hata: ' + e.message);
  log('SONUC', r);
  app.exit(0);
});
setTimeout(() => { log('ZAMAN'); app.exit(1); }, 40000);
