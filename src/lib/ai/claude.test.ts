import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { RateLimitError } from "@anthropic-ai/sdk";
import { MemoryStore } from "@/lib/store/memory-store";
import { LessonDraftSchema } from "@/lib/content/schema";
import { getUsage, costUsd } from "./budget";
import { AiOutputError, AiRefusalError } from "./types";
import { createClaudeAi, extractJson } from "./claude";

const NOW = () => new Date("2026-11-26T10:00:00Z");
const usage = { input_tokens: 1000, output_tokens: 2000, cache_read_input_tokens: 500 };
const schema = z.object({ n: z.number() });

const msg = (over: Record<string, unknown> = {}) => ({
  stop_reason: "end_turn",
  content: [{ type: "text", text: '{"n":7}' }],
  usage,
  ...over,
});

function fakeClient(opts: { create?: ReturnType<typeof vi.fn>; stream?: ReturnType<typeof vi.fn> }) {
  return { beta: { messages: { create: opts.create ?? vi.fn(), stream: opts.stream ?? vi.fn() } } } as never;
}

function fakeStream(deltas: string[], final: Record<string, unknown> = msg({ content: [] })) {
  const handlers: Record<string, (d: string) => void> = {};
  const abort = vi.fn();
  return {
    abort,
    on: (e: string, h: (d: string) => void) => {
      handlers[e] = h;
    },
    finalMessage: async () => {
      deltas.forEach((d) => handlers.text?.(d));
      return final;
    },
  };
}

const read = async (s: ReadableStream<string>) => {
  let out = "";
  const r = s.getReader();
  for (;;) {
    const { done, value } = await r.read();
    if (done) return out;
    out += value;
  }
};

describe("zodOutputFormat with LessonDraftSchema", () => {
  it("builds, with no prefixItems anywhere", () => {
    const f = zodOutputFormat(LessonDraftSchema);
    expect(f.type).toBe("json_schema");
    expect(JSON.stringify(f.schema)).not.toContain("prefixItems");
  });
});

