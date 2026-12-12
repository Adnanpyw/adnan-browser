/* Adnan Browser — arayüz. Sekmeler <webview> ile ayrı süreçlerde çalışır. */
const $ = id => document.getElementById(id);

/* Yeni sekme sayfası: webview'de aynı sayfa açılır, böylece sekmeler açıkken de görünür. */
const NEWTAB_URL = 'newtab.html';

const SEARCH = {
  google: 'https://www.google.com/search?q=',
  duckduckgo: 'https://duckduckgo.com/?q=',
  bing: 'https://www.bing.com/search?q=',
  yandex: 'https://yandex.com/search/?text='
};

let cfg = {
  theme: 'orange-flat', blockAds: true, homepage: 'https://www.google.com', search: 'google',
  translateTo: 'tr', keySound: false, chill: false, chillVolume: 0.25,
  performance: 'balanced', startup: 'newtab'
};
let bookmarks = [];
let profile = { name: '', email: '' };
const tabs = [];
let activeId = null;
let seq = 0;
let perfTimer = null;
let chillCtx = null;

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
function bytes(n) {
  const v = Number(n) || 0;
  if (v > 1073741824) return (v / 1073741824).toFixed(1) + ' GB';
  if (v > 1048576) return (v / 1048576).toFixed(0) + ' MB';
  if (v > 1024) return (v / 1024).toFixed(0) + ' KB';
  return v + ' B';
}
function ago(ts) {
  const d = Math.floor((Date.now() - ts) / 1000);
  if (d < 60) return 'şimdi';
  if (d < 3600) return Math.floor(d / 60) + ' dk önce';
  if (d < 86400) return Math.floor(d / 3600) + ' saat önce';
  return Math.floor(d / 86400) + ' gün önce';
}
function clock(ts) {
  const d = new Date(ts);
  return d.toLocaleDateString('tr-TR') + ' ' + d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
}
function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

/* ---------------- sekmeler ---------------- */
function activeTab() {
  return tabs.find(t => t.id === activeId) || null;
}

function createTab(url, opts = {}) {
  const id = ++seq;
  const priv = !!opts.private;
  const wrap = document.createElement('div');
  wrap.className = 'view';
  wrap.dataset.id = String(id);

  const view = document.createElement('webview');
  view.setAttribute('allowpopups', 'false');
  /* Gizli sekme ayrı bir oturum kullanır: çerezler normal sekmelerle karışmaz. */
  view.setAttribute('partition', priv ? 'private-' + id : 'persist:main');
  view.setAttribute('src', url && url !== 'about:blank' ? url : NEWTAB_URL);
  wrap.appendChild(view);
  $('views').appendChild(wrap);

  const tab = { id, wrap, view, url: url || '', title: priv ? 'Gizli sekme' : 'Yeni sekme', loading: false, priv };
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
    if (!priv && /^https?:/i.test(e.url)) window.AB.history.add({ url: e.url, title: tab.title });
  });
  view.addEventListener('did-navigate-in-page', e => {
    if (e.isMainFrame) {
      tab.url = e.url;
      syncOmnibox(tab);
    }
  });
  view.addEventListener('did-fail-load', e => {
    if (e.errorCode === -3) return;
    tab.title = 'Açılamadı';
    renderTabs();
  });
  view.addEventListener('new-window', e => {
    if (e.url && /^https?:/i.test(e.url)) createTab(e.url, { private: priv });
  });

  if (opts.activate !== false) activateTab(id);
  else renderTabs();
  return tab;
}

function activateTab(id) {
  activeId = id;
  tabs.forEach(t => t.wrap.classList.toggle('active', t.id === id));
  const tab = activeTab();
  if (tab) {
    syncOmnibox(tab);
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
      createTab(NEWTAB_URL);
    }
  } else {
    renderTabs();
  }
}

let dragId = null;

/* Sekmeyi başka bir sekmenin önüne/arkasına taşı */
function moveTab(fromId, toId, after) {
  const from = tabs.findIndex(t => t.id === fromId);
  if (from < 0) return;
  const [tab] = tabs.splice(from, 1);
  let to = tabs.findIndex(t => t.id === toId);
  if (to < 0) { tabs.push(tab); }
  else {
    if (after) to += 1;
    tabs.splice(to, 0, tab);
  }
  /* DOM sırası renderTabs'ta tabs dizisinden yeniden kurulur */
  renderTabs();
}

