/* u_time gerçekten ilerliyor mu? İki zaman damgasında sahneyi PNG'ye al ve karşılaştır. */
const { app, BrowserWindow } = require('electron');
const path = require('path'), fs = require('fs');
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false, width: 800, height: 500 });
  await w.loadURL('data:text/html,<style>html,body{margin:0;overflow:hidden}canvas{display:block;width:100vw;height:100vh}</style><canvas id=c></canvas>');
  const src = fs.readFileSync(path.join(__dirname, '..', 'ui', 'backdrop.js'), 'utf8');
  await w.webContents.executeJavaScript(`(function(){ ${src}
    window.__bd = window.createBackdrop(document.getElementById('c'));
    window.__bd.set('bullet'); return 1; })()`);
  await new Promise(r => setTimeout(r, 1200));
  const p1 = (await w.webContents.capturePage()).toPNG();
  await new Promise(r => setTimeout(r, 2500));
  const p2 = (await w.webContents.capturePage()).toPNG();
  const same = p1.equals(p2);
  fs.writeFileSync(path.join(process.env.TEMP, 'anim1.png'), p1);
  fs.writeFileSync(path.join(process.env.TEMP, 'anim2.png'), p2);
  console.log('ANIM degisti=' + !same + ' boyut1=' + p1.length + ' boyut2=' + p2.length);
  app.quit();
});
