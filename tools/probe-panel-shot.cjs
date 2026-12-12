/* Panelin gerçek görüntüsü: pencereyi göster, simgeye tıkla, ekran görüntüsü al. */
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path'), os = require('os'), fs = require('fs');
const log = (...a) => console.log('[P]', ...a);
app.setPath('userData', path.join(os.tmpdir(), 'probe-shot-' + Date.now()));
for (const ch of ['settings:get','settings:set','bookmarks:get','history:add','history:list','downloads:list','ext:list','profile:get','win:maximize','sys:sample','sys:gpu','app:new-window','app:quit','win:minimize','win:close','settings:patch'])
  ipcMain.handle(ch, () => (ch === 'settings:get' ? { theme: 'orange-flat', backdrop: 'flat', blockAds: true, homepage: 'https://www.google.com', keySound: false } : true));
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: true, width: 1200, height: 800,
    webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), contextIsolation: true, sandbox: false, webviewTag: true } });
  w.webContents.on('will-attach-webview', (_e, wp) => { wp.preload = path.join(__dirname, '..', 'preload.js'); wp.contextIsolation = true; wp.sandbox = false; });
  await w.loadFile(path.join(__dirname, '..', 'ui', 'index.html'));
  await new Promise(r => setTimeout(r, 4000));
  await w.webContents.executeJavaScript("document.getElementById('btnSettings').click(); true");
  await new Promise(r => setTimeout(r, 1200));
  const img = await w.webContents.capturePage();
  fs.writeFileSync(path.join(os.tmpdir(), 'ab-panel-gercek.png'), img.toPNG());
  log('kaydedildi', path.join(os.tmpdir(), 'ab-panel-gercek.png'));
  app.exit(0);
});
setTimeout(() => { log('ZAMAN'); app.exit(1); }, 30000);
