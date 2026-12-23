import type { Attempt, Difficulty } from '../types/attempt';
import { computeTopicMastery } from '../storage/attemptsStorage';

export type DsaSheetName = 'Blind 75' | 'NeetCode 150' | 'Striver SDE';

export interface SheetProblem {
  id: string;
  title: string;
  slug: string;
  url: string;
  difficulty: Difficulty;
  topics: string[];
  patterns: string[];
  sheets: DsaSheetName[];
}

export const ALL_SHEETS: DsaSheetName[] = [
  'Blind 75',
  'NeetCode 150',
  'Striver SDE',
];

export const SHEET_PROBLEMS: SheetProblem[] = [
  // Arrays & Hash Map
  {
    id: 'two-sum',
    title: '1. Two Sum',
    slug: 'two-sum',
    url: 'https://leetcode.com/problems/two-sum/',
    difficulty: 'Easy',
    topics: ['Arrays', 'Hash Map'],
    patterns: ['hash_map'],
    sheets: ['Blind 75', 'NeetCode 150', 'Striver SDE'],
  },
  {
    id: 'contains-duplicate',
    title: '217. Contains Duplicate',
    slug: 'contains-duplicate',
    url: 'https://leetcode.com/problems/contains-duplicate/',
    difficulty: 'Easy',
    topics: ['Arrays', 'Hash Map'],
    patterns: ['hash_map'],
    sheets: ['Blind 75', 'NeetCode 150'],
  },
  {
    id: 'valid-anagram',
    title: '242. Valid Anagram',
    slug: 'valid-anagram',
    url: 'https://leetcode.com/problems/valid-anagram/',
    difficulty: 'Easy',
    topics: ['Strings', 'Hash Map'],
    patterns: ['hash_map'],
    sheets: ['Blind 75', 'NeetCode 150'],
  },
  {
    id: 'group-anagrams',
    title: '49. Group Anagrams',
    slug: 'group-anagrams',
    url: 'https://leetcode.com/problems/group-anagrams/',
    difficulty: 'Medium',
    topics: ['Arrays', 'Strings', 'Hash Map'],
    patterns: ['hash_map'],
    sheets: ['Blind 75', 'NeetCode 150'],
  },
  {
    id: 'top-k-frequent-elements',
    title: '347. Top K Frequent Elements',
    slug: 'top-k-frequent-elements',
    url: 'https://leetcode.com/problems/top-k-frequent-elements/',
    difficulty: 'Medium',
    topics: ['Arrays', 'Hash Map', 'Heap'],
    patterns: ['hash_map', 'heap', 'bucket_sort'],
    sheets: ['Blind 75', 'NeetCode 150'],
  },
  {
    id: 'product-of-array-except-self',
    title: '238. Product of Array Except Self',
    slug: 'product-of-array-except-self',
    url: 'https://leetcode.com/problems/product-of-array-except-self/',
    difficulty: 'Medium',
    topics: ['Arrays'],
    patterns: ['prefix_sum'],
    sheets: ['Blind 75', 'NeetCode 150'],
  },
  {
    id: 'longest-consecutive-sequence',
    title: '128. Longest Consecutive Sequence',
    slug: 'longest-consecutive-sequence',
    url: 'https://leetcode.com/problems/longest-consecutive-sequence/',
    difficulty: 'Medium',
    topics: ['Arrays', 'Hash Map'],
    patterns: ['hash_map'],
    sheets: ['Blind 75', 'NeetCode 150', 'Striver SDE'],
  },
  {
    id: 'subarray-sum-equals-k',
    title: '560. Subarray Sum Equals K',
    slug: 'subarray-sum-equals-k',
    url: 'https://leetcode.com/problems/subarray-sum-equals-k/',
    difficulty: 'Medium',
    topics: ['Arrays', 'Hash Map'],
    patterns: ['prefix_sum', 'hash_map'],
    sheets: ['NeetCode 150', 'Striver SDE'],
  },

  // Two Pointers
  {
    id: 'valid-palindrome',
    title: '125. Valid Palindrome',
    slug: 'valid-palindrome',
    url: 'https://leetcode.com/problems/valid-palindrome/',
    difficulty: 'Easy',
    topics: ['Two Pointers', 'Strings'],
    patterns: ['two_pointers'],
    sheets: ['Blind 75', 'NeetCode 150'],
  },
  {
    id: '3sum',
    title: '15. 3Sum',
    slug: '3sum',
    url: 'https://leetcode.com/problems/3sum/',
    difficulty: 'Medium',
    topics: ['Arrays', 'Two Pointers'],
    patterns: ['two_pointers'],
    sheets: ['Blind 75', 'NeetCode 150', 'Striver SDE'],
  },
  {
    id: 'container-with-most-water',
    title: '11. Container With Most Water',
    slug: 'container-with-most-water',
    url: 'https://leetcode.com/problems/container-with-most-water/',
    difficulty: 'Medium',
    topics: ['Two Pointers', 'Greedy'],
    patterns: ['two_pointers', 'greedy'],
    sheets: ['Blind 75', 'NeetCode 150'],
  },
  {
    id: 'trapping-rain-water',
    title: '42. Trapping Rain Water',
    slug: 'trapping-rain-water',
    url: 'https://leetcode.com/problems/trapping-rain-water/',
    difficulty: 'Hard',
    topics: ['Arrays', 'Two Pointers', 'Stack'],
    patterns: ['two_pointers', 'monotonic_stack'],
    sheets: ['NeetCode 150', 'Striver SDE'],
  },

  // Sliding Window
  {
    id: 'best-time-to-buy-and-sell-stock',
    title: '121. Best Time to Buy and Sell Stock',
    slug: 'best-time-to-buy-and-sell-stock',
    url: 'https://leetcode.com/problems/best-time-to-buy-and-sell-stock/',
    difficulty: 'Easy',
    topics: ['Arrays', 'Sliding Window', 'Greedy'],
    patterns: ['sliding_window', 'greedy'],
    sheets: ['Blind 75', 'NeetCode 150', 'Striver SDE'],
  },
  {
    id: 'longest-substring-without-repeating-characters',
    title: '3. Longest Substring Without Repeating Characters',
    slug: 'longest-substring-without-repeating-characters',
    url: 'https://leetcode.com/problems/longest-substring-without-repeating-characters/',
    difficulty: 'Medium',
    topics: ['Sliding Window', 'Hash Map', 'Strings'],
    patterns: ['sliding_window', 'hash_map'],
    sheets: ['Blind 75', 'NeetCode 150', 'Striver SDE'],
  },
  {
    id: 'longest-repeating-character-replacement',
    title: '424. Longest Repeating Character Replacement',
    slug: 'longest-repeating-character-replacement',
    url: 'https://leetcode.com/problems/longest-repeating-character-replacement/',
    difficulty: 'Medium',
    topics: ['Sliding Window', 'Strings', 'Hash Map'],
    patterns: ['sliding_window'],
    sheets: ['Blind 75', 'NeetCode 150'],
  },
  {
    id: 'permutation-in-string',
    title: '567. Permutation in String',
    slug: 'permutation-in-string',
    url: 'https://leetcode.com/problems/permutation-in-string/',
    difficulty: 'Medium',
    topics: ['Sliding Window', 'Strings', 'Hash Map'],
    patterns: ['sliding_window'],
    sheets: ['NeetCode 150'],
  },
  {
    id: 'minimum-window-substring',
    title: '76. Minimum Window Substring',
    slug: 'minimum-window-substring',
    url: 'https://leetcode.com/problems/minimum-window-substring/',
    difficulty: 'Hard',
    topics: ['Sliding Window', 'Hash Map', 'Strings'],
    patterns: ['sliding_window', 'hash_map'],
    sheets: ['Blind 75', 'NeetCode 150'],
  },

  // Stack
  {
    id: 'valid-parentheses',
    title: '20. Valid Parentheses',
    slug: 'valid-parentheses',
    url: 'https://leetcode.com/problems/valid-parentheses/',
    difficulty: 'Easy',
    topics: ['Stack', 'Strings'],
    patterns: ['stack'],
    sheets: ['Blind 75', 'NeetCode 150', 'Striver SDE'],
  },
  {
    id: 'min-stack',
    title: '155. Min Stack',
    slug: 'min-stack',
    url: 'https://leetcode.com/problems/min-stack/',
    difficulty: 'Medium',
    topics: ['Stack'],
    patterns: ['stack'],
    sheets: ['NeetCode 150', 'Striver SDE'],
  },
  {
    id: 'daily-temperatures',
    title: '739. Daily Temperatures',
    slug: 'daily-temperatures',
    url: 'https://leetcode.com/problems/daily-temperatures/',
    difficulty: 'Medium',
    topics: ['Stack', 'Arrays'],
    patterns: ['monotonic_stack', 'stack'],
    sheets: ['NeetCode 150'],
  },
  {
    id: 'largest-rectangle-in-histogram',
    title: '84. Largest Rectangle in Histogram',
    slug: 'largest-rectangle-in-histogram',
    url: 'https://leetcode.com/problems/largest-rectangle-in-histogram/',
    difficulty: 'Hard',
    topics: ['Stack', 'Arrays'],
    patterns: ['monotonic_stack', 'stack'],
    sheets: ['NeetCode 150', 'Striver SDE'],
  },

  // Binary Search
  {
    id: 'binary-search',
    title: '704. Binary Search',
    slug: 'binary-search',
    url: 'https://leetcode.com/problems/binary-search/',
    difficulty: 'Easy',
    topics: ['Binary Search', 'Arrays'],
    patterns: ['binary_search'],
    sheets: ['NeetCode 150'],
  },
  {
    id: 'find-minimum-in-rotated-sorted-array',
    title: '153. Find Minimum in Rotated Sorted Array',
    slug: 'find-minimum-in-rotated-sorted-array',
    url: 'https://leetcode.com/problems/find-minimum-in-rotated-sorted-array/',
    difficulty: 'Medium',
    topics: ['Binary Search', 'Arrays'],
    patterns: ['binary_search'],
    sheets: ['Blind 75', 'NeetCode 150'],
  },
  {
    id: 'search-in-rotated-sorted-array',
    title: '33. Search in Rotated Sorted Array',
    slug: 'search-in-rotated-sorted-array',
    url: 'https://leetcode.com/problems/search-in-rotated-sorted-array/',
    difficulty: 'Medium',
    topics: ['Binary Search', 'Arrays'],
    patterns: ['binary_search'],
    sheets: ['Blind 75', 'NeetCode 150', 'Striver SDE'],
  },
  {
    id: 'koko-eating-bananas',
    title: '875. Koko Eating Bananas',
    slug: 'koko-eating-bananas',
    url: 'https://leetcode.com/problems/koko-eating-bananas/',
    difficulty: 'Medium',
    topics: ['Binary Search', 'Arrays'],
    patterns: ['binary_search'],
    sheets: ['NeetCode 150'],
  },
  {
    id: 'median-of-two-sorted-arrays',
    title: '4. Median of Two Sorted Arrays',
    slug: 'median-of-two-sorted-arrays',
    url: 'https://leetcode.com/problems/median-of-two-sorted-arrays/',
    difficulty: 'Hard',
    topics: ['Binary Search', 'Arrays'],
    patterns: ['binary_search'],
    sheets: ['NeetCode 150', 'Striver SDE'],
  },

  // Linked List
  {
    id: 'reverse-linked-list',
    title: '206. Reverse Linked List',
    slug: 'reverse-linked-list',
    url: 'https://leetcode.com/problems/reverse-linked-list/',
    difficulty: 'Easy',
    topics: ['Linked List'],
    patterns: ['two_pointers'],
    sheets: ['Blind 75', 'NeetCode 150', 'Striver SDE'],
  },
  {
    id: 'merge-two-sorted-lists',
    title: '21. Merge Two Sorted Lists',
    slug: 'merge-two-sorted-lists',
    url: 'https://leetcode.com/problems/merge-two-sorted-lists/',
    difficulty: 'Easy',
    topics: ['Linked List'],
    patterns: ['two_pointers'],
    sheets: ['Blind 75', 'NeetCode 150', 'Striver SDE'],
  },
  {
    id: 'linked-list-cycle',
    title: '141. Linked List Cycle',
    slug: 'linked-list-cycle',
    url: 'https://leetcode.com/problems/linked-list-cycle/',
    difficulty: 'Easy',
    topics: ['Linked List'],
    patterns: ['two_pointers'],
    sheets: ['Blind 75', 'NeetCode 150', 'Striver SDE'],
  },
  {
    id: 'lru-cache',
    title: '146. LRU Cache',
    slug: 'lru-cache',
    url: 'https://leetcode.com/problems/lru-cache/',
    difficulty: 'Medium',
    topics: ['Linked List', 'Hash Map'],
    patterns: ['hash_map', 'design'],
    sheets: ['NeetCode 150', 'Striver SDE'],
  },

  // Trees
  {
    id: 'invert-binary-tree',
    title: '226. Invert Binary Tree',
    slug: 'invert-binary-tree',
    url: 'https://leetcode.com/problems/invert-binary-tree/',
    difficulty: 'Easy',
    topics: ['Trees', 'DFS/BFS'],
    patterns: ['dfs', 'bfs'],
    sheets: ['Blind 75', 'NeetCode 150'],
  },
  {
    id: 'maximum-depth-of-binary-tree',
    title: '104. Maximum Depth of Binary Tree',
    slug: 'maximum-depth-of-binary-tree',
    url: 'https://leetcode.com/problems/maximum-depth-of-binary-tree/',
    difficulty: 'Easy',
    topics: ['Trees', 'DFS/BFS'],
    patterns: ['dfs'],
    sheets: ['Blind 75', 'NeetCode 150', 'Striver SDE'],
  },
  {
    id: 'binary-tree-level-order-traversal',
    title: '102. Binary Tree Level Order Traversal',
    slug: 'binary-tree-level-order-traversal',
    url: 'https://leetcode.com/problems/binary-tree-level-order-traversal/',
    difficulty: 'Medium',
    topics: ['Trees', 'DFS/BFS'],
    patterns: ['bfs'],
    sheets: ['Blind 75', 'NeetCode 150', 'Striver SDE'],
  },
  {
    id: 'validate-binary-search-tree',
    title: '98. Validate Binary Search Tree',
    slug: 'validate-binary-search-tree',
    url: 'https://leetcode.com/problems/validate-binary-search-tree/',
    difficulty: 'Medium',
    topics: ['Trees', 'DFS/BFS'],
    patterns: ['dfs'],
    sheets: ['Blind 75', 'NeetCode 150', 'Striver SDE'],
  },
  {
    id: 'lowest-common-ancestor-of-a-binary-search-tree',
    title: '235. Lowest Common Ancestor of a BST',
    slug: 'lowest-common-ancestor-of-a-binary-search-tree',
    url: 'https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-search-tree/',
    difficulty: 'Medium',
    topics: ['Trees', 'DFS/BFS'],
    patterns: ['dfs'],
    sheets: ['Blind 75', 'NeetCode 150', 'Striver SDE'],
  },

  // Graphs
  {
    id: 'number-of-islands',
    title: '200. Number of Islands',
    slug: 'number-of-islands',
    url: 'https://leetcode.com/problems/number-of-islands/',
    difficulty: 'Medium',
    topics: ['Graphs', 'DFS/BFS'],
    patterns: ['dfs', 'bfs'],
    sheets: ['Blind 75', 'NeetCode 150', 'Striver SDE'],
  },
  {
    id: 'clone-graph',
    title: '133. Clone Graph',
    slug: 'clone-graph',
    url: 'https://leetcode.com/problems/clone-graph/',
    difficulty: 'Medium',
    topics: ['Graphs', 'DFS/BFS'],
    patterns: ['dfs', 'bfs', 'hash_map'],
    sheets: ['Blind 75', 'NeetCode 150', 'Striver SDE'],
  },
  {
    id: 'rotting-oranges',
    title: '994. Rotting Oranges',
    slug: 'rotting-oranges',
    url: 'https://leetcode.com/problems/rotting-oranges/',
    difficulty: 'Medium',
    topics: ['Graphs', 'DFS/BFS'],
    patterns: ['bfs'],
    sheets: ['NeetCode 150', 'Striver SDE'],
  },
  {
    id: 'course-schedule',
    title: '207. Course Schedule',
    slug: 'course-schedule',
    url: 'https://leetcode.com/problems/course-schedule/',
    difficulty: 'Medium',
    topics: ['Graphs', 'DFS/BFS'],
    patterns: ['topological_sort', 'bfs', 'dfs'],
    sheets: ['Blind 75', 'NeetCode 150', 'Striver SDE'],
  },
  {
    id: 'pacific-atlantic-water-flow',
    title: '417. Pacific Atlantic Water Flow',
    slug: 'pacific-atlantic-water-flow',
    url: 'https://leetcode.com/problems/pacific-atlantic-water-flow/',
    difficulty: 'Medium',
    topics: ['Graphs', 'DFS/BFS'],
    patterns: ['dfs', 'bfs'],
    sheets: ['Blind 75', 'NeetCode 150'],
  },

  // Dynamic Programming
  {
    id: 'climbing-stairs',
    title: '70. Climbing Stairs',
    slug: 'climbing-stairs',
    url: 'https://leetcode.com/problems/climbing-stairs/',
    difficulty: 'Easy',
    topics: ['Dynamic Programming'],
    patterns: ['dp'],
    sheets: ['Blind 75', 'NeetCode 150'],
  },
  {
    id: 'house-robber',
    title: '198. House Robber',
    slug: 'house-robber',
    url: 'https://leetcode.com/problems/house-robber/',
    difficulty: 'Medium',
    topics: ['Dynamic Programming'],
    patterns: ['dp'],
    sheets: ['Blind 75', 'NeetCode 150'],
  },
  {
    id: 'house-robber-ii',
    title: '213. House Robber II',
    slug: 'house-robber-ii',
    url: 'https://leetcode.com/problems/house-robber-ii/',
    difficulty: 'Medium',
    topics: ['Dynamic Programming'],
    patterns: ['dp'],
    sheets: ['Blind 75', 'NeetCode 150'],
  },
  {
    id: 'coin-change',
    title: '322. Coin Change',
    slug: 'coin-change',
    url: 'https://leetcode.com/problems/coin-change/',
    difficulty: 'Medium',
    topics: ['Dynamic Programming'],
    patterns: ['dp'],
    sheets: ['Blind 75', 'NeetCode 150', 'Striver SDE'],
  },
  {
    id: 'longest-increasing-subsequence',
    title: '300. Longest Increasing Subsequence',
    slug: 'longest-increasing-subsequence',
    url: 'https://leetcode.com/problems/longest-increasing-subsequence/',
    difficulty: 'Medium',
    topics: ['Dynamic Programming', 'Binary Search'],
    patterns: ['dp', 'binary_search'],
    sheets: ['Blind 75', 'NeetCode 150', 'Striver SDE'],
  },
  {
    id: 'unique-paths',
    title: '62. Unique Paths',
    slug: 'unique-paths',
    url: 'https://leetcode.com/problems/unique-paths/',
    difficulty: 'Medium',
    topics: ['Dynamic Programming'],
    patterns: ['dp'],
    sheets: ['Blind 75', 'NeetCode 150', 'Striver SDE'],
  },
  {
    id: 'edit-distance',
    title: '72. Edit Distance',
    slug: 'edit-distance',
    url: 'https://leetcode.com/problems/edit-distance/',
    difficulty: 'Medium',
    topics: ['Dynamic Programming', 'Strings'],
    patterns: ['dp'],
    sheets: ['NeetCode 150', 'Striver SDE'],
  },

  // Greedy
  {
    id: 'maximum-subarray',
    title: '53. Maximum Subarray',
    slug: 'maximum-subarray',
    url: 'https://leetcode.com/problems/maximum-subarray/',
    difficulty: 'Medium',
    topics: ['Arrays', 'Greedy', 'Dynamic Programming'],
    patterns: ['greedy', 'dp'],
    sheets: ['Blind 75', 'NeetCode 150', 'Striver SDE'],
  },
  {
    id: 'jump-game',
    title: '55. Jump Game',
    slug: 'jump-game',
    url: 'https://leetcode.com/problems/jump-game/',
    difficulty: 'Medium',
    topics: ['Greedy', 'Dynamic Programming', 'Arrays'],
    patterns: ['greedy'],
    sheets: ['Blind 75', 'NeetCode 150'],
  },
  {
    id: 'merge-intervals',
    title: '56. Merge Intervals',
    slug: 'merge-intervals',
    url: 'https://leetcode.com/problems/merge-intervals/',
    difficulty: 'Medium',
    topics: ['Arrays', 'Greedy'],
    patterns: ['intervals', 'greedy'],
    sheets: ['Blind 75', 'NeetCode 150', 'Striver SDE'],
  },

  // Heap
  {
    id: 'kth-largest-element-in-an-array',
    title: '215. Kth Largest Element in an Array',
    slug: 'kth-largest-element-in-an-array',
    url: 'https://leetcode.com/problems/kth-largest-element-in-an-array/',
    difficulty: 'Medium',
    topics: ['Heap', 'Arrays'],
    patterns: ['heap'],
    sheets: ['NeetCode 150', 'Striver SDE'],
  },
  {
    id: 'find-median-from-data-stream',
    title: '295. Find Median from Data Stream',
    slug: 'find-median-from-data-stream',
    url: 'https://leetcode.com/problems/find-median-from-data-stream/',
    difficulty: 'Hard',
    topics: ['Heap'],
    patterns: ['heap'],
    sheets: ['Blind 75', 'NeetCode 150', 'Striver SDE'],
  },

  // Backtracking
  {
    id: 'subsets',
    title: '78. Subsets',
    slug: 'subsets',
    url: 'https://leetcode.com/problems/subsets/',
    difficulty: 'Medium',
    topics: ['Backtracking', 'Arrays'],
    patterns: ['backtracking'],
    sheets: ['NeetCode 150', 'Striver SDE'],
  },
  {
    id: 'combination-sum',
    title: '39. Combination Sum',
    slug: 'combination-sum',
    url: 'https://leetcode.com/problems/combination-sum/',
    difficulty: 'Medium',
    topics: ['Backtracking', 'Arrays'],
    patterns: ['backtracking'],
    sheets: ['Blind 75', 'NeetCode 150', 'Striver SDE'],
  },
  {
    id: 'permutations',
    title: '46. Permutations',
    slug: 'permutations',
    url: 'https://leetcode.com/problems/permutations/',
    difficulty: 'Medium',
    topics: ['Backtracking', 'Arrays'],
    patterns: ['backtracking'],
    sheets: ['NeetCode 150', 'Striver SDE'],
  },
];

