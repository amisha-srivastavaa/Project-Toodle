import { useEffect, useRef, useState } from 'react';

type CursorMode = 'default' | 'button' | 'link' | 'interactive' | 'grabbing' | 'hidden';

const NATIVE_CURSOR_SELECTOR =
  'input, textarea, select, [contenteditable="true"], .monaco-editor';

function detectMode(target: EventTarget | null): CursorMode {
  if (!(target instanceof Element)) return 'default';
  if (target.closest(NATIVE_CURSOR_SELECTOR)) return 'hidden';
  if (target.closest('a[href]')) return 'link';
  if (target.closest('button, [role="button"], [role="switch"]')) return 'button';
  if (target.closest('[role="option"], [role="checkbox"], summary')) return 'interactive';
  return 'default';
}

export default function SweCursor() {
  const [enabled] = useState(() => {
    if (typeof window === 'undefined') return false;
    const finePointer = window.matchMedia?.('(pointer: fine)').matches ?? false;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    return finePointer && !reduced;
  });
  const [mode, setMode] = useState<CursorMode>('hidden');
  const dotRef = useRef<HTMLDivElement | null>(null);
  const posRef = useRef({ x: -100, y: -100, tx: -100, ty: -100 });

  useEffect(() => {
    if (!enabled) return;
    let rafId = 0;

    function animate() {
      const p = posRef.current;
      p.x += (p.tx - p.x) * 0.24;
      p.y += (p.ty - p.y) * 0.24;
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
      }
      rafId = requestAnimationFrame(animate);
    }

    function handleMove(event: PointerEvent) {
      posRef.current.tx = event.clientX;
      posRef.current.ty = event.clientY;
      setMode((prev) => (prev === 'grabbing' ? 'grabbing' : detectMode(event.target)));
    }

    function handleDown(event: PointerEvent) {
      const next = detectMode(event.target);
      if (next !== 'hidden') setMode('grabbing');
    }

    function handleUp(event: PointerEvent) {
      setMode(detectMode(event.target));
    }

    function handleLeave() {
      setMode('hidden');
    }

    rafId = requestAnimationFrame(animate);
    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerdown', handleDown, { passive: true });
    window.addEventListener('pointerup', handleUp, { passive: true });
    document.addEventListener('mouseleave', handleLeave);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerdown', handleDown);
      window.removeEventListener('pointerup', handleUp);
      document.removeEventListener('mouseleave', handleLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={dotRef}
      className={`swe-cursor swe-cursor-${mode}`}
      aria-hidden="true"
    >
      <span className="swe-cursor-glyph">&gt;_</span>
    </div>
  );
}
