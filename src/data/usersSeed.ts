import { ManagedUser } from '../types/lms';

/**
 * Minimal offline-only fallback accounts (used solely when Supabase env vars are missing).
 * When Supabase is connected, `public.users` is the single source of truth.
 */
export const SEEDED_USERS: ManagedUser[] = [
  {
    email: 'yohannes.abebaw@guzogo.com',
    fullName: 'Yohannes Abebaw (Lead Trainer)',
    role: 'trainer',
    status: 'Active',
    cohortNote: 'Solget Travel PLC · Addis HQ',
    createdAt: '2026-12-20T09:00:00Z',
  },
  {
    email: 'abelataklti9@gmail.com',
    fullName: 'Abel Ataklti',
    role: 'trainee',
    status: 'Active',
    cohortNote: 'Batch 2026-Q4 · External Gmail Onboarding',
    createdAt: '2026-12-28T08:00:00Z',
  },
  {
    email: 'kalkidanfelekeki@gmail.com',
    fullName: 'Kalkidan Feleke',
    role: 'trainee',
    status: 'Active',
    cohortNote: 'Batch 2026-Q4 · External Gmail Onboarding',
    createdAt: '2026-12-28T08:00:00Z',
  },
];
