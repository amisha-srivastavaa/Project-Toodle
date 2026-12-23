import { useMemo, useState } from 'react';
import { ArrowUpRight, Check, Search } from 'lucide-react';
import type { Attempt, Difficulty } from '../types/attempt';
import {
  ALL_SHEETS,
  SHEET_PROBLEMS,
  SHEET_TOPICS,
  getAcSlugsFromAttempts,
  getWeakTopicsFromAttempts,
  type DsaSheetName,
} from '../data/dsaSheets';

interface SheetsViewProps {
  attempts: Attempt[];
  completedIds: string[];
  topicFilter: string;
  onTopicFilterChange: (topic: string) => void;
  onToggleProblem: (problemId: string) => void;
}

type StatusFilter = 'ALL' | 'UNSOLVED' | 'PRACTICED' | 'WEAK_TOPIC';

const SHEET_SHORT: Record<DsaSheetName, string> = {
  'Blind 75': 'B75',
  'NeetCode 150': 'NC150',
  'Striver SDE': 'SDE',
};

export default function SheetsView({
  attempts,
  completedIds,
  topicFilter,
  onTopicFilterChange,
  onToggleProblem,
}: SheetsViewProps) {
  const [selectedSheet, setSelectedSheet] = useState<'ALL' | DsaSheetName>('ALL');
  const [difficultyFilter, setDifficultyFilter] = useState<'ALL' | Difficulty>('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [search, setSearch] = useState('');

  const completedSet = useMemo(() => new Set(completedIds), [completedIds]);
  const acSlugs = useMemo(() => getAcSlugsFromAttempts(attempts), [attempts]);
  const weakTopics = useMemo(
    () => getWeakTopicsFromAttempts(attempts),
    [attempts],
  );

  const sheetPool = useMemo(() => {
    if (selectedSheet === 'ALL') return SHEET_PROBLEMS;
    return SHEET_PROBLEMS.filter((p) => p.sheets.includes(selectedSheet));
  }, [selectedSheet]);

  const sheetProgress = useMemo(() => {
    const total = sheetPool.length;
    const practiced = sheetPool.filter(
      (p) => completedSet.has(p.id) || acSlugs.has(p.slug),
    ).length;
    const pct = total > 0 ? Math.round((practiced / total) * 100) : 0;
    return { total, practiced, pct };
  }, [acSlugs, completedSet, sheetPool]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sheetPool.filter((problem) => {
      const isAutoAc = acSlugs.has(problem.slug);
      const isPracticed = completedSet.has(problem.id) || isAutoAc;
      const isWeakTopic = problem.topics.some((t) => weakTopics.has(t));

      if (topicFilter !== 'ALL' && !problem.topics.includes(topicFilter)) {
        return false;
      }
      if (difficultyFilter !== 'ALL' && problem.difficulty !== difficultyFilter) {
        return false;
      }
      if (statusFilter === 'UNSOLVED' && isPracticed) return false;
      if (statusFilter === 'PRACTICED' && !isPracticed) return false;
      if (statusFilter === 'WEAK_TOPIC' && !isWeakTopic) return false;

      if (q) {
        const hay = [
          problem.title,
          ...problem.topics,
          ...problem.patterns,
          ...problem.sheets,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [
    acSlugs,
    completedSet,
    difficultyFilter,
    search,
    sheetPool,
    statusFilter,
    topicFilter,
    weakTopics,
  ]);

  const hasFilters =
    topicFilter !== 'ALL' ||
    difficultyFilter !== 'ALL' ||
    statusFilter !== 'ALL' ||
    search.trim() !== '';

  function resetFilters() {
    onTopicFilterChange('ALL');
    setDifficultyFilter('ALL');
    setStatusFilter('ALL');
    setSearch('');
  }

  return (
    <section className="workspace-band">
      {/* Header + Progress Summary */}
      <div className="band-header">
        <span className="band-title">
          {selectedSheet === 'ALL' ? 'DSA Sheets' : selectedSheet}
          <span className="mono" style={{ fontSize: 11, color: '#64748b', fontWeight: 500 }}>
            {sheetProgress.practiced}/{sheetProgress.total} ({sheetProgress.pct}%)
          </span>
        </span>
        <span className="band-meta">
          <span>Auto-syncs AC attempts</span>
          {hasFilters && (
            <button
              type="button"
              className="ide-btn"
              style={{ padding: '3px 8px', fontSize: 11 }}
              onClick={resetFilters}
            >
              Reset filters
            </button>
          )}
        </span>
      </div>

      {/* Slim Top Progress Bar */}
      <div className="sheet-progress-track" aria-label="Sheet completion progress">
        <div
          className="sheet-progress-fill"
          style={{ width: `${sheetProgress.pct}%` }}
        />
      </div>

      {/* Sheet Selector & Filter Bar */}
      <div className="sheets-toolbar">
        <div className="mini-toggle" role="group" aria-label="Select DSA sheet">
          <button
            type="button"
            className={selectedSheet === 'ALL' ? 'active' : ''}
            onClick={() => setSelectedSheet('ALL')}
          >
            All
          </button>
          {ALL_SHEETS.map((sheet) => (
            <button
              key={sheet}
              type="button"
              className={selectedSheet === sheet ? 'active' : ''}
              onClick={() => setSelectedSheet(sheet)}
            >
              {sheet}
            </button>
          ))}
        </div>

        <div className="inspector-search-wrap" style={{ minWidth: 180 }}>
          <Search size={13} strokeWidth={1.75} className="inspector-search-icon" />
          <input
            type="search"
            className="inspector-input"
            style={{ paddingRight: 10 }}
            placeholder="filter problem, pattern..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Filter DSA sheet problems"
          />
        </div>

        <select
          className="inspector-select"
          value={topicFilter}
          onChange={(e) => onTopicFilterChange(e.target.value)}
          aria-label="Filter by topic"
        >
          <option value="ALL">All topics</option>
          {SHEET_TOPICS.map((topic) => (
            <option key={topic} value={topic}>
              {topic}
            </option>
          ))}
        </select>

        <select
          className="inspector-select"
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value as 'ALL' | Difficulty)}
          aria-label="Filter by difficulty"
        >
          <option value="ALL">All difficulties</option>
          <option value="Easy">Easy</option>
          <option value="Medium">Medium</option>
          <option value="Hard">Hard</option>
        </select>

        <select
          className="inspector-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
          aria-label="Filter by status"
        >
          <option value="ALL">All status</option>
          <option value="UNSOLVED">Unsolved</option>
          <option value="PRACTICED">Practiced</option>
          <option value="WEAK_TOPIC">Weak topic</option>
        </select>
      </div>

      {/* Compact Checklist Table */}
      {filtered.length === 0 ? (
        <div className="empty-pane">
          No sheet problems match current filters.
        </div>
      ) : (
        <div className="sheets-table-wrap">
          <table className="sheets-table">
            <thead>
              <tr>
                <th style={{ width: 44 }}>Done</th>
                <th>Problem</th>
                <th style={{ width: 88 }}>Difficulty</th>
                <th>Topics &amp; Patterns</th>
                <th style={{ width: 148 }}>Sheets</th>
                <th style={{ width: 84 }}>Signal</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((problem) => {
                const isAutoAc = acSlugs.has(problem.slug);
                const isChecked = completedSet.has(problem.id) || isAutoAc;
                const matchesWeak = problem.topics.some((t) => weakTopics.has(t));

                return (
                  <tr
                    key={problem.id}
                    className={isChecked ? 'sheet-row-done' : ''}
                  >
                    <td>
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={isChecked}
                        aria-label={`Mark ${problem.title} as ${isChecked ? 'unsolved' : 'practiced'}`}
                        className={`sheet-check ${isChecked ? 'checked' : ''} ${isAutoAc ? 'auto-ac' : ''}`}
                        onClick={() => onToggleProblem(problem.id)}
                        title={
                          isAutoAc
                            ? 'Auto-marked from AC attempt'
                            : 'Toggle practiced state'
                        }
                      >
                        {isChecked && <Check size={11} strokeWidth={2.5} />}
                      </button>
                    </td>

                    <td>
                      <a
                        className="sheet-problem-link"
                        href={problem.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <span>{problem.title}</span>
                        <ArrowUpRight size={11} strokeWidth={1.75} />
                      </a>
                    </td>

                    <td>
                      <span className={`diff-tag diff-${problem.difficulty}`}>
                        {problem.difficulty.toUpperCase()}
                      </span>
                    </td>

                    <td>
                      <div className="sheet-tags">
                        {problem.topics.map((topic) => (
                          <button
                            key={topic}
                            type="button"
                            className="sheet-tag-btn"
                            onClick={() => onTopicFilterChange(topic)}
                            title={`Filter by ${topic}`}
                          >
                            {topic}
                          </button>
                        ))}
                        {problem.patterns.slice(0, 1).map((pattern) => (
                          <span key={pattern} className="sheet-pattern-tag">
                            {pattern}
                          </span>
                        ))}
                      </div>
                    </td>

                    <td>
                      <div className="sheet-badges">
                        {problem.sheets.map((sheet) => (
                          <span key={sheet} className="sheet-badge">
                            {SHEET_SHORT[sheet]}
                          </span>
                        ))}
                      </div>
                    </td>

                    <td>
                      {isAutoAc ? (
                        <span className="verdict-tag tag-AC">AC</span>
                      ) : matchesWeak ? (
                        <span className="sheet-weak-tag">WEAK</span>
                      ) : (
                        <span className="sheet-muted">-</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
