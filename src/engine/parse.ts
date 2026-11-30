import type { ParseResult } from "./types";

export const MAX_ABS = 99;

/** "5, 1, 4" / "[5 1 4]" → numbers, with friendly errors. */
export function parseIntList(raw: string, maxLen: number, opts: { min?: number; max?: number } = {}): ParseResult<number[]> {
  const lo = opts.min ?? -MAX_ABS;
  const hi = opts.max ?? MAX_ABS;
  const text = raw.trim().replace(/^\[|\]$/g, "").trim();
  if (text === "") return { ok: false, error: "Enter at least one number, e.g. 5, 1, 4, 2, 8." };
  const nums: number[] = [];
  for (const p of text.split(/[\s,]+/).filter(Boolean)) {
    if (!/^-?\d+$/.test(p)) return { ok: false, error: `“${p}” is not a whole number. Use integers separated by commas.` };
    const n = Number(p);
    if (n < lo || n > hi) return { ok: false, error: `${n} is out of range. Keep every value between ${lo} and ${hi}.` };
    nums.push(n);
  }
  if (nums.length > maxLen) return { ok: false, error: `Too many values (${nums.length}). Use at most ${maxLen}.` };
  return { ok: true, value: nums };
}

export type SearchInput = { arr: number[]; target: number };

/** "7, 3, 9, 4 | 9" → { arr, target }. */
export function parseSearchInput(raw: string, opts: { maxLen: number; sorted?: boolean }): ParseResult<SearchInput> {
  const parts = raw.split(/[|;]/);
  if (parts.length !== 2 || parts[1].trim() === "")
    return { ok: false, error: "Type the array, then “|”, then the target. Example: 7, 3, 9, 4 | 9" };
  const list = parseIntList(parts[0], opts.maxLen);
  if (!list.ok) return list;
  const t = parseIntList(parts[1], 1);
  if (!t.ok) return { ok: false, error: `Target: ${t.error.replace(/^Enter at least one number.*$/, "enter one number after “|”.")}` };
  if (t.value.length !== 1) return { ok: false, error: "Give exactly one target number after “|”." };
  if (opts.sorted) {
    for (let k = 1; k < list.value.length; k++)
      if (list.value[k] < list.value[k - 1])
        return { ok: false, error: "This lesson needs a sorted (ascending) array, e.g. 2, 5, 8, 12, 16 | 12." };
  }
  return { ok: true, value: { arr: list.value, target: t.value[0] } };
}

/** Split "a | b | c" into exactly `n` trimmed parts. */
export function splitParts(raw: string, n: number, example: string): ParseResult<string[]> {
  const parts = raw.split(/[|;]/).map((p) => p.trim());
  if (parts.length !== n || parts.some((p) => p === "")) {
    return { ok: false, error: `Type ${n} parts separated by “|”. Example: ${example}` };
  }
  return { ok: true, value: parts };
}

export function parseOneInt(text: string, name: string, lo: number, hi: number): ParseResult<number> {
  if (!/^-?\d+$/.test(text.trim())) return { ok: false, error: `${name} must be a whole number, but you typed “${text.trim()}”.` };
  const n = Number(text);
  if (n < lo || n > hi) return { ok: false, error: `${name} must be between ${lo} and ${hi}.` };
  return { ok: true, value: n };
}

/** A word made of letters / digits only (for the string lessons). */
export function parseWord(text: string, name: string, minLen: number, maxLen: number): ParseResult<string> {
  const w = text.trim();
  if (!/^[A-Za-z0-9]+$/.test(w)) return { ok: false, error: `${name} may only contain letters and digits (no spaces).` };
  if (w.length < minLen || w.length > maxLen) return { ok: false, error: `${name} needs ${minLen}–${maxLen} characters (you typed ${w.length}).` };
  return { ok: true, value: w };
}

/** The text printed by `System.out` over a whole trace. */
export const fullOutput = (steps: { output?: string[] }[]): string[] => steps.flatMap((s) => s.output ?? []);
