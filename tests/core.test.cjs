/* Adnan Browser testleri — saf mantık (Electron açılmadan çalışır).
   Çalıştır: node --test tests/*.test.cjs */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');

const ROOT = path.join(__dirname, '..');

/* main.js Electron ister; saf parçaları ayrı dosyadan okuyup değerlendiriyoruz. */
function loadPure(name) {
  const src = fs.readFileSync(path.join(ROOT, 'main.js'), 'utf8');
  const i = src.indexOf('const ' + name);
  const j = src.indexOf('\n\n', i);
  const blok = src.slice(i, j === -1 ? src.length : j);
  return blok;
}

describe('reklam engelleyici', () => {
  const src = fs.readFileSync(path.join(ROOT, 'main.js'), 'utf8');
  const listSrc = src.slice(src.indexOf('const AD_HOSTS'), src.indexOf('function installAdBlock'));
  const settings = { blockAds: true };
  const isBlocked = new Function('settings', listSrc + '\nreturn isBlocked;')(settings);

  test('reklam alan adları engellenir', () => {
    assert.equal(isBlocked('https://doubleclick.net/x.js'), true);
    assert.equal(isBlocked('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js'), true);
    assert.equal(isBlocked('https://www.google-analytics.com/collect'), true);
    assert.equal(isBlocked('https://sub.criteo.net/abc'), true);
  });

  test('normal siteler geçer', () => {
    assert.equal(isBlocked('https://www.google.com/search?q=a'), false);
    assert.equal(isBlocked('https://github.com/Adnanpyw'), false);
    assert.equal(isBlocked('https://mail.google.com/mail/u/0/'), false);
    assert.equal(isBlocked('https://www.youtube.com/watch?v=x'), false);
  });

  test('reklam yolu yakalanır', () => {
    assert.equal(isBlocked('https://site.example/banner/img.png'), true);
    assert.equal(isBlocked('https://site.example/ads/track'), true);
  });

  test('bozuk adres çökertmez', () => {
    assert.equal(isBlocked('not a url'), false);
    assert.equal(isBlocked(''), false);
  });

  test('ayar kapalıyken hiçbir şey engellenmez', () => {
    const s2 = { blockAds: false };
    const f2 = new Function('settings', listSrc + '\nreturn isBlocked;')(s2);
    assert.equal(f2('https://doubleclick.net/x'), false);
  });
});

describe('adres çubuğu mantığı (ui/app.js)', () => {
  const src = fs.readFileSync(path.join(ROOT, 'ui', 'app.js'), 'utf8');
  const a = src.indexOf('function isUrl(');
  const b = src.indexOf('function hostOf(');
  const blok = src.slice(a, b);
  const cfg = { search: 'google' };
  const f = new Function('cfg', 'SEARCH', blok + '\nreturn { isUrl, toUrl, searchUrl };');
  const { isUrl, toUrl, searchUrl } = f(
    cfg,
    {
      google: 'https://www.google.com/search?q=',
      duckduckgo: 'https://duckduckgo.com/?q=',
    }
  );

  test('adres olanlar', () => {
    for (const s of ['https://a.com', 'http://a.com', 'a.com', 'www.a.com', 'localhost:3000', '127.0.0.1:8080', 'sub.domain.co.uk/x']) {
      assert.equal(isUrl(s), true, s);
    }
  });

  test('arama olanlar', () => {
    for (const s of ['kedi videoları', 'sezen aksu', 'nasıl yapılır', 'bir iki']) {
      assert.equal(isUrl(s), false, s);
    }
  });

  test('şema eklenir', () => {
    assert.equal(toUrl('a.com'), 'https://a.com');
    assert.equal(toUrl('localhost:3000'), 'http://localhost:3000');
    assert.equal(toUrl('https://a.com'), 'https://a.com');
  });

  test('arama adresi kodlanır', () => {
    assert.equal(searchUrl('sezen aksu'), 'https://www.google.com/search?q=sezen%20aksu');
  });
});

describe('şifre kasası kriptografisi', () => {
  const src = fs.readFileSync(path.join(ROOT, 'main.js'), 'utf8');
  const a = src.indexOf('function deriveKey(');
  const b = src.indexOf('function vaultExists(');
  const kripto = src.slice(a, b);
  const lib = new Function('crypto', kripto + '\nreturn { deriveKey, encryptJson, decryptJson };')(crypto);

  test('anahtar PBKDF2 ile 32 bayt', () => {
    const salt = 'ab'.repeat(16);
    const k = lib.deriveKey('parola123', salt);
    assert.equal(k.length, 32);
    assert.equal(lib.deriveKey('parola123', salt).equals(k), true);
    assert.equal(lib.deriveKey('parola124', salt).equals(k), false);
  });

  test('şifrele → çöz aynı veriyi verir', () => {
    const k = lib.deriveKey('master', 'cd'.repeat(16));
    const veri = { items: [{ site: 'ornek.com', user: 'a@b.c', password: 'gizli!' }] };
    const box = lib.encryptJson(veri, k);
    assert.equal(typeof box.iv, 'string');
    assert.equal(typeof box.tag, 'string');
    assert.equal(JSON.stringify(box).includes('gizli'), false, 'düz metin sızmamalı');
    assert.deepEqual(lib.decryptJson(box, k), veri);
  });

  test('yanlış anahtar çözemez', () => {
    const k1 = lib.deriveKey('dogru', 'ef'.repeat(16));
    const k2 = lib.deriveKey('yanlis', 'ef'.repeat(16));
    const box = lib.encryptJson({ a: 1 }, k1);
    assert.throws(() => lib.decryptJson(box, k2));
  });

  test('bozulmuş şifreli veri hata verir', () => {
    const k = lib.deriveKey('m', '11'.repeat(16));
    const box = lib.encryptJson({ a: 1 }, k);
    box.data = box.data.slice(0, -2) + 'ff';
    assert.throws(() => lib.decryptJson(box, k));
  });
});

describe('arayüz dosyaları tutarlı', () => {
  const html = fs.readFileSync(path.join(ROOT, 'ui', 'index.html'), 'utf8');
  const js = fs.readFileSync(path.join(ROOT, 'ui', 'app.js'), 'utf8');

  test('app.js içindeki her $("id") HTML’de var', () => {
    const ids = new Set([...html.matchAll(/id="([^"]+)"/g)].map(m => m[1]));
    const kullanilan = [...js.matchAll(/\$\('([^']+)'\)/g)].map(m => m[1]);
    const eksik = [...new Set(kullanilan)].filter(id => !ids.has(id));
    assert.deepEqual(eksik, [], 'eksik id: ' + eksik.join(', '));
  });

  test('preload her IPC kanalını açıyor', () => {
    const preload = fs.readFileSync(path.join(ROOT, 'preload.js'), 'utf8');
    const main = fs.readFileSync(path.join(ROOT, 'main.js'), 'utf8');
    const handlerlar = new Set([...main.matchAll(/ipcMain\.handle\('([^']+)'/g)].map(m => m[1]));
    const cagrilan = new Set([...preload.matchAll(/invoke\('([^']+)'/g)].map(m => m[1]));
    const eksik = [...cagrilan].filter(c => !handlerlar.has(c));
    assert.deepEqual(eksik, [], 'handler yok: ' + eksik.join(', '));
  });

  test('tehlikeli web ayarları kapalı', () => {
    const main = fs.readFileSync(path.join(ROOT, 'main.js'), 'utf8');
    assert.match(main, /contextIsolation: true/);
    assert.match(main, /nodeIntegration: false/);
    assert.equal(/nodeIntegration: true/.test(main), false);
  });
});
