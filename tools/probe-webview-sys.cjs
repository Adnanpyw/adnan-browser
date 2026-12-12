/* Gerçek uygulamada: webview içindeki newtab sayfası AB.sys görüyor mu? */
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
  const w = new BrowserWindow({ show: false, width: 1100, height: 800,
    webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), contextIsolation: true, sandbox: false, webviewTag: true } });
  w.webContents.on('will-attach-webview', (_e, wp) => { wp.preload = path.join(__dirname, '..', 'preload.js'); wp.contextIsolation = true; wp.sandbox = false; });
  await w.loadFile(path.join(__dirname, '..', 'ui', 'index.html'));
  await new Promise(r => setTimeout(r, 5000));
  const r = await Promise.race([
    w.webContents.executeJavaScript(`(() => {
      const wv = document.querySelector('webview');
      if (!wv) return 'webview yok';
      return wv.executeJavaScript('JSON.stringify({ hasAB: !!window.AB, hasSys: !!(window.AB && window.AB.sys), cpu: (document.getElementById("stCpu")||{}).textContent, mem: (document.getElementById("stMem")||{}).textContent, gpu: (document.getElementById("stGpu")||{}).textContent })');
    })()`).catch(e => 'hata: ' + e.message),
    new Promise(res => setTimeout(() => res('yanıt yok'), 8000))
  ]);
  log('WEBVIEW', r);
  app.exit(0);
});
setTimeout(() => { console.log('[P] ZAMAN'); app.exit(1); }, 30000);
