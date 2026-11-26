/**
 * Captures preview screenshots of the Keynote build with headless Chrome, and checks it as it goes.
 *
 *   npx tsx scripts/preview-shots.ts <port> [outDir]
 *
 * The app must already be running (`npm run build && npx next start -p <port>`). It signs its own
 * session cookie from SESSION_SECRET in .env.local, so nobody types a passcode (except in the
 * keyboard walkthrough, which does). Every screen is captured at phone size, the main ones at 768,
 * 1280 and 1920, the empty, error and system states it can reach, frame strips of each screen's
 * reveal, every screen under reduced motion, and every screen is checked for horizontal overflow at
 * 390 and 320. It prints console errors, page errors, overflow and the keyboard walkthrough's findings.
 *
 * Some states need data the sample drop does not have. The whole `.data/` folder is copied aside first
 * and put back at the end (also on failure), so every change the run makes (a completed section, a
 * quest marked done, a sample idea, a failed section) is undone. Sample values shown are listed in
 * REPORT-full.md.
 *
 * The app is Hebrew and right to left, so the lesson's cards run right to left: the Left arrow key goes
 * forward and the Right arrow back. The captures use the Hebrew sample drop (`npm run seed`), and one
 * capture plays the English fixture as a drop stored before the app went Hebrew.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import nextEnv from "@next/env";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { createSessionToken, SESSION_COOKIE } from "../src/lib/auth/session";
import { COURSES } from "../src/lib/curriculum";
import { DEFAULT_COURSE_IDS } from "../src/lib/progress/types";
import { israelDate } from "../src/lib/time";
import { sampleDrop as englishDrop } from "../src/test/fixtures/sample-drop";
import { sampleDropHe as sampleDrop } from "../src/test/fixtures/sample-drop-he";

// @next/env is CommonJS, so its named export is reached through the default import.
nextEnv.loadEnvConfig(process.cwd(), true);

const port = process.argv[2];
if (!port) {
  console.error("usage: npx tsx scripts/preview-shots.ts <port> [outDir]");
  process.exit(1);
}
const out = path.resolve(process.argv[3] ?? "preview");
mkdirSync(out, { recursive: true });
const base = `http://localhost:${port}`;
const date = israelDate();
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
type Viewport = { width: number; height: number; deviceScaleFactor: number; isMobile?: boolean; hasTouch?: boolean };
const PHONE: Viewport = { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const NARROW: Viewport = { width: 320, height: 640, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const TABLET: Viewport = { width: 768, height: 1024, deviceScaleFactor: 1 };
const DESKTOP: Viewport = { width: 1280, height: 800, deviceScaleFactor: 1 };
const WIDE: Viewport = { width: 1920, height: 1080, deviceScaleFactor: 1 };
const IPHONE_SAFARI = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

const DATA = path.resolve(".data");
const BACKUP = path.resolve(".preview-data-backup");
const dataFile = (key: string) => path.join(DATA, `${encodeURIComponent(key)}.json`);
const DROP_FILE = dataFile(`drop:${date}`);

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** The lesson's keys: the next card waits on the left. */
const NEXT_KEY = "ArrowLeft";
const BACK_KEY = "ArrowRight";
const cardLabel = (i: number, n: number) => `כרטיס ${i} מתוך ${n}`;
const problems: string[] = [];
const notes: string[] = [];

/** Every screen, for the overflow and reduced-motion passes. */
const SCREENS: [string, string][] = [
  ["today", "/"],
  ["signal", `/signal/${date}`],
  ["founder", `/founder/${date}`],
  ["map", "/map"],
  ["quests", "/quests"],
  ["ideas", "/ideas"],
  ["settings", "/settings"],
  ["archive", "/archive"],
  ["archive-day", `/archive/${date}`],
  ["lesson", `/lesson/${date}/spark`],
  ["not-found", "/no-such-page"],
  ["widgets", "/dev/widgets"],
];

async function shot(page: Page, name: string, fullPage = false) {
  await page.screenshot({ path: path.join(out, `${name}.png`) as `${string}.png`, fullPage });
  console.log(`saved ${name}.png`);
}

