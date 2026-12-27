import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Database, Trash2 } from 'lucide-react';
import type { Attempt, ReviewRating, Verdict } from '../types/attempt';
import {
  clearMockData,
  computeActiveStreak,
  computeXpAndAchievements,
  isFlashcardDueToday,
  seedMockData,
  seedMockDataIfEmpty,
  subscribeToAttemptChanges,
  updateFlashcardReview,
} from '../storage/attemptsStorage';
import {
  getCompletedSheetIds,
  subscribeToSheetChanges,
  toggleCompletedSheetId,
} from '../storage/sheetsStorage';
import { buildLearningProfile } from '../storage/learningProfile';
import {
  DEFAULT_PET_PREFERENCES,
  getPetPreferences,
  savePetPreferences,
  subscribeToPetPreferences,
  type PetPreferences,
} from '../storage/petStorage';
import PetSelector from '../components/PetSelector';
import SweCursor from '../components/SweCursor';
import AcademyHero from '../components/AcademyHero';
import AcademyMap from '../components/AcademyMap';
import AuthSyncPanel from '../components/AuthSyncPanel';
import './academy.css';
import { SHEET_PROBLEMS, getAcSlugsFromAttempts } from '../data/dsaSheets';
import Heatmap from './Heatmap';
import AnalyticsSection from './AnalyticsSection';
import MistakeLog from './MistakeLog';
import FlashcardDeck from './FlashcardDeck';
import SheetsView from './SheetsView';
import ToodleBot from './ToodleBot';

type DashboardTab = 'overview' | 'telemetry' | 'inspector' | 'flashcards' | 'sheets';

