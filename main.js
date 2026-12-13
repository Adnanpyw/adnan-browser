/* Adnan Browser — ana süreç.
   Sekmeler, adres çubuğu, reklam engelleyici, şifre kasası, indirmeler, geçmiş,
   uzantılar, çeviri, sistem ölçerleri ve lisans burada.
   Sekmeler <webview> etiketiyle ayrı süreçlerde çalışır. */
const {
  app, BrowserWindow, ipcMain, session, shell, Menu, clipboard, dialog
} = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const sysinfo = require('./tools/sysinfo.cjs');

const ROOT = __dirname;
const USER_DATA = app.getPath('userData');
const VAULT_FILE = path.join(USER_DATA, 'vault.json');
const BOOKMARKS_FILE = path.join(USER_DATA, 'bookmarks.json');
const SETTINGS_FILE = path.join(USER_DATA, 'settings.json');
const STATE_FILE = path.join(USER_DATA, 'window.json');
const DOWNLOADS_FILE = path.join(USER_DATA, 'downloads.json');
const HISTORY_FILE = path.join(USER_DATA, 'history.json');
const PROFILE_FILE = path.join(USER_DATA, 'profile.json');
const EXT_DIR = path.join(USER_DATA, 'extensions');

/* ---------------- basit depolama ---------------- */
function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}
function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
}

const settings = Object.assign(
  {
    theme: 'orange-flat',
    blockAds: true,
    homepage: 'https://www.google.com',
    search: 'google',
    translateTo: 'tr',
    keySound: false,
    chill: false,
    chillVolume: 0.25,
    performance: 'balanced',
    backdrop: 'flat',
    accent: '#e11d2e',
    bgColor: '#0d0e12',
    fgColor: '#e8eaf0',
    backdropQuality: 'normal',
    widgets: {},
    startup: 'newtab',
    confirmQuit: false,
    languages: ['tr']
  },
  readJson(SETTINGS_FILE, {})
);
const saveSettings = () => writeJson(SETTINGS_FILE, settings);

/* ---------------- şifre kasası ----------------
   Parolalar AES-256-GCM ile şifrelenir. Anahtar, kullanıcının ana parolasından
   PBKDF2-SHA256 (310.000 tur) ile türetilir; ana parola diskte tutulmaz. */
let vaultKey = null;

function deriveKey(password, salt) {
  return crypto.pbkdf2Sync(String(password), Buffer.from(salt, 'hex'), 310000, 32, 'sha256');
}
function encryptJson(obj, key) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()]);
  return { iv: iv.toString('hex'), tag: c.getAuthTag().toString('hex'), data: data.toString('hex') };
}
function decryptJson(box, key) {
  const d = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(box.iv, 'hex'));
  d.setAuthTag(Buffer.from(box.tag, 'hex'));
  return JSON.parse(Buffer.concat([d.update(Buffer.from(box.data, 'hex')), d.final()]).toString('utf8'));
}

function vaultExists() {
  return fs.existsSync(VAULT_FILE);
}
function vaultCreate(master) {
  const salt = crypto.randomBytes(16).toString('hex');
  vaultKey = deriveKey(master, salt);
  writeJson(VAULT_FILE, { salt, ...encryptJson({ items: [] }, vaultKey) });
  return true;
}
function vaultUnlock(master) {
  const box = readJson(VAULT_FILE, null);
  if (!box) return false;
  const key = deriveKey(master, box.salt);
  try {
    decryptJson(box, key);
    vaultKey = key;
    return true;
  } catch {
    return false;
  }
}
function vaultRead() {
  if (!vaultKey) throw new Error('kasa kilitli');
  const box = readJson(VAULT_FILE, null);
  return box ? decryptJson(box, vaultKey) : { items: [] };
}
function vaultWrite(obj) {
  if (!vaultKey) throw new Error('kasa kilitli');
  const box = readJson(VAULT_FILE, null);
  writeJson(VAULT_FILE, { salt: box.salt, ...encryptJson(obj, vaultKey) });
}

