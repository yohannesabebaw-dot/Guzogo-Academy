# GuzoGo Academy — International Hotel Booking & CX Specialist LMS

Multi-page web-based Learning Management System (LMS) for onboarding **International Hotel Booking & Customer Experience Specialists** at **GuzoGo (Solget Travel PLC, Addis Ababa, Ethiopia)**.

Built around **real production/training portals** (Call Center Portal, Partner Portal, and Amadeus Selling Platform Connect), verified YouTube training videos, editorial travel illustrations and hospitality photography, **50-question non-repeating per-page mastery banks (2,000 total MCQs across Modules 1–8 and Day 15 Certification)**, strict sequential locking, and passwordless OTP role-gated Trainer & Trainee workspaces.

---

## Running Locally

```powershell
cd "C:\Users\yohannes\Desktop\Antigravity\Guzogo Training"
npm.cmd install
npm.cmd run dev
```

Validate all 40 fifty-question banks (`2,000` unique MCQs):

```powershell
npm.cmd run validate:questions
```

Build production bundle:

```powershell
npm.cmd run build
```

---

## Authentication, Supabase Primary Database & Dynamic Users

Every route in GuzoGo Academy requires signing in at `/login` via **Learning Management System** sign-on (no passwords, no Sign Up form, no Guest mode, no OAuth bypass). Entering an email verifies it live against the Supabase `public.users` table and detects its role (`trainer` or `trainee`) and status (`active` or `inactive`).

### Seeded Real Accounts (`supabase/seed.sql`)

| Role | Email | Initial Status | Post-Login Destination |
| --- | --- | --- | --- |
| **Trainer** | `yohannes.abebaw@guzogo.com` | `Active` | `/admin` (Trainer Workspace) |
| **Trainee** | `abelataklti9@gmail.com` | `Active` | `/dashboard` (Trainee Portal) |
| **Trainee** | `kalkidanfelekeki@gmail.com` | `Active` | `/dashboard` (Trainee Portal) |

Any additional trainee or trainer emails created in **Trainer Workspace -> Users (`/admin/users`)** are saved directly to Supabase `public.users`. Deleting a user runs a confirmed `DELETE` on `public.users` (cascading to `trainee_progress`), so removed emails cannot log in or reappear.

### Vercel Environment Variables Checklist

Set these environment variables in **Vercel Project Settings -> Environment Variables** before deploying (or after connecting your branch):

- `VITE_SUPABASE_URL` — Required (`https://<your-project-ref>.supabase.co`)
- `VITE_SUPABASE_ANON_KEY` — Required (your Supabase publishable / anon key)
- `VITE_OTP_CODE` — Optional (6-digit verification code override for `src/services/auth.ts`; defaults to internal MVP verification code when omitted)

> Re-deploy in Vercel after saving environment variables so Vite bundles them into the client build. Trainer **Overview**, **Students**, and **Users** will show **`Live Supabase Sync: Connected`** when configured cleanly.

### Supabase Setup & Non-Destructive Schema

1. **Create a Supabase Project:** Open [supabase.com](https://supabase.com), open the **SQL Editor**, and run [`supabase/schema.sql`](supabase/schema.sql) (additive & non-destructive; configures `users`, `trainee_progress` with `ON DELETE CASCADE`, `course_overrides`, `last_active_at` indexes, RLS grants/policies, and `supabase_realtime`).
2. **Seed Real Users:** Run [`supabase/seed.sql`](supabase/seed.sql) (`ON CONFLICT (email) DO NOTHING`).
3. **One-Time Cleanup SQL (Remove Earlier Dummy Accounts):** If an earlier seed inserted placeholder accounts, run this one-time cleanup in the Supabase SQL Editor (`trainee_progress` cascades via foreign key):

```sql
DELETE FROM public.users
WHERE email IN (
  'trainer1@guzogo.com',
  'trainer2@guzogo.com',
  'trainee1@guzogo.com',
  'trainee2@guzogo.com'
);
```

> **Production Security Reminder (`auth.ts` & RLS):**
> - Before opening GuzoGo Academy publicly, replace the prototype OTP check in [`src/services/auth.ts`](src/services/auth.ts) with real email OTP delivery (e.g., Supabase Auth Email OTP) and tighten the non-blocking RLS policies inside [`supabase/schema.sql`](supabase/schema.sql) using `auth.email()` / trainer role claims.

### Legacy Local Progress Preservation
When a trainee signs in for the first time after Supabase sync is enabled, [`src/services/storage.ts`](src/services/storage.ts) compares any legacy `localStorage` progress on their device against their remote `trainee_progress` row, safely merges the further-ahead state (union of `completedPageIds`, all quiz attempts, and highest unlocked module/page), and upserts it to Supabase once confirmed—after which Supabase remains the single source of truth.

---

## Where to Configure Content, Question Banks, Real Links, Videos & Media

### 1. Brand Logo & Photography (`public/` & `src/data/media.ts`)
- Top navigation and certificates load `public/guzogo-logo.png`.
- The `/login` dark-blue brand card checks `/images/guzogo-logo.png` first and renders a crisp `#EFC61D` yellow **GuzoGO** SVG wordmark + `Go Smart | Spend Less` fallback when not overridden.
- [`src/data/media.ts`](src/data/media.ts) centralizes hospitality, room, meal, CX specialist, and 12-city skyline assets with automatic SVG fallbacks in [`EditorialIllustrations.tsx`](src/components/visuals/EditorialIllustrations.tsx).

### 2. 50-Question Mastery Banks (`/src/data/questions/`)
- 39 per-lesson banks (`m1p1.ts` through `m8p4.ts`) + Day 15 final written bank ([`certWritten.ts`](src/data/questions/certWritten.ts)), unified in [`src/data/questions/index.ts`](src/data/questions/index.ts).
- Anti-repeat engine in [`src/services/quizEngine.ts`](src/services/quizEngine.ts) draws 10 unique unseen questions per attempt (`5` completely non-overlapping attempts per bank before Round 2 begins).

### 3. Curriculum Modules (`/src/data/`)
- [`src/data/modules.ts`](src/data/modules.ts), [`src/data/modulesM1M2.ts`](src/data/modulesM1M2.ts), [`src/data/modulesM3.ts`](src/data/modulesM3.ts), [`src/data/modulesM3M4.ts`](src/data/modulesM3M4.ts), [`src/data/modulesM5M6.ts`](src/data/modulesM5M6.ts), [`src/data/modulesM7.ts`](src/data/modulesM7.ts), [`src/data/modulesM8M9.ts`](src/data/modulesM8M9.ts).

### 4. Real Portal Links (`src/data/platforms.ts`) & Videos (`src/data/videos.ts`)
- Edit live URLs in [`src/data/platforms.ts`](src/data/platforms.ts) and paste private GuzoGo screen-recording URLs into `internal-1`–`internal-4` inside [`src/data/videos.ts`](src/data/videos.ts) (or edit live inside **Trainer Workspace -> Course**).
