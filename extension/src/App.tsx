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
import PetSprite from './components/PetSprite';
import {
  computeActiveStreak,
  isFlashcardDueToday,
  seedMockDataIfEmpty,
  subscribeToAttemptChanges,
} from './storage/attemptsStorage';
import {
  DEFAULT_PET_PREFERENCES,
  getPetPreferences,
  subscribeToPetPreferences,
  type PetPreferences,
} from './storage/petStorage';
import type { Attempt } from './types/attempt';

type BackendStatus = 'idle' | 'checking' | 'online' | 'offline';

interface AiHealthInfo {
  configuredProvider: string;
  activeProvider: 'ollama' | 'mock' | 'offline';
  available: boolean;
  ollamaReachable: boolean;
  message: string;
}

const BACKEND_HEALTH_URL = 'http://127.0.0.1:8000/health';
const HEALTH_TIMEOUT_MS = 2500;

function parseAiHealth(raw: unknown): AiHealthInfo | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const active =
    obj.active_provider === 'ollama' ||
    obj.active_provider === 'mock' ||
    obj.active_provider === 'offline'
      ? obj.active_provider
      : 'offline';
  return {
    configuredProvider:
      typeof obj.configured_provider === 'string'
        ? obj.configured_provider
        : 'unknown',
    activeProvider: active,
    available: Boolean(obj.available),
    ollamaReachable: Boolean(obj.ollama_reachable),
    message: typeof obj.message === 'string' ? obj.message : '',
  };
}

function App() {
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [petPrefs, setPetPrefs] = useState<PetPreferences>(DEFAULT_PET_PREFERENCES);
  const [backendStatus, setBackendStatus] = useState<BackendStatus>('idle');
  const [backendMessage, setBackendMessage] = useState<string>('');
  const [aiHealth, setAiHealth] = useState<AiHealthInfo | null>(null);

  useEffect(() => {
    let active = true;
    seedMockDataIfEmpty().then(({ attempts: loaded }) => {
      if (active) setAttempts(loaded);
    });
    getPetPreferences().then((loaded) => {
      if (active) setPetPrefs(loaded);
    });
    const unsubscribe = subscribeToAttemptChanges((next) => {
      if (active) setAttempts(next);
    });
    const unsubscribePet = subscribeToPetPreferences((next) => {
      if (active) setPetPrefs(next);
    });
    return () => {
      active = false;
      unsubscribe();
      unsubscribePet();
    };
  }, []);

  function openDashboard() {
    const dashboardPath = 'dashboard.html';
    if (globalThis.chrome?.tabs?.create && globalThis.chrome?.runtime?.getURL) {
      const dashboardUrl = globalThis.chrome.runtime.getURL(dashboardPath);
      globalThis.chrome.tabs.create({ url: dashboardUrl }, () => {
        const lastError = globalThis.chrome?.runtime?.lastError;
        if (lastError?.message) {
          setBackendMessage(`Could not open dashboard: ${lastError.message}`);
        }
      });
      return;
    }
    // Fallback only for local Vite dev preview outside Chrome extension context
    window.open(dashboardPath, '_blank', 'noopener,noreferrer');
  }

  async function checkBackend() {
    setBackendStatus('checking');
    setBackendMessage('');
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), HEALTH_TIMEOUT_MS);
    try {
      const res = await fetch(BACKEND_HEALTH_URL, {
        method: 'GET',
        signal: controller.signal,
      });

      if (!res.ok) {
        setAiHealth(null);
        setBackendStatus('offline');
        setBackendMessage(
          res.status >= 500
            ? 'Backend returned a server error.'
            : `Backend returned HTTP ${res.status}.`,
        );
        return;
      }

      let data: unknown;
      try {
        data = await res.json();
      } catch {
        setAiHealth(null);
        setBackendStatus('offline');
        setBackendMessage('Backend returned an invalid JSON health response.');
        return;
      }

      if (!data || typeof data !== 'object') {
        setAiHealth(null);
        setBackendStatus('offline');
        setBackendMessage('Backend returned an invalid health response.');
        return;
      }

      const payload = data as Record<string, unknown>;
      const isHealthy =
        payload.status === 'healthy' && payload.application === 'Toodle';

      if (!isHealthy) {
        setAiHealth(null);
        setBackendStatus('offline');
        setBackendMessage('Backend did not report a healthy Toodle status.');
        return;
      }

      const parsedAi = parseAiHealth(payload.ai);
      setAiHealth(parsedAi);
      setBackendStatus('online');
      setBackendMessage(
        parsedAi && parsedAi.activeProvider === 'offline'
          ? 'Backend online (AI offline; static analysis available).'
          : '',
      );
    } catch (error) {
      setAiHealth(null);
      setBackendStatus('offline');
      if (error instanceof DOMException && error.name === 'AbortError') {
        setBackendMessage('Backend health check timed out.');
      } else {
        setBackendMessage('Backend not running or connection refused.');
      }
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

  const backendIndicator =
    backendStatus === 'online'
      ? 'Online'
      : backendStatus === 'offline'
        ? 'Offline'
        : backendStatus === 'checking'
          ? 'Checking...'
          : 'Not checked';

  const providerDisplay = (() => {
    if (backendStatus !== 'online' || !aiHealth) {
      return {
        label: 'Unknown',
        status: 'Not verified',
        description:
          backendStatus === 'offline'
            ? 'Cannot verify AI provider while backend is unreachable.'
            : 'Run Check Backend to verify backend and AI provider status.',
      };
    }
    if (
      aiHealth.activeProvider === 'ollama' &&
      aiHealth.available &&
      aiHealth.ollamaReachable
    ) {
      return {
        label: 'Ollama',
        status: 'Local AI available',
        description: 'Toodle is using its configured local AI model.',
      };
    }
    if (aiHealth.activeProvider === 'mock') {
      return {
        label: 'Mock',
        status: 'Testing mode',
        description:
          'Toodle is returning mock analysis, not genuine AI-generated feedback.',
      };
    }
    return {
      label: 'Offline',
      status: 'AI unavailable',
      description:
        'AI analysis is unavailable. Static code analysis may still work.',
    };
  })();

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

      {/* Latest Capture + Companion Readout */}
      <section className="popup-band">
        <div className="popup-latest-row">
          <div style={{ minWidth: 0, flex: 1 }}>
            <span className="eyebrow">LATEST SPELL</span>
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
          </div>
          {petPrefs.enabled && (
            <div title={`Companion: ${petPrefs.animal}`} style={{ flexShrink: 0 }}>
              <PetSprite animal={petPrefs.animal} state="idle" mood="focused" size={28} />
            </div>
          )}
        </div>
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
        {backendMessage && (
          <p className="popup-muted" role="status">
            {backendMessage}
          </p>
        )}
      </section>

      {/* Separate Backend & AI Provider Status Readout */}
      <section className="popup-band" aria-label="System status">
        <span className="eyebrow">SYSTEM STATUS</span>
        <div className="popup-latest-row">
          <span className="popup-muted">Backend</span>
          <strong className="popup-latest-title">{backendIndicator}</strong>
        </div>
        <div className="popup-latest-row">
          <span className="popup-muted">AI Provider</span>
          <strong className="popup-latest-title">
            {providerDisplay.label} · {providerDisplay.status}
          </strong>
        </div>
        <p className="popup-muted">{providerDisplay.description}</p>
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