/* ---------------- reklam engelleyici ---------------- */
const AD_HOSTS = [
  'doubleclick.net', 'googlesyndication.com', 'googleadservices.com', 'google-analytics.com',
  'googletagmanager.com', 'googletagservices.com', 'adservice.google.com', 'amazon-adsystem.com',
  'adnxs.com', 'criteo.com', 'criteo.net', 'taboola.com', 'outbrain.com', 'scorecardresearch.com',
  'quantserve.com', 'zedo.com', 'pubmatic.com', 'rubiconproject.com', 'openx.net', 'adform.net',
  'smartadserver.com', 'advertising.com', 'yieldmo.com', 'moatads.com', 'chartbeat.com',
  'hotjar.com', 'facebook.net', 'connect.facebook.net', 'analytics.tiktok.com'
];
const AD_PATH = /(\/ads?\/|\/advert|\/banner|\/popunder|\/prebid|adsbygoogle|googleads|pagead)/i;

function isBlocked(url) {
  if (!settings.blockAds) return false;
  let host = '';
  let p = '';
  try {
    const u = new URL(url);
    host = u.hostname.toLowerCase();
    p = u.pathname;
  } catch {
    return false;
  }
  if (AD_HOSTS.some(h => host === h || host.endsWith('.' + h))) return true;
  if (AD_PATH.test(p)) return true;
  return false;
}

function installAdBlock(ses) {
  ses.webRequest.onBeforeRequest({ urls: ['*://*/*'] }, (details, cb) => {
    cb({ cancel: isBlocked(details.url) });
  });
}

/* ---------------- sistem ölçerleri ---------------- */
const monitor = sysinfo.createMonitor();

/* ---------------- indirmeler / geçmiş ---------------- */
const downloads = sysinfo.downloadStore(DOWNLOADS_FILE);
const history = sysinfo.historyStore(HISTORY_FILE);

/* ---------------- uzantılar ----------------
   Chrome eklentisi yüklemek README'de anlatılan sınırdır (imzalı değilse
   yüklenemez). Burada kendi "içerik betiği" eklentilerimiz var: kullanıcı
   site alan adı + JS yazar, o siteye girildiğinde betik çalışır. */
function extensionList() {
  fs.mkdirSync(EXT_DIR, { recursive: true });
  return fs.readdirSync(EXT_DIR).filter(f => f.endsWith('.json')).map(f => {
    const ext = readJson(path.join(EXT_DIR, f), null);
    return ext ? { id: f.replace(/\.json$/, ''), ...ext } : null;
  }).filter(Boolean);
}
function extensionSave(ext) {
  const id = ext.id || crypto.randomUUID();
  writeJson(path.join(EXT_DIR, id + '.json'), {
    name: String(ext.name || 'Adsız eklenti').slice(0, 60),
    match: String(ext.match || '').trim(),
    code: String(ext.code || ''),
    enabled: ext.enabled !== false
  });
  return id;
}
function extensionRemove(id) {
  try { fs.unlinkSync(path.join(EXT_DIR, id + '.json')); } catch { /* yok */ }
  return true;
}

/* ---------------- GPU / performans ---------------- */
function applyPerformance() {
  if (!win || win.isDestroyed()) return settings.performance;
  const mode = settings.performance;
  if (mode === 'ultra') {
    /* En yüksek kalite: donanım hızlandırma açık, sekme kısıtlaması yok. */
    win.webContents.setBackgroundThrottling(false);
  } else if (mode === 'max') {
    /* En yüksek hız: arka plan sekmeleri kısıtlansın. */
    win.webContents.setBackgroundThrottling(true);
  } else {
    win.webContents.setBackgroundThrottling(true);
  }
  return mode;
}

/* ---------------- pencere ---------------- */
let win = null;
let uiState = Object.assign({ w: 1280, h: 820, maximized: false }, readJson(STATE_FILE, {}) || {});
uiState.x = null;
uiState.y = null;

const APP_VERSION = app.getVersion();
const LICENSE_ID = crypto.createHash('sha256')
  .update(USER_DATA + '|adnan-browser')
  .digest('hex')
  .slice(0, 12)
  .toUpperCase();

