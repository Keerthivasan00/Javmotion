import { execFile, execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { fullOutput } from "../engine/parse";
import { lessonSlugs, loadLesson } from "./index";

const run = promisify(execFile);

const hasJava = (() => {
  try {
    execFileSync("javac", ["-version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
})();

/**
 * The Java shown in every lesson must be real: it has to compile with javac and, run as written,
 * print exactly what the trace says System.out printed for the lesson's default input.
 */
describe.skipIf(!hasJava)("lesson Java compiles and prints what the trace prints", () => {
  for (const slug of lessonSlugs()) {
    it(slug, { timeout: 60_000 }, async () => {
      const lesson = await loadLesson(slug);
      const source = lesson.java.map(([, text]) => text).join("\n") + "\n";
      const name = /public class (\w+)/.exec(source)?.[1];
      expect(name, "a public class").toBeTruthy();
      const dir = mkdtempSync(join(tmpdir(), "jm-java-"));
      writeFileSync(join(dir, `${name}.java`), source);
      await run("javac", ["--release", "17", "-Xlint:all", "-d", dir, join(dir, `${name}.java`)]);
      const { stdout } = await run("java", ["-cp", dir, name!]);
      const parsed = lesson.parseInput(lesson.defaultInput);
      if (!parsed.ok) throw new Error(parsed.error);
      expect(stdout.trimEnd().split("\n")).toEqual(fullOutput(lesson.trace(parsed.value)));
    });
  }
});
