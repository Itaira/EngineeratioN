import { CURRENT_COURSES } from "@/data/curriculum/current";
import { MANDATORY_COURSES } from "@/data/curriculum/mandatory";
import { TRACK_COURSES } from "@/data/curriculum/tracks";
import { EXTRA_COURSES } from "@/data/curriculum/extras";
import type { Course, Topic } from "./types";

export type { Course, Topic } from "./types";

export const COURSES: Course[] = [
  ...CURRENT_COURSES,
  ...MANDATORY_COURSES,
  ...TRACK_COURSES,
  ...EXTRA_COURSES,
];

export function getCourse(id: string): Course | null {
  return COURSES.find((c) => c.id === id) ?? null;
}

export function getTopic(id: string): { topic: Topic; course: Course } | null {
  for (const course of COURSES) {
    const topic = course.topics.find((t) => t.id === id);
    if (topic) return { topic, course };
  }
  return null;
}
