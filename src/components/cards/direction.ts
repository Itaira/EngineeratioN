import type { Card, Lesson } from "@/lib/content/schema";
import { isHebrew } from "./Bidi";

/** Every sentence a card shows, for telling which language a stored lesson was written in. */
function cardText(card: Card): string {
  switch (card.type) {
    case "hook":
    case "analogy":
      return card.text;
    case "idea":
    case "realworld":
      return `${card.title} ${card.text}`;
    case "visual":
      return card.caption;
    case "quiz":
      return `${card.question} ${card.options.join(" ")} ${card.explanation}`;
    case "deeper":
      return card.links.map((l) => l.label).join(" ");
  }
}

/**
 * True for a Hebrew lesson (everything built since the app went Hebrew). Drops stored before that are
 * English; the player then sets their cards left to right inside the Hebrew interface.
 */
export function lessonIsHebrew(lesson: Pick<Lesson, "title" | "cards">): boolean {
  return isHebrew([lesson.title, ...lesson.cards.map(cardText)].join(" "));
}
