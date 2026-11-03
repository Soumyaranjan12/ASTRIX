import type { ProviderKind } from "../types";

export interface ProviderDefinition {
  kind: ProviderKind;
  label: string;
  isLocal: boolean;
  defaultBaseUrl?: string;
  supportsModelListing: boolean;
  notes: string;
}

/** Catalog metadata only. Runtime adapters and credential storage are implemented separately. */
export const providerCatalog: ProviderDefinition[] = [
  { kind: "llama.cpp", label: "llama.cpp", isLocal: true, defaultBaseUrl: "http://127.0.0.1:8088/v1", supportsModelListing: true, notes: "Recommended local inference runtime; OpenAI-compatible server API." },
  { kind: "ollama", label: "Ollama", isLocal: true, defaultBaseUrl: "http://127.0.0.1:11434/v1", supportsModelListing: true, notes: "Local model runtime; API compatibility varies by feature." },
  { kind: "lm-studio", label: "LM Studio", isLocal: true, defaultBaseUrl: "http://127.0.0.1:1234/v1", supportsModelListing: true, notes: "Local model server with OpenAI-compatible endpoints." },
  { kind: "openai", label: "OpenAI", isLocal: false, defaultBaseUrl: "https://api.openai.com/v1", supportsModelListing: false, notes: "Hosted inference; explicit opt-in." },
  { kind: "anthropic", label: "Anthropic", isLocal: false, defaultBaseUrl: "https://api.anthropic.com", supportsModelListing: false, notes: "Native Messages API adapter required." },
  { kind: "gemini", label: "Google Gemini", isLocal: false, defaultBaseUrl: "https://generativelanguage.googleapis.com", supportsModelListing: true, notes: "Native Gemini API adapter required." },
  { kind: "groq", label: "Groq", isLocal: false, defaultBaseUrl: "https://api.groq.com/openai/v1", supportsModelListing: true, notes: "OpenAI-compatible subset; capability detection required." },
  { kind: "cerebras", label: "Cerebras", isLocal: false, defaultBaseUrl: "https://api.cerebras.ai/v1", supportsModelListing: true, notes: "OpenAI-compatible subset; capability detection required." },
  { kind: "together", label: "Together AI", isLocal: false, defaultBaseUrl: "https://api.together.xyz/v1", supportsModelListing: true, notes: "Hosted model inference." },
  { kind: "fireworks", label: "Fireworks AI", isLocal: false, defaultBaseUrl: "https://api.fireworks.ai/inference/v1", supportsModelListing: true, notes: "Hosted model inference." },
  { kind: "deepseek", label: "DeepSeek", isLocal: false, defaultBaseUrl: "https://api.deepseek.com", supportsModelListing: true, notes: "OpenAI-compatible chat API; feature support varies." },
  { kind: "mistral", label: "Mistral", isLocal: false, defaultBaseUrl: "https://api.mistral.ai/v1", supportsModelListing: true, notes: "Hosted model inference." },
  { kind: "openrouter", label: "OpenRouter", isLocal: false, defaultBaseUrl: "https://openrouter.ai/api/v1", supportsModelListing: true, notes: "Multi-provider model routing; provider-specific capabilities vary." },
  { kind: "nvidia", label: "NVIDIA NIM", isLocal: false, defaultBaseUrl: "https://integrate.api.nvidia.com/v1", supportsModelListing: true, notes: "Hosted NIM endpoints; deployment and model availability vary." },
  { kind: "openai-compatible", label: "Custom OpenAI-compatible endpoint", isLocal: false, supportsModelListing: true, notes: "User-supplied base URL and model ID; test tool calling and structured output before enabling automation." }
];

export const defaultProvider = providerCatalog[0];
