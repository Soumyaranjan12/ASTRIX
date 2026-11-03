const { app, BrowserWindow, WebContentsView, ipcMain, session, shell } = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const { randomUUID } = require("node:crypto");

let win;
const tabs = new Map();
let activeId = null;
let contentBounds = { x: 0, y: 150, width: 900, height: 600 };
let storePath;
let store = { bookmarks: [], history: [], downloads: [], session: [] };
let restoringSession = false;
let sessionRestorePromise = Promise.resolve();

function normalizeUrl(raw) {
  const value = raw.includes("://") ? raw : "https://" + raw;
  const parsed = new URL(value);
  if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("Only HTTP and HTTPS addresses are supported.");
  return parsed.toString();
}
function resolveAddress(raw) {
  const input = String(raw).trim();
  if (!input) throw new Error("Enter a website address or search query.");
  if (/^https?:\/\//i.test(input)) return normalizeUrl(input);
  const looksLikeHost = !/\s/.test(input) && /^(localhost|127(?:\.\d{1,3}){3}|(?:\d{1,3}\.){3}\d{1,3}|[\w-]+(?:\.[\w-]+)+)(?::\d+)?(?:\/.*)?$/i.test(input);
  if (looksLikeHost) return normalizeUrl("https://" + input);
  return normalizeUrl("https://www.google.com/search?q=" + encodeURIComponent(input));
}
function persistStore() {
  if (!storePath) return;
  try {
    const temp = storePath + ".tmp";
    fs.writeFileSync(temp, JSON.stringify(store, null, 2), "utf8");
    fs.renameSync(temp, storePath);
  } catch (error) {
    console.error("Could not persist browser data:", error);
  }
}
async function loadStore() {
  storePath = path.join(app.getPath("userData"), "browser-data.json");
  try {
    const parsed = JSON.parse(fs.readFileSync(storePath, "utf8"));
    store = {
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      history: Array.isArray(parsed.history) ? parsed.history : [],
      downloads: Array.isArray(parsed.downloads) ? parsed.downloads : [],
      session: Array.isArray(parsed.session) ? parsed.session : []
    };
  } catch { await persistStore(); }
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
function publishDownloads() {
  if (win && !win.isDestroyed()) win.webContents.send("library:downloads", store.downloads);
}
function saveSession() {
  if (restoringSession) return;
  store.session = listTabs().filter(tab => /^https?:/.test(tab.url)).map(tab => ({ url: tab.url, title: tab.title, active: tab.active }));
  void persistStore();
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
  saveSession();
  return true;
}
function recordVisit(url, title) {
  if (!/^https?:/.test(url)) return;
  store.history.unshift({ id: randomUUID(), url, title: title || url, visitedAt: Date.now() });
  store.history = store.history.slice(0, 2000);
  void persistStore();
  if (win && !win.isDestroyed()) win.webContents.send("library:history", store.history);
}
async function createTab(rawUrl, { activate = true, record = true } = {}) {
  const url = resolveAddress(rawUrl);
  const id = randomUUID();
  const view = new WebContentsView({
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, partition: "persist:astrix" }
  });
  tabs.set(id, view);
  win.contentView.addChildView(view);
  view.webContents.setWindowOpenHandler(({ url: target }) => {
    void createTab(target).catch(error => console.warn("Blocked popup:", error.message));
    return { action: "deny" };
  });
  view.webContents.on("will-navigate", (event, target) => {
    try { normalizeUrl(target); } catch { event.preventDefault(); }
  });
  view.webContents.on("did-navigate", (_event, target) => {
    if (record) recordVisit(target, view.webContents.getTitle());
    publishTabs();
    saveSession();
  });
  view.webContents.on("page-title-updated", () => {
    const currentUrl = view.webContents.getURL();
    const recentVisit = store.history.find(entry => entry.url === currentUrl);
    if (recentVisit) { recentVisit.title = view.webContents.getTitle() || currentUrl; void persistStore(); if (win && !win.isDestroyed()) win.webContents.send("library:history", store.history); }
    publishTabs();
    saveSession();
  });
  for (const event of ["did-navigate-in-page", "did-finish-load", "did-fail-load"]) {
    view.webContents.on(event, () => { publishTabs(); saveSession(); });
  }
  try {
    await view.webContents.loadURL(url);
  } catch (error) {
    if (tabs.has(id)) {
      win.contentView.removeChildView(view);
      view.webContents.close();
      tabs.delete(id);
    }
    throw error;
  }
  if (activate) activeId = id;
  layoutViews();
  publishTabs();
  saveSession();
  return { id, url: view.webContents.getURL(), title: view.webContents.getTitle() };
}
function attachDownloadHandling() {
  const partition = session.fromPartition("persist:astrix");
  partition.on("will-download", (_event, item) => {
    const id = randomUUID();
    const download = {
      id,
      filename: item.getFilename(),
      url: item.getURL(),
      path: item.getSavePath(),
      receivedBytes: 0,
      totalBytes: item.getTotalBytes(),
      state: "progressing",
      startedAt: Date.now()
    };
    store.downloads.unshift(download);
    store.downloads = store.downloads.slice(0, 300);
    const update = () => {
      download.receivedBytes = item.getReceivedBytes();
      download.totalBytes = item.getTotalBytes();
      download.path = item.getSavePath();
      void persistStore();
      publishDownloads();
    };
    item.on("updated", (_event, state) => {
      if (state === "interrupted") download.state = "interrupted";
      update();
    });
    item.once("done", (_event, state) => {
      download.state = state === "completed" ? "completed" : state === "cancelled" ? "cancelled" : "failed";
      update();
    });
    void persistStore();
    publishDownloads();
  });
}
async function restoreSession() {
  if (restoringSession || !store.session.length) return;
  restoringSession = true;
  const saved = store.session.slice(0, 20);
  const activeIndex = Math.max(0, saved.findIndex(tab => tab.active));
  for (let i = 0; i < saved.length; i++) {
    try { await createTab(saved[i].url, { activate: i === activeIndex, record: false }); }
    catch (error) { console.warn("Could not restore tab:", saved[i].url, error); }
  }
  if (!activeId && tabs.size) activeId = tabs.keys().next().value;
  if (tabs.size && activeId) activateTab(activeId);
  restoringSession = false;
  saveSession();
}
function createWindow() {
  win = new BrowserWindow({
    width: 1440, height: 920, minWidth: 980, minHeight: 640, backgroundColor: "#09090b",
    title: "ASTRIX",
    webPreferences: { preload: path.join(__dirname, "preload.cjs"), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  if (app.isPackaged) void win.loadFile(path.join(__dirname, "../dist/index.html"));
  else void win.loadURL("http://127.0.0.1:5173");
  win.on("close", saveSession);
  win.on("closed", () => { win = null; });
}

ipcMain.handle("app:version", () => app.getVersion());
ipcMain.handle("browser:create", (_event, url) => createTab(url));
ipcMain.handle("browser:list", async () => { await sessionRestorePromise; return listTabs(); });
ipcMain.handle("browser:active", async () => { await sessionRestorePromise; return activeId; });
ipcMain.handle("browser:activate", (_event, id) => activateTab(String(id)));
ipcMain.handle("browser:reorder", (_event, { sourceId, targetId }) => {
  if (!tabs.has(String(sourceId)) || !tabs.has(String(targetId))) return false;
  const entries = [...tabs.entries()];
  const from = entries.findIndex(([id]) => id === String(sourceId));
  const to = entries.findIndex(([id]) => id === String(targetId));
  const [entry] = entries.splice(from, 1);
  entries.splice(to, 0, entry);
  tabs.clear();
  for (const [id, view] of entries) tabs.set(id, view);
  publishTabs();
  saveSession();
  return true;
});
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
  saveSession();
  return true;
});
ipcMain.handle("browser:navigate", async (_event, { id, url }) => {
  const view = tabs.get(String(id));
  if (!view) throw new Error("This tab no longer exists.");
  await view.webContents.loadURL(resolveAddress(url));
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
ipcMain.handle("browser:find", (_event, { id, text, forward, findNext }) => {
  const view = tabs.get(String(id));
  if (!view || !String(text).trim()) return;
  view.webContents.findInPage(String(text), { forward: forward !== false, findNext: Boolean(findNext) });
});
ipcMain.handle("browser:stop-find", (_event, id) => {
  const view = tabs.get(String(id));
  if (view) view.webContents.stopFindInPage("clearSelection");
});
ipcMain.handle("browser:bounds", (_event, bounds) => {
  contentBounds = {
    x: Math.max(0, Math.floor(bounds.x)), y: Math.max(0, Math.floor(bounds.y)),
    width: Math.max(0, Math.floor(bounds.width)), height: Math.max(0, Math.floor(bounds.height))
  };
  layoutViews();
});
ipcMain.handle("library:bookmarks", () => store.bookmarks);
ipcMain.handle("library:add-bookmark", async (_event, { url, title }) => {
  const safeUrl = normalizeUrl(String(url));
  const existing = store.bookmarks.find(item => item.url === safeUrl);
  if (existing) { existing.title = String(title || safeUrl); existing.updatedAt = Date.now(); }
  else store.bookmarks.unshift({ id: randomUUID(), url: safeUrl, title: String(title || safeUrl), createdAt: Date.now() });
  await persistStore();
  return store.bookmarks;
});
ipcMain.handle("library:remove-bookmark", async (_event, id) => {
  store.bookmarks = store.bookmarks.filter(item => item.id !== String(id));
  await persistStore();
  return store.bookmarks;
});
ipcMain.handle("library:history", () => store.history);
ipcMain.handle("library:clear-history", async () => {
  store.history = [];
  await persistStore();
  return store.history;
});
ipcMain.handle("library:downloads", () => store.downloads);
ipcMain.handle("library:open-download", async (_event, id) => {
  const item = store.downloads.find(download => download.id === String(id));
  if (!item || !item.path) return false;
  if (item.state === "completed") shell.showItemInFolder(item.path);
  return true;
});
app.whenReady().then(async () => {
  await loadStore();
  attachDownloadHandling();
  const denyPermissions = (_contents, _permission, callback) => callback(false);
  session.defaultSession.setPermissionRequestHandler(denyPermissions);
  session.defaultSession.setPermissionCheckHandler(() => false);
  const browserSession = session.fromPartition("persist:astrix");
  browserSession.setPermissionRequestHandler(denyPermissions);
  browserSession.setPermissionCheckHandler(() => false);
  createWindow();
  sessionRestorePromise = restoreSession();
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on("before-quit", () => { saveSession(); });
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
