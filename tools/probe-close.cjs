/* Kapat düğmesi: pencere kapanınca 'Assignment to constant variable' hatası
   çıkıyor muydu? Sonucu dosyaya yazar (pencere kapanınca stdout kesilebilir). */
const { app, BrowserWindow } = require('electron');
const path = require('path'), os = require('os'), fs = require('fs');
const RAPOR = path.join(os.tmpdir(), 'probe-close-sonuc.txt');
fs.writeFileSync(RAPOR, '');
const log = (...a) => { const t = '[P] ' + a.join(' '); console.log(t); fs.appendFileSync(RAPOR, t + '\n'); };
let errors = 0;
process.on('uncaughtException', e => { errors++; log('HATA:', e.message); });
app.setPath('userData', path.join(os.tmpdir(), 'probe-close-' + Date.now()));
require(path.join(__dirname, '..', 'main.js'));
app.whenReady().then(async () => {
  await new Promise(r => setTimeout(r, 3500));
  const w = BrowserWindow.getAllWindows()[0];
  log('pencere:', !!w);
  const clicked = await w.webContents.executeJavaScript(
    "(function(){var b=document.getElementById('btnClose'); if(!b) return 'dugme-yok'; b.click(); return 'tiklandi';})()"
  ).catch(e => 'hata: ' + e.message);
  log('dugme:', clicked);
  await new Promise(r => setTimeout(r, 2000));
  log('SONUC kalan pencere:', BrowserWindow.getAllWindows().length, '| hata sayisi:', errors);
  app.exit(errors === 0 ? 0 : 2);
});
setTimeout(() => { log('ZAMAN ASIMI'); app.exit(3); }, 25000);
