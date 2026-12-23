import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, RotateCw } from 'lucide-react';
import type { Attempt, Flashcard, ReviewRating } from '../types/attempt';
import { findSimilarProblems } from '../data/dsaSheets';
import {
  formatRelativeDueDate,
  getNextIntervalDays,
  isFlashcardDueToday,
} from '../storage/attemptsStorage';

interface FlashcardDeckProps {
  attempts: Attempt[];
  completedSheetIds?: string[];
  onRateCard: (attemptId: string, rating: ReviewRating) => Promise<void>;
  onPracticeTopic?: (topic: string) => void;
  isKeyboardActive?: boolean;
}

interface DeckEntry {
  attemptId: string;
  problemTitle: string;
  problemUrl: string;
  flashcard: Flashcard;
  isDueToday: boolean;
}

export default function FlashcardDeck({
  attempts,
  completedSheetIds = [],
  onRateCard,
  onPracticeTopic,
  isKeyboardActive = true,
}: FlashcardDeckProps) {
  const [deckFilter, setDeckFilter] = useState<'due' | 'all'>('due');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showSimilar, setShowSimilar] = useState(false);
  const [saving, setSaving] = useState(false);

  const allCards = useMemo<DeckEntry[]>(() => {
    return attempts
      .filter((a): a is Attempt & { flashcard: Flashcard } => Boolean(a.flashcard))
      .map((a) => ({
        attemptId: a.id,
        problemTitle: a.problem.title,
        problemUrl: a.problem.url,
        flashcard: a.flashcard,
        isDueToday: isFlashcardDueToday(a.flashcard.nextReview),
      }))
      .sort(
        (a, b) =>
          new Date(a.flashcard.nextReview).getTime() -
          new Date(b.flashcard.nextReview).getTime(),
      );
  }, [attempts]);

  const dueCount = useMemo(
    () => allCards.filter((c) => c.isDueToday).length,
    [allCards],
  );

  const visibleCards = useMemo(
    () => (deckFilter === 'due' ? allCards.filter((c) => c.isDueToday) : allCards),
    [allCards, deckFilter],
  );

  const activeCard = useMemo(() => {
    if (visibleCards.length === 0) return null;
    return visibleCards.find((c) => c.attemptId === selectedId) || visibleCards[0];
  }, [visibleCards, selectedId]);

  const similarForCard = useMemo(() => {
    if (!activeCard) return [];
    return findSimilarProblems({
      topics: [activeCard.flashcard.topic],
      excludeSlug: activeCard.problemUrl || activeCard.problemTitle,
      attempts,
      completedIds: completedSheetIds,
      limit: 3,
    });
  }, [activeCard, attempts, completedSheetIds]);

  const handleRate = useCallback(
    async (rating: ReviewRating) => {
      if (!activeCard || saving) return;
      setSaving(true);
      try {
        await onRateCard(activeCard.attemptId, rating);
        setIsFlipped(false);
      } finally {
        setSaving(false);
      }
    },
    [activeCard, onRateCard, saving],
  );

  useEffect(() => {
    if (!isKeyboardActive || !activeCard) return;

    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT';
      if (isTyping) return;

      if (event.code === 'Space') {
        event.preventDefault();
        setIsFlipped((prev) => !prev);
      } else if (event.key === '1') {
        event.preventDefault();
        handleRate('Again');
      } else if (event.key === '2') {
        event.preventDefault();
        handleRate('Good');
      } else if (event.key === '3') {
        event.preventDefault();
        handleRate('Easy');
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeCard, handleRate, isKeyboardActive]);

  return (
    <section className="workspace-band">
      <div className="band-header">
        <span className="band-title">
          Spaced Repetition
          <span className="mono" style={{ fontSize: 11, color: '#64748b', fontWeight: 500 }}>
            {deckFilter === 'due' ? `${dueCount} due` : `${allCards.length} total`}
          </span>
        </span>

        <div className="mini-toggle" role="group" aria-label="Flashcard deck filter">
          <button
            type="button"
            className={deckFilter === 'due' ? 'active' : ''}
            onClick={() => {
              setDeckFilter('due');
              setIsFlipped(false);
            }}
          >
            Due ({dueCount})
          </button>
          <button
            type="button"
            className={deckFilter === 'all' ? 'active' : ''}
            onClick={() => {
              setDeckFilter('all');
              setIsFlipped(false);
            }}
          >
            All ({allCards.length})
          </button>
        </div>
      </div>

      {!activeCard ? (
        <div className="empty-pane">
          {deckFilter === 'due'
            ? 'Queue clear for today. Switch to ALL to review ahead.'
            : 'No flashcards stored yet.'}
        </div>
      ) : (
        <div className="flash-split">
          {/* Left Queue */}
          <div className="flash-queue">
            {visibleCards.map((card) => (
              <button
                key={card.attemptId}
                type="button"
                className={`flash-queue-row ${
                  card.attemptId === activeCard.attemptId ? 'selected' : ''
                }`}
                onClick={() => {
                  setSelectedId(card.attemptId);
                  setIsFlipped(false);
                }}
              >
                <div className="flash-q-title">{card.problemTitle}</div>
                <div className="flash-q-meta">
                  <span>{card.flashcard.topic}</span>
                  <span>{formatRelativeDueDate(card.flashcard.nextReview)}</span>
                </div>
              </button>
            ))}
          </div>

          {/* Right Stage */}
          <div className="flash-stage-pane">
            <div
              className={`flash-card-flat ${isFlipped ? 'back' : ''}`}
              role="button"
              tabIndex={0}
              onClick={() => setIsFlipped((prev) => !prev)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  setIsFlipped((prev) => !prev);
                }
              }}
            >
              <div className="flash-card-top">
                <span>
                  {isFlipped ? 'EXPLANATION' : 'PROMPT'} // {activeCard.flashcard.topic}
                </span>
                <span>
                  {isFlipped
                    ? `int=${activeCard.flashcard.intervalDays}d`
                    : formatRelativeDueDate(activeCard.flashcard.nextReview)}
                </span>
              </div>

              <div className="flash-card-text">
                {isFlipped ? activeCard.flashcard.back : activeCard.flashcard.front}
              </div>

              <div className="flash-card-foot">
                <span>{activeCard.problemTitle}</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <RotateCw size={11} strokeWidth={1.75} />
                  flip <kbd className="t-kbd">Space</kbd>
                </span>
              </div>
            </div>

            <div className="flash-controls">
              <div className="rating-strip">
                {(['Again', 'Good', 'Easy'] as ReviewRating[]).map((rating, idx) => {
                  const nextDays = getNextIntervalDays(
                    activeCard.flashcard.intervalDays,
                    rating,
                  );
                  const cls =
                    rating === 'Again'
                      ? 'rate-again'
                      : rating === 'Good'
                        ? 'rate-good'
                        : 'rate-easy';
                  return (
                    <button
                      key={rating}
                      type="button"
                      disabled={saving}
                      className={`rate-flat ${cls}`}
                      onClick={() => handleRate(rating)}
                    >
                      <kbd className="t-kbd">{idx + 1}</kbd>
                      <span>{rating}</span>
                      <span style={{ fontWeight: 500, opacity: 0.78 }}>
                        {nextDays}d
                      </span>
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {similarForCard.length > 0 && (
                  <button
                    type="button"
                    className="ide-btn"
                    onClick={() => setShowSimilar((prev) => !prev)}
                  >
                    [PRACTICE SIMILAR]
                  </button>
                )}
                <a
                  className="ide-btn"
                  href={activeCard.problemUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setShowSimilar(true)}
                >
                  <span>Retry on LeetCode</span>
                  <ArrowUpRight size={12} strokeWidth={1.75} />
                </a>
              </div>
            </div>

            {(showSimilar || isFlipped) && similarForCard.length > 0 && (
              <div className="diff-panel">
                <div
                  className="diff-header"
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span>
                    SIMILAR // {activeCard.flashcard.topic.toUpperCase()}
                  </span>
                  {onPracticeTopic && (
                    <button
                      type="button"
                      className="ide-btn"
                      style={{ padding: '2px 7px', fontSize: 10 }}
                      onClick={() => onPracticeTopic(activeCard.flashcard.topic)}
                    >
                      Open in SHEETS
                    </button>
                  )}
                </div>
                <div className="similar-list">
                  {similarForCard.map((prob) => (
                    <div className="similar-row" key={prob.id}>
                      <div className="similar-row-left">
                        <span className={`diff-tag diff-${prob.difficulty}`}>
                          {prob.difficulty[0]}
                        </span>
                        <span style={{ color: '#0f172a' }}>{prob.title}</span>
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
        </div>
      )}
    </section>
  );
}