function renderTabs() {
  const box = $('tabs');
  box.innerHTML = '';
  tabs.forEach(t => {
    const node = el('div', 'tab' + (t.id === activeId ? ' active' : '') + (t.priv ? ' priv' : ''));
    node.title = t.title || t.url || 'Sekme';
    node.innerHTML =
      '<span class="tab-fav">' + (t.loading ? '◌' : t.priv ? '🕶' : '●') + '</span>' +
      '<span class="tab-title"></span>' +
      '<button class="tab-x" title="Sekmeyi kapat">✕</button>';
    node.querySelector('.tab-title').textContent = t.title || hostOf(t.url) || 'Yeni sekme';
    node.draggable = true;
    node.addEventListener('mousedown', e => {
      if (e.button === 1) {
        e.preventDefault();
        closeTab(t.id);
      } else if (!e.target.classList.contains('tab-x')) {
        activateTab(t.id);
      }
    });
    /* sürükle-bırak ile sekme sıralama */
    node.addEventListener('dragstart', e => {
      dragId = t.id;
      node.classList.add('dragging');
      try { e.dataTransfer.setData('text/plain', String(t.id)); e.dataTransfer.effectAllowed = 'move'; } catch { /* yok */ }
    });
    node.addEventListener('dragend', () => {
      dragId = null;
      document.querySelectorAll('.tab.dragging, .tab.drop-before, .tab.drop-after')
        .forEach(n => n.classList.remove('dragging', 'drop-before', 'drop-after'));
    });
    node.addEventListener('dragover', e => {
      if (dragId == null || dragId === t.id) return;
      e.preventDefault();
      const r = node.getBoundingClientRect();
      const after = e.clientX > r.left + r.width / 2;
      node.classList.toggle('drop-after', after);
      node.classList.toggle('drop-before', !after);
    });
    node.addEventListener('dragleave', () => node.classList.remove('drop-before', 'drop-after'));
    node.addEventListener('drop', e => {
      e.preventDefault();
      if (dragId == null || dragId === t.id) return;
      const r = node.getBoundingClientRect();
      const after = e.clientX > r.left + r.width / 2;
      moveTab(dragId, t.id, after);
      dragId = null;
    });
    node.querySelector('.tab-x').addEventListener('click', e => {
      e.stopPropagation();
      closeTab(t.id);
    });
    box.appendChild(node);
  });
}

/* ---------------- gezinme ---------------- */
function navigate(text) {
  const tab = activeTab();
  if (!tab) return;
  const raw = String(text || '').trim();
  if (!raw) return;
  /* Aynı adres 250 ms içinde tekrar istendiyse yok say: Enter hem submit hem
     keydown ile gelebiliyor ve sayfa iki kez yüklenip "F5 atılmış" gibi oluyordu. */
  const nowTs = Date.now();
  const target0 = isUrl(raw) ? toUrl(raw) : searchUrl(raw);
  if (tab.lastNavUrl === target0 && nowTs - (tab.lastNavAt || 0) < 250) return;
  tab.lastNavUrl = target0;
  tab.lastNavAt = nowTs;
  const target = isUrl(raw) ? toUrl(raw) : searchUrl(raw);
  tab.url = target;
  tab.title = hostOf(target) || target;
  /* sayfa yüklenmese bile adres çubuğu ve sekme başlığı hemen güncellenir */
  syncOmnibox(tab);
  renderTabs();
  tab.view.loadURL(target).catch(() => {
    tab.loading = false;
    renderTabs();
  });
}

