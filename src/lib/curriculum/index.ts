import { CURRENT_COURSES } from "@/data/curriculum/current";
import type { Course, Topic } from "./types";

export type { Course, Topic } from "./types";

// Task 5 adds more course lists here.
export const COURSES: Course[] = [...CURRENT_COURSES];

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
