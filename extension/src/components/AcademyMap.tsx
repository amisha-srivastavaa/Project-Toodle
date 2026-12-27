import { useMemo, useState } from 'react';
import type { Attempt } from '../types/attempt';
import { computeTopicMastery } from '../storage/attemptsStorage';
import { SHEET_PROBLEMS, getAcSlugsFromAttempts } from '../data/dsaSheets';

interface AcademyLocation {
  id: string;
  name: string;
  dsaLabel: string;
  lore: string;
  topicFilter: string;
  matchTopics: string[];
  x: number;
  y: number;
}

const ACADEMY_LOCATIONS: AcademyLocation[] = [
  {
    id: 'foundation',
    name: 'Foundation Hall',
    dsaLabel: 'Arrays & Strings',
    lore: 'The central marble hall where every scholar learns to index memory, traverse sequences, and balance hash tables.',
    topicFilter: 'Arrays',
    matchTopics: ['Arrays', 'Strings', 'Hash Map'],
    x: 420,
    y: 195,
  },
  {
    id: 'corridor',
    name: 'Connection Corridor',
    dsaLabel: 'Linked Lists',
    lore: 'Arched stone bridges spanning the chasm, where each chamber points solely to the next link in the chain.',
    topicFilter: 'Linked List',
    matchTopics: ['Linked List', 'Two Pointers'],
    x: 190,
    y: 145,
  },
  {
    id: 'chamber',
    name: 'Chamber of Order',
    dsaLabel: 'Stacks & Queues',
    lore: 'An ancient clockwork vault governed by strict discipline: last-in, first-out, and ordered waiting lines.',
    topicFilter: 'Stack',
    matchTopics: ['Stack', 'Queue'],
    x: 650,
    y: 135,
  },
  {
    id: 'forest',
    name: 'Enchanted Forest',
    dsaLabel: 'Trees & Recursion',
    lore: 'Whispering woodland of branching paths, where recursive journeys descend to base cases and ascend with wisdom.',
    topicFilter: 'Trees',
    matchTopics: ['Trees', 'Tree', 'Binary Tree', 'Recursion'],
    x: 165,
    y: 315,
  },
  {
    id: 'observatory',
    name: 'Celestial Observatory',
    dsaLabel: 'Graphs',
    lore: 'High beneath the midnight dome, scholars chart constellations of vertices and traverse vast connected networks.',
    topicFilter: 'Graphs',
    matchTopics: ['Graphs', 'Graph', 'BFS', 'DFS'],
    x: 420,
    y: 340,
  },
  {
    id: 'library',
    name: 'Grand Library',
    dsaLabel: 'Dynamic Programming',
    lore: 'Towering shelves of illuminated ledgers where overlapping subproblems are remembered instead of re-computed.',
    topicFilter: 'Dynamic Programming',
    matchTopics: ['Dynamic Programming', 'DP'],
    x: 675,
    y: 310,
  },
  {
    id: 'grounds',
    name: 'Training Grounds',
    dsaLabel: 'Sorting & Searching',
    lore: 'The academy arena where scholars sharpen instincts for order, invariants, and halving the search space.',
    topicFilter: 'Binary Search',
    matchTopics: ['Binary Search', 'Sorting'],
    x: 420,
    y: 78,
  },
];

const PATHS: Array<[string, string]> = [
  ['grounds', 'foundation'],
  ['grounds', 'corridor'],
  ['grounds', 'chamber'],
  ['corridor', 'foundation'],
  ['chamber', 'foundation'],
  ['corridor', 'forest'],
  ['foundation', 'observatory'],
  ['chamber', 'library'],
  ['forest', 'observatory'],
  ['observatory', 'library'],
];

