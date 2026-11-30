import type { BaseTracer } from "./baseTracer";
import type { ParseResult, VisualState } from "./types";

/** One command typed in the input box, e.g. `insert 2 9`. */
export type Cmd = { name: string; args: number[]; text: string };

/**
 * "push 5, push 3, pop" → commands. `spec` maps each allowed command name to how many whole-number
 * arguments it takes. Names are matched case-insensitively and reported in their canonical spelling.
 */
export function parseCommands(raw: string, spec: Record<string, number>, opts: { maxLen: number; example: string; lo?: number; hi?: number }): ParseResult<Cmd[]> {
  const lo = opts.lo ?? -99;
  const hi = opts.hi ?? 99;
  const names = Object.keys(spec);
  const parts = raw
    .split(/[,;\n]/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return { ok: false, error: `Type at least one command, e.g. ${opts.example}` };
  if (parts.length > opts.maxLen) return { ok: false, error: `Too many commands (${parts.length}). Use at most ${opts.maxLen}.` };
  const out: Cmd[] = [];
  for (const part of parts) {
    const [word, ...rest] = part.split(/\s+/);
    const name = names.find((n) => n.toLowerCase() === word.toLowerCase());
    if (!name) return { ok: false, error: `Unknown command “${word}”. Use one of: ${names.join(", ")}.` };
    if (rest.length !== spec[name]) {
      return { ok: false, error: `“${name}” needs ${spec[name]} number${spec[name] === 1 ? "" : "s"} (you typed ${rest.length}). Example: ${opts.example}` };
    }
    const args: number[] = [];
    for (const a of rest) {
      if (!/^-?\d+$/.test(a)) return { ok: false, error: `“${a}” is not a whole number (in “${part}”).` };
      const n = Number(a);
      if (n < lo || n > hi) return { ok: false, error: `${n} is out of range. Keep numbers between ${lo} and ${hi}.` };
      args.push(n);
    }
    out.push({ name, args, text: [name, ...args].join(" ") });
  }
  return { ok: true, value: out };
}

/** A command whose arguments can be words or numbers, e.g. `put cat 5` → words ["cat"], then 5. */
export type WCmd = { name: string; args: (string | number)[]; text: string };

/**
 * Like parseCommands, but `spec` gives every argument a kind: "n" = whole number, "w" = a lowercase word
 * (letters a-z, 1-`maxWord` of them). Example: `{ put: "wn", get: "w", clear: "" }`.
 */
export function parseWordCommands(raw: string, spec: Record<string, string>, opts: { maxLen: number; example: string; maxWord?: number; lo?: number; hi?: number }): ParseResult<WCmd[]> {
  const lo = opts.lo ?? -99;
  const hi = opts.hi ?? 99;
  const maxWord = opts.maxWord ?? 6;
  const names = Object.keys(spec);
  const parts = raw
    .split(/[,;\n]/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return { ok: false, error: `Type at least one command, e.g. ${opts.example}` };
  if (parts.length > opts.maxLen) return { ok: false, error: `Too many commands (${parts.length}). Use at most ${opts.maxLen}.` };
  const out: WCmd[] = [];
  for (const part of parts) {
    const [word, ...rest] = part.split(/\s+/);
    const name = names.find((n) => n.toLowerCase() === word.toLowerCase());
    if (!name) return { ok: false, error: `Unknown command “${word}”. Use one of: ${names.join(", ")}.` };
    const kinds = spec[name];
    if (rest.length !== kinds.length) return { ok: false, error: `“${name}” needs ${kinds.length} argument${kinds.length === 1 ? "" : "s"} (you typed ${rest.length}). Example: ${opts.example}` };
    const args: (string | number)[] = [];
    for (let k = 0; k < rest.length; k++) {
      const a = rest[k];
      if (kinds[k] === "n") {
        if (!/^-?\d+$/.test(a)) return { ok: false, error: `“${a}” is not a whole number (in “${part}”).` };
        const n = Number(a);
        if (n < lo || n > hi) return { ok: false, error: `${n} is out of range. Keep numbers between ${lo} and ${hi}.` };
        args.push(n);
      } else {
        if (!/^[a-z]+$/.test(a)) return { ok: false, error: `“${a}” must be a word made of lowercase letters a-z only (in “${part}”).` };
        if (a.length > maxWord) return { ok: false, error: `“${a}” is too long. Keep words to ${maxWord} letters.` };
        args.push(a);
      }
    }
    out.push({ name, args, text: [name, ...args].join(" ") });
  }
  return { ok: true, value: out };
}

export type DriveKeys = {
  for: string;
  split: string;
  /** Line key of the `if (p[0].equals("<name>"))` test for a command. */
  test: (name: string) => string;
  /** Called at the start of every command, before the loop line is shown (clear banners, marks …). */
  reset?: () => void;
};

/**
 * Traces `for (String cmd : cmds) { String[] p = cmd.split(" "); if … else if … }` for every command:
 * the loop line, the split line and the chain of `equals` tests, then calls `run` for the matching branch.
 * `run` must emit the branch's own lines (and may push inner loops onto `t.loops`).
 */
export function drive<V extends VisualState, C extends { name: string; text: string }>(t: BaseTracer<V>, cmds: C[], chain: string[], keys: DriveKeys, run: (c: C, i: number) => void): void {
  const n = cmds.length;
  for (let i = 0; i <= n; i++) {
    keys.reset?.();
    const go = i < n;
    t.loops = [{ id: "for-cmd", label: "for cmd in cmds", iteration: go ? i + 1 : n, total: n, vars: { cmd: go ? cmds[i].text : "–" }, finished: !go }];
    if (go) t.vars.cmd = cmds[i].text;
    else delete t.vars.cmd;
    t.emit({
      line: keys.for,
      tag: go ? "LOOP" : "RESULT",
      say: go ? (i === 0 ? `The loop starts: cmd = “${cmds[i].text}”, the first command.` : `Next command: cmd = “${cmds[i].text}” (command ${i + 1} of ${n}).`) : "There are no commands left, so the loop ends.",
    });
    if (!go) break;
    const c = cmds[i];
    const words = c.text.split(" ").slice(1);
    t.emit({ line: keys.split, tag: "UPDATE", say: `cmd.split(" ") cuts the text into words: p[0] = “${c.name}”${words.length ? `, ${words.map((a, k) => `p[${k + 1}] = “${a}”`).join(", ")}` : ""}.` });
    for (const name of chain) {
      const hit = name === c.name;
      t.emit({ line: keys.test(name), tag: "COMPARE", say: `p[0].equals("${name}") → ${hit}. ${hit ? "This is the command to run." : `“${c.name}” is a different command, so try the next test.`}` });
      if (hit) break;
    }
    run(c, i);
  }
  t.loops = [];
}
