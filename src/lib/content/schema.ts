import { z } from "zod";
import { WIDGET_IDS } from "@/lib/widgets/registry";

/*
 * Two lesson schemas, because the model-facing one is compiled to a strict JSON schema
 * (objects, arrays, strings, numbers, booleans, null, enums, anyOf; every field required;
 * no tuples, records, optional keys or length/range constraints). Rules like card counts and
 * word caps live in validateLesson. See docs/content-engine.md.
 *
 *   LessonDraftSchema: sent to the model. Plot `points` is always null.
 *   LessonSchema:      stored. Plot `points` may be filled in. Adds section, label, topicId, corrections.
 */

const WidgetIdSchema = z.enum(WIDGET_IDS);

const plotBase = {
  kind: z.literal("plot"),
  expr: z.string(),
  xMin: z.number(),
  xMax: z.number(),
  xLabel: z.string(),
  yLabel: z.string(),
};

const otherVisuals = [
  z.object({
    kind: z.literal("blocks"),
    nodes: z.array(z.object({ id: z.string(), label: z.string() })),
    edges: z.array(z.object({ from: z.string(), to: z.string(), label: z.string().nullable() })),
  }),
  z.object({
    kind: z.literal("compare"),
    left: z.object({ title: z.string(), points: z.array(z.string()) }),
    right: z.object({ title: z.string(), points: z.array(z.string()) }),
  }),
  z.object({ kind: z.literal("stat"), value: z.string(), label: z.string() }),
  z.object({
    kind: z.literal("timeline"),
    events: z.array(z.object({ when: z.string(), what: z.string() })),
  }),
  z.object({
    kind: z.literal("widget"),
    widgetId: WidgetIdSchema,
    params: z.array(z.object({ name: z.string(), value: z.number() })),
  }),
] as const;

const DraftVisualSchema = z.discriminatedUnion("kind", [
  z.object({ ...plotBase, points: z.null() }),
  ...otherVisuals,
]);

const VisualSchema = z.discriminatedUnion("kind", [
  z.object({
    ...plotBase,
    points: z.array(z.tuple([z.number(), z.number()])).nullable(),
  }),
  ...otherVisuals,
]);

function cardSchema<V extends z.ZodType>(visual: V) {
  return z.discriminatedUnion("type", [
    z.object({ type: z.literal("hook"), emoji: z.string(), text: z.string() }),
    z.object({
      type: z.literal("idea"),
      title: z.string(),
      text: z.string(),
      formula: z.string().nullable(),
      hebrew: z.object({ en: z.string(), he: z.string() }).nullable(),
    }),
    z.object({ type: z.literal("analogy"), emoji: z.string(), text: z.string() }),
    z.object({ type: z.literal("visual"), caption: z.string(), visual }),
    z.object({ type: z.literal("realworld"), title: z.string(), text: z.string() }),
    z.object({
      type: z.literal("quiz"),
      question: z.string(),
      options: z.array(z.string()),
      answerIndex: z.number(),
      explanation: z.string(),
    }),
    z.object({
      type: z.literal("deeper"),
      links: z.array(
        z.object({ label: z.string(), query: z.string(), site: z.enum(["youtube", "web"]) }),
      ),
    }),
  ]);
}

const DraftCardSchema = cardSchema(DraftVisualSchema);
const CardSchema = cardSchema(VisualSchema);

export const LessonDraftSchema = z.object({
  title: z.string(),
  teaser: z.string(),
  minutes: z.number(),
  cards: z.array(DraftCardSchema),
});

const LessonBase = z.object({
  title: z.string(),
  teaser: z.string(),
  minutes: z.number(),
  cards: z.array(CardSchema),
});

export const LessonSchema = LessonBase.extend({
  section: z.enum(["spark", "wider", "founder"]),
  label: z.string(),
  topicId: z.string().nullable(),
  corrections: z.number(),
});

export const TagSchema = z.enum(["AI", "Chips", "Science", "Space", "Energy", "Startups", "Software"]);

export const StorySchema = z.object({
  title: z.string(),
  url: z.string(),
  source: z.string(),
  what: z.string(),
  why: z.string(),
  tag: TagSchema,
});

export const NewsDigestSchema = z.object({ stories: z.array(StorySchema) });

export const FounderItemSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("teardown"), company: z.string(), lesson: LessonSchema }),
  z.object({
    kind: z.literal("problem"),
    title: z.string(),
    scenario: z.string(),
    question: z.string(),
  }),
]);

export const QuestSchema = z.object({
  id: z.string(),
  title: z.string(),
  why: z.string(),
  steps: z.array(z.string()),
  resumeBullet: z.string(),
  category: z.enum(["tool", "project", "competition", "portfolio", "career"]),
  source: z.enum(["seed", "ai"]),
});

function sectionSchema<T extends z.ZodType>(data: T) {
  return z.discriminatedUnion("status", [
    z.object({ status: z.literal("ok"), data }),
    z.object({ status: z.literal("failed"), error: z.string() }),
  ]);
}

export const DropSchema = z.object({
  date: z.string(),
  generatedAt: z.string(),
  spark: sectionSchema(LessonSchema),
  wider: sectionSchema(LessonSchema),
  signal: sectionSchema(NewsDigestSchema),
  founder: sectionSchema(FounderItemSchema),
  quest: QuestSchema.nullable(),
});

export type Visual = z.infer<typeof VisualSchema>;
export type Card = z.infer<typeof CardSchema>;
export type LessonDraft = z.infer<typeof LessonBase>;
export type Lesson = z.infer<typeof LessonSchema>;
export type SectionId = "spark" | "wider" | "signal" | "founder";
export type Tag = z.infer<typeof TagSchema>;
export type Story = z.infer<typeof StorySchema>;
export type NewsDigest = z.infer<typeof NewsDigestSchema>;
export type FounderItem = z.infer<typeof FounderItemSchema>;
export type Quest = z.infer<typeof QuestSchema>;
export type Section<T> = { status: "ok"; data: T } | { status: "failed"; error: string };
export type Drop = z.infer<typeof DropSchema>;