export default function DashboardApp() {
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [completedSheetIds, setCompletedSheetIds] = useState<string[]>([]);
  const [petPrefs, setPetPrefs] = useState<PetPreferences>(DEFAULT_PET_PREFERENCES);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [inspectorVerdict, setInspectorVerdict] = useState<'ALL' | Verdict>('ALL');
  const [sheetTopicFilter, setSheetTopicFilter] = useState<string>('ALL');

  useEffect(() => {
    let active = true;

    Promise.all([seedMockDataIfEmpty(), getCompletedSheetIds(), getPetPreferences()]).then(
      ([{ attempts: initial }, sheetIds, loadedPetPrefs]) => {
        if (!active) return;
        setAttempts(initial);
        setCompletedSheetIds(sheetIds);
        setPetPrefs(loadedPetPrefs);
        setLoading(false);
      },
    );

    const unsubscribeAttempts = subscribeToAttemptChanges((nextAttempts) => {
      if (!active) return;
      setAttempts(nextAttempts);
    });

    const unsubscribeSheets = subscribeToSheetChanges((nextIds) => {
      if (!active) return;
      setCompletedSheetIds(nextIds);
    });

    const unsubscribePet = subscribeToPetPreferences((nextPrefs) => {
      if (!active) return;
      setPetPrefs(nextPrefs);
    });

    return () => {
      active = false;
      unsubscribeAttempts();
      unsubscribeSheets();
      unsubscribePet();
    };
  }, []);

  const stats = useMemo(() => {
    const total = attempts.length;
    const acCount = attempts.filter((a) => a.verdict === 'AC').length;
    const acRate = total ? Math.round((acCount / total) * 100) : 0;
    const avgHint = total
      ? (
          attempts.reduce((sum, a) => sum + a.hintLevelReached, 0) / total
        ).toFixed(2)
      : '0.00';
    const streak = computeActiveStreak(attempts);
    const dueCards = attempts.filter(
      (a) => a.flashcard && isFlashcardDueToday(a.flashcard.nextReview),
    ).length;
    const hasMockData = attempts.some((a) => Boolean(a.isMock));
    const acSlugs = getAcSlugsFromAttempts(attempts);
    const completedSet = new Set(completedSheetIds);
    const sheetDone = SHEET_PROBLEMS.filter(
      (p) => completedSet.has(p.id) || acSlugs.has(p.slug),
    ).length;
    const gamification = computeXpAndAchievements(attempts, streak);
    const learningProfile = buildLearningProfile(attempts);

    return {
      total,
      acRate,
      avgHint,
      streak,
      dueCards,
      hasMockData,
      sheetDone,
      sheetTotal: SHEET_PROBLEMS.length,
      xp: gamification.xp,
      achievements: gamification.achievements,
      learningProfile,
    };
  }, [attempts, completedSheetIds]);

  const recentAttempts = useMemo(() => {
    return [...attempts]
      .sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
      )
      .slice(0, 5);
  }, [attempts]);
  async function handleSeedMock() {
    setAttempts(await seedMockData());
  }

  async function handleClearMock() {
    setAttempts(await clearMockData());
  }

  async function handleRateCard(attemptId: string, rating: ReviewRating) {
    setAttempts(await updateFlashcardReview(attemptId, rating));
  }

  async function handleToggleSheetProblem(problemId: string) {
    setCompletedSheetIds(await toggleCompletedSheetId(problemId));
  }

  async function handlePetPrefsChange(next: PetPreferences) {
    setPetPrefs(await savePetPreferences(next));
  }

  function jumpToInspector(verdict: 'ALL' | Verdict) {
    setInspectorVerdict(verdict);
    setActiveTab('inspector');
  }

  function jumpToSheets(topic = 'ALL') {
    setSheetTopicFilter(topic);
    setActiveTab('sheets');
  }

  return (
    <div className="ide-shell">
      {/* Top IDE Bar */}
      <header className="ide-topbar">
        <div className="ide-brand">
          <div className="ide-logo" aria-hidden="true">
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M5 7h14" />
              <path d="M12 7v11" />
              <circle cx="12" cy="18" r="1.5" fill="currentColor" stroke="none" />
              <path d="M7.5 11.5 5 14l2.5 2.5" />
              <path d="M16.5 11.5 19 14l-2.5 2.5" />
            </svg>
          </div>
          <span className="ide-wordmark">TOODLE</span>
          <span className="ide-slash">/</span>
          <span className="ide-env">inspector</span>
        </div>

        <nav className="ide-nav" aria-label="Workspace tabs">
          <button
            type="button"
            className={`ide-tab ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            Overview
          </button>
          <button
            type="button"
            className={`ide-tab ${activeTab === 'telemetry' ? 'active' : ''}`}
            onClick={() => setActiveTab('telemetry')}
          >
            Telemetry
          </button>
          <button
            type="button"
            className={`ide-tab ${activeTab === 'inspector' ? 'active' : ''}`}
            onClick={() => jumpToInspector('ALL')}
          >
            Inspector
            <span className="ide-tab-count">[{stats.total}]</span>
          </button>
          <button
            type="button"
            className={`ide-tab ${activeTab === 'flashcards' ? 'active' : ''}`}
            onClick={() => setActiveTab('flashcards')}
          >
            Flashcards
            <span className="ide-tab-count">[{stats.dueCards}]</span>
          </button>
          <button
            type="button"
            className={`ide-tab ${activeTab === 'sheets' ? 'active' : ''}`}
            onClick={() => jumpToSheets('ALL')}
          >
            DSA Quest Library
            <span className="ide-tab-count">
              [{stats.sheetDone}/{stats.sheetTotal}]
            </span>
          </button>
        </nav>

        <div className="ide-topbar-actions">
          {stats.hasMockData ? (
            <button
              type="button"
              className="ide-btn ide-btn-danger"
              onClick={handleClearMock}
            >
              <Trash2 size={12} strokeWidth={1.75} />
              Clear sample
            </button>
          ) : (
            <button
              type="button"
              className="ide-btn ide-btn-primary"
              onClick={handleSeedMock}
            >
              <Database size={12} strokeWidth={1.75} />
              Load sample
            </button>
          )}
        </div>
      </header>

      {/* Single Horizontal Telemetry Ribbon */}
      <div className="telemetry-ribbon" role="region" aria-label="Telemetry metrics">
        <button
          type="button"
          className="telemetry-cell"
          onClick={() => jumpToInspector('ALL')}
        >
          <span className="telemetry-key">Attempts</span>
          <span className="telemetry-val">{stats.total}</span>
        </button>

        <button
          type="button"
          className="telemetry-cell"
          onClick={() => setActiveTab('telemetry')}
        >
          <span className="telemetry-key">Streak</span>
          <span className="telemetry-val accent">{stats.streak}d</span>
        </button>

        <button
          type="button"
          className="telemetry-cell"
          onClick={() => setActiveTab('telemetry')}
        >
          <span className="telemetry-key">Avg Hint</span>
          <span className="telemetry-val">L{stats.avgHint}</span>
        </button>

        <button
          type="button"
          className="telemetry-cell"
          onClick={() => setActiveTab('flashcards')}
        >
          <span className="telemetry-key">Due Cards</span>
          <span className="telemetry-val accent">{stats.dueCards}</span>
        </button>

        <button
          type="button"
          className="telemetry-cell"
          onClick={() => jumpToInspector('AC')}
        >
          <span className="telemetry-key">Solve Indep</span>
          <span className="telemetry-val good">{stats.acRate}%</span>
        </button>

        <button
          type="button"
          className="telemetry-cell"
          onClick={() => setActiveTab('overview')}
        >
          <span className="telemetry-key">XP</span>
          <span className="telemetry-val accent">{stats.xp}</span>
        </button>
      </div>

      {/* Main Centered Workspace */}
      {loading ? (
        <div className="empty-pane">Loading local storage...</div>
      ) : (
        <main>
          {(activeTab === 'overview' || activeTab === 'telemetry') && (
            <>
              {activeTab === 'overview' && (
                <>
                  <AcademyHero
                    academyPoints={stats.xp}
                    streakDays={stats.streak}
                    accomplishmentsUnlocked={
                      stats.achievements.filter((a) => a.unlocked).length
                    }
                    accomplishmentsTotal={stats.achievements.length}
                    questsDone={stats.sheetDone}
                    questsTotal={stats.sheetTotal}
                    onEnterAcademy={() => {
                      document
                        .getElementById('academy-map')
                        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    onOpenSpellbook={() => jumpToInspector('ALL')}
                  />
                  <AcademyMap
                    attempts={attempts}
                    onSelectTopic={(topic) => jumpToSheets(topic)}
                  />
                </>
              )}
              <Heatmap attempts={attempts} weeks={26} />
              <AnalyticsSection
                attempts={attempts}
                onSelectVerdict={(verdict) => jumpToInspector(verdict)}
                onSelectTopic={(topic) => jumpToSheets(topic)}
              />
            </>
          )}

          {activeTab === 'overview' && (
            <section className="workspace-band">
              <div className="band-header">
                <span className="band-title">Recent Attempts</span>
                <button
                  type="button"
                  className="ide-btn"
                  onClick={() => jumpToInspector('ALL')}
                >
                  <span>View all in Inspector</span>
                  <ArrowRight size={12} strokeWidth={1.75} />
                </button>
              </div>
              {recentAttempts.length === 0 ? (
                <div className="empty-pane">No attempts logged yet.</div>
              ) : (
                <div>
                  {recentAttempts.map((attempt) => (
                    <div className="recent-row" key={attempt.id}>
                      <span className={`status-dot-sm dot-${attempt.verdict}`} />
                      <a
                        className="recent-title"
                        href={attempt.problem.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {attempt.problem.title}
                      </a>
                      <span className={`verdict-tag tag-${attempt.verdict}`}>
                        {attempt.verdict}
                      </span>
                      <span className="approach-chip mono">
                        {attempt.approachClassified}
                      </span>
                      <span className="recent-summary">
                        {attempt.mistakeSummary}
                      </span>
                      <span
                        className="mono"
                        style={{ fontSize: 11, color: '#64748b', whiteSpace: 'nowrap' }}
                      >
                        {new Date(attempt.timestamp).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeTab === 'overview' && (
            <section className="workspace-band">
              <div className="band-header">
                <span className="band-title">Milestones</span>
                <span className="band-meta mono" style={{ fontSize: 11 }}>
                  {stats.achievements.filter((a) => a.unlocked).length}/
                  {stats.achievements.length} unlocked · {stats.xp} XP
                </span>
              </div>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 8,
                  padding: '12px 16px',
                }}
              >
                {stats.achievements.map((item) => (
                  <span
                    key={item.id}
                    className={`verdict-tag ${item.unlocked ? 'tag-AC' : ''}`}
                    style={
                      item.unlocked
                        ? undefined
                        : {
                            background: '#f1f5f9',
                            color: '#64748b',
                            borderColor: '#e2e8f0',
                          }
                    }
                  >
                    {item.unlocked ? '✓ ' : ''}
                    {item.title}
                  </span>
                ))}
              </div>
            </section>
          )}

          {activeTab === 'overview' && (
            <section className="workspace-band">
              <div className="band-header">
                <span className="band-title">Learning Insights</span>
                <span className="band-meta mono" style={{ fontSize: 11 }}>
                  hint reliance: {stats.learningProfile.hintRelianceLabel}
                </span>
              </div>
              {!stats.learningProfile.hasSufficientHistory ? (
                <div className="empty-pane">
                  Log at least 2 attempts to unlock evidence-based learning insights.
                </div>
              ) : (
                <div style={{ padding: '12px 16px', display: 'grid', gap: 10 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    <span className="mono" style={{ fontSize: 11, color: '#64748b' }}>
                      Strong:
                    </span>
                    {stats.learningProfile.strongTopics.length > 0 ? (
                      stats.learningProfile.strongTopics.map((t) => (
                        <span key={t} className="verdict-tag tag-AC">
                          {t}
                        </span>
                      ))
                    ) : (
                      <span className="mono" style={{ fontSize: 11, color: '#94a3b8' }}>
                        None yet (needs ≥2 attempts &amp; ≥75 mastery)
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    <span className="mono" style={{ fontSize: 11, color: '#64748b' }}>
                      Revisit:
                    </span>
                    {stats.learningProfile.topicsToRevisit.length > 0 ? (
                      stats.learningProfile.topicsToRevisit.map((t) => (
                        <button
                          key={t}
                          type="button"
                          className="verdict-tag tag-WA"
                          style={{ cursor: 'pointer' }}
                          onClick={() => jumpToSheets(t)}
                        >
                          {t}
                        </button>
                      ))
                    ) : (
                      <span className="mono" style={{ fontSize: 11, color: '#94a3b8' }}>
                        No recurring weak topics detected yet
                      </span>
                    )}
                  </div>
                  {stats.learningProfile.recommendations.length > 0 && (
                    <div style={{ display: 'grid', gap: 4 }}>
                      {stats.learningProfile.recommendations.map((rec) => (
                        <div key={rec.topic} className="mono" style={{ fontSize: 11, color: '#475569' }}>
                          • <strong>{rec.topic}</strong>: {rec.reason}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {activeTab === 'overview' && (
            <>
              <PetSelector prefs={petPrefs} onChange={handlePetPrefsChange} />
              <AuthSyncPanel
                attempts={attempts}
                completedSheetIds={completedSheetIds}
                petPrefs={petPrefs}
              />
            </>
          )}

          {activeTab === 'inspector' && (
            <MistakeLog
              attempts={attempts}
              completedSheetIds={completedSheetIds}
              verdictFilter={inspectorVerdict}
              onVerdictFilterChange={setInspectorVerdict}
              isKeyboardActive
              onJumpToFlashcards={() => setActiveTab('flashcards')}
              onPracticeTopic={(topic) => jumpToSheets(topic)}
            />
          )}

          {activeTab === 'flashcards' && (
            <FlashcardDeck
              attempts={attempts}
              completedSheetIds={completedSheetIds}
              onRateCard={handleRateCard}
              onPracticeTopic={(topic) => jumpToSheets(topic)}
              isKeyboardActive
            />
          )}

          {activeTab === 'sheets' && (
            <SheetsView
              attempts={attempts}
              completedIds={completedSheetIds}
              topicFilter={sheetTopicFilter}
              onTopicFilterChange={setSheetTopicFilter}
              onToggleProblem={handleToggleSheetProblem}
            />
          )}
        </main>
      )}

      <footer className="ide-footer">
        <span>TOODLE Learning Dashboard</span>
        <span>
          storage:chrome.local | {stats.hasMockData ? 'dataset:sample' : 'dataset:live'}
        </span>
      </footer>

      <ToodleBot
        attempts={attempts}
        completedSheetIds={completedSheetIds}
        prefs={petPrefs}
        streak={stats.streak}
        avgHint={stats.avgHint}
        dueCards={stats.dueCards}
        onReviewDue={() => setActiveTab('flashcards')}
        onInspectLast={() => jumpToInspector('ALL')}
        onPracticeWeakTopic={(topic) => jumpToSheets(topic)}
      />
      <SweCursor />
    </div>
  );
}
