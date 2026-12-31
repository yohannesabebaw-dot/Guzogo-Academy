-- ============================================================================
-- GuzoGo Academy — Supabase PostgreSQL Schema (Additive & Non-Destructive)
-- Primary database for users, trainee progress, history snapshots & CMS.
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
CREATE INDEX IF NOT EXISTS idx_users_role_email ON public.users (role, email);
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
CREATE INDEX IF NOT EXISTS idx_trainee_progress_updated
  ON public.trainee_progress (updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_trainee_progress_last_active
  ON public.trainee_progress (last_active_at DESC);

-- 3. Automatic Progress History Snapshots (Prevents Accidental Data Loss)
CREATE TABLE IF NOT EXISTS public.trainee_progress_history (
  id BIGSERIAL PRIMARY KEY,
  user_email TEXT NOT NULL,
  progress_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_trainee_progress_history_email_created
  ON public.trainee_progress_history (user_email, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_progress_history_email_time
  ON public.trainee_progress_history (user_email, created_at DESC);

-- 4. Shared Trainer Course & Question Bank CMS Overrides
CREATE TABLE IF NOT EXISTS public.course_overrides (
  id TEXT PRIMARY KEY,
  content_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enforce lowercase trimmed emails on users and trainee_progress before insert/update
CREATE OR REPLACE FUNCTION public.normalize_email_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF TG_TABLE_NAME = 'users' THEN
    NEW.email = lower(trim(NEW.email));
  ELSIF TG_TABLE_NAME = 'trainee_progress' THEN
    NEW.user_email = lower(trim(NEW.user_email));
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_users_normalize_email ON public.users;
CREATE TRIGGER trg_users_normalize_email
  BEFORE INSERT OR UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.normalize_email_column();

DROP TRIGGER IF EXISTS trg_trainee_progress_normalize_email ON public.trainee_progress;
CREATE TRIGGER trg_trainee_progress_normalize_email
  BEFORE INSERT OR UPDATE ON public.trainee_progress
  FOR EACH ROW EXECUTE FUNCTION public.normalize_email_column();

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

-- Fast snapshot trigger: records OLD.progress_json ONLY on DELETE or when passedPages / attempts change
CREATE OR REPLACE FUNCTION public.snapshot_trainee_progress_history()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  snapshot_reason TEXT;
  old_passed_count INT;
  new_passed_count INT;
  old_attempts_json JSONB;
  new_attempts_json JSONB;
BEGIN
  IF TG_OP = 'DELETE' THEN
    INSERT INTO public.trainee_progress_history (user_email, progress_json, reason, created_at)
    VALUES (lower(trim(OLD.user_email)), OLD.progress_json, 'Auto-snapshot before trainee row deletion', now());
    RETURN OLD;
  END IF;

  old_passed_count := jsonb_array_length(COALESCE(OLD.progress_json->'completedPageIds', '[]'::jsonb));
  new_passed_count := jsonb_array_length(COALESCE(NEW.progress_json->'completedPageIds', '[]'::jsonb));
  old_attempts_json := COALESCE(OLD.progress_json->'lessonProgress', '{}'::jsonb);
  new_attempts_json := COALESCE(NEW.progress_json->'lessonProgress', '{}'::jsonb);

  IF old_passed_count IS DISTINCT FROM new_passed_count
     OR old_attempts_json IS DISTINCT FROM new_attempts_json
     OR COALESCE(OLD.progress_json->'day15ExamResult', 'null'::jsonb) IS DISTINCT FROM COALESCE(NEW.progress_json->'day15ExamResult', 'null'::jsonb)
  THEN
    snapshot_reason := COALESCE(
      NULLIF(NEW.progress_json->>'lastMutationReason', ''),
      'Auto-snapshot before progress update'
    );
    INSERT INTO public.trainee_progress_history (user_email, progress_json, reason, created_at)
    VALUES (lower(trim(OLD.user_email)), OLD.progress_json, snapshot_reason, now());
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_trainee_progress_history_snapshot ON public.trainee_progress;
CREATE TRIGGER trg_trainee_progress_history_snapshot
  BEFORE UPDATE OR DELETE ON public.trainee_progress
  FOR EACH ROW EXECUTE FUNCTION public.snapshot_trainee_progress_history();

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
GRANT ALL ON TABLE public.users, public.trainee_progress, public.trainee_progress_history, public.course_overrides TO anon, authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.trainee_progress_history_id_seq TO anon, authenticated;

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trainee_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trainee_progress_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_overrides ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "mvp_anon_users_all" ON public.users;
CREATE POLICY "mvp_anon_users_all" ON public.users
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "mvp_anon_trainee_progress_all" ON public.trainee_progress;
CREATE POLICY "mvp_anon_trainee_progress_all" ON public.trainee_progress
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "mvp_anon_trainee_progress_history_all" ON public.trainee_progress_history;
CREATE POLICY "mvp_anon_trainee_progress_history_all" ON public.trainee_progress_history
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
