const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path'), os = require('os');
const log = (...a) => console.log('[P]', ...a);
app.setPath('userData', path.join(os.tmpdir(), 'probe-dom-' + Date.now()));
for (const ch of ['settings:get','settings:set','bookmarks:get','history:add','history:list','downloads:list','ext:list','profile:get','win:maximize','sys:sample','sys:gpu','app:new-window','app:quit','win:minimize','win:close'])
  ipcMain.handle(ch, () => (ch === 'settings:get' ? { theme: 'orange-flat', backdrop: 'flat', blockAds: true, homepage: 'https://www.google.com' } : true));
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false, width: 1200, height: 800,
    webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), contextIsolation: true, sandbox: false, webviewTag: true } });
  w.webContents.on('will-attach-webview', (_e, wp) => { wp.preload = path.join(__dirname, '..', 'preload.js'); wp.contextIsolation = true; wp.sandbox = false; });
  await w.loadFile(path.join(__dirname, '..', 'ui', 'index.html'));
  await new Promise(r => setTimeout(r, 3500));
  const r = await w.webContents.executeJavaScript(`(async () => {
    document.getElementById('btnSettings').click();
    await new Promise(r => setTimeout(r, 250));
    const row = document.querySelector('#setList .setrow');
    const chev = row.querySelector('.chev');
    const si = row.querySelector('.si');
    const cs = getComputedStyle(row);
    return JSON.stringify({
      panelHidden: document.getElementById('settingsPanel').hidden,
      ilkSatir: row.textContent.trim().slice(0, 24),
      chevYazi: chev ? chev.textContent : 'yok',
      chevX: chev ? Math.round(chev.getBoundingClientRect().left) : null,
      siX: si ? Math.round(si.getBoundingClientRect().left) : null,
      yon: cs.flexDirection,
      okSolda: chev && si ? chev.getBoundingClientRect().left <= si.getBoundingClientRect().left : null
    });
  })()`).catch(e => 'hata: ' + e.message);
  log('DOM', r);
  app.exit(0);
});
setTimeout(() => { log('ZAMAN'); app.exit(1); }, 25000);
