const { app, BrowserWindow } = require('electron');
const path = require('path');
const { createMonitor } = require('./sysinfo.cjs');
const m = createMonitor();
app.whenReady().then(async () => {
  const s = m.sample();
  await new Promise(r => setTimeout(r, 1000));
  const s2 = m.sample();
  const w = new BrowserWindow({ show: false, width: 900, height: 700, webPreferences: { contextIsolation: true } });
  await w.loadURL('data:text/html,<body></body>');
  const html = require('fs').readFileSync(path.join(__dirname, '..', 'ui', 'newtab.html'), 'utf8');
  await w.webContents.executeJavaScript(`
    document.open(); document.write(${JSON.stringify(html)}); document.close();
  `).catch(() => {});
  await new Promise(r => setTimeout(r, 800));
  await w.webContents.executeJavaScript(`window.AB = { sys: { sample: async () => ${JSON.stringify(s2)}, gpu: async () => ({ name: ${JSON.stringify(s2.gpu)} }) } };`);
  // dashboard.js elle çalıştır
  const dash = require('fs').readFileSync(path.join(__dirname, '..', 'ui', 'dashboard.js'), 'utf8');
  await w.webContents.executeJavaScript(dash).catch(e => console.log('DASH HATA ' + e.message));
  await new Promise(r => setTimeout(r, 2000));
  const dom = await w.webContents.executeJavaScript(`({ cpu: (document.getElementById('stCpu')||{}).textContent, mem: (document.getElementById('stMem')||{}).textContent, ram: (document.getElementById('stRam')||{}).textContent, gpu: (document.getElementById('stGpu')||{}).textContent, up: (document.getElementById('stUp')||{}).textContent })`);
  console.log('GERÇEK ' + JSON.stringify({ cpu: s2.cpu, memPct: s2.memPct, gpu: s2.gpu, ram: (s2.memUsed/1073741824).toFixed(1) + '/' + (s2.memTotal/1073741824).toFixed(1) }));
  console.log('EKRANDA ' + JSON.stringify(dom));
  app.exit(0);
});
setTimeout(() => { console.log('ZAMAN AŞIMI'); app.exit(1); }, 30000);
