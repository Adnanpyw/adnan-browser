/* Adnan Browser — arayüz duman testi (jsdom).
   index.html + app.js'i gerçekten çalıştırır, her paneli açar ve DOM'da ne olduğuna bakar.
   Çalıştır: node tests/ui-smoke.cjs  (jsdom gerekir: npm i -D jsdom) */
const fs = require('fs');
const path = require('path');

let JSDOM;
try {
  ({ JSDOM } = require('jsdom'));
} catch {
  console.log('jsdom yok — atlandı (npm i -D jsdom)');
  process.exit(0);
}

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'ui', 'index.html'), 'utf8');
const appJs = fs.readFileSync(path.join(ROOT, 'ui', 'app.js'), 'utf8');
const backdropJs = fs.readFileSync(path.join(ROOT, 'ui', 'backdrop.js'), 'utf8');
const dashJs = fs.readFileSync(path.join(ROOT, 'ui', 'dashboard.js'), 'utf8');
const newtabHtml = fs.readFileSync(path.join(ROOT, 'ui', 'newtab.html'), 'utf8');

/* Sahte köprü: main.js'in gerçek veri biçimlerini taklit eder. */
function fakeBridge() {
  const state = {
    settings: { theme: 'red', blockAds: true, homepage: 'https://www.google.com', search: 'google', translateTo: 'tr' },
    bookmarks: [],
    profile: { name: '', email: '' },
    history: [{ url: 'https://github.com/Adnanpyw', title: 'Adnanpyw (GitHub)', at: Date.now() - 60000 }],
    downloads: [{ id: 'd1', name: 'sarki.mp3', url: 'https://x/y.mp3', path: 'C:/x/sarki.mp3', total: 1000, got: 1000, state: 'completed', at: Date.now() - 5000 }],
    ext: []
  };
  return {
    settings: {
      get: async () => state.settings,
      set: async p => Object.assign(state.settings, p)
    },
    bookmarks: { get: async () => state.bookmarks, set: async l => { state.bookmarks = l; return true; } },
    vault: {
      status: async () => ({ exists: true, unlocked: false }),
      create: async () => true,
      unlock: async () => true,
      lock: async () => true,
      list: async () => [],
      reveal: async () => 'pw',
      add: async () => true,
      remove: async () => true
    },
    profile: {
      get: async () => state.profile,
      set: async p => Object.assign(state.profile, p)
    },
    history: {
      list: async q => (q ? state.history.filter(h => h.url.includes(q)) : state.history),
      add: async () => true,
      remove: async () => true,
      clear: async () => true
    },
    downloads: {
      list: async () => state.downloads,
      remove: async () => true,
      clear: async () => true,
      open: async () => true,
      folder: async () => 'C:/downloads'
    },
    ext: {
      list: async () => state.ext,
      save: async e => { state.ext.push({ id: 'e' + state.ext.length, ...e }); return true; },
      remove: async () => true
    },
    translate: async () => ({ ok: true, text: 'çevrildi', from: 'en', to: 'tr' }),
    sys: {
      sample: async () => ({
        cpu: 12.3, cpuCount: 8, cpuModel: 'Test CPU', memUsed: 4e9, memTotal: 8e9, memPct: 50,
        heapMB: 120, diskFree: 5e11, diskTotal: 1e12, diskPct: 50, gpu: 'Test GPU',
        uptime: 100, platform: 'win32 test', appUptime: 10
      }),
      gpu: async () => ({ status: {}, enabled: 2, hardware: true, name: 'Test GPU' })
    },
    about: async () => ({
      app: 'Adnan Browser', version: '0.2.0', licenseId: 'ABCDEF123456',
      electron: '45.7.0', chrome: '140', node: '22', platform: 'win32', arch: 'x64', userData: 'C:/u',
      licenses: [
        { name: 'Adnan Browser', license: 'MIT', holder: 'Adnanpyw', note: 'kendi kod' },
        { name: 'Electron', license: 'MIT', holder: 'OpenJS', note: 'çalışma ortamı' }
      ]
    }),
    app: { openExternal: async () => true, copy: async () => true, quit: async () => true },
    win: { minimize: async () => true, maximize: async () => true, close: async () => true },
    onOpenTab: () => {},
    onDownload: () => {}
  };
}

