import type { HeapTracer } from "../engine/heapTracer";
import type { CodeLines, LoopCtx } from "../engine/types";

/** Java source of siftUp / siftDown for a min-heap (`max` = false) or a max-heap. Line keys are su_* and sd_*. */
export function siftUpJava(max = false): CodeLines {
  return [
    ["su_sig", "    static void siftUp(int i) {"],
    ["su_while", `        while (i > 0 && a[(i - 1) / 2] ${max ? "<" : ">"} a[i]) {`],
    ["su_t1", "            int t = a[i];"],
    ["su_t2", "            a[i] = a[(i - 1) / 2];"],
    ["su_t3", "            a[(i - 1) / 2] = t;"],
    ["su_i", "            i = (i - 1) / 2;"],
    ["su_endw", "        }"],
    ["su_end", "    }"],
  ];
}

export function siftDownJava(max = false): CodeLines {
  const op = max ? ">" : "<";
  return [
    ["sd_sig", "    static void siftDown(int n, int i) {"],
    ["sd_while", "        while (true) {"],
    ["sd_lrs", "            int l = 2 * i + 1, r = 2 * i + 2, s = i;"],
    ["sd_cl", `            if (l < n && a[l] ${op} a[s]) {`],
    ["sd_sl", "                s = l;"],
    ["sd_endl", "            }"],
    ["sd_cr", `            if (r < n && a[r] ${op} a[s]) {`],
    ["sd_sr", "                s = r;"],
    ["sd_endr", "            }"],
    ["sd_chk", "            if (s == i) {"],
    ["sd_ret", "                return;"],
    ["sd_endchk", "            }"],
    ["sd_t1", "            int t = a[i];"],
    ["sd_t2", "            a[i] = a[s];"],
    ["sd_t3", "            a[s] = t;"],
    ["sd_i", "            i = s;"],
    ["sd_endw", "        }"],
    ["sd_end", "    }"],
  ];
}

export function siftPseudo(which: "up" | "down", max = false): CodeLines {
  const better = max ? "larger" : "smaller";
  const parentWord = max ? "smaller" : "larger";
  return which === "up"
    ? [
        ["su_sig", "FUNCTION siftUp(i)"],
        ["su_while", `  REPEAT WHILE i has a parent that is ${parentWord} than i`],
        ["su_t1", "    SAVE a[i] IN t"],
        ["su_t2", "    COPY the parent into slot i"],
        ["su_t3", "    PUT t into the parent's slot"],
        ["su_i", "    MOVE i up to the parent"],
      ]
    : [
        ["sd_sig", "FUNCTION siftDown(n, i)"],
        ["sd_while", "  REPEAT forever"],
        ["sd_lrs", "    LET l, r BE the children of i, and s BE i"],
        ["sd_cl", `    IF the left child exists and is ${better} than a[s] THEN`],
        ["sd_sl", "      SET s TO l"],
        ["sd_cr", `    IF the right child exists and is ${better} than a[s] THEN`],
        ["sd_sr", "      SET s TO r"],
        ["sd_chk", "    IF s is still i THEN"],
        ["sd_ret", "      STOP (i is in the right place)"],
        ["sd_t1", "    SAVE a[i] IN t"],
        ["sd_t2", "    COPY a[s] into slot i"],
        ["sd_t3", "    PUT t into slot s"],
        ["sd_i", "    MOVE i down to s"],
      ];
}

type Opts = { max: boolean; base: LoopCtx[]; id?: string };

const word = (max: boolean) => (max ? "larger" : "smaller");

/**
 * Emits the steps of `siftUp(i)` on heap `id` (the call line itself is emitted by the caller).
 * The sifted item stays highlighted while it climbs; swaps slide in the tree and in the array.
 */
