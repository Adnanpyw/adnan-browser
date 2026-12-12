const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path'), os = require('os');
const log = (...a) => console.log('[P]', ...a);
let got = 0;
app.setPath('userData', path.join(os.tmpdir(), 'probe-ss3-' + Date.now()));
ipcMain.on('ab-navigate', (e, t) => { got++; log('MAIN ALDI:', t, 'tip:', e.sender.getType && e.sender.getType()); });
for (const ch of ['settings:get','settings:set','bookmarks:get','history:add','history:list','downloads:list','ext:list','profile:get','win:maximize','sys:sample','sys:gpu','app:new-window','app:quit','win:minimize','win:close'])
  ipcMain.handle(ch, () => (ch === 'settings:get' ? { theme: 'orange-flat', backdrop: 'flat', blockAds: true, homepage: 'https://www.google.com' } : true));
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false, width: 1200, height: 800,
    webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), contextIsolation: true, sandbox: false, webviewTag: true } });
  w.webContents.on('will-attach-webview', (_e, wp) => { wp.preload = path.join(__dirname, '..', 'preload.js'); wp.contextIsolation = true; wp.sandbox = false; });
  await w.loadFile(path.join(__dirname, '..', 'ui', 'index.html'));
  await new Promise(r => setTimeout(r, 5000));
  const r = await w.webContents.executeJavaScript(`(async () => {
    const wv = document.querySelector('webview');
    return await wv.executeJavaScript(\`(async () => {
      const i = document.getElementById('startInput');
      i.focus(); i.value = 'example.com';
      const sent = i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      return 'keydown gonderildi, dispatch=' + sent;
    })()\`);
  })()`).catch(e => 'hata: ' + e.message);
  await new Promise(r => setTimeout(r, 1500));
  log('WEBVIEW', r, '| main aldi:', got);
  app.exit(0);
});
setTimeout(() => { log('ZAMAN'); app.exit(1); }, 30000);
