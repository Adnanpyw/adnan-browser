/* Gerçek uygulama penceresinde: köprü çalışıyor mu, değerler doluyor mu? */
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path'), os = require('os');
const sysinfo = require('./sysinfo.cjs');
const monitor = sysinfo.createMonitor();
app.setPath('userData', path.join(os.tmpdir(), 'adnan-probe-' + Date.now()));

ipcMain.handle('sys:sample', () => monitor.sample());
ipcMain.handle('sys:gpu', () => ({ name: sysinfo.detectGpuName() }));
ipcMain.handle('settings:get', () => ({ backdrop: 'bullet', theme: 'dark' }));

const log = (...a) => console.log('[P]', ...a);
app.whenReady().then(async () => {
  monitor.sample();
  await new Promise(r => setTimeout(r, 1200));
  const w = new BrowserWindow({ show: false, width: 1000, height: 760,
    webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), contextIsolation: true, sandbox: false, webviewTag: true } });
  await w.loadFile(path.join(__dirname, '..', 'ui', 'index.html'));
  log('index yüklendi');
  await new Promise(r => setTimeout(r, 3000));

  // newtab.html'i doğrudan yükle: köprü (preload) orada da çalışır
  await w.loadFile(path.join(__dirname, '..', 'ui', 'newtab.html'));
  log('newtab yüklendi');
  await new Promise(r => setTimeout(r, 4000));

  const dom = await Promise.race([
    w.webContents.executeJavaScript(`JSON.stringify({ cpu: (document.getElementById('stCpu')||{}).textContent, mem: (document.getElementById('stMem')||{}).textContent, ram: (document.getElementById('stRam')||{}).textContent, gpu: (document.getElementById('stGpu')||{}).textContent, up: (document.getElementById('stUp')||{}).textContent })`),
    new Promise(res => setTimeout(() => res('DOM okunamadı'), 6000))
  ]);
  log('EKRANDA', dom);
  log('GERÇEK', JSON.stringify(monitor.sample()));
  app.exit(0);
});
setTimeout(() => { console.log('[P] ZAMAN AŞIMI'); app.exit(1); }, 30000);
