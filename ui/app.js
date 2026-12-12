/* Adnan Browser — arayüz. Sekmeler <webview> ile ayrı süreçlerde çalışır. */
const $ = id => document.getElementById(id);

const SEARCH = {
  google: 'https://www.google.com/search?q=',
  duckduckgo: 'https://duckduckgo.com/?q=',
  bing: 'https://www.bing.com/search?q=',
  yandex: 'https://yandex.com/search/?text='
};

let cfg = { theme: 'red', blockAds: true, homepage: 'https://www.google.com', search: 'google' };
let bookmarks = [];
const tabs = [];
let activeId = null;
let seq = 0;

/* ---------------- yardımcılar ---------------- */
function isUrl(text) {
  const s = String(text || '').trim();
  if (!s) return false;
  if (/^[a-z]+:\/\//i.test(s)) return true;
  if (/^localhost(:\d+)?(\/|$)/i.test(s)) return true;
  if (/^\d{1,3}(\.\d{1,3}){3}(:\d+)?(\/|$)/.test(s)) return true;
  if (/^[^\s.]+\.[^\s]{2,}$/.test(s)) return true;
  return false;
}
function toUrl(text) {
  const s = String(text || '').trim();
  if (/^[a-z]+:\/\//i.test(s)) return s;
  if (/^localhost(:\d+)?(\/|$)/i.test(s) || /^\d{1,3}(\.\d{1,3}){3}/.test(s)) return 'http://' + s;
  return 'https://' + s;
}
function searchUrl(q) {
  return (SEARCH[cfg.search] || SEARCH.google) + encodeURIComponent(q);
}
function goFromText(text) {
  const s = String(text || '').trim();
  if (!s) return;
  navigate(isUrl(s) ? toUrl(s) : searchUrl(s));
}
function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/* ---------------- sekmeler ---------------- */
function activeTab() {
  return tabs.find(t => t.id === activeId) || null;
}

function createTab(url, activate = true) {
  const id = ++seq;
  const wrap = document.createElement('div');
  wrap.className = 'view';
  wrap.dataset.id = String(id);

  const view = document.createElement('webview');
  view.setAttribute('allowpopups', 'false');
  view.setAttribute('partition', 'persist:main');
  view.setAttribute('src', url || 'about:blank');
  wrap.appendChild(view);
  $('views').appendChild(wrap);

  const tab = { id, wrap, view, url: url || '', title: 'Yeni sekme', loading: false };
  tabs.push(tab);

  view.addEventListener('did-start-loading', () => {
    tab.loading = true;
    renderTabs();
  });
  view.addEventListener('did-stop-loading', () => {
    tab.loading = false;
    renderTabs();
    syncOmnibox(tab);
  });
  view.addEventListener('page-title-updated', e => {
    tab.title = e.title || hostOf(tab.url) || 'Sekme';
    renderTabs();
  });
  view.addEventListener('did-navigate', e => {
    tab.url = e.url;
    syncOmnibox(tab);
    renderTabs();
  });
  view.addEventListener('did-navigate-in-page', e => {
    if (e.isMainFrame) {
      tab.url = e.url;
      syncOmnibox(tab);
    }
  });
  view.addEventListener('did-fail-load', e => {
    if (e.errorCode === -3) return; /* kullanıcı iptal etti */
    tab.title = 'Açılamadı';
    renderTabs();
  });
  view.addEventListener('new-window', e => {
    if (e.url && /^https?:/i.test(e.url)) createTab(e.url);
  });

  if (activate) activateTab(id);
  else renderTabs();
  return tab;
}

function activateTab(id) {
  activeId = id;
  tabs.forEach(t => t.wrap.classList.toggle('active', t.id === id));
  const tab = activeTab();
  if (tab) {
    syncOmnibox(tab);
    $('startPage').hidden = !!(tab.url && tab.url !== 'about:blank');
    try { tab.view.focus(); } catch { /* yok */ }
  }
  renderTabs();
  renderStar();
}

function closeTab(id) {
  const i = tabs.findIndex(t => t.id === id);
  if (i === -1) return;
  const [tab] = tabs.splice(i, 1);
  tab.wrap.remove();
  if (activeId === id) {
    const next = tabs[i] || tabs[i - 1];
    if (next) activateTab(next.id);
    else {
      activeId = null;
      createTab('about:blank');
    }
  } else {
    renderTabs();
  }
}

function renderTabs() {
  const box = $('tabs');
  box.innerHTML = '';
  tabs.forEach(t => {
    const el = document.createElement('div');
    el.className = 'tab' + (t.id === activeId ? ' active' : '');
    el.title = t.title || t.url || 'Sekme';
    el.innerHTML =
      '<span class="tab-fav">' + (t.loading ? '◌' : '●') + '</span>' +
      '<span class="tab-title"></span>' +
      '<button class="tab-x" title="Sekmeyi kapat">✕</button>';
    el.querySelector('.tab-title').textContent = t.title || hostOf(t.url) || 'Yeni sekme';
    el.addEventListener('mousedown', e => {
      if (e.button === 1) {
        e.preventDefault();
        closeTab(t.id);
      } else if (!e.target.classList.contains('tab-x')) {
        activateTab(t.id);
      }
    });
    el.querySelector('.tab-x').addEventListener('click', e => {
      e.stopPropagation();
      closeTab(t.id);
    });
    box.appendChild(el);
  });
}

/* ---------------- gezinme ---------------- */
function navigate(text) {
  const tab = activeTab();
  if (!tab) return;
  const target = isUrl(text) ? toUrl(text) : (text === 'about:blank' ? 'about:blank' : searchUrl(text));
  tab.view.loadURL(target).catch(() => {});
  $('startPage').hidden = target !== 'about:blank';
}

function syncOmnibox(tab) {
  if (!tab || tab.id !== activeId) return;
  const u = tab.url || '';
  const omni = $('omni');
  if (document.activeElement !== omni) omni.value = u === 'about:blank' ? '' : u;
  $('omniLock').hidden = !/^https:/i.test(u);
  renderStar();
}

function renderStar() {
  const tab = activeTab();
  const on = tab && bookmarks.some(b => b.url === tab.url);
  $('btnStar').textContent = on ? '★' : '☆';
}

/* ---------------- yer imleri ---------------- */
async function loadBookmarks() {
  bookmarks = (await window.AB.bookmarks.get()) || [];
  renderBookmarks();
  renderStar();
}
function renderBookmarks() {
  const box = $('bookmarks');
  box.innerHTML = '';
  bookmarks.slice(0, 24).forEach(b => {
    const el = document.createElement('button');
    el.className = 'bm';
    el.textContent = b.title || hostOf(b.url);
    el.title = b.url;
    el.addEventListener('click', () => navigate(b.url));
    box.appendChild(el);
  });
  box.hidden = bookmarks.length === 0;
}
async function toggleBookmark() {
  const tab = activeTab();
  if (!tab || !tab.url || tab.url === 'about:blank') return;
  const i = bookmarks.findIndex(b => b.url === tab.url);
  if (i >= 0) bookmarks.splice(i, 1);
  else bookmarks.push({ url: tab.url, title: tab.title || hostOf(tab.url), at: Date.now() });
  await window.AB.bookmarks.set(bookmarks);
  renderBookmarks();
  renderStar();
}

/* ---------------- şifre kasası ---------------- */
function showModal(id, on) {
  $(id).hidden = !on;
}
async function openVault() {
  const st = await window.AB.vault.status();
  $('vaultErr').textContent = '';
  $('vaultMaster').value = '';
  $('vaultCreateBtn').hidden = st.exists;
  $('vaultSubmit').textContent = st.exists ? 'Aç' : 'Oluştur';
  $('vaultLocked').hidden = st.unlocked;
  $('vaultOpen').hidden = !st.unlocked;
  if (st.unlocked) renderVault();
  showModal('vaultModal', true);
  $('vaultMaster').focus();
}
async function renderVault() {
  const list = await window.AB.vault.list();
  const box = $('vaultList');
  box.innerHTML = '';
  if (!list.length) {
    box.innerHTML = '<p class="empty">Henüz kayıt yok. Yukarıdan ekle.</p>';
    return;
  }
  list.forEach(it => {
    const row = document.createElement('div');
    row.className = 'vrow';
    row.innerHTML =
      '<div class="vmeta"><div class="vsite"></div><div class="vuser"></div></div>' +
      '<button class="vbtn show" title="Göster">👁</button>' +
      '<button class="vbtn copy" title="Kopyala">⧉</button>' +
      '<button class="vbtn del" title="Sil">🗑</button>';
    row.querySelector('.vsite').textContent = it.site;
    row.querySelector('.vuser').textContent = it.user || '—';
    row.querySelector('.show').addEventListener('click', async () => {
      const pw = await window.AB.vault.reveal(it.id);
      row.querySelector('.vuser').textContent = it.user + ' · ' + pw;
    });
    row.querySelector('.copy').addEventListener('click', async () => {
      const pw = await window.AB.vault.reveal(it.id);
      await window.AB.app.copy(pw);
      row.querySelector('.copy').textContent = '✓';
      setTimeout(() => { row.querySelector('.copy').textContent = '⧉'; }, 1200);
    });
    row.querySelector('.del').addEventListener('click', async () => {
      await window.AB.vault.remove(it.id);
      renderVault();
    });
    box.appendChild(row);
  });
}

/* ---------------- ayarlar ---------------- */
function applyTheme(name) {
  const t = name === 'orange' ? 'orange' : 'red';
  document.documentElement.setAttribute('data-theme', t);
}
async function openSettings() {
  $('setTheme').value = cfg.theme;
  $('setHome').value = cfg.homepage;
  $('setSearch').value = cfg.search;
  $('setAds').checked = !!cfg.blockAds;
  showModal('settingsModal', true);
}

/* ---------------- bağlama ---------------- */
function bind() {
  $('btnNewTab').addEventListener('click', () => createTab('about:blank'));
  $('btnBack').addEventListener('click', () => { const t = activeTab(); if (t) t.view.canGoBack() && t.view.goBack(); });
  $('btnFwd').addEventListener('click', () => { const t = activeTab(); if (t) t.view.canGoForward() && t.view.goForward(); });
  $('btnReload').addEventListener('click', () => { const t = activeTab(); if (t) t.view.reload(); });
  $('btnHome').addEventListener('click', () => navigate(cfg.homepage));
  $('btnStar').addEventListener('click', toggleBookmark);
  $('btnVault').addEventListener('click', openVault);
  $('btnSettings').addEventListener('click', openSettings);
  $('btnShield').addEventListener('click', async () => {
    cfg = await window.AB.settings.set({ blockAds: !cfg.blockAds });
    $('btnShield').classList.toggle('off', !cfg.blockAds);
  });

  $('omniForm').addEventListener('submit', e => {
    e.preventDefault();
    goFromText($('omni').value);
  });
  $('omni').addEventListener('focus', e => e.target.select());
  $('startForm').addEventListener('submit', e => {
    e.preventDefault();
    goFromText($('startInput').value);
  });

  $('vaultForm').addEventListener('submit', async e => {
    e.preventDefault();
    const master = $('vaultMaster').value;
    const st = await window.AB.vault.status();
    try {
      if (st.exists) {
        const ok = await window.AB.vault.unlock(master);
        if (!ok) {
          $('vaultErr').textContent = 'Ana parola yanlış';
          return;
        }
      } else {
        await window.AB.vault.create(master);
      }
      $('vaultErr').textContent = '';
      $('vaultLocked').hidden = true;
      $('vaultOpen').hidden = false;
      renderVault();
    } catch (err) {
      $('vaultErr').textContent = String(err.message || err);
    }
  });
  $('vaultLockBtn').addEventListener('click', async () => {
    await window.AB.vault.lock();
    $('vaultLocked').hidden = false;
    $('vaultOpen').hidden = true;
    $('vaultMaster').value = '';
  });
  $('entryForm').addEventListener('submit', async e => {
    e.preventDefault();
    try {
      await window.AB.vault.add({
        site: $('enSite').value,
        user: $('enUser').value,
        password: $('enPass').value
      });
      $('enSite').value = '';
      $('enUser').value = '';
      $('enPass').value = '';
      renderVault();
    } catch (err) {
      $('vaultErr').textContent = String(err.message || err);
    }
  });
  $('vaultClose').addEventListener('click', () => showModal('vaultModal', false));
  $('settingsClose').addEventListener('click', () => showModal('settingsModal', false));

  $('setTheme').addEventListener('change', async e => {
    cfg = await window.AB.settings.set({ theme: e.target.value });
    applyTheme(cfg.theme);
  });
  $('setHome').addEventListener('change', async e => {
    cfg = await window.AB.settings.set({ homepage: e.target.value.trim() || 'https://www.google.com' });
  });
  $('setSearch').addEventListener('change', async e => {
    cfg = await window.AB.settings.set({ search: e.target.value });
  });
  $('setAds').addEventListener('change', async e => {
    cfg = await window.AB.settings.set({ blockAds: e.target.checked });
    $('btnShield').classList.toggle('off', !cfg.blockAds);
  });

  $('btnMin').addEventListener('click', () => window.AB.win.minimize());
  $('btnMax').addEventListener('click', () => window.AB.win.maximize());
  $('btnClose').addEventListener('click', () => window.AB.win.close());

  document.addEventListener('keydown', e => {
    const ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && e.key.toLowerCase() === 't') { e.preventDefault(); createTab('about:blank'); }
    else if (ctrl && e.key.toLowerCase() === 'w') { e.preventDefault(); if (activeId) closeTab(activeId); }
    else if (ctrl && e.key.toLowerCase() === 'l') { e.preventDefault(); $('omni').focus(); }
    else if (ctrl && e.key.toLowerCase() === 'd') { e.preventDefault(); toggleBookmark(); }
    else if (ctrl && e.shiftKey && e.key.toLowerCase() === 'p') { e.preventDefault(); openVault(); }
    else if (e.key === 'F5') { e.preventDefault(); const t = activeTab(); if (t) t.view.reload(); }
    else if (e.key === 'Escape') {
      showModal('vaultModal', false);
      showModal('settingsModal', false);
    }
  });

  window.AB.onOpenTab(url => createTab(url));
}

/* ---------------- başlangıç ---------------- */
(async function boot() {
  cfg = await window.AB.settings.get();
  applyTheme(cfg.theme);
  $('btnShield').classList.toggle('off', !cfg.blockAds);
  await loadBookmarks();
  bind();
  const shortcuts = [
    { name: 'Google', url: 'https://www.google.com' },
    { name: 'Gmail', url: 'https://mail.google.com' },
    { name: 'YouTube', url: 'https://www.youtube.com' },
    { name: 'GitHub', url: 'https://github.com' }
  ];
  const box = $('shortcuts');
  shortcuts.forEach(s => {
    const b = document.createElement('button');
    b.className = 'shortcut';
    b.textContent = s.name;
    b.addEventListener('click', () => navigate(s.url));
    box.appendChild(b);
  });
  createTab('about:blank');
  $('startInput').focus();
})();