async function newPage(browser: Browser, viewport: Viewport, signedIn: boolean, userAgent?: string): Promise<Page> {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  if (userAgent) await page.setUserAgent(userAgent);
  await page.setViewport(viewport);
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const text = m.text();
    // The error boundary logs the error it caught on purpose (68-error), and a 404 page's document load
    // reports a failed resource; neither is a bug.
    if (page.url().includes("/ideas") && expectError) return;
    if (/status of 404/.test(text) && page.url().includes("no-such-page")) return;
    problems.push(`console error on ${page.url()}: ${text.slice(0, 200)}`);
  });
  page.on("pageerror", (e) => problems.push(`page error on ${page.url()}: ${String(e).slice(0, 200)}`));
  if (signedIn) {
    const token = await createSessionToken(process.env.SESSION_SECRET ?? "", new Date());
    await context.setCookie({ name: SESSION_COOKIE, value: token, domain: "localhost", path: "/", httpOnly: true, secure: true, sameSite: "Lax" });
  }
  return page;
}
let expectError = false;

async function overflow(page: Page, label: string) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  if (wide) problems.push(`horizontal overflow at ${label}`);
}

/** Frames across a moment of motion: call right after triggering it. */
async function frames(page: Page, name: string, atMs: number[]) {
  let last = 0;
  for (const [i, t] of atMs.entries()) {
    await wait(t - last);
    last = t;
    await shot(page, `${name}-${i + 1}`);
  }
}

async function go(page: Page, url: string, settle = 1200) {
  await page.goto(`${base}${url}`, { waitUntil: "networkidle0" });
  await wait(settle);
}

async function clickByText(page: Page, text: string, selector = "button, [role=button], [role=radio], a"): Promise<boolean> {
  return page.evaluate(
    (t, sel) => {
      const el = [...document.querySelectorAll<HTMLElement>(sel)].find((b) => (b.textContent ?? "").includes(t) || b.getAttribute("aria-label")?.startsWith(t));
      el?.click();
      return Boolean(el);
    },
    text,
    selector,
  );
}

async function scrollTo(page: Page, y: number) {
  await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" as ScrollBehavior }), y);
}

/** Writes a JSON value for a store key (preview data only; `.data` is restored at the end). */
function put(key: string, value: unknown) {
  writeFileSync(dataFile(key), JSON.stringify(value));
}

/** Sample progress for the frames that need lit stars and a streak (preview only, listed in the report). */
function sampleProgress() {
  const topics: Record<string, { dropDate: string; done: boolean }> = {};
  const yesterday = new Date(Date.parse(`${date}T00:00:00Z`) - 86400000).toISOString().slice(0, 10);
  const light = (id: string, n: number) => COURSES.find((c) => c.id === id)!.topics.slice(0, n).forEach((t) => (topics[t.id] = { dropDate: yesterday, done: true }));
  light(DEFAULT_COURSE_IDS[0], 5);
  light(DEFAULT_COURSE_IDS[1], 3);
  light(DEFAULT_COURSE_IDS[2], 2);
  light("calculus-1", 4);
  const started = COURSES.find((c) => c.id === DEFAULT_COURSE_IDS[1])!.topics[3];
  topics[started.id] = { dropDate: date, done: false };
  return { completed: {}, topics, streak: { current: 7, best: 7, lastActive: yesterday, freezeWeek: null }, requestedTopicId: null };
}

async function main() {
  if (existsSync(BACKUP)) rmSync(BACKUP, { recursive: true });
  cpSync(DATA, BACKUP, { recursive: true });
  const restore = () => {
    rmSync(DATA, { recursive: true, force: true });
    renameSync(BACKUP, DATA);
  };
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--hide-scrollbars"] });
  try {
    await passcode(browser);
    await todayAndLesson(browser);
    await screens(browser);
    await states(browser);
    await widths(browser);
    await narrowAndReduced(browser);
    await keyboard(browser);
  } finally {
    await browser.close();
    restore();
  }

  console.log(problems.length === 0 ? "\nNo console errors, page errors or horizontal overflow." : `\nProblems (${problems.length}):\n- ${[...new Set(problems)].join("\n- ")}`);
  console.log(`\nKeyboard walkthrough:\n- ${notes.join("\n- ")}`);
}

// 1. Passcode pad (signed out): empty, three digits entered, a wrong code (the dots shake, the glow flickers red).
async function passcode(browser: Browser) {
  const login = await newPage(browser, PHONE, false);
  await go(login, "/login", 600);
  await shot(login, "01-passcode");
  await login.keyboard.type("246", { delay: 120 });
  await wait(300);
  await shot(login, "02-passcode-entering");
  const wrong = (process.env.APP_PASSCODE ?? "246802") === "246802" ? "246803" : "246802";
  await login.keyboard.type(wrong.slice(3), { delay: 120 });
  await frames(login, "03-passcode-wrong", [150, 400, 900]);
  await login.browserContext().close();
}

