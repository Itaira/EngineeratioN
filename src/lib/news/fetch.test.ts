// @vitest-environment node
import { describe, expect, it } from "vitest";
import { fetchFeedItems } from "./fetch";
import { SOURCES } from "./sources";

const NOW = new Date("2026-11-26T12:00:00Z");
const src = (name: string) => SOURCES.find((s) => s.name === name)!;

const rss = (items: string) =>
  `<?xml version="1.0"?><rss version="2.0"><channel><title>t</title>${items}</channel></rss>`;
const item = (title: string, link: string, pub: string, desc = "") =>
  `<item><title>${title}</title><link>${link}</link><pubDate>${pub}</pubDate><description><![CDATA[${desc}]]></description></item>`;

const ARS = rss(
  item("Fresh chip", "https://ars.example/chip", "Thu, 26 Nov 2026 09:00:00 GMT", "<p>A <b>new</b> chip &amp; more.</p>") +
    item("Old news", "https://ars.example/old", "Tue, 24 Nov 2026 09:00:00 GMT", "old") +
    item("Ancient", "https://ars.example/ancient", "Fri, 20 Nov 2026 09:00:00 GMT", "ancient") +
    item("Shared story", "https://shared.example/x", "Thu, 26 Nov 2026 08:00:00 GMT", "from ars") +
    item("Bad date", "https://ars.example/bad", "not a date", "x") +
    item("Future", "https://ars.example/future", "Fri, 27 Nov 2026 12:00:00 GMT", "clock skew") +
    item("Ftp link", "ftp://ars.example/f", "Thu, 26 Nov 2026 07:00:00 GMT", "x"),
);
const QUANTA = rss(
  item("Shared story again", "https://shared.example/x", "Thu, 26 Nov 2026 10:00:00 GMT", "from quanta") +
    item("Math", "https://quanta.example/m", "Thu, 26 Nov 2026 06:00:00 GMT", "x".repeat(500)),
);
const HN = JSON.stringify({
  hits: [
    { title: "HN post", url: "https://hn.example/p", created_at: "2026-11-26T11:00:00.000Z" },
    { title: "Ask HN", url: null, created_at: "2026-11-26T11:00:00.000Z" },
  ],
});

function makeFetch(map: Record<string, string>, seen: { init?: RequestInit }[] = []) {
  return (async (url: string | URL | Request, init?: RequestInit) => {
    seen.push({ init });
    const body = map[String(url)];
    if (body === undefined) throw new Error("network down");
    return new Response(body, { status: 200 });
  }) as typeof fetch;
}

const serve = {
  [src("Ars Technica").url]: ARS,
  [src("Quanta Magazine").url]: QUANTA,
  [src("Hacker News").url]: HN,
};

