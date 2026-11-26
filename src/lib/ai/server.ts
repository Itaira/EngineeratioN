import type { Store } from "@/lib/store";
import { createClaudeAi } from "./claude";
import type { Ai } from "./types";

/** The model client the request-time code (the Ask route, Founder pushback) uses. Tests replace this module. */
export function getAi(store: Store): Ai {
  return createClaudeAi(store, () => new Date());
}

/** True when a key is configured. The SDK client is lazy, so a missing key only shows on the first call. */
export function hasApiKey(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}
