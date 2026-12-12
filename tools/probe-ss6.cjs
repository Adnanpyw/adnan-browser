const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path'), os = require('os');
const log = (...a) => console.log('[P]', ...a);
app.setPath('userData', path.join(os.tmpdir(), 'probe-ss6-' + Date.now()));
ipcMain.on('ab-navigate', (e, t) => log('MAIN ALDI:', t));
ipcMain.handle('settings:get', () => ({ theme: 'orange-flat', backdrop: 'flat', blockAds: true, homepage: 'https://www.google.com' }));
for (const ch of ['settings:set','history:add','profile:get','win:maximize','sys:sample','sys:gpu','app:new-window','app:quit','win:minimize','win:close'])
  ipcMain.handle(ch, () => true);
for (const ch of ['bookmarks:get','history:list','downloads:list','ext:list']) ipcMain.handle(ch, () => []);
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false, width: 1200, height: 800,
    webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), contextIsolation: true, sandbox: false, webviewTag: true } });
  w.webContents.on('will-attach-webview', (_e, wp) => { wp.preload = path.join(__dirname, '..', 'preload.js'); wp.contextIsolation = true; wp.sandbox = false; });
  w.webContents.on('console-message', (_e, l, msg) => log('UI:', msg));
  await w.loadFile(path.join(__dirname, '..', 'ui', 'index.html'));
  await new Promise(r => setTimeout(r, 4000));
  const r = await w.webContents.executeJavaScript(`(async () => {
    const wv = document.querySelector('webview');
    const hasOn = await wv.executeJavaScript('typeof window.AB.onNavigateTo');
    const ret = await wv.executeJavaScript('window.AB.navigate("example.com")');
    await new Promise(r => setTimeout(r, 3000));
    return JSON.stringify({ hasOn, ret });
  })()`).catch(e => 'hata: ' + e.message);
  log('SONUC', r);
  app.exit(0);
});
setTimeout(() => { log('ZAMAN'); app.exit(1); }, 30000);