// 2. Today and the Spark lesson (the variation's original captures), plus the launch.
async function todayAndLesson(browser: Browser) {
  const page = await newPage(browser, PHONE, true);
  await page.goto(`${base}/`, { waitUntil: "domcontentloaded" });
  await frames(page, "04-today-intro", [100, 300, 600, 1000, 1600]);
  await wait(1200);
  await shot(page, "05-today");
  await shot(page, "06-today-full", true);
  await overflow(page, "Today");
  const height = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
  if (height > 40) {
    for (const [i, f] of [0.33, 0.66, 1].entries()) {
      await scrollTo(page, Math.round(height * f));
      await wait(900);
      await shot(page, `07-today-scroll-${i + 1}`);
    }
  }

  // The glow flood right after the passcode (the pad leaves this flag).
  await page.evaluate(() => sessionStorage.setItem("engineeration:unlocked", String(Date.now())));
  await page.goto(`${base}/`, { waitUntil: "domcontentloaded" });
  await frames(page, "08-unlock-flood", [150, 450, 900]);

  // The launch: tapping Start carries the Spark object into the lesson's first card. Captured on a
  // normal connection, then on a slow one (1.2 s of latency) to show it waits for the card.
  for (const [label, latency] of [
    ["", 0],
    ["-slow", 1200],
  ] as const) {
    await go(page, "/", 1500);
    const cdp = await page.createCDPSession();
    if (latency) await cdp.send("Network.emulateNetworkConditions", { offline: false, latency, downloadThroughput: -1, uploadThroughput: -1 });
    await page.evaluate(() => [...document.querySelectorAll<HTMLAnchorElement>("a")].find((a) => (a.textContent ?? "").includes("מתחילים"))?.click());
    await frames(page, `09-launch${label}`, latency ? [120, 900, 1600, 2300, 3000] : [60, 220, 420, 700, 1100]);
    const landed = await page.evaluate(() => {
      const el = document.querySelector<HTMLElement>("[data-hook-object]");
      return { card: Boolean(el), visible: el?.style.opacity !== "0", layer: Boolean(document.querySelector(".launch-curtain")) };
    });
    if (!landed.card || !landed.visible || landed.layer) problems.push(`launch${label} did not land cleanly: ${JSON.stringify(landed)}`);
    if (latency) await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await cdp.detach();
  }

  // Sample values: a 7-day streak and lit topics, to show the stats row lit and rolling.
  put("progress", sampleProgress());
  await page.goto(`${base}/`, { waitUntil: "domcontentloaded" });
  await frames(page, "07b-today-sample-values", [400, 1300, 2600]);
  rmSync(dataFile("progress"), { force: true });

  // The Spark lesson, card by card, with the widget moved and the quiz answered.
  const spark = sampleDrop.spark.status === "ok" ? sampleDrop.spark.data : null;
  if (!spark) throw new Error("sample Spark missing");
  await go(page, `/lesson/${date}/spark`, 900);
  for (const [i, card] of spark.cards.entries()) {
    const n = String(i + 1).padStart(2, "0");
    await shot(page, `10-lesson-${n}-${card.type}`);
    await overflow(page, `lesson card ${i + 1}`);
    if (card.type === "visual" && card.visual.kind === "widget") {
      const moved = await page.evaluate(() => {
        const r = document.querySelector<HTMLInputElement>("input[type=range]");
        r?.focus();
        return Boolean(r);
      });
      if (moved) {
        for (let k = 0; k < 12; k++) await page.keyboard.press("ArrowRight");
        await wait(500);
        await shot(page, `10-lesson-${n}-widget-moved`);
        await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      } else {
        problems.push("widget card has no input[type=range]");
      }
    }
    if (card.type === "idea") {
      // The signature moment: each tap on the formula lights one term with its caption. Frame 0 is the
      // formula as it first paints (it is sized before paint, so it must not move).
      const before = await page.evaluate(() => document.querySelector('section[aria-roledescription="כרטיס"]:not([aria-hidden]) .katex')?.getBoundingClientRect().width ?? 0);
      await wait(400);
      const after = await page.evaluate(() => document.querySelector('section[aria-roledescription="כרטיס"]:not([aria-hidden]) .katex')?.getBoundingClientRect().width ?? 0);
      if (Math.abs(before - after) > 0.5) problems.push(`idea formula changed size after paint (${before} → ${after})`);
      for (let k = 1; k <= 5; k++) {
        const tapped = await page.evaluate(() => {
          const stage = document.querySelector<HTMLElement>('section[aria-roledescription="כרטיס"]:not([aria-hidden]) [data-formula-stage]');
          stage?.click();
          return Boolean(stage);
        });
        if (!tapped) {
          problems.push("idea card has no formula stage to tap");
          break;
        }
        await wait(250);
        await shot(page, `12-signature-step-${k}a`);
        await wait(650);
        await shot(page, `12-signature-step-${k}`);
      }
    }
    if (card.type === "quiz") {
      const ok = await clickByText(page, card.options[card.answerIndex], "button");
      if (!ok) problems.push("could not find the quiz option by its text");
      await frames(page, `10-lesson-${n}-quiz-answered`, [120, 500, 1100]);
    }
    if (i < spark.cards.length - 1) {
      await page.keyboard.press(NEXT_KEY);
      if (i === 0) await frames(page, "11-card-transition", [40, 110, 200, 380]);
      await wait(900);
    }
  }
  // The last card: Ask about this, opened.
  await clickByText(page, "לשאול על זה", "button");
  await wait(500);
  await shot(page, "10-lesson-09-ask-open");

  // A drop stored before the app went Hebrew: its English lesson plays left to right inside the Hebrew
  // player. Written under yesterday's date for the capture (`.data` is restored at the end).
  const yesterday = new Date(Date.parse(`${date}T00:00:00Z`) - 86400000).toISOString().slice(0, 10);
  put(`drop:${yesterday}`, { ...englishDrop, date: yesterday });
  await go(page, `/lesson/${yesterday}/spark`, 900);
  await shot(page, "15-legacy-english-hook");
  await page.keyboard.press(NEXT_KEY);
  await wait(900);
  await shot(page, "15-legacy-english-idea");
  for (let k = 0; k < 2; k++) await page.keyboard.press(NEXT_KEY);
  await wait(900);
  await shot(page, "15-legacy-english-plot");
  const legacyDir = await page.evaluate(() => document.querySelector('section[aria-roledescription="כרטיס"]:not([aria-hidden])')?.closest("[dir]")?.getAttribute("dir"));
  if (legacyDir !== "ltr") problems.push(`legacy English lesson is not left to right (dir=${legacyDir})`);
  rmSync(dataFile(`drop:${yesterday}`), { force: true });

  await go(page, "/dev/widgets", 800);
  await shot(page, "20-widgets-full", true);
  await overflow(page, "widget gallery");

  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await go(page, "/", 500);
  await shot(page, "30-today-reduced-motion");
  await go(page, `/lesson/${date}/spark`, 300);
  await page.keyboard.press(NEXT_KEY);
  await wait(300);
  await shot(page, "31-lesson-reduced-motion");
  await page.browserContext().close();
}