function createWindow(opts = {}) {
  const extra = !!opts.extra;
  let w = new BrowserWindow({
    width: uiState.w,
    height: uiState.h,
    minWidth: 640,
    minHeight: 460,
    show: false,
    backgroundColor: settings.theme === 'red' ? '#ffffff' : '#0d0e12',
    /* Çerçevesiz pencere + arayüzdeki `-webkit-app-region: drag`.
       Dikkat: başlık çubuğunu kaplayan bir çocuk öğeye `no-drag`
       verilirse pencere hiç sürüklenemez (bkz. tools/drag-test.ps1). */
    frame: false,
    webPreferences: {
      preload: path.join(ROOT, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: true,
      sandbox: false
    }
  });
  if (!extra) win = w;
  if (!extra && uiState.maximized) w.maximize();
  w.once('ready-to-show', () => {
    w.show();
    applyPerformance();
  });
  w.loadFile(path.join(ROOT, 'ui', 'index.html'));

  const remember = () => {
    if (extra || !w || w.isDestroyed() || w.isMinimized()) return;
    uiState.maximized = w.isMaximized();
    if (!uiState.maximized) {
      const b = w.getBounds();
      if (b.width > 300 && b.height > 200) Object.assign(uiState, { w: b.width, h: b.height });
    }
    writeJson(STATE_FILE, uiState);
  };
  w.on('resize', remember);
  w.on('move', remember);
  /* Kapanışta `w` boşaltılır; bu yüzden `let` (const ataması çalışma anında
     "Assignment to constant variable" hatası veriyordu). */
  w.on('closed', () => { w = null; });

  /* <webview> de köprüyü görsün: yeni sekme sayfası (newtab.html) sistem
     değerlerini AB.sys üzerinden okur, aksi hâlde panel "—" kalıyordu. */
  w.webContents.on('will-attach-webview', (_e, webPreferences) => {
    webPreferences.preload = path.join(ROOT, 'preload.js');
    webPreferences.contextIsolation = true;
    webPreferences.nodeIntegration = false;
    webPreferences.sandbox = false;
  });

  w.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) w.webContents.send('open-tab', url);
    else if (url && url !== 'about:blank') shell.openExternal(url);
    return { action: 'deny' };
  });
}

/* Her <webview> açıldığında kurulum: reklam engeli, yeni pencere, indirme. */
function attachWebview(wc) {
  installAdBlock(session.fromPartition(wc.session.partition || 'persist:main'));

  wc.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) {
      if (win) win.webContents.send('open-tab', url);
      return { action: 'deny' };
    }
    return { action: 'deny' };
  });

  wc.on('will-navigate', (_e, url) => {
    history.add({ url, title: url });
  });
  wc.on('did-navigate', (_e, url) => {
    history.add({ url, title: url });
    const exts = extensionList().filter(x => x.enabled && x.match);
    if (exts.length) {
      const code = exts
        .filter(x => url.toLowerCase().includes(String(x.match).toLowerCase()))
        .map(x => 'try{' + x.code + '}catch(e){console.warn("eklenti:",e)}')
        .join('\n');
      if (code) wc.executeJavaScript(code).catch(() => {});
    }
  });

  wc.session.on('will-download', (_e, item) => {
    const rec = {
      id: crypto.randomUUID(),
      name: item.getFilename(),
      url: item.getURL(),
      path: '',
      total: item.getTotalBytes(),
      got: 0,
      state: 'started',
      at: Date.now()
    };
    downloads.add(rec);
    item.on('updated', (_ev, state) => {
      rec.got = item.getReceivedBytes();
      rec.total = item.getTotalBytes() || rec.total;
      rec.state = state === 'progressing' ? 'started' : state;
      if (win) win.webContents.send('dl-progress', rec);
    });
    item.once('done', (_ev, state) => {
      rec.state = state;
      rec.path = item.getSavePath ? item.getSavePath() : '';
      writeJson(DOWNLOADS_FILE, downloads.list());
      if (win) win.webContents.send('dl-progress', rec);
    });
  });
}

app.on('web-contents-created', (_e, wc) => {
  if (wc.getType() === 'webview') attachWebview(wc);
});

/* ---------------- GPU bilgisi ---------------- */
function gpuInfo() {
  const info = app.getGPUFeatureStatus ? app.getGPUFeatureStatus() : {};
  const enabled = Object.values(info).filter(v => String(v).startsWith('enabled')).length;
  return {
    status: info,
    enabled,
    hardware: enabled > 0,
    name: sysinfo.detectGpuName()
  };
}

