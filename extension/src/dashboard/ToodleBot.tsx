import { useEffect, useMemo, useRef, useState } from 'react';
import type { Attempt } from '../types/attempt';
import { findSimilarProblems, getWeakestTopic } from '../data/dsaSheets';
import {
  DEFAULT_PET_PREFERENCES,
  type PetPreferences,
} from '../storage/petStorage';
import PetSprite from '../components/PetSprite';

export type BotMood = 'celebrate' | 'debug' | 'nudge' | 'focused';
type PetState = 'walk' | 'idle' | 'happy' | 'sleep';

interface ToodleBotProps {
  attempts: Attempt[];
  completedSheetIds?: string[];
  prefs?: PetPreferences;
  streak: number;
  avgHint: string;
  dueCards: number;
  onReviewDue: () => void;
  onInspectLast: () => void;
  onPracticeWeakTopic?: (topic: string) => void;
}

interface BotPrompt {
  text: string;
  mood: BotMood;
}

const EDGE_MARGIN = 28;
const PET_WIDTH = 42;
const PET_HEIGHT = 44;

function clampX(value: number): number {
  const maxX = Math.max(EDGE_MARGIN, window.innerWidth - PET_WIDTH - EDGE_MARGIN);
  return Math.min(maxX, Math.max(EDGE_MARGIN, value));
}

function clampY(value: number): number {
  const maxY = Math.max(72, window.innerHeight - PET_HEIGHT - 16);
  return Math.min(maxY, Math.max(72, value));
}

