import { describe, expect, it } from "vitest";
import { deeperUrl } from "./links";

describe("deeperUrl", () => {
  it("builds a YouTube search URL with the query encoded", () => {
    expect(deeperUrl({ query: "RC filter & Bode", site: "youtube" })).toBe(
      "https://www.youtube.com/results?search_query=RC%20filter%20%26%20Bode",
    );
  });

  it("builds a Google search URL", () => {
    expect(deeperUrl({ query: "Fourier series", site: "web" })).toBe(
      "https://www.google.com/search?q=Fourier%20series",
    );
  });
});
