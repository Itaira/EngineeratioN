// @vitest-environment node
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Thinking is always on for this model and counts toward max_tokens, so a small cap can cut an
// answer off after it was billed. No call that returns prose may ask for less than 4000.
const MIN = 4000;

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return sources(full);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [full] : [];
  });
}

describe("maxTokens across the codebase", () => {
  it(`is never below ${MIN} for any model call`, () => {
    const found: { file: string; value: number }[] = [];
    for (const file of [...sources(path.join(process.cwd(), "src")), ...sources(path.join(process.cwd(), "scripts"))]) {
      for (const m of readFileSync(file, "utf8").matchAll(/\b(?:maxTokens|max_tokens|[A-Z_]*MAX_TOKENS)\s*[:=]\s*([\d_]+)/g)) {
        found.push({ file: path.relative(process.cwd(), file), value: Number(m[1].replace(/_/g, "")) });
      }
    }
    expect(found.length).toBeGreaterThan(0);
    expect(found.filter((f) => f.value < MIN)).toEqual([]);
  });
});
