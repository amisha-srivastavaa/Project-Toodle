import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import type { Attempt, Verdict } from '../types/attempt';
import { findSimilarProblems } from '../data/dsaSheets';

interface MistakeLogProps {
  attempts: Attempt[];
  completedSheetIds?: string[];
  isKeyboardActive?: boolean;
  verdictFilter: 'ALL' | Verdict;
  onVerdictFilterChange: (verdict: 'ALL' | Verdict) => void;
  onJumpToFlashcards?: () => void;
  onPracticeTopic?: (topic: string) => void;
}

function toProblemSlug(title: string): string {
  return title
    .replace(/^\d+\.\s*/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);
}

function renderHintBlocks(level: number) {
  const filled = '▪'.repeat(Math.max(0, Math.min(4, level)));
  const empty = '▫'.repeat(Math.max(0, 4 - Math.min(4, level)));
  return (
    <span className="hint-blocks" title={`Hint level ${level}/4`}>
      <span>{filled}</span>
      <span className="hint-blocks-empty">{empty}</span>
    </span>
  );
}

const HINT_STEPS = [
  { level: 1, code: '01', label: 'CLARIFY' },
  { level: 2, code: '02', label: 'CONCEPT' },
  { level: 3, code: '03', label: 'FAULTY' },
  { level: 4, code: '04', label: 'APPROACH' },
];

