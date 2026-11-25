import type { Course, Topic } from "@/lib/curriculum/types";
import type { LessonSpec } from "./lesson";
import { titleList } from "./prompts";

/** The Spark lesson for a picked topic: the brief carries the topic, its Hebrew terms, widgets and titles to avoid. */
export function sparkSpec(pick: { topic: Topic; course: Course }, coveredTitles: string[]): LessonSpec {
  const { topic, course } = pick;
  const hebrew =
    topic.hebrewTerms.length > 0
      ? `Hebrew terms to gloss, each once:\n${topic.hebrewTerms.map((t) => `- ${t.en} = ${t.he}`).join("\n")}`
      : "Hebrew terms: none for this topic, so every hebrew field is null.";
  const widgets =
    topic.widgets.length > 0
      ? `Widgets that illustrate this topic: ${topic.widgets.join(", ")}. Use one if it fits the lesson you write.`
      : "No widget is tied to this topic. Use one from the catalog only if it truly illustrates your idea.";
  const brief = [
    `Course: ${course.name}`,
    `Topic: ${topic.title}`,
    `What it covers: ${topic.brief}`,
    hebrew,
    widgets,
    titleList("Titles already covered; do not repeat them or their angle", coveredTitles),
  ].join("\n\n");
  return { section: "spark", label: course.name, topicId: topic.id, brief, requireHebrew: topic.hebrewTerms.length > 0 };
}
