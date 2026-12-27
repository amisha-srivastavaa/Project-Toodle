-- TOODLE Phase 18: Supabase PostgreSQL Initial Schema & Row Level Security
-- Policy: Store learning metadata ONLY. NEVER store submitted source code or passwords.

-- 1. profiles (mirrors Supabase auth.users id)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    display_name TEXT,
    avatar_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. attempts (metadata only — NO source code columns)
CREATE TABLE IF NOT EXISTS public.attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    problem_id TEXT NOT NULL,
    problem_title TEXT NOT NULL,
    platform TEXT NOT NULL DEFAULT 'LeetCode',
    topic TEXT,
    language TEXT NOT NULL,
    verdict TEXT NOT NULL CHECK (verdict IN ('AC', 'WA', 'TLE', 'RE', 'UNKNOWN')),
    hint_level SMALLINT NOT NULL DEFAULT 1 CHECK (hint_level BETWEEN 1 AND 4),
    attempted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    duration_seconds INTEGER CHECK (duration_seconds IS NULL OR duration_seconds >= 0)
);
CREATE INDEX IF NOT EXISTS idx_attempts_user_time ON public.attempts (user_id, attempted_at DESC);
CREATE INDEX IF NOT EXISTS idx_attempts_user_topic ON public.attempts (user_id, topic);

-- 3. sheet_progress (canonical per user + sheet + question)
CREATE TABLE IF NOT EXISTS public.sheet_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    sheet_id TEXT NOT NULL,
    question_id TEXT NOT NULL,
    completed BOOLEAN NOT NULL DEFAULT FALSE,
    bookmarked BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, sheet_id, question_id)
);
CREATE INDEX IF NOT EXISTS idx_sheet_progress_user ON public.sheet_progress (user_id, sheet_id);

-- 4. flashcard_metadata (spaced-repetition metadata only)
CREATE TABLE IF NOT EXISTS public.flashcard_metadata (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    card_id TEXT NOT NULL,
    review_status TEXT NOT NULL DEFAULT 'new' CHECK (review_status IN ('new', 'learning', 'review')),
    last_reviewed_at TIMESTAMPTZ,
    review_count INTEGER NOT NULL DEFAULT 0 CHECK (review_count >= 0),
    next_review_at TIMESTAMPTZ,
    UNIQUE (user_id, card_id)
);
CREATE INDEX IF NOT EXISTS idx_flashcard_meta_user_due ON public.flashcard_metadata (user_id, next_review_at);

-- 5. pet_preferences (one row per user)
CREATE TABLE IF NOT EXISTS public.pet_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
    animal TEXT NOT NULL DEFAULT 'cat' CHECK (animal IN ('cat', 'bunny', 'fox')),
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    movement_mode TEXT NOT NULL DEFAULT 'roaming' CHECK (movement_mode IN ('roaming', 'stationary')),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =====================================================================
-- Row Level Security (RLS)
-- =====================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sheet_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flashcard_metadata ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pet_preferences ENABLE ROW LEVEL SECURITY;

-- profiles policies
CREATE POLICY "profiles_select_own" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_delete_own" ON public.profiles FOR DELETE USING (auth.uid() = id);

-- attempts policies
CREATE POLICY "attempts_select_own" ON public.attempts FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "attempts_insert_own" ON public.attempts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "attempts_update_own" ON public.attempts FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "attempts_delete_own" ON public.attempts FOR DELETE USING (auth.uid() = user_id);

-- sheet_progress policies
CREATE POLICY "sheet_progress_select_own" ON public.sheet_progress FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "sheet_progress_insert_own" ON public.sheet_progress FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "sheet_progress_update_own" ON public.sheet_progress FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "sheet_progress_delete_own" ON public.sheet_progress FOR DELETE USING (auth.uid() = user_id);

-- flashcard_metadata policies
CREATE POLICY "flashcard_meta_select_own" ON public.flashcard_metadata FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "flashcard_meta_insert_own" ON public.flashcard_metadata FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "flashcard_meta_update_own" ON public.flashcard_metadata FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "flashcard_meta_delete_own" ON public.flashcard_metadata FOR DELETE USING (auth.uid() = user_id);

-- pet_preferences policies
CREATE POLICY "pet_prefs_select_own" ON public.pet_preferences FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "pet_prefs_insert_own" ON public.pet_preferences FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "pet_prefs_update_own" ON public.pet_preferences FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "pet_prefs_delete_own" ON public.pet_preferences FOR DELETE USING (auth.uid() = user_id);
