import { z } from "zod";
import type { Ai } from "@/lib/ai/types";
import type { FounderItem } from "@/lib/content/schema";
import { daysBetween } from "@/lib/time";
import { generateLesson } from "./lesson";
import {
  COMPANY_SYSTEM,
  PROBLEM_SYSTEM,
  companyUserPrompt,
  problemUserPrompt,
  teardownBrief,
} from "./prompts";

/** Model-facing schemas: every field required. */
const CompanySchema = z.object({ company: z.string() });
const ProblemSchema = z.object({ title: z.string(), scenario: z.string(), question: z.string() });

const EPOCH = "2026-01-01";

/**
 * Founder Mode alternates by day index from 2026-01-01: even days a teardown, odd days a problem.
 * `currentCourses` (course names) describe the reader in the teardown lesson's prompt.
 */
export async function generateFounder(ai: Ai, date: string, pastTitles: string[], currentCourses: string[]): Promise<FounderItem> {
  const day = daysBetween(EPOCH, date);
  if (Math.abs(day) % 2 === 1) {
    const problem = await ai.structured({
      kind: "drop",
      system: PROBLEM_SYSTEM,
      user: problemUserPrompt(pastTitles),
      schema: ProblemSchema,
    });
    return { kind: "problem", ...problem };
  }

  const picked = await ai.structured({
    kind: "drop",
    system: COMPANY_SYSTEM,
    user: companyUserPrompt(pastTitles),
    schema: CompanySchema,
  });
  const company = picked.company.trim();
  if (!company) throw new Error("no company chosen for the teardown");
  const lesson = await generateLesson(ai, {
    section: "founder",
    label: company,
    topicId: null,
    brief: teardownBrief(company, pastTitles),
    requireHebrew: false,
    currentCourses,
  });
  return { kind: "teardown", company, lesson };
}
