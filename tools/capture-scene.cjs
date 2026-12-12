/* Tek bir arka plan sahnesini GPU'lu pencerede çizip PNG olarak kaydeder.
   Çalıştır: npx electron tools/capture-scene.cjs bullet 3.0 */
const { app, BrowserWindow } = require('electron');
const fs = require('fs'), path = require('path');
const scene = process.argv[2] || 'bullet';
const at = Number(process.argv[3] || 2);
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false, width: 1280, height: 720, webPreferences: { offscreen: false } });
  await w.loadURL('data:text/html,<style>html,body{margin:0;overflow:hidden;background:%230d0e12}canvas{display:block;width:100vw;height:100vh}</style><canvas id=c></canvas>');
  const src = fs.readFileSync(path.join(__dirname, '..', 'ui', 'backdrop.js'), 'utf8');
  await w.webContents.executeJavaScript(`(function(){ ${src}
    const bd = window.createBackdrop(document.getElementById('c'));
    bd.quality('normal');
    bd.set('${scene}');
    return bd.ok; })()`);
  await new Promise(r => setTimeout(r, at * 1000));
  const img = await w.webContents.capturePage();
  const out = path.join(process.env.TEMP || '.', 'sahne-' + scene + '.png');
  fs.writeFileSync(out, img.toPNG());
  console.log('kaydedildi: ' + out + ' (' + img.getSize().width + 'x' + img.getSize().height + ')');
  app.quit();
});