// 3. The screens beyond Today, at phone size, each with its reveal as a frame strip.
async function screens(browser: Browser) {
  const page = await newPage(browser, PHONE, true);

  // Signal: stories lit from darkness as they scroll up.
  await go(page, `/signal/${date}`);
  await shot(page, "50-signal");
  await shot(page, "50-signal-full", true);
  for (const [i, y] of [420, 760, 1100].entries()) {
    await scrollTo(page, y);
    await wait(500);
    await shot(page, `51-signal-reveal-${i + 1}`);
  }

  // Founder: the spark gap powers on over its ember glow.
  await page.goto(`${base}/founder/${date}`, { waitUntil: "domcontentloaded" });
  await frames(page, "53-founder-reveal", [120, 420, 1000]);
  await wait(600);
  await shot(page, "52-founder");
  await shot(page, "52-founder-full", true);
  await page.type("#founder-answer", "קודם חיישני לחות בשתי חממות, ואז ברזים לפי הנתונים.");
  await clickByText(page, "לקבל ביקורת", "button");
  await wait(1200);
  await shot(page, "52b-founder-no-key");

  // Map: real progress (nothing lit), then sample progress, the sky powering on and the counter rolling.
  await go(page, "/map");
  await shot(page, "54-map");
  await shot(page, "54-map-full", true);
  put("progress", sampleProgress());
  await page.goto(`${base}/map`, { waitUntil: "domcontentloaded" });
  await frames(page, "55-map-reveal", [150, 500, 1100, 1900]);
  await shot(page, "55-map-sample-full", true);
  await scrollTo(page, 1100);
  await wait(400);
  await shot(page, "55-map-sample-constellations");
  await page.evaluate(() => document.querySelector<HTMLElement>('button[data-state="dim"]')?.click());
  await wait(600);
  await shot(page, "56-map-sheet");
  await clickByText(page, "ללמוד את זה מחר", "button");
  await wait(900);
  await shot(page, "56b-map-sheet-requested");
  await page.keyboard.press("Escape");
  rmSync(dataFile("progress"), { force: true });

  // Quests: the logic analyser, steps opened, and the reward when one is marked done.
  await page.goto(`${base}/quests`, { waitUntil: "domcontentloaded" });
  await frames(page, "57-quests-reveal", [120, 450, 1000]);
  await wait(500);
  await shot(page, "57-quests");
  await page.evaluate(() => document.querySelector<HTMLElement>("article button[aria-expanded]")?.click());
  await wait(400);
  await page.evaluate(() => document.querySelector("article")?.scrollIntoView({ block: "start" }));
  await wait(300);
  await shot(page, "58-quest-steps");
  const status = async () => page.evaluate(() => document.querySelector<HTMLElement>('article button[aria-label^="סטטוס"]')?.click());
  await status();
  await wait(500);
  await status();
  await frames(page, "59-quest-done", [100, 380, 900]);
  await scrollTo(page, 0);
  await wait(800);
  await shot(page, "59b-quests-resume-line");

  // Ideas: empty, composing, then sample ideas with pushback (preview only), delete confirm, stress-test.
  await go(page, "/ideas");
  await shot(page, "60-ideas-empty");
  await clickByText(page, "רעיון חדש", "button");
  await page.keyboard.type("ערכת חיישני לחות לחממות קטנות", { delay: 10 });
  await wait(300);
  await shot(page, "61-ideas-compose");
  put("ideas", [
    {
      id: "preview-2",
      title: "החממה הצמאה",
      body: "קודם חיישני לחות בשתי חממות, וברזים עם טיימר כגיבוי.\n(תשובה לדוגמה, רק לתצוגה המקדימה.)",
      createdAt: `${date}T07:40:00.000Z`,
      source: "founder",
      feedback: [{ at: `${date}T07:41:00.000Z`, text: "ביקורת לדוגמה לתצוגה המקדימה: מי משלם על החיישנים, החקלאית או הקואופרטיב שלה? כדאי לבדוק את זה לפני שבונים משהו." }],
    },
    { id: "preview-1", title: "מד הספק לשולחן המעבדה", body: "רעיון לדוגמה, רק לתצוגה המקדימה.", createdAt: `${date}T06:00:00.000Z`, source: "manual", feedback: [] },
  ]);
  await go(page, "/ideas");
  await shot(page, "62-ideas");
  await shot(page, "62-ideas-full", true);
  await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("article button")].find((b) => b.textContent === "מחיקה")?.click());
  await wait(200);
  await page.evaluate(() => document.querySelectorAll("article")[1]?.scrollIntoView({ block: "center" }));
  await wait(400);
  await shot(page, "62b-ideas-delete-confirm");
  await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("article button")].find((b) => (b.textContent ?? "").includes("מבחן לחץ"))?.click());
  await wait(1200);
  await shot(page, "62c-ideas-stress-no-key");

  // Settings, the archive, a past day.
  await go(page, "/settings");
  await shot(page, "63-settings");
  await shot(page, "63-settings-full", true);
  // "Rewrite today's drop" asks for a second tap: the first one turns it into the confirm.
  await clickByText(page, "כתיבה מחדש של החבילה", "button");
  await wait(250);
  await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => (b.textContent ?? "").includes("הקישו שוב"))?.scrollIntoView({ block: "center" }));
  await wait(300);
  await shot(page, "63b-settings-rewrite-confirm");
  await go(page, "/archive");
  await shot(page, "64-archive");
  await go(page, `/archive/${date}`);
  await shot(page, "65-archive-day");
  await shot(page, "65-archive-day-full", true);

  // System screens: not found, offline (the worker's own page), loading, the error boundary.
  await go(page, "/no-such-page");
  await shot(page, "66-not-found");
  const sw = readFileSync("public/sw.js", "utf8");
  const offline = new Function(`${sw.slice(sw.indexOf("const OFFLINE_HTML"), sw.indexOf("function underPath"))}; return OFFLINE_HTML;`)() as string;
  await page.setContent(offline, { waitUntil: "load" });
  await shot(page, "67-offline");
  await overflow(page, "offline page");

  await go(page, "/", 1200);
  const cdp = await page.createCDPSession();
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 2500, downloadThroughput: -1, uploadThroughput: -1 });
  await page.evaluate(() => document.querySelector<HTMLAnchorElement>('nav a[href="/quests"]')?.click());
  await wait(350);
  await shot(page, "69-loading");
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await cdp.detach();

  writeFileSync(dataFile("ideas"), "{ not json");
  expectError = true;
  await go(page, "/ideas", 800);
  await shot(page, "68-error");
  expectError = false;
  rmSync(dataFile("ideas"), { force: true });

  // The install hint, as iPhone Safari outside the home screen app sees Today.
  const ios = await newPage(browser, PHONE, true, IPHONE_SAFARI);
  await go(ios, "/", 1200);
  const hint = await ios.$('[role="note"]');
  if (hint) {
    await hint.scrollIntoView();
    await wait(600);
    await shot(ios, "75-install-hint");
  } else problems.push("install hint did not show for iPhone Safari");
  await ios.browserContext().close();
  await page.browserContext().close();
}

