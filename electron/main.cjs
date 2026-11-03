const { app, BrowserWindow, WebContentsView, ipcMain, session } = require("electron");
const path = require("node:path");
const { randomUUID } = require("node:crypto");

let win;
const tabs = new Map();
let activeId = null;
let contentBounds = { x: 0, y: 150, width: 900, height: 600 };

function normalizeUrl(raw) {
  const value = raw.includes("://") ? raw : "https://" + raw;
  const parsed = new URL(value);
  if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("Only HTTP and HTTPS addresses are supported.");
  return parsed.toString();
}
function publishTabs() {
  if (win && !win.isDestroyed()) win.webContents.send("browser:changed", listTabs());
}
function listTabs() {
  return [...tabs.entries()].map(([id, view]) => ({
    id, url: view.webContents.getURL(), title: view.webContents.getTitle(),
    active: id === activeId, loading: view.webContents.isLoading()
  }));
}
function layoutViews() {
  for (const [id, view] of tabs) {
    view.setBounds(id === activeId ? contentBounds : { x: 0, y: 0, width: 0, height: 0 });
  }
}
function activateTab(id) {
  if (!tabs.has(id)) return false;
  activeId = id;
  layoutViews();
  publishTabs();
  return true;
}
async function createTab(rawUrl) {
  const url = normalizeUrl(String(rawUrl));
  const id = randomUUID();
  const view = new WebContentsView({
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, partition: "persist:astrix" }
  });
  tabs.set(id, view);
  win.contentView.addChildView(view);
  view.webContents.setWindowOpenHandler(({ url: target }) => {
    void createTab(target);
    return { action: "deny" };
  });
  view.webContents.on("will-navigate", (event, target) => {
    try { normalizeUrl(target); } catch { event.preventDefault(); }
  });
  for (const event of ["page-title-updated", "did-navigate", "did-navigate-in-page", "did-finish-load", "did-fail-load"]) {
    view.webContents.on(event, publishTabs);
  }
  await view.webContents.loadURL(url);
  activeId = id;
  layoutViews();
  publishTabs();
  return { id, url: view.webContents.getURL(), title: view.webContents.getTitle() };
}
function createWindow() {
  win = new BrowserWindow({
    width: 1440, height: 920, minWidth: 980, minHeight: 640, backgroundColor: "#09090b",
    title: "ASTRIX",
    webPreferences: { preload: path.join(__dirname, "preload.cjs"), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  if (app.isPackaged) void win.loadFile(path.join(__dirname, "../dist/index.html"));
  else void win.loadURL("http://127.0.0.1:5173");
  win.on("closed", () => { win = null; });
}

ipcMain.handle("app:version", () => app.getVersion());
ipcMain.handle("browser:create", (_event, url) => createTab(url));
ipcMain.handle("browser:list", listTabs);
ipcMain.handle("browser:active", () => activeId);
ipcMain.handle("browser:activate", (_event, id) => activateTab(String(id)));
ipcMain.handle("browser:close", (_event, id) => {
  const key = String(id);
  const view = tabs.get(key);
  if (!view) return false;
  win.contentView.removeChildView(view);
  view.webContents.close();
  tabs.delete(key);
  if (activeId === key) activeId = tabs.keys().next().value || null;
  layoutViews();
  publishTabs();
  return true;
});
ipcMain.handle("browser:navigate", async (_event, { id, url }) => {
  const view = tabs.get(String(id));
  if (!view) throw new Error("This tab no longer exists.");
  await view.webContents.loadURL(normalizeUrl(String(url)));
  return true;
});
ipcMain.handle("browser:back", (_event, id) => {
  const view = tabs.get(String(id));
  if (view && view.webContents.canGoBack()) view.webContents.goBack();
});
ipcMain.handle("browser:forward", (_event, id) => {
  const view = tabs.get(String(id));
  if (view && view.webContents.canGoForward()) view.webContents.goForward();
});
ipcMain.handle("browser:reload", (_event, id) => {
  const view = tabs.get(String(id));
  if (view) view.webContents.reload();
});
ipcMain.handle("browser:bounds", (_event, bounds) => {
  contentBounds = {
    x: Math.max(0, Math.floor(bounds.x)), y: Math.max(0, Math.floor(bounds.y)),
    width: Math.max(0, Math.floor(bounds.width)), height: Math.max(0, Math.floor(bounds.height))
  };
  layoutViews();
});

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  createWindow();
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
