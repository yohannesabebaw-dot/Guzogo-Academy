import { ManagedUser } from '../types/lms';

/**
 * Initial seeded GuzoGo Academy user directory (used both to initialize localStorage
 * fallback and mirrored in `supabase/seed.sql`).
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
    email: 'trainer1@guzogo.com',
    fullName: 'Lead Trainer 1 (Operations)',
    role: 'trainer',
    status: 'Active',
    cohortNote: 'Solget Travel PLC · Addis HQ',
    createdAt: '2026-12-20T09:00:00Z',
  },
  {
    email: 'trainer2@guzogo.com',
    fullName: 'Lead Trainer 2 (CX QA)',
    role: 'trainer',
    status: 'Active',
    cohortNote: 'Solget Travel PLC · Addis HQ',
    createdAt: '2026-12-20T09:00:00Z',
  },
  {
    email: 'trainee1@guzogo.com',
    fullName: 'Abel Tesfaye',
    role: 'trainee',
    status: 'Active',
    cohortNote: 'Batch 2026-Q4 · Addis HQ',
    createdAt: '2026-12-20T09:00:00Z',
  },
  {
    email: 'trainee2@guzogo.com',
    fullName: 'Tigist Kebede',
    role: 'trainee',
    status: 'Active',
    cohortNote: 'Batch 2026-Q4 · Addis HQ',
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
