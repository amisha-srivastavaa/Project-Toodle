import { useState, useEffect } from 'react';
import {
  Activity,
  ArrowUpRight,
  GitBranch,
  Layers,
  LayoutDashboard,
  Terminal,
} from 'lucide-react';
import './App.css';

import Header from './components/Header';
import {
  computeActiveStreak,
  isFlashcardDueToday,
  seedMockDataIfEmpty,
  subscribeToAttemptChanges,
} from './storage/attemptsStorage';
import type { Attempt } from './types/attempt';

type BackendStatus = 'idle' | 'checking' | 'online' | 'offline';

function App() {
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [backendStatus, setBackendStatus] = useState<BackendStatus>('idle');

  useEffect(() => {
    let active = true;
    seedMockDataIfEmpty().then(({ attempts: loaded }) => {
      if (active) setAttempts(loaded);
    });
    const unsubscribe = subscribeToAttemptChanges((next) => {
      if (active) setAttempts(next);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  function openDashboard() {
    const dashboardPath = 'dashboard.html';
    if (globalThis.chrome?.tabs?.create && globalThis.chrome?.runtime?.getURL) {
      globalThis.chrome.tabs.create({
        url: globalThis.chrome.runtime.getURL(dashboardPath),
      });
      return;
    }
    window.open(dashboardPath, '_blank', 'noopener,noreferrer');
  }

  async function checkBackend() {
    setBackendStatus('checking');
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 2500);
    try {
      const res = await fetch('http://127.0.0.1:8000/openapi.json', {
        method: 'GET',
        signal: controller.signal,
      });
      setBackendStatus(res.ok ? 'online' : 'offline');
    } catch {
      setBackendStatus('offline');
    } finally {
      window.clearTimeout(timer);
    }
  }

  const dueCount = attempts.filter(
    (a) => a.flashcard && isFlashcardDueToday(a.flashcard.nextReview),
  ).length;
  const activeStreak = computeActiveStreak(attempts);
  const avgHint = attempts.length
    ? (
        attempts.reduce((sum, a) => sum + a.hintLevelReached, 0) /
        attempts.length
      ).toFixed(2)
    : '0.00';
  const latest = attempts[0];

  const backendLabel =
    backendStatus === 'checking'
      ? 'CHECKING...'
      : backendStatus === 'online'
        ? 'BACKEND // ONLINE'
        : backendStatus === 'offline'
          ? 'BACKEND // OFFLINE'
          : 'CHECK BACKEND';

  return (
    <main className="toodle-shell">
      <Header
        statusLabel={attempts.length ? `${attempts.length} logged` : 'ready'}
      />

      {/* Inline Mini Telemetry Strip */}
      <section className="popup-telemetry" aria-label="Telemetry summary">
        <div className="popup-tel-cell">
          <span className="popup-tel-k">STREAK</span>
          <strong className="popup-tel-v accent">{activeStreak}d</strong>
        </div>
        <div className="popup-tel-cell">
          <span className="popup-tel-k">DUE_CARDS</span>
          <strong className="popup-tel-v">{dueCount}</strong>
        </div>
        <div className="popup-tel-cell">
          <span className="popup-tel-k">AVG_HINT</span>
          <strong className="popup-tel-v">L{avgHint}</strong>
        </div>
      </section>

      {/* Latest Capture Readout */}
      <section className="popup-band">
        <span className="eyebrow">LATEST CAPTURE</span>
        {latest ? (
          <div className="popup-latest-row">
            <span className="popup-latest-title">{latest.problem.title}</span>
            <span className={`popup-verdict v-${latest.verdict}`}>
              {latest.verdict}
            </span>
          </div>
        ) : (
          <p className="popup-muted">
            Open any LeetCode problem and click TOODLE // ANALYSE.
          </p>
        )}
      </section>

      {/* Two Clean Bordered Actions */}
      <section className="popup-actions">
        <button
          type="button"
          className="popup-btn-primary"
          onClick={openDashboard}
        >
          <span className="popup-btn-left">
            <LayoutDashboard size={14} strokeWidth={1.75} />
            <span>OPEN DASHBOARD</span>
          </span>
          <ArrowUpRight size={14} strokeWidth={1.75} />
        </button>

        <button
          type="button"
          className={`popup-btn-secondary ${
            backendStatus === 'online'
              ? 'is-online'
              : backendStatus === 'offline'
                ? 'is-offline'
                : ''
          }`}
          onClick={checkBackend}
          disabled={backendStatus === 'checking'}
        >
          <span className="popup-btn-left">
            <Activity size={13} strokeWidth={1.75} />
            <span>{backendLabel}</span>
          </span>
          <span className="popup-port">127.0.0.1:8000</span>
        </button>
      </section>

      {/* Pipeline Summary */}
      <section className="features">
        <h3>MENTOR PIPELINE</h3>
        <div className="feature-list">
          <div className="feature-row">
            <Terminal size={12} strokeWidth={1.75} className="feature-icon" />
            <span>Static + AI fault diagnosis on LeetCode</span>
          </div>
          <div className="feature-row">
            <GitBranch size={12} strokeWidth={1.75} className="feature-icon" />
            <span>4-level progressive hint stepper</span>
          </div>
          <div className="feature-row">
            <Layers size={12} strokeWidth={1.75} className="feature-icon" />
            <span>Local spaced-repetition + DSA sheets</span>
          </div>
        </div>
      </section>

      <footer className="popup-footer">
        <span>TOODLE v1.0.0</span>
        <span>storage:local</span>
      </footer>
    </main>
  );
}

export default App;
