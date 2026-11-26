// @vitest-environment node
import { describe, expect, it } from "vitest";
import { seedRefusal } from "./seed-guard";

describe("seedRefusal", () => {
  it("allows seeding the local file store", () => {
    expect(seedRefusal({})).toBeNull();
    expect(seedRefusal({ KV_REST_API_URL: "", UPSTASH_REDIS_REST_TOKEN: "" })).toBeNull();
  });

  it.each(["KV_REST_API_URL", "KV_REST_API_TOKEN", "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"])(
    "refuses in one line when %s is set",
    (name) => {
      const message = seedRefusal({ [name]: "x" });
      expect(message).toMatch(/cloud store/);
      expect(message).toContain(name);
      expect(message).not.toContain("\n");
    },
  );
});
