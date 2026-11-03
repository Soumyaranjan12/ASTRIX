# ASTRIX

**The web, under control.**

Windows-first, local-first autonomous browser. ASTRIX separates page understanding, model reasoning and deterministic execution so small local models can automate browsing without receiving entire page snapshots.

## Foundation
- Electron + Svelte + TypeScript desktop shell
- Chromium-backed browser surface using Electron WebContentsView
- Horizontal tab strip with multi-tab navigation
- Optional Help, Automate and Summarize assistant panel\n- Address-bar web search and Ctrl+F find-in-page\n- Persistent bookmarks and browsing history\n- Download progress and reveal-in-folder controls\n- Automatic tab session restore
- Local-first provider configuration contracts
- Typed model recommendation, page intelligence, task checkpoint and loop guard contracts
- Electron sandboxing, context isolation and narrow preload IPC

## Windows development
Requirements: Windows 10/11 x64, Node.js 22 LTS+, pnpm 9+.

```powershell
corepack enable
pnpm install
pnpm dev
```

Build: `pnpm build`; Windows installer: `pnpm dist:win` (output in `release/`).

See docs/ARCHITECTURE.md and docs/ROADMAP.md. This is an early foundation; AI inference, provider adapters, page indexing, model downloads, advanced permission controls and persistent automation workflows are still staged behind interfaces. Do not use with sensitive accounts until credential-vault integration, permission prompts, download verification and automation approval gates are complete.
