/* Adnan Browser — ana süreç.
   Sekmeler, yer çubuğu, reklam engelleyici, şifre kasası ve indirme yönetimi burada.
   Arayüz: ui/ (index.html). Sekmeler <webview> etiketiyle, ayrı süreçlerde çalışır. */
const { app, BrowserWindow, ipcMain, session, shell, Menu, clipboard } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const ROOT = __dirname;
const USER_DATA = app.getPath('userData');
const VAULT_FILE = path.join(USER_DATA, 'vault.json');
const BOOKMARKS_FILE = path.join(USER_DATA, 'bookmarks.json');
const SETTINGS_FILE = path.join(USER_DATA, 'settings.json');
const STATE_FILE = path.join(USER_DATA, 'window.json');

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
  { theme: 'red', blockAds: true, homepage: 'https://www.google.com', search: 'google' },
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
  ses.webRequest.onBeforeRequest((details, cb) => {
    cb({ cancel: isBlocked(details.url) });
  });
}

/* ---------------- pencere ---------------- */
let win = null;
/* Pencere konumu/boyutu son kapanıştaki gibi açılsın. */
/* Yalnızca boyut saklanır. Konum saklanmıyor: pencere küçültülmüşken
   Windows -32000,-32000 bildiriyor ve uygulama ekran dışında açılıyordu. */
let uiState = Object.assign({ w: 1280, h: 820, maximized: false }, readJson(STATE_FILE, {}) || {});
uiState.x = null;
uiState.y = null;

function createWindow() {
  win = new BrowserWindow({
    width: uiState.w,
    height: uiState.h,
    x: uiState.x == null ? undefined : uiState.x,
    y: uiState.y == null ? undefined : uiState.y,
    minWidth: 640,
    minHeight: 460,
    show: false,
    backgroundColor: settings.theme === 'orange' ? '#0b0a09' : '#ffffff',
    /* `frame: false` Windows'ta pencereyi "sürüklenemez" işaretliyordu;
       arayüzdeki `-webkit-app-region: drag` bunu düzeltmiyordu.
       Gizli başlık çubuğu: pencere normal sürüklenir, butonlar bizim arayüzde kalır. */
    frame: false,
    webPreferences: {
      preload: path.join(ROOT, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: true,
      sandbox: false
    }
  });
  if (uiState.maximized) win.maximize();
  win.once('ready-to-show', () => win.show());
  win.loadFile(path.join(ROOT, 'ui', 'index.html'));

  const remember = () => {
    if (!win || win.isDestroyed() || win.isMinimized()) return;
    uiState.maximized = win.isMaximized();
    if (!uiState.maximized) {
      const b = win.getBounds();
      if (b.width > 300 && b.height > 200) Object.assign(uiState, { w: b.width, h: b.height });
    }
    writeJson(STATE_FILE, uiState);
  };
  win.on('resize', remember);
  win.on('move', remember);
  win.on('closed', () => { win = null; });

  /* Yeni pencere isteklerini kendi sekmemizde aç */
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) win.webContents.send('open-tab', url);
    else if (url && url !== 'about:blank') shell.openExternal(url);
    return { action: 'deny' };
  });
}

/* İzinler: yalnızca yaygın olanlara izin, gerisi sorulmadan reddedilir. */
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

ipcMain.handle('app:open-external', (_e, url) => { shell.openExternal(url); return true; });
ipcMain.handle('app:copy', (_e, text) => { clipboard.writeText(String(text || '')); return true; });
ipcMain.handle('app:quit', () => { app.quit(); return true; });
ipcMain.handle('win:minimize', () => { win && win.minimize(); return true; });
ipcMain.handle('win:maximize', () => {
  if (!win) return false;
  if (win.isMaximized()) win.unmaximize();
  else win.maximize();
  return win.isMaximized();
});
ipcMain.handle('win:close', () => { win && win.close(); return true; });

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
module.exports = { isBlocked, deriveKey, encryptJson, decryptJson, AD_HOSTS };
