export type AstrixMode = "help" | "automate" | "summarize";
export type TabLayout = "horizontal" | "vertical";
export type ProviderKind = "llama.cpp" | "ollama" | "lm-studio" | "openai" | "anthropic" | "gemini" | "groq" | "cerebras" | "together" | "fireworks" | "deepseek" | "mistral" | "openrouter" | "nvidia" | "openai-compatible";
export interface ProviderConfig { id: string; kind: ProviderKind; label: string; baseUrl?: string; model?: string; isLocal: boolean; enabled: boolean }
export interface ModelRecommendation { id: string; repo: string; file: string; bytes: number; quantization: string; contextLength: number; taskScores: { toolCalling: number; navigation: number; extraction: number; recovery: number }; minRamGb: number; minVramGb?: number; license: string; downloadUrl: string }
export interface TaskCheckpoint { taskId: string; objective: string; status: "pending" | "running" | "paused" | "completed" | "failed"; currentStepId?: string; completedStepIds: string[]; verifiedFacts: unknown[]; nextAction?: string; updatedAt: number }
export interface PageEvidence { tabId: string; url: string; title: string; query: string; snippets: Array<{ text: string; sourceId: string }>; interactive: Array<{ id: string; role: string; name: string; enabled: boolean }> }
