# Toodle Database & Auth Architecture (Supabase PostgreSQL)

## 1. Data Policy
Toodle persists **learning metadata only**. Submitted source code, passwords, and API secrets are **never** stored in application tables.

## 2. Tables (`supabase/migrations/001_initial_schema.sql`)
- `public.profiles` — `id` (FK `auth.users`), `display_name`, `avatar_url`, timestamps.
- `public.attempts` — metadata only (`problem_id`, `problem_title`, `platform`, `topic`, `language`, `verdict`, `hint_level`, `attempted_at`, `duration_seconds`).
- `public.sheet_progress` — `UNIQUE (user_id, sheet_id, question_id)`, `completed`, `bookmarked`.
- `public.flashcard_metadata` — `UNIQUE (user_id, card_id)`, `review_status`, `last_reviewed_at`, `review_count`, `next_review_at`.
- `public.pet_preferences` — `UNIQUE (user_id)`, `animal`, `enabled`, `movement_mode`.

## 3. Row Level Security (RLS)
Every table enables PostgreSQL RLS with `SELECT`, `INSERT`, `UPDATE`, and `DELETE` policies enforcing `auth.uid() = user_id` (or `auth.uid() = id` for `profiles`).

## 4. FastAPI JWT Verification (`backend/auth.py`)
- Verifies Supabase HS256 JWTs cryptographically using stdlib `hmac` + `hashlib` against `SUPABASE_JWT_SECRET`.
- Validates `alg`, signature, `exp`, `iss` (`SUPABASE_JWT_ISSUER`), `aud` (`SUPABASE_JWT_AUDIENCE`), and `sub`.
- Exposes protected test endpoint `GET /auth/me`.
- Existing `/`, `/health`, and `/analyze` endpoints remain compatible with the local-first Chrome extension.

## 5. Manual Supabase Setup Steps
1. Create a Supabase project and run `supabase/migrations/001_initial_schema.sql` in the SQL Editor.
2. Enable **Email/Password** and **Google OAuth** in **Authentication → Providers**.
3. Configure redirect URLs:
   - Dashboard / local dev: `http://127.0.0.1:5173`
   - Chrome extension OAuth: use `chrome.identity.getRedirectURL()` (`https://<extension-id>.chromiumapp.org/`).
4. Set `SUPABASE_URL`, `SUPABASE_JWT_SECRET`, `SUPABASE_JWT_ISSUER`, and `SUPABASE_JWT_AUDIENCE` in `backend/.env` (never commit `.env`).
5. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `extension/.env` (never put the service-role key in frontend env vars).

## 6. Local-First Compatibility
Existing `chrome.storage.local` / `localStorage` data is preserved and untouched. Cloud sync & migration are deferred to **Phase 19**.