// 4. Empty and failure states made by changing the data for a moment.
async function states(browser: Browser) {
  const page = await newPage(browser, PHONE, true);
  const drop = JSON.parse(readFileSync(DROP_FILE, "utf8"));

  // Today, a section failed (and Spark with it): the repair line, Meanwhile, "Unavailable today".
  writeFileSync(DROP_FILE, JSON.stringify({ ...drop, spark: { status: "failed", error: "preview" }, signal: { status: "failed", error: "preview" } }));
  await go(page, "/");
  await shot(page, "70-today-repair");
  await shot(page, "70-today-repair-full", true);

  // Founder answered, and a teardown instead of a problem.
  writeFileSync(DROP_FILE, JSON.stringify(drop));
  put("progress", { completed: { [`${date}:founder`]: { at: date } } });
  await go(page, `/founder/${date}`);
  await scrollTo(page, 900);
  await wait(400);
  await shot(page, "73-founder-answered");
  rmSync(dataFile("progress"), { force: true });
  writeFileSync(DROP_FILE, JSON.stringify({ ...drop, founder: { status: "ok", data: { kind: "teardown", company: "Mobileye", lesson: { ...drop.wider.data, section: "founder" } } } }));
  await go(page, `/founder/${date}`);
  await shot(page, "74-founder-teardown");
  writeFileSync(DROP_FILE, JSON.stringify(drop));

  // No drop at all: Today isn't ready, and the archive is empty.
  unlinkSync(DROP_FILE);
  await go(page, "/");
  await shot(page, "71-today-not-ready");
  await go(page, "/archive");
  await shot(page, "72-archive-empty");
  writeFileSync(DROP_FILE, JSON.stringify(drop));
  await page.browserContext().close();
}

