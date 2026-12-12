/* Animasyon gerçekten ilerliyor mu? İki an arasında merminin konumu değişiyor mu? */
const { app, BrowserWindow } = require('electron');
const path = require('path');
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: true, width: 900, height: 600, webPreferences: { offscreen: false } });
  await w.loadURL('data:text/html,<style>html,body{margin:0;overflow:hidden}canvas{display:block;width:100vw;height:100vh}</style><canvas id=c></canvas>');
  const src = require('fs').readFileSync(path.join(__dirname, '..', 'ui', 'backdrop.js'), 'utf8');
  const out = await w.webContents.executeJavaScript(`(function(){ ${src}
    const bd = window.createBackdrop(document.getElementById('c'));
    bd.set('bullet');
    const cv = document.getElementById('c');
    const snap = () => { const gl = cv.getContext('webgl'); const px = new Uint8Array(4); gl.readPixels(cv.width>>1, cv.height>>1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return px.join(','); };
    const a = snap();
    return new Promise(res => setTimeout(() => res({ ok: bd.ok, a, b: snap() }), 1500));
  })()`);
  console.log('ANIM ' + JSON.stringify(out));
  app.quit();
});
