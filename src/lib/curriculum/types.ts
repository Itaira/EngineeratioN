import type { WidgetId } from "@/lib/widgets/registry";

export type Topic = {
  id: string;
  title: string;
  unit: number;
  brief: string;
  hebrewTerms: { en: string; he: string }[];
  widgets: WidgetId[];
};

export type Course = {
  id: string;
  name: string;
  nameHe: string;
  kind: "mandatory" | "track" | "extra";
  /** 1 = Y1 A, 2 = Y1 B, 3 = Y2 A, 4 = Y2 B, 5 = Y3; null for track and extra. */
  term: number | null;
  track: string | null;
  maxUnit: number;
  topics: Topic[];
};
