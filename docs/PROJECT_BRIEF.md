# JavMotion — Project Brief

## 1. Tech stack (latest stable)
React 18 + Vite + TypeScript, Tailwind CSS, motion (framer-motion) for all animations,
react-resizable-panels, zustand (player state), prism-react-renderer (Java + pseudocode
highlighting), react-router-dom with HashRouter (#/binary-search), lucide-react icons,
vitest. No backend; static deploy to Vercel.

## 2. Brand colors (from hexawebtechnologies.in, dark navy + blue)
DARK (default): bg #071229, bg-deep #060F24, surface #0E1F40, surface-2 #0A1834,
border #142A57, primary #075FE8, accent #65B8FF, glow rgba(148,180,255,0.16),
text #E8EEFB, text-muted = text at 65%, text-faint = text at 40%.
LIGHT: bg #F5F8FF, bg-deep #E8EEFB, surface #FFFFFF, surface-2 #F0F4FD,
border #D6E0F5, primary #075FE8, accent #0B6FD6, text #071229, text-muted #4A5878.
Fonts: Inter (UI), JetBrains Mono (code). Rounded-xl panels, thin borders, subtle blue
glow on hover/active. All colors as CSS variables + Tailwind tokens. Theme toggle.

Animation semantic colors (always shown in a legend):
active = #075FE8, comparing = #FCD34D, swapped/moved = #65B8FF, done = #34D399,
false/error = #F87171, ruled out = text at 25%.
Pointer tags: i #65B8FF, j #C4A5FF, low #34D399, high #FCD34D, mid #075FE8.

## 3. Layout (modelled on byte-sized-algorithms.vercel.app)
NAVBAR: "JavMotion" logo | tabs: Coding (active) | Practice | Challenges | Cheatsheets
(last three show a "Coming soon" badge and open a Coming Soon page) | search (Ctrl+K)
| theme toggle.
LEFT SIDEBAR: all categories & topics (section 6), collapsible groups, active topic
highlighted, completed topics checked (localStorage in try/catch), unbuilt topics show
"Soon" badge. Collapsible; drawer on mobile.
MAIN AREA (react-resizable-panels, sizes saved with autoSaveId, double-click handle to
reset, visible keyboard-accessible handles, sensible min sizes):
  LEFT PANEL: lesson title, category, difficulty, complexity; concept explanation for
  the current step with a tag (CONCEPT/LOOP/COMPARE/SWAP/UPDATE/NOTICE/RESULT);
  JAVA CODE viewer with line numbers, current line highlighted + auto-scroll, Copy.
  RIGHT PANEL (vertical split): ANIMATION on top, PSEUDOCODE below (same line
  highlighted in sync). Both splits resizable.
PLAYER BAR: Reset | Back | Play/Pause | Next | speed 0.5x/1x/1.5x/2x | step slider |
"Step 7 / 32". Keys: ← → step, Space play/pause, R reset. Input box + presets + Run.
MOBILE (<768px): animation → player → concept → Java → pseudocode. No page h-scroll.

## 4. Engine (trace based — we simulate the Java code exactly)
Lesson plugin: src/lessons/<slug>.ts
type LoopCtx = { id: string; label: string; iteration: number; total?: number;
                 vars: Record<string, number|string> };
type Op =
 | { t:"compare"; a:Ref; b:Ref; result:boolean; text:string }  // "7 > 3 → true"
 | { t:"swap"; a:Ref; b:Ref }
 | { t:"move"; from:Ref; to:Ref; value:any }
 | { t:"set"; target:Ref; old:any; value:any }
 | { t:"pointer"; name:string; from?:number; to:number }
 | { t:"push"|"pop"|"enqueue"|"dequeue"; value:any }
 | { t:"visit"|"highlight"; target:Ref }
 | { t:"return"; value:any };
type Step = { line:string; say:string; tag:Tag; vars:Record<string,any>;
              changed:string[]; loops:LoopCtx[]; visual:VisualState; ops:Op[];
              output?:string[] };
type Lesson = { slug; title; category; difficulty:"Easy"|"Medium"|"Hard";
  intro; notice?; complexity:{time;space;why};
  java:[lineKey,string][];        // real, compilable Java 17
  pseudocode:[lineKey,string][];  // plain English, same line keys
  defaultInput; presets:{label;input}[];
  parseInput(raw):{ok;value?;error?}; trace(input):Step[] };
Rules: one Step per executed line in real order, including every loop condition check
and the final false check. trace() must match the Java code exactly; each lesson has a
vitest test vs a reference implementation on 50 random inputs. Every visual element
has a STABLE id (not its index) so motion layout animations slide it when it moves.
Max 500 steps.

## 5. Animation rules (MOST IMPORTANT)
The learner must SEE, inside every loop iteration, how values change and how data is
rearranged. Calm, neat, readable.
- Loop tracker (top of animation panel): active loop stack as rows, e.g.
  "for i → iteration 2 of 5 [●●○○○]", "for j → iteration 3 of 3 [●●●]". New iteration:
  dot fills + one soft pulse. Loop end: row fades with "loop finished (condition false)".
- Watch panel: chip per variable. On change: old value slides up/fades, new slides in
  (odometer), chip flashes accent ~400ms, caption "3 → 4". Changes log: last 5 changes
  ("i: 2 → 3", "arr[1]: 7 → 3").
- compare: both elements lift, amber outline, badge between them "7 > 3 → true"
  (false in muted red).
- swap: elements travel on a small arc and exchange places (layout animation).
- move/shift: value travels from cell A to B, ghost outline left in A until overwritten.
- set: old → new cross-fade.
- pointer tags glide between positions (shared layoutId); tags sharing a cell stack.
- finished elements (sorted/ruled out) change state smoothly and stay that way.
- Timing: each step's animation finishes before the next during autoplay; ~700ms per
  step at 1x, speed scales all durations; Back restores the exact previous state;
  prefers-reduced-motion = instant changes.
- Readability: no overlapping labels, min 14px text, legend always visible, animation
  auto-fits when the panel is resized (ResizeObserver).

## 6. Renderers (generic, driven by VisualState, built over phases)
ArrayView, GridView (2D/DP), LinkedListView (singly/doubly), StackView, QueueView/
DequeView, HashTableView, TreeView, HeapView (tree + array), GraphView, CallStackView,
BitsView.

## 7. All topics (single registry src/data/topics.ts)
Foundations: Big-O, Memory & References, Recursion, Divide & Conquer
Arrays: Arrays, ArrayList, Linear Search, Two Pointers, Sliding Window, Prefix Sums,
  Kadane (Max Subarray), Merge Intervals, String Pattern Matching, KMP, 2D Arrays
Linked Lists: Singly Linked List, Doubly Linked List, Fast & Slow Pointers,
  Reverse a List, Merge Sorted Lists, LRU Cache
Stacks & Queues: Stack, Balanced Brackets, Queue, Circular Queue, Deque,
  Monotonic Stack, Monotonic Queue
Hashing: HashMap, Collision Handling, Rehashing, HashSet, Two Sum
Trees: Binary Tree, Tree Traversals, Binary Search Tree, BST Deletion,
  Lowest Common Ancestor, AVL Tree, Trie, Segment Tree
Heaps: Binary Heap, Heapify, PriorityQueue, Top-K, Median of Stream, Heap Sort
Graphs: Graph Representation, BFS, DFS, Connected Components, Cycle Detection,
  Topological Sort, Dijkstra, Bellman-Ford, Floyd-Warshall, Union-Find, Kruskal, Prim
Sorting: Bubble, Selection, Insertion, Merge, Quick, Quickselect, Counting, Radix
Searching: Binary Search, Binary Search on Answer
Greedy: Interval Scheduling, Huffman Coding
Backtracking: Subsets, Permutations, N-Queens, Rat in a Maze
Dynamic Programming: Memoization, Tabulation, Climbing Stairs, Grid Paths,
  0/1 Knapsack, Coin Change, LIS, LCS, Edit Distance
Bits: Bit Basics & Masks, Bit Tricks

## 8. Working rules
Complete files only, never "// rest of code". Never break earlier phases. At the end
of each phase: list files changed, commands to run, what I should see, then STOP.
