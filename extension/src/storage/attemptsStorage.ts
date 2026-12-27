import type {
  Attempt,
  IndependencePoint,
  ReviewRating,
  TopicMasteryPoint,
  Verdict,
  VerdictBreakdownPoint,
} from '../types/attempt';
import { createMockAttempts } from './mockData';

export const ATTEMPTS_STORAGE_KEY = 'toodle_attempts';
export const MOCK_SEEDED_KEY = 'toodle_mock_seeded';

function hasChromeStorage(): boolean {
  return Boolean(globalThis.chrome?.storage?.local);
}

async function readStorageKey<T>(key: string): Promise<T | null> {
  if (hasChromeStorage()) {
    return new Promise((resolve) => {
      globalThis.chrome!.storage!.local.get([key], (result) => {
        const value = result[key];
        resolve(value === undefined ? null : (value as T));
      });
    });
  }

  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function writeStorageKey(key: string, value: unknown): Promise<void> {
  if (hasChromeStorage()) {
    return new Promise((resolve) => {
      globalThis.chrome!.storage!.local.set({ [key]: value }, () => {
        resolve();
      });
    });
  }

  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors in fallback mode
  }
}

export async function getAttempts(): Promise<Attempt[]> {
  const saved = await readStorageKey<Attempt[]>(ATTEMPTS_STORAGE_KEY);
  if (!Array.isArray(saved)) return [];
  return saved;
}

export async function saveAttempts(attempts: Attempt[]): Promise<void> {
  await writeStorageKey(ATTEMPTS_STORAGE_KEY, attempts);
}

export async function addAttempt(attempt: Attempt): Promise<Attempt[]> {
  const current = await getAttempts();
  const next = [attempt, ...current];
  await saveAttempts(next);
  return next;
}

export async function seedMockData(): Promise<Attempt[]> {
  const existing = await getAttempts();
  const realAttempts = existing.filter((a) => !a.isMock);
  const seeded = [...createMockAttempts(), ...realAttempts];
  await saveAttempts(seeded);
  await writeStorageKey(MOCK_SEEDED_KEY, true);
  return seeded;
}

export async function seedMockDataIfEmpty(): Promise<{
  attempts: Attempt[];
  didSeed: boolean;
}> {
  const existing = await getAttempts();
  if (existing.length > 0) {
    return { attempts: existing, didSeed: false };
  }

  const wasPreviouslyCleared = await readStorageKey<boolean>(MOCK_SEEDED_KEY);
  if (wasPreviouslyCleared === false) {
    return { attempts: [], didSeed: false };
  }

  const mockAttempts = createMockAttempts();
  await saveAttempts(mockAttempts);
  await writeStorageKey(MOCK_SEEDED_KEY, true);
  return { attempts: mockAttempts, didSeed: true };
}

export async function clearMockData(): Promise<Attempt[]> {
  const existing = await getAttempts();
  const remaining = existing.filter((a) => !a.isMock);
  await saveAttempts(remaining);
  await writeStorageKey(MOCK_SEEDED_KEY, false);
  return remaining;
}

export async function clearAllAttempts(): Promise<Attempt[]> {
  await saveAttempts([]);
  await writeStorageKey(MOCK_SEEDED_KEY, false);
  return [];
}

export function getNextIntervalDays(
  currentInterval: number,
  rating: ReviewRating,
): number {
  const safeInterval = Math.max(1, currentInterval || 1);
  if (rating === 'Again') return 1;
  if (rating === 'Good') return Math.max(2, Math.round(safeInterval * 2));
  // Easy
  return Math.max(4, Math.round(safeInterval * 3));
}

export async function updateFlashcardReview(
  attemptId: string,
  rating: ReviewRating,
): Promise<Attempt[]> {
  const attempts = await getAttempts();
  const next = attempts.map((attempt) => {
    if (attempt.id !== attemptId || !attempt.flashcard) return attempt;

    const newInterval = getNextIntervalDays(attempt.flashcard.intervalDays, rating);
    const nextDate = new Date();
    nextDate.setDate(nextDate.getDate() + newInterval);
    nextDate.setHours(9, 0, 0, 0);

    return {
      ...attempt,
      flashcard: {
        ...attempt.flashcard,
        intervalDays: newInterval,
        nextReview: nextDate.toISOString(),
      },
    };
  });

  await saveAttempts(next);
  return next;
}

