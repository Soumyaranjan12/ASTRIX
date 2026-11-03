import type { PageEvidence, TaskCheckpoint } from "../types";

/** Page inspection returns bounded evidence; never a whole-page dump by default. */
export interface PageIntelligence {
  searchPage(tabId: string, query: string, maxChars?: number): Promise<PageEvidence>;
  inspectSection(tabId: string, heading: string): Promise<PageEvidence>;
  inspectElement(tabId: string, elementId: string): Promise<unknown>;
}
export interface ContextGateway {
  buildRequest(input: { objective: string; step: string; evidence: PageEvidence; budgetTokens: number }): Promise<{ messages: unknown[]; estimatedTokens: number }>;
}
export interface TaskStore {
  save(checkpoint: TaskCheckpoint): Promise<void>;
  load(taskId: string): Promise<TaskCheckpoint | null>;
}
export interface LoopGuard {
  observe(input: { taskId: string; actionFingerprint: string; stateFingerprint: string; progress: boolean }): { allow: boolean; reason?: string };
}
export interface BrowserActionExecutor {
  execute(input: { tabId: string; action: "navigate" | "click" | "fill" | "press" | "scroll" | "extract"; target?: string; value?: string }): Promise<{ ok: boolean; summary: string; evidence?: unknown }>;
}
export interface ModelProvider {
  readonly id: string;
  readonly capabilities: { structuredOutput: boolean; toolCalling: boolean; vision: boolean; streaming: boolean; contextLength?: number };
  generate(input: { messages: unknown[]; maxTokens: number }): Promise<{ text: string }>;
}
