import type { Lesson } from "@/lib/content/schema";
import type { SectionKey } from "../sections";
import { globeDrawing, ledDrawing, logicDrawing, radioDrawing, sparkDrawing, sparkGapDrawing, type Drawing } from "./geometry";

/** Each section's self-luminous object: the day's concept for Spark, a fixed drawing for the others. */
export function sectionDrawing(section: SectionKey, lesson: Lesson | null = null): Drawing {
  switch (section) {
    case "spark":
      return sparkDrawing(lesson);
    case "wider":
      return globeDrawing();
    case "signal":
      return radioDrawing();
    case "founder":
      return sparkGapDrawing();
    case "levelup":
      // The Quests screen's logic analyser, as a full capture.
      return logicDrawing(10, 10);
  }
}

export const rewardDrawing = ledDrawing;
