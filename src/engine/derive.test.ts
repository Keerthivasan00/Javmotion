import { describe, expect, it } from "vitest";
import { bubbleSort } from "../lessons/bubbleSort";
import { insertionSort } from "../lessons/insertionSort";
import { arrayVisual, buildChangeLog, javaArray, outputUpTo } from "./derive";

describe("derived panels", () => {
  it("change log reports variable and array changes with old → new", () => {
    const steps = bubbleSort.trace([2, 1]);
    const log = buildChangeLog(steps).map((e) => e.text);
    expect(log).toContain("n = 2");
    expect(log).toContain("i = 0");
    expect(log).toContain("arr[0]: 2 → 1");
    expect(log).toContain("arr[1]: 1 → 2");
  });

  it("javaArray shows the stale value in the hole while a value is held", () => {
    const steps = insertionSort.trace([3, 1]);
    const shift = steps.find((s) => s.line === "shift")!;
    expect(javaArray(arrayVisual(shift))).toEqual([3, 3]); // arr[1] = arr[0] has run, arr[0] is still 3
    expect(arrayVisual(shift).cells.map((c) => c.value)).toEqual([1, 3]);
  });

  it("output accumulates up to the current step only", () => {
    const steps = bubbleSort.trace([2, 1]);
    expect(outputUpTo(steps, steps.length - 2)).toEqual([]);
    expect(outputUpTo(steps, steps.length - 1)).toEqual(["[1, 2]"]);
  });
});

describe("ArrayTracer single-step swap (swap op)", () => {
  it("exchanges two cells by id and reports a swap op", async () => {
    const { ArrayTracer } = await import("./arrayTracer");
    const t = new ArrayTracer([4, 9]);
    const op = t.swapSlots(0, 1);
    t.emit({ line: "x", tag: "SWAP", say: "swap them", ops: [op] });
    expect(op).toEqual({ t: "swap", a: { id: "c0" }, b: { id: "c1" } });
    expect(arrayVisual(t.steps[0]).cells).toEqual([{ id: "c1", value: 9 }, { id: "c0", value: 4 }]);
  });
});