export function traceSiftUp(t: HeapTracer, i0: number, o: Opts): void {
  const id = o.id ?? "h";
  let i = i0;
  let round = 0;
  const hold = t.part(id).items[i];
  const showVars = () => {
    t.vars.i = i;
    t.ptr(id, "i", i);
    if (i > 0) t.ptr(id, "p", (i - 1) >> 1);
    else t.ptr(id, "p", undefined);
  };
  const better = (x: number, y: number) => (o.max ? x > y : x < y);
  for (;;) {
    showVars();
    const p = (i - 1) >> 1;
    const go = i > 0 && better(t.part(id).items[i].value, t.part(id).items[p].value);
    t.loops = [...o.base, { id: "while-su", label: "while i > 0 && parent out of order", iteration: round + 1, total: 4, totalIsMax: true, vars: { i }, finished: !go }];
    const a = t.part(id).items[i].value;
    let say: string;
    let ops;
    if (i === 0) say = "i > 0 is false: the item is at the root, so it cannot climb any higher.";
    else {
      const pv = t.part(id).items[p].value;
      say = `i > 0 and the parent a[${p}] = ${pv} ${o.max ? "<" : ">"} a[${i}] = ${a} → ${go}. ${go ? `The parent is ${word(!o.max)}, so the two must trade places.` : `The parent is not ${word(!o.max)}: the heap rule holds, the item stays here.`}`;
      ops = [t.compareOp(id, p, i, go, `${pv} ${o.max ? "<" : ">"} ${a} → ${go}`)];
    }
    t.emit({ line: "su_while", tag: "COMPARE", say, ops });
    if (!go) break;
    t.vars.t = a;
    t.emit({ line: "su_t1", tag: "UPDATE", say: `t = a[${i}] = ${a}: the climbing value is saved in t.` });
    t.emit({ line: "su_t2", tag: "UPDATE", say: `a[${i}] = a[${p}]: the parent's value ${t.part(id).items[p].value} is copied down into slot ${i}.`, ops: [{ t: "highlight", target: { id: t.part(id).items[p].id } }] });
    t.swap(id, i, p);
    t.emit({ line: "su_t3", tag: "SWAP", say: `a[${p}] = t: ${a} is written into slot ${p}. Both boxes have traded places, in the tree and in the array.`, ops: [t.swapOp(id, i, p)] });
    i = p;
    t.vars.i = i;
    t.ptr(id, "i", i);
    delete t.vars.t;
    t.emit({ line: "su_i", tag: "UPDATE", say: `i = (i - 1) / 2 = ${i}: follow the value up to its new slot.` });
    round++;
  }
  void hold;
  t.loops = o.base;
  t.ptr(id, "i", undefined);
  t.ptr(id, "p", undefined);
  delete t.vars.i;
}

