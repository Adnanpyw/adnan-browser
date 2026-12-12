/* Yeni sekme sayfasındaki sistem değerleri gerçekten doluyor mu? */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const { createMonitor } = require('./sysinfo.cjs');
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false, width: 1200, height: 800,
    webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), contextIsolation: true, sandbox: false, webviewTag: true } });
  await w.loadFile(path.join(__dirname, '..', 'ui', 'index.html'));
  await new Promise(r => setTimeout(r, 3500));
  // yeni sekme sayfasının kendisini ayrı bir pencerede aç ve köprüyü enjekte et
  const w2 = new BrowserWindow({ show: false, width: 900, height: 700, webPreferences: { contextIsolation: true, sandbox: false } });
  await w2.loadFile(path.join(__dirname, '..', 'ui', 'newtab.html'));
  const m = createMonitor();
  const s = m.sample();
  await new Promise(r => setTimeout(r, 1200));
  const s2 = m.sample();
  await w2.webContents.executeJavaScript(`window.AB = { sys: { sample: async () => ${JSON.stringify(s2)}, gpu: async () => ({ name: ${JSON.stringify(s2.gpu)} }) } }; window.__reload && window.__reload();`);
  await new Promise(r => setTimeout(r, 1500));
  const dom = await w2.webContents.executeJavaScript(`({ cpu: document.getElementById('stCpu').textContent, mem: document.getElementById('stMem').textContent, ram: document.getElementById('stRam').textContent, gpu: document.getElementById('stGpu').textContent, up: document.getElementById('stUp').textContent })`);
  console.log('GERÇEK ' + JSON.stringify({ cpu: s2.cpu, memPct: s2.memPct, gpu: s2.gpu }));
  console.log('EKRANDA ' + JSON.stringify(dom));
  app.quit();
});
