/* Enter gerçekten gezinme başlatıyor mu? Gerçek klavye olayı gönder. */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const os = require('os');
app.setPath('userData', path.join(os.tmpdir(), 'adnan-probe-' + Date.now()));
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false, width: 1200, height: 800,
    webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), contextIsolation: true, sandbox: false, webviewTag: true } });
  await w.loadFile(path.join(__dirname, '..', 'ui', 'index.html'));
  await new Promise(r => setTimeout(r, 3000));
  // odakla, yaz, Enter
  w.webContents.focus();
  await w.webContents.executeJavaScript(`document.getElementById('omni').focus(); document.getElementById('omni').value = 'example.com';`);
  await new Promise(r => setTimeout(r, 300));
  w.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Return' });
  w.webContents.sendInputEvent({ type: 'char', keyCode: '\r' });
  w.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'Return' });
  await new Promise(r => setTimeout(r, 6000));
  const st = await w.webContents.executeJavaScript(`(() => ({
    omni: document.getElementById('omni').value,
    tab: document.querySelector('.tab.active .tab-title').textContent,
    src: document.querySelector('webview').getAttribute('src')
  }))()`);
  console.log('SONUÇ ' + JSON.stringify(st));
  app.quit();
});
