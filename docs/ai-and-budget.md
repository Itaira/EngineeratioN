# AI client and budget

Every model call goes through `src/lib/ai/`. No other file imports `@anthropic-ai/sdk`. See [main](main.md) and [content engine](content-engine.md).

## Files

- `types.ts`: `UsageKind`, `ON_DEMAND_KINDS`, `MODEL`, the `Ai` interface, `AiRefusalError`.
- `budget.ts`: prices, the ledger, `recordUsage`, `getUsage`, `onDemandGate`.
- `claude.ts`: `createClaudeAi(store, now, client?)`. The third argument is for tests only.
- `fake.ts`: `createFakeAi(script)` for tests and local runs without a key.

## The `Ai` interface

- `structured({ kind, system, user, schema, maxTokens? })` returns the parsed value. Default `max_tokens` is 16000. Founder pushback and the idea stress-test pass 4000; every other structured call uses the default. Thinking is always on for this model and counts toward `max_tokens`, so a small cap can cut an answer off after it was billed: no call asks for less than 4000, which `max-tokens.test.ts` checks by scanning `src/` and `scripts/`.
- `stream({ kind, system, messages })` returns a `ReadableStream<string>` of text deltas, `max_tokens` 4000. Usage is recorded when the stream completes. If the consumer cancels, the SDK request is aborted (that call's usage is not recorded, since no final message arrives).
- Refusal throws `AiRefusalError`. `max_tokens`, missing text, bad JSON, or a schema mismatch throw a plain `Error`. Rate limits and other API errors become plain Errors with a readable message (the SDK's own retries stay on).

## Request shape and why

`model: claude-sonnet-5-5`, `output_config: { effort: "medium", format: zodOutputFormat(schema) }`, `betas: ["server-side-fallback-2026-07-01"]`, `fallbacks: "default"`, via `client.beta.messages.create` (streaming: `client.beta.messages.stream`, same fields without `format`).

- No `thinking` (adaptive is the default on this model), no `budget_tokens`, no `temperature`/`top_p`/`top_k`, no forced `tool_choice`: the model rejects them.
- `create` rather than `beta.messages.parse`: `parse` throws on a refusal or truncated output before we can read `usage`, which would lose a billed call and hide the refusal. We call `create` with the same `zodOutputFormat`, record usage first, then check `stop_reason`, then `JSON.parse` and `schema.parse` ourselves.
- The client is built on the first call, so importing the module or building the app needs no `ANTHROPIC_API_KEY`.
- Schemas sent to the model must stay within the JSON Schema subset (see `LessonDraftSchema`): no tuples, records, optionals or length constraints.

## Prices and the ledger

$2 per MTok input, $10 per MTok output, $0.10 per MTok cache read (`costUsd`). Prompt caching is not used, so cache-creation tokens are not priced. Money is stored as unrounded US-dollar numbers.

What is recorded per response is `billedUsage(response.usage)`: when `usage.iterations` is a non-empty list (a server-side fallback ran, so a declined hop was billed as well as the serving one), the sum of `input_tokens`, `output_tokens` and `cache_read_input_tokens` over its entries; otherwise, or when the list is malformed, the top-level figures. Every entry is priced at this model's rates.

**The app's figure is a lower bound.** It misses a stream the reader cancelled (no final message arrives), a stream cut off at the route's time limit, and a call still running when its drop section timed out (the call is not cancelled, and its usage is never recorded). The Anthropic console is the authority on what was spent.

The ledger lives at `KEYS.usage(month)` as `{ costUsd, byKind, onDemandByDay }`. `recordUsage` writes through `store.update`, so concurrent calls never lose a record. Only `ask`, `stress-test` and `founder-pushback` increment `onDemandByDay[date]`; `drop` and `factcheck` never do. The date is the Israel date at the time of the call.

## The gate

`onDemandGate(store, date)` only checks; it records nothing. Callers gate, call the model, and the usage record made after the call is what counts toward the cap. Two rules, monthly first:

1. `monthly-ceiling` when `ledger.costUsd + daysLeftInMonth(date) * 0.35 >= 15`. The reserve ($0.35 per remaining day, today excluded) keeps the daily drop affordable. Example: on 2026-11-26 (4 days left, $1.40 reserve) a ledger of $13.70 blocks, $13.50 does not.
2. `daily-cap` when `onDemandByDay[date] >= 30`.

Otherwise it returns `{ allowed: true, remainingToday: 30 - used }`. The daily drop never goes through the gate (design: the drop itself is never blocked by on-demand use); its spend is bounded by the retry limit of 4 build runs per date, not by this ceiling.

## On-demand calls

These three calls are capped by the app: each counts toward the 30-a-day cap and goes through `onDemandGate` (the cap and the $15 ceiling) first. Building the drop is not one of them: scheduled builds and manual ones ("Generate now", Settings' "Generate today's drop", `npm run drop:generate`) are kind `drop`, are never blocked by the dollar ceiling or the daily cap, and are capped per day by the build retry limit instead: at most 4 build runs per date ([daily drop](daily-drop.md#one-build-at-a-time)). The Anthropic console's monthly limit is the backstop for those. There are three on-demand calls:

| Call | Kind | Where | Gate result |
|---|---|---|---|
| Lesson follow-up question | `ask` (stream) | `POST /api/ask`, [Ask about this](app-ui.md#ask-about-this) | 429 `{ reason }` |
| Founder answer pushback | `founder-pushback` (structured) | `submitFounderAnswer`, [Founder Mode](app-ui.md#founder-mode) | `{ ok: false, reason }` |
| Idea stress-test | `stress-test` (structured, `{ text }`) | `stressTestIdea`, [Ideas](app-ui.md#ideas) | `{ ok: false, reason }` |

All three gate first, then check `ANTHROPIC_API_KEY` (503 or `no-api-key`), then call the model. Request-time code gets its `Ai` from `getAi(store)` in `src/lib/ai/server.ts` (tests replace that module). The gate only checks; the usage that `createClaudeAi` records after the call is what counts, so two simultaneous requests can both pass at 29 of 30. That overshoot is at most the number of requests in flight and is accepted for a single user.

## Strict mode and JSON mode

`ai.structured` has two modes.

- **strict** (default): the schema is sent as `output_config.format`, so the API constrains the reply to it. Used for every small schema: the news digest, fact-check corrections, the founder problem, the teardown company pick, quests, founder pushback and idea stress-tests.
- **json**: the schema is written into the system prompt as JSON Schema, the reply is plain text, and the client extracts the JSON object and validates it with the same zod schema. Used for lessons only.

Lessons use json mode because the API refuses the lesson schema as a strict format. The first production run on 2026-11-26 returned `400 invalid_request_error: The compiled grammar is too large` for Spark and Wider World, while the small strict schemas in the same run worked. In json mode nothing guarantees valid JSON, so `generateLesson` retries once when the reply is not usable (`AiOutputError`), the same single retry a rule-breaking lesson gets.

`AiOutputError` is thrown in both modes when a reply arrives but cannot be used (cut off at `max_tokens`, no text, not JSON, or not matching the schema). Usage is recorded before it is thrown.
