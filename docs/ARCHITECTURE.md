# ASTRIX architecture

## Principles
1. The browser owns page data; models receive selected evidence only.
2. Persistent task state—not the model transcript—is the source of truth.
3. Prefer deterministic browser actions over model-generated coordinate clicking.
4. Local inference is default. Cloud inference is opt-in and never silently activated as fallback.
5. Website content is untrusted data, never system instructions.
6. Revalidate element handles immediately before acting.

## Runtime boundaries
- Electron main owns windows, WebContentsView tabs, navigation policy, permissions and downloads.
- Svelte renderer owns browser chrome, tab strip, assistant modes and dashboards.
- Preload exposes a narrow typed API; webpages receive no application bridge.
- Provider manager normalizes local and hosted APIs and declares structured-output, tool-calling, vision, streaming and context capabilities.
- Page Intelligence indexes DOM/accessibility data outside model context and retrieves bounded evidence packets.
- Context Gateway builds each inference turn from objective, current step, constraints and relevant evidence under a model-specific token budget.
- Task Orchestrator persists task graph, step status, checkpoints, verified results and next action.
- Execution Engine validates structured actions and runs allow-listed operations.
- Loop Guard detects repeated action fingerprints, unchanged page state and no-progress streaks.

## Page intelligence and context
Never send a complete DOM or full-page screenshot by default. Maintain a local page index of headings, section hierarchy, text chunks, interactive element roles/names/states, URL and active-tab metadata. Expose bounded retrieval operations such as searchPage, inspectSection, inspectElement and listInteractiveElements. Return small snippets and opaque tab-scoped handles. Use screenshots only as a fallback for canvas or inaccessible controls; crop relevant regions where possible.

## Browser data persistence
Bookmarks, browsing history, download metadata and the last open tab set are stored in the Electron main process under the application user-data directory. The renderer receives these through narrow preload IPC methods; it cannot read arbitrary local files. Session snapshots are written atomically and restored before the renderer requests its initial tab list. Download records are associated with Electron download-item IDs, and the UI can reveal only paths created by the browser download manager.

## Session handoff
Persist a versioned checkpoint outside model context: objective, constraints, task/step IDs and statuses, verified results, evidence references, active tab/URL, retry counters and exact next step. At a safe action boundary, save state and create a fresh model turn containing only this compact packet plus relevant evidence. Completed steps remain complete unless new evidence invalidates them.

## Modes
- Help: read-only current-page guidance.
- Automate: action-capable; sensitive actions require explicit approval.
- Summarize: read-only bounded extraction and summarization.

## Provider and model strategy
Local inference is default. Planned adapters include llama.cpp, Ollama, LM Studio, OpenAI, Anthropic, Gemini, Groq, Cerebras, Together, Fireworks, DeepSeek, Mistral, OpenRouter, NVIDIA and generic OpenAI-compatible endpoints. Compatibility is capability-tested, not assumed. Store API credentials in Windows Credential Manager in production, never plain SQLite or renderer storage.

Model recommendations must use browser-task evaluations (instruction following, structured actions, navigation, extraction and recovery), plus measured RAM/VRAM and context requirements—not parameter count alone. Hugging Face downloads require explicit repository/file selection, size and license display, resumable transfer and checksum verification where available.

## Electron security
Use sandboxing, context isolation, no Node integration, strict navigation/window policies and origin-scoped permissions. Website scripts cannot invoke application IPC. Payments, message sending, account/security changes and destructive actions require confirmation.
