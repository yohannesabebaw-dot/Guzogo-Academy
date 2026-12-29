-- ============================================================================
-- GuzoGo Academy — Seeded Real Users & Starter Progress Rows
-- Run after supabase/schema.sql inside Supabase SQL Editor
-- ============================================================================

INSERT INTO public.users (email, full_name, role, status, cohort_note)
VALUES
  ('yohannes.abebaw@guzogo.com', 'Yohannes Abebaw (Lead Trainer)', 'trainer', 'active', 'Solget Travel PLC · Addis HQ'),
  ('abelataklti9@gmail.com', 'Abel Ataklti', 'trainee', 'active', 'Batch 2026-Q4 · External Gmail Onboarding'),
  ('kalkidanfelekeki@gmail.com', 'Kalkidan Feleke', 'trainee', 'active', 'Batch 2026-Q4 · External Gmail Onboarding')
ON CONFLICT (email) DO NOTHING;

-- Ensure every trainee starts with an explicit starter progress row
INSERT INTO public.trainee_progress (user_email, progress_json, last_active_at)
SELECT
  u.email,
  jsonb_build_object(
    'userEmail', u.email,
    'traineeName', u.full_name,
    'cohortLabel', COALESCE(u.cohort_note, 'Batch 2026-Q4 · Solget Travel PLC'),
    'activeModuleId', 'm1',
    'activePageId', 'm1-p1',
    'completedPageIds', '[]'::jsonb
  ),
  now()
FROM public.users u
WHERE u.role = 'trainee'
ON CONFLICT (user_email) DO NOTHING;
