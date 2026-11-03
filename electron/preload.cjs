const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("astrix", {
  version: () => ipcRenderer.invoke("app:version"),
  create: (url) => ipcRenderer.invoke("browser:create", url),
  list: () => ipcRenderer.invoke("browser:list"),
  active: () => ipcRenderer.invoke("browser:active"),
  activate: (id) => ipcRenderer.invoke("browser:activate", id),
  close: (id) => ipcRenderer.invoke("browser:close", id),
  navigate: (id, url) => ipcRenderer.invoke("browser:navigate", { id, url }),
  back: (id) => ipcRenderer.invoke("browser:back", id),
  forward: (id) => ipcRenderer.invoke("browser:forward", id),
  reload: (id) => ipcRenderer.invoke("browser:reload", id),
  setBounds: (bounds) => ipcRenderer.invoke("browser:bounds", bounds),
  onChanged: (callback) => {
    const listener = (_event, tabs) => callback(tabs);
    ipcRenderer.on("browser:changed", listener);
    return () => ipcRenderer.removeListener("browser:changed", listener);
  }
});