describe("structured", () => {
  it("sends exactly the intended request and returns the parsed value", async () => {
    const create = vi.fn().mockResolvedValue(msg());
    const ai = createClaudeAi(new MemoryStore(), NOW, fakeClient({ create }));
    expect(await ai.structured({ kind: "drop", system: "SYS", user: "USR", schema })).toEqual({ n: 7 });
    expect(create).toHaveBeenCalledTimes(1);
    const body = create.mock.calls[0][0];
    expect(Object.keys(body).sort()).toEqual(["betas", "fallbacks", "max_tokens", "messages", "model", "output_config", "system"]);
    expect(body).toMatchObject({
      model: "claude-sonnet-5-5",
      max_tokens: 16000,
      system: "SYS",
      messages: [{ role: "user", content: "USR" }],
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    });
    expect(body.output_config.effort).toBe("medium");
    expect(body.output_config.format.type).toBe("json_schema");
  });

  it("honours maxTokens", async () => {
    const create = vi.fn().mockResolvedValue(msg());
    await createClaudeAi(new MemoryStore(), NOW, fakeClient({ create })).structured({ kind: "drop", system: "s", user: "u", schema, maxTokens: 500 });
    expect(create.mock.calls[0][0].max_tokens).toBe(500);
  });

  it("records usage once with the right kind and Israel date", async () => {
    const store = new MemoryStore();
    const create = vi.fn().mockResolvedValue(msg());
    // 22:30 UTC on Nov 30 is already Dec 1 in Israel
    const ai = createClaudeAi(store, () => new Date("2026-11-30T22:30:00Z"), fakeClient({ create }));
    await ai.structured({ kind: "ask", system: "s", user: "u", schema });
    const dec = await getUsage(store, "2026-12");
    expect(dec.costUsd).toBe(costUsd(usage));
    expect(dec.byKind.ask?.calls).toBe(1);
    expect(dec.onDemandByDay).toEqual({ "2026-12-01": 1 });
    expect((await getUsage(store, "2026-11")).costUsd).toBe(0);
  });

  it("records the sum over usage.iterations when a server-side fallback ran", async () => {
    const store = new MemoryStore();
    const iterations = [
      { type: "message", input_tokens: 1000, output_tokens: 300, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
      { type: "fallback_message", model: "claude-x", input_tokens: 1200, output_tokens: 2000, cache_read_input_tokens: 400, cache_creation_input_tokens: 0 },
    ];
    // Top level reports only the serving hop; the declined hop was billed too.
    const create = vi.fn().mockResolvedValue(msg({ usage: { input_tokens: 1200, output_tokens: 2000, cache_read_input_tokens: 400, iterations } }));
    await createClaudeAi(store, NOW, fakeClient({ create })).structured({ kind: "drop", system: "s", user: "u", schema });
    expect((await getUsage(store, "2026-11")).costUsd).toBeCloseTo(costUsd({ input_tokens: 2200, output_tokens: 2300, cache_read_input_tokens: 400 }), 12);
  });

  it("uses the top-level usage when iterations is null, empty or malformed", async () => {
    for (const iterations of [null, [], "nope", [{ type: "message", input_tokens: "x" }]]) {
      const store = new MemoryStore();
      const create = vi.fn().mockResolvedValue(msg({ usage: { ...usage, iterations } }));
      await createClaudeAi(store, NOW, fakeClient({ create })).structured({ kind: "drop", system: "s", user: "u", schema });
      expect((await getUsage(store, "2026-11")).costUsd).toBe(costUsd(usage));
    }
  });

  it("throws AiRefusalError on refusal and still records usage", async () => {
    const store = new MemoryStore();
    const create = vi.fn().mockResolvedValue(msg({ stop_reason: "refusal", content: [] }));
    const ai = createClaudeAi(store, NOW, fakeClient({ create }));
    await expect(ai.structured({ kind: "drop", system: "s", user: "u", schema })).rejects.toBeInstanceOf(AiRefusalError);
    expect((await getUsage(store, "2026-11")).byKind.drop?.calls).toBe(1);
  });

  it("throws a plain Error on max_tokens, and records usage", async () => {
    const store = new MemoryStore();
    const create = vi.fn().mockResolvedValue(msg({ stop_reason: "max_tokens", content: [{ type: "text", text: '{"n":' }] }));
    const ai = createClaudeAi(store, NOW, fakeClient({ create }));
    const err = await ai.structured({ kind: "drop", system: "s", user: "u", schema }).catch((e) => e);
    expect(err).toBeInstanceOf(Error);
    expect(err).not.toBeInstanceOf(AiRefusalError);
    expect(err.message).toMatch(/max_tokens/);
    expect((await getUsage(store, "2026-11")).byKind.drop?.calls).toBe(1);
  });

  it.each([
    ["no text block", msg({ content: [] })],
    ["invalid JSON", msg({ content: [{ type: "text", text: "not json" }] })],
    ["schema mismatch", msg({ content: [{ type: "text", text: '{"n":"x"}' }] })],
  ])("throws a plain Error on %s, and still records the billed usage", async (_n, response) => {
    const store = new MemoryStore();
    const ai = createClaudeAi(store, NOW, fakeClient({ create: vi.fn().mockResolvedValue(response) }));
    const err = await ai.structured({ kind: "factcheck", system: "s", user: "u", schema }).catch((e) => e);
    expect(err).toBeInstanceOf(Error);
    expect(err).not.toBeInstanceOf(AiRefusalError);
    const l = await getUsage(store, "2026-11");
    expect(l.byKind.factcheck?.calls).toBe(1);
    expect(l.costUsd).toBe(costUsd(usage));
  });

  it("records nothing when the request itself fails, and maps rate limits to a plain message", async () => {
    const store = new MemoryStore();
    const rl = new RateLimitError(429, { type: "error", error: { type: "rate_limit_error", message: "slow down" } }, "slow down", new Headers());
    const ai = createClaudeAi(store, NOW, fakeClient({ create: vi.fn().mockRejectedValue(rl) }));
    await expect(ai.structured({ kind: "drop", system: "s", user: "u", schema })).rejects.toThrow(/rate/i);
    expect((await getUsage(store, "2026-11")).costUsd).toBe(0);
  });
});

describe("stream", () => {
  it("sends the right request, yields deltas, and records usage at the end", async () => {
    const store = new MemoryStore();
    const s = fakeStream(["Hel", "lo"], msg({ content: [] }));
    const stream = vi.fn().mockReturnValue(s);
    const ai = createClaudeAi(store, NOW, fakeClient({ stream }));
    const out = await read(ai.stream({ kind: "ask", system: "SYS", messages: [{ role: "user", content: "hi" }] }));
    expect(out).toBe("Hello");
    const body = stream.mock.calls[0][0];
    expect(Object.keys(body).sort()).toEqual(["betas", "fallbacks", "max_tokens", "messages", "model", "output_config", "system"]);
    expect(body).toMatchObject({
      model: "claude-sonnet-5-5",
      max_tokens: 4000,
      system: "SYS",
      messages: [{ role: "user", content: "hi" }],
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium" },
    });
    const l = await getUsage(store, "2026-11");
    expect(l.byKind.ask?.calls).toBe(1);
    expect(l.costUsd).toBe(costUsd(usage));
    expect(l.onDemandByDay["2026-11-26"]).toBe(1);
  });

  it("records the stream's iterations sum when a fallback ran", async () => {
    const store = new MemoryStore();
    const iterations = [
      { type: "message", input_tokens: 10, output_tokens: 20, cache_read_input_tokens: 0 },
      { type: "fallback_message", input_tokens: 30, output_tokens: 40, cache_read_input_tokens: 0 },
    ];
    const s = fakeStream(["x"], msg({ content: [], usage: { input_tokens: 30, output_tokens: 40, iterations } }));
    const ai = createClaudeAi(store, NOW, fakeClient({ stream: vi.fn().mockReturnValue(s) }));
    await read(ai.stream({ kind: "ask", system: "s", messages: [{ role: "user", content: "hi" }] }));
    expect((await getUsage(store, "2026-11")).costUsd).toBeCloseTo(costUsd({ input_tokens: 40, output_tokens: 60 }), 12);
  });

  it("errors the stream with AiRefusalError on refusal", async () => {
    const s = fakeStream([], msg({ stop_reason: "refusal", content: [] }));
    const ai = createClaudeAi(new MemoryStore(), NOW, fakeClient({ stream: vi.fn().mockReturnValue(s) }));
    await expect(read(ai.stream({ kind: "ask", system: "s", messages: [{ role: "user", content: "q" }] }))).rejects.toBeInstanceOf(AiRefusalError);
  });

  it("aborts the SDK request when the consumer cancels", async () => {
    const s = fakeStream(["x"]);
    const ai = createClaudeAi(new MemoryStore(), NOW, fakeClient({ stream: vi.fn().mockReturnValue(s) }));
    const r = ai.stream({ kind: "ask", system: "s", messages: [{ role: "user", content: "q" }] }).getReader();
    await r.cancel();
    expect(s.abort).toHaveBeenCalledTimes(1);
  });
});

describe("laziness", () => {
  it("does not touch the SDK or need a key until the first call", () => {
    const prev = process.env.ANTHROPIC_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;
    expect(() => createClaudeAi(new MemoryStore(), NOW)).not.toThrow();
    if (prev !== undefined) process.env.ANTHROPIC_API_KEY = prev;
  });
});

describe("structured in json mode", () => {
  it("puts the schema in the prompt instead of output_config.format", async () => {
    const create = vi.fn().mockResolvedValue(msg());
    const ai = createClaudeAi(new MemoryStore(), NOW, fakeClient({ create }));
    expect(await ai.structured({ kind: "drop", system: "SYS", user: "USR", schema, mode: "json" })).toEqual({ n: 7 });
    const body = create.mock.calls[0][0];
    expect(Object.keys(body).sort()).toEqual(["betas", "fallbacks", "max_tokens", "messages", "model", "output_config", "system"]);
    expect(body.output_config).toEqual({ effort: "medium" });
    expect(body.system.startsWith("SYS")).toBe(true);
    expect(body.system).toContain("one JSON object and nothing else");
    expect(body.system).toContain(JSON.stringify(z.toJSONSchema(schema)));
    expect(body).toMatchObject({ model: "claude-sonnet-5-5", fallbacks: "default", messages: [{ role: "user", content: "USR" }] });
  });

  it("describes the whole lesson schema in the prompt", async () => {
    const create = vi.fn().mockResolvedValue(msg({ content: [{ type: "text", text: "{}" }] }));
    const ai = createClaudeAi(new MemoryStore(), NOW, fakeClient({ create }));
    await expect(ai.structured({ kind: "drop", system: "S", user: "U", schema: LessonDraftSchema, mode: "json" })).rejects.toBeInstanceOf(AiOutputError);
    const system: string = create.mock.calls[0][0].system;
    for (const word of ["hook", "idea", "analogy", "visual", "realworld", "quiz", "deeper", "widgetId", "answerIndex"]) {
      expect(system).toContain(word);
    }
  });

  it("reads JSON wrapped in a code fence or surrounded by prose", async () => {
    for (const text of ['```json\n{"n":7}\n```', 'Here it is:\n{"n":7}\nDone.']) {
      const create = vi.fn().mockResolvedValue(msg({ content: [{ type: "text", text }] }));
      const ai = createClaudeAi(new MemoryStore(), NOW, fakeClient({ create }));
      expect(await ai.structured({ kind: "drop", system: "S", user: "U", schema, mode: "json" })).toEqual({ n: 7 });
    }
  });

  it("throws AiOutputError, after recording usage, when the reply is not usable", async () => {
    for (const text of ["not json at all", '{"n":"seven"}', '{"n":']) {
      const store = new MemoryStore();
      const create = vi.fn().mockResolvedValue(msg({ content: [{ type: "text", text }] }));
      const ai = createClaudeAi(store, NOW, fakeClient({ create }));
      await expect(ai.structured({ kind: "drop", system: "S", user: "U", schema, mode: "json" })).rejects.toBeInstanceOf(AiOutputError);
      expect((await getUsage(store, "2026-11")).byKind.drop?.calls).toBe(1);
    }
  });

  it("strict mode also reports unusable output as AiOutputError", async () => {
    const create = vi.fn().mockResolvedValue(msg({ stop_reason: "max_tokens" }));
    const ai = createClaudeAi(new MemoryStore(), NOW, fakeClient({ create }));
    await expect(ai.structured({ kind: "drop", system: "S", user: "U", schema })).rejects.toBeInstanceOf(AiOutputError);
  });
});

describe("extractJson", () => {
  it("returns the outermost object, or the text unchanged when there is none", () => {
    expect(extractJson('x {"a":{"b":1}} y')).toBe('{"a":{"b":1}}');
    expect(extractJson("no braces")).toBe("no braces");
  });
});
