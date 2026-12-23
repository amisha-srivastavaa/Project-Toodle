export type Verdict = 'WA' | 'TLE' | 'RE' | 'AC';

export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export type ReviewRating = 'Again' | 'Good' | 'Easy';

export interface ProblemInfo {
  title: string;
  url: string;
  platform: string;
  topics: string[];
  difficulty: Difficulty;
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  topic: string;
  intervalDays: number;
  nextReview: string; // ISO date/time string
}

export interface Attempt {
  id: string;
  timestamp: string; // ISO string
  problem: ProblemInfo;
  verdict: Verdict;
  approachClassified: string;
  hintLevelReached: 1 | 2 | 3 | 4;
  mistakeSummary: string;
  flashcard?: Flashcard;
  isMock?: boolean;
}

export interface TopicMasteryPoint {
  topic: string;
  masteryScore: number; // 0 - 100
  attempts: number;
  acRate: number; // 0 - 100
  avgHintLevel: number;
}

export interface VerdictBreakdownPoint {
  verdict: Verdict;
  label: string;
  count: number;
  percentage: number;
  color: string;
}

export interface IndependencePoint {
  dateLabel: string;
  dateKey: string;
  avgHintLevel: number;
  attempts: number;
}
