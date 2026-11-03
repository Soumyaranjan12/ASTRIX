<script lang="ts">
  import { onMount, tick } from "svelte";
  import { ArrowLeft, ArrowRight, RotateCw, Search, Plus, Sparkles, MessageCircle, Workflow, FileText, Settings2, ShieldCheck, Command, Globe, X, Bookmark, BookmarkCheck, Library, Clock3, Download, Trash2, FolderOpen } from "lucide-svelte";
  import { mode } from "./lib/stores";
  import type { AstrixMode } from "./lib/types";

  type Tab = { id: string; url: string; title: string; active: boolean; loading: boolean };
  const modes = [
    { id: "help" as const, label: "Help", icon: MessageCircle, hint: "Ask about this page" },
    { id: "automate" as const, label: "Automate", icon: Workflow, hint: "Describe a task to automate" },
    { id: "summarize" as const, label: "Summarize", icon: FileText, hint: "Summarize this page" }
  ];
  const ASSISTANT_STARTUP_KEY = "astrix:assistant-on-launch";

  let tabs: Tab[] = [];
  let activeId: string | null = null;
  let address = "";
  let prompt = "";
  let status = "Local model not connected";
  let version = "0.1.0";
  let browserArea: HTMLDivElement;
  let settingsDialog: HTMLDialogElement;
  let libraryDialog: HTMLDialogElement;
  let findInput: HTMLInputElement;
  let addressInput: HTMLInputElement;
  let draggedTabId: string | null = null;
  let findOpen = false;
  let findText = "";
  let libraryTab: "bookmarks" | "history" | "downloads" = "bookmarks";
  let librarySearch = "";
  let bookmarks: Array<{ id: string; url: string; title: string; createdAt: number }> = [];
  let history: Array<{ id: string; url: string; title: string; visitedAt: number }> = [];
  let downloads: Array<{ id: string; filename: string; url: string; path: string; receivedBytes: number; totalBytes: number; state: string; startedAt: number }> = [];
  let busy = false;
  let assistantEnabled = false;
  let openAssistantOnLaunch = false;

  $: activeTab = tabs.find((tab) => tab.id === activeId);
  $: currentMode = $mode;
  $: placeholder = modes.find((item) => item.id === currentMode)?.hint ?? "Ask ASTRIX";
  $: filteredBookmarks = bookmarks.filter((item) => (item.title + " " + item.url).toLowerCase().includes(librarySearch.toLowerCase()));
  $: filteredHistory = history.filter((item) => (item.title + " " + item.url).toLowerCase().includes(librarySearch.toLowerCase()));
  $: filteredDownloads = downloads.filter((item) => (item.filename + " " + item.url).toLowerCase().includes(librarySearch.toLowerCase()));
  $: currentIsBookmarked = !!activeTab && bookmarks.some((item) => item.url === activeTab.url);

  async function refreshTabs() {
    tabs = await window.astrix.list();
    activeId = await window.astrix.active();
    const active = tabs.find((tab) => tab.id === activeId);
    if (active) address = active.url;
  }

  function measureBrowserArea() {
    if (!browserArea) return;
    const rect = browserArea.getBoundingClientRect();
    void window.astrix.setBounds({
      x: rect.left, y: rect.top, width: rect.width, height: rect.height
    });
  }

  async function openTab(url = address || "https://example.com") {
    if (busy) return;
    busy = true;
    try {
      const tab = await window.astrix.create(url);
      await refreshTabs();
      activeId = tab.id;
      address = tab.url;
      status = "Browser tab ready";
      await tick();
      measureBrowserArea();
    } catch (error) {
      status = error instanceof Error ? error.message : "Navigation failed";
    } finally {
      busy = false;
    }
  }

  async function navigate() {
    if (!activeId) return openTab(address);
    try {
      await window.astrix.navigate(activeId, address);
      status = "Navigating…";
    } catch (error) {
      status = error instanceof Error ? error.message : "Navigation failed";
    }
  }

  async function activateTab(tab: Tab) {
    await window.astrix.activate(tab.id);
    activeId = tab.id;
    address = tab.url;
    await tick();
    measureBrowserArea();
  }

  async function closeTab(event: MouseEvent, tab: Tab) {
    event.stopPropagation();
    await window.astrix.close(tab.id);
    await refreshTabs();
    await tick();
    measureBrowserArea();
  }

  function openFind() {
    findOpen = true;
    void tick().then(() => findInput?.focus());
  }

  async function runFind(forward = true, findNext = true) {
    if (activeId && findText.trim()) await window.astrix.findInPage(activeId, findText, forward, findNext);
  }

  function closeFind() {
    findOpen = false;
    findText = "";
    if (activeId) void window.astrix.stopFindInPage(activeId);
  }

  async function closeActiveTab() {
    if (!activeId) return;
    await window.astrix.close(activeId);
    await refreshTabs();
    await tick();
    measureBrowserArea();
  }

  async function dropTab(event: DragEvent, target: Tab) {
    event.preventDefault();
    const sourceId = draggedTabId || event.dataTransfer?.getData("text/plain");
    draggedTabId = null;
    if (sourceId && sourceId !== target.id) {
      await window.astrix.reorderTabs(sourceId, target.id);
      await refreshTabs();
    }
  }

  function handleGlobalKeydown(event: KeyboardEvent) {
    const command = event.ctrlKey || event.metaKey;
    if (command && event.key.toLowerCase() === "t") {
      event.preventDefault();
      void openTab("https://example.com");
    } else if (command && event.key.toLowerCase() === "w") {
      event.preventDefault();
      void closeActiveTab();
    } else if (command && event.key.toLowerCase() === "l") {
      event.preventDefault();
      addressInput?.focus();
      addressInput?.select();
    } else if (command && event.key.toLowerCase() === "r") {
      event.preventDefault();
      if (activeId) void window.astrix.reload(activeId);
    } else if (command && event.key === "Tab" && tabs.length > 1) {
      event.preventDefault();
      const index = tabs.findIndex((tab) => tab.id === activeId);
      const delta = event.shiftKey ? -1 : 1;
      const next = tabs[(index + delta + tabs.length) % tabs.length];
      if (next) void activateTab(next);
    } else if (command && event.key.toLowerCase() === "f") {
      event.preventDefault();
      openFind();
    } else if (event.key === "Escape" && findOpen) {
      closeFind();
    }
  }

  async function refreshLibrary() {
    [bookmarks, history, downloads] = await Promise.all([
      window.astrix.bookmarks(), window.astrix.history(), window.astrix.downloads()
    ]);
  }

  async function addCurrentBookmark() {
    if (!activeTab?.url) return;
    bookmarks = await window.astrix.addBookmark(activeTab.url, activeTab.title || activeTab.url);
    status = "Bookmark saved";
  }

  async function removeBookmark(id: string) {
    bookmarks = await window.astrix.removeBookmark(id);
  }

  async function clearBrowsingHistory() {
    history = await window.astrix.clearHistory();
    status = "Browsing history cleared";
  }

  async function visitLibraryUrl(url: string) {
    libraryDialog?.close();
    address = url;
    await tick();
    await navigate();
  }

  function openLibrary(section: "bookmarks" | "history" | "downloads" = "bookmarks") {
    libraryTab = section;
    librarySearch = "";
    void refreshLibrary();
    if (libraryDialog && !libraryDialog.open) libraryDialog.showModal();
  }

  function closeLibrary() { libraryDialog?.close(); }
  function formatDate(timestamp: number) { return new Date(timestamp).toLocaleString(); }
  function formatBytes(bytes: number) {
    if (!bytes) return "0 B";
    const units = ["B", "KB", "MB", "GB"];
    const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    return (bytes / Math.pow(1024, index)).toFixed(index ? 1 : 0) + " " + units[index];
  }

  function toggleAssistant() {
    assistantEnabled = !assistantEnabled;
    void tick().then(measureBrowserArea);
  }

  function openSettings() {
    if (settingsDialog && !settingsDialog.open) settingsDialog.showModal();
  }

  function closeSettings() {
    settingsDialog?.close();
  }

  function saveAssistantPreference() {
    localStorage.setItem(ASSISTANT_STARTUP_KEY, String(openAssistantOnLaunch));
  }

  function submitPrompt() {
    if (!prompt.trim()) return;
    status = "AI runtime is not connected yet. The mode and task interfaces are scaffolded.";
    prompt = "";
  }

  onMount(() => {
    openAssistantOnLaunch = localStorage.getItem(ASSISTANT_STARTUP_KEY) === "true";
    assistantEnabled = openAssistantOnLaunch;
    void window.astrix.version().then((value) => version = value);
    void refreshLibrary();
    void refreshTabs().then(() => {
      if (tabs.length === 0) void openTab("https://example.com");
      else measureBrowserArea();
    });
    const unsubscribe = window.astrix.onChanged((nextTabs) => {
      tabs = nextTabs;
      const active = tabs.find((tab) => tab.id === activeId);
      if (active) address = active.url;
    });
    const unsubscribeDownloads = window.astrix.onDownloadsChanged((next) => downloads = next);
    const unsubscribeHistory = window.astrix.onHistoryChanged((next) => history = next);
    const observer = new ResizeObserver(measureBrowserArea);
    if (browserArea) observer.observe(browserArea);
    window.addEventListener("resize", measureBrowserArea);
    window.addEventListener("keydown", handleGlobalKeydown);
    return () => {
      unsubscribe();
      unsubscribeDownloads();
      unsubscribeHistory();
      observer.disconnect();
      window.removeEventListener("resize", measureBrowserArea);
      window.removeEventListener("keydown", handleGlobalKeydown);
    };
  });
