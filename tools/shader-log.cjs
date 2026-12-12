const { app, BrowserWindow } = require('electron');
const fs = require('fs'), path = require('path');
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false, width: 600, height: 400 });
  await w.loadURL('data:text/html,<canvas id=c></canvas>');
  const src = fs.readFileSync(path.join(__dirname, '..', 'ui', 'backdrop.js'), 'utf8');
  w.webContents.on('console-message', (_e, lvl, msg) => { if (/shader/i.test(msg)) console.log('LOG:', msg.slice(0, 900)); });
  await w.webContents.executeJavaScript(`(function(){ ${src}
    const cv = document.getElementById('c');
    const bd = window.createBackdrop(cv);
    bd.set('bullet');
    return 1; })()`);
  await new Promise(r => setTimeout(r, 800));
  app.quit();
});
