import { describe, expect, it } from "vitest";
import { z } from "zod";
import { createFakeAi } from "./fake";

const schema = z.object({ n: z.number() });
const read = async (s: ReadableStream<string>) => {
  const out: string[] = [];
  const r = s.getReader();
  for (;;) {
    const { done, value } = await r.read();
    if (done) return out;
    out.push(value);
  }
};

describe("createFakeAi", () => {
  it("returns array items in order and records calls", async () => {
    const ai = createFakeAi([{ n: 1 }, { n: 2 }]);
    expect(await ai.structured({ kind: "drop", system: "s", user: "a", schema })).toEqual({ n: 1 });
    expect(await ai.structured({ kind: "factcheck", system: "s", user: "b", schema })).toEqual({ n: 2 });
    expect(ai.calls).toEqual([{ kind: "drop", user: "a" }, { kind: "factcheck", user: "b" }]);
  });

  it("throws an Error item, and a clear error when the script runs out", async () => {
    const ai = createFakeAi([new Error("boom")]);
    await expect(ai.structured({ kind: "drop", system: "s", user: "a", schema })).rejects.toThrow("boom");
    await expect(ai.structured({ kind: "drop", system: "s", user: "a", schema })).rejects.toThrow(/script is empty|ran out/i);
  });

  it("calls a function script for every request", async () => {
    const ai = createFakeAi((r) => ({ n: r.user.length }));
    expect(await ai.structured({ kind: "ask", system: "s", user: "abc", schema })).toEqual({ n: 3 });
    expect(await ai.structured({ kind: "ask", system: "s", user: "abcde", schema })).toEqual({ n: 5 });
  });

  it("streams the next string item as chunks that join back, and records the last user message", async () => {
    const ai = createFakeAi(["hello there world"]);
    const chunks = await read(
      ai.stream({ kind: "ask", system: "s", messages: [{ role: "user", content: "q1" }, { role: "assistant", content: "a" }, { role: "user", content: "q2" }] }),
    );
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.join("")).toBe("hello there world");
    expect(ai.calls).toEqual([{ kind: "ask", user: "q2" }]);
  });

  it("errors the stream on an Error item", async () => {
    const ai = createFakeAi([new Error("nope")]);
    await expect(read(ai.stream({ kind: "ask", system: "s", messages: [{ role: "user", content: "q" }] }))).rejects.toThrow("nope");
  });
});
