# Roadmap

## Milestone 0 — Windows foundation
- [x] Electron + Svelte + TypeScript scaffold
- [x] Browser shell with horizontal tabs (vertical tabs removed from the Windows preview)
- [x] Help / Automate / Summarize mode shell
- [x] Typed provider, model, page and task contracts
- [x] Security baseline and architecture docs
- [x] Complete multi-tab lifecycle and persistent sessions
- [ ] Windows installer validation

## Milestone 1 — Browser essentials
- [x] Multi-tab WebContentsView lifecycle and active-tab switching
- [x] Address/search, back, forward, reload and navigation state
- [x] History, bookmarks, downloads and session restore
- [x] Horizontal tab reordering and keyboard shortcuts\n- [ ] Tab groups and remaining tab-strip polish
- [ ] Permission, popup and profile controls

## Milestone 2 — Local inference
- [ ] llama.cpp lifecycle, health checks and adapter
- [ ] Ollama and LM Studio adapters
- [ ] Windows hardware probe (CPU, RAM, GPU/VRAM, storage)
- [ ] Curated browser-automation model registry and evaluations
- [ ] Hugging Face downloader with size/license/checksum verification
- [ ] Provider settings, secure secrets and custom OpenAI-compatible endpoints

## Milestone 3 — Page Intelligence
- [ ] DOM/accessibility indexing outside model context
- [ ] Bounded keyword and semantic retrieval
- [ ] Tab-scoped element registry and stale-handle validation
- [ ] SmartScroll, lazy-load and virtual-list detection
- [ ] Screenshot fallback and region capture

## Milestone 4 — Safe autonomous execution
- [ ] Task graph, durable checkpoints and recovery
- [ ] Context budgeter, compaction and fresh-session handoff
- [ ] Structured action validation and execution verification
- [ ] Loop detection and progress metrics
- [ ] Mode-specific permission policies and human approval gates

## Milestone 5 — Workflows and ecosystem
- [ ] Teach and replay workflows
- [ ] Scheduled/background automation
- [ ] Hosted provider adapters
- [ ] Workflow import/export and extension strategy
