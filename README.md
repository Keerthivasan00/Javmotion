# JavMotion

**Learn Data Structures & Algorithms in Java — step by step, animated.**

JavMotion executes real, compilable Java 21 algorithms line by line and animates every variable change, loop iteration, pointer movement, comparison, swap, call-stack frame, graph traversal, DP transition, and bit operation in sync with plain-English pseudocode.

## Features

- **86 interactive lessons** across 14 categories (Foundations, Arrays, Linked Lists, Stacks & Queues, Hashing, Trees, Heaps, Graphs, Sorting, Searching, Greedy, Backtracking, Dynamic Programming, Bits)
- **Exact Java 21 traces** verified against real `javac` + `java` output and 50 random reference tests per lesson
- **15 generic animated renderers**: ArrayView, RowsView, GridView (with DP dependency arrows & formula captions), BarsView, MemoryView, IntervalsView, LinkedListView, StackView, QueueView, TreeView, HeapView, HashTableView, CallStackView (with recursion tree), GraphView (with odometer distance badges & side queue/stack/PQ), and BitsView
- **Full playback & accessibility**: 0.5x–2x speed, step slider, custom inputs & presets, keyboard shortcuts (`←` / `→` step, `Space` play/pause, `R` reset, `Ctrl+K` search), dark/light themes, resizable panels, and mobile layout

---

## How to run

### Prerequisites

- **Node.js 18+** and **npm**
- *(Optional, for running Java compilation verification tests)* **JDK 21+** (`javac` and `java` on `PATH`)

### Local development

```bash
npm install
npm run dev
```

Open the URL printed by Vite (typically `http://localhost:5173`).

### Tests & production build

```bash
# Run the full test suite (all Vitest unit/reference/Java 21 tests)
npm test

# Type-check and build dist/
npm run build

# Preview the production build locally
npm run preview
```

---

## Project structure

```text
src/
  components/
    anim/          # Generic renderers (ArrayView, GraphView, BitsView, ...)
    lesson/        # CodeView, ConceptPanel, PlayerDock, LessonWorkspace
  data/
    topics.ts      # Single registry of all categories & topics
  engine/
    types.ts       # Step, Op, VisualState, Lesson types
    *Tracer.ts     # BaseTracer & specialized tracers (ArrayTracer, GraphTracer, ...)
    testkit.ts     # Trace validation invariants used by tests
  lessons/
    index.ts       # Lazy-loaded chunk map (slug -> dynamic import)
    *.ts           # Lesson definitions + reference tests
  pages/           # Home, LessonPage, ComingSoon, NotFound
  store/           # Zustand stores (player, theme, ui)
```

---

## How to add a new lesson

Adding a lesson takes four small steps:

### 1. Create `src/lessons/<slug>.ts`

Each lesson exports a `Lesson<Input>` object with:
- `java` and `pseudocode` sharing the same line keys
- `parseInput(raw)` returning `{ ok: true, value }` or `{ ok: false, error }`
- `trace(input)` emitting one `Step` per executed Java line (including loop condition checks and the final `false` check)

Example (`src/lessons/mySum.ts`):

```ts
import { ArrayTracer } from "../engine/arrayTracer";
import { parseIntList } from "../engine/parse";
import type { CodeLines, Lesson, LoopCtx, Step } from "../engine/types";

const java: CodeLines = [
  ["class", "public class MySum {"],
  ["main", "    public static void main(String[] args) {"],
  ["arr", "        int[] a = {3, 5, 2, 8}; // the input box replaces these"],
  ["sum", "        int sum = 0;"],
  ["for", "        for (int i = 0; i < a.length; i++) {"],
  ["add", "            sum += a[i];"],
  ["endf", "        }"],
  ["print", "        System.out.println(\"sum = \" + sum);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["main", "MAIN"],
  ["arr", "  SET a TO the input array"],
  ["sum", "  SET sum TO 0"],
  ["for", "  REPEAT for each index i FROM 0 TO a.length − 1"],
  ["add", "    ADD a[i] TO sum"],
  ["print", "  PRINT sum"],
];

export const reference = (a: number[]): number => a.reduce((s, x) => s + x, 0);

export function trace(a: number[]): Step[] {
  const t = new ArrayTracer(a);
  t.emit({ line: "arr", tag: "CONCEPT", say: "Store the input array." });
  let sum = 0;
  t.vars.sum = sum;
  t.emit({ line: "sum", tag: "UPDATE", say: "Initialize sum = 0." });

  const ctx = (i: number, fin: boolean): LoopCtx => ({
    id: "for-i",
    label: "for i",
    iteration: fin ? a.length : i + 1,
    total: a.length,
    vars: { i },
    finished: fin,
  });

  for (let i = 0; ; i++) {
    const go = i < a.length;
    t.vars.i = i;
    t.loops = [ctx(i, !go)];
    t.point("i", go ? i : undefined);
    t.emit({
      line: "for",
      tag: go ? "LOOP" : "NOTICE",
      say: go ? `i = ${i} < ${a.length} → true.` : `i = ${i} < ${a.length} → false. Loop done.`,
    });
    if (!go) break;
    sum += a[i];
    t.vars.sum = sum;
    t.state(i, "done");
    t.emit({ line: "add", tag: "UPDATE", say: `Add a[${i}] = ${a[i]} → sum = ${sum}.` });
  }

  delete t.vars.i;
  t.loops = [];
  t.emit({ line: "print", tag: "RESULT", say: `Prints sum = ${sum}.`, output: [`sum = ${sum}`] });
  return t.steps;
}

export const mySum: Lesson<number[]> = {
  slug: "my-sum",
  title: "My Sum",
  category: "Arrays",
  difficulty: "Easy",
  intro: "Walk through an array left to right and accumulate the sum of all elements.",
  notice: "Notice the loop runs one final condition check when i reaches a.length.",
  complexity: { time: "O(n)", space: "O(1)", why: "Visits each element once using a single accumulator." },
  java,
  pseudocode,
  defaultInput: "3, 5, 2, 8",
  inputHint: "1–12 integers, e.g. 3, 5, 2, 8",
  presets: [
    { label: "Sample", input: "3, 5, 2, 8" },
    { label: "Negatives", input: "-4, 7, -1, 6" },
    { label: "Single", input: "10" },
  ],
  parseInput: (raw) => parseIntList(raw, 12),
  trace,
};
```

### 2. Register the topic in `src/data/topics.ts`

Add `["My Sum", E]` to the appropriate category in `SOURCE` and add `"my-sum"` to the `READY` set.

### 3. Add the lazy loader in `src/lessons/index.ts`

```ts
"my-sum": () => import("./mySum").then((m) => m.mySum),
```

### 4. Add a reference test and verify

Create a Vitest test comparing `trace()` against `reference()` on 50 random inputs with `expectValidTrace(mySum, steps)`, then run:

```bash
npm test
npm run build
```

`registry.test.ts` and `java.test.ts` will automatically pick up the new lesson, verify every preset and pseudocode key, and compile & run the Java 21 source against `trace()` output.