function syncOmnibox(tab) {
  if (!tab || tab.id !== activeId) return;
  const u = tab.url || '';
  const isNewTab = /(^|\/)newtab\.html(\?|$)/.test(u) || u === 'about:blank' || !u;
  const omni = $('omni');
  if (document.activeElement !== omni) omni.value = isNewTab ? '' : u;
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
    const node = el('button', 'bm', b.title || hostOf(b.url));
    node.title = b.url;
    node.addEventListener('click', () => navigate(b.url));
    box.appendChild(node);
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

/* ---------------- katmanlar ---------------- */
function showModal(id, on) {
  $(id).hidden = !on;
}
function closeAll() {
  ['vaultModal', 'settingsModal', 'accountModal', 'panelModal', 'translateModal', 'aboutModal'].forEach(id =>
    showModal(id, false)
  );
}

/* ---------------- panel: geçmiş / indirilenler / sekmeler / uzantılar / yer imleri ---------------- */
function openPanel(kind) {
  const titles = {
    history: 'Geçmiş',
    downloads: 'İndirilenler',
    tabs: 'Sekmeler',
    ext: 'Uzantılar',
    bookmarks: 'Yer imleri'
  };
  $('panelTitle').textContent = titles[kind] || 'Panel';
  $('panelActions').innerHTML = '';
  $('panelBody').innerHTML = '';
  showModal('panelModal', true);
  ({ history: renderHistory, downloads: renderDownloads, tabs: renderTabList, ext: renderExt, bookmarks: renderBookmarkPage })[kind]();
}

async function renderHistory() {
  const box = $('panelBody');
  const search = el('input');
  search.placeholder = 'Geçmişte ara';
  search.className = 'panel-search';
  const list = el('div', 'panel-list');
  const paint = async q => {
    list.innerHTML = '';
    const rows = await window.AB.history.list(q);
    if (!rows.length) {
      list.appendChild(el('p', 'empty', 'Kayıt yok.'));
      return;
    }
    rows.forEach(r => {
      const row = el('div', 'prow');
      row.innerHTML =
        '<div class="pmeta"><div class="ptitle"></div><div class="purl"></div></div>' +
        '<span class="pwhen"></span><button class="pbtn" title="Sil">🗑</button>';
      row.querySelector('.ptitle').textContent = r.title || r.url;
      row.querySelector('.purl').textContent = r.url;
      row.querySelector('.pwhen').textContent = ago(r.at);
      row.querySelector('.ptitle').addEventListener('click', () => {
        navigate(r.url);
        showModal('panelModal', false);
      });
      row.querySelector('.pbtn').addEventListener('click', async () => {
        await window.AB.history.remove(r.at);
        paint(search.value);
      });
      list.appendChild(row);
    });
  };
  search.addEventListener('input', () => paint(search.value));
  const clear = el('button', 'btn', 'Geçmişi temizle');
  clear.addEventListener('click', async () => {
    await window.AB.history.clear();
    paint('');
  });
  $('panelActions').append(search, clear);
  box.appendChild(list);
  paint('');
}

async function renderDownloads() {
  const box = $('panelBody');
  const list = el('div', 'panel-list');
  const folder = el('button', 'btn', 'İndirilenler klasörünü aç');
  folder.addEventListener('click', () => window.AB.downloads.folder());
  const refresh = el('button', 'btn', 'Yenile');
  refresh.addEventListener('click', paint);
  $('panelActions').append(folder, refresh);

  async function paint() {
    list.innerHTML = '';
    const rows = await window.AB.downloads.list();
    if (!rows.length) {
      list.appendChild(el('p', 'empty', 'Henüz indirme yok.'));
      return;
    }
    rows.forEach(r => {
      const row = el('div', 'prow');
      const pct = r.total ? Math.min(100, Math.round((r.got / r.total) * 100)) : 0;
      const stateText =
        r.state === 'completed' ? 'tamamlandı' : r.state === 'cancelled' ? 'iptal' : r.state === 'interrupted' ? 'yarıda kesildi' : pct + '%';
      row.innerHTML =
        '<div class="pmeta"><div class="ptitle"></div><div class="purl"></div>' +
        '<div class="bar small"><i></i></div></div>' +
        '<span class="pwhen"></span>' +
        '<button class="pbtn open" title="Aç">▶</button>';
      row.querySelector('.ptitle').textContent = r.name;
      row.querySelector('.purl').textContent = bytes(r.got) + (r.total ? ' / ' + bytes(r.total) : '') + ' · ' + stateText;
      row.querySelector('.bar i').style.width = pct + '%';
      row.querySelector('.pwhen').textContent = ago(r.at);
      row.querySelector('.open').addEventListener('click', () => window.AB.downloads.open(r.path));
      list.appendChild(row);
    });
  }
  box.appendChild(list);
  paint();
}

function renderTabList() {
  const box = $('panelBody');
  const list = el('div', 'panel-list');
  const closeOthers = el('button', 'btn', 'Diğer sekmeleri kapat');
  closeOthers.addEventListener('click', () => {
    [...tabs].forEach(t => { if (t.id !== activeId) closeTab(t.id); });
    renderTabList();
  });
  $('panelActions').append(closeOthers);
  box.appendChild(list);
  const paint = () => {
    list.innerHTML = '';
    tabs.forEach(t => {
      const row = el('div', 'prow' + (t.id === activeId ? ' active' : ''));
      row.innerHTML =
        '<div class="pmeta"><div class="ptitle"></div><div class="purl"></div></div>' +
        '<span class="pwhen"></span>' +
        '<button class="pbtn go" title="Git">↗</button>' +
        '<button class="pbtn del" title="Kapat">✕</button>';
      row.querySelector('.ptitle').textContent = t.title || 'Yeni sekme';
      row.querySelector('.purl').textContent = t.url || 'about:blank';
      row.querySelector('.pwhen').textContent = t.priv ? 'gizli' : '';
      row.querySelector('.go').addEventListener('click', () => {
        activateTab(t.id);
        showModal('panelModal', false);
      });
      row.querySelector('.del').addEventListener('click', () => { closeTab(t.id); paint(); });
      list.appendChild(row);
    });
  };
  paint();
}

function renderBookmarkPage() {
  const box = $('panelBody');
  const list = el('div', 'panel-list');
  const addCurrent = el('button', 'btn', 'Bu sekmeyi ekle');
  addCurrent.addEventListener('click', async () => { await toggleBookmark(); renderBookmarkPage(); });
  $('panelActions').append(addCurrent);
  box.appendChild(list);
  if (!bookmarks.length) {
    list.appendChild(el('p', 'empty', 'Yer imi yok. Ctrl+D ile ekleyebilirsin.'));
    return;
  }
  bookmarks.forEach(b => {
    const row = el('div', 'prow');
    row.innerHTML =
      '<div class="pmeta"><div class="ptitle"></div><div class="purl"></div></div>' +
      '<button class="pbtn go" title="Git">↗</button><button class="pbtn del" title="Sil">🗑</button>';
    row.querySelector('.ptitle').textContent = b.title || hostOf(b.url);
    row.querySelector('.purl').textContent = b.url;
    row.querySelector('.go').addEventListener('click', () => {
      navigate(b.url);
      showModal('panelModal', false);
    });
    row.querySelector('.del').addEventListener('click', async () => {
      bookmarks = bookmarks.filter(x => x.url !== b.url);
      await window.AB.bookmarks.set(bookmarks);
      renderBookmarks();
      renderBookmarkPage();
    });
    list.appendChild(row);
  });
}

async function renderExt() {
  const box = $('panelBody');
  $('panelActions').innerHTML = '<span class="tiny">Uzantılar yalnızca belirlediğin sitede çalışan kısa betiklerdir.</span>';
  const form = el('form', 'entry-form');
  form.innerHTML = '<button class="btn primary" type="submit">Ekle</button>';
  form.prepend(document.getElementById('extFormTpl').content.cloneNode(true));
  const list = el('div', 'panel-list');
  box.append(form, list);

  const paint = async () => {
    list.innerHTML = '';
    const rows = await window.AB.ext.list();
    if (!rows.length) {
      list.appendChild(el('p', 'empty', 'Henüz uzantı yok.'));
      return;
    }
    rows.forEach(r => {
      const row = el('div', 'prow');
      row.innerHTML =
        '<div class="pmeta"><div class="ptitle"></div><div class="purl"></div></div>' +
        '<button class="pbtn sw" title="Aç/kapa"></button><button class="pbtn del" title="Sil">🗑</button>';
      row.querySelector('.ptitle').textContent = r.name;
      row.querySelector('.purl').textContent = r.match + ' · ' + (r.enabled ? 'açık' : 'kapalı');
      row.querySelector('.sw').textContent = r.enabled ? '⏸' : '▶';
      row.querySelector('.sw').addEventListener('click', async () => {
        await window.AB.ext.save({ id: r.id, name: r.name, match: r.match, code: r.code, enabled: !r.enabled });
        paint();
      });
      row.querySelector('.del').addEventListener('click', async () => {
        await window.AB.ext.remove(r.id);
        paint();
      });
      list.appendChild(row);
    });
  };

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('exName').value.trim();
    const match = $('exMatch').value.trim();
    const code = $('exCode').value;
    if (!name || !match) return;
    await window.AB.ext.save({ name, match, code, enabled: true });
    form.reset();
    paint();
  });
  paint();
}

