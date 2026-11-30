import type { Lesson } from "../engine/types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyLesson = Lesson<any>;

/**
 * Every built lesson, loaded on demand (one chunk per lesson).
 * To add a lesson: create src/lessons/<slug>.ts, add a loader here, flip its topic to "ready".
 */
const LOADERS: Record<string, () => Promise<AnyLesson>> = {
  // Foundations
  "big-o": () => import("./bigO").then((m) => m.bigO),
  "memory-and-references": () => import("./memoryRefs").then((m) => m.memoryRefs),
  // Arrays
  arrays: () => import("./arrays").then((m) => m.arraysLesson),
  arraylist: () => import("./arrayList").then((m) => m.arrayList),
  "linear-search": () => import("./linearSearch").then((m) => m.linearSearch),
  "two-pointers": () => import("./twoPointers").then((m) => m.twoPointers),
  "sliding-window": () => import("./slidingWindow").then((m) => m.slidingWindow),
  "prefix-sums": () => import("./prefixSums").then((m) => m.prefixSums),
  kadane: () => import("./kadane").then((m) => m.kadane),
  "merge-intervals": () => import("./mergeIntervals").then((m) => m.mergeIntervals),
  "string-pattern-matching": () => import("./stringMatch").then((m) => m.stringMatch),
  kmp: () => import("./kmp").then((m) => m.kmp),
  "2d-arrays": () => import("./grid2d").then((m) => m.grid2d),
  // Linked Lists
  "singly-linked-list": () => import("./singlyLinkedList").then((m) => m.singlyLinkedList),
  "doubly-linked-list": () => import("./doublyLinkedList").then((m) => m.doublyLinkedList),
  "fast-and-slow-pointers": () => import("./fastSlow").then((m) => m.fastSlow),
  "reverse-a-list": () => import("./reverseList").then((m) => m.reverseList),
  "merge-sorted-lists": () => import("./mergeLists").then((m) => m.mergeLists),
  "lru-cache": () => import("./lruCache").then((m) => m.lruCache),
  // Stacks & Queues
  stack: () => import("./stackQueue").then((m) => m.stack),
  queue: () => import("./stackQueue").then((m) => m.queue),
  "balanced-brackets": () => import("./balancedBrackets").then((m) => m.balancedBrackets),
  "circular-queue": () => import("./circularQueue").then((m) => m.circularQueue),
  deque: () => import("./deque").then((m) => m.deque),
  "monotonic-stack": () => import("./monotonicStack").then((m) => m.monotonicStack),
  "monotonic-queue": () => import("./monotonicQueue").then((m) => m.monotonicQueue),
  // Hashing
  hashmap: () => import("./hashMap").then((m) => m.hashMap),
  "collision-handling": () => import("./collisions").then((m) => m.collisions),
  rehashing: () => import("./rehashing").then((m) => m.rehashing),
  hashset: () => import("./hashSet").then((m) => m.hashSet),
  "two-sum": () => import("./twoSum").then((m) => m.twoSum),
  // Trees
  "binary-tree": () => import("./binaryTree").then((m) => m.binaryTree),
  "tree-traversals": () => import("./traversals").then((m) => m.traversals),
  "binary-search-tree": () => import("./bst").then((m) => m.bst),
  "bst-deletion": () => import("./bstDelete").then((m) => m.bstDelete),
  "lowest-common-ancestor": () => import("./lca").then((m) => m.lca),
  "avl-tree": () => import("./avl").then((m) => m.avl),
  trie: () => import("./trie").then((m) => m.trie),
  "segment-tree": () => import("./segmentTree").then((m) => m.segmentTree),
  // Heaps
  "binary-heap": () => import("./binaryHeap").then((m) => m.binaryHeap),
  heapify: () => import("./heapify").then((m) => m.heapify),
  "heap-sort": () => import("./heapSort").then((m) => m.heapSort),
  priorityqueue: () => import("./priorityQueue").then((m) => m.priorityQueue),
  "top-k": () => import("./topK").then((m) => m.topK),
  "median-of-stream": () => import("./medianStream").then((m) => m.medianStream),
  // Sorting
  "bubble-sort": () => import("./bubbleSort").then((m) => m.bubbleSort),
  "selection-sort": () => import("./selectionSort").then((m) => m.selectionSort),
  "insertion-sort": () => import("./insertionSort").then((m) => m.insertionSort),
  "merge-sort": () => import("./mergeSort").then((m) => m.mergeSort),
  "quick-sort": () => import("./quickSort").then((m) => m.quickSort),
  quickselect: () => import("./quickselect").then((m) => m.quickselect),
  "counting-sort": () => import("./countingSort").then((m) => m.countingSort),
  "radix-sort": () => import("./radixSort").then((m) => m.radixSort),
  // Searching
  "binary-search": () => import("./binarySearch").then((m) => m.binarySearch),
  "binary-search-on-answer": () => import("./searchOnAnswer").then((m) => m.searchOnAnswer),
};

const cache = new Map<string, Promise<AnyLesson>>();

export const lessonSlugs = (): string[] => Object.keys(LOADERS);

export const hasLesson = (slug: string | undefined): slug is string =>
  !!slug && Object.prototype.hasOwnProperty.call(LOADERS, slug);

/** Load (and cache) a lesson module. A failed load is not cached, so the next call retries. */
export function loadLesson(slug: string): Promise<AnyLesson> {
  if (!hasLesson(slug)) return Promise.reject(new Error(`No lesson “${slug}”.`));
  let p = cache.get(slug);
  if (!p) {
    p = LOADERS[slug]();
    cache.set(slug, p);
    p.catch(() => cache.delete(slug));
  }
  return p;
}
