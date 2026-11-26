import { afterEach, describe, expect, it, vi } from "vitest";
import { clearOfflineCaches, isIosSafari, isStandalone, urlBase64ToUint8Array } from "./client";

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