// 5. The main screens at tablet, laptop and wide desktop widths.
async function widths(browser: Browser) {
  put("progress", sampleProgress());
  for (const [label, vp] of [
    ["768", TABLET],
    ["1280", DESKTOP],
    ["1920", WIDE],
  ] as const) {
    const page = await newPage(browser, vp, true);
    for (const [name, url] of [
      ["today", "/"],
      ["map", "/map"],
      ["quests", "/quests"],
      ["settings", "/settings"],
      ["signal", `/signal/${date}`],
      ["ideas", "/ideas"],
    ] as const) {
      if (label !== "1280" && (name === "signal" || name === "ideas")) continue;
      await go(page, url, 1500);
      await shot(page, `80-${name}-${label}`);
      await overflow(page, `${name} at ${label}`);
    }
    await go(page, `/lesson/${date}/spark`, 600);
    await page.keyboard.press(NEXT_KEY);
    await wait(900);
    await shot(page, `80-lesson-${label}`);
    await page.browserContext().close();
  }
  rmSync(dataFile("progress"), { force: true });
}

// 6. Every screen at 320 (overflow) and under reduced motion (still works, looks intentional).
async function narrowAndReduced(browser: Browser) {
  const narrow = await newPage(browser, NARROW, true);
  for (const [name, url] of SCREENS) {
    await go(narrow, url, 700);
    await overflow(narrow, `${name} at 320`);
    if (["today", "map", "quests", "settings", "signal"].includes(name)) await shot(narrow, `85-${name}-320`);
  }
  const out = await newPage(browser, NARROW, false);
  await go(out, "/login", 400);
  await overflow(out, "login at 320");
  await out.browserContext().close();
  await narrow.browserContext().close();

  const reduced = await newPage(browser, PHONE, true);
  await reduced.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  for (const [name, url] of SCREENS) {
    await go(reduced, url, 400);
    await shot(reduced, `90-reduced-${name}`);
    await overflow(reduced, `${name} reduced`);
  }
  // Interactions still work with reduced motion: the map sheet opens, a quest moves on, a card turns.
  await go(reduced, "/map", 300);
  await reduced.evaluate(() => document.querySelector<HTMLElement>('button[data-state="dim"]')?.click());
  await wait(200);
  if (!(await reduced.$('[role="dialog"]'))) problems.push("reduced motion: map sheet did not open");
  await shot(reduced, "90-reduced-map-sheet");
  await go(reduced, `/lesson/${date}/spark`, 300);
  await reduced.keyboard.press(NEXT_KEY);
  await wait(200);
  const card = await reduced.evaluate(() => document.querySelector('section[aria-roledescription="כרטיס"]:not([aria-hidden])')?.getAttribute("aria-label"));
  if (card !== cardLabel(2, 8)) problems.push(`reduced motion: the Left arrow left the lesson on ${card}`);
  await reduced.browserContext().close();
}

