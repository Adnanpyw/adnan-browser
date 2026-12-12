const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path'), os = require('os');
const log = (...a) => console.log('[P]', ...a);
process.on('console-message', () => {});
app.setPath('userData', path.join(os.tmpdir(), 'probe-ss5-' + Date.now()));
for (const ch of ['settings:get','settings:set','bookmarks:get','history:add','history:list','downloads:list','ext:list','profile:get','win:maximize','sys:sample','sys:gpu','app:new-window','app:quit','win:minimize','win:close'])
  ipcMain.handle(ch, () => {
  if (ch === 'settings:get') return { theme: 'orange-flat', backdrop: 'flat', blockAds: true, homepage: 'https://www.google.com' };
  if (ch === 'bookmarks:get' || ch === 'history:list' || ch === 'downloads:list' || ch === 'ext:list') return [];
  return true;
});
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false, width: 1200, height: 800,
    webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), contextIsolation: true, sandbox: false, webviewTag: true } });
  w.webContents.on('will-attach-webview', (_e, wp) => { wp.preload = path.join(__dirname, '..', 'preload.js'); wp.contextIsolation = true; wp.sandbox = false; });
  w.webContents.on('console-message', (_e, lvl, msg) => log('UI-CONSOLE:', msg));
  await w.loadFile(path.join(__dirname, '..', 'ui', 'index.html'));
  await new Promise(r => setTimeout(r, 5000));
  const r = await w.webContents.executeJavaScript(`(async () => {
    const wv = document.querySelector('webview');
    const ab = await wv.executeJavaScript('typeof window.AB.onNavigateTo');
    /* webview konsolunu yakala */
    wv.addEventListener('console-message', ev => console.log('[P] WV-CONSOLE:', ev.message));
    const ret = await wv.executeJavaScript('window.AB.navigate("example.com")');
    await new Promise(r => setTimeout(r, 6000));
    return JSON.stringify({ onNavigateTo: ab, navigateDonus: ret, url: wv.getURL(), omni: document.getElementById('omni').value });
  })()`).catch(e => 'hata: ' + e.message);
  log('SONUC', r);
  app.exit(0);
});
setTimeout(() => { log('ZAMAN'); app.exit(1); }, 45000);
