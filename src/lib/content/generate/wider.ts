import { daysBetween } from "@/lib/time";
import type { LessonSpec } from "./lesson";
import { titleList } from "./prompts";

/** The ten Wider World domains of the design (section 5.2), one per day in this order. */
export const WIDER_DOMAINS: string[] = [
  "History",
  "Economics and finance",
  "Psychology",
  "Biology and medicine",
  "Philosophy",
  "Geopolitics",
  "Art and design",
  "Space and physics",
  "Law",
  "Language",
];

const EPOCH = "2026-01-01";

/** Today's Wider World lesson: the domain rotates daily from 2026-01-01; the model picks the topic inside it. */
export function widerSpec(date: string, pastTitles: string[], currentCourses: string[]): LessonSpec {
  const n = WIDER_DOMAINS.length;
  const domain = WIDER_DOMAINS[((daysBetween(EPOCH, date) % n) + n) % n];
  const brief = [
    `Domain: ${domain}`,
    "Choose one specific topic within this domain.",
    titleList("Wider World titles already covered; choose a different topic", pastTitles),
  ].join("\n\n");
  return { section: "wider", label: domain, topicId: null, brief, requireHebrew: false, currentCourses };
}