/* ---------------- çeviri ---------------- */
function openTranslate() {
  $('trTo').value = cfg.translateTo || 'tr';
  $('trErr').textContent = '';
  showModal('translateModal', true);
  $('trIn').focus();
}
async function runTranslate(text) {
  $('trErr').textContent = '';
  $('trOut').value = 'Çevriliyor…';
  const r = await window.AB.translate(text, $('trTo').value);
  if (!r.ok) {
    $('trOut').value = '';
    $('trErr').textContent = 'Çeviri yapılamadı: ' + r.error;
    return;
  }
  $('trOut').value = r.text;
}

/* ---------------- sistem paneli ---------------- */
async function startPerf() {
  $('perfPanel').hidden = false;
  $('perfMode').value = cfg.performance;
  const gpu = await window.AB.sys.gpu();
  $('gGpu').textContent = gpu.name;
  $('bGpu').style.width = (gpu.hardware ? 100 : 25) + '%';
  const tick = async () => {
    const s = await window.AB.sys.sample();
    $('gCpu').textContent = s.cpu + '% · ' + s.cpuCount + ' çekirdek';
    $('bCpu').style.width = s.cpu + '%';
    $('gMem').textContent = s.memPct + '% · ' + bytes(s.memTotal - s.memUsed) + ' boş';
    $('bMem').style.width = s.memPct + '%';
    $('gDisk').textContent = s.diskPct + '% · ' + bytes(s.diskFree) + ' boş';
    $('bDisk').style.width = s.diskPct + '%';
    $('perfInfo').textContent =
      s.cpuModel + ' · ' + s.platform + ' · bu pencere ' + s.heapMB + ' MB';
  };
  tick();
  clearInterval(perfTimer);
  perfTimer = setInterval(tick, 1500);
}
function stopPerf() {
  $('perfPanel').hidden = true;
  clearInterval(perfTimer);
  perfTimer = null;
}

/* ---------------- klavye sesi + chill müzik ---------------- */
let clickBuf = null;
/* Tek bir AudioContext kullanılır: her tuşta yeni bağlam açmak gecikme ve
   tıkırtı üretiyordu. Sesi de belirgin şekilde daha tok ve duyulur yaptık. */
let clickCtx = null;
function keySound() {
  if (!cfg.keySound) return;
  try {
    if (!clickCtx) clickCtx = new (window.AudioContext || window.webkitAudioContext)();
    const ctx = clickCtx;
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime;
    /* 1) tok "tık": kısa kare dalga + hızlı sönüm */
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(1150 + Math.random() * 380, t);
    o.frequency.exponentialRampToValueAtTime(620, t + 0.035);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.075, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.07);
    /* 2) üstte ince "klik" katmanı: mekanik tuş hissi */
    const o2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    o2.type = 'triangle';
    o2.frequency.setValueAtTime(2600 + Math.random() * 900, t);
    g2.gain.setValueAtTime(0.0001, t);
    g2.gain.exponentialRampToValueAtTime(0.032, t + 0.002);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.028);
    o2.connect(g2).connect(ctx.destination);
    o2.start(t);
    o2.stop(t + 0.03);
  } catch { /* ses yok */ }
}

/* Arka plan müzik: dış dosya indirmemek için Web Audio ile üretilen
   yumuşak bir akor döngüsü. İnternet gerektirmez. */
