import { useEffect, useMemo, useRef, useState } from 'react';
import type { Attempt } from '../types/attempt';
import { findSimilarProblems, getWeakestTopic } from '../data/dsaSheets';

export type BotMood = 'celebrate' | 'debug' | 'nudge' | 'focused';
type PetState = 'walk' | 'idle' | 'happy' | 'sleep';

interface ToodleBotProps {
  attempts: Attempt[];
  completedSheetIds?: string[];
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

function PixelCatSvg({ state, mood }: { state: PetState; mood: BotMood }) {
  const eyeColor =
    mood === 'celebrate'
      ? '#10b981'
      : mood === 'debug'
        ? '#f43f5e'
        : mood === 'nudge'
          ? '#0ea5e9'
          : '#38bdf8';

  const collarColor = '#0ea5e9';
  const fur = '#0f172a';
  const furLight = '#334155';
  const innerEar = '#38bdf8';

  if (state === 'sleep') {
    return (
      <svg
        width="40"
        height="36"
        viewBox="0 0 24 20"
        fill="none"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        {/* Curled sleeping pixel cat */}
        <rect x="6" y="10" width="12" height="7" fill={fur} />
        <rect x="5" y="11" width="1" height="5" fill={fur} />
        <rect x="18" y="11" width="1" height="5" fill={fur} />
        <rect x="7" y="9" width="10" height="1" fill={furLight} />
        {/* Head tucked on left */}
        <rect x="6" y="8" width="2" height="2" fill={fur} />
        <rect x="10" y="8" width="2" height="2" fill={fur} />
        <rect x="7" y="9" width="1" height="1" fill={innerEar} />
        <rect x="10" y="9" width="1" height="1" fill={innerEar} />
        {/* Closed eyes */}
        <rect x="7" y="12" width="2" height="1" fill={eyeColor} />
        <rect x="10" y="12" width="1" height="1" fill={eyeColor} />
        {/* Collar accent */}
        <rect x="12" y="14" width="2" height="1" fill={collarColor} />
        {/* Wrapped tail */}
        <rect x="15" y="15" width="4" height="2" fill={furLight} />
        <rect x="18" y="14" width="1" height="1" fill={eyeColor} />
        {/* Ground contact shadow */}
        <rect x="5" y="17" width="14" height="1" fill="rgba(15, 23, 42, 0.14)" />
      </svg>
    );
  }

  return (
    <svg
      width="40"
      height="40"
      viewBox="0 0 24 24"
      fill="none"
      shapeRendering="crispEdges"
      className={state === 'walk' ? 'pet-svg-walk' : ''}
      aria-hidden="true"
    >
      {/* Tail (left side; flips with container scaleX) */}
      <g className={state === 'walk' ? 'pet-tail-walk' : 'pet-tail-idle'}>
        <rect x="4" y="13" width="2" height="5" fill={fur} />
        <rect x="3" y="11" width="2" height="3" fill={fur} />
        <rect x="2" y="10" width="2" height="2" fill={furLight} />
        <rect x="2" y="10" width="1" height="1" fill={eyeColor} />
      </g>

      {/* Ears (perk up slightly on happy) */}
      <g className={state === 'happy' ? 'pet-ears-perk' : ''}>
        <rect x="8" y="4" width="2" height="3" fill={fur} />
        <rect x="9" y="5" width="1" height="2" fill={innerEar} />
        <rect x="14" y="4" width="2" height="3" fill={fur} />
        <rect x="14" y="5" width="1" height="2" fill={innerEar} />
      </g>

      {/* Head */}
      <rect x="8" y="6" width="8" height="6" fill={fur} />
      <rect x="7" y="7" width="1" height="4" fill={fur} />
      <rect x="16" y="7" width="1" height="4" fill={fur} />
      <rect x="9" y="6" width="6" height="1" fill={furLight} />

      {/* Eyes */}
      <g className="pet-eyes">
        <rect x="9" y="8" width="2" height="2" fill={eyeColor} />
        <rect x="13" y="8" width="2" height="2" fill={eyeColor} />
        {/* Tiny pixel glint */}
        <rect x="9" y="8" width="1" height="1" fill="#e0f2fe" />
        <rect x="13" y="8" width="1" height="1" fill="#e0f2fe" />
      </g>

      {/* Nose */}
      <rect x="11.5" y="10.2" width="1" height="1" fill="#94a3b8" />

      {/* Light-blue Collar + Bell */}
      <rect x="8" y="12" width="8" height="1.5" fill={collarColor} />
      <rect x="11.5" y="13" width="1.5" height="1.5" fill="#bae6fd" />

      {/* Torso */}
      <rect x="7" y="13.5" width="10" height="6" fill={fur} />
      <rect x="6" y="14.5" width="1" height="4" fill={fur} />
      <rect x="17" y="14.5" width="1" height="4" fill={fur} />
      {/* Subtle belly patch */}
      <rect x="10" y="15" width="4" height="3.5" fill="#1e293b" />

      {/* Paws — alternating when walking */}
      <g className={state === 'walk' ? 'pet-paw-a' : ''}>
        <rect x="7" y="19.5" width="2.5" height="2.5" fill={fur} />
        <rect x="7" y="21" width="2.5" height="1" fill={furLight} />
      </g>
      <g className={state === 'walk' ? 'pet-paw-b' : ''}>
        <rect x="14.5" y="19.5" width="2.5" height="2.5" fill={fur} />
        <rect x="14.5" y="21" width="2.5" height="1" fill={furLight} />
      </g>

      {/* Ground contact shadow */}
      <rect x="6" y="22.5" width="12" height="1" fill="rgba(15, 23, 42, 0.14)" />
    </svg>
  );
}

const EDGE_MARGIN = 28;
const PET_WIDTH = 42;

function clampX(value: number): number {
  const maxX = Math.max(EDGE_MARGIN, window.innerWidth - PET_WIDTH - EDGE_MARGIN);
  return Math.min(maxX, Math.max(EDGE_MARGIN, value));
}

export default function ToodleBot({
  attempts,
  completedSheetIds = [],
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
  const [facing, setFacing] = useState<'left' | 'right'>('left');
  const [petState, setPetState] = useState<PetState>('idle');
  const [sleeping, setSleeping] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [bubbleOpen, setBubbleOpen] = useState(true);
  const [msgIndex, setMsgIndex] = useState(0);

  const xRef = useRef(x);
  const targetXRef = useRef<number | null>(null);
  const modeUntilRef = useRef<number>(0);
  const bubbleTimerRef = useRef<number | null>(null);
  const draggingRef = useRef(false);
  const dragOffsetRef = useRef(0);
  const movedDuringDragRef = useRef(false);

  useEffect(() => {
    xRef.current = x;
  }, [x]);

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
    }
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Roaming animation loop along the bottom edge
  useEffect(() => {
    if (sleeping) return;

    let rafId = 0;
    let lastTime = performance.now();
    if (modeUntilRef.current === 0) {
      modeUntilRef.current = lastTime + 2600;
    }

    function step(now: number) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (hovered || bubbleOpen || draggingRef.current) {
        if (petState === 'walk') setPetState('idle');
        rafId = requestAnimationFrame(step);
        return;
      }

      if (targetXRef.current !== null) {
        const diff = targetXRef.current - xRef.current;
        const speed = 44; // px/sec gentle stroll
        if (Math.abs(diff) <= 2) {
          targetXRef.current = null;
          setPetState('idle');
          modeUntilRef.current = now + 2600 + Math.random() * 4200;
        } else {
          const dir = diff > 0 ? 1 : -1;
          setFacing(dir > 0 ? 'right' : 'left');
          const next = clampX(xRef.current + dir * speed * dt);
          xRef.current = next;
          setX(next);
          if (petState !== 'walk' && petState !== 'happy') setPetState('walk');
        }
      } else if (now >= modeUntilRef.current) {
        const maxX = Math.max(EDGE_MARGIN, window.innerWidth - PET_WIDTH - EDGE_MARGIN);
        const minJump = 110;
        let candidate = EDGE_MARGIN + Math.random() * (maxX - EDGE_MARGIN);
        if (Math.abs(candidate - xRef.current) < minJump) {
          candidate = xRef.current > (EDGE_MARGIN + maxX) / 2 ? EDGE_MARGIN + 60 : maxX - 60;
        }
        targetXRef.current = clampX(candidate);
        setFacing(targetXRef.current > xRef.current ? 'right' : 'left');
        setPetState('walk');
      }

      rafId = requestAnimationFrame(step);
    }

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [bubbleOpen, hovered, petState, sleeping]);

  function handlePointerDown(event: React.PointerEvent<HTMLButtonElement>) {
    draggingRef.current = true;
    movedDuringDragRef.current = false;
    dragOffsetRef.current = event.clientX - xRef.current;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: React.PointerEvent<HTMLButtonElement>) {
    if (!draggingRef.current) return;
    const nextX = clampX(event.clientX - dragOffsetRef.current);
    if (Math.abs(nextX - xRef.current) > 3) {
      movedDuringDragRef.current = true;
      setFacing(nextX > xRef.current ? 'right' : 'left');
      xRef.current = nextX;
      setX(nextX);
      targetXRef.current = null;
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

  return (
    <div
      className="pet-anchor"
      style={{ left: `${x}px` }}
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

      {/* Transparent pixel-art cat sprite */}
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
        aria-label={sleeping ? 'Wake TOODLE cat' : 'Interact with TOODLE cat (click for reminder, drag to move)'}
        title="Click for reminder · drag to move"
      >
        <PixelCatSvg state={effectiveState} mood={activePrompt.mood} />
      </button>
    </div>
  );
}
