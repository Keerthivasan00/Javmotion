export type Difficulty = "Easy" | "Medium" | "Hard";
export type TopicStatus = "ready" | "soon";

export interface Topic {
  slug: string;
  title: string;
  category: string;
  difficulty: Difficulty;
  status: TopicStatus;
}

export interface Category {
  name: string;
  slug: string;
  topics: Topic[];
}

type Row = [title: string, difficulty: Difficulty, slug?: string];

const slugify = (s: string): string =>
  s
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[()/]/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const E = "Easy" as const;
const M = "Medium" as const;
const H = "Hard" as const;

/** Single source of truth for every topic. Flip status to "ready" when a lesson ships. */
const SOURCE: Record<string, Row[]> = {
  Foundations: [
    ["Big-O", E],
    ["Memory & References", E],
    ["Recursion", M],
    ["Divide & Conquer", M],
  ],
  Arrays: [
    ["Arrays", E],
    ["ArrayList", E],
    ["Linear Search", E],
    ["Two Pointers", E],
    ["Sliding Window", M],
    ["Prefix Sums", E],
    ["Kadane (Max Subarray)", M, "kadane"],
    ["Merge Intervals", M],
    ["String Pattern Matching", M],
    ["KMP", H],
    ["2D Arrays", E],
  ],
  "Linked Lists": [
    ["Singly Linked List", E],
    ["Doubly Linked List", M],
    ["Fast & Slow Pointers", M],
    ["Reverse a List", M],
    ["Merge Sorted Lists", M],
    ["LRU Cache", H],
  ],
  "Stacks & Queues": [
    ["Stack", E],
    ["Balanced Brackets", E],
    ["Queue", E],
    ["Circular Queue", M],
    ["Deque", M],
    ["Monotonic Stack", M],
    ["Monotonic Queue", H],
  ],
  Hashing: [
    ["HashMap", M],
    ["Collision Handling", M],
    ["Rehashing", M],
    ["HashSet", E],
    ["Two Sum", E],
  ],
  Trees: [
    ["Binary Tree", E],
    ["Tree Traversals", M],
    ["Binary Search Tree", M],
    ["BST Deletion", H],
    ["Lowest Common Ancestor", M],
    ["AVL Tree", H],
    ["Trie", M],
    ["Segment Tree", H],
  ],
  Heaps: [
    ["Binary Heap", M],
    ["Heapify", M],
    ["PriorityQueue", M],
    ["Top-K", M],
    ["Median of Stream", H],
    ["Heap Sort", M],
  ],
  Graphs: [
    ["Graph Representation", E],
    ["BFS", M],
    ["DFS", M],
    ["Connected Components", M],
    ["Cycle Detection", M],
    ["Topological Sort", M],
    ["Dijkstra", H],
    ["Bellman-Ford", H],
    ["Floyd-Warshall", H],
    ["Union-Find", M],
    ["Kruskal", H],
    ["Prim", H],
  ],
  Sorting: [
    ["Bubble Sort", E],
    ["Selection Sort", E],
    ["Insertion Sort", E],
    ["Merge Sort", M],
    ["Quick Sort", M],
    ["Quickselect", H],
    ["Counting Sort", M],
    ["Radix Sort", M],
  ],
  Searching: [
    ["Binary Search", E],
    ["Binary Search on Answer", M],
  ],
  Greedy: [
    ["Interval Scheduling", M],
    ["Huffman Coding", H],
  ],
  Backtracking: [
    ["Subsets", M],
    ["Permutations", M],
    ["N-Queens", H],
    ["Rat in a Maze", M],
  ],
  "Dynamic Programming": [
    ["Memoization", M],
    ["Tabulation", M],
    ["Climbing Stairs", E],
    ["Grid Paths", M],
    ["0/1 Knapsack", H],
    ["Coin Change", M],
    ["LIS", H],
    ["LCS", H],
    ["Edit Distance", H],
  ],
  Bits: [
    ["Bit Basics & Masks", E],
    ["Bit Tricks", M],
  ],
};

/** Slugs of lessons that are built (must also be registered in src/lessons/index.ts). */
const READY = new Set<string>([
  // Foundations
  "big-o",
  "memory-and-references",
  "recursion",
  "divide-and-conquer",
  // Arrays
  "arrays",
  "arraylist",
  "linear-search",
  "two-pointers",
  "sliding-window",
  "prefix-sums",
  "kadane",
  "merge-intervals",
  "string-pattern-matching",
  "kmp",
  "2d-arrays",
  // Linked Lists
  "singly-linked-list",
  "doubly-linked-list",
  "fast-and-slow-pointers",
  "reverse-a-list",
  "merge-sorted-lists",
  "lru-cache",
  // Stacks & Queues
  "stack",
  "queue",
  "balanced-brackets",
  "circular-queue",
  "deque",
  "monotonic-stack",
  "monotonic-queue",
  // Hashing
  "hashmap",
  "collision-handling",
  "rehashing",
  "hashset",
  "two-sum",
  // Trees
  "binary-tree",
  "tree-traversals",
  "binary-search-tree",
  "bst-deletion",
  "lowest-common-ancestor",
  "avl-tree",
  "trie",
  "segment-tree",
  // Heaps
  "binary-heap",
  "heapify",
  "heap-sort",
  "priorityqueue",
  "top-k",
  "median-of-stream",
  // Graphs
  "graph-representation",
  "bfs",
  "dfs",
  "connected-components",
  "cycle-detection",
  "topological-sort",
  "dijkstra",
  "bellman-ford",
  "floyd-warshall",
  "union-find",
  "kruskal",
  "prim",
  // Sorting
  "bubble-sort",
  "selection-sort",
  "insertion-sort",
  "merge-sort",
  "quick-sort",
  "quickselect",
  "counting-sort",
  "radix-sort",
  // Searching
  "binary-search",
  "binary-search-on-answer",
  // Greedy
  "interval-scheduling",
  "huffman-coding",
  // Backtracking
  "subsets",
  "permutations",
  "n-queens",
  "rat-in-a-maze",
  // Dynamic Programming
  "memoization",
  "tabulation",
  "climbing-stairs",
  "grid-paths",
  "0-1-knapsack",
  "coin-change",
  "lis",
  "lcs",
  "edit-distance",
  // Bits
  "bit-basics-and-masks",
  "bit-tricks",
]);

export const categories: Category[] = Object.entries(SOURCE).map(([name, rows]) => ({
  name,
  slug: slugify(name),
  topics: rows.map(([title, difficulty, slug]) => {
    const s = slug ?? slugify(title);
    return {
      slug: s,
      title,
      category: name,
      difficulty,
      status: READY.has(s) ? "ready" : "soon",
    } satisfies Topic;
  }),
}));

export const topics: Topic[] = categories.flatMap((c) => c.topics);

const bySlug = new Map(topics.map((t) => [t.slug, t]));
export const getTopic = (slug: string | undefined): Topic | undefined =>
  slug ? bySlug.get(slug) : undefined;

export const getNeighbors = (slug: string): { prev?: Topic; next?: Topic } => {
  const i = topics.findIndex((t) => t.slug === slug);
  return { prev: topics[i - 1], next: topics[i + 1] };
};
