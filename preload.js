/* Adnan Browser — köprü (renderer ile ana süreç arasında).
   contextIsolation açık olduğu için sayfaya yalnız bu sınırlı API verilir. */
const { contextBridge, ipcRenderer } = require('electron');

/* Ana pencere "Uygula" dediğinde açık sekmelere gönderilen arayüz ayarları */
const lookListeners = [];
ipcRenderer.on('look', (_e, look) => {
  lookListeners.forEach(fn => { try { fn(look); } catch { /* */ } });
});

contextBridge.exposeInMainWorld('AB', {
  onLook: fn => { if (typeof fn === 'function') lookListeners.push(fn); },
  settings: {
    get: () => ipcRenderer.invoke('settings:get'),
    set: patch => ipcRenderer.invoke('settings:set', patch)
  },
  bookmarks: {
    get: () => ipcRenderer.invoke('bookmarks:get'),
    set: list => ipcRenderer.invoke('bookmarks:set', list)
  },
  vault: {
    status: () => ipcRenderer.invoke('vault:status'),
    create: master => ipcRenderer.invoke('vault:create', master),
    unlock: master => ipcRenderer.invoke('vault:unlock', master),
    lock: () => ipcRenderer.invoke('vault:lock'),
    list: () => ipcRenderer.invoke('vault:list'),
    reveal: id => ipcRenderer.invoke('vault:reveal', id),
    add: entry => ipcRenderer.invoke('vault:add', entry),
    remove: id => ipcRenderer.invoke('vault:remove', id)
  },
  profile: {
    get: () => ipcRenderer.invoke('profile:get'),
    set: p => ipcRenderer.invoke('profile:set', p)
  },
  history: {
    list: q => ipcRenderer.invoke('history:list', q),
    add: e => ipcRenderer.invoke('history:add', e),
    remove: at => ipcRenderer.invoke('history:remove', at),
    clear: () => ipcRenderer.invoke('history:clear')
  },
  downloads: {
    list: () => ipcRenderer.invoke('downloads:list'),
    remove: id => ipcRenderer.invoke('downloads:remove', id),
    clear: () => ipcRenderer.invoke('downloads:clear'),
    open: p => ipcRenderer.invoke('downloads:open', p),
    folder: () => ipcRenderer.invoke('downloads:folder')
  },
  ext: {
    list: () => ipcRenderer.invoke('ext:list'),
    save: ext => ipcRenderer.invoke('ext:save', ext),
    remove: id => ipcRenderer.invoke('ext:remove', id)
  },
  translate: (text, to) => ipcRenderer.invoke('translate', { text, to }),
  sys: {
    sample: () => ipcRenderer.invoke('sys:sample'),
    gpu: () => ipcRenderer.invoke('sys:gpu')
  },
  about: () => ipcRenderer.invoke('about:info'),
  app: {
    openExternal: url => ipcRenderer.invoke('app:open-external', url),
    copy: text => ipcRenderer.invoke('app:copy', text),
    quit: () => ipcRenderer.invoke('app:quit'),
    newWindow: () => ipcRenderer.invoke('app:new-window')
  },
  win: {
    minimize: () => ipcRenderer.invoke('win:minimize'),
    maximize: () => ipcRenderer.invoke('win:maximize'),
    close: () => ipcRenderer.invoke('win:close')
  },
  onOpenTab: cb => ipcRenderer.on('open-tab', (_e, url) => cb(url)),
  /* Yeni sekme sayfasındaki arama çubuğu: gezinmeyi ana pencere yapar */
  navigate: text => {
    /* Webview içinden ana sürece mesaj: pencere tarafı gezinmeyi yapar */
    try { ipcRenderer.send('ab-navigate', String(text || '')); return true; } catch { return false; }
  },
  onDownload: cb => ipcRenderer.on('dl-progress', (_e, rec) => cb(rec)),
  onNavigateTo: cb => ipcRenderer.on('navigate-to', (_e, text) => cb(text))
});
