/* Sekme oluşturma + gezinmeyi gerçek uygulamada ölçer. */
const { app, BrowserWindow } = require('electron');
const path = require('path');

app.whenReady().then(async () => {
  const w = new BrowserWindow({
    show: false, width: 1200, height: 800,
    webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), contextIsolation: true, sandbox: false, webviewTag: true }
  });
  const logs = [];
  w.webContents.on('console-message', (_e, l, m) => logs.push(m));
  await w.loadFile(path.join(__dirname, '..', 'ui', 'index.html'));
  await new Promise(r => setTimeout(r, 2500));
  const st = await w.webContents.executeJavaScript(`(() => {
    const wv = document.querySelector('webview');
    return {
      webview: document.querySelectorAll('webview').length,
      tabs: document.getElementById('tabs').children.length,
      src: wv ? wv.getAttribute('src') : null,
      hasCreateTab: typeof window.createTab
    };
  })()`);
  console.log('DURUM', JSON.stringify(st));
  // doğrudan createTab dene
  const t2 = await w.webContents.executeJavaScript(`(() => {
    try { const wv = document.createElement('webview'); wv.setAttribute('src','about:blank'); document.getElementById('views').appendChild(wv); return 'eklendi:' + document.querySelectorAll('webview').length; }
    catch (e) { return 'hata: ' + e.message; }
  })()`);
  console.log('ELLE', t2);
  console.log('KONSOL', logs.slice(-8).join(' || ').slice(0, 800));
  app.quit();
});