/** Emits the steps of `siftDown(n, i)` on heap `id` (the call line is emitted by the caller). */
export function traceSiftDown(t: HeapTracer, n: number, i0: number, o: Opts): void {
  const id = o.id ?? "h";
  let i = i0;
  let round = 0;
  const A = (k: number) => t.part(id).items[k].value;
  const better = (x: number, y: number) => (o.max ? x > y : x < y);
  const op = o.max ? ">" : "<";
  t.vars.n = n;
  for (;;) {
    round++;
    t.vars.i = i;
    t.ptr(id, "i", i);
    t.loops = [...o.base, { id: "while-sd", label: "while (true)", iteration: round, vars: { i }, finished: false }];
    t.emit({ line: "sd_while", tag: "LOOP", say: round === 1 ? `while (true): each round compares node ${i} (value ${A(i)}) with its children.` : `Next round: the value ${A(i)} now sits at index ${i}.` });
    const l = 2 * i + 1;
    const r = 2 * i + 2;
    let s = i;
    t.vars.l = l;
    t.vars.r = r;
    t.vars.s = s;
    if (l < n) t.ptr(id, "l", l);
    else t.ptr(id, "l", undefined);
    if (r < n) t.ptr(id, "r", r);
    else t.ptr(id, "r", undefined);
    t.ptr(id, "s", s);
    t.emit({ line: "sd_lrs", tag: "UPDATE", say: `l = 2 * ${i} + 1 = ${l}, r = 2 * ${i} + 2 = ${r}: the indexes of the children. s = ${i} is the index of the value that should be on top so far.` });
    const cl = l < n && better(A(l), A(s));
    t.emit({ line: "sd_cl", tag: "COMPARE", say: l >= n ? `l < n → ${l} < ${n} is false: there is no left child.` : `l < n and a[${l}] ${op} a[${s}] → ${A(l)} ${op} ${A(s)} is ${cl}. ${cl ? `The left child is ${word(o.max)}.` : `The left child is not ${word(o.max)}.`}`, ops: l < n ? [t.compareOp(id, l, s, cl, `${A(l)} ${op} ${A(s)} → ${cl}`)] : [] });
    if (cl) {
      s = l;
      t.vars.s = s;
      t.ptr(id, "s", s);
      t.emit({ line: "sd_sl", tag: "UPDATE", say: `s = l = ${l}: the left child is the best candidate so far.` });
    }
    const cr = r < n && better(A(r), A(s));
    t.emit({ line: "sd_cr", tag: "COMPARE", say: r >= n ? `r < n → ${r} < ${n} is false: there is no right child.` : `r < n and a[${r}] ${op} a[${s}] → ${A(r)} ${op} ${A(s)} is ${cr}. ${cr ? `The right child is even ${word(o.max)}.` : `The right child is not ${word(o.max)}.`}`, ops: r < n ? [t.compareOp(id, r, s, cr, `${A(r)} ${op} ${A(s)} → ${cr}`)] : [] });
    if (cr) {
      s = r;
      t.vars.s = s;
      t.ptr(id, "s", s);
      t.emit({ line: "sd_sr", tag: "UPDATE", say: `s = r = ${r}: the right child is the best candidate.` });
    }
    const stay = s === i;
    t.loops = [...o.base, { id: "while-sd", label: "while (true)", iteration: round, vars: { i }, finished: false }];
    t.emit({ line: "sd_chk", tag: "COMPARE", say: stay ? `s == i → true: neither child is ${word(o.max)} than a[${i}] = ${A(i)}, so it is in the right place.` : `s == i → false: a[${s}] = ${A(s)} is ${word(o.max)} than a[${i}] = ${A(i)}, so they must trade places.` });
    if (stay) {
      t.loops = o.base;
      t.emit({ line: "sd_ret", tag: "RESULT", say: "return: the sift-down is finished and the heap rule holds again here." });
      break;
    }
    t.vars.t = A(i);
    t.emit({ line: "sd_t1", tag: "UPDATE", say: `t = a[${i}] = ${A(i)}: the sinking value is saved in t.` });
    t.emit({ line: "sd_t2", tag: "UPDATE", say: `a[${i}] = a[${s}]: the child's value ${A(s)} is copied up into slot ${i}.`, ops: [{ t: "highlight", target: { id: t.part(id).items[s].id } }] });
    t.swap(id, i, s);
    t.emit({ line: "sd_t3", tag: "SWAP", say: `a[${s}] = t: ${t.vars.t} is written into slot ${s}. The two boxes trade places, in the tree and in the array.`, ops: [t.swapOp(id, i, s)] });
    i = s;
    t.vars.i = i;
    delete t.vars.t;
    t.ptr(id, "i", i);
    t.emit({ line: "sd_i", tag: "UPDATE", say: `i = s = ${i}: follow the value down to its new slot.` });
  }
  for (const k of ["l", "r", "s"]) t.ptr(id, k, undefined);
  t.ptr(id, "i", undefined);
  for (const k of ["n", "i", "l", "r", "s", "t"]) delete t.vars[k];
}

/** Plain reference heap helpers for tests. */
export function refSiftUp(a: number[], i: number, max = false): void {
  while (i > 0) {
    const p = (i - 1) >> 1;
    if (max ? a[p] < a[i] : a[p] > a[i]) {
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    } else break;
  }
}
export function refSiftDown(a: number[], n: number, i: number, max = false): void {
  for (;;) {
    const l = 2 * i + 1;
    const r = 2 * i + 2;
    let s = i;
    if (l < n && (max ? a[l] > a[s] : a[l] < a[s])) s = l;
    if (r < n && (max ? a[r] > a[s] : a[r] < a[s])) s = r;
    if (s === i) return;
    [a[i], a[s]] = [a[s], a[i]];
    i = s;
  }
}

// ---- java.util.PriorityQueue as a black box whose inner moves are shown step by step (all on one Java line) ----

const betterOf = (max: boolean) => (x: number, y: number) => (max ? x > y : x < y);

/**
 * `pq.offer(x)`: the value joins the end of the array and climbs. Every step is emitted on `line`.
 * `name` is how the queue is called in the explanation ("the queue", "lo" …).
 */