export function subscribeToAttemptChanges(
  onChange: (attempts: Attempt[]) => void,
): () => void {
  if (hasChromeStorage() && globalThis.chrome?.storage?.onChanged) {
    const listener = (
      changes: Record<string, { newValue?: unknown }>,
      areaName: string,
    ) => {
      if (areaName !== 'local') return;
      if (ATTEMPTS_STORAGE_KEY in changes) {
        const nextVal = changes[ATTEMPTS_STORAGE_KEY].newValue;
        onChange(Array.isArray(nextVal) ? (nextVal as Attempt[]) : []);
      }
    };
    globalThis.chrome.storage.onChanged.addListener(listener);
    return () => {
      globalThis.chrome?.storage?.onChanged.removeListener(listener);
    };
  }

  const storageListener = (event: StorageEvent) => {
    if (event.key !== ATTEMPTS_STORAGE_KEY) return;
    try {
      const parsed = event.newValue ? JSON.parse(event.newValue) : [];
      onChange(Array.isArray(parsed) ? (parsed as Attempt[]) : []);
    } catch {
      onChange([]);
    }
  };
  window.addEventListener('storage', storageListener);
  return () => window.removeEventListener('storage', storageListener);
}

// ============================================================
// ANALYTICS & DERIVED METRICS
// ============================================================

const VERDICT_META: Record<Verdict, { label: string; color: string }> = {
  AC: { label: 'Accepted (AC)', color: '#10b981' },
  WA: { label: 'Wrong Answer (WA)', color: '#e11d48' },
  TLE: { label: 'Time Limit (TLE)', color: '#d97706' },
  RE: { label: 'Runtime Error (RE)', color: '#7c3aed' },
};

const OPTIMAL_APPROACH_BONUS = new Set([
  'hash_map',
  'two_pointers',
  'sliding_window',
  'binary_search',
  'dp',
  'topological_sort',
  'stack',
  'greedy',
  'dfs',
  'bfs',
]);

export function computeTopicMastery(attempts: Attempt[]): TopicMasteryPoint[] {
  const buckets = new Map<
    string,
    { attempts: number; acCount: number; hintSum: number; scoreSum: number }
  >();

  for (const attempt of attempts) {
    const verdictPoints =
      attempt.verdict === 'AC'
        ? 65
        : attempt.verdict === 'WA'
          ? 28
          : attempt.verdict === 'TLE'
            ? 24
            : 20;

    const independencePoints = (4 - attempt.hintLevelReached) * 8; // 0..24
    const approachBonus = OPTIMAL_APPROACH_BONUS.has(
      attempt.approachClassified.toLowerCase(),
    )
      ? 11
      : attempt.approachClassified.toLowerCase() === 'brute_force'
        ? -6
        : 4;

    const attemptScore = Math.max(
      10,
      Math.min(100, verdictPoints + independencePoints + approachBonus),
    );

    const topics =
      attempt.problem.topics.length > 0 ? attempt.problem.topics : ['General'];

    for (const topic of topics) {
      const current = buckets.get(topic) || {
        attempts: 0,
        acCount: 0,
        hintSum: 0,
        scoreSum: 0,
      };
      current.attempts += 1;
      if (attempt.verdict === 'AC') current.acCount += 1;
      current.hintSum += attempt.hintLevelReached;
      current.scoreSum += attemptScore;
      buckets.set(topic, current);
    }
  }

  return Array.from(buckets.entries())
    .map(([topic, data]) => ({
      topic,
      masteryScore: Math.round(data.scoreSum / data.attempts),
      attempts: data.attempts,
      acRate: Math.round((data.acCount / data.attempts) * 100),
      avgHintLevel: Number((data.hintSum / data.attempts).toFixed(2)),
    }))
    .sort((a, b) => b.masteryScore - a.masteryScore);
}

export function computeVerdictBreakdown(
  attempts: Attempt[],
): VerdictBreakdownPoint[] {
  const counts: Record<Verdict, number> = {
    AC: 0,
    WA: 0,
    TLE: 0,
    RE: 0,
  };

  for (const attempt of attempts) {
    counts[attempt.verdict] = (counts[attempt.verdict] || 0) + 1;
  }

  const total = attempts.length || 1;
  const order: Verdict[] = ['AC', 'WA', 'TLE', 'RE'];

  return order.map((verdict) => ({
    verdict,
    label: VERDICT_META[verdict].label,
    count: counts[verdict],
    percentage: attempts.length
      ? Math.round((counts[verdict] / total) * 100)
      : 0,
    color: VERDICT_META[verdict].color,
  }));
}

export function computeIndependenceTrend(
  attempts: Attempt[],
): IndependencePoint[] {
  const byDate = new Map<string, { sum: number; count: number; ts: number }>();

  for (const attempt of attempts) {
    const date = new Date(attempt.timestamp);
    if (Number.isNaN(date.getTime())) continue;
    const key = date.toISOString().slice(0, 10);
    const existing = byDate.get(key) || { sum: 0, count: 0, ts: date.getTime() };
    existing.sum += attempt.hintLevelReached;
    existing.count += 1;
    byDate.set(key, existing);
  }

  return Array.from(byDate.entries())
    .sort((a, b) => a[1].ts - b[1].ts)
    .map(([dateKey, data]) => {
      const date = new Date(`${dateKey}T12:00:00`);
      const dateLabel = date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      });
      return {
        dateKey,
        dateLabel,
        avgHintLevel: Number((data.sum / data.count).toFixed(2)),
        attempts: data.count,
      };
    });
}

