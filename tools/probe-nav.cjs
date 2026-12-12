/* Gerçek uygulamada gezinmeyi ölçer: webview'de loadURL çağrısı ve did-navigate olayı.
   Çalıştır: npx electron tools/probe-nav.cjs */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

app.whenReady().then(async () => {
  const w = new BrowserWindow({
    show: false, width: 1200, height: 800,
    webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), contextIsolation: true, sandbox: false, webviewTag: true, nodeIntegration: false }
  });
  const logs = [];
  w.webContents.on('console-message', (_e, l, m) => logs.push(m));
  await w.loadFile(path.join(__dirname, '..', 'ui', 'index.html'));
  await new Promise(r => setTimeout(r, 2500));

  const before = await w.webContents.executeJavaScript(`(() => {
    const wv = document.querySelector('webview');
    return { count: document.querySelectorAll('webview').length, src: wv && wv.getAttribute('src'), views: document.querySelectorAll('.view').length };
  })()`);
  console.log('BAŞLANGIÇ', JSON.stringify(before));

  // adres çubuğuna yaz ve formu gönder
  await w.webContents.executeJavaScript(`(() => {
    const o = document.getElementById('omni');
    o.value = 'example.com';
    document.getElementById('omniForm').dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    return o.value;
  })()`);
  await new Promise(r => setTimeout(r, 5000));

  const after = await w.webContents.executeJavaScript(`(() => {
    const wv = document.querySelector('webview');
    const t = document.querySelector('.tab.active .tab-title');
    return { src: wv && wv.getAttribute('src'), url: wv && wv.getURL && (()=>{try{return wv.getURL()}catch{return 'hata'}})(), tabTitle: t && t.textContent, omni: document.getElementById('omni').value };
  })()`);
  console.log('SONRA', JSON.stringify(after));
  console.log('KONSOL', logs.slice(-6).join(' | ').slice(0, 500));
  app.quit();
});