/* İzinler: yaygın olanlara izin, gerisi reddedilir. */
function hardenPermissions() {
  session.defaultSession.setPermissionRequestHandler((wc, permission, cb) => {
    const ok = ['fullscreen', 'clipboard-sanitized-write', 'media', 'notifications'].includes(permission);
    cb(ok);
  });
  installAdBlock(session.defaultSession);
}

/* ---------------- IPC ---------------- */
ipcMain.handle('settings:get', () => settings);
ipcMain.handle('settings:set', (_e, patch) => {
  Object.assign(settings, patch || {});
  saveSettings();
  if (patch && 'performance' in patch) applyPerformance();
  return settings;
});

ipcMain.handle('bookmarks:get', () => readJson(BOOKMARKS_FILE, []));
ipcMain.handle('bookmarks:set', (_e, list) => {
  writeJson(BOOKMARKS_FILE, Array.isArray(list) ? list : []);
  return true;
});

ipcMain.handle('vault:status', () => ({ exists: vaultExists(), unlocked: !!vaultKey }));
ipcMain.handle('vault:create', (_e, master) => {
  if (String(master || '').length < 6) throw new Error('Ana parola en az 6 karakter olmalı');
  if (vaultExists()) throw new Error('Kasa zaten var');
  return vaultCreate(master);
});
ipcMain.handle('vault:unlock', (_e, master) => vaultUnlock(master));
ipcMain.handle('vault:lock', () => { vaultKey = null; return true; });
ipcMain.handle('vault:list', () => vaultRead().items.map(({ password, ...rest }) => rest));
ipcMain.handle('vault:reveal', (_e, id) => {
  const it = vaultRead().items.find(x => x.id === id);
  return it ? it.password : '';
});
ipcMain.handle('vault:add', (_e, entry) => {
  const v = vaultRead();
  const item = {
    id: crypto.randomUUID(),
    site: String(entry.site || '').trim(),
    user: String(entry.user || '').trim(),
    password: String(entry.password || ''),
    note: String(entry.note || ''),
    at: Date.now()
  };
  if (!item.site || !item.password) throw new Error('Site ve şifre gerekli');
  v.items.push(item);
  vaultWrite(v);
  return true;
});
ipcMain.handle('vault:remove', (_e, id) => {
  const v = vaultRead();
  v.items = v.items.filter(x => x.id !== id);
  vaultWrite(v);
  return true;
});

/* Profil: ad + e-posta (cihazda, şifresiz - parola değil, kimlik bilgisi) */
ipcMain.handle('profile:get', () => readJson(PROFILE_FILE, { name: '', email: '' }));
ipcMain.handle('profile:set', (_e, p) => {
  const cur = readJson(PROFILE_FILE, {});
  const next = {
    name: String((p && p.name) || cur.name || '').slice(0, 60),
    email: String((p && p.email) || cur.email || '').slice(0, 120),
    at: Date.now()
  };
  writeJson(PROFILE_FILE, next);
  return next;
});

/* Geçmiş */
ipcMain.handle('history:list', (_e, q) => history.search(q));
ipcMain.handle('history:add', (_e, e) => history.add(e));
ipcMain.handle('history:remove', (_e, at) => history.remove(at));
ipcMain.handle('history:clear', () => history.clear());

/* İndirilenler */
ipcMain.handle('downloads:list', () => downloads.list());
ipcMain.handle('downloads:remove', (_e, id) => downloads.remove(id));
ipcMain.handle('downloads:clear', () => downloads.clear());
ipcMain.handle('downloads:open', (_e, p) => {
  if (p && fs.existsSync(p)) shell.openPath(p);
  return true;
});
ipcMain.handle('downloads:folder', () => {
  const dir = app.getPath('downloads');
  shell.openPath(dir);
  return dir;
});

/* Uzantılar */
ipcMain.handle('ext:list', () => extensionList());
ipcMain.handle('ext:save', (_e, ext) => extensionSave(ext || {}));
ipcMain.handle('ext:remove', (_e, id) => extensionRemove(id));

