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

## Passwordless OTP Authentication, Cross-Device Sync & Dynamic Users

Every route in GuzoGo Academy requires signing in at `/login` via **Learning Management System** sign-on (no passwords, no Sign Up form, no Guest mode, no OAuth bypass). Entering an email automatically detects its role (`trainer` or `trainee`) and status (`Active` or `Inactive`) from the shared User Directory.

### Initial Seeded Accounts

| Role | Email | Initial Status | Post-Login Destination |
| --- | --- | --- | --- |
| **Trainer** | `yohannes.abebaw@guzogo.com` | `Active` | `/admin` (Trainer Workspace) |
| **Trainer** | `trainer1@guzogo.com` | `Active` | `/admin` (Trainer Workspace) |
| **Trainer** | `trainer2@guzogo.com` | `Active` | `/admin` (Trainer Workspace) |
| **Trainee** | `trainee1@guzogo.com` | `Active` | `/dashboard` (Trainee Portal) |
| **Trainee** | `trainee2@guzogo.com` | `Active` | `/dashboard` (Trainee Portal) |
| **Trainee** | `abelataklti9@gmail.com` | `Active` | `/dashboard` (Trainee Portal) |
| **Trainee** | `kalkidanfelekeki@gmail.com` | `Active` | `/dashboard` (Trainee Portal) |

### Enabling Cross-Device Sync with Supabase (3 Steps)

Without Supabase environment keys, the app runs cleanly in **Local Mode Only** (per-browser `localStorage`). To make trainer-added emails, trainee progress, and CMS edits sync across every computer and mobile device:

1. **Create a Supabase Project:** Open [supabase.com](https://supabase.com), create a new project, and open the **SQL Editor**.
2. **Run Schema & Seed SQL:** Paste and run [`supabase/schema.sql`](supabase/schema.sql) first to create `users`, `trainee_progress` (with `last_active_at`), and `course_overrides`, then run [`supabase/seed.sql`](supabase/seed.sql) to seed all 7 initial accounts and starter trainee rows (`ON CONFLICT DO NOTHING`).
3. **Set Environment Keys on Your Host:** Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (see [`.env.example`](.env.example)) to `.env` locally or to your hosting provider (e.g., Vercel / Netlify environment variables) and redeploy. Trainer **Users** and **Students** views will display **`Live Cross-Device Sync: Connected`**.

#### Standalone SQL Patch for Existing Supabase Databases (RLS + `last_active_at` + Realtime)
If you already ran an earlier `schema.sql`, paste and run this snippet in Supabase **SQL Editor** so Trainers can read all `trainee_progress` rows and receive live cross-device updates:

```sql
ALTER TABLE public.trainee_progress
  ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMPTZ NOT NULL DEFAULT now();

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON TABLE public.users, public.trainee_progress, public.course_overrides TO anon, authenticated;

DROP POLICY IF EXISTS "mvp_anon_users_all" ON public.users;
CREATE POLICY "mvp_anon_users_all" ON public.users
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "mvp_anon_trainee_progress_all" ON public.trainee_progress;
CREATE POLICY "mvp_anon_trainee_progress_all" ON public.trainee_progress
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "mvp_anon_course_overrides_all" ON public.course_overrides;
CREATE POLICY "mvp_anon_course_overrides_all" ON public.course_overrides
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

ALTER PUBLICATION supabase_realtime ADD TABLE public.users, public.trainee_progress;
```

> **Production Security Reminder (`VITE_DEMO_OTP_BYPASS` & RLS):**
> - By default, `VITE_DEMO_OTP_BYPASS=true` accepts any 6-digit numeric code for internal MVP testing. Before opening GuzoGo Academy publicly:
>   1. Set `VITE_DEMO_OTP_BYPASS=false` and wire real email OTP verification inside [`src/services/auth.ts`](src/services/auth.ts) (e.g., Supabase Auth Email OTP).
>   2. Replace the prototype `anon` policies inside [`supabase/schema.sql`](supabase/schema.sql) with strict **Row Level Security (`RLS`)** policies scoped by authenticated `auth.email()` and trainer role claims, and move exam answer keys to server-side checks.

### Creating Dynamic Emails (`/admin/users`)
- Trainers can create, edit, deactivate (`Inactive`), or delete **any valid email address** (including `@gmail.com`, partner domains, or corporate emails) inside **Trainer Workspace -> Users (`/admin/users`)**.
- Creating an active `trainee` email automatically creates their isolated progress record visible in **Students (`/admin/students`)** and enables immediate OTP login on `/login` across connected devices.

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