export const SHEET_TOPICS: string[] = Array.from(
  new Set(SHEET_PROBLEMS.flatMap((problem) => problem.topics)),
).sort();

export function normalizeProblemSlug(titleOrUrl: string): string {
  const urlMatch = titleOrUrl.match(/leetcode\.com\/problems\/([^/?#]+)/i);
  if (urlMatch?.[1]) {
    return urlMatch[1].toLowerCase().replace(/\/+$/, '');
  }
  return titleOrUrl
    .replace(/^\d+\.\s*/, '')
    .replace(/\s*\(retry\)\s*/i, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function getAcSlugsFromAttempts(attempts: Attempt[]): Set<string> {
  const slugs = new Set<string>();
  for (const attempt of attempts) {
    if (attempt.verdict !== 'AC') continue;
    slugs.add(normalizeProblemSlug(attempt.problem.url));
    slugs.add(normalizeProblemSlug(attempt.problem.title));
  }
  return slugs;
}

export function getWeakTopicsFromAttempts(attempts: Attempt[]): Set<string> {
  const weak = new Set<string>();
  for (const attempt of attempts) {
    if (attempt.verdict === 'AC') continue;
    for (const topic of attempt.problem.topics) {
      weak.add(topic);
    }
  }
  return weak;
}

export function getWeakestTopic(
  attempts: Attempt[],
): { topic: string; masteryScore: number } | null {
  const mastery = computeTopicMastery(attempts);
  if (mastery.length === 0) return null;
  const sorted = [...mastery].sort((a, b) => a.masteryScore - b.masteryScore);
  return { topic: sorted[0].topic, masteryScore: sorted[0].masteryScore };
}

export interface SimilarMatchOptions {
  topics: string[];
  pattern?: string;
  excludeSlug?: string;
  attempts?: Attempt[];
  completedIds?: string[];
  limit?: number;
}

export function findSimilarProblems({
  topics,
  pattern,
  excludeSlug,
  attempts = [],
  completedIds = [],
  limit = 3,
}: SimilarMatchOptions): SheetProblem[] {
  const topicSet = new Set(topics.map((t) => t.toLowerCase()));
  const normalizedPattern = (pattern || '').toLowerCase();
  const excluded = excludeSlug ? normalizeProblemSlug(excludeSlug) : '';
  const acSlugs = getAcSlugsFromAttempts(attempts);
  const completedSet = new Set(completedIds);
  const weakTopics = getWeakTopicsFromAttempts(attempts);

  const scored = SHEET_PROBLEMS.filter((problem) => problem.slug !== excluded)
    .map((problem) => {
      let score = 0;

      for (const topic of problem.topics) {
        if (topicSet.has(topic.toLowerCase())) score += 3;
        if (weakTopics.has(topic)) score += 1;
      }

      if (
        normalizedPattern &&
        problem.patterns.some((p) => p.toLowerCase() === normalizedPattern)
      ) {
        score += 4;
      }

      const isPracticed =
        completedSet.has(problem.id) || acSlugs.has(problem.slug);
      if (!isPracticed && score > 0) {
        score += 2;
      }

      return { problem, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map((entry) => entry.problem);
}
