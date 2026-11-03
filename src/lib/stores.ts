import { writable } from "svelte/store";
import type { AstrixMode, TabLayout, ProviderConfig } from "./types";

export const mode = writable<AstrixMode>("help");
export const tabLayout = writable<TabLayout>("horizontal");
export const providers = writable<ProviderConfig[]>([
  { id: "local-llama", kind: "llama.cpp", label: "Local llama.cpp", baseUrl: "http://127.0.0.1:8088/v1", isLocal: true, enabled: true }
]);
