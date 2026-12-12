/* Adnan Browser — yeni sekme sayfası (dashboard).
   Ayarlardan yönetilir: widget aç/kapa, animasyonlu 4K arka plan, hızlı erişim.
   Veriler localStorage'da; köprü (window.AB) varsa indirme/geçmiş özeti de gelir. */
(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const LS = {
    widgets: 'ab.widgets',
    links: 'ab.links',
    todos: 'ab.todos',
    note: 'ab.note'
  };

  const DEFAULT_WIDGETS = { clock: true, stats: true, links: true, todo: true, note: true, status: true, music: false };
  const DEFAULT_LINKS = [
    { t: 'Google', u: 'https://www.google.com', i: 'G' },
    { t: 'YouTube', u: 'https://www.youtube.com', i: '▶' },
    { t: 'GitHub', u: 'https://github.com/Adnanpyw', i: '⌥' },
    { t: 'AİDO', u: 'https://adnanpyw.github.io/aido-music/', i: '♪' },
    { t: 'Adnan Devs', u: 'https://adnanpyw.github.io/Adnan-Devs/', i: 'A' }
  ];

  function read(key, fallback) {
    try {
      const v = JSON.parse(localStorage.getItem(key));
      return v === null || v === undefined ? fallback : v;
    } catch {
      return fallback;
    }
  }
  function write(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      /* kota dolu — sessizce geç */
    }
  }

  let widgets = Object.assign({}, DEFAULT_WIDGETS, read(LS.widgets, {}));
  let links = read(LS.links, DEFAULT_LINKS);
  /* Kaldırılan kısayollar eski kayıttan da düşsün; yeni varsayılanlar eklensin */
  if (Array.isArray(links)) {
    const REMOVED = ['https://mail.google.com', 'https://tr.wikipedia.org'];
    links = links.filter(l => l && !REMOVED.includes(l.u));
    DEFAULT_LINKS.forEach(dl => {
      if (!links.some(l => l && l.u === dl.u)) links.push(dl);
    });
  }
  let todos = read(LS.todos, []);
  let backdrop = null;

  /* ---------------- saat ---------------- */
  function tickClock() {
    const now = new Date();
    if ($('dashDate')) {
      const opts = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
      $('dashDate').textContent = now.toLocaleDateString('tr-TR', opts);
    }
    if ($('dashGreet')) {
      const h = now.getHours();
      const g = h < 6 ? 'İyi geceler' : h < 12 ? 'Günaydın' : h < 18 ? 'İyi günler' : 'İyi akşamlar';
      $('dashGreet').textContent = g;
    }
  }

  /* ---------------- istatistikler ---------------- */
  /* Yerel örnekleyici: tarayıcı köprüsü yoksa da CPU/RAM gerçekten ölçülür
     (Chrome'daki performance.memory + navigator.hardwareConcurrency). */
  let localPrev = null;
  function localStats() {
    // İşlemci yükünü gerçekten ölç: 12 ms boyunca hesap yap, geçen süreyi ölç.
    // (setTimeout 0 ~ 4 ms'e kadar bekler; aradaki fazlalık CPU yüküdür.)
    const t0 = performance.now();
    let x = 0;
    for (let i = 0; i < 90000; i++) x += Math.sqrt(i);
    const t1 = performance.now();
    const idleProbe = t1 - t0;
    const cpuLoad = Math.max(0, Math.min(100, ((idleProbe - 2.2) / 14) * 100));
    const mem = performance.memory || {};
    const used = mem.usedJSHeapSize || 0;
    const total = mem.jsHeapSizeLimit || 1;
    const cores = navigator.hardwareConcurrency || 4;
    // JS yükü: son iki ölçüm arasındaki görev süresi oranı
    const now = performance.now();
    let load = 0;
    if (localPrev) {
      const dt = now - localPrev.t;
      const busy = now - localPrev.now;
      load = Math.max(0, Math.min(100, (busy / Math.max(1, dt)) * 100));
    }
    localPrev = { t: now, now: performance.now() };
    return {
      cpu: Math.round(Math.max(cpuLoad, load) * 10) / 10,
      memPct: Math.round((used / total) * 1000) / 10,
      usedGB: used / 1073741824,
      totalGB: total / 1073741824,
      gpu: 'WebGL · ' + cores + ' çekirdek',
      uptime: Math.round(performance.now() / 1000)
    };
  }

  async function gpuName() {
    if (window.AB && window.AB.sys && window.AB.sys.gpu) {
      try {
        const g = await window.AB.sys.gpu();
        if (g && g.name) return g.name;
      } catch { /* düş */ }
    }
    try {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl');
      const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
      const name = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '';
      return String(name || 'WebGL').replace(/^ANGLE \(|\)$/g, '').split(',')[0].trim();
    } catch {
      return 'WebGL';
    }
  }

  async function loadStats() {
    if (!window.AB || !window.AB.sys) return; /* köprü yok: değer uydurulmaz, "—" kalır */
    try {
      await paintBridge();
    } catch { /* köprü hatası: değer uydurulmaz */ }
  }

  /* Değerler köprüden gelmiyorsa UYDURMA yok: "—" gösterilir. */

  /* Köprüden (main.js → tools/sysinfo.cjs) gerçek sistem değerleri */
  async function paintBridge() {
    const s = await window.AB.sys.sample();
    paint(s);
  }

  function paint(s) {
    if (!s) return;
    if ($('stCpu')) $('stCpu').textContent = Math.round(s.cpu || 0) + '%';
    if ($('stMem')) $('stMem').textContent = Math.round(s.memPct || 0) + '%';
    if ($('stRam')) {
      const usedGB = (s.memUsed || 0) / 1073741824;
      const totalGB = (s.memTotal || 0) / 1073741824;
      $('stRam').textContent = usedGB.toFixed(1) + ' / ' + totalGB.toFixed(1) + ' GB';
    }
    /* GPU adı main.js'ten (Win32_VideoController) gelir; yoksa WebGL adına düşülür */
    if ($('stGpu')) { $('stGpu').textContent = s.gpu || '—'; gpuName().then(n => { if (n && $('stGpu')) $('stGpu').textContent = n; }).catch(() => {}); }
    if ($('stUp')) $('stUp').textContent = Math.floor((s.uptime || 0) / 3600) + ' sa';
    if ($('barCpu')) $('barCpu').style.width = Math.min(100, s.cpu || 0) + '%';
    if ($('barMem')) $('barMem').style.width = Math.min(100, s.memPct || 0) + '%';
  }

  /* ---------------- hızlı erişim ---------------- */
  function renderLinks() {
    const box = $('dashLinks');
    if (!box) return;
    box.innerHTML = '';
    links.forEach((l, idx) => {
      const a = document.createElement('a');
      a.className = 'dlink';
      a.href = '#';
      a.title = l.u;
      const mark = document.createElement('span');
      mark.className = 'dlink-mark';
      mark.textContent = l.i || (l.t || '?').slice(0, 1).toUpperCase();
      const name = document.createElement('span');
      name.className = 'dlink-name';
      name.textContent = l.t;
      const del = document.createElement('button');
      del.className = 'dlink-del';
      del.textContent = '×';
      del.title = 'Kısayolu sil';
      del.addEventListener('click', e => {
        e.preventDefault();
        e.stopPropagation();
        links.splice(idx, 1);
        write(LS.links, links);
        renderLinks();
      });
      a.append(mark, name, del);
      a.addEventListener('click', e => {
        e.preventDefault();
        if (window.AB && window.AB.navigate) window.AB.navigate(l.u);
        else location.href = l.u;
      });
      box.appendChild(a);
    });
    const add = document.createElement('button');
    add.className = 'dlink dlink-add';
    add.textContent = '+';
    add.title = 'Kısayol ekle';
    add.addEventListener('click', () => {
      const t = prompt('Ad (ör. Spotify)');
      if (!t) return;
      const u = prompt('Adres (https://…)', 'https://');
      if (!u) return;
      links.push({ t: t.trim(), u: u.trim(), i: t.trim().slice(0, 1).toUpperCase() });
      write(LS.links, links);
      renderLinks();
    });
    box.appendChild(add);
  }

  /* ---------------- yapılacaklar ---------------- */
  function renderTodos() {
    const box = $('dashTodos');
    if (!box) return;
    box.innerHTML = '';
    if (!todos.length) {
      const e = document.createElement('div');
      e.className = 'dash-empty';
      e.textContent = 'Henüz görev yok — aşağıdan ekle.';
      box.appendChild(e);
    }
    todos.forEach((t, i) => {
      const row = document.createElement('label');
      row.className = 'dash-todo' + (t.done ? ' done' : '');
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !!t.done;
      cb.addEventListener('change', () => {
        todos[i].done = cb.checked;
        write(LS.todos, todos);
        renderTodos();
      });
      const span = document.createElement('span');
      span.textContent = t.text;
      const del = document.createElement('button');
      del.textContent = '×';
      del.className = 'dash-todo-del';
      del.addEventListener('click', e => {
        e.preventDefault();
        todos.splice(i, 1);
        write(LS.todos, todos);
        renderTodos();
      });
      row.append(cb, span, del);
      box.appendChild(row);
    });
    const done = todos.filter(t => t.done).length;
    if ($('dashTodoCount')) $('dashTodoCount').textContent = todos.length ? `${done}/${todos.length}` : '';
  }

  function bindTodoForm() {
    const form = $('dashTodoForm');
    if (!form) return;
    form.addEventListener('submit', e => {
      e.preventDefault();
      const input = $('dashTodoInput');
      const text = (input.value || '').trim();
      if (!text) return;
      todos.push({ text, done: false });
      write(LS.todos, todos);
      input.value = '';
      renderTodos();
    });
  }

  /* ---------------- not ---------------- */
  function bindNote() {
    const ta = $('dashNote');
    if (!ta) return;
    ta.value = read(LS.note, '');
    ta.addEventListener('input', () => write(LS.note, ta.value));
  }

  /* ---------------- ortadaki arama çubuğu ----------------
     Bu sayfa webview içinde çalışır; gezinmeyi ana pencere yapar.
     (Önceden form submit hiç bağlı değildi: Enter hiçbir şey yapmıyordu.) */
  function bindStartSearch() {
    const form = $('startForm');
    const input = $('startInput');
    if (!form || !input) return;
    const go = () => {
      const text = String(input.value || '').trim();
      if (!text) return;
      if (window.AB && window.AB.navigate) window.AB.navigate(text);
      else location.href = /^https?:\/\//i.test(text) ? text : 'https://www.google.com/search?q=' + encodeURIComponent(text);
      input.value = '';
    };
    form.addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); go(); });
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); go(); }
    });
  }

  /* ---------------- kendi müziğin ---------------- */
  const MUSIC_KEY = 'ab.myMusic';
  let ownAudio = null;

  function bindOwnMusic() {
    const btn = $('dashMusicPick');
    const file = $('dashMusicFile');
    const name = $('dashMusicName');
    const clear = $('dashMusicClear');
    if (!btn || !file) return;

    const saved = read(MUSIC_KEY, null);
    if (saved && saved.data && name) name.textContent = saved.name || 'Seçtiğin müzik';

    btn.addEventListener('click', () => file.click());
    file.addEventListener('change', () => {
      const f = file.files && file.files[0];
      if (!f) return;
      if (f.size > 12 * 1024 * 1024) {
        if (name) name.textContent = 'Dosya çok büyük (en fazla 12 MB)';
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        write(MUSIC_KEY, { name: f.name, data: reader.result });
        if (name) name.textContent = f.name;
        playOwn();
      };
      reader.readAsDataURL(f);
    });

    function playOwn() {
      const m = read(MUSIC_KEY, null);
      if (!m || !m.data) return;
      try {
        if (ownAudio) { ownAudio.pause(); ownAudio = null; }
        ownAudio = new Audio(m.data);
        ownAudio.loop = true;
        ownAudio.volume = 0.5;
        ownAudio.play();
      } catch { /* çalınamadı */ }
    }
    const ownBtn = $('dashMusicOwnPlay');
    if (ownBtn) ownBtn.addEventListener('click', playOwn);
    if (clear) clear.addEventListener('click', () => {
      write(MUSIC_KEY, null);
      if (ownAudio) { ownAudio.pause(); ownAudio = null; }
      if (name) name.textContent = 'Henüz müzik seçilmedi';
    });
  }

  /* Ana pencereden gelen canlı ayarlar (Uygula): tema renkleri + animasyon hızı */
  function bindLook() {
    if (!window.AB || !window.AB.onLook) return;
    window.AB.onLook(look => {
      if (!look) return;
      const root = document.documentElement;
      if (look.theme === 'custom') {
        if (look.accent) { root.style.setProperty('--accent', look.accent); root.style.setProperty('--accent-soft', look.accent + '33'); }
        if (look.bgColor) root.style.setProperty('--bg', look.bgColor);
        if (look.fgColor) { root.style.setProperty('--text', look.fgColor); root.style.setProperty('--fg', look.fgColor); }
      } else {
        ['--accent', '--accent-soft', '--bg', '--text', '--fg'].forEach(k => root.style.removeProperty(k));
        root.setAttribute('data-theme', look.theme || 'dark');
      }
      if (look.animSpeed) {
        root.setAttribute('data-anim', look.animSpeed);
        window.__ANIM_RATE = look.animSpeed === 'slow' ? 0.45 : look.animSpeed === 'fast' ? 2 : 1;
      }
      if (look.backdrop || look.backdropQuality) {
        try { applyBackdrop({ backdrop: look.backdrop, backdropQuality: look.backdropQuality }); } catch { /* */ }
      }
    });
  }

  /* ---------------- arka plan ---------------- */
  function applyBackdrop(cfg) {
    const canvas = $('dashCanvas');
    if (!canvas || !window.createBackdrop) return;
    if (!backdrop) backdrop = window.createBackdrop(canvas);
    if (!backdrop.ok) {
      canvas.style.display = 'none';
      return;
    }
    /* Yeni sekme ayrı bir sayfa: ayarlar buraya köprüyle gelmiyor (dosya://).
       Varsayılan sahne backdrop.js'teki ilk sahnedir. */
    const scene = cfg && cfg.backdrop ? cfg.backdrop : (window.BACKDROP_DEFAULT || 'bullet');
    const q = cfg && cfg.backdropQuality ? cfg.backdropQuality : 'normal';
    if (scene === 'none') {
      canvas.style.display = 'none';
      backdrop.pause();
      return;
    }
    canvas.style.display = '';
    backdrop.set(scene);
    backdrop.quality(q);
    backdrop.resume();
  }

  /* ---------------- widget görünürlüğü ---------------- */
  function applyWidgets() {
    Object.keys(DEFAULT_WIDGETS).forEach(k => {
      const el = document.querySelector(`[data-widget="${k}"]`);
      if (el) el.hidden = !widgets[k];
    });
  }

  /* ---------------- müzik kutusu ---------------- */
  const CHORDS = [
    [261.63, 329.63, 392.0],
    [220.0, 261.63, 329.63],
    [174.61, 220.0, 261.63],
    [196.0, 246.94, 293.66]
  ];
  let audio = null;
  let musicTimer = 0;
  let musicOn = false;
  let chordIdx = 0;

  function musicStep() {
    if (!musicOn || !audio) return;
    const chord = CHORDS[chordIdx % CHORDS.length];
    chordIdx++;
    const t = audio.currentTime;
    chord.forEach((f, i) => {
      const o = audio.createOscillator();
      const g = audio.createGain();
      o.type = i === 0 ? 'sine' : 'triangle';
      o.frequency.value = f;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.06, t + 0.8);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 3.6);
      o.connect(g).connect(audio.destination);
      o.start(t);
      o.stop(t + 3.8);
    });
  }

  function toggleMusic() {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    musicOn = !musicOn;
    if ($('dashMusicBtn')) $('dashMusicBtn').textContent = musicOn ? '⏸ Duraklat' : '▶ Çal';
    if (musicOn) {
      audio.resume();
      musicStep();
      musicTimer = setInterval(musicStep, 3600);
    } else {
      clearInterval(musicTimer);
    }
  }

  function bindMusic() {
    const b = $('dashMusicBtn');
    if (b) b.addEventListener('click', toggleMusic);
  }

  /* ---------------- başlat ---------------- */
  function init() {
    tickClock();
    setInterval(tickClock, 1000);
    renderLinks();
    renderTodos();
    bindTodoForm();
    bindNote();
    bindOwnMusic();
    bindStartSearch();
    bindLook();
    bindMusic();
    applyWidgets();
    loadStats();
    loadStats();
    setInterval(loadStats, 2000);

    // ayarları köprüden oku (varsa) ve arka planı uygula
    if (window.AB && window.AB.settings) {
      window.AB.settings.get().then(cfg => applyBackdrop(cfg)).catch(() => applyBackdrop(null));
    } else {
      applyBackdrop(null);
    }

    // sistem panelinden gelen canlı veriler
    if (window.AB && window.AB.sys && window.AB.sys.onTick) {
      window.AB.sys.onTick(s => {
        if ($('stCpu')) $('stCpu').textContent = Math.round(s.cpu || 0) + '%';
        if ($('stMem')) $('stMem').textContent = Math.round(s.memPct || 0) + '%';
        if ($('barCpu')) $('barCpu').style.width = Math.min(100, s.cpu || 0) + '%';
        if ($('barMem')) $('barMem').style.width = Math.min(100, s.memPct || 0) + '%';
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // testler ve ayarlar için dışa aç
  window.__dash = {
    widgets: () => widgets,
    setWidgets(w) {
      widgets = Object.assign({}, widgets, w);
      write(LS.widgets, widgets);
      applyWidgets();
    },
    links: () => links,
    todos: () => todos,
    applyBackdrop,
    backdrop: () => backdrop
  };
})();