const CHORDS = [
  [261.63, 329.63, 392.0],   // C
  [220.0, 261.63, 329.63],   // Am
  [174.61, 220.0, 261.63],   // F
  [196.0, 246.94, 293.66]    // G
];
function chillStart() {
  if (chillCtx) return;
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const master = ctx.createGain();
  master.gain.value = Number(cfg.chillVolume) || 0.25;
  master.connect(ctx.destination);
  const oscs = [];
  CHORDS[0].forEach(f => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = f;
    g.gain.value = 0.05;
    o.connect(g).connect(master);
    o.start();
    oscs.push({ o, g });
  });
  let i = 0;
  const loop = setInterval(() => {
    i = (i + 1) % CHORDS.length;
    oscs.forEach((x, k) => {
      x.o.frequency.exponentialRampToValueAtTime(CHORDS[i][k], ctx.currentTime + 2.5);
    });
  }, 6000);
  chillCtx = { ctx, master, oscs, loop };
}
function chillStop() {
  if (!chillCtx) return;
  clearInterval(chillCtx.loop);
  chillCtx.oscs.forEach(x => { try { x.o.stop(); } catch { /* */ } });
  try { chillCtx.ctx.close(); } catch { /* */ }
  chillCtx = null;
}
function chillApply() {
  if (cfg.chill) chillStart();
  else chillStop();
}
function chillVolume(v) {
  if (chillCtx) chillCtx.master.gain.value = Number(v) || 0;
}

/* ---------------- hesap ---------------- */
async function loadProfile() {
  profile = (await window.AB.profile.get()) || { name: '', email: '' };
  paintProfile();
}
function paintProfile() {
  const has = !!(profile.name || profile.email);
  $('acCard').hidden = !has;
  $('acName').value = profile.name || '';
  $('acMail').value = profile.email || '';
  $('acAvatar').textContent = (profile.name || profile.email || 'A').trim().charAt(0).toUpperCase();
  $('acWho').innerHTML =
    '<b>' + (profile.name || 'Adsız') + '</b><div class="tiny">' + (profile.email || 'e-posta yok') + '</div>';
}

/* ---------------- lisans / hakkında ---------------- */
async function openAbout() {
  const info = await window.AB.about();
  $('abVer').textContent = 'v' + info.version;
  $('certVer').textContent = info.version;
  $('certId').textContent = info.licenseId;
  $('certPlat').textContent = info.platform + ' / ' + info.arch + ' · Chromium ' + info.chrome;
  $('certDate').textContent = 'Düzenleme: ' + clock(Date.now());
  $('setVer').textContent = 'v' + info.version;
  const lic = $('licList');
  lic.innerHTML = '';
  info.licenses.forEach(l => {
    const row = el('div', 'licrow');
    row.innerHTML = '<b></b><span class="licname"></span><span class="licnote"></span>';
    row.querySelector('b').textContent = l.name;
    row.querySelector('.licname').textContent = l.license;
    row.querySelector('.licnote').textContent = l.note;
    lic.appendChild(row);
  });
  $('licCopy').onclick = () => {
    window.AB.app.copy(
      'Adnan Browser ' + info.version + ' — MIT Lisansı\nLisans kimliği: ' + info.licenseId +
      '\nBileşenler: ' + info.licenses.map(l => l.name + ' (' + l.license + ')').join(', ')
    );
    $('licCopy').textContent = 'Kopyalandı ✓';
    setTimeout(() => { $('licCopy').textContent = 'Lisans metnini kopyala'; }, 1500);
  };
  showModal('aboutModal', true);
}

/* ---------------- ayarlar ---------------- */
/* Kullanıcının seçtiği renkler: tema "custom" ise :root değişkenlerine yazılır */
function applyCustomColors(c) {
  const root = document.documentElement;
  if (!c || c.theme !== 'custom') {
    ['--accent', '--bg', '--fg'].forEach(k => root.style.removeProperty(k));
    root.style.removeProperty('--text');
    return;
  }
  if (c.accent) { root.style.setProperty('--accent', c.accent); root.style.setProperty('--accent-soft', c.accent + '33'); }
  if (c.bgColor) root.style.setProperty('--bg', c.bgColor);
  if (c.fgColor) { root.style.setProperty('--text', c.fgColor); root.style.setProperty('--fg', c.fgColor); }
}

function applyTheme(name) {
  const t = ['dark', 'red', 'orange'].includes(name) ? name : 'dark';
  document.documentElement.setAttribute('data-theme', t);
}
async function openSettings() {
  const card = $('settingsModal') && $('settingsModal').querySelector('.modal-card');
  if (card) card.scrollTop = 0;
  $('setTheme').value = cfg.theme;
  if ($('customThemeBox')) $('customThemeBox').hidden = cfg.theme !== 'custom';
  if ($('setAccent')) $('setAccent').value = cfg.accent || '#e11d2e';
  if ($('setBg')) $('setBg').value = cfg.bgColor || '#0d0e12';
  if ($('setFg')) $('setFg').value = cfg.fgColor || '#e8eaf0';
  $('setHome').value = cfg.homepage;
  $('setSearch').value = cfg.search;
  $('setAds').checked = !!cfg.blockAds;
  $('setStartup').value = cfg.startup || 'newtab';
  $('setKeySound').checked = !!cfg.keySound;
  $('setChill').checked = !!cfg.chill;
  $('setChillVol').value = Math.round((cfg.chillVolume || 0.25) * 100);
  $('setPerf').value = cfg.performance || 'balanced';
  $('setBackdrop').value = cfg.backdrop || 'aurora';
  $('setBackdropQuality').value = cfg.backdropQuality || 'normal';
  showModal('settingsModal', true);
}

