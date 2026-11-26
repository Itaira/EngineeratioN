import Anthropic, { APIError, RateLimitError } from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { Store } from "@/lib/store";
import { israelDate } from "@/lib/time";
import { billedUsage, recordUsage } from "./budget";
import { AiRefusalError, MODEL } from "./types";
import type { Ai } from "./types";

const FALLBACK_BETA = "server-side-fallback-2026-07-01";
const DEFAULT_MAX_TOKENS = 16000;
const STREAM_MAX_TOKENS = 4000;

/**
 * Fields shared by every request. On claude-sonnet-5-5 there is deliberately no `thinking`
 * (adaptive is the default), no temperature/top_p/top_k, no budget_tokens and no forced tool_choice.
 */
const baseRequest = {
  model: MODEL,
  betas: [FALLBACK_BETA],
  fallbacks: "default",
} as const;

/** Turns SDK failures into plain, user-presentable Errors. Most specific class first. */
function translate(err: unknown): Error {
  if (err instanceof AiRefusalError) return err;
  if (err instanceof RateLimitError) return new Error("Claude is rate limiting requests. Try again in a minute.", { cause: err });
  if (err instanceof APIError) return new Error(`Claude API error${err.status ? ` ${err.status}` : ""}: ${err.message}`, { cause: err });
  return err instanceof Error ? err : new Error(String(err));
}

/**
 * The only module that talks to Anthropic. The SDK client is built on first call, so importing this
 * or building the app never needs ANTHROPIC_API_KEY. `client` is for tests only.
 */
export function createClaudeAi(store: Store, now: () => Date, client?: Anthropic): Ai {
  let sdk = client;
  const getClient = () => (sdk ??= new Anthropic());

  return {
    async structured({ kind, system, user, schema, maxTokens }) {
      let response;
      try {
        // `create`, not `parse`: parse throws on bad output before we can read usage or stop_reason,
        // which would lose a billed call and turn a refusal into an opaque parse error.
        response = await getClient().beta.messages.create({
          ...baseRequest,
          betas: [...baseRequest.betas],
          max_tokens: maxTokens ?? DEFAULT_MAX_TOKENS,
          system,
          messages: [{ role: "user", content: user }],
          output_config: { effort: "medium", format: zodOutputFormat(schema) },
        });
      } catch (err) {
        throw translate(err);
      }

      // The response arrived, so the tokens are billed whatever happens next.
      await recordUsage(store, israelDate(now()), kind, billedUsage(response.usage));

      if (response.stop_reason === "refusal") throw new AiRefusalError();
      if (response.stop_reason === "max_tokens") {
        throw new Error(`Claude hit max_tokens (${maxTokens ?? DEFAULT_MAX_TOKENS}) before finishing the ${kind} answer.`);
      }
      const text = response.content
        .flatMap((b) => (b.type === "text" ? [b.text] : []))
        .join("");
      if (!text) throw new Error(`Claude returned no text for the ${kind} request.`);
      let json: unknown;
      try {
        json = JSON.parse(text);
      } catch {
        throw new Error(`Claude returned invalid JSON for the ${kind} request.`);
      }
      const parsed = schema.safeParse(json);
      if (!parsed.success) throw new Error(`Claude's ${kind} answer did not match the schema: ${parsed.error.message}`);
      return parsed.data;
    },

    stream({ kind, system, messages }) {
      let cancelled = false;
      let upstream: ReturnType<Anthropic["beta"]["messages"]["stream"]> | undefined;
      return new ReadableStream<string>({
        start(controller) {
          void (async () => {
            try {
              upstream = getClient().beta.messages.stream({
                ...baseRequest,
                betas: [...baseRequest.betas],
                max_tokens: STREAM_MAX_TOKENS,
                system,
                messages,
                output_config: { effort: "medium" },
              });
              upstream.on("text", (delta: string) => {
                if (!cancelled) controller.enqueue(delta);
              });
              const final = await upstream.finalMessage();
              await recordUsage(store, israelDate(now()), kind, billedUsage(final.usage));
              if (cancelled) return;
              if (final.stop_reason === "refusal") controller.error(new AiRefusalError());
              else controller.close();
            } catch (err) {
              if (!cancelled) controller.error(translate(err));
            }
          })();
        },
        cancel() {
          cancelled = true;
          upstream?.abort();
        },
      });
    },
  };
}
