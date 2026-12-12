/* Sıfırdan açılışta hangi sekme/URL açılıyor? */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const os = require('os');
app.setPath('userData', path.join(os.tmpdir(), 'adnan-probe-' + Date.now()));
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false, width: 1200, height: 800,
    webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), contextIsolation: true, sandbox: false, webviewTag: true } });
  const logs = [];
  w.webContents.on('console-message', (_e, l, m) => logs.push(m));
  await w.loadFile(path.join(__dirname, '..', 'ui', 'index.html'));
  await new Promise(r => setTimeout(r, 4000));
  const st = await w.webContents.executeJavaScript(`(() => {
    const tabs = [...document.querySelectorAll('.tab')].map(t => t.querySelector('.tab-title').textContent);
    const wv = [...document.querySelectorAll('webview')].map(v => v.getAttribute('src'));
    return { tabs, wv, omni: document.getElementById('omni').value, cfg: (window.cfg && { startup: cfg.startup, home: cfg.homepage }) || 'yok' };
  })()`);
  console.log('SONUÇ ' + JSON.stringify(st));
  console.log('LOG ' + logs.slice(-4).join(' | ').slice(0, 400));
  app.quit();
});
