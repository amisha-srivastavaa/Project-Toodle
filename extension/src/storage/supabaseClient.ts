import type { Attempt } from '../types/attempt';
import type { PetPreferences } from './petStorage';

export interface SupabaseSession {
  access_token: string;
  refresh_token?: string;
  expires_at?: number;
  user: {
    id: string;
    email?: string;
  };
}

export const SUPABASE_SESSION_KEY = 'toodle_supabase_session';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

function authHeaders(accessToken?: string): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: SUPABASE_ANON_KEY,
    'Content-Type': 'application/json',
  };
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  return headers;
}

export function saveSession(session: SupabaseSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(SUPABASE_SESSION_KEY);
    } else {
      localStorage.setItem(SUPABASE_SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // ignore storage errors
  }
}

export function loadSession(): SupabaseSession | null {
  try {
    const raw = localStorage.getItem(SUPABASE_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SupabaseSession;
    if (!parsed?.access_token || !parsed?.user?.id) return null;
    if (parsed.expires_at && parsed.expires_at <= Math.floor(Date.now() / 1000)) {
      saveSession(null);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function getGoogleOAuthUrl(redirectTo?: string): string {
  const target = redirectTo || window.location.origin + window.location.pathname;
  return `${SUPABASE_URL}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(target)}`;
}

export async function signInWithEmail(
  email: string,
  password: string,
): Promise<SupabaseSession> {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  }
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.access_token || !data?.user?.id) {
    throw new Error(data?.error_description || data?.msg || 'Sign in failed.');
  }
  const session: SupabaseSession = {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at:
      typeof data.expires_in === 'number'
        ? Math.floor(Date.now() / 1000) + data.expires_in
        : undefined,
    user: { id: data.user.id, email: data.user.email },
  };
  saveSession(session);
  return session;
}

export async function signUpWithEmail(
  email: string,
  password: string,
): Promise<{ session: SupabaseSession | null; message: string }> {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  }
  const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error_description || data?.msg || 'Registration failed.');
  }
  if (data?.access_token && data?.user?.id) {
    const session: SupabaseSession = {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      user: { id: data.user.id, email: data.user.email },
    };
    saveSession(session);
    return { session, message: 'Account created and signed in.' };
  }
  return {
    session: null,
    message: 'Account created. Check your email to confirm before signing in.',
  };
}

export async function signOut(session: SupabaseSession | null): Promise<void> {
  if (session?.access_token && isSupabaseConfigured()) {
    try {
      await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
        method: 'POST',
        headers: authHeaders(session.access_token),
      });
    } catch {
      // always clear local session even when offline
    }
  }
  saveSession(null);
}

/** Sync ONLY learning metadata (NEVER source code) using user-scoped RLS token. */
export async function syncLocalMetadataToCloud(
  session: SupabaseSession,
  attempts: Attempt[],
  completedSheetIds: string[],
  petPrefs: PetPreferences,
): Promise<{ attemptsSynced: number; sheetsSynced: number }> {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase is not configured.');
  }
  const headers = {
    ...authHeaders(session.access_token),
    Prefer: 'resolution=merge-duplicates,return=minimal',
  };

  // 1. Pet preferences (idempotent upsert per user_id)
  const petRes = await fetch(`${SUPABASE_URL}/rest/v1/pet_preferences?on_conflict=user_id`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      user_id: session.user.id,
      animal: petPrefs.animal,
      enabled: petPrefs.enabled,
      movement_mode: petPrefs.movementMode,
      updated_at: new Date().toISOString(),
    }),
  });
  if (!petRes.ok) {
    throw new Error(`Pet preference sync failed (HTTP ${petRes.status}).`);
  }

  // 2. Sheet progress metadata (canonical per user + sheet + question)
  const sheetRows = completedSheetIds.map((qid) => ({
    user_id: session.user.id,
    sheet_id: 'canonical',
    question_id: qid,
    completed: true,
    updated_at: new Date().toISOString(),
  }));
  if (sheetRows.length > 0) {
    const sheetRes = await fetch(
      `${SUPABASE_URL}/rest/v1/sheet_progress?on_conflict=user_id,sheet_id,question_id`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify(sheetRows),
      },
    );
    if (!sheetRes.ok) {
      throw new Error(`Sheet progress sync failed (HTTP ${sheetRes.status}).`);
    }
  }

  // 3. Attempts metadata ONLY (explicitly NO source code fields)
  const realAttempts = attempts.filter((a) => !a.isMock);
  const attemptRows = realAttempts.map((a) => ({
    user_id: session.user.id,
    problem_id: a.problem.url || a.problem.title,
    problem_title: a.problem.title,
    platform: a.problem.platform || 'LeetCode',
    topic: a.problem.topics?.[0] || null,
    language: 'unknown',
    verdict: a.verdict || 'UNKNOWN',
    hint_level: a.hintLevelReached || 1,
    attempted_at: a.timestamp,
  }));
  if (attemptRows.length > 0) {
    const attRes = await fetch(`${SUPABASE_URL}/rest/v1/attempts`, {
      method: 'POST',
      headers,
      body: JSON.stringify(attemptRows),
    });
    if (!attRes.ok) {
      throw new Error(`Attempts sync failed (HTTP ${attRes.status}).`);
    }
  }

  return { attemptsSynced: attemptRows.length, sheetsSynced: sheetRows.length };
}
