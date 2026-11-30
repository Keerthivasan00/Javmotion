import { VisualTracer } from "../engine/baseTracer";
import { parseIntList, splitParts, parseOneInt } from "../engine/parse";
import type { CodeLines, Lesson, LoopCtx, ParseResult, QueueVisual, Step } from "../engine/types";

export type MonoQueueInput = { arr: number[]; k: number };

const java: CodeLines = [
  ["import", "import java.util.ArrayDeque;"],
  ["import2", "import java.util.Arrays;"],
  ["import3", "import java.util.Deque;"],
  ["blank0", ""],
  ["class", "public class MonotonicQueue {"],
  ["sig", "    static int[] maxSliding(int[] nums, int k) {"],
  ["n", "        int n = nums.length;"],
  ["res", "        int[] result = new int[n - k + 1];"],
  ["dq0", "        Deque<Integer> dq = new ArrayDeque<>(); // indexes, values decreasing front to back"],
  ["for", "        for (int i = 0; i < n; i++) {"],
  ["ifexp", "            if (!dq.isEmpty() && dq.peekFirst() <= i - k) {"],
  ["pollfirst", "                dq.pollFirst();"],
  ["endif1", "            }"],
  ["while", "            while (!dq.isEmpty() && nums[dq.peekLast()] <= nums[i]) {"],
  ["polllast", "                dq.pollLast();"],
  ["endw", "            }"],
  ["offer", "            dq.offerLast(i);"],
  ["ifwin", "            if (i >= k - 1) {"],
  ["setres", "                result[i - k + 1] = nums[dq.peekFirst()];"],
  ["endif2", "            }"],
  ["endfor", "        }"],
  ["ret", "        return result;"],
  ["endsig", "    }"],
  ["blank1", ""],
  ["main", "    public static void main(String[] args) {"],
  ["arr", "        int[] nums = {1, 3, -1, -3, 5, 3, 6, 7};"],
  ["kdecl", "        int k = 3; // window size (the input box replaces both)"],
  ["call", "        int[] result = maxSliding(nums, k);"],
  ["print", "        System.out.println(Arrays.toString(result));"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["sig", "FUNCTION maxSliding(nums, k)"],
  ["n", "  SET n TO the length of nums"],
  ["res", "  CREATE result with n - k + 1 slots   (one maximum per window)"],
  ["dq0", "  CREATE an empty deque of indexes   (values decrease from front to back)"],
  ["for", "  REPEAT for each index i, the right end of the window"],
  ["ifexp", "    IF the front index has slid out of the window THEN"],
  ["pollfirst", "      REMOVE the front index"],
  ["while", "    WHILE the deque is not empty AND the back value is not bigger than nums[i]"],
  ["polllast", "      REMOVE the back index   (it can never be a maximum while nums[i] is in the window)"],
  ["offer", "    ADD i at the back"],
  ["ifwin", "    IF the first full window is complete THEN"],
  ["setres", "      SET the window's result TO the front value   (the front is always the maximum)"],
  ["ret", "  RETURN result"],
  ["main", "MAIN"],
  ["arr", "  SET nums TO the input values"],
  ["kdecl", "  SET k TO the window size"],
  ["call", "  SET result TO maxSliding(nums, k)"],
  ["print", "  PRINT result"],
];

export function trace({ arr, k }: MonoQueueInput): Step[] {
  const n = arr.length;
  const m = n - k + 1;
  const t = new VisualTracer<QueueVisual>({
    kind: "queue",
    mode: "deque",
    items: [],
    strips: [
      { label: "nums", cells: arr.map((value) => ({ value })), pointers: {} },
      { label: "max", cells: Array.from({ length: m }, () => ({ value: "?" })), pointers: {} },
    ],
    label: "Deque of indexes",
  });
  const [a, r] = t.visual.strips;
  const dq: number[] = [];
  const res: number[] = [];
  let seq = 0;
  const show = () => `[${dq.join(", ")}]`;
  const window = (i: number) => {
    a.cells.forEach((c, p) => {
      if (c.state !== "done") delete c.state;
      if (p > i - k && p <= i) c.state = "active";
    });
  };

  t.emit({ line: "arr", tag: "CONCEPT", say: `main creates nums = [${arr.join(", ")}]. We want the maximum of every window of k consecutive elements.` });
  t.emit({ line: "kdecl", tag: "CONCEPT", say: `k = ${k}: the window is ${k} element${k === 1 ? "" : "s"} wide and slides one step at a time, giving ${m} windows.` });
  t.emit({ line: "call", tag: "CONCEPT", say: "main calls maxSliding(nums, k). A monotonic deque keeps candidate indexes whose values decrease from front to back, so the front is always the current window's maximum." });
  t.vars.n = n;
  t.emit({ line: "n", tag: "UPDATE", say: `n = nums.length = ${n}.` });
  t.emit({ line: "res", tag: "UPDATE", say: `result = new int[${n} - ${k} + 1] = ${m} slots, one per window.` });
  t.vars.dq = "[]";
  t.emit({ line: "dq0", tag: "UPDATE", say: "The deque starts empty. It holds indexes, and we can add or remove at both ends." });

  const ctx = (i: number, fin: boolean): LoopCtx => ({ id: "for-i", label: "for i", iteration: fin ? n : i + 1, total: n, vars: { i }, finished: fin });
  const items = t.visual.items;
  for (let i = 0; i <= n; i++) {
    const go = i < n;
    t.vars.i = i;
    t.loops = [ctx(i, !go)];
    a.pointers = go ? { i } : {};
    if (go) window(i);
    t.emit({ line: "for", tag: go ? "LOOP" : "RESULT", say: go ? `i = ${i}: nums[${i}] = ${arr[i]} enters the window, which now covers indexes ${Math.max(0, i - k + 1)} to ${i}.` : `i = ${i} = n: every window has been handled.` });
    if (!go) break;

    const expired = dq.length > 0 && dq[0] <= i - k;
    if (dq.length) items[0].state = "active";
    t.emit({ line: "ifexp", tag: "COMPARE", say: dq.length === 0 ? "dq.isEmpty() → true: no old index to check." : expired ? `dq.peekFirst() <= i - k → ${dq[0]} <= ${i - k} → true. The front index ${dq[0]} has slid out of the window.` : `dq.peekFirst() <= i - k → ${dq[0]} <= ${i - k} → false. The front index is still inside the window.` });
    if (expired) {
      const gone = dq.shift()!;
      items.shift();
      t.vars.dq = show();
      t.emit({ line: "pollfirst", tag: "UPDATE", say: `pollFirst() drops index ${gone} from the front: it is no longer in the window.`, ops: [{ t: "dequeue", value: gone, end: "front" }] });
    }
    for (const it of items) delete it.state;

    for (let w = 1; ; w++) {
      const back = dq[dq.length - 1];
      const go2 = dq.length > 0 && arr[back] <= arr[i];
      t.loops = [ctx(i, false), { id: "while", label: "while back <= nums[i]", iteration: go2 ? w : w - 1, total: n, totalIsMax: true, vars: {}, finished: !go2 }];
      if (dq.length) items[items.length - 1].state = "active";
      t.emit({ line: "while", tag: go2 ? "COMPARE" : "RESULT", say: dq.length === 0 ? "dq.isEmpty() → true, so the while condition is false." : go2 ? `nums[dq.peekLast()] <= nums[i] → ${arr[back]} <= ${arr[i]} → true. The back element is not bigger than the newcomer, and it is older: it can never be the maximum again.` : `nums[dq.peekLast()] <= nums[i] → ${arr[back]} <= ${arr[i]} → false. The back element is bigger, so it stays as a future candidate.` });
      if (!go2) break;
      dq.pop();
      items.pop();
      t.vars.dq = show();
      t.emit({ line: "polllast", tag: "UPDATE", say: `pollLast() removes index ${back} (value ${arr[back]}) from the back.`, ops: [{ t: "pop", value: back, end: "back" }] });
    }
    t.loops = [ctx(i, false)];
    for (const it of items) delete it.state;
    dq.push(i);
    items.push({ id: `q${seq++}`, value: arr[i], sub: `i=${i}` });
    t.vars.dq = show();
    t.emit({ line: "offer", tag: "UPDATE", say: `offerLast(${i}) adds index ${i} (value ${arr[i]}) at the back. The values in the deque still decrease from front to back.`, ops: [{ t: "enqueue", value: i, end: "back" }] });

    const full = i >= k - 1;
    t.emit({ line: "ifwin", tag: "COMPARE", say: full ? `i >= k - 1 → ${i} >= ${k - 1} → true. The window is full: it holds ${k} element${k === 1 ? "" : "s"}.` : `i >= k - 1 → ${i} >= ${k - 1} → false. The first window is not complete yet.` });
    if (full) {
      const best = arr[dq[0]];
      res[i - k + 1] = best;
      r.cells[i - k + 1] = { value: best, state: "done" };
      items[0].state = "done";
      t.emit({ line: "setres", tag: "UPDATE", say: `result[${i - k + 1}] = nums[dq.peekFirst()] = nums[${dq[0]}] = ${best}: the front of the deque is the maximum of the window.` });
    }
    for (const it of items) delete it.state;
  }
  t.loops = [];
  a.cells.forEach((c) => delete c.state);
  delete t.vars.i;
  t.emit({ line: "ret", tag: "RESULT", say: `return result: ${m} window maximum${m === 1 ? "" : "s"}.`, ops: [{ t: "return", value: [...res] }] });
  delete t.vars.dq;
  t.vars.result = `[${res.join(", ")}]`;
  t.emit({ line: "call", tag: "UPDATE", say: "result holds the maximum of every window." });
  const out = `[${res.join(", ")}]`;
  t.emit({ line: "print", tag: "RESULT", say: `Arrays.toString(result) gives “${out}”; println prints it.`, output: [out] });
  return t.steps;
}

export const reference = ({ arr, k }: MonoQueueInput): number[] => Array.from({ length: arr.length - k + 1 }, (_, s) => Math.max(...arr.slice(s, s + k)));

function parse(raw: string): ParseResult<MonoQueueInput> {
  const parts = splitParts(raw, 2, "1, 3, -1, -3, 5, 3 | 3");
  if (!parts.ok) return { ok: false, error: "Type the array, then “|”, then the window size k. Example: 1, 3, -1, -3, 5, 3 | 3" };
  const list = parseIntList(parts.value[0], 9);
  if (!list.ok) return list;
  const k = parseOneInt(parts.value[1], "The window size k", 1, list.value.length);
  if (!k.ok) return k;
  return { ok: true, value: { arr: list.value, k: k.value } };
}

export const monotonicQueue: Lesson<MonoQueueInput> = {
  slug: "monotonic-queue",
  title: "Monotonic Queue",
  category: "Stacks & Queues",
  difficulty: "Hard",
  intro:
    "Sliding window maximum: find the largest value in every window of k consecutive elements. Rescanning each window costs O(n·k). A monotonic queue (a deque whose values decrease from front to back) does it in O(n): the front is always the maximum, old indexes expire from the front, and smaller elements are discarded from the back when a bigger one arrives.",
  notice:
    "The deque stores indexes (the i=… captions) so it can tell when an element has left the window. An element that is older AND not bigger than a newcomer can never be a window maximum again, which is why it is safe to throw it away from the back.",
  complexity: {
    time: "O(n)",
    space: "O(k)",
    why: "Every index enters the deque once and leaves it at most once (from the front when it expires, from the back when it is beaten), so the total work is O(n) even though there is a while loop. The deque never holds more than k indexes.",
  },
  java,
  pseudocode,
  defaultInput: "1, 3, -1, -3, 5, 3, 6, 7 | 3",
  inputHint: "array | window size: 1, 3, -1, -3, 5, 3, 6, 7 | 3",
  presets: [
    { label: "Classic", input: "1, 3, -1, -3, 5, 3, 6, 7 | 3" },
    { label: "Decreasing", input: "9, 7, 5, 3, 1 | 2" },
    { label: "Increasing", input: "1, 2, 3, 4, 5 | 3" },
    { label: "Window = 1", input: "4, 2, 7 | 1" },
  ],
  parseInput: parse,
  trace,
};

export default monotonicQueue;
