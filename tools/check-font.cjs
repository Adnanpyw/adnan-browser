/* Çalışan uygulamada yazı tipinin gerçekten Roboto olup olmadığını ölçer.
   node_modules/electron/dist/electron.exe tools/check-font.cjs */
const { app, BrowserWindow } = require('electron');
const path = require('path');

app.whenReady().then(async () => {
  const w = new BrowserWindow({
    width: 1000,
    height: 700,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: true,
      sandbox: false
    }
  });
  await w.loadFile(path.join(__dirname, '..', 'ui', 'index.html'));

  const probe = `
    (async () => {
      await document.fonts.ready;
      const out = {};
      out.family = getComputedStyle(document.body).fontFamily;
      out.robotoCheck = document.fonts.check('16px Roboto');
      out.faceStatus = [...document.fonts].map(f => f.family + ' ' + f.weight + ' ' + f.status);

      function measure(font) {
        const d = document.createElement('div');
        d.style.cssText = 'position:fixed;left:0;top:0;white-space:nowrap;font-size:32px;font-family:' + font;
        d.textContent = 'Adnan Browser 12345';
        document.body.appendChild(d);
        const w = Math.round(d.getBoundingClientRect().width * 100) / 100;
        d.remove();
        return w;
      }
      out.widthRoboto = measure('Roboto');
      out.widthSerif = measure('serif');
      out.widthMonospace = measure('monospace');
      // gerçek arayüzdeki bir başlığın çizilmiş genişliği
      const h1 = document.querySelector('.startpage h1');
      out.h1Width = h1 ? Math.round(h1.getBoundingClientRect().width) : null;
      out.h1Family = h1 ? getComputedStyle(h1).fontFamily : null;
      return out;
    })()
  `;
  const r = await w.webContents.executeJavaScript(probe);
  console.log(JSON.stringify(r, null, 2));
  app.quit();
});
