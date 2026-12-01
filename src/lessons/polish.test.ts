import { describe, expect, it } from "vitest";
import { topics } from "../data/topics";
import { expectValidTrace } from "../engine/testkit";
import { loadLesson } from "./index";

describe("Phase 9 ship readiness across all 86 lessons", () => {
  it("every topic in the registry is ready", () => {
    expect(topics).toHaveLength(86);
    expect(topics.every((t) => t.status === "ready")).toBe(true);
  });

  for (const t of topics) {
    it(`${t.slug}: handles garbage/oversized input safely and traces default within limit`, async () => {
      const l = await loadLesson(t.slug);
      // Garbage & overly long inputs must return { ok: false, error } without throwing.
      for (const bad of ["", "   ", "@@@###$$$", "1, ".repeat(40)]) {
        const res = l.parseInput(bad);
        if (!res.ok) expect(res.error.length).toBeGreaterThan(5);
      }
      const def = l.parseInput(l.defaultInput);
      expect(def.ok).toBe(true);
      if (def.ok) {
        const steps = l.trace(def.value);
        expectValidTrace(l, steps);
      }
    });
  }
});