export function pqOffer(t: HeapTracer, id: string, x: number, line: string, o: { max?: boolean; name?: string } = {}): void {
  const max = !!o.max;
  const name = o.name ?? "the queue";
  const better = betterOf(max);
  const p = t.part(id);
  t.clearStates(id);
  const it = t.place(id, x);
  p.size++;
  let k = p.size - 1;
  t.state(id, k, "active");
  t.ptr(id, "i", k);
  t.emit({ line, tag: "UPDATE", say: `offer(${x}): ${x} is added at the end of the array, slot ${k}, the next free leaf of ${name}'s heap.`, ops: [{ t: "highlight", target: { id: it.id } }] });
  while (k > 0) {
    const parent = (k - 1) >>> 1;
    const pv = p.items[parent].value;
    if (!better(x, pv)) {
      t.emit({ line, tag: "COMPARE", say: `${x} vs its parent ${pv}: ${x} is not ${max ? "larger" : "smaller"}, so the heap rule holds and ${x} stays at slot ${k}.`, ops: [t.compareOp(id, parent, k, false, `${x} ${max ? ">" : "<"} ${pv} → false`)] });
      t.ptr(id, "i", undefined);
      t.clearStates(id);
      return;
    }
    t.swap(id, k, parent);
    t.ptr(id, "i", parent);
    t.emit({ line, tag: "SWAP", say: `${x} is ${max ? "larger" : "smaller"} than its parent ${pv}, so they swap: ${x} climbs from slot ${k} to slot ${parent}.`, ops: [t.swapOp(id, k, parent)] });
    k = parent;
  }
  t.emit({ line, tag: "RESULT", say: `${x} reached the root: it is now the ${max ? "largest" : "smallest"} value in ${name}.` });
  t.ptr(id, "i", undefined);
  t.clearStates(id);
}

/**
 * `pq.poll()`: the root leaves, the last value takes its place and sinks. Returns the removed value.
 * The very last emitted step carries `output` when given.
 */
export function pqPoll(t: HeapTracer, id: string, line: string, o: { max?: boolean; name?: string; output?: string[] } = {}): number {
  const max = !!o.max;
  const name = o.name ?? "the queue";
  const better = betterOf(max);
  const p = t.part(id);
  t.clearStates(id);
  const top = p.items[0];
  t.state(id, 0, "error");
  p.size--;
  const n = p.size;
  if (n === 0) {
    p.items.splice(0, 1);
    t.emit({ line, tag: "RESULT", say: `poll() removes ${top.value}, the only value, so ${name} is empty again.`, output: o.output });
    return top.value;
  }
  const last = p.items.splice(n, 1)[0];
  p.items.splice(0, 1, last);
  t.state(id, 0, "active");
  t.ptr(id, "i", 0);
  t.emit({ line, tag: "UPDATE", say: `poll() takes the ${max ? "largest" : "smallest"} value ${top.value} from the root. To keep the shape complete, the last value ${last.value} moves to the root and will sink.`, ops: [{ t: "highlight", target: { id: last.id } }] });
  let k = 0;
  const x = last.value;
  for (;;) {
    const l = 2 * k + 1;
    if (l >= n) break;
    let c = l;
    const r = l + 1;
    if (r < n && better(p.items[r].value, p.items[l].value)) c = r;
    const cv = p.items[c].value;
    const text = r < n ? `children ${p.items[l].value} and ${p.items[r].value}: the ${max ? "larger" : "smaller"} one is ${cv}` : `the only child is ${cv}`;
    t.ptr(id, "l", l);
    if (r < n) t.ptr(id, "r", r);
    else t.ptr(id, "r", undefined);
    if (!better(cv, x)) {
      t.emit({ line, tag: "COMPARE", say: `${x} sits at slot ${k}; ${text}. ${x} is not ${max ? "smaller" : "larger"} than ${cv}, so ${x} stays: the heap rule holds.`, ops: [t.compareOp(id, c, k, false, `${cv} ${max ? ">" : "<"} ${x} → false`)], output: o.output });
      for (const nm of ["l", "r", "i"]) t.ptr(id, nm, undefined);
      t.clearStates(id);
      return top.value;
    }
    t.swap(id, k, c);
    t.ptr(id, "i", c);
    t.emit({ line, tag: "SWAP", say: `${x} sits at slot ${k}; ${text}. ${cv} is ${max ? "larger" : "smaller"} than ${x}, so they swap: ${x} sinks to slot ${c}.`, ops: [t.swapOp(id, k, c)] });
    k = c;
  }
  for (const nm of ["l", "r", "i"]) t.ptr(id, nm, undefined);
  t.emit({ line, tag: "RESULT", say: `${x} has no children left, so it stays at slot ${k}: the heap is in order again.`, output: o.output });
  t.clearStates(id);
  return top.value;
}
