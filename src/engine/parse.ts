import type { ParseResult } from "./types";

export const MAX_ABS = 99;

/** "5, 1, 4" / "[5 1 4]" → numbers, with friendly errors. */
export function parseIntList(raw: string, maxLen: number): ParseResult<number[]> {
  const text = raw.trim().replace(/^\[|\]$/g, "").trim();
  if (text === "") return { ok: false, error: "Enter at least one number, e.g. 5, 1, 4, 2, 8." };
  const nums: number[] = [];
  for (const p of text.split(/[\s,]+/).filter(Boolean)) {
    if (!/^-?\d+$/.test(p)) return { ok: false, error: `“${p}” is not a whole number. Use integers separated by commas.` };
    const n = Number(p);
    if (Math.abs(n) > MAX_ABS) return { ok: false, error: `${n} is too big to draw. Keep every value between -${MAX_ABS} and ${MAX_ABS}.` };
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
        return { ok: false, error: "Binary Search needs a sorted (ascending) array, e.g. 2, 5, 8, 12, 16 | 12." };
  }
  return { ok: true, value: { arr: list.value, target: t.value[0] } };
}
