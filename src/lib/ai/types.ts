import type { z } from "zod";

export type UsageKind = "drop" | "factcheck" | "ask" | "stress-test" | "founder-pushback";

/** Kinds triggered by the user on demand; only these count toward the daily cap. */
export const ON_DEMAND_KINDS: UsageKind[] = ["ask", "stress-test", "founder-pushback"];

export const MODEL = "claude-sonnet-5-5";

export interface Ai {
  structured<T>(req: {
    kind: UsageKind;
    system: string;
    user: string;
    schema: z.ZodType<T>;
    maxTokens?: number;
  }): Promise<T>;
  stream(req: {
    kind: UsageKind;
    system: string;
    messages: { role: "user" | "assistant"; content: string }[];
  }): ReadableStream<string>;
}

/** The model declined the request (stop_reason "refusal"). Callers show a calm message, not a crash. */
export class AiRefusalError extends Error {
  constructor(message = "Claude declined this request.") {
    super(message);
    this.name = "AiRefusalError";
  }
}
