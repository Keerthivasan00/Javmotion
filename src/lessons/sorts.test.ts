import { describe, expect, it } from "vitest";
import { arrayVisual, javaArray } from "../engine/derive";
import { compareOps, expectValidTrace, fiftyArrays, sortedCopy, worstCases, type Cmp } from "../engine/testkit";
import type { Lesson, Step } from "../engine/types";
import { bubbleSort } from "./bubbleSort";
import { insertionSort } from "./insertionSort";
import { selectionSort } from "./selectionSort";

type Ref = { sorted: number[]; compares: Cmp[]; writes: number };

/** Reference implementations, written independently of the traces. They record every comparison. */
function refBubble(input: number[]): Ref {
  const a = [...input];
  const compares: Cmp[] = [];
  let writes = 0;
  for (let i = 0; i < a.length - 1; i++)
    for (let j = 0; j < a.length - 1 - i; j++) {
      const r = a[j] > a[j + 1];
      compares.push({ a: a[j], b: a[j + 1], result: r });
      if (r) {
        [a[j], a[j + 1]] = [a[j + 1], a[j]];
        writes++;
      }
    }
  return { sorted: a, compares, writes };
}

function refSelection(input: number[]): Ref {
  const a = [...input];
  const compares: Cmp[] = [];
  let writes = 0;
  for (let i = 0; i < a.length - 1; i++) {
    let min = i;
    for (let j = i + 1; j < a.length; j++) {
      const r = a[j] < a[min];
      compares.push({ a: a[j], b: a[min], result: r });
      if (r) min = j;
    }
    const differs = min !== i;
    compares.push({ a: a[i], b: a[min], result: differs });
    if (differs) {
      [a[i], a[min]] = [a[min], a[i]];
      writes++;
    }
  }
  return { sorted: a, compares, writes };
}

function refInsertion(input: number[]): Ref {
  const a = [...input];
  const compares: Cmp[] = [];
  let writes = 0;
  for (let i = 1; i < a.length; i++) {
    const key = a[i];
    let j = i - 1;
    for (;;) {
      if (j < 0) break;
      const r = a[j] > key;
      compares.push({ a: a[j], b: key, result: r });
      if (!r) break;
      a[j + 1] = a[j];
      writes++;
      j--;
    }
    a[j + 1] = key;
  }
  return { sorted: a, compares, writes };
}

const finalArray = (steps: Step[]) => javaArray(arrayVisual(steps[steps.length - 1]));
const count = (steps: Step[], t: string) => steps.reduce((n, s) => n + s.ops.filter((o) => o.t === t).length, 0);

function suite(lesson: Lesson<number[]>, ref: (a: number[]) => Ref) {
  describe(`${lesson.slug} trace vs reference`, () => {
    const inputs = [...fiftyArrays(lesson.slug.length), ...worstCases()];
    inputs.forEach((input, k) => {
      it(`${k < 50 ? "random" : "edge"} input ${k}: [${input.join(",")}]`, () => {
        const steps = lesson.trace(input);
        const r = ref(input);
        expectValidTrace(lesson, steps);

        // Result matches both the reference and Array.sort.
        expect(finalArray(steps)).toEqual(r.sorted);
        expect(finalArray(steps)).toEqual(sortedCopy(input));
        expect(steps[steps.length - 1].output).toEqual([`[${r.sorted.join(", ")}]`]);

        // Every comparison happens in the same order with the same values and outcome.
        expect(compareOps(steps)).toEqual(r.compares);

        // Every write to the array is animated as a move (+ a drop for each swap / insertion).
        expect(count(steps, "move")).toBe(r.writes);

        // The array is always a permutation of the input whenever nothing is held.
        for (const s of steps) {
          if (!arrayVisual(s).held) expect(sortedCopy(javaArray(arrayVisual(s)))).toEqual(sortedCopy(input));
        }
      });
    });
  });
}

suite(bubbleSort, refBubble);
suite(selectionSort, refSelection);
suite(insertionSort, refInsertion);

describe("nested loops are fully visible", () => {
  it("bubble sort: both loop rows are on screen for every inner iteration, outer count is right", () => {
    const steps = bubbleSort.trace([5, 1, 4, 2, 8]);
    const inner = steps.filter((s) => s.line === "inner" || s.line === "if" || s.line === "temp" || s.line === "a1" || s.line === "a2");
    for (const s of inner) expect(s.loops.map((l) => l.id)).toEqual(["for-i", "for-j"]);
    // 4 passes of 4, 3, 2, 1 inner iterations = 10 comparisons
    expect(steps.filter((s) => s.line === "if")).toHaveLength(10);
    // i goes 0..3 and then the final false check
    expect(steps.filter((s) => s.line === "outer").map((s) => s.vars.i)).toEqual([0, 1, 2, 3, 4]);
    // every inner false-check shows the finished row; the outer row stays
    const finishedInner = steps.filter((s) => s.loops.some((l) => l.id === "for-j" && l.finished));
    expect(finishedInner).toHaveLength(4);
    for (const s of finishedInner) expect(s.loops.map((l) => l.id)).toEqual(["for-i", "for-j"]);
  });

  it("bubble sort [5,1,4,2,8]: the sorted tail turns green after every pass", () => {
    const steps = bubbleSort.trace([5, 1, 4, 2, 8]);
    const doneAfterPass = steps
      .filter((s) => s.line === "inner" && s.loops.some((l) => l.id === "for-j" && l.finished))
      .map((s) => arrayVisual(s).cells.map((c, slot) => (arrayVisual(s).states[c.id] === "done" ? slot : -1)).filter((x) => x >= 0));
    expect(doneAfterPass).toEqual([[4], [3, 4], [2, 3, 4], [1, 2, 3, 4]]);
    const last = steps.filter((s) => s.line === "outer").pop()!;
    expect(Object.values(arrayVisual(last).states).every((st) => st === "done")).toBe(true);
  });

  it("selection sort and insertion sort show the inner loop row inside the outer loop row", () => {
    for (const s of selectionSort.trace([3, 1, 2]).filter((x) => x.line === "if")) expect(s.loops.map((l) => l.id)).toEqual(["for-i", "for-j"]);
    for (const s of insertionSort.trace([3, 1, 2]).filter((x) => x.line === "while")) expect(s.loops.map((l) => l.id)).toEqual(["for-i", "while-j"]);
  });
});