function LocationIcon({ id }: { id: string }) {
  switch (id) {
    case 'foundation':
      return (
        <g stroke="#f2cf7e" strokeWidth="1.8" fill="none">
          <path d="M-16 10h32M-12 10V-4M-4 10V-4M4 10V-4M12 10V-4" />
          <path d="M-18 -4L0 -16L18 -4Z" fill="rgba(212,169,77,0.18)" />
          <circle cx="0" cy="4" r="2.2" fill="#38bdf8" stroke="none" />
        </g>
      );
    case 'corridor':
      return (
        <g stroke="#38bdf8" strokeWidth="1.8" fill="none">
          <path d="M-18 6Q0 -10 18 6" />
          <circle cx="-11" cy="2" r="3" fill="#0d1424" />
          <circle cx="0" cy="-2" r="3" fill="#0d1424" />
          <circle cx="11" cy="2" r="3" fill="#0d1424" />
        </g>
      );
    case 'chamber':
      return (
        <g stroke="#f2cf7e" strokeWidth="1.8" fill="none">
          <rect x="-12" y="-12" width="24" height="6" rx="1" fill="rgba(212,169,77,0.18)" />
          <rect x="-12" y="-3" width="24" height="6" rx="1" />
          <rect x="-12" y="6" width="24" height="6" rx="1" fill="rgba(56,189,248,0.22)" />
        </g>
      );
    case 'forest':
      return (
        <g stroke="#10b981" strokeWidth="1.8" fill="none">
          <path d="M0 12V-4" />
          <path d="M0 2L-10 -6M0 0L10 -8" />
          <circle cx="-10" cy="-7" r="4.5" fill="rgba(16,185,129,0.25)" />
          <circle cx="10" cy="-9" r="4.5" fill="rgba(16,185,129,0.25)" />
          <circle cx="0" cy="-12" r="5" fill="rgba(16,185,129,0.32)" />
        </g>
      );
    case 'observatory':
      return (
        <g stroke="#38bdf8" strokeWidth="1.8" fill="none">
          <path d="M-14 10V0A14 14 0 0 1 14 0V10Z" fill="rgba(56,189,248,0.14)" />
          <path d="M2 -12L12 -20" stroke="#f2cf7e" />
          <circle cx="12" cy="-20" r="2" fill="#f2cf7e" stroke="none" />
        </g>
      );
    case 'library':
      return (
        <g stroke="#f2cf7e" strokeWidth="1.8" fill="none">
          <path d="M-14 -10H-2V10H-14Z" fill="rgba(212,169,77,0.16)" />
          <path d="M2 -10H14V10H2Z" fill="rgba(56,189,248,0.16)" />
          <path d="M-11 -4H-5M-11 1H-5M5 -4H11M5 1H11" strokeWidth="1.3" />
        </g>
      );
    default: // grounds
      return (
        <g stroke="#f2cf7e" strokeWidth="1.8" fill="none">
          <circle cx="0" cy="0" r="12" strokeDasharray="3 2" />
          <path d="M-7 7L7 -7M-7 -7L7 7" stroke="#38bdf8" />
          <circle cx="0" cy="0" r="3" fill="#f2cf7e" stroke="none" />
        </g>
      );
  }
}

interface AcademyMapProps {
  attempts: Attempt[];
  onSelectTopic: (topic: string) => void;
}