export function isFlashcardDueToday(nextReviewIso: string): boolean {
  const reviewDate = new Date(nextReviewIso);
  if (Number.isNaN(reviewDate.getTime())) return true;
  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);
  return reviewDate.getTime() <= endOfToday.getTime();
}

export function formatRelativeDueDate(nextReviewIso: string): string {
  const reviewDate = new Date(nextReviewIso);
  if (Number.isNaN(reviewDate.getTime())) return 'Due now';

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfReview = new Date(
    reviewDate.getFullYear(),
    reviewDate.getMonth(),
    reviewDate.getDate(),
  );
  const diffDays = Math.round(
    (startOfReview.getTime() - startOfToday.getTime()) / (1000 * 60 * 60 * 24),
  );

  if (diffDays < 0) return `Overdue ${Math.abs(diffDays)}d`;
  if (diffDays === 0) return 'Due today';
  if (diffDays === 1) return 'Tomorrow';
  return `In ${diffDays}d`;
}

export function computeActiveStreak(attempts: Attempt[]): number {
  const uniqueDays = new Set<string>();
  for (const attempt of attempts) {
    const date = new Date(attempt.timestamp);
    if (Number.isNaN(date.getTime())) continue;
    uniqueDays.add(
      `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`,
    );
  }
  if (uniqueDays.size === 0) return 0;

  let streak = 0;
  const cursor = new Date();
  cursor.setHours(12, 0, 0, 0);

  const keyFor = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  if (!uniqueDays.has(keyFor(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (uniqueDays.has(keyFor(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export interface HeatmapCell {
  dateKey: string;
  label: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export function computeHeatmapCells(
  attempts: Attempt[],
  weeks = 12,
): HeatmapCell[][] {
  const counts = new Map<string, number>();
  for (const attempt of attempts) {
    const date = new Date(attempt.timestamp);
    if (Number.isNaN(date.getTime())) continue;
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    counts.set(key, (counts.get(key) || 0) + 1);
  }

  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const totalDays = weeks * 7;
  const start = new Date(today);
  start.setDate(today.getDate() - (totalDays - 1));

  const grid: HeatmapCell[][] = [];
  for (let w = 0; w < weeks; w += 1) {
    const col: HeatmapCell[] = [];
    for (let d = 0; d < 7; d += 1) {
      const cellDate = new Date(start);
      cellDate.setDate(start.getDate() + w * 7 + d);
      const dateKey = `${cellDate.getFullYear()}-${String(cellDate.getMonth() + 1).padStart(2, '0')}-${String(cellDate.getDate()).padStart(2, '0')}`;
      const count = counts.get(dateKey) || 0;
      const level: 0 | 1 | 2 | 3 | 4 =
        count === 0 ? 0 : count === 1 ? 1 : count === 2 ? 2 : count === 3 ? 3 : 4;
      const label = cellDate.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      });
      col.push({ dateKey, label, count, level });
    }
    grid.push(col);
  }
  return grid;
}

export interface AchievementItem {
  id: string;
  title: string;
  unlocked: boolean;
}

export interface GamificationSummary {
  xp: number;
  achievements: AchievementItem[];
}

export function computeXpAndAchievements(
  attempts: Attempt[],
  streak: number,
): GamificationSummary {
  const seenIds = new Set<string>();
  let xp = 0;
  let acCount = 0;

  for (const attempt of attempts) {
    if (!attempt?.id || seenIds.has(attempt.id)) continue;
    seenIds.add(attempt.id);
    xp += 10;
    if (attempt.verdict === 'AC') {
      xp += 20;
      acCount += 1;
    }
    if (attempt.hintLevelReached === 1) {
      xp += 5;
    }
  }

  const total = seenIds.size;
  const mastery = computeTopicMastery(Array.from(attempts));
  const hasMasteredPattern = mastery.some(
    (m) => m.attempts >= 2 && m.masteryScore >= 80,
  );

  const achievements: AchievementItem[] = [
    { id: 'first_analysis', title: 'First Analysis', unlocked: total >= 1 },
    { id: 'five_attempts', title: '5 Problems Attempted', unlocked: total >= 5 },
    { id: 'ten_attempts', title: '10 Problems Attempted', unlocked: total >= 10 },
    { id: 'first_ac', title: 'First Accepted', unlocked: acCount >= 1 },
    { id: 'streak_3', title: '3-Day Streak', unlocked: streak >= 3 },
    { id: 'streak_7', title: '7-Day Streak', unlocked: streak >= 7 },
    { id: 'pattern_mastered', title: 'Pattern Mastered', unlocked: hasMasteredPattern },
  ];

  return { xp, achievements };
}
