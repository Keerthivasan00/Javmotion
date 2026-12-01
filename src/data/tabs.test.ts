import { describe, expect, it } from "vitest";
import { TABS, isTabActive } from "./tabs";
import { topics } from "./topics";

const learn = TABS[0];
const practice = TABS.find((t) => t.label === "Practice")!;

describe("navbar tab activity", () => {
  it("Learn links to the first lesson", () => {
    expect(learn.to).toBe(`/${topics[0].slug}`);
  });
  it("home page activates no tab", () => {
    for (const t of TABS) expect(isTabActive(t, "/")).toBe(false);
  });
  it("Learn is active only on topic pages", () => {
    expect(isTabActive(learn, `/${topics[0].slug}`)).toBe(true);
    expect(isTabActive(learn, "/binary-search")).toBe(true);
    expect(isTabActive(learn, "/practice")).toBe(false);
    expect(isTabActive(learn, "/no-such-page")).toBe(false);
  });
  it("a soon tab is active only on its own page", () => {
    expect(isTabActive(practice, "/practice")).toBe(true);
    expect(isTabActive(practice, "/binary-search")).toBe(false);
  });
});
