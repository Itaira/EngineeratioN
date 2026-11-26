import { describe, expect, it } from "vitest";
import { QuestSchema } from "@/lib/content/schema";
import { SEED_QUESTS } from "./quests";

describe("SEED_QUESTS", () => {
  it("has at least 20 quests, each with steps and a real resume line", () => {
    expect(SEED_QUESTS.length).toBeGreaterThanOrEqual(20);
    expect(SEED_QUESTS.every((q) => q.steps.length >= 2 && q.resumeBullet.length > 20)).toBe(true);
  });

  it("covers the tools named in the design", () => {
    for (const word of ["Git", "LTspice", "KiCad", "FPGA", "MATLAB", "Linux", "GitHub"]) {
      expect(JSON.stringify(SEED_QUESTS)).toContain(word);
    }
    for (const word of ["Python", "Verilog", "Arduino", "STM32", "ESP32"]) expect(JSON.stringify(SEED_QUESTS)).toContain(word);
  });

  it("covers every category: tools, projects, competitions, portfolio and career", () => {
    const categories = new Set(SEED_QUESTS.map((q) => q.category));
    expect([...categories].sort()).toEqual(["career", "competition", "portfolio", "project", "tool"]);
  });

  it("gives every quest a unique seed id, 2 to 5 steps, and a valid shape", () => {
    const ids = SEED_QUESTS.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const q of SEED_QUESTS) {
      expect(QuestSchema.parse(q)).toEqual(q);
      expect(q.id).toMatch(/^seed\/[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(q.source).toBe("seed");
      expect(q.steps.length).toBeGreaterThanOrEqual(2);
      expect(q.steps.length).toBeLessThanOrEqual(5);
    }
    expect(ids).toContain("seed/git-basics");
  });

  it("is written in Hebrew, with Latin letters kept for tool names", () => {
    for (const q of SEED_QUESTS) {
      for (const text of [q.title, q.why, q.resumeBullet, ...q.steps]) expect(text).toMatch(/[\u0590-\u05FF]/);
    }
  });

  it("writes resume lines as a Hebrew CV would: an action noun, no first person", () => {
    for (const q of SEED_QUESTS) {
      expect(q.resumeBullet).toMatch(/^[\u0590-\u05FF]/);
      expect(q.resumeBullet).not.toMatch(/^אני|\s(שלי|אותי)(\s|$)/);
    }
  });

  it("claims nothing the quest does not make true: no team size, no skills list", () => {
    const line = (id: string) => SEED_QUESTS.find((q) => q.id === `seed/${id}`)!.resumeBullet;
    expect(line("student-hackathon")).not.toMatch(/\d|שניים|שלושה|ארבעה|חמישה|צוות של/);
    expect(line("student-position-prep")).toBe("הכנת קורות חיים וחומרי ראיון למשרות סטודנטים בהנדסה");
  });
});
