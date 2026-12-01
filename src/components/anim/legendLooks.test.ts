import { describe, expect, it } from "vitest";
import { lessonSlugs, loadLesson } from "../../lessons";
import { LEGEND_ORDER, usedLooks } from "./legendLooks";

const looksFor = async (slug: string) => {
  const l = await loadLesson(slug);
  const parsed = l.parseInput(l.defaultInput);
  if (!parsed.ok) throw new Error(parsed.error);
  return usedLooks(l.trace(parsed.value));
};

describe("legend shows only colours the trace uses", () => {
  it("Big-O (plain bars) shows no legend", async () => {
    expect((await looksFor("big-o")).size).toBe(0);
  });
  it("Bubble Sort shows comparing, moved and done", async () => {
    const u = await looksFor("bubble-sort");
    for (const k of ["comparing", "moved", "done"] as const) expect(u.has(k), k).toBe(true);
  });
  it("Binary Search shows ruled out", async () => {
    expect((await looksFor("binary-search")).has("ruled")).toBe(true);
  });
  it("prints the legend for every lesson", async () => {
    const rows: string[] = [];
    for (const slug of lessonSlugs()) {
      const u = await looksFor(slug);
      rows.push(`${slug.padEnd(26)} ${LEGEND_ORDER.filter((k) => u.has(k)).join(", ") || "(none)"}`);
    }
    if (process.env.LEGEND_DUMP) console.log(rows.join("\n"));
    expect(rows).toHaveLength(lessonSlugs().length);
  });
});
