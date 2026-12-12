/* Adnan Browser — köprü (renderer ile ana süreç arasında).
   contextIsolation açık olduğu için sayfaya yalnız bu sınırlı API verilir. */
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('AB', {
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
  app: {
    openExternal: url => ipcRenderer.invoke('app:open-external', url),
    copy: text => ipcRenderer.invoke('app:copy', text),
    quit: () => ipcRenderer.invoke('app:quit')
  },
  win: {
    minimize: () => ipcRenderer.invoke('win:minimize'),
    maximize: () => ipcRenderer.invoke('win:maximize'),
    close: () => ipcRenderer.invoke('win:close')
  },
  onOpenTab: cb => ipcRenderer.on('open-tab', (_e, url) => cb(url))
});
