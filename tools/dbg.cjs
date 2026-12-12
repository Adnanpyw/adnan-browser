const fs = require('fs');
const { app, BrowserWindow } = require('electron');
const path = require('path');
app.whenReady().then(async () => {
  const w = new BrowserWindow({ width: 900, height: 700, show: false,
    webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), contextIsolation: true, nodeIntegration: false, webviewTag: true, sandbox: false } });
  w.webContents.on('console-message', (e, level, message) => console.log('LOG[' + level + ']:', String(message).slice(0, 300)));
  await w.loadFile(path.join(__dirname, '..', 'ui', 'index.html'));
  await new Promise(r => setTimeout(r, 3000));
  const r = await w.webContents.executeJavaScript(`
    (async () => {
      let out = {};
      try { out.sys = await window.AB.sys.sample(); } catch (e) { out.sysErr = String(e); }
      try { out.dash = window.__dash ? 'var' : 'yok'; } catch (e) { out.dashErr = String(e); }
      out.readyState = document.readyState;
      return out;
    })()
  `);
  console.log(JSON.stringify(r, null, 2).slice(0, 1200));
  app.quit();
});
