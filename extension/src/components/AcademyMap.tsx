import type { Attempt } from '../types/attempt';
import { computeTopicMastery } from '../storage/attemptsStorage';

interface AcademyLocation {
  id: string;
  name: string;
  subtitle: string;
  topicFilter: string;
  matchTopics: string[];
}

const ACADEMY_LOCATIONS: AcademyLocation[] = [
  {
    id: 'foundation',
    name: 'The Foundation Hall',
    subtitle: 'Arrays, Strings & Hash Maps',
    topicFilter: 'Arrays',
    matchTopics: ['Arrays', 'Strings', 'Hash Map'],
  },
  {
    id: 'corridor',
    name: 'Corridor of Connections',
    subtitle: 'Linked Lists & Pointers',
    topicFilter: 'Linked List',
    matchTopics: ['Linked List', 'Two Pointers'],
  },
  {
    id: 'chamber',
    name: 'The Chamber of Order',
    subtitle: 'Stacks & Queues',
    topicFilter: 'Stack',
    matchTopics: ['Stack', 'Queue'],
  },
  {
    id: 'forest',
    name: 'The Enchanted Forest',
    subtitle: 'Trees & Recursion',
    topicFilter: 'Trees',
    matchTopics: ['Trees', 'Tree', 'Binary Tree', 'Recursion'],
  },
  {
    id: 'observatory',
    name: 'The Observatory',
    subtitle: 'Graphs, BFS & DFS',
    topicFilter: 'Graphs',
    matchTopics: ['Graphs', 'Graph', 'BFS', 'DFS'],
  },
  {
    id: 'library',
    name: 'The Grand Library',
    subtitle: 'Dynamic Programming',
    topicFilter: 'Dynamic Programming',
    matchTopics: ['Dynamic Programming', 'DP'],
  },
  {
    id: 'grounds',
    name: 'The Training Grounds',
    subtitle: 'Sorting & Binary Search',
    topicFilter: 'Binary Search',
    matchTopics: ['Binary Search', 'Sorting'],
  },
];

interface AcademyMapProps {
  attempts: Attempt[];
  onSelectTopic: (topic: string) => void;
}

export default function AcademyMap({ attempts, onSelectTopic }: AcademyMapProps) {
  const mastery = computeTopicMastery(attempts);

  return (
    <section
      id="academy-map"
      className="academy-map-section"
      aria-label="Interactive Academy Map"
    >
      <div className="academy-map-header">
        <h2 className="academy-map-title">The Academy Map</h2>
        <span className="academy-map-sub">
          Select any hall to explore its quests
        </span>
      </div>

      <div className="academy-map-grid">
        {ACADEMY_LOCATIONS.map((loc) => {
          const matching = mastery.filter((m) =>
            loc.matchTopics.some(
              (t) => t.toLowerCase() === m.topic.toLowerCase(),
            ),
          );
          const totalAttempts = matching.reduce((sum, m) => sum + m.attempts, 0);
          const avgMastery = matching.length
            ? Math.round(
                matching.reduce((sum, m) => sum + m.masteryScore, 0) /
                  matching.length,
              )
            : 0;

          return (
            <button
              key={loc.id}
              type="button"
              className="academy-location"
              onClick={() => onSelectTopic(loc.topicFilter)}
            >
              <div className="academy-loc-top">
                <span className="academy-loc-name">{loc.name}</span>
                <span className="academy-loc-badge">
                  {totalAttempts > 0 ? `${avgMastery}%` : 'NEW'}
                </span>
              </div>
              <span className="academy-loc-topic">{loc.subtitle}</span>
              <div className="academy-loc-bar" aria-hidden="true">
                <div
                  className="academy-loc-fill"
                  style={{ width: `${totalAttempts > 0 ? avgMastery : 0}%` }}
                />
              </div>
              <span className="academy-loc-topic" style={{ opacity: 0.78 }}>
                {totalAttempts > 0
                  ? `${totalAttempts} attempt${totalAttempts === 1 ? '' : 's'} logged`
                  : 'No quests logged yet'}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