export default function ToodleBot({
  attempts,
  completedSheetIds = [],
  prefs = DEFAULT_PET_PREFERENCES,
  streak,
  avgHint,
  dueCards,
  onReviewDue,
  onInspectLast,
  onPracticeWeakTopic,
}: ToodleBotProps) {
  const [x, setX] = useState(() =>
    typeof window !== 'undefined' ? clampX(window.innerWidth - 150) : 820,
  );
  const [y, setY] = useState(() =>
    typeof window !== 'undefined' ? clampY(window.innerHeight - 64) : 600,
  );
  const [facing, setFacing] = useState<'left' | 'right'>('left');
  const [petState, setPetState] = useState<PetState>('idle');
  const [sleeping, setSleeping] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [bubbleOpen, setBubbleOpen] = useState(true);
  const [msgIndex, setMsgIndex] = useState(0);

  const xRef = useRef(x);
  const yRef = useRef(y);
  const targetXRef = useRef<number | null>(null);
  const targetYRef = useRef<number | null>(null);
  const modeUntilRef = useRef<number>(0);
  const bubbleTimerRef = useRef<number | null>(null);
  const draggingRef = useRef(false);
  const dragOffsetRef = useRef(0);
  const dragOffsetYRef = useRef(0);
  const movedDuringDragRef = useRef(false);

  useEffect(() => {
    xRef.current = x;
  }, [x]);

  useEffect(() => {
    yRef.current = y;
  }, [y]);

  const weakestTopicInfo = useMemo(() => {
    const weak = getWeakestTopic(attempts);
    if (!weak) return null;
    const match = findSimilarProblems({
      topics: [weak.topic],
      attempts,
      completedIds: completedSheetIds,
      limit: 1,
    })[0];
    return { ...weak, problem: match || null };
  }, [attempts, completedSheetIds]);

  const prompts = useMemo<BotPrompt[]>(() => {
    const list: BotPrompt[] = [];
    const latest = [...attempts].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    )[0];

    const avgHintNum = Number(avgHint);
    const tleCount = attempts.filter((a) => a.verdict === 'TLE').length;
    const waCount = attempts.filter((a) => a.verdict === 'WA').length;

    if (latest?.verdict === 'AC') {
      list.push({
        text: '> AC logged. clean submit.',
        mood: 'celebrate',
      });
    } else if (latest && (latest.verdict === 'WA' || latest.verdict === 'RE')) {
      list.push({
        text: `> stuck on ${latest.verdict}? check edge cases before hint 2.`,
        mood: 'debug',
      });
    } else if (latest?.verdict === 'TLE') {
      list.push({
        text: '> TLE pattern detected. check time complexity first.',
        mood: 'debug',
      });
    }

    if (dueCards > 0) {
      list.push({
        text: `> ${dueCards} flashcard${dueCards === 1 ? '' : 's'} due. quick 2m drill?`,
        mood: 'nudge',
      });
    }

    if (streak >= 3) {
      list.push({
        text: `> ${streak}d streak active. keep avg hint under L1.5.`,
        mood: 'focused',
      });
    }

    if (!Number.isNaN(avgHintNum) && attempts.length > 0) {
      list.push({
        text:
          avgHintNum <= 1.8
            ? `> avg hint L${avgHint} -> high solo independence.`
            : `> avg hint L${avgHint} -> aim for L1.5 next retry.`,
        mood: avgHintNum <= 1.8 ? 'celebrate' : 'focused',
      });
    }

    if (tleCount >= 2) {
      list.push({
        text: `> ${tleCount} TLEs logged. swap nested loop for map/window.`,
        mood: 'debug',
      });
    } else if (waCount >= 2) {
      list.push({
        text: `> ${waCount} WAs logged. dry-run boundary inputs.`,
        mood: 'debug',
      });
    }

    if (weakestTopicInfo?.problem) {
      list.push({
        text: `> weak topic ${weakestTopicInfo.topic}. try ${weakestTopicInfo.problem.title}.`,
        mood: 'nudge',
      });
    }

    if (list.length === 0) {
      list.push({
        text: '> ready. log a LeetCode attempt to calibrate.',
        mood: 'focused',
      });
    }

    return list;
  }, [attempts, avgHint, dueCards, streak, weakestTopicInfo]);

  const activePrompt = prompts[msgIndex % prompts.length];

  // Auto-hide initial nudge bubble after 4.5s unless hovered
  useEffect(() => {
    if (!bubbleOpen || hovered || sleeping) return;
    if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = window.setTimeout(() => {
      setBubbleOpen(false);
    }, 4500);
    return () => {
      if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
    };
  }, [bubbleOpen, hovered, msgIndex, sleeping]);

  // Keep inside viewport on resize
  useEffect(() => {
    function handleResize() {
      setX((prev) => clampX(prev));
      setY((prev) => clampY(prev));
    }
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Full-viewport gentle 2D roaming loop (respects enabled, mode, reduced motion, visibility)
  useEffect(() => {
    if (!prefs.enabled || prefs.movementMode === 'stationary' || sleeping) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();
    if (modeUntilRef.current === 0) {
      modeUntilRef.current = lastTime + 2600;
    }

    function step(now: number) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (document.hidden || hovered || bubbleOpen || draggingRef.current) {
        rafId = requestAnimationFrame(step);
        return;
      }

      if (targetXRef.current !== null && targetYRef.current !== null) {
        const dx = targetXRef.current - xRef.current;
        const dy = targetYRef.current - yRef.current;
        const dist = Math.hypot(dx, dy);
        const speed = 42; // px/sec gentle stroll
        if (dist <= 3) {
          targetXRef.current = null;
          targetYRef.current = null;
          setPetState('idle');
          modeUntilRef.current = now + 2600 + Math.random() * 4200;
        } else {
          const stepDist = Math.min(dist, speed * dt);
          const nx = clampX(xRef.current + (dx / dist) * stepDist);
          const ny = clampY(yRef.current + (dy / dist) * stepDist);
          if (Math.abs(dx) > 1) setFacing(dx > 0 ? 'right' : 'left');
          xRef.current = nx;
          yRef.current = ny;
          setX(nx);
          setY(ny);
          setPetState((prev) => (prev === 'happy' ? prev : 'walk'));
        }
      } else if (now >= modeUntilRef.current) {
        const maxX = Math.max(EDGE_MARGIN, window.innerWidth - PET_WIDTH - EDGE_MARGIN);
        const maxY = Math.max(72, window.innerHeight - PET_HEIGHT - 16);
        targetXRef.current = clampX(EDGE_MARGIN + Math.random() * (maxX - EDGE_MARGIN));
        targetYRef.current = clampY(72 + Math.random() * (maxY - 72));
        setFacing(targetXRef.current > xRef.current ? 'right' : 'left');
        setPetState('walk');
      }

      rafId = requestAnimationFrame(step);
    }

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [bubbleOpen, hovered, prefs.enabled, prefs.movementMode, sleeping]);

  function handlePointerDown(event: React.PointerEvent<HTMLButtonElement>) {
    draggingRef.current = true;
    movedDuringDragRef.current = false;
    dragOffsetRef.current = event.clientX - xRef.current;
    dragOffsetYRef.current = event.clientY - yRef.current;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: React.PointerEvent<HTMLButtonElement>) {
    if (!draggingRef.current) return;
    const nextX = clampX(event.clientX - dragOffsetRef.current);
    const nextY = clampY(event.clientY - dragOffsetYRef.current);
    if (Math.abs(nextX - xRef.current) > 3 || Math.abs(nextY - yRef.current) > 3) {
      movedDuringDragRef.current = true;
      if (Math.abs(nextX - xRef.current) > 1) {
        setFacing(nextX > xRef.current ? 'right' : 'left');
      }
      xRef.current = nextX;
      yRef.current = nextY;
      setX(nextX);
      setY(nextY);
      targetXRef.current = null;
      targetYRef.current = null;
    }
  }

  function handlePointerUp(event: React.PointerEvent<HTMLButtonElement>) {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  function handlePetClick() {
    if (movedDuringDragRef.current) {
      movedDuringDragRef.current = false;
      return;
    }
    if (sleeping) {
      setSleeping(false);
      setPetState('happy');
      setBubbleOpen(true);
      window.setTimeout(() => setPetState('idle'), 700);
      return;
    }
    setMsgIndex((idx) => (idx + 1) % prompts.length);
    setBubbleOpen(true);
    setPetState('happy');
    window.setTimeout(() => setPetState('idle'), 650);
  }

  function toggleSleep() {
    setSleeping((prev) => {
      const next = !prev;
      setPetState(next ? 'sleep' : 'idle');
      if (next) setBubbleOpen(false);
      return next;
    });
  }

  // Keep speech bubble inside viewport edges
  const alignRight = typeof window !== 'undefined' && x > window.innerWidth - 280;
  const effectiveState: PetState = sleeping ? 'sleep' : petState;

  if (!prefs.enabled) {
    return null;
  }

  return (
    <div
      className="pet-anchor"
      style={{ left: `${x}px`, top: `${y}px`, bottom: 'auto' }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* On-demand hairline speech bubble */}
      {bubbleOpen && !sleeping && (
        <div
          className={`pet-bubble ${alignRight ? 'align-right' : ''}`}
          role="status"
          aria-live="polite"
        >
          <p className="pet-bubble-text">{activePrompt.text}</p>
          <div className="pet-bubble-actions">
            {dueCards > 0 && (
              <button
                type="button"
                className="pet-action"
                onClick={onReviewDue}
              >
                [REVIEW DUE]
              </button>
            )}
            {attempts.length > 0 && (
              <button
                type="button"
                className="pet-action"
                onClick={onInspectLast}
              >
                [INSPECT LAST]
              </button>
            )}
            {weakestTopicInfo && onPracticeWeakTopic && (
              <button
                type="button"
                className="pet-action"
                onClick={() => onPracticeWeakTopic(weakestTopicInfo.topic)}
              >
                [PRACTICE]
              </button>
            )}
            <button
              type="button"
              className="pet-action pet-action-muted"
              onClick={toggleSleep}
            >
              [sleep]
            </button>
          </div>
        </div>
      )}

      {/* Tiny hover chip when sleeping or bubble hidden */}
      {!bubbleOpen && hovered && (
        <div className="pet-hover-chip">
          <button type="button" className="pet-action pet-action-muted" onClick={toggleSleep}>
            {sleeping ? '[roam]' : '[sleep]'}
          </button>
        </div>
      )}

      {/* Animated monospace Zzz when sleeping */}
      {sleeping && (
        <div className="pet-zzz" aria-hidden="true">
          <span>z</span>
          <span>Z</span>
        </div>
      )}

      {/* Subtle due-card dot when roaming */}
      {dueCards > 0 && !sleeping && !bubbleOpen && (
        <span className="pet-due-dot" aria-label={`${dueCards} cards due`} />
      )}

      {/* Transparent pixel-art companion sprite */}
      <button
        type="button"
        className={`pet-sprite-stage ${petState === 'happy' ? 'pet-happy' : ''}`}
        style={{
          transform: facing === 'right' ? 'scaleX(-1)' : 'scaleX(1)',
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onClick={handlePetClick}
        aria-label={sleeping ? `Wake TOODLE ${prefs.animal}` : `Interact with TOODLE ${prefs.animal} (click for reminder, drag to move)`}
        title="Click for reminder · drag to move"
      >
        <PetSprite animal={prefs.animal} state={effectiveState} mood={activePrompt.mood} />
      </button>
    </div>
  );
}