/* Çeviri: Google'ın herkese açık gtx ucu (anahtar istemez) */
ipcMain.handle('translate', async (_e, { text, to }) => {
  const q = String(text || '').slice(0, 4000);
  const target = String(to || settings.translateTo || 'tr');
  if (!q.trim()) return { ok: false, error: 'boş metin' };
  const url =
    'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=' +
    encodeURIComponent(target) + '&dt=t&q=' + encodeURIComponent(q);
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 AdnanBrowser' } });
    if (!r.ok) return { ok: false, error: 'HTTP ' + r.status };
    const j = await r.json();
    const out = (j[0] || []).map(x => x[0]).join('');
    return { ok: true, text: out, from: j[2] || 'auto', to: target };
  } catch (err) {
    return { ok: false, error: String(err.message || err) };
  }
});

/* Sistem ölçerleri */
ipcMain.handle('sys:sample', () => monitor.sample());
ipcMain.handle('sys:gpu', () => gpuInfo());

/* Lisans / sertifika bilgisi */
ipcMain.handle('about:info', () => ({
  app: 'Adnan Browser',
  version: APP_VERSION,
  licenseId: LICENSE_ID,
  electron: process.versions.electron,
  chrome: process.versions.chrome,
  node: process.versions.node,
  platform: process.platform,
  arch: process.arch,
  userData: USER_DATA,
  licenses: [
    { name: 'Adnan Browser', license: 'MIT', holder: 'Adnanpyw', note: 'Bu uygulamanın kendi kodu' },
    { name: 'Electron', license: 'MIT', holder: 'OpenJS Foundation', note: 'Chromium gömülü çalışma ortamı' },
    { name: 'Chromium', license: 'BSD-3-Clause ve ek lisanslar', holder: 'The Chromium Authors', note: 'Tarayıcı motoru' },
    { name: 'Node.js', license: 'MIT', holder: 'OpenJS Foundation', note: 'Ana süreç çalışma ortamı' },
    { name: 'electron-builder', license: 'MIT', holder: 'electron-userland', note: 'Yalnızca paketleme' }
  ]
}));

/* Yeni sekme sayfasındaki arama çubuğu.
   newtab.html bir webview içinde çalışır; oradan `ipcRenderer.invoke` ile
   ana sürece ulaşmak güvenilir değil (GUEST_VIEW_MANAGER_CALL). Bu yüzden
   webview kendi penceresine mesaj gönderir, pencere de arayüze iletir. */
ipcMain.on('ab-navigate', (e, text) => {
  const raw = String(text || '').trim();
  if (!raw) return;
  let target = null;
  try {
    if (e.sender.hostWebContents) target = BrowserWindow.fromWebContents(e.sender.hostWebContents);
  } catch { target = null; }
  if (!target) target = BrowserWindow.getFocusedWindow() || BrowserWindow.getAllWindows()[0];
  if (!target || target.isDestroyed()) return;
  target.webContents.send('navigate-to', raw);
});

ipcMain.handle('app:open-external', (_e, url) => { shell.openExternal(url); return true; });
ipcMain.handle('app:copy', (_e, text) => { clipboard.writeText(String(text || '')); return true; });
ipcMain.handle('app:quit', () => { app.quit(); return true; });
/* Yeni pencere: aynı arayüz, ayrı süreç */
ipcMain.handle('app:new-window', () => { createWindow({ extra: true }); return true; });
/* Hangi pencereden geliyorsa o pencere: ikinci pencerede de düğmeler doğru çalışsın */
const from = e => (e && e.sender ? BrowserWindow.fromWebContents(e.sender) : win);
ipcMain.handle('win:minimize', e => { const w = from(e); if (w) w.minimize(); return true; });
ipcMain.handle('win:maximize', e => {
  const w = from(e);
  if (!w) return false;
  if (w.isMaximized()) w.unmaximize();
  else w.maximize();
  return w.isMaximized();
});
ipcMain.handle('win:close', e => { const w = from(e); if (w) w.close(); return true; });

/* ---------------- uygulama ---------------- */
app.whenReady().then(() => {
  hardenPermissions();
  Menu.setApplicationMenu(null);
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

/* Test için dışa aktarım (npm test) */
module.exports = {
  isBlocked, deriveKey, encryptJson, decryptJson, AD_HOSTS, extensionList, gpuInfo
};
