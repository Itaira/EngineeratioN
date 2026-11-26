/**
 * Checks the Spark launch from Today into the lesson, on a fast and a slow connection:
 * `npx tsx scripts/launch-check.ts <port> <outDir>`. Development aid; preview-shots.ts captures the frames.
 */
import { mkdirSync } from "node:fs";
import path from "node:path";
import nextEnv from "@next/env";
import puppeteer from "puppeteer-core";
import { createSessionToken, SESSION_COOKIE } from "../src/lib/auth/session";

nextEnv.loadEnvConfig(process.cwd(), true);
const [port, outDir] = process.argv.slice(2);
const out = path.resolve(outDir);
mkdirSync(out, { recursive: true });
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function run(latency: number, label: string) {
  const browser = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  page.on("pageerror", (e) => console.log("page error", String(e)));
  page.on("console", (m) => m.type() === "error" && console.log("console error", m.text()));
  const token = await createSessionToken(process.env.SESSION_SECRET ?? "", new Date());
  await context.setCookie({ name: SESSION_COOKIE, value: token, domain: "localhost", path: "/", httpOnly: true, secure: true, sameSite: "Lax" });
  await page.goto(`http://localhost:${port}/`, { waitUntil: "networkidle0" });
  await wait(1500);
  if (latency) {
    const cdp = await page.createCDPSession();
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency, downloadThroughput: -1, uploadThroughput: -1 });
  }
  await page.evaluate(() => [...document.querySelectorAll<HTMLAnchorElement>("a")].find((a) => (a.textContent ?? "").startsWith("Start"))?.click());
  const t0 = Date.now();
  for (const t of [80, 300, 600, 1000, 1600, 2400, 3400]) {
    await wait(t - (Date.now() - t0));
    const state = await page.evaluate(() => ({
      layer: Boolean(document.querySelector(".launch-curtain")),
      card: Boolean(document.querySelector("[data-hook-object]")),
      hidden: (document.querySelector("[data-hook-object]") as HTMLElement | null)?.style.opacity ?? null,
    }));
    console.log(label, t, JSON.stringify(state));
    await page.screenshot({ path: path.join(out, `launch-${label}-${t}.png`) as `${string}.png` });
  }
  await browser.close();
}

await run(0, "fast");
await run(1200, "slow");
