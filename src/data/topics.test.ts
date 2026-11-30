import { describe, expect, it } from "vitest";
import { lessonSlugs } from "../lessons";
import { categories, topics } from "./topics";

describe("topic registry", () => {
  it("has the 14 categories from the brief", () => {
    expect(categories).toHaveLength(14);
  });
  it("has unique, URL-safe slugs", () => {
    const slugs = topics.map((t) => t.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });
  it("covers every topic in section 7", () => {
    expect(topics).toHaveLength(86);
  });
  it("ready topics and registered lessons match exactly", () => {
    const ready = topics.filter((t) => t.status === "ready").map((t) => t.slug).sort();
    expect(ready).toEqual(lessonSlugs().sort());
  });
});
