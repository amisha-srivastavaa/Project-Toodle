import type { Attempt } from '../types/attempt';
import { computeTopicMastery } from './attemptsStorage';

export interface LearningInsightRecommendation {
  topic: string;
  reason: string;
}

export interface LearningProfile {
  hasSufficientHistory: boolean;
  strongTopics: string[];
  topicsToRevisit: string[];
  avgHintLevel: number;
  hintRelianceLabel: 'low' | 'moderate' | 'high' | 'insufficient_data';
  recommendations: LearningInsightRecommendation[];
}

const MIN_TOPIC_ATTEMPTS = 2;

export function buildLearningProfile(attempts: Attempt[]): LearningProfile {
  const valid = Array.isArray(attempts)
    ? attempts.filter(
        (a): a is Attempt =>
          Boolean(a && typeof a === 'object' && a.problem && Array.isArray(a.problem.topics)),
      )
    : [];

  if (valid.length < MIN_TOPIC_ATTEMPTS) {
    return {
      hasSufficientHistory: false,
      strongTopics: [],
      topicsToRevisit: [],
      avgHintLevel: valid.length
        ? Number((valid.reduce((s, a) => s + (a.hintLevelReached || 1), 0) / valid.length).toFixed(2))
        : 0,
      hintRelianceLabel: 'insufficient_data',
      recommendations: [],
    };
  }

  const avgHintLevel = Number(
    (valid.reduce((s, a) => s + (a.hintLevelReached || 1), 0) / valid.length).toFixed(2),
  );
  const hintRelianceLabel: LearningProfile['hintRelianceLabel'] =
    avgHintLevel <= 1.5 ? 'low' : avgHintLevel <= 2.5 ? 'moderate' : 'high';

  const mastery = computeTopicMastery(valid);
  const strongTopics = mastery
    .filter((m) => m.attempts >= MIN_TOPIC_ATTEMPTS && m.masteryScore >= 75)
    .map((m) => m.topic);

  const topicsToRevisit = mastery
    .filter((m) => m.attempts >= MIN_TOPIC_ATTEMPTS && m.masteryScore < 60)
    .map((m) => m.topic);

  const recommendations: LearningInsightRecommendation[] = [];
  for (const m of mastery) {
    if (m.attempts < MIN_TOPIC_ATTEMPTS) continue;
    if (m.masteryScore < 60) {
      recommendations.push({
        topic: m.topic,
        reason: `${m.acRate}% AC across ${m.attempts} attempts (avg hint L${m.avgHintLevel}).`,
      });
    }
  }

  return {
    hasSufficientHistory: true,
    strongTopics,
    topicsToRevisit,
    avgHintLevel,
    hintRelianceLabel,
    recommendations: recommendations.slice(0, 3),
  };
}
