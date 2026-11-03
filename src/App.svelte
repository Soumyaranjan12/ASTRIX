<script lang="ts">
  import { onMount, tick } from "svelte";
  import { ArrowLeft, ArrowRight, RotateCw, Search, Plus, Sparkles, MessageCircle, Workflow, FileText, Settings2, ShieldCheck, Command, Globe, X } from "lucide-svelte";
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
  let busy = false;
  let assistantEnabled = false;
  let openAssistantOnLaunch = false;

  $: activeTab = tabs.find((tab) => tab.id === activeId);
  $: currentMode = $mode;
  $: placeholder = modes.find((item) => item.id === currentMode)?.hint ?? "Ask ASTRIX";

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
    void refreshTabs().then(() => {
      if (tabs.length === 0) void openTab("https://example.com");
      else measureBrowserArea();
    });
    const unsubscribe = window.astrix.onChanged((nextTabs) => {
      tabs = nextTabs;
      const active = tabs.find((tab) => tab.id === activeId);
      if (active) address = active.url;
    });
    const observer = new ResizeObserver(measureBrowserArea);
    if (browserArea) observer.observe(browserArea);
    window.addEventListener("resize", measureBrowserArea);
    return () => {
      unsubscribe();
      observer.disconnect();
      window.removeEventListener("resize", measureBrowserArea);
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
      <input bind:value={address} aria-label="Address or search" spellcheck="false" placeholder="Search or enter address" />
      <button class="go-button" type="submit" disabled={busy}><Search size={15} /></button>
    </form>
    <button class="icon-button" aria-label="New tab" onclick={() => openTab("https://example.com")}><Plus size={18} /></button>
  </div>

  <div class="workspace">
    <main class="main-area">
      <div class="tab-strip">
        <div class="tab-list">
          {#each tabs as tab (tab.id)}
            <div class:active={tab.id === activeId} class="tab-item">
              <button class="tab-select" onclick={() => activateTab(tab)}><Globe size={14} /><span>{tab.title || tab.url}</span></button>
              <button class="tab-close" aria-label="Close tab" onclick={(event) => closeTab(event, tab)}><X size={12} /></button>
            </div>
          {/each}
        </div>
      </div>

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
