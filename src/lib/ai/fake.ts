import type { Ai, UsageKind } from "./types";

type Script = Array<unknown | Error> | ((req: { kind: UsageKind; user: string }) => unknown);

/** Scripted stand-in for Claude. Array: one item per call, in order. Function: called for every request. */
type FakeCall = { kind: UsageKind; user: string; maxTokens?: number; mode?: "strict" | "json" };

export function createFakeAi(script: Script): Ai & { calls: FakeCall[] } {
  const calls: FakeCall[] = [];
  let next = 0;

  function take(kind: UsageKind, user: string, maxTokens?: number, mode?: "strict" | "json"): unknown {
    calls.push({ kind, user, ...(maxTokens === undefined ? {} : { maxTokens }), ...(mode === undefined ? {} : { mode }) });
    if (typeof script === "function") return script({ kind, user });
    if (next >= script.length) {
      throw new Error(`createFakeAi: script ran out (call ${next + 1}, only ${script.length} item(s))`);
    }
    return script[next++];
  }

  return {
    calls,
    async structured(req) {
      const item = take(req.kind, req.user, req.maxTokens, req.mode);
      if (item instanceof Error) throw item;
      return item as never;
    },
    stream(req) {
      const last = [...req.messages].reverse().find((m) => m.role === "user");
      let item: unknown;
      let failure: unknown;
      try {
        item = take(req.kind, last?.content ?? "");
        if (item instanceof Error) failure = item;
      } catch (err) {
        failure = err;
      }
      return new ReadableStream<string>({
        start(controller) {
          if (failure) return controller.error(failure);
          const text = typeof item === "string" ? item : JSON.stringify(item);
          // Word-sized chunks so consumers see real incremental delivery.
          for (const chunk of text.match(/\S+\s*|\s+/g) ?? []) controller.enqueue(chunk);
          controller.close();
        },
      });
    },
  };
}
