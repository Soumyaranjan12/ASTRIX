const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("astrix", {
  version: () => ipcRenderer.invoke("app:version"),
  create: (url) => ipcRenderer.invoke("browser:create", url),
  list: () => ipcRenderer.invoke("browser:list"),
  active: () => ipcRenderer.invoke("browser:active"),
  activate: (id) => ipcRenderer.invoke("browser:activate", id),
  reorderTabs: (sourceId, targetId) => ipcRenderer.invoke("browser:reorder", { sourceId, targetId }),
  close: (id) => ipcRenderer.invoke("browser:close", id),
  navigate: (id, url) => ipcRenderer.invoke("browser:navigate", { id, url }),
  back: (id) => ipcRenderer.invoke("browser:back", id),
  forward: (id) => ipcRenderer.invoke("browser:forward", id),
  reload: (id) => ipcRenderer.invoke("browser:reload", id),
  findInPage: (id, text, forward = true, findNext = true) => ipcRenderer.invoke("browser:find", { id, text, forward, findNext }),
  stopFindInPage: (id) => ipcRenderer.invoke("browser:stop-find", id),
  setBounds: (bounds) => ipcRenderer.invoke("browser:bounds", bounds),
  bookmarks: () => ipcRenderer.invoke("library:bookmarks"),
  addBookmark: (url, title) => ipcRenderer.invoke("library:add-bookmark", { url, title }),
  removeBookmark: (id) => ipcRenderer.invoke("library:remove-bookmark", id),
  history: () => ipcRenderer.invoke("library:history"),
  clearHistory: () => ipcRenderer.invoke("library:clear-history"),
  downloads: () => ipcRenderer.invoke("library:downloads"),
  openDownload: (id) => ipcRenderer.invoke("library:open-download", id),
  onChanged: (callback) => {
    const listener = (_event, tabs) => callback(tabs);
    ipcRenderer.on("browser:changed", listener);
    return () => ipcRenderer.removeListener("browser:changed", listener);
  },
  onDownloadsChanged: (callback) => {
    const listener = (_event, downloads) => callback(downloads);
    ipcRenderer.on("library:downloads", listener);
    return () => ipcRenderer.removeListener("library:downloads", listener);
  },
  onHistoryChanged: (callback) => {
    const listener = (_event, history) => callback(history);
    ipcRenderer.on("library:history", listener);
    return () => ipcRenderer.removeListener("library:history", listener);
  }
});
