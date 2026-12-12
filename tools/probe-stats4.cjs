const { app, BrowserWindow } = require('electron');
const path = require('path');
const { createMonitor } = require('./sysinfo.cjs');
const m = createMonitor();
const log = (...a) => console.log('[P]', ...a);
app.whenReady().then(async () => {
  log('ready');
  const s = m.sample();
  await new Promise(r => setTimeout(r, 1000));
  const s2 = m.sample();
  log('sample', s2.cpu, s2.memPct, s2.gpu);
  const w = new BrowserWindow({ show: false, width: 900, height: 700 });
  log('win');
  await w.loadURL('data:text/html,<body></body>');
  log('loaded');
  const html = require('fs').readFileSync(path.join(__dirname, '..', 'ui', 'newtab.html'), 'utf8');
  await w.webContents.executeJavaScript(`document.open();document.write(${JSON.stringify(html)});document.close();`).catch(e => log('write hata', e.message));
  log('html yazildi');
  await new Promise(r => setTimeout(r, 600));
  const injected = `window.AB = { sys: { sample: async () => ${JSON.stringify(s2)}, gpu: async () => ({ name: ${JSON.stringify(s2.gpu)} }) } };`;
  await w.webContents.executeJavaScript(injected).catch(e => log('enjekte hata', e.message));
  log('kopru');
  const dash = require('fs').readFileSync(path.join(__dirname, '..', 'ui', 'dashboard.js'), 'utf8');
  const r = await Promise.race([
    w.webContents.executeJavaScript(dash).then(() => 'ok').catch(e => 'hata: ' + e.message),
    new Promise(res => setTimeout(() => res('dashboard.js yanıt vermedi (sonsuz döngü?)'), 6000))
  ]);
  log('dash', r);
  await new Promise(r => setTimeout(r, 2000));
  const dom = await Promise.race([
    w.webContents.executeJavaScript(`JSON.stringify({ cpu: (document.getElementById('stCpu')||{}).textContent, mem: (document.getElementById('stMem')||{}).textContent, ram: (document.getElementById('stRam')||{}).textContent, gpu: (document.getElementById('stGpu')||{}).textContent, up: (document.getElementById('stUp')||{}).textContent })`),
    new Promise(res => setTimeout(() => res('DOM okunamadı'), 5000))
  ]);
  log('EKRANDA', dom);
  app.exit(0);
});
setTimeout(() => { console.log('[P] ZAMAN AŞIMI'); app.exit(1); }, 20000);
