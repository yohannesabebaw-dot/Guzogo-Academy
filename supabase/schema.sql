-- ============================================================================
-- GuzoGo Academy — Supabase PostgreSQL Schema (Additive & Non-Destructive)
-- Primary database for users, trainee progress, and trainer CMS overrides.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Authorized Users Directory
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE CHECK (email = lower(trim(email))),
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('trainee', 'trainer')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  cohort_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON public.users (email);
CREATE INDEX IF NOT EXISTS idx_users_role_status ON public.users (role, status);

-- 2. Isolated Per-Trainee Learning Progress
-- Keyed strictly by lowercase trimmed user_email PRIMARY KEY with ON DELETE CASCADE.
CREATE TABLE IF NOT EXISTS public.trainee_progress (
  user_email TEXT PRIMARY KEY REFERENCES public.users (email) ON DELETE CASCADE CHECK (user_email = lower(trim(user_email))),
  progress_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  last_active_at TIMESTAMPTZ DEFAULT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Safe additive column & nullability adjustment for existing tables (never drops data)
ALTER TABLE public.trainee_progress
  ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMPTZ DEFAULT NULL;
ALTER TABLE public.trainee_progress
  ALTER COLUMN last_active_at DROP NOT NULL;
ALTER TABLE public.trainee_progress
  ALTER COLUMN last_active_at DROP DEFAULT;

CREATE INDEX IF NOT EXISTS idx_trainee_progress_user_email
  ON public.trainee_progress (user_email);
CREATE INDEX IF NOT EXISTS idx_trainee_progress_last_active
  ON public.trainee_progress (last_active_at DESC);

-- 3. Shared Trainer Course & Question Bank CMS Overrides
CREATE TABLE IF NOT EXISTS public.course_overrides (
  id TEXT PRIMARY KEY,
  content_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Keep updated_at current on row modifications (explicit empty search_path for security)
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_users_updated_at ON public.users;
CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_trainee_progress_updated_at ON public.trainee_progress;
CREATE TRIGGER trg_trainee_progress_updated_at
  BEFORE UPDATE ON public.trainee_progress
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_course_overrides_updated_at ON public.course_overrides;
CREATE TRIGGER trg_course_overrides_updated_at
  BEFORE UPDATE ON public.course_overrides
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ============================================================================
-- Non-Blocking Prototype Access Grants & RLS Policies
--
-- SECURITY NOTICE BEFORE PUBLIC ROLLOUT:
-- Currently GuzoGo Academy validates users via an application-level OTP gate
-- rather than Supabase Auth JWT sessions. Before opening publicly, switch auth
-- to Supabase Auth Email OTP and tighten these RLS policies using auth.email()
-- and trainer role claims so trainees can only read/write their own rows.
-- ============================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON TABLE public.users, public.trainee_progress, public.course_overrides TO anon, authenticated;

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trainee_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_overrides ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "mvp_anon_users_all" ON public.users;
CREATE POLICY "mvp_anon_users_all" ON public.users
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "mvp_anon_trainee_progress_all" ON public.trainee_progress;
CREATE POLICY "mvp_anon_trainee_progress_all" ON public.trainee_progress
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "mvp_anon_course_overrides_all" ON public.course_overrides;
CREATE POLICY "mvp_anon_course_overrides_all" ON public.course_overrides
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- Enable Supabase Realtime events for instant Trainer cohort & Inspect drawer updates
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.trainee_progress;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.users;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;
