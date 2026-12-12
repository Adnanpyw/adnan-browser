/* newtab.html köprüyle gerçek değerleri gösteriyor mu (tek pencere) */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const { createMonitor } = require('./sysinfo.cjs');
const m = createMonitor();
app.whenReady().then(async () => {
  const s = m.sample();
  await new Promise(r => setTimeout(r, 1000));
  const s2 = m.sample();
  const w = new BrowserWindow({ show: false, width: 900, height: 700, webPreferences: { contextIsolation: true } });
  w.webContents.on('did-finish-load', async () => {
    await w.webContents.executeJavaScript(`window.AB = { sys: { sample: async () => ${JSON.stringify(s2)}, gpu: async () => ({ name: ${JSON.stringify(s2.gpu)} }) }, settings: { get: async () => ({ backdrop: 'bullet' }) } };`);
    await new Promise(r => setTimeout(r, 2500));
    const dom = await w.webContents.executeJavaScript(`({ cpu: document.getElementById('stCpu').textContent, mem: document.getElementById('stMem').textContent, ram: document.getElementById('stRam').textContent, gpu: document.getElementById('stGpu').textContent, up: document.getElementById('stUp').textContent })`);
    console.log('GERÇEK ' + JSON.stringify({ cpu: s2.cpu, memPct: s2.memPct, gpu: s2.gpu }));
    console.log('EKRANDA ' + JSON.stringify(dom));
    app.exit(0);
  });
  await w.loadFile(path.join(__dirname, '..', 'ui', 'newtab.html'));
});
setTimeout(() => { console.log('ZAMAN AŞIMI'); app.exit(1); }, 25000);
