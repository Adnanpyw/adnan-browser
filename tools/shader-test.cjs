/* Mermi sahnesinin shader'ı gerçekten derleniyor mu? Electron'da GPU'suz
   bir pencere açıp gl.getShaderInfoLog'u okur. Çalıştır: npx electron tools/shader-test.cjs */
const { app, BrowserWindow } = require('electron');
const path = require('path');
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false, width: 600, height: 400, webPreferences: { offscreen: true } });
  await w.loadURL('data:text/html,<canvas id=c></canvas>');
  const src = require('fs').readFileSync(path.join(__dirname, '..', 'ui', 'backdrop.js'), 'utf8');
  const out = await w.webContents.executeJavaScript(`(function(){
    ${src}
    const cv = document.getElementById('c');
    const bd = window.createBackdrop(cv);
    if (!bd.ok) return { ok: false, reason: 'webgl yok' };
    const gl = cv.getContext('webgl');
    const names = bd.list;
    const results = {};
    // her sahneyi derleyip hata var mı bak
    for (const n of names) results[n] = bd.set(n);
    return { ok: true, names, results, logs: (window.__shaderLogs || []) };
  })()`);
  console.log(JSON.stringify(out, null, 1).slice(0, 1200));
  app.quit();
});
