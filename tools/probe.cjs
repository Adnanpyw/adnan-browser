/* Çalışan pencerede arayüz durumunu okur (JS hatası var mı, değerler yazıldı mı). */
const { app, BrowserWindow } = require('electron');
const path = require('path');

app.whenReady().then(async () => {
  const w = new BrowserWindow({
    width: 1200, height: 800, show: false,
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload.js'),
      contextIsolation: true, nodeIntegration: false, webviewTag: true, sandbox: false
    }
  });
  const errors = [];
  w.webContents.on('console-message', (e, level, message) => {
    if (level >= 2) errors.push(message.slice(0, 200));
  });
  await w.loadFile(path.join(__dirname, '..', 'ui', 'index.html'));
  await new Promise(r => setTimeout(r, 2500));
  const r = await w.webContents.executeJavaScript(`
    ({
      cpu: document.getElementById('stCpu').textContent,
      mem: document.getElementById('stMem').textContent,
      ram: document.getElementById('stRam').textContent,
      gpu: document.getElementById('stGpu').textContent,
      up: document.getElementById('stUp').textContent,
      links: document.getElementById('dashLinks').children.length,
      canvas: (() => { const c = document.getElementById('dashCanvas'); return c.width + 'x' + c.height; })(),
      hasBridge: !!(window.AB && window.AB.sys)
    })
  `);
  console.log(JSON.stringify(r, null, 2));
  console.log('hatalar:', errors.length ? errors : 'yok');
  app.quit();
});
