import type { Lesson } from "../engine/types";
import { sumOfArray } from "./sumOfArray";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyLesson = Lesson<any>;

/** Every built lesson, keyed by slug. Add a lesson here and flip its topic to "ready". */
const LESSONS: AnyLesson[] = [sumOfArray];

const bySlug = new Map<string, AnyLesson>(LESSONS.map((l) => [l.slug, l]));

export const getLesson = (slug: string | undefined): AnyLesson | undefined =>
  slug ? bySlug.get(slug) : undefined;

export const lessonSlugs = (): string[] => LESSONS.map((l) => l.slug);
