import type { Bucket } from "@/lib/curriculum/picker";
import type { Course, Topic } from "@/lib/curriculum/types";
import type { LessonSpec } from "./lesson";
import { titleList } from "./prompts";

/** The picker's bucket in plain words, so the writer knows whether he has seen this material. */
function origin(bucket: Bucket, course: Course): string {
  switch (bucket) {
    case "current":
      return "a course he is taking now, at about the point his lectures have reached";
    case "review":
      return "a course he already took";
    case "preview":
      return course.kind === "track" ? "a preview of a specialization track" : "a course ahead of him in the degree";
    case "extra":
      return "an industry skill his courses do not teach";
    case "requested":
      return "a topic he asked for";
  }
}

/**
 * The Spark lesson for a picked topic: the brief carries the topic, where it came from, its Hebrew
 * terms, widgets and titles to avoid. `currentCourses` are the names of the courses he is taking now.
 */
export function sparkSpec(
  pick: { topic: Topic; course: Course; bucket: Bucket },
  coveredTitles: string[],
  currentCourses: string[],
): LessonSpec {
  const { topic, course, bucket } = pick;
  const hebrew =
    topic.hebrewTerms.length > 0
      ? `Hebrew terms from his course, to use in the lesson (the Hebrew is what the sentence says; the English goes in a gloss, one per idea card, each term once):\n${topic.hebrewTerms.map((t) => `- ${t.he} (English: ${t.en})`).join("\n")}`
      : "Hebrew terms: none listed for this topic, so every hebrew field is null; still write the lesson in Hebrew, with the terms an Israeli university course would use.";
  const widgets =
    topic.widgets.length > 0
      ? `Widgets that illustrate this topic: ${topic.widgets.join(", ")}. Use one if it fits the lesson you write.`
      : "No widget is tied to this topic. Use one from the catalog only if it truly illustrates your idea.";
  const brief = [
    `Course: ${course.name} (in Hebrew: ${course.nameHe})`,
    `Where this topic comes from: ${origin(bucket, course)}.`,
    `Topic: ${topic.title} (in Hebrew: ${topic.titleHe})`,
    `What it covers: ${topic.brief}`,
    hebrew,
    widgets,
    titleList("Titles already covered; do not repeat them or their angle", coveredTitles),
  ].join("\n\n");
  return {
    section: "spark",
    // The label shown above the lesson is the course's Hebrew name.
    label: course.nameHe,
    topicId: topic.id,
    brief,
    requireHebrew: topic.hebrewTerms.length > 0,
    currentCourses,
  };
}
