import type { Attempt } from '../types/attempt';

function daysAgoIso(daysAgo: number, hour = 14): string {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hour, 15, 0, 0);
  return date.toISOString();
}

function daysFromNowIso(daysFromNow: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  date.setHours(9, 0, 0, 0);
  return date.toISOString();
}

export function createMockAttempts(): Attempt[] {
  return [
    {
      id: 'mock-attempt-01',
      timestamp: daysAgoIso(24, 19),
      isMock: true,
      problem: {
        title: '1. Two Sum',
        url: 'https://leetcode.com/problems/two-sum/',
        platform: 'LeetCode',
        topics: ['Arrays', 'Hash Map'],
        difficulty: 'Easy',
      },
      verdict: 'TLE',
      approachClassified: 'brute_force',
      hintLevelReached: 4,
      mistakeSummary:
        'Used nested loops checking every pair in O(n^2) time instead of indexing complements in a hash map.',
      flashcard: {
        id: 'mock-fc-01',
        front: 'When should you trade O(n) space with a Hash Map to eliminate a nested loop?',
        back: 'Whenever the inner loop searches for a known complement or previous occurrence (e.g., target - nums[i]). Storing seen values cuts lookup from O(n) to O(1) average.',
        topic: 'Hash Map',
        intervalDays: 1,
        nextReview: daysFromNowIso(-1),
      },
    },
    {
      id: 'mock-attempt-02',
      timestamp: daysAgoIso(22, 11),
      isMock: true,
      problem: {
        title: '121. Best Time to Buy and Sell Stock',
        url: 'https://leetcode.com/problems/best-time-to-buy-and-sell-stock/',
        platform: 'LeetCode',
        topics: ['Arrays', 'Greedy'],
        difficulty: 'Easy',
      },
      verdict: 'WA',
      approachClassified: 'greedy',
      hintLevelReached: 3,
      mistakeSummary:
        'Updated maxProfit before checking if the current price was lower than minPrice, causing negative edge-case confusion.',
    },
    {
      id: 'mock-attempt-03',
      timestamp: daysAgoIso(20, 16),
      isMock: true,
      problem: {
        title: '20. Valid Parentheses',
        url: 'https://leetcode.com/problems/valid-parentheses/',
        platform: 'LeetCode',
        topics: ['Stack', 'Strings'],
        difficulty: 'Easy',
      },
      verdict: 'RE',
      approachClassified: 'stack',
      hintLevelReached: 3,
      mistakeSummary:
        'Called stack.pop() on an empty stack when input started with a closing bracket like ")(" .',
      flashcard: {
        id: 'mock-fc-03',
        front: 'What two boundary checks are essential in a stack bracket-matching algorithm?',
        back: '1) Check that the stack is non-empty before popping/peeking on a closing bracket. 2) After processing the whole string, verify the stack is empty (no unmatched openers).',
        topic: 'Stack',
        intervalDays: 2,
        nextReview: daysFromNowIso(0),
      },
    },
    {
      id: 'mock-attempt-04',
      timestamp: daysAgoIso(18, 18),
      isMock: true,
      problem: {
        title: '15. 3Sum',
        url: 'https://leetcode.com/problems/3sum/',
        platform: 'LeetCode',
        topics: ['Two Pointers', 'Arrays'],
        difficulty: 'Medium',
      },
      verdict: 'WA',
      approachClassified: 'two_pointers',
      hintLevelReached: 3,
      mistakeSummary:
        'Skipped duplicate outer indices only, forgetting to advance left/right pointers past duplicate values after recording a triplet.',
      flashcard: {
        id: 'mock-fc-04',
        front: 'How do you avoid duplicate triplets in sorted 3Sum with two pointers?',
        back: 'Skip duplicate values for the outer index i (if i > 0 and nums[i] === nums[i-1]), AND after pushing a valid triplet, advance left while nums[left] equals the previous left and decrement right while nums[right] equals the previous right.',
        topic: 'Two Pointers',
        intervalDays: 1,
        nextReview: daysFromNowIso(-2),
      },
    },
    {
      id: 'mock-attempt-05',
      timestamp: daysAgoIso(15, 20),
      isMock: true,
      problem: {
        title: '3. Longest Substring Without Repeating Characters',
        url: 'https://leetcode.com/problems/longest-substring-without-repeating-characters/',
        platform: 'LeetCode',
        topics: ['Sliding Window', 'Hash Map', 'Strings'],
        difficulty: 'Medium',
      },
      verdict: 'WA',
      approachClassified: 'sliding_window',
      hintLevelReached: 2,
      mistakeSummary:
        'Moved left pointer directly to lastSeen[ch] + 1 without taking max(left, lastSeen[ch] + 1), allowing the window left edge to jump backward.',
      flashcard: {
        id: 'mock-fc-05',
        front: 'In sliding window with a last-seen index map, why must you do left = Math.max(left, map[ch] + 1)?',
        back: 'Because a repeated character might have been seen BEFORE the current window start. Without Math.max, left would move backward and re-introduce previously excluded duplicates.',
        topic: 'Sliding Window',
        intervalDays: 3,
        nextReview: daysFromNowIso(0),
      },
    },
    {
      id: 'mock-attempt-06',
      timestamp: daysAgoIso(13, 15),
      isMock: true,
      problem: {
        title: '33. Search in Rotated Sorted Array',
        url: 'https://leetcode.com/problems/search-in-rotated-sorted-array/',
        platform: 'LeetCode',
        topics: ['Binary Search', 'Arrays'],
        difficulty: 'Medium',
      },
      verdict: 'TLE',
      approachClassified: 'binary_search',
      hintLevelReached: 2,
      mistakeSummary:
        'Used strict < instead of <= when comparing nums[left] <= nums[mid], causing an infinite loop when left === mid.',
      flashcard: {
        id: 'mock-fc-06',
        front: 'When checking which half is sorted in Rotated Binary Search, why is it nums[left] <= nums[mid]?',
        back: 'When the search range narrows to 2 elements, mid equals left (floor division). Using <= ensures the left half is treated as sorted so pointers always advance and terminate.',
        topic: 'Binary Search',
        intervalDays: 4,
        nextReview: daysFromNowIso(2),
      },
    },
    {
      id: 'mock-attempt-07',
      timestamp: daysAgoIso(11, 10),
      isMock: true,
      problem: {
        title: '198. House Robber',
        url: 'https://leetcode.com/problems/house-robber/',
        platform: 'LeetCode',
        topics: ['Dynamic Programming'],
        difficulty: 'Medium',
      },
      verdict: 'WA',
      approachClassified: 'dp',
      hintLevelReached: 3,
      mistakeSummary:
        'Only summed even vs odd indices greedily instead of solving recurrence dp[i] = max(dp[i-1], dp[i-2] + nums[i]).',
      flashcard: {
        id: 'mock-fc-07',
        front: 'Why does picking either all even or all odd indices fail for House Robber?',
        back: 'An optimal solution can skip two consecutive houses (e.g., [2, 1, 1, 2] -> pick 0 and 3 for total 4). Use DP: dp[i] = max(dp[i-1], dp[i-2] + nums[i]).',
        topic: 'Dynamic Programming',
        intervalDays: 1,
        nextReview: daysFromNowIso(-1),
      },
    },
    {
      id: 'mock-attempt-08',
      timestamp: daysAgoIso(9, 17),
      isMock: true,
      problem: {
        title: '200. Number of Islands',
        url: 'https://leetcode.com/problems/number-of-islands/',
        platform: 'LeetCode',
        topics: ['Graphs', 'DFS/BFS'],
        difficulty: 'Medium',
      },
      verdict: 'RE',
      approachClassified: 'dfs',
      hintLevelReached: 2,
      mistakeSummary:
        'Checked grid[r][c] === "1" before bounds checking r and c, throwing out-of-bounds access on border cells.',
    },
    {
      id: 'mock-attempt-09',
      timestamp: daysAgoIso(7, 19),
      isMock: true,
      problem: {
        title: '322. Coin Change',
        url: 'https://leetcode.com/problems/coin-change/',
        platform: 'LeetCode',
        topics: ['Dynamic Programming'],
        difficulty: 'Medium',
      },
      verdict: 'TLE',
      approachClassified: 'brute_force',
      hintLevelReached: 3,
      mistakeSummary:
        'Recursive search recomputed overlapping sub-amounts exponentially without memoization or bottom-up DP table.',
    },
    {
      id: 'mock-attempt-10',
      timestamp: daysAgoIso(6, 13),
      isMock: true,
      problem: {
        title: '11. Container With Most Water',
        url: 'https://leetcode.com/problems/container-with-most-water/',
        platform: 'LeetCode',
        topics: ['Two Pointers', 'Greedy'],
        difficulty: 'Medium',
      },
      verdict: 'AC',
      approachClassified: 'two_pointers',
      hintLevelReached: 2,
      mistakeSummary:
        'Clean solution moving the shorter wall inward at each step to preserve potential taller boundaries.',
    },
    {
      id: 'mock-attempt-11',
      timestamp: daysAgoIso(4, 16),
      isMock: true,
      problem: {
        title: '207. Course Schedule',
        url: 'https://leetcode.com/problems/course-schedule/',
        platform: 'LeetCode',
        topics: ['Graphs', 'DFS/BFS'],
        difficulty: 'Medium',
      },
      verdict: 'AC',
      approachClassified: 'topological_sort',
      hintLevelReached: 2,
      mistakeSummary:
        'Solved with Kahn’s BFS algorithm tracking in-degrees and verifying processed count equals numCourses.',
      flashcard: {
        id: 'mock-fc-11',
        front: 'How does Kahn’s algorithm detect a cycle in a directed graph?',
        back: 'Initialize a queue with all nodes of in-degree 0. Repeatedly pop, decrement neighbors’ in-degrees, and push any that hit 0. A cycle exists iff the number of popped nodes is less than total nodes.',
        topic: 'Graphs',
        intervalDays: 5,
        nextReview: daysFromNowIso(4),
      },
    },
    {
      id: 'mock-attempt-12',
      timestamp: daysAgoIso(3, 14),
      isMock: true,
      problem: {
        title: '76. Minimum Window Substring',
        url: 'https://leetcode.com/problems/minimum-window-substring/',
        platform: 'LeetCode',
        topics: ['Sliding Window', 'Hash Map', 'Strings'],
        difficulty: 'Hard',
      },
      verdict: 'AC',
      approachClassified: 'sliding_window',
      hintLevelReached: 2,
      mistakeSummary:
        'Initially off-by-one on formed counter decrement, fixed by checking strict < after decrementing window count.',
    },
    {
      id: 'mock-attempt-13',
      timestamp: daysAgoIso(2, 11),
      isMock: true,
      problem: {
        title: '704. Binary Search',
        url: 'https://leetcode.com/problems/binary-search/',
        platform: 'LeetCode',
        topics: ['Binary Search', 'Arrays'],
        difficulty: 'Easy',
      },
      verdict: 'AC',
      approachClassified: 'binary_search',
      hintLevelReached: 1,
      mistakeSummary:
        'Solved independently on first submission using overflow-safe mid = left + Math.floor((right - left) / 2).',
    },
    {
      id: 'mock-attempt-14',
      timestamp: daysAgoIso(1, 20),
      isMock: true,
      problem: {
        title: '155. Min Stack',
        url: 'https://leetcode.com/problems/min-stack/',
        platform: 'LeetCode',
        topics: ['Stack'],
        difficulty: 'Medium',
      },
      verdict: 'AC',
      approachClassified: 'stack',
      hintLevelReached: 1,
      mistakeSummary:
        'Maintained paired (value, runningMin) entries for O(1) push, pop, top, and getMin with no hints needed.',
      flashcard: {
        id: 'mock-fc-14',
        front: 'What is the cleanest way to support getMin() in O(1) time on a stack?',
        back: 'Store a running minimum alongside each pushed element (or maintain an auxiliary min-stack that pushes whenever value <= currentMin and pops when popping that equal value).',
        topic: 'Stack',
        intervalDays: 6,
        nextReview: daysFromNowIso(6),
      },
    },
    {
      id: 'mock-attempt-15',
      timestamp: daysAgoIso(0, 10),
      isMock: true,
      problem: {
        title: '1. Two Sum (Retry)',
        url: 'https://leetcode.com/problems/two-sum/',
        platform: 'LeetCode',
        topics: ['Arrays', 'Hash Map'],
        difficulty: 'Easy',
      },
      verdict: 'AC',
      approachClassified: 'hash_map',
      hintLevelReached: 1,
      mistakeSummary:
        'Re-solved cleanly in single O(n) pass using complement lookup in a Map.',
    },
  ];
}
