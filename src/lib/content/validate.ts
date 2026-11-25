import katex from "katex";
import { WIDGET_IDS } from "@/lib/widgets/registry";
import type { Card, LessonDraft } from "./schema";

const HOOK_MAX_WORDS = 25;
const TEXT_MAX_WORDS = 45;

const wordCount = (s: string) => s.split(/\s+/).filter(Boolean).length;

/** Returns every broken rule (empty array means valid). Error strings are fed back to the model. */
export function validateLesson(draft: LessonDraft, opts: { requireHebrew: boolean }): string[] {
  const errors: string[] = [];
  const cards = draft.cards;

  if (cards.length < 6 || cards.length > 9) errors.push("expected 6–9 cards");
  if (cards[0]?.type !== "hook") errors.push("first card must be a hook");

  const last = cards[cards.length - 1];
  if (last?.type !== "deeper") errors.push("last card must be a deeper card");
  else if (last.links.length < 1 || last.links.length > 3) errors.push("deeper card needs 1–3 links");

  if (!cards.some((c) => c.type === "visual")) errors.push("needs at least one visual card");
  if (!cards.some((c) => c.type === "quiz")) errors.push("needs at least one quiz card");

  cards.forEach((card, i) => {
    const at = `card ${i + 1}`;
    checkCard(card, at, errors);
  });

  if (opts.requireHebrew && !cards.some((c) => c.type === "idea" && c.hebrew !== null)) {
    errors.push("needs at least one idea card with a hebrew gloss");
  }
  return errors;
}

function checkCard(card: Card, at: string, errors: string[]) {
  switch (card.type) {
    case "hook": {
      const n = wordCount(card.text);
      if (n > HOOK_MAX_WORDS) errors.push(`hook text over ${HOOK_MAX_WORDS} words (${at}, ${n} words)`);
      break;
    }
    case "idea": {
      const n = wordCount(card.text);
      if (n > TEXT_MAX_WORDS) errors.push(`idea text over ${TEXT_MAX_WORDS} words (${at}, ${n} words)`);
      if (card.formula !== null) {
        try {
          katex.renderToString(card.formula, { throwOnError: true });
        } catch (e) {
          const msg = e instanceof Error ? e.message : String(e);
          errors.push(`formula does not parse as KaTeX (${at}): ${msg}`);
        }
      }
      break;
    }
    case "analogy":
    case "realworld": {
      const n = wordCount(card.text);
      if (n > TEXT_MAX_WORDS) errors.push(`${card.type} text over ${TEXT_MAX_WORDS} words (${at}, ${n} words)`);
      break;
    }
    case "quiz": {
      if (card.options.length < 3 || card.options.length > 4) errors.push(`quiz needs 3–4 options (${at})`);
      if (!Number.isInteger(card.answerIndex) || card.answerIndex < 0 || card.answerIndex >= card.options.length) {
        errors.push(`quiz answerIndex out of range (${at})`);
      }
      break;
    }
    case "visual": {
      const v = card.visual;
      if (v.kind === "widget" && !(WIDGET_IDS as readonly string[]).includes(v.widgetId)) {
        errors.push(`unknown widget id '${v.widgetId}' (${at})`);
      }
      break;
    }
    default:
      break;
  }
}
