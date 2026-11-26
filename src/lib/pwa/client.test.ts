import { afterEach, describe, expect, it, vi } from "vitest";
import type { Drop } from "@/lib/content/schema";
import { sampleDrop } from "@/test/fixtures/sample-drop";
import { clearOfflineCaches, isIosSafari, isStandalone, todaysPageUrls, urlBase64ToUint8Array, warmTodaysPages } from "./client";

const IPHONE_SAFARI = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const IPHONE_CHROME = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/130.0 Mobile/15E148 Safari/604.1";
const MAC_SAFARI = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15";
const ANDROID_CHROME = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36";

afterEach(() => vi.unstubAllGlobals());

describe("isIosSafari", () => {
  it("is true for Safari on iPhone and for iPadOS posing as a Mac, false elsewhere", () => {
    expect(isIosSafari(IPHONE_SAFARI, 5)).toBe(true);
    expect(isIosSafari(MAC_SAFARI, 5)).toBe(true); // iPadOS 13+ reports a Mac with a touch screen
    expect(isIosSafari(MAC_SAFARI, 0)).toBe(false);
    expect(isIosSafari(IPHONE_CHROME, 5)).toBe(false);
    expect(isIosSafari(ANDROID_CHROME, 5)).toBe(false);
  });
});

describe("isStandalone", () => {
  it("reads display-mode and iOS navigator.standalone", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    expect(isStandalone()).toBe(true);
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    expect(isStandalone()).toBe(false);
    vi.stubGlobal("navigator", { ...navigator, standalone: true });
    expect(isStandalone()).toBe(true);
  });
});

describe("urlBase64ToUint8Array", () => {
  it("decodes URL-safe base64 without padding", () => {
    expect([...urlBase64ToUint8Array("-_8")]).toEqual([251, 255]);
  });
});

describe("clearOfflineCaches", () => {
  it("deletes every engineeration cache and tells the worker, leaving other caches alone", async () => {
    const deleted: string[] = [];
    vi.stubGlobal("caches", { keys: async () => ["engineeration-v1", "engineeration-v0", "other"], delete: async (n: string) => deleted.push(n) });
    const postMessage = vi.fn();
    vi.stubGlobal("navigator", { serviceWorker: { controller: { postMessage } } });
    await clearOfflineCaches();
    expect(deleted).toEqual(["engineeration-v1", "engineeration-v0"]);
    expect(postMessage).toHaveBeenCalledWith({ type: "clear-caches" });
  });

  it("does nothing, and does not throw, without the Cache API", async () => {
    vi.stubGlobal("caches", undefined);
    await expect(clearOfflineCaches()).resolves.toBeUndefined();
  });
});

describe("todaysPageUrls", () => {
  it("lists the pages of every ok section; a problem founder is its page only", () => {
    expect(todaysPageUrls(sampleDrop)).toEqual([
      "/lesson/2026-11-26/spark",
      "/lesson/2026-11-26/wider",
      "/signal/2026-11-26",
      "/founder/2026-11-26",
    ]);
  });

  it("adds the teardown lesson and skips failed sections", () => {
    if (sampleDrop.spark.status !== "ok") throw new Error("fixture");
    const failed = { status: "failed" as const, error: "x" };
    const drop: Drop = {
      ...sampleDrop,
      spark: failed,
      signal: failed,
      founder: { status: "ok", data: { kind: "teardown", company: "ASML", lesson: { ...sampleDrop.spark.data, section: "founder" } } },
    };
    expect(todaysPageUrls(drop)).toEqual(["/lesson/2026-11-26/wider", "/founder/2026-11-26", "/lesson/2026-11-26/founder"]);
  });
});

describe("warmTodaysPages", () => {
  function stubWorker(onLine = true) {
    const postMessage = vi.fn();
    vi.stubGlobal("navigator", { onLine, serviceWorker: { ready: Promise.resolve({ active: { postMessage } }) } });
    return postMessage;
  }

  it("posts one warm message with the urls, once per date per page load", async () => {
    const postMessage = stubWorker();
    await warmTodaysPages("2030-01-01", ["/lesson/2030-01-01/spark"]);
    await warmTodaysPages("2030-01-01", ["/lesson/2030-01-01/spark"]);
    expect(postMessage).toHaveBeenCalledTimes(1);
    expect(postMessage).toHaveBeenCalledWith({ type: "warm", urls: ["/lesson/2030-01-01/spark"] });
    await warmTodaysPages("2030-01-02", ["/signal/2030-01-02"]);
    expect(postMessage).toHaveBeenCalledTimes(2);
  });

  it("does nothing offline, with no urls, or without a service worker, and never throws", async () => {
    const postMessage = stubWorker(false);
    await warmTodaysPages("2030-02-01", ["/x"]);
    expect(postMessage).not.toHaveBeenCalled();
    stubWorker(true);
    await warmTodaysPages("2030-02-02", []);
    vi.stubGlobal("navigator", { onLine: true });
    await expect(warmTodaysPages("2030-02-03", ["/x"])).resolves.toBeUndefined();
  });

  it("tries again on a later call when going offline stopped the first", async () => {
    const offline = stubWorker(false);
    await warmTodaysPages("2030-03-01", ["/x"]);
    expect(offline).not.toHaveBeenCalled();
    const online = stubWorker(true);
    await warmTodaysPages("2030-03-01", ["/x"]);
    expect(online).toHaveBeenCalledTimes(1);
  });
});
