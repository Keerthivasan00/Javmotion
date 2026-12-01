import { execFile, execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { fullOutput } from "../engine/parse";
import { lessonSlugs, loadLesson } from "./index";

const run = promisify(execFile);

/** Lessons target this Java release (javac --release). */
const JAVA_RELEASE = 21;

/** Major version of the javac on PATH ("javac 24.0.2" → 24, old "javac 1.8.0" → 8), or 0 if none. */
const javacMajor = (() => {
  try {
    const out = execFileSync("javac", ["-version"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    const m = /javac (\d+)(?:\.(\d+))?/.exec(out);
    if (!m) return 0;
    return m[1] === "1" ? Number(m[2]) : Number(m[1]);
  } catch {
    return 0;
  }
})();

// Skipped (not failed) without a JDK new enough to compile for JAVA_RELEASE.
const hasJava = javacMajor >= JAVA_RELEASE;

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
      await run("javac", ["--release", String(JAVA_RELEASE), "-Xlint:all", "-d", dir, join(dir, `${name}.java`)]);
      const { stdout } = await run("java", ["-cp", dir, name!]);
      const parsed = lesson.parseInput(lesson.defaultInput);
      if (!parsed.ok) throw new Error(parsed.error);
      expect(stdout.trimEnd().split(/\r?\n/)).toEqual(fullOutput(lesson.trace(parsed.value)));
    });
  }
});
