import type { Lesson } from "../engine/types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyLesson = Lesson<any>;

/**
 * Every built lesson, loaded on demand (one chunk per lesson).
 * To add a lesson: create src/lessons/<slug>.ts, add a loader here, flip its topic to "ready".
 */
const LOADERS: Record<string, () => Promise<AnyLesson>> = {
  "linear-search": () => import("./linearSearch").then((m) => m.linearSearch),
  "binary-search": () => import("./binarySearch").then((m) => m.binarySearch),
  "bubble-sort": () => import("./bubbleSort").then((m) => m.bubbleSort),
  "selection-sort": () => import("./selectionSort").then((m) => m.selectionSort),
  "insertion-sort": () => import("./insertionSort").then((m) => m.insertionSort),
};

const cache = new Map<string, Promise<AnyLesson>>();

export const lessonSlugs = (): string[] => Object.keys(LOADERS);

export const hasLesson = (slug: string | undefined): slug is string =>
  !!slug && Object.prototype.hasOwnProperty.call(LOADERS, slug);

/** Load (and cache) a lesson module. A failed load is not cached, so the next call retries. */
export function loadLesson(slug: string): Promise<AnyLesson> {
  if (!hasLesson(slug)) return Promise.reject(new Error(`No lesson “${slug}”.`));
  let p = cache.get(slug);
  if (!p) {
    p = LOADERS[slug]();
    cache.set(slug, p);
    p.catch(() => cache.delete(slug));
  }
  return p;
}