describe("fetchFeedItems", () => {
  it("parses feeds, strips HTML, drops old/undated/non-http items, and skips failed sources", async () => {
    const items = await fetchFeedItems(NOW, makeFetch(serve));
    const titles = items.map((i) => i.title);
    expect(titles).not.toContain("Ancient");
    expect(titles).not.toContain("Bad date");
    expect(titles).not.toContain("Ftp link");
    expect(titles).not.toContain("Ask HN");
    expect(titles).toContain("HN post");
    const chip = items.find((i) => i.title === "Fresh chip")!;
    expect(chip.summary).toBe("A new chip & more.");
    expect(chip.source).toBe("Ars Technica");
    expect(items.find((i) => i.title === "HN post")!.summary).toBe("");
    expect(items.find((i) => i.title === "Math")!.summary).toHaveLength(300);
  });

  it("treats future dates as now, collapses duplicate URLs, sorts newest first and numbers ids", async () => {
    const items = await fetchFeedItems(NOW, makeFetch(serve));
    expect(items.filter((i) => i.url === "https://shared.example/x")).toHaveLength(1);
    expect(items.map((i) => i.id)).toEqual(items.map((_, i) => `n${i + 1}`));
    expect(items[0].title).toBe("Future");
    expect(items[0].publishedAt).toBe(NOW.toISOString());
    const times = items.map((i) => Date.parse(i.publishedAt));
    expect([...times].sort((a, b) => b - a)).toEqual(times);
  });

  it("widens to 72 hours when fewer than 15 items are recent", async () => {
    const items = await fetchFeedItems(NOW, makeFetch(serve));
    expect(items.map((i) => i.title)).toContain("Old news");
  });

  it("keeps 24 hours when at least 15 items are recent, and caps 12 per source and 60 overall", async () => {
    const many = (prefix: string, n: number) =>
      rss(
        Array.from({ length: n }, (_, k) =>
          item(`${prefix}${k}`, `https://${prefix}.example/${k}`, new Date(NOW.getTime() - k * 60_000).toUTCString(), "s"),
        ).join("") + item("Stale", `https://${prefix}.example/stale`, "Mon, 23 Nov 2026 09:00:00 GMT"),
      );
    const names = ["Ars Technica", "Quanta Magazine", "MIT Technology Review", "IEEE Spectrum", "arXiv eess.SP", "arXiv cs.AI"];
    const map = Object.fromEntries(names.map((n, i) => [src(n).url, many(`s${i}`, 20)]));
    const items = await fetchFeedItems(NOW, makeFetch(map));
    expect(items).toHaveLength(60);
    expect(items.map((i) => i.title)).not.toContain("Stale");
    for (const n of names) expect(items.filter((i) => i.source === n).length).toBeLessThanOrEqual(12);
  });

  it("balances the overall cap round-robin across sources", async () => {
    const many = (prefix: string, n: number) =>
      rss(
        Array.from({ length: n }, (_, k) =>
          item(`${prefix}${k}`, `https://${prefix}.example/${k}`, new Date(NOW.getTime() - k * 60_000).toUTCString(), "s"),
        ).join(""),
      );
    const small = ["Ars Technica", "Quanta Magazine", "MIT Technology Review", "IEEE Spectrum"];
    const map: Record<string, string> = { [src("arXiv cs.AI").url]: many("big", 40) };
    small.forEach((n, i) => (map[src(n).url] = many(`sm${i}`, 3)));
    const items = await fetchFeedItems(NOW, makeFetch(map));
    expect(items).toHaveLength(24);
    expect(items.filter((i) => i.source === "arXiv cs.AI")).toHaveLength(12);
    for (const n of small) expect(items.filter((i) => i.source === n)).toHaveLength(3);

    const eight = ["Ars Technica", "Quanta Magazine", "MIT Technology Review", "IEEE Spectrum", "arXiv cs.AI", "arXiv cs.AR", "arXiv eess.SP", "arXiv eess.SY"];
    const map8 = Object.fromEntries(eight.map((n, i) => [src(n).url, many(`e${i}`, 12)]));
    const items8 = await fetchFeedItems(NOW, makeFetch(map8));
    expect(items8).toHaveLength(60);
    for (const n of eight) expect(items8.filter((i) => i.source === n).length).toBeGreaterThanOrEqual(7);
  });

  it("sends a generic User-Agent and a timeout signal", async () => {
    const seen: { init?: RequestInit }[] = [];
    await fetchFeedItems(NOW, makeFetch(serve, seen));
    const init = seen[0].init!;
    expect((init.headers as Record<string, string>)["User-Agent"]).toBe("engineeration-feed-reader");
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("treats a non-OK response as a failed source", async () => {
    const f = (async (url: string | URL | Request) =>
      String(url) === src("Ars Technica").url
        ? new Response("boom", { status: 500 })
        : new Response(QUANTA, { status: 200 })) as typeof fetch;
    const items = await fetchFeedItems(NOW, f);
    expect(items.map((i) => i.source)).not.toContain("Ars Technica");
  });
});