/**
 * 7. Keyboard only: passcode → Today → start the lesson → the reversed arrow keys (Left forward, Right
 * back) → every card (the widget by its slider, the quiz by its option) → Done → Map → a topic's sheet.
 * At each stop it records whether the focused element shows a visible focus ring, and flags anything
 * that holds focus.
 */
async function keyboard(browser: Browser) {
  const page = await newPage(browser, DESKTOP, false);
  const focusInfo = () =>
    page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return { name: "(body)", visible: false };
      const cs = getComputedStyle(el);
      // A stretched link (the go-deeper rows) draws its ring on its ::after, around the whole row.
      const after = getComputedStyle(el, "::after");
      const ring = (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || (after.outlineStyle !== "none" && parseFloat(after.outlineWidth) > 0);
      // A range input draws its ring on the thumb (a pseudo-element), which the computed style of the input does not show.
      const thumb = el instanceof HTMLInputElement && el.type === "range";
      const name = thumb ? "RANGE" : (el.getAttribute("aria-label") || el.textContent || el.tagName).trim().replace(/\s+/g, " ").slice(0, 48);
      return { name, visible: ring || thumb };
    });
  const unseen = new Set<string>();
  /** Tabs until `match` is focused (at most `max` presses), checking the ring on every stop. */
  async function tabTo(match: (name: string) => boolean, max = 40): Promise<boolean> {
    for (let i = 0; i < max; i++) {
      await page.keyboard.press("Tab");
      await wait(60);
      const f = await focusInfo();
      if (!f.visible && f.name !== "(body)") unseen.add(f.name);
      if (match(f.name)) return true;
    }
    return false;
  }
  const step = async (label: string, ok: boolean) => {
    notes.push(`${ok ? "ok" : "FAILED"}: ${label}`);
    if (!ok) problems.push(`keyboard walkthrough failed at: ${label}`);
  };

  await go(page, "/login", 500);
  await page.keyboard.type(process.env.APP_PASSCODE ?? "", { delay: 80 });
  await page.waitForNavigation({ waitUntil: "networkidle0" }).catch(() => {});
  await wait(1200);
  await step("passcode typed on the keyboard opens Today", new URL(page.url()).pathname === "/");
  await shot(page, "95-keyboard-today");

  await step("Tab reaches Start (מתחילים)", await tabTo((n) => n.startsWith("מתחילים")));
  await shot(page, "95-keyboard-start-focused");
  await page.keyboard.press("Enter");
  await page.waitForSelector('section[aria-roledescription="כרטיס"]');
  await wait(1500);
  await step("Enter on Start opens the lesson", page.url().includes("/lesson/"));

  // The cards run right to left: the Left arrow goes forward, the Right arrow back, and the Right
  // arrow on the first card stays there.
  const cardNow = () => page.evaluate(() => document.querySelector('section[aria-roledescription="כרטיס"]:not([aria-hidden])')?.getAttribute("aria-label"));
  await page.keyboard.press(BACK_KEY);
  await wait(500);
  const stayed = (await cardNow()) === cardLabel(1, 8);
  await page.keyboard.press(NEXT_KEY);
  await wait(700);
  const forward = (await cardNow()) === cardLabel(2, 8);
  await page.keyboard.press(BACK_KEY);
  await wait(700);
  const backAgain = (await cardNow()) === cardLabel(1, 8);
  await step("Left arrow goes to the next card, Right arrow back, and Right on the first card stays", stayed && forward && backAgain);

  const spark = sampleDrop.spark.status === "ok" ? sampleDrop.spark.data : null;
  for (const [i, card] of (spark?.cards ?? []).entries()) {
    if (card.type === "visual" && card.visual.kind === "widget") {
      const ok = await tabTo((n) => n === "RANGE", 20);
      const before = await page.evaluate(() => (document.activeElement as HTMLInputElement).value);
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("ArrowRight");
      const after = await page.evaluate(() => (document.activeElement as HTMLInputElement).value);
      const stays = (await cardNow()) === cardLabel(i + 1, 8);
      await shot(page, "95-keyboard-widget");
      await step("Tab reaches the widget's slider; Right raises it (an LTR island) and the card stays", ok && Number(after) > Number(before) && stays);
      await page.keyboard.press("Escape");
    }
    if (card.type === "idea") {
      // The formula's keyboard control is the hint under it ("הקישו על הנוסחה").
      const ok = await tabTo((n) => n.startsWith("הקישו על הנוסחה"), 20);
      await page.keyboard.press("Enter");
      await wait(300);
      await shot(page, "95-keyboard-formula");
      await step("Tab reaches the formula's control and Enter lights a term", ok);
    }
    if (card.type === "quiz") {
      const answer = card.options[card.answerIndex];
      const ok = await tabTo((n) => n.includes(answer.slice(0, 20)), 20);
      await page.keyboard.press("Enter");
      await wait(600);
      await shot(page, "95-keyboard-quiz");
      await step("Tab reaches the right quiz option and Enter answers it", ok);
    }
    if (i < (spark?.cards.length ?? 0) - 1) {
      // Focus may sit on a control (where arrows belong to it): move it to the Next pill and press it.
      const ok = await tabTo((n) => n.startsWith("הבא"), 30);
      await page.keyboard.press("Enter");
      await wait(700);
      if (!ok) await step(`Tab reaches Next on card ${i + 1}`, ok);
    }
  }
  const atLast = await page.evaluate(() => document.querySelector('section[aria-roledescription="כרטיס"]:not([aria-hidden])')?.getAttribute("aria-label"));
  await step("Next (הבא) walks through every card", atLast === cardLabel(spark?.cards.length ?? 0, spark?.cards.length ?? 0));
  const done = await tabTo((n) => n.startsWith("סיימתי"), 30);
  await page.keyboard.press("Enter");
  await wait(1500);
  await shot(page, "95-keyboard-done");
  await step("Tab reaches Done (סיימתי) and Enter completes the lesson", done && Boolean(await page.$('[aria-label="השיעור הושלם"]')));

  const back = await tabTo((n) => n.startsWith("חזרה להיום"), 30);
  await page.keyboard.press("Enter");
  await wait(1500);
  await step("Back to Today from the celebration", back && new URL(page.url()).pathname === "/");
  const map = await tabTo((n) => n === "מפה", 60);
  await page.keyboard.press("Enter");
  await wait(1800);
  await step("Tab reaches the Map tab", map && page.url().includes("/map"));
  const star = await tabTo((n) => n.includes("עוד לא נדלק"), 60);
  await page.keyboard.press("Enter");
  await wait(600);
  const dialog = await page.$('[role="dialog"]');
  const closeFocused = (await focusInfo()).name === "סגירה";
  await shot(page, "95-keyboard-map-sheet");
  await step("Tab reaches a dim star; Enter opens its sheet with focus on Close", star && Boolean(dialog) && closeFocused);
  const inside: boolean[] = [];
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press("Tab");
    inside.push(await page.evaluate(() => Boolean(document.activeElement?.closest('[role="dialog"]'))));
  }
  await step("Tab stays inside the open sheet", inside.every(Boolean));
  await page.keyboard.press("Escape");
  await wait(300);
  const returned = (await focusInfo()).name.includes("עוד לא נדלק");
  await step("Escape closes the sheet and focus returns to the star", !(await page.$('[role="dialog"]')) && returned);
  notes.push(unseen.size === 0 ? "every focus stop showed a visible ring" : `no visible ring on: ${[...unseen].join(" | ")}`);
  await page.browserContext().close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
