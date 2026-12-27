import { useState } from 'react';
import type { Attempt } from '../types/attempt';
import type { PetPreferences } from '../storage/petStorage';
import {
  getGoogleOAuthUrl,
  isSupabaseConfigured,
  loadSession,
  signInWithEmail,
  signOut,
  signUpWithEmail,
  syncLocalMetadataToCloud,
  type SupabaseSession,
} from '../storage/supabaseClient';

interface AuthSyncPanelProps {
  attempts: Attempt[];
  completedSheetIds: string[];
  petPrefs: PetPreferences;
}

export default function AuthSyncPanel({
  attempts,
  completedSheetIds,
  petPrefs,
}: AuthSyncPanelProps) {
  const configured = isSupabaseConfigured();
  const [session, setSession] = useState<SupabaseSession | null>(() => loadSession());
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string>('');
  const [error, setError] = useState<string>('');

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setStatus('');
    try {
      if (mode === 'login') {
        const next = await signInWithEmail(email.trim(), password);
        setSession(next);
        setPassword('');
        setStatus('Signed in. Local data stays on this device until you choose to sync.');
      } else {
        const res = await signUpWithEmail(email.trim(), password);
        if (res.session) setSession(res.session);
        setPassword('');
        setStatus(res.message);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSync() {
    if (!session) return;
    setBusy(true);
    setError('');
    setStatus('');
    try {
      const result = await syncLocalMetadataToCloud(
        session,
        attempts,
        completedSheetIds,
        petPrefs,
      );
      setStatus(
        `Synced metadata: ${result.attemptsSynced} attempt(s), ${result.sheetsSynced} quest(s), and pet preferences. No source code was uploaded.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cloud sync failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    setBusy(true);
    await signOut(session);
    setSession(null);
    setStatus('Signed out. Local-first mode remains active.');
    setError('');
    setBusy(false);
  }

  return (
    <section className="workspace-band" aria-label="Academy Account & Cloud Sync">
      <div className="band-header">
        <div>
          <span className="band-title" style={{ display: 'block' }}>
            Academy Account &amp; Cloud Sync
          </span>
          <span className="band-meta" style={{ fontSize: 11 }}>
            Optional Supabase sync · Metadata only (never uploads source code)
          </span>
        </div>
        <span className="mono" style={{ fontSize: 10.5, color: session ? '#34d399' : '#c9bfab' }}>
          {session ? `Signed in · ${session.user.email || 'Scholar'}` : 'Local-first mode'}
        </span>
      </div>

      <div style={{ padding: '14px 16px' }}>
        {!configured ? (
          <p className="mono" style={{ fontSize: 11.5, color: '#c9bfab', margin: 0 }}>
            Cloud sync is optional and not yet configured. Add <code>VITE_SUPABASE_URL</code> and{' '}
            <code>VITE_SUPABASE_ANON_KEY</code> to <code>extension/.env</code> to enable account sign-in.
          </p>
        ) : session ? (
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <button type="button" className="ide-btn ide-btn-primary" disabled={busy} onClick={handleSync}>
              {busy ? 'Syncing...' : 'Sync Local Metadata to Cloud'}
            </button>
            <button type="button" className="ide-btn ide-btn-danger" disabled={busy} onClick={handleLogout}>
              Sign Out
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}
          >
            <div className="mini-toggle" role="group" aria-label="Auth mode">
              <button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>
                Login
              </button>
              <button type="button" className={mode === 'signup' ? 'active' : ''} onClick={() => setMode('signup')}>
                Register
              </button>
            </div>
            <input
              type="email"
              required
              className="inspector-input"
              placeholder="email@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{ maxWidth: 200 }}
            />
            <input
              type="password"
              required
              minLength={6}
              className="inspector-input"
              placeholder="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{ maxWidth: 160 }}
            />
            <button type="submit" className="ide-btn ide-btn-primary" disabled={busy}>
              {busy ? '...' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
            <a className="ide-btn" href={getGoogleOAuthUrl()} rel="noopener noreferrer">
              Sign in with Google
            </a>
          </form>
        )}

        {status && (
          <p className="mono" role="status" style={{ fontSize: 11, color: '#34d399', margin: '10px 0 0' }}>
            {status}
          </p>
        )}
        {error && (
          <p className="mono" role="alert" style={{ fontSize: 11, color: '#fda4af', margin: '10px 0 0' }}>
            {error}
          </p>
        )}
      </div>
    </section>
  );
}