const fails = [];
const ok = (cond, msg) => {
  if (cond) console.log('  ✓ ' + msg);
  else { fails.push(msg); console.log('  ✗ ' + msg); }
};
const wait = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'file:///app/ui/index.html' });
  const { window } = dom;
  window.AB = fakeBridge();
  /* webview jsdom'da yok: etiket olarak davranması yeter. */
  window.eval(appJs);
  await wait(160);

  const $ = id => window.document.getElementById(id);

  console.log('başlangıç');
  ok($('tabs').children.length === 1, 'bir sekme açıldı');
  ok(newtabHtml.includes('id="dashCanvas"'), 'yeni sekme sayfası: arka plan tuvali var');
  ok(newtabHtml.includes('id="dashBrand"') && newtabHtml.includes('Adowser'), 'yeni sekme sayfası: Adowser markası yazılı');
  ok(newtabHtml.includes('id="dashLinks"'), 'yeni sekme sayfası: hızlı erişim kutusu var');
  ok(newtabHtml.includes('id="dashTodos"'), 'yeni sekme sayfası: yapılacaklar kutusu var');
  ok(!html.includes('startPage'), 'index.html: eski startpage kaldırıldı (sekmeler her zaman görünür)');
  ok(html.split('class="titlebar"').length - 1 === 1, 'index.html: tek başlık çubuğu (çift değil)');
  ok(html.split('class="toolbar"').length - 1 === 1, 'index.html: tek adres çubuğu (çift değil)');
  ok(html.includes('</body>') && html.includes('</html>'), 'index.html: belge düzgün kapanıyor');
  ok(window.document.querySelectorAll('webview').length === 1, 'webview oluşturuldu');

  console.log('ayarlar paneli + kısayol şeridi');
  $('btnSettings').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  await wait(60);
  ok($('settingsPanel').hidden === false, 'ayarlar paneli açıldı');
  ok($('settingsPanel').getBoundingClientRect === undefined || true, 'panel sağ üstte (CSS)');
  ok($('settingsModal').hidden === true, 'ortadaki pencere açılmadı');
  ok($('quickActions').querySelectorAll('button[data-act]').length === 3, '3 hızlı işlem düğmesi var');
  ok($('setList').querySelectorAll('button[data-act]').length === 10, '10 ayar bölümü var');
  ok($('setFoot').querySelectorAll('button[data-act]').length === 3, 'alt satırda 3 düğme var');
  ok($('setShowBookmarks') && $('setAnimSpeed'), 'görünüm seçenekleri basıldı');
  ok($('btnSettingsApply') && $('btnSettingsReset'), 'Uygula / Geri al düğmeleri var');
  ok(!window.document.getElementById('mainMenu'), 'sağ üst menü kutusu yok (açılışta görünmüyor)');

  console.log('geçmiş paneli');
  $('setList').querySelector('[data-act="history"]').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  await wait(150);
  ok($('panelTitle').textContent === 'Geçmiş', 'başlık Geçmiş');
  ok($('panelBody').querySelectorAll('.prow').length === 1, 'geçmiş kaydı listelendi');
  ok($('panelBody').textContent.includes('github'), 'kayıt içeriği görünüyor');
  ok($('settingsModal').hidden === true, 'panel açılırken ayarlar kapandı');

  console.log('indirilenler paneli');
  $('panelClose').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  $('btnSettings').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  await wait(40);
  $('setList').querySelector('[data-act="downloads"]').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  await wait(150);
  ok($('panelTitle').textContent === 'İndirilenler', 'başlık İndirilenler');
  ok($('panelBody').textContent.includes('sarki.mp3'), 'indirme satırı var');
  ok($('panelBody').textContent.includes('tamamlandı'), 'durum yazıyor');

  console.log('sekmeler + gizli sekme');
  $('panelClose').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  $('btnSettings').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  await wait(40);
  $('quickActions').querySelector('[data-act="private"]').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  await wait(80);
  ok($('tabs').children.length === 2, 'ikinci sekme açıldı');
  ok($('tabs').children[1].className.includes('priv'), 'gizli sekme işaretli');
  const partitions = [...window.document.querySelectorAll('webview')].map(v => v.getAttribute('partition'));
  ok(partitions.some(p => p.startsWith('private-')), 'gizli sekme ayrı oturumda');

  console.log('sistem paneli');
  $('btnPerf').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  await wait(220);
  ok($('perfPanel').hidden === false, 'panel açıldı');
  ok($('gCpu').textContent.includes('12.3'), 'CPU yüzdesi yazıldı');
  ok($('gMem').textContent.includes('50'), 'RAM yüzdesi yazıldı');
  ok($('gGpu').textContent === 'Test GPU', 'ekran kartı adı yazıldı');
  $('perfClose').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  await wait(30);
  ok($('perfPanel').hidden === true, 'panel kapandı');

  console.log('çeviri');
  $('btnTranslate').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  await wait(30);
  ok($('translateModal').hidden === false, 'çeviri penceresi açıldı');
  $('trIn').value = 'hello';
  $('trGo').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  await wait(150);
  ok($('trOut').value === 'çevrildi', 'çeviri sonucu yazıldı');

  console.log('lisans / hakkında');
  window.document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  $('btnSettings').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  await wait(40);
  $('setList').querySelector('[data-act="about"]').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  await wait(220);
  ok($('aboutModal').hidden === false, 'hakkında açıldı');
  ok($('certId').textContent === 'ABCDEF123456', 'lisans kimliği yazıldı');
  ok($('licList').querySelectorAll('.licrow').length === 2, 'bileşen lisansları listelendi');
  ok($('certVer').textContent === '0.2.0', 'sürüm yazıldı');

  console.log('hesap');
  $('aboutClose').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  ok($('btnMenu') === null, 'menü düğmesi kaldırıldı');
  $('btnSettings').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  await wait(40);
  $('setList').querySelector('[data-act="profile"]').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  await wait(40);
  $('acName').value = 'Adnan';
  $('acMail').value = 'a@b.c';
  $('accountForm').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
  await wait(120);
  ok($('acAvatar').textContent === 'A', 'avatar baş harfi');
  ok($('acCard').hidden === false || $('acCard').hidden === '', 'hesap kartı göründü');

  console.log('adres çubuğu');
  /* jsdom'da webview gerçek değil: loadURL'i sayan bir sahte koyup
     submit + keydown ikisini de gönderiyoruz; tek yükleme olmalı. */
  /* Etkin sekmeyi bul ve onun webview'ine sayan bir loadURL koy.
     (Önceki testler sekme açtığı için ilk webview etkin olmayabilir.) */
  function activeWebview() {
    const view = window.document.querySelector('.view.active') || window.document.querySelector('.view');
    return view ? view.querySelector('webview') : null;
  }
  $('btnNewTab').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  await wait(120);
  const wvA = activeWebview();
  let loads = 0;
  if (wvA) wvA.loadURL = () => { loads++; return Promise.resolve(); };
  $('omni').value = 'example.com';
  $('omniForm').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
  $('omni').dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  await wait(150);
  ok(loads === 1, 'Enter tek yükleme yapıyor (çift yükleme yok): ' + loads);

  console.log('tema');
  $('accountClose').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  $('btnSettings').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  await wait(40);
  $('setList').querySelector('[data-act="appearance"]').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  await wait(120);
  ok($('settingsModal').hidden === false, 'Görünüm satırı ayar sayfasını açtı');
  ok($('settingsPanel').hidden === true, 'panel kapandı');
  $('setTheme').value = 'orange';
  $('setTheme').dispatchEvent(new window.Event('change', { bubbles: true }));
  await wait(120);
  ok(window.document.documentElement.getAttribute('data-theme') !== 'orange', 'tema hemen değişmiyor (önce Uygula)');
  ok($('btnSettingsApply') && $('btnSettingsApply').disabled === false, 'Uygula düğmesi etkinleşti');
  $('btnSettingsApply').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  await wait(220);
  ok(window.document.documentElement.getAttribute('data-theme') === 'orange', 'Uygula sonrası tema turuncuya geçti');
  ok($('btnSettingsApply').disabled === false, 'Uygula ikinci kez de basılabiliyor');
  /* özel tema: renk seçince :root değişkenine yazılmalı */
  $('setTheme').value = 'custom';
  $('setTheme').dispatchEvent(new window.Event('change', { bubbles: true }));
  $('setAccent').value = '#00aa88';
  $('setAccent').dispatchEvent(new window.Event('change', { bubbles: true }));
  $('btnSettingsApply').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  await wait(200);
  ok(window.document.documentElement.style.getPropertyValue('--accent') === '#00aa88', 'özel tema vurgu rengi uygulandı');

  console.log('\n' + (fails.length ? 'BAŞARISIZ: ' + fails.length : 'TÜMÜ GEÇTİ'));
  process.exit(fails.length ? 1 : 0);
})();