export default function MistakeLog({
  attempts,
  completedSheetIds = [],
  isKeyboardActive = true,
  verdictFilter,
  onVerdictFilterChange,
  onJumpToFlashcards,
  onPracticeTopic,
}: MistakeLogProps) {
  const [search, setSearch] = useState('');
  const [topicFilter, setTopicFilter] = useState<string>('ALL');
  const [platformFilter, setPlatformFilter] = useState<string>('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const topics = useMemo(() => {
    const set = new Set<string>();
    for (const a of attempts) for (const t of a.problem.topics) set.add(t);
    return Array.from(set).sort();
  }, [attempts]);

  const platforms = useMemo(() => {
    const set = new Set<string>();
    for (const a of attempts) if (a.problem.platform) set.add(a.problem.platform);
    return Array.from(set).sort();
  }, [attempts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...attempts]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .filter((a) => {
        if (verdictFilter !== 'ALL' && a.verdict !== verdictFilter) return false;
        if (topicFilter !== 'ALL' && !a.problem.topics.includes(topicFilter)) return false;
        if (platformFilter !== 'ALL' && a.problem.platform !== platformFilter) return false;
        if (q) {
          const hay = [
            a.problem.title,
            a.mistakeSummary,
            a.approachClassified,
            ...a.problem.topics,
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [attempts, search, verdictFilter, topicFilter, platformFilter]);

  const activeIndex = useMemo(() => {
    if (filtered.length === 0) return -1;
    const found = filtered.findIndex((a) => a.id === selectedId);
    return found >= 0 ? found : 0;
  }, [filtered, selectedId]);

  const activeAttempt = activeIndex >= 0 ? filtered[activeIndex] : null;

  useEffect(() => {
    if (!isKeyboardActive) return;

    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT';

      if (event.key === '/' && !isTyping) {
        event.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      if (isTyping || filtered.length === 0) return;

      if (event.key.toLowerCase() === 'j') {
        event.preventDefault();
        const nextIdx = Math.min(filtered.length - 1, activeIndex + 1);
        setSelectedId(filtered[nextIdx].id);
      } else if (event.key.toLowerCase() === 'k') {
        event.preventDefault();
        const prevIdx = Math.max(0, activeIndex - 1);
        setSelectedId(filtered[prevIdx].id);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIndex, filtered, isKeyboardActive]);

  const approachDisplay = activeAttempt
    ? activeAttempt.verdict === 'TLE' && activeAttempt.approachClassified === 'brute_force'
      ? 'brute_force -> optimal_needed'
      : activeAttempt.approachClassified
    : '';

  const similarProblems = useMemo(() => {
    if (!activeAttempt) return [];
    return findSimilarProblems({
      topics: activeAttempt.problem.topics,
      pattern: activeAttempt.approachClassified,
      excludeSlug: activeAttempt.problem.url || activeAttempt.problem.title,
      attempts,
      completedIds: completedSheetIds,
      limit: 3,
    });
  }, [activeAttempt, attempts, completedSheetIds]);

  return (
    <section className="workspace-band">
      <div className="band-header">
        <span className="band-title">
          Mistake Inspector
          <span className="mono" style={{ fontSize: 11, color: '#64748b', fontWeight: 500 }}>
            {filtered.length}/{attempts.length}
          </span>
        </span>
        <span className="band-meta">
          <span><kbd className="t-kbd">/</kbd> filter</span>
          <span><kbd className="t-kbd">J</kbd> <kbd className="t-kbd">K</kbd> step</span>
        </span>
      </div>

      {/* Filter Bar */}
      <div className="inspector-toolbar">
        <div className="inspector-search-wrap">
          <Search size={13} strokeWidth={1.75} className="inspector-search-icon" />
          <input
            ref={searchInputRef}
            type="search"
            className="inspector-input"
            placeholder="filter slug, approach, summary..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Filter mistake inspector"
          />
          <kbd className="t-kbd inspector-search-kbd">/</kbd>
        </div>

        <select
          className="inspector-select"
          value={verdictFilter}
          onChange={(e) => onVerdictFilterChange(e.target.value as 'ALL' | Verdict)}
          aria-label="Filter by verdict"
        >
          <option value="ALL">All verdicts</option>
          <option value="AC">AC — Accepted</option>
          <option value="WA">WA — Wrong Answer</option>
          <option value="TLE">TLE — Time Limit</option>
          <option value="RE">RE — Runtime Error</option>
        </select>

        <select
          className="inspector-select"
          value={topicFilter}
          onChange={(e) => setTopicFilter(e.target.value)}
          aria-label="Filter by topic"
        >
          <option value="ALL">All topics</option>
          {topics.map((topic) => (
            <option key={topic} value={topic}>
              {topic}
            </option>
          ))}
        </select>

        <select
          className="inspector-select"
          value={platformFilter}
          onChange={(e) => setPlatformFilter(e.target.value)}
          aria-label="Filter by platform"
        >
          <option value="ALL">All platforms</option>
          {platforms.map((platform) => (
            <option key={platform} value={platform}>
              {platform}
            </option>
          ))}
        </select>
      </div>

      {/* Split Pane */}
      {filtered.length === 0 ? (
        <div className="empty-pane">
          No attempts match current filter predicates.
        </div>
      ) : (
        <div className="inspector-split">
          {/* Left Compact List */}
          <div className="inspector-list" role="listbox" aria-label="Attempt list">
            {filtered.map((attempt, idx) => (
              <button
                key={attempt.id}
                type="button"
                role="option"
                aria-selected={idx === activeIndex}
                className={`inspector-row ${idx === activeIndex ? 'selected' : ''}`}
                onClick={() => setSelectedId(attempt.id)}
              >
                <span className={`status-dot-sm dot-${attempt.verdict}`} />
                <span className="row-slug">{toProblemSlug(attempt.problem.title)}</span>
                <span className={`verdict-tag tag-${attempt.verdict}`}>
                  {attempt.verdict}
                </span>
                {renderHintBlocks(attempt.hintLevelReached)}
              </button>
            ))}
          </div>

          {/* Right Live Detail Inspector */}
          {activeAttempt && (
            <div className="inspector-detail">
              <div className="detail-top">
                <div>
                  <h3 className="detail-title">{activeAttempt.problem.title}</h3>
                  <div className="detail-meta">
                    <span>{activeAttempt.problem.platform}</span>
                    <span>|</span>
                    <span>{activeAttempt.problem.difficulty}</span>
                    <span>|</span>
                    <span>
                      {new Date(activeAttempt.timestamp).toLocaleString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>

                <a
                  className="ide-btn ide-btn-primary"
                  href={activeAttempt.problem.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>Retry on LeetCode</span>
                  <ArrowUpRight size={12} strokeWidth={1.75} />
                </a>
              </div>

              <div className="detail-grid">
                <div className="detail-kv">
                  <div className="detail-k">VERDICT</div>
                  <div className="detail-v">
                    <span className={`verdict-tag tag-${activeAttempt.verdict}`}>
                      {activeAttempt.verdict}
                    </span>
                  </div>
                </div>
                <div className="detail-kv">
                  <div className="detail-k">APPROACH_CLASS</div>
                  <div className="detail-v approach-flow">{approachDisplay}</div>
                </div>
                <div className="detail-kv">
                  <div className="detail-k">TOPICS</div>
                  <div className="detail-v">
                    {activeAttempt.problem.topics.join(', ')}
                  </div>
                </div>
              </div>

              {/* Diagnosis Diff Block */}
              <div className="diff-panel">
                <div className="diff-header">
                  {activeAttempt.verdict === 'AC'
                    ? 'solution_note.md'
                    : 'diagnosis_diff.log'}
                </div>
                <div
                  className={`diff-body ${
                    activeAttempt.verdict === 'AC' ? 'is-ok' : 'is-error'
                  }`}
                >
                  {activeAttempt.mistakeSummary}
                </div>
              </div>

              {/* Hint Level Trail */}
              <div>
                <div className="detail-k" style={{ marginBottom: 6 }}>
                  HINT_LEVEL_TRAIL (L{activeAttempt.hintLevelReached}/4)
                </div>
                <div className="hint-trail">
                  {HINT_STEPS.map((step) => (
                    <div
                      key={step.code}
                      className={`trail-step ${
                        step.level <= activeAttempt.hintLevelReached ? 'reached' : ''
                      }`}
                    >
                      {step.code} {step.label}
                    </div>
                  ))}
                </div>
              </div>

              {/* Linked Flashcard Preview */}
              {activeAttempt.flashcard && (
                <div className="diff-panel">
                  <div
                    className="diff-header"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <span>linked_flashcard.sr (interval {activeAttempt.flashcard.intervalDays}d)</span>
                    {onJumpToFlashcards && (
                      <button
                        type="button"
                        className="ide-btn"
                        style={{ padding: '2px 7px', fontSize: 10 }}
                        onClick={onJumpToFlashcards}
                      >
                        Review Deck
                      </button>
                    )}
                  </div>
                  <div className="diff-body">
                    <strong style={{ color: '#0f172a' }}>Q:</strong>{' '}
                    {activeAttempt.flashcard.front}
                  </div>
                </div>
              )}

              {/* Similar Problems from Curated DSA Sheets */}
              {similarProblems.length > 0 && (
                <div className="diff-panel">
                  <div
                    className="diff-header"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <span>SIMILAR_PROBLEMS ({similarProblems.length})</span>
                    {onPracticeTopic && activeAttempt.problem.topics[0] && (
                      <button
                        type="button"
                        className="ide-btn"
                        style={{ padding: '2px 7px', fontSize: 10 }}
                        onClick={() => onPracticeTopic(activeAttempt.problem.topics[0])}
                      >
                        View in SHEETS
                      </button>
                    )}
                  </div>
                  <div className="similar-list">
                    {similarProblems.map((prob) => (
                      <div className="similar-row" key={prob.id}>
                        <div className="similar-row-left">
                          <span className={`diff-tag diff-${prob.difficulty}`}>
                            {prob.difficulty[0]}
                          </span>
                          <span
                            style={{
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              color: '#0f172a',
                            }}
                          >
                            {prob.title}
                          </span>
                        </div>
                        <a
                          className="similar-link"
                          href={prob.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <span>Open</span>
                          <ArrowUpRight size={11} strokeWidth={1.75} />
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
