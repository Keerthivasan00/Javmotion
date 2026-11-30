import { floorMod, javaStringHash, spread, type HashTracer } from "../engine/hashTracer";
import type { HashEntryV, LoopCtx } from "../engine/types";

/** `hash("cat") % 8 = 98262 % 8 = 6` – the index calculation shown above the table. */
export function calcText(key: string, cap: number): string {
  const h = javaStringHash(key);
  const i = floorMod(h, cap);
  return h < 0 ? `hash("${key}") % ${cap} = floorMod(${h}, ${cap}) = ${i}` : `hash("${key}") % ${cap} = ${h} % ${cap} = ${i}`;
}

export const indexOfKey = (key: string, cap: number): number => floorMod(javaStringHash(key), cap);

/** Loop context of `for (Entry e = …; e != null; e = e.next)`: k = how many entries were looked at, len = chain length. */
export function chainLoop(k: number, len: number, e: string | undefined, finished = false): LoopCtx {
  return { id: "for-e", label: "for e in chain", iteration: finished ? len : k + 1, total: len, vars: { e: e ?? "null" }, finished };
}

export const WORDS = ["cat", "dog", "bird", "fish", "ant", "bee", "cow", "pig", "hen", "owl", "fox", "bat"];

// ---- java.util.HashMap / HashSet model (power-of-two table, spread hash, new entries at the END of a chain) ----

/** Bucket index like java.util.HashMap: (h ^ (h >>> 16)) & (cap - 1). */
export const spreadIndex = (h: number, cap: number): number => floorMod(spread(h), cap);

/** `hash("cat") % 8 = 98263 % 8 = 7` where the number is Java's spread hash. */
export function calcSpread(label: string, h: number, cap: number): string {
  const s = spread(h);
  const i = spreadIndex(h, cap);
  return s < 0 ? `hash(${label}) % ${cap} = floorMod(${s}, ${cap}) = ${i}` : `hash(${label}) % ${cap} = ${s} % ${cap} = ${i}`;
}

/**
 * Walks the chain of bucket `i` comparing each entry to the wanted key, one step per entry (all on `line`).
 * Returns the matching entry or undefined. `what` reads like `"cat"`.
 */
export function walkChain(t: HashTracer, tid: string, i: number, line: string, what: string, same: (e: HashEntryV) => boolean): HashEntryV | undefined {
  const chain = t.table(tid).buckets[i];
  if (chain.length === 0) {
    t.emit({ line, tag: "COMPARE", say: `Bucket ${i} is empty, so ${what} is certainly not in the table.` });
    return undefined;
  }
  for (let k = 0; k < chain.length; k++) {
    const e = chain[k];
    for (const o of chain) delete o.state;
    e.state = "active";
    const hit = same(e);
    t.emit({
      line,
      tag: "COMPARE",
      say: `Entry ${k + 1} of ${chain.length} in bucket ${i} is “${e.key}”: equals(${what}) → ${hit}.${hit ? " Found it." : k + 1 < chain.length ? " Not it; look at the next entry." : " That was the last entry: not found."}`,
      ops: [{ t: "compare", a: { id: e.id }, b: { id: e.id }, result: hit, text: `“${e.key}” = ${what} → ${hit}` }],
    });
    if (hit) return e;
  }
  return undefined;
}