export default function AcademyMap({ attempts, onSelectTopic }: AcademyMapProps) {
  const [selectedId, setSelectedId] = useState<string>('foundation');
  const mastery = useMemo(() => computeTopicMastery(attempts), [attempts]);
  const acSlugs = useMemo(() => getAcSlugsFromAttempts(attempts), [attempts]);

  const locById = useMemo(() => {
    const map = new Map<string, AcademyLocation>();
    for (const loc of ACADEMY_LOCATIONS) map.set(loc.id, loc);
    return map;
  }, []);

  const statsFor = (loc: AcademyLocation) => {
    const matching = mastery.filter((m) =>
      loc.matchTopics.some((t) => t.toLowerCase() === m.topic.toLowerCase()),
    );
    const totalAttempts = matching.reduce((sum, m) => sum + m.attempts, 0);
    const avgMastery = matching.length
      ? Math.round(
          matching.reduce((sum, m) => sum + m.masteryScore, 0) / matching.length,
        )
      : 0;
    const quests = SHEET_PROBLEMS.filter((p) =>
      p.topics.some((t) =>
        loc.matchTopics.some((mt) => mt.toLowerCase() === t.toLowerCase()),
      ),
    );
    const doneQuests = quests.filter((q) => acSlugs.has(q.slug)).length;
    return { totalAttempts, avgMastery, quests, doneQuests };
  };

  const activeLoc = locById.get(selectedId) || ACADEMY_LOCATIONS[0];
  const activeStats = statsFor(activeLoc);

  return (
    <section
      id="academy-map"
      className="academy-map-section"
      aria-label="Interactive Academy Map"
    >
      <div className="academy-map-header">
        <div>
          <h2 className="academy-map-title">The Living Academy Map</h2>
          <span className="academy-map-sub">
            Select any landmark to enter its hall and inspect quests
          </span>
        </div>
        <button
          type="button"
          className="academy-btn-ghost"
          onClick={() => onSelectTopic(activeLoc.topicFilter)}
        >
          Open All {activeLoc.dsaLabel} Quests →
        </button>
      </div>

      <div className="academy-world-layout">
        {/* Illustrated Interactive World Map */}
        <div className="academy-map-canvas">
          <svg
            viewBox="0 0 840 420"
            className="academy-world-svg"
            role="img"
            aria-label="Illustrated map of The Academy of Code with seven interactive DSA locations"
          >
            <defs>
              <radialGradient id="ac-map-glow" cx="50%" cy="50%" r="55%">
                <stop offset="0%" stopColor="rgba(56, 189, 248, 0.14)" />
                <stop offset="65%" stopColor="rgba(212, 169, 77, 0.05)" />
                <stop offset="100%" stopColor="rgba(7, 11, 20, 0)" />
              </radialGradient>
            </defs>

            <rect x="0" y="0" width="840" height="420" rx="8" fill="#09101f" />
            <ellipse cx="420" cy="210" rx="360" ry="185" fill="url(#ac-map-glow)" />

            {/* Subtle compass rings */}
            <circle cx="420" cy="210" r="145" fill="none" stroke="rgba(212,169,77,0.09)" strokeDasharray="4 6" />
            <circle cx="420" cy="210" r="215" fill="none" stroke="rgba(56,189,248,0.07)" strokeDasharray="2 8" />

            {/* Connecting pathways */}
            {PATHS.map(([fromId, toId]) => {
              const from = locById.get(fromId);
              const to = locById.get(toId);
              if (!from || !to) return null;
              const isActiveEdge = fromId === selectedId || toId === selectedId;
              return (
                <line
                  key={`${fromId}-${toId}`}
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke={isActiveEdge ? 'rgba(56,189,248,0.68)' : 'rgba(212,169,77,0.22)'}
                  strokeWidth={isActiveEdge ? 2.2 : 1.3}
                  strokeDasharray={isActiveEdge ? undefined : '5 5'}
                />
              );
            })}

            {/* Seven Interactive Landmarks */}
            {ACADEMY_LOCATIONS.map((loc) => {
              const st = statsFor(loc);
              const isSelected = loc.id === selectedId;
              return (
                <g
                  key={loc.id}
                  transform={`translate(${loc.x}, ${loc.y})`}
                  className="academy-node"
                  role="button"
                  tabIndex={0}
                  aria-label={`${loc.name}: ${loc.dsaLabel}, ${st.totalAttempts > 0 ? `${st.avgMastery}% mastery` : 'No attempts yet'}`}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedId(loc.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedId(loc.id);
                    }
                  }}
                >
                  {isSelected && (
                    <circle
                      r="34"
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="1.5"
                      strokeOpacity="0.7"
                    />
                  )}
                  <circle
                    r="26"
                    fill={isSelected ? '#132038' : '#0f172a'}
                    stroke={isSelected ? '#f2cf7e' : 'rgba(212,169,77,0.45)'}
                    strokeWidth={isSelected ? 2 : 1.2}
                  />
                  <LocationIcon id={loc.id} />
                  <text
                    y="42"
                    textAnchor="middle"
                    fill={isSelected ? '#f2cf7e' : '#f6efe2'}
                    fontSize="11.5"
                    fontWeight="700"
                    fontFamily="Georgia, serif"
                  >
                    {loc.name}
                  </text>
                  <text
                    y="56"
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="9.5"
                    fontFamily="ui-monospace, monospace"
                  >
                    {st.totalAttempts > 0 ? `${st.avgMastery}% · ${st.totalAttempts} tries` : loc.dsaLabel}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected Location Detail View */}
        <aside className="academy-detail-panel" aria-live="polite">
          <span className="academy-eyebrow" style={{ marginBottom: 6 }}>
            ✦ {activeLoc.dsaLabel}
          </span>
          <h3 className="academy-detail-title">{activeLoc.name}</h3>
          <p className="academy-detail-lore">{activeLoc.lore}</p>

          <div className="academy-detail-stats">
            <div>
              <span className="academy-stat-val">
                {activeStats.totalAttempts > 0 ? `${activeStats.avgMastery}%` : '—'}
              </span>
              <span className="academy-stat-key">Mastery</span>
            </div>
            <div>
              <span className="academy-stat-val">{activeStats.totalAttempts}</span>
              <span className="academy-stat-key">Attempts</span>
            </div>
            <div>
              <span className="academy-stat-val">
                {activeStats.doneQuests}/{activeStats.quests.length}
              </span>
              <span className="academy-stat-key">Verified AC</span>
            </div>
          </div>

          <div className="academy-quest-list">
            <span className="academy-stat-key" style={{ marginBottom: 4, display: 'block' }}>
              Featured Quests
            </span>
            {activeStats.quests.slice(0, 4).map((q) => {
              const done = acSlugs.has(q.slug);
              return (
                <a
                  key={q.id}
                  href={q.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="academy-quest-row"
                >
                  <span className="academy-quest-title">
                    {done ? '✓ ' : '◇ '}
                    {q.title}
                  </span>
                  <span className="academy-loc-badge">{q.difficulty}</span>
                </a>
              );
            })}
          </div>

          <button
            type="button"
            className="academy-btn-gold"
            style={{ width: '100%', marginTop: 12 }}
            onClick={() => onSelectTopic(activeLoc.topicFilter)}
          >
            Explore {activeLoc.name} →
          </button>
        </aside>
      </div>
    </section>
  );
}