/* ---------------- şifre kasası ---------------- */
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
    const row = el('div', 'vrow');
    row.innerHTML =
      '<div class="vmeta"><div class="vsite"></div><div class="vuser"></div></div>' +
      '<button class="vbtn show" title="Göster">👁</button>' +
      '<button class="vbtn copy" title="Kopyala">⧉</button>' +
      '<button class="vbtn del" title="Sil">🗑</button>';
    row.querySelector('.vsite').textContent = it.site;
    row.querySelector('.vuser').textContent = it.user || '—';
    row.querySelector('.show').addEventListener('click', async () => {
      const pw = await window.AB.vault.reveal(it.id);
      row.querySelector('.vuser').textContent = (it.user || '') + ' · ' + pw;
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

/* ---------------- menü ---------------- */
function menuAction(act) {
  closeAll();
  if (act) stopPerf();
  if (act === 'newtab') createTab(NEWTAB_URL);
  else if (act === 'private') createTab('about:blank', { private: true });
  else if (act === 'history') openPanel('history');
  else if (act === 'downloads') openPanel('downloads');
  else if (act === 'bookmarksPage') openPanel('bookmarks');
  else if (act === 'tabsPage') openPanel('tabs');
  else if (act === 'extensions') openPanel('ext');
  else if (act === 'perf') startPerf();
  else if (act === 'translate') openTranslate();
  else if (act === 'theme') {
    const order = ['dark', 'red', 'orange'];
    const next = order[(order.indexOf(cfg.theme) + 1) % order.length];
    window.AB.settings.set({ theme: next }).then(s => { cfg = s; applyTheme(cfg.theme); });
  } else if (act === 'profile') { paintProfile(); showModal('accountModal', true); }
  else if (act === 'about') openAbout();
  else if (act === 'settings' || act === 'appearance') openSettings();
}


  /* ---------------- görünüm ve kişiselleştirme ---------------- */
  const LOOK_FIELDS = [
    ['setShowBookmarks', 'showBookmarks', v => !!v],
    ['setShowShield', 'showShield', v => !!v],
    ['setShowTranslate', 'showTranslate', v => !!v],
    ['setCompactTabs', 'compactTabs', v => !!v],
    ['setRoundTabs', 'roundTabs', v => !!v],
    ['setAnimSpeed', 'animSpeed', v => v]
  ];
  function bindAppearance() {
    const box = $('appearanceBox');
    if (!box) return;
    box.innerHTML = `
      <h4>Görünüm ve kişiselleştirme</h4>
      <label class="row"><span>Araç çubuğunda yer imleri şeridi</span><input type="checkbox" id="setShowBookmarks" /></label>
      <label class="row"><span>Reklam kalkanı düğmesi</span><input type="checkbox" id="setShowShield" /></label>
      <label class="row"><span>Çeviri düğmesi</span><input type="checkbox" id="setShowTranslate" /></label>
      <label class="row"><span>Kompakt sekmeler</span><input type="checkbox" id="setCompactTabs" /></label>
      <label class="row"><span>Yuvarlak sekmeler</span><input type="checkbox" id="setRoundTabs" /></label>
      <label class="row"><span>Arka plan animasyon hızı</span>
        <select id="setAnimSpeed">
          <option value="slow">Yavaş — göz yormaz</option>
          <option value="normal">Normal</option>
          <option value="fast">Hızlı</option>
        </select>
      </label>`;
    LOOK_FIELDS.forEach(([id, key]) => {
      const el = $(id);
      if (!el) return;
      if (el.type === 'checkbox') el.checked = cfg[key] !== false;
      else el.value = cfg[key] || 'slow';
      el.addEventListener('change', () => { applyLook(); markDirty(draftChanged()); });
    });
    applyLook();
  }
  function applyLook() {
    const root = document.documentElement;
    const val = id => { const el = $(id); return el ? (el.type === 'checkbox' ? el.checked : el.value) : true; };
    root.classList.toggle('hide-bookmarks', !val('setShowBookmarks'));
    root.classList.toggle('hide-shield', !val('setShowShield'));
    root.classList.toggle('hide-translate', !val('setShowTranslate'));
    root.classList.toggle('compact-tabs', !!val('setCompactTabs'));
    root.classList.toggle('round-tabs', !!val('setRoundTabs'));
    const sp = String(val('setAnimSpeed'));
    root.setAttribute('data-anim', sp);
    window.__ANIM_RATE = sp === 'slow' ? 0.45 : sp === 'fast' ? 2 : 1;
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
  /* Ayarlar simgesi: ortada pencere değil, simgenin hemen altında panel */
  $('btnSettings').addEventListener('click', e => {
    e.stopPropagation();
    const p = $('settingsPanel');
    if (!p) return;
    p.hidden = !p.hidden;
  });
  $('settingsPanelClose') && $('settingsPanelClose').addEventListener('click', () => {
    $('settingsPanel').hidden = true;
  });
  /* Dışına tıklayınca kapan */
  document.addEventListener('click', e => {
    const p = $('settingsPanel');
    if (!p || p.hidden) return;
    if (p.contains(e.target) || e.target.closest('#btnSettings')) return;
    p.hidden = true;
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && $('settingsPanel') && !$('settingsPanel').hidden) $('settingsPanel').hidden = true;
  });
  $('btnPerf').addEventListener('click', () => ($('perfPanel').hidden ? startPerf() : stopPerf()));
  $('btnTranslate').addEventListener('click', openTranslate);
  /* Ayarlar menüsü: üç büyük düğme + bölüm listesi + alt satır */
  ['quickActions', 'setList', 'setFoot'].forEach(id => {
    const box = $(id);
    if (!box) return;
    box.addEventListener('click', e => {
      const b = e.target.closest('button[data-act]');
      if (!b) return;
      const panel = $('settingsPanel');
      if (panel) panel.hidden = true;
      menuAction(b.dataset.act);
    });
  });
  $('btnShield').addEventListener('click', async () => {
    cfg = await window.AB.settings.set({ blockAds: !cfg.blockAds });
    $('btnShield').classList.toggle('off', !cfg.blockAds);
  });

  $('perfClose').addEventListener('click', stopPerf);
  $('perfMode').addEventListener('change', async e => {
    cfg = await window.AB.settings.set({ performance: e.target.value });
  });

  /* Form submit yalnızca Enter'ı engeller; gezinmeyi keydown yapar.
     İkisi birden gezinirse sayfa iki kez yükleniyor (F5 atılmış gibi). */
  $('omniForm').addEventListener('submit', e => {
    e.preventDefault();
    e.stopPropagation();
  });
  $('omni').addEventListener('focus', e => e.target.select());
  /* Enter: form submit her ortamda gelmiyor (webview/gömülü klavye), doğrudan yakala */
  $('omni').addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      navigate($('omni').value);
      $('omni').blur();
    } else if (e.key === 'Escape') {
      e.target.blur();
    }
  });

  /* çeviri */
  $('translateClose').addEventListener('click', () => showModal('translateModal', false));
  $('trGo').addEventListener('click', () => runTranslate($('trIn').value));
  $('trPage').addEventListener('click', () => {
    const t = activeTab();
    if (!t) return;
    t.view.executeJavaScript('document.body ? document.body.innerText.slice(0,4000) : ""').then(txt => {
      $('trIn').value = txt;
      runTranslate(txt);
    });
  });
  $('trTo').addEventListener('change', async e => {
    cfg = await window.AB.settings.set({ translateTo: e.target.value });
  });

  /* hesap */
  $('accountClose').addEventListener('click', () => showModal('accountModal', false));
  $('accountForm').addEventListener('submit', async e => {
    e.preventDefault();
    profile = await window.AB.profile.set({ name: $('acName').value, email: $('acMail').value });
    paintProfile();
    $('acOk').textContent = 'Kaydedildi ✓';
    setTimeout(() => { $('acOk').textContent = ''; }, 1500);
  });

  /* panel */
  $('panelClose').addEventListener('click', () => showModal('panelModal', false));

  /* kasa */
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
  $('aboutClose').addEventListener('click', () => showModal('aboutModal', false));
  $('settingsClose').addEventListener('click', () => showModal('settingsModal', false));
  $('certRepo').addEventListener('click', e => {
    e.preventDefault();
    window.AB.app.openExternal('https://github.com/Adnanpyw/adnan-browser');
  });

  /* ayarlar */
  /* --- Ayarlar: seçimler taslakta tutulur, "Uygula" ile tek seferde kaydedilir --- */
  const SETTING_FIELDS = [
    ['setTheme', 'theme', v => v],
    ['setBackdrop', 'backdrop', v => v],
    ['setBackdropQuality', 'backdropQuality', v => v],
    ['setStartup', 'startup', v => v],
    ['setSearch', 'search', v => v],
    ['setHome', 'homepage', v => String(v || '').trim() || 'https://www.google.com'],
    ['setAds', 'blockAds', v => !!v],
    ['setKeySound', 'keySound', v => !!v],
    ['setChill', 'chill', v => !!v],
    ['setPerf', 'performance', v => v],
    ['setTranslateTo', 'translateTo', v => v],
    ['setAccent', 'accent', v => v],
    ['setBg', 'bgColor', v => v],
    ['setFg', 'fgColor', v => v]
  ];
  const readForm = () => {
    const out = {};
    SETTING_FIELDS.forEach(([id, key, cast]) => {
      const el = $(id);
      if (!el) return;
      out[key] = cast(el.type === 'checkbox' ? el.checked : el.value);
    });
    const vol = $('setChillVol');
    if (vol) out.chillVolume = Number(vol.value) / 100;
    return out;
  };
  const writeForm = values => {
    SETTING_FIELDS.forEach(([id, key]) => {
      const el = $(id);
      if (!el || values[key] === undefined) return;
      if (el.type === 'checkbox') el.checked = !!values[key];
      else el.value = values[key];
    });
    const vol = $('setChillVol');
    if (vol && values.chillVolume !== undefined) vol.value = String(Math.round(values.chillVolume * 100));
    markDirty(false);
  };
  const markDirty = on => {
    const note = $('applyNote');
    if (!note) return;
    note.classList.toggle('dirty', !!on);
    note.textContent = on
      ? 'Kaydedilmemiş değişiklik var — Uygula\'ya bas'
      : 'Değişiklikler Uygula\'ya basınca geçerli olur';
    /* Uygula hiç kilitlenmez: aynı ayarı ikinci kez de uygulayabilmelisin */
    const btn = $('btnSettingsApply');
    if (btn) btn.disabled = false;
  };
  const draftChanged = () => {
    const now = readForm();
    return Object.keys(now).some(k => {
      const a1 = now[k], b1 = (cfg || {})[k];
      if (typeof a1 === 'boolean' || typeof b1 === 'boolean') return !!a1 !== !!b1;
      return String(a1 ?? '') !== String(b1 ?? '');
    });
  };
  const syncCustomBox = () => {
    const box = $('customThemeBox');
    const sel = $('setTheme');
    if (box && sel) box.hidden = sel.value !== 'custom';
  };
  SETTING_FIELDS.forEach(([id]) => {
    const el = $(id);
    if (el) el.addEventListener('change', () => { syncCustomBox(); markDirty(draftChanged()); });
    if (el) el.addEventListener('input', () => { syncCustomBox(); markDirty(draftChanged()); });
  });
  syncCustomBox();
  bindAppearance();
  const volEl = $('setChillVol');
  if (volEl) volEl.addEventListener('input', () => markDirty(draftChanged()));

  async function applySettings() {
    const values = readForm();
    cfg = await window.AB.settings.set(values);
    applyTheme(cfg.theme);
    applyCustomColors(cfg);
    applyLook();
    $('btnShield').classList.toggle('off', !cfg.blockAds);
    if (window.__dash) window.__dash.applyBackdrop(cfg);
    chillApply();
    /* Orijinal (düz) temada arka plan animasyonu çalışmaz */
    document.documentElement.classList.toggle('flat-bg', cfg.theme === 'orange-flat');
    /* Açık sekmelerdeki yeni sekme sayfası da hemen güncellensin */
    broadcastLook();
    markDirty(false);
  }

  /* Açık sekmelerdeki sayfalara arayüz ayarlarını ilet */
  function broadcastLook() {
    const look = {
      theme: cfg.theme, accent: cfg.accent, bgColor: cfg.bgColor, fgColor: cfg.fgColor,
      backdrop: cfg.backdrop, backdropQuality: cfg.backdropQuality, animSpeed: cfg.animSpeed
    };
    tabs.forEach(t => {
      try {
        if (t.view && t.view.isConnected) t.view.send('look', look);
      } catch { /* webview henüz hazır değil */ }
    });
  }
  $('btnSettingsApply') && $('btnSettingsApply').addEventListener('click', () => {
    applySettings().catch(() => {});
  });
  $('btnSettingsReset') && $('btnSettingsReset').addEventListener('click', () => {
    writeForm(cfg || {});
  });

  $('btnMin').addEventListener('click', () => window.AB.win.minimize());
  $('btnMax').addEventListener('click', () => window.AB.win.maximize());
  $('btnClose').addEventListener('click', () => window.AB.win.close());

  /* indirme ilerlemesi */
  window.AB.onDownload(rec => {
    if (!$('panelModal').hidden && $('panelTitle').textContent === 'İndirilenler') renderDownloads();
  });

  document.addEventListener('keydown', e => {
    const ctrl = e.ctrlKey || e.metaKey;
    const k = e.key.toLowerCase();
    if (ctrl && !e.shiftKey && k === 't') { e.preventDefault(); createTab(NEWTAB_URL); }
    else if (ctrl && e.shiftKey && k === 'n') { e.preventDefault(); createTab('about:blank', { private: true }); }
    else if (ctrl && k === 'w') { e.preventDefault(); if (activeId) closeTab(activeId); }
    else if (ctrl && k === 'l') { e.preventDefault(); $('omni').focus(); }
    else if (ctrl && k === 'd') { e.preventDefault(); toggleBookmark(); }
    else if (ctrl && k === 'h') { e.preventDefault(); openPanel('history'); }
    else if (ctrl && k === 'j') { e.preventDefault(); openPanel('downloads'); }
    else if (ctrl && k === 'f') { e.preventDefault(); openPanel('tabs'); }
    else if (ctrl && e.shiftKey && k === 'p') { e.preventDefault(); openVault(); }
    else if (e.key === 'F5') { e.preventDefault(); const t = activeTab(); if (t) t.view.reload(); }
    else if (e.key === 'Escape') closeAll();
    else keySound();
  });

  window.AB.onOpenTab(url => createTab(url));
  /* Yeni sekme sayfasındaki arama çubuğundan gelen gezinme isteği */
  if (window.AB.onNavigateTo) window.AB.onNavigateTo(text => goFromText(text));
}

/* ---------------- başlangıç ---------------- */
(async function boot() {
  if (!window.AB) window.AB = {};
  /* Ayarlar okunamazsa bile tarayıcı açılır: varsayılanlarla devam et.
     (Köprü yoksa/gecikirse beyaz ekranda kalmak kabul edilemez.) */
  try {
    cfg = await window.AB.settings.get();
  } catch {
    cfg = { theme: 'orange-flat', blockAds: true, search: 'google', translateTo: 'tr', homepage: 'https://www.google.com', startup: 'newtab' };
  }
  try { applyTheme(cfg.theme); } catch { /* yok */ }
  $('btnShield').classList.toggle('off', !cfg.blockAds);
  await loadBookmarks().catch(() => {});
  await loadProfile().catch(() => {});
  bind();
  chillApply();

  /* Kısayollar artık yeni sekme sayfasında (dashboard.js → #dashLinks). */

  /* dashboard.js hızlı erişim kısayolları bu tarayıcıda açsın */
  window.AB.navigate = navigate;

  /* tek sekme: zaten açılmışsa ikinci kez açma */
  if (!tabs.length) {
    if (cfg.startup === 'home') navigate(cfg.homepage);
    else createTab(NEWTAB_URL);
  }
  $('omni').focus();
})();