</script>

<svelte:head>
  <title>ASTRIX — The web, under control.</title>
  <meta name="description" content="A local-first autonomous browser." />
</svelte:head>

<div class="app-shell">
  <header class="topbar">
    <div class="brand">
      <div class="brand-mark">A</div>
      <div><div class="brand-name">ASTRIX</div><div class="brand-caption">THE WEB, UNDER CONTROL</div></div>
    </div>
    <div class="top-actions">
      <span class="local-status"><i class="status-dot"></i> LOCAL-FIRST</span>
      <button class="assistant-toggle" class:enabled={assistantEnabled} role="switch" aria-checked={assistantEnabled} aria-label="Toggle assistant panel" onclick={toggleAssistant}>
        <span class="toggle-track"><span class="toggle-thumb"></span></span>
        <span>Assistant</span>
      </button>
      <button class="icon-button" aria-label="Open settings" title="Settings" onclick={openSettings}><Settings2 size={17} /></button>
      <div class="avatar">A</div>
    </div>
  </header>

  <div class="browser-toolbar">
    <div class="nav-controls">
      <button class="icon-button" aria-label="Back" onclick={() => activeId && window.astrix.back(activeId)}><ArrowLeft size={17} /></button>
      <button class="icon-button" aria-label="Forward" onclick={() => activeId && window.astrix.forward(activeId)}><ArrowRight size={17} /></button>
      <button class="icon-button" aria-label="Reload" onclick={() => activeId && window.astrix.reload(activeId)}><RotateCw size={16} /></button>
    </div>
    <form class="address" onsubmit={(event) => { event.preventDefault(); void navigate(); }}>
      <ShieldCheck size={15} />
      <input bind:this={addressInput} bind:value={address} aria-label="Address or search" spellcheck="false" placeholder="Search or enter address" />
      <button class="go-button" type="submit" disabled={busy}><Search size={15} /></button>
    </form>
    <button class="icon-button" aria-label="Bookmark this page" title={currentIsBookmarked ? "Already bookmarked" : "Bookmark this page"} disabled={!activeTab || currentIsBookmarked} onclick={addCurrentBookmark}>{#if currentIsBookmarked}<BookmarkCheck size={17} />{:else}<Bookmark size={17} />{/if}</button>
    <button class="icon-button" aria-label="Open browser library" title="Bookmarks, history and downloads" onclick={() => openLibrary("bookmarks")}><Library size={17} /></button>
    <button class="icon-button" aria-label="New tab" onclick={() => openTab("https://example.com")}><Plus size={18} /></button>
  </div>

  <div class="workspace">
    <main class="main-area">
      <div class="tab-strip">
        <div class="tab-list">
          {#each tabs as tab (tab.id)}
            <div class:active={tab.id === activeId} class="tab-item" draggable="true" ondragstart={(event) => { draggedTabId = tab.id; event.dataTransfer?.setData("text/plain", tab.id); if (event.dataTransfer) event.dataTransfer.effectAllowed = "move"; }} ondragover={(event) => { event.preventDefault(); if (event.dataTransfer) event.dataTransfer.dropEffect = "move"; }} ondrop={(event) => dropTab(event, tab)} ondragend={() => draggedTabId = null}>
              <button class="tab-select" onclick={() => activateTab(tab)}><Globe size={14} /><span>{tab.title || tab.url}</span></button>
              <button class="tab-close" aria-label="Close tab" onclick={(event) => closeTab(event, tab)}><X size={12} /></button>
            </div>
          {/each}
        </div>
      </div>

      {#if findOpen}
        <div class="find-bar">
          <Search size={15} />
          <input bind:this={findInput} bind:value={findText} placeholder="Find on page" aria-label="Find on page" oninput={() => runFind(true, false)} onkeydown={(event) => { if (event.key === "Enter") { event.preventDefault(); void runFind(!event.shiftKey, true); } }} />
          <button class="find-action" aria-label="Previous match" title="Previous match" onclick={() => runFind(false, true)}><ArrowLeft size={14} /></button>
          <button class="find-action" aria-label="Next match" title="Next match" onclick={() => runFind(true, true)}><ArrowRight size={14} /></button>
          <button class="find-action" aria-label="Close find" title="Close" onclick={closeFind}><X size={14} /></button>
        </div>
      {/if}
      <div class="browser-area" bind:this={browserArea}>
        <div class="browser-hint">
          <div class="hint-mark">A</div>
          <strong>ASTRIX is ready.</strong>
          <span>Open a website to begin. Page content stays separate from the AI context.</span>
        </div>
      </div>
      <footer class="browser-footer"><span>ASTRIX {version} · WINDOWS PREVIEW</span><span>{status}</span></footer>
    </main>

    {#if assistantEnabled}
      <aside class="assistant-panel">
        <div class="assistant-header">
          <div><div class="panel-kicker">ASTRIX INTELLIGENCE</div><h2>Assistant</h2></div>
          <button class="icon-button" aria-label="Close assistant panel" title="Close assistant" onclick={toggleAssistant}><X size={16} /></button>
        </div>
        <div class="mode-switch">
          {#each modes as item}
            <button class:chosen={$mode === item.id} onclick={() => mode.set(item.id)}><item.icon size={15} /><span>{item.label}</span></button>
          {/each}
        </div>
        <div class="assistant-content">
          <div class="assistant-mark"><Sparkles size={18} /></div>
          <h3>{currentMode === "help" ? "Understand any page." : currentMode === "automate" ? "Put browsing on autopilot." : "Get to the important parts."}</h3>
          <p>{currentMode === "help" ? "Ask questions about the current website and get grounded, page-aware guidance." : currentMode === "automate" ? "Describe a multi-step task. ASTRIX will plan, execute, verify and checkpoint each step." : "Turn long pages into clear summaries, key points and structured notes."}</p>
          <div class="capability-card">
            <div class="capability-title"><ShieldCheck size={14} /> Local model first</div>
            <div class="provider-row"><i class="provider-indicator"></i><span>llama.cpp · 127.0.0.1:8088</span><span class="provider-tag">DEFAULT</span></div>
            <div class="provider-note">Local inference is the default. Cloud providers require explicit setup and consent.</div>
          </div>
          <div class="suggestion-label">TRY ASKING</div>
          <div class="suggestions">
            {#if $mode === "help"}
              <button onclick={() => prompt = "Explain what this website does."}>Explain this website <span>↗</span></button>
              <button onclick={() => prompt = "Find the key information on this page."}>Find key information <span>↗</span></button>
            {:else if $mode === "automate"}
              <button onclick={() => prompt = "Record my actions as a reusable workflow."}>Teach a workflow <span>↗</span></button>
              <button onclick={() => prompt = "Extract the information I need from this site."}>Extract information <span>↗</span></button>
            {:else}
              <button onclick={() => prompt = "Summarize this page in five key points."}>Five-point summary <span>↗</span></button>
              <button onclick={() => prompt = "Extract important facts and figures."}>Extract facts & figures <span>↗</span></button>
            {/if}
          </div>
        </div>
        <div class="composer">
          <textarea bind:value={prompt} placeholder={placeholder} rows="3" onkeydown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); submitPrompt(); } }}></textarea>
          <div class="composer-bottom"><span><Command size={12} /> Enter to send</span><button class="send-button" onclick={submitPrompt} disabled={!prompt.trim()}><Sparkles size={15} /> Send</button></div>
        </div>
      </aside>
    {/if}
  </div>
</div>

<dialog class="settings-dialog" bind:this={settingsDialog}>
  <div class="settings-heading">
    <div><div class="panel-kicker">ASTRIX PREFERENCES</div><h2>Settings</h2></div>
    <button class="icon-button" aria-label="Close settings" onclick={closeSettings}><X size={17} /></button>
  </div>
  <section class="settings-section">
    <h3>Assistant</h3>
    <label class="setting-row">
      <span><strong>Open assistant on startup</strong><small>Automatically show the assistant panel when ASTRIX launches.</small></span>
      <input type="checkbox" bind:checked={openAssistantOnLaunch} onchange={saveAssistantPreference} />
    </label>
    <label class="setting-row">
      <span><strong>Show assistant now</strong><small>Toggle the assistant panel without leaving this window.</small></span>
      <input type="checkbox" bind:checked={assistantEnabled} onchange={() => void tick().then(measureBrowserArea)} />
    </label>
  </section>
  <section class="settings-section">
    <h3>Privacy & security</h3>
    <div class="setting-info"><ShieldCheck size={16} /><span><strong>Website permissions are blocked by default</strong><small>Websites cannot access protected device capabilities unless this policy is changed in a future release.</small></span></div>
    <div class="setting-info"><Globe size={16} /><span><strong>HTTP and HTTPS navigation only</strong><small>Browser tabs run in isolated, sandboxed web contents.</small></span></div>
  </section>
  <section class="settings-section">
    <h3>About</h3>
    <div class="about-row"><span>ASTRIX version</span><strong>{version}</strong></div>
    <div class="about-row"><span>Build</span><strong>Windows Preview</strong></div>
  </section>
  <div class="settings-actions"><button class="settings-done" onclick={closeSettings}>Done</button></div>
</dialog>

<dialog class="library-dialog" bind:this={libraryDialog}>
  <div class="library-heading">
    <div><div class="panel-kicker">YOUR BROWSER DATA</div><h2>Library</h2></div>
    <button class="icon-button" aria-label="Close library" onclick={closeLibrary}><X size={17} /></button>
  </div>
  <div class="library-tabs">
    <button class:chosen={libraryTab === "bookmarks"} onclick={() => libraryTab = "bookmarks"}><Bookmark size={14} /> Bookmarks</button>
    <button class:chosen={libraryTab === "history"} onclick={() => libraryTab = "history"}><Clock3 size={14} /> History</button>
    <button class:chosen={libraryTab === "downloads"} onclick={() => libraryTab = "downloads"}><Download size={14} /> Downloads</button>
  </div>
  <div class="library-search"><Search size={15} /><input bind:value={librarySearch} placeholder="Search this library" aria-label="Search library" /></div>
  <div class="library-list">
    {#if libraryTab === "bookmarks"}
      {#each filteredBookmarks as item (item.id)}
        <div class="library-item">
          <button class="library-item-main" onclick={() => visitLibraryUrl(item.url)}><strong>{item.title}</strong><span>{item.url}</span><small>Saved {formatDate(item.createdAt)}</small></button>
          <button class="library-item-action" aria-label="Remove bookmark" title="Remove bookmark" onclick={() => removeBookmark(item.id)}><Trash2 size={15} /></button>
        </div>
      {:else}
        <div class="library-empty">No matching bookmarks yet. Use the bookmark icon in the address bar to save a page.</div>
      {/each}
    {:else if libraryTab === "history"}
      {#each filteredHistory as item (item.id)}
        <div class="library-item">
          <button class="library-item-main" onclick={() => visitLibraryUrl(item.url)}><strong>{item.title}</strong><span>{item.url}</span><small>Visited {formatDate(item.visitedAt)}</small></button>
        </div>
      {:else}
        <div class="library-empty">No matching browsing history.</div>
      {/each}
    {:else}
      {#each filteredDownloads as item (item.id)}
        <div class="library-item">
          <div class="library-item-main download-item">
            <strong>{item.filename}</strong>
            <span>{item.state === "progressing" ? formatBytes(item.receivedBytes) + " / " + formatBytes(item.totalBytes) : item.state}</span>
            {#if item.totalBytes > 0}<progress max={item.totalBytes} value={item.receivedBytes}></progress>{/if}
            <small>{formatDate(item.startedAt)}</small>
          </div>
          {#if item.path && item.state === "completed"}
            <button class="library-item-action" aria-label="Show downloaded file" title="Show in folder" onclick={() => window.astrix.openDownload(item.id)}><FolderOpen size={15} /></button>
          {/if}
        </div>
      {:else}
        <div class="library-empty">Your downloads will appear here.</div>
      {/each}
    {/if}
  </div>
  <div class="library-footer">
    {#if libraryTab === "history"}<button class="library-clear" disabled={history.length === 0} onclick={clearBrowsingHistory}><Trash2 size={14} /> Clear history</button>{/if}
    <span>Stored locally on this device</span>
  </div>
</dialog>
