import { beforeEach, describe, expect, it } from "vitest";
import { bubbleSort } from "../lessons/bubbleSort";
import { usePlayer } from "./player";

const lesson = bubbleSort;
const s = () => usePlayer.getState();

beforeEach(() => s().load(lesson));

describe("player store", () => {
  it("loads the default input at step 0, paused", () => {
    expect(s().steps.length).toBeGreaterThan(0);
    expect(s().index).toBe(0);
    expect(s().playing).toBe(false);
    expect(s().error).toBeNull();
  });

  it("next/back clamp at both ends and Back is exact", () => {
    s().back();
    expect(s().index).toBe(0);
    s().next();
    s().next();
    expect(s().index).toBe(2);
    s().back();
    expect(s().index).toBe(1);
    s().setIndex(9999);
    expect(s().index).toBe(s().steps.length - 1);
    s().next();
    expect(s().index).toBe(s().steps.length - 1);
  });

  it("autoplay stops itself on the last step; Play there restarts", () => {
    s().setIndex(s().steps.length - 2);
    s().togglePlay();
    expect(s().playing).toBe(true);
    s().next();
    expect(s().index).toBe(s().steps.length - 1);
    expect(s().playing).toBe(false);
    s().togglePlay();
    expect(s().index).toBe(0);
    expect(s().playing).toBe(true);
  });

  it("reset returns to step 0 and pauses", () => {
    s().setIndex(3);
    s().togglePlay();
    s().reset();
    expect(s().index).toBe(0);
    expect(s().playing).toBe(false);
  });

  it("Run with bad input keeps the old trace and reports the error", () => {
    const before = s().steps;
    expect(s().run("1, x")).toBe(false);
    expect(s().error).toMatch(/not a whole number/);
    expect(s().steps).toBe(before);
  });

  it("Run with good input replaces the trace, resets to step 0, and starts playing", () => {
    s().setIndex(3);
    expect(s().run("2, 1")).toBe(true);
    expect(s().index).toBe(0);
    expect(s().playing).toBe(true);
    expect(s().error).toBeNull();
    expect(s().steps).toHaveLength(bubbleSort.trace([2, 1]).length);
  });
});
