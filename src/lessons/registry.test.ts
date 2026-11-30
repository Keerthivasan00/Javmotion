import { describe, expect, it } from "vitest";
import { MAX_STEPS } from "../engine/types";
import { expectValidTrace } from "../engine/testkit";
import { topics } from "../data/topics";
import { hasLesson, lessonSlugs, loadLesson } from "./index";

describe("lesson registry", () => {
  it("every topic marked ready has a lazy loader and vice versa", () => {
    const ready = topics.filter((t) => t.status === "ready").map((t) => t.slug).sort();
    expect(ready).toEqual(lessonSlugs().sort());
    expect(hasLesson("nope")).toBe(false);
  });

  for (const slug of lessonSlugs()) {
    describe(slug, () => {
      it("has the required lesson content", async () => {
        const l = await loadLesson(slug);
        const topic = topics.find((t) => t.slug === slug)!;
        expect(l.slug).toBe(slug);
        expect(l.category).toBe(topic.category);
        expect(l.difficulty).toBe(topic.difficulty);
        expect(l.intro.length).toBeGreaterThan(60);
        expect(l.notice?.length ?? 0).toBeGreaterThan(30);
        expect(l.complexity.time && l.complexity.space && l.complexity.why).toBeTruthy();
        expect(l.presets.length).toBeGreaterThanOrEqual(3);
        expect(l.presets.length).toBeLessThanOrEqual(4);
        expect(l.presets.some((p) => p.input === l.defaultInput)).toBe(true);
        expect(l.inputHint).toBeTruthy();
        // Java and pseudocode share line keys
        const jk = new Set(l.java.map(([k]) => k));
        for (const [k] of l.pseudocode) expect(jk.has(k), `pseudocode key "${k}" exists in java`).toBe(true);
        expect(l.java.some(([, text]) => /static void main/.test(text))).toBe(true);
      });

      it("every preset parses, traces within the step limit and is a valid trace", async () => {
        const l = await loadLesson(slug);
        for (const p of l.presets) {
          const parsed = l.parseInput(p.input);
          if (!parsed.ok) throw new Error(`preset “${p.label}” failed to parse: ${parsed.error}`);
          const steps = l.trace(parsed.value);
          expect(steps.length, p.label).toBeLessThanOrEqual(MAX_STEPS);
          expectValidTrace(l, steps);
        }
      });

      it("rejects empty input with a readable message", async () => {
        const l = await loadLesson(slug);
        const r = l.parseInput("");
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.error.length).toBeGreaterThan(10);
      });
    });
  }
});
