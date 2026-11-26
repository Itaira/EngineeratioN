// @vitest-environment node
import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import manifest from "./manifest";

describe("manifest", () => {
  const m = manifest();

  it("is a standalone app on the app's dark background", () => {
    expect(m).toMatchObject({ name: "Engineeration", start_url: "/", display: "standalone", theme_color: "#0B0F1A", background_color: "#0B0F1A" });
  });

  it("lists 192, 512 and a maskable 512 icon, each a file under public/", () => {
    const icons = m.icons ?? [];
    expect(icons.map((i) => `${i.sizes}:${i.purpose}`)).toEqual(["192x192:any", "512x512:any", "512x512:maskable"]);
    for (const i of icons) expect(existsSync(path.join(process.cwd(), "public", i.src)), i.src).toBe(true);
  });

  it("has the iOS home screen icon", () => {
    expect(existsSync(path.join(process.cwd(), "public/icons/apple-touch-icon.png"))).toBe(true);
  });
});
