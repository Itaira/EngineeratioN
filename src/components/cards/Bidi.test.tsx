import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { wordUnits } from "../keynote/WordLight";
import { Bidi, dirOf, isHebrew } from "./Bidi";
import { lessonIsHebrew } from "./direction";
import { sampleDrop } from "@/test/fixtures/sample-drop";
import { sampleDropHe } from "@/test/fixtures/sample-drop-he";

describe("mixed-direction text", () => {
  it("takes a block's direction from its dominant script, not its first letter", () => {
    expect(dirOf("Intel מכריזה על שבב חדש לרשתות נוירונים")).toBe("rtl");
    expect(dirOf("Every wave is a stack of sines")).toBe("ltr");
    expect(dirOf("1909")).toBeUndefined();
    expect(isHebrew("מסנן RC")).toBe(true);
  });

  it("isolates Latin runs inside Hebrew, keeping C++ whole and the full stop outside", () => {
    const { container } = render(
      <p>
        <Bidi text="כותבים ב-C++ ובודקים ב-sigrok PulseView." />
      </p>,
    );
    const runs = [...container.querySelectorAll("bdi")].map((b) => [b.textContent, b.getAttribute("dir")]);
    expect(runs).toEqual([
      ["C++", "ltr"],
      ["sigrok PulseView", "ltr"],
    ]);
    expect(container.textContent).toBe("כותבים ב-C++ ובודקים ב-sigrok PulseView.");
  });

  it("keeps numbers with their units and inline maths in order inside Hebrew", () => {
    const runs = (text: string) => {
      const { container } = render(
        <p>
          <Bidi text={text} />
        </p>,
      );
      expect(container.textContent).toBe(text);
      return [...container.querySelectorAll("bdi")].map((b) => b.textContent);
    };
    expect(runs("נשארות רק 1, 3, 5 וכן הלאה, וכל אחת קטנה כמו 1/k.")).toEqual(["1/k"]);
    expect(runs("תדר הרשת הוא 50 Hz והמתח 3.3 V.")).toEqual(["50 Hz", "3.3 V"]);
    expect(runs("זמן המחזור: f = 1/T, כלומר 2πf.")).toEqual(["f = 1/T", "2πf"]);
    expect(runs("ההגבר יורד ב-3 dB, עד -3 dB בנקודת הקיטעון.")).toEqual(["3 dB", "-3 dB"]);
    expect(runs("נגד של 10kΩ וקבל של 1,000 pF")).toEqual(["10kΩ", "1,000 pF"]);
    // Bare numbers, times and years are left to the browser.
    expect(runs("בשנת 2020, בשעה 12:30, נמכרו 1,000 יחידות.")).toEqual([]);
    expect(runs("בשנת 2020, Intel הכריזה.")).toEqual(["Intel"]);
  });

  it("sets a text with no Hebrew in it as one left-to-right island", () => {
    const { container } = render(<Bidi text="1/RC" />);
    expect(container.querySelector("bdi")?.getAttribute("dir")).toBe("ltr");
    expect(container.textContent).toBe("1/RC");
  });

  it("keeps a number beside its unit when lighting word by word", () => {
    expect(wordUnits("תדר של 50 Hz בדיוק.").map((u) => u.text)).toEqual(["תדר", "של", "50 Hz", "בדיוק."]);
    expect(wordUnits("נשארות רק 1, 3, 5 וכן הלאה").map((u) => u.text)).toEqual(["נשארות", "רק", "1,", "3,", "5", "וכן", "הלאה"]);
  });

  it("still isolates Hebrew runs inside an English sentence (a lesson stored before the switch)", () => {
    const { container } = render(<Bidi text="Watch the impedance (עכבה) here." />);
    const bdi = container.querySelector("bdi")!;
    expect(bdi.textContent).toBe("עכבה");
    expect(bdi.getAttribute("lang")).toBe("he");
  });

  it("lights Hebrew word by word, with a run of Latin words as one unit", () => {
    expect(wordUnits("בודקים עם sigrok PulseView בבית.").map((u) => u.text)).toEqual(["בודקים", "עם", "sigrok PulseView", "בבית."]);
  });

  it("tells a Hebrew lesson from an English one", () => {
    if (sampleDropHe.spark.status !== "ok" || sampleDrop.spark.status !== "ok") throw new Error("fixture");
    expect(lessonIsHebrew(sampleDropHe.spark.data)).toBe(true);
    expect(lessonIsHebrew(sampleDrop.spark.data)).toBe(false);
  });
});
