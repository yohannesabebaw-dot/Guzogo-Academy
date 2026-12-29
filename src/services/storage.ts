import { MEDIA_ASSETS } from '../data/media';
import { REAL_PLATFORMS } from '../data/platforms';
import { INITIAL_COHORT_RECORDS } from '../data/referenceLibrary';
import { SEEDED_USERS } from '../data/usersSeed';
import { VIDEO_RESOURCES } from '../data/videos';
import { AdminSharedState, LearnerState, ManagedUser, UserRole, UserStatus } from '../types/lms';
import {
  deriveDisplayNameFromEmail,
  normalizeEmail,
  validateEmail,
} from '../utils/emailValidation';
import { getSupabaseClient } from './supabaseClient';

export { normalizeEmail };

const USERS_DIRECTORY_KEY = 'guzogo_academy:users';
const SEED_VERSION_KEY = 'guzogo_academy:seed_v4';
const USER_PREFIX = 'guzogo_academy:user:';
const ADMIN_STORAGE_KEY = 'guzogo_academy:admin';
const CMS_OVERRIDE_ROW_ID = 'global_cms_state';

export type SyncStatusMode = 'remote-active' | 'local-only' | 'remote-error';

export interface SyncStatusInfo {
  mode: SyncStatusMode;
  label: string;
  detail?: string;
}

interface DbUserRow {
  id?: string;
  email: string;
  full_name: string;
  role: string;
  status: string;
  cohort_note?: string | null;
  created_at?: string;
  updated_at?: string;
}

interface DbProgressRow {
  user_email: string;
  progress_json: Partial<LearnerState> | null;
  last_active_at?: string | null;
  updated_at?: string | null;
}

function mapDbRowToManagedUser(row: DbUserRow): ManagedUser {
  const role: UserRole = row.role === 'trainer' ? 'trainer' : 'trainee';
  const status: UserStatus =
    String(row.status).toLowerCase() === 'inactive' ? 'Inactive' : 'Active';
  return {
    email: normalizeEmail(row.email),
    fullName: row.full_name || deriveDisplayNameFromEmail(row.email),
    role,
    status,
    cohortNote: row.cohort_note || undefined,
    createdAt: row.created_at || new Date().toISOString(),
    lastActiveAt: row.updated_at,
  };
}

function mergeProgressPayload(
  emailInput: string,
  userMeta: Partial<ManagedUser> | undefined,
  remoteRow?: DbProgressRow | null
): LearnerState {
  const email = normalizeEmail(emailInput);
  const base = createDefaultLearnerState(email, userMeta);
  const parsed = remoteRow?.progress_json || {};
  const mergedLastActive =
    remoteRow?.last_active_at || remoteRow?.updated_at || parsed.lastActiveAt || undefined;

  return {
    ...base,
    ...parsed,
    userEmail: email,
    traineeName: userMeta?.fullName || parsed.traineeName || base.traineeName,
    cohortLabel: userMeta?.cohortNote || parsed.cohortLabel || base.cohortLabel,
    completedPageIds: Array.isArray(parsed.completedPageIds) ? parsed.completedPageIds : [],
    confirmedCompletionPages: Array.isArray(parsed.confirmedCompletionPages)
      ? parsed.confirmedCompletionPages
      : [],
    watchedVideoIds: Array.isArray(parsed.watchedVideoIds) ? parsed.watchedVideoIds : [],
    lessonProgress: parsed.lessonProgress || {},
    quizAttempts: parsed.quizAttempts || {},
    quizScores: parsed.quizScores || {},
    platformAccounts: {
      ...base.platformAccounts,
      ...(parsed.platformAccounts || {}),
    },
    shadowingLogs: Array.isArray(parsed.shadowingLogs) ? parsed.shadowingLogs : [],
    reverseShadowingChecks: {
      ...base.reverseShadowingChecks,
      ...(parsed.reverseShadowingChecks || {}),
    },
    rolePlayRubric: {
      ...base.rolePlayRubric,
      ...(parsed.rolePlayRubric || {}),
    },
    lastActiveAt: mergedLastActive,
    remoteSynced: Boolean(remoteRow),
  };
}

export function createDefaultLearnerState(
  emailInput = 'trainee1@guzogo.com',
  userMeta?: Partial<ManagedUser>
): LearnerState {
  const email = normalizeEmail(emailInput);
  const displayName = userMeta?.fullName || deriveDisplayNameFromEmail(email);
  const emailPrefix = email.split('@')[0] || 'specialist';

  return {
    userEmail: email,
    traineeName: displayName,
    cohortLabel: userMeta?.cohortNote || 'Batch 2026-Q4 · Solget Travel PLC',
    completedPageIds: [],
    confirmedCompletionPages: [],
    watchedVideoIds: [],
    lessonProgress: {},
    quizAttempts: {},
    quizScores: {},
    platformAccounts: {
      'call-center': {
        status: 'Pending Admin Setup',
        loginEmail: email,
        setupChecks: {},
        practicalChecks: {},
        trainerVerified: false,
      },
      'partner-portal': {
        status: 'Pending Admin Setup',
        loginEmail: `${emailPrefix}+b2b@guzogo.com`,
        setupChecks: {},
        practicalChecks: {},
        trainerVerified: false,
      },
      amadeus: {
        status: 'Pending Admin Setup',
        loginEmail: email === 'trainee2@guzogo.com' ? 'ADDET08GZ / AT02' : 'ADDET08GZ / AT01',
        setupChecks: {},
        practicalChecks: {},
        trainerVerified: false,
      },
    },
    shadowingLogs: [],
    reverseShadowingChecks: {
      'passport-spelling': false,
      'occupancy-bed': false,
      'eat-buffer-cutoff': false,
      'payment-verified': false,
      'hcn-present': false,
      'local-tax-disclosed': false,
    },
    reverseShadowingTrainerApproved: false,
    day15ExamResult: null,
    rolePlayRubric: {
      greetingAndTone: 18,
      discoveryAndNeeds: 18,
      policyAndSpellingReadback: 19,
      platformAndPricingAccuracy: 18,
      closingAndDocumentation: 19,
      evaluatorNote: 'Pending final live Day 15 CX role-play assessment.',
      evaluatedBy: 'Senior CX Lead (Addis HQ)',
      evaluatedAt: '2026-12-27',
    },
    cohortRecords: INITIAL_COHORT_RECORDS,
    trainerUnlockedUpToModule: 1,
    activeModuleId: 'm1',
    activePageId: 'm1-p1',
  };
}

export function createDefaultAdminState(): AdminSharedState {
  const imageUrlOverrides: Record<string, string> = {};
  Object.values(MEDIA_ASSETS).forEach((m) => {
    imageUrlOverrides[m.key] = m.url;
  });

  return {
    platformUrlOverrides: {
      'call-center': REAL_PLATFORMS[0].url,
      'partner-portal': REAL_PLATFORMS[1].url,
      amadeus: REAL_PLATFORMS[2].url,
    },
    privateVideoUrls: {
      'internal-1': VIDEO_RESOURCES['internal-1'].privateUrl || '',
      'internal-2': VIDEO_RESOURCES['internal-2'].privateUrl || '',
      'internal-3': VIDEO_RESOURCES['internal-3'].privateUrl || '',
      'internal-4': VIDEO_RESOURCES['internal-4'].privateUrl || '',
    },
    imageUrlOverrides,
  };
}

export function getUserStorageKey(email: string): string {
  return `${USER_PREFIX}${normalizeEmail(email)}`;
}

function mergeSeedIntoLocal(existing: ManagedUser[]): ManagedUser[] {
  try {
    if (localStorage.getItem(SEED_VERSION_KEY) === '1') {
      return existing;
    }
    const existingSet = new Set(existing.map((u) => normalizeEmail(u.email)));
    const missing = SEEDED_USERS.filter((s) => !existingSet.has(normalizeEmail(s.email)));
    const merged = [
      ...existing.map((u) => ({ ...u, email: normalizeEmail(u.email) })),
      ...missing.map((u) => ({ ...u, email: normalizeEmail(u.email) })),
    ];
    localStorage.setItem(USERS_DIRECTORY_KEY, JSON.stringify(merged));
    localStorage.setItem(SEED_VERSION_KEY, '1');
    return merged;
  } catch {
    return existing;
  }
}

export const storageService = {
  // ---------------- Sync Status Inspection ----------------
  async checkSyncStatus(): Promise<SyncStatusInfo> {
    const sb = getSupabaseClient();
    if (!sb) {
      return {
        mode: 'local-only',
        label: "Local Browser Only — Connect Supabase to view other devices' trainees",
      };
    }

    try {
      const [usersProbe, progressProbe] = await Promise.all([
        sb.from('users').select('email', { head: true, count: 'exact' }),
        sb.from('trainee_progress').select('user_email', { head: true, count: 'exact' }),
      ]);
      const firstErr = usersProbe.error || progressProbe.error;
      if (firstErr) {
        console.error('[GuzoGo Storage] Supabase connectivity error:', firstErr);
        return {
          mode: 'remote-error',
          label: "Local Browser Only — Connect Supabase to view other devices' trainees",
          detail: firstErr.message,
        };
      }
      return {
        mode: 'remote-active',
        label: 'Live Cross-Device Sync: Connected',
      };
    } catch (err) {
      console.error('[GuzoGo Storage] Supabase connectivity exception:', err);
      return {
        mode: 'remote-error',
        label: "Local Browser Only — Connect Supabase to view other devices' trainees",
        detail: err instanceof Error ? err.message : 'Network error',
      };
    }
  },

  // ---------------- Local User Directory (Cache + Offline Fallback) ----------------
  loadUsers(): ManagedUser[] {
    try {
      const raw = localStorage.getItem(USERS_DIRECTORY_KEY);
      if (!raw) {
        const seeded = SEEDED_USERS.map((u) => ({ ...u, email: normalizeEmail(u.email) }));
        this.saveUsers(seeded);
        localStorage.setItem(SEED_VERSION_KEY, '1');
        return seeded;
      }
      const parsed = JSON.parse(raw) as ManagedUser[];
      if (!Array.isArray(parsed) || parsed.length === 0) {
        const seeded = SEEDED_USERS.map((u) => ({ ...u, email: normalizeEmail(u.email) }));
        this.saveUsers(seeded);
        localStorage.setItem(SEED_VERSION_KEY, '1');
        return seeded;
      }
      return mergeSeedIntoLocal(parsed);
    } catch {
      return SEEDED_USERS;
    }
  },

  saveUsers(users: ManagedUser[]): void {
    try {
      localStorage.setItem(USERS_DIRECTORY_KEY, JSON.stringify(users));
      localStorage.setItem(SEED_VERSION_KEY, '1');
    } catch {
      // Ignore quota errors
    }
  },

  findUserByEmail(emailInput: string): ManagedUser | undefined {
    const clean = normalizeEmail(emailInput);
    if (!clean) return undefined;
    return this.loadUsers().find((u) => normalizeEmail(u.email) === clean);
  },

  createUser(
    input: Omit<ManagedUser, 'createdAt'>
  ): { ok: true; users: ManagedUser[] } | { ok: false; message: string } {
    const existing = this.loadUsers();
    const validation = validateEmail(input.email, existing);
    if (!validation.valid) {
      return { ok: false, message: validation.error || 'Invalid email address.' };
    }

    const cleanEmail = validation.normalized;
    const newUser: ManagedUser = {
      ...input,
      email: cleanEmail,
      fullName: input.fullName.trim() || deriveDisplayNameFromEmail(cleanEmail),
      cohortNote: input.cohortNote?.trim() || 'Batch 2026-Q4 · Solget Travel PLC',
      createdAt: new Date().toISOString(),
    };
    const updated = [...existing, newUser];
    this.saveUsers(updated);

    if (newUser.role === 'trainee') {
      this.saveUserState(cleanEmail, createDefaultLearnerState(cleanEmail, newUser));
    }
    return { ok: true, users: updated };
  },

  updateUser(
    originalEmail: string,
    patch: Partial<
      Pick<ManagedUser, 'fullName' | 'role' | 'status' | 'cohortNote' | 'lastActiveAt'>
    >
  ): ManagedUser[] {
    const clean = normalizeEmail(originalEmail);
    const updated = this.loadUsers().map((u) =>
      normalizeEmail(u.email) === clean ? { ...u, ...patch } : u
    );
    this.saveUsers(updated);

    const nextUser = updated.find((u) => normalizeEmail(u.email) === clean);
    if (nextUser?.role === 'trainee') {
      const st = this.loadUserState(clean);
      this.saveUserState(clean, {
        ...st,
        traineeName: nextUser.fullName,
        cohortLabel: nextUser.cohortNote || st.cohortLabel,
      });
    }
    return updated;
  },

  deleteUser(
    targetEmail: string,
    currentActorEmail?: string
  ): { ok: true; users: ManagedUser[] } | { ok: false; message: string } {
    const cleanTarget = normalizeEmail(targetEmail);
    if (currentActorEmail && normalizeEmail(currentActorEmail) === cleanTarget) {
      return {
        ok: false,
        message: 'You cannot delete the currently signed-in trainer account.',
      };
    }
    const updated = this.loadUsers().filter((u) => normalizeEmail(u.email) !== cleanTarget);
    this.saveUsers(updated);
    try {
      localStorage.removeItem(getUserStorageKey(cleanTarget));
    } catch {
      // Ignore
    }
    return { ok: true, users: updated };
  },

  // ---------------- Remote Supabase User Directory (Multi-Device) ----------------
  async fetchUsersRemote(): Promise<
    { ok: true; users: ManagedUser[] } | { ok: false; message: string; users: ManagedUser[] }
  > {
    const sb = getSupabaseClient();
    const localUsers = this.loadUsers();
    if (!sb) {
      return { ok: true, users: localUsers };
    }

    try {
      const { data, error } = await sb
        .from('users')
        .select('*')
        .order('created_at', { ascending: true });

      if (error) {
        console.error('[GuzoGo Storage] fetchUsersRemote error:', error);
        return { ok: false, message: error.message, users: localUsers };
      }

      const mapped = ((data || []) as DbUserRow[]).map(mapDbRowToManagedUser);
      this.saveUsers(mapped);
      return { ok: true, users: mapped };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to fetch remote users.';
      console.error('[GuzoGo Storage] fetchUsersRemote exception:', err);
      return {
        ok: false,
        message: msg,
        users: localUsers,
      };
    }
  },

  async findUserByEmailRemote(
    emailInput: string
  ): Promise<{ ok: true; user: ManagedUser | null } | { ok: false; message: string }> {
    const clean = normalizeEmail(emailInput);
    if (!clean) return { ok: true, user: null };

    const sb = getSupabaseClient();
    if (!sb) {
      return { ok: true, user: this.findUserByEmail(clean) || null };
    }

    try {
      const { data, error } = await sb
        .from('users')
        .select('*')
        .eq('email', clean)
        .maybeSingle();

      if (error) {
        console.error('[GuzoGo Storage] findUserByEmailRemote error:', error);
        return { ok: false, message: error.message };
      }
      if (!data) {
        return { ok: true, user: null };
      }

      const mapped = mapDbRowToManagedUser(data as DbUserRow);
      const existing = this.loadUsers();
      const idx = existing.findIndex((u) => normalizeEmail(u.email) === mapped.email);
      if (idx >= 0) existing[idx] = mapped;
      else existing.push(mapped);
      this.saveUsers(existing);

      return { ok: true, user: mapped };
    } catch (err) {
      console.error('[GuzoGo Storage] findUserByEmailRemote exception:', err);
      return {
        ok: false,
        message: err instanceof Error ? err.message : 'Network error checking directory.',
      };
    }
  },

  async createUserRemote(
    input: Omit<ManagedUser, 'createdAt'>
  ): Promise<{ ok: true; users: ManagedUser[] } | { ok: false; message: string }> {
    const sb = getSupabaseClient();
    if (!sb) {
      return this.createUser(input);
    }

    const syntaxCheck = validateEmail(input.email);
    if (!syntaxCheck.valid) {
      return { ok: false, message: syntaxCheck.error || 'Invalid email address.' };
    }

    const cleanEmail = syntaxCheck.normalized;
    const fullName = input.fullName.trim() || deriveDisplayNameFromEmail(cleanEmail);
    const cohortNote = input.cohortNote?.trim() || 'Batch 2026-Q4 · Solget Travel PLC';
    const nowIso = new Date().toISOString();

    try {
      const { data: existingRow, error: checkError } = await sb
        .from('users')
        .select('email')
        .eq('email', cleanEmail)
        .maybeSingle();

      if (checkError) {
        console.error('[GuzoGo Storage] createUserRemote check error:', checkError);
        return { ok: false, message: `Remote check failed: ${checkError.message}` };
      }
      if (existingRow) {
        return { ok: false, message: 'This email is already registered.' };
      }

      const { error: insertError } = await sb.from('users').insert({
        email: cleanEmail,
        full_name: fullName,
        role: input.role,
        status: input.status.toLowerCase(),
        cohort_note: cohortNote,
      });

      if (insertError) {
        console.error('[GuzoGo Storage] createUserRemote insert error:', insertError);
        if (insertError.code === '23505') {
          return { ok: false, message: 'This email is already registered.' };
        }
        return { ok: false, message: `Failed to save user to Supabase: ${insertError.message}` };
      }

      if (input.role === 'trainee') {
        const defaultProgress: LearnerState = {
          ...createDefaultLearnerState(cleanEmail, {
            email: cleanEmail,
            fullName,
            cohortNote,
          }),
          lastActiveAt: nowIso,
          remoteSynced: true,
        };
        const { error: progError } = await sb.from('trainee_progress').upsert(
          {
            user_email: cleanEmail,
            progress_json: defaultProgress,
            last_active_at: nowIso,
          },
          { onConflict: 'user_email' }
        );
        if (progError) {
          console.error('[GuzoGo Storage] starter trainee_progress upsert error:', progError);
          return {
            ok: false,
            message: `User created, but starter progress row failed: ${progError.message}`,
          };
        }
        this.saveUserState(cleanEmail, defaultProgress);
      }

      const refreshed = await this.fetchUsersRemote();
      if (!refreshed.ok) {
        return { ok: false, message: refreshed.message };
      }
      return { ok: true, users: refreshed.users };
    } catch (err) {
      console.error('[GuzoGo Storage] createUserRemote exception:', err);
      return {
        ok: false,
        message: err instanceof Error ? err.message : 'Remote save failed.',
      };
    }
  },

  async updateUserRemote(
    originalEmail: string,
    patch: Partial<
      Pick<ManagedUser, 'fullName' | 'role' | 'status' | 'cohortNote' | 'lastActiveAt'>
    >
  ): Promise<{ ok: true; users: ManagedUser[] } | { ok: false; message: string }> {
    const sb = getSupabaseClient();
    if (!sb) {
      return { ok: true, users: this.updateUser(originalEmail, patch) };
    }

    const clean = normalizeEmail(originalEmail);
    const dbPatch: Record<string, unknown> = {};
    if (patch.fullName !== undefined) dbPatch.full_name = patch.fullName.trim();
    if (patch.role !== undefined) dbPatch.role = patch.role;
    if (patch.status !== undefined) dbPatch.status = patch.status.toLowerCase();
    if (patch.cohortNote !== undefined) dbPatch.cohort_note = patch.cohortNote;

    try {
      if (Object.keys(dbPatch).length > 0) {
        const { error } = await sb.from('users').update(dbPatch).eq('email', clean);
        if (error) {
          console.error('[GuzoGo Storage] updateUserRemote error:', error);
          return { ok: false, message: `Failed to update user: ${error.message}` };
        }
      }

      const localUpdated = this.updateUser(clean, patch);
      const refreshed = await this.fetchUsersRemote();
      return { ok: true, users: refreshed.ok ? refreshed.users : localUpdated };
    } catch (err) {
      console.error('[GuzoGo Storage] updateUserRemote exception:', err);
      return {
        ok: false,
        message: err instanceof Error ? err.message : 'Failed to update remote user.',
      };
    }
  },

  async deleteUserRemote(
    targetEmail: string,
    currentActorEmail?: string
  ): Promise<{ ok: true; users: ManagedUser[] } | { ok: false; message: string }> {
    const cleanTarget = normalizeEmail(targetEmail);
    if (currentActorEmail && normalizeEmail(currentActorEmail) === cleanTarget) {
      return {
        ok: false,
        message: 'You cannot delete the currently signed-in trainer account.',
      };
    }

    const sb = getSupabaseClient();
    if (!sb) {
      return this.deleteUser(targetEmail, currentActorEmail);
    }

    try {
      const { error } = await sb.from('users').delete().eq('email', cleanTarget);
      if (error) {
        console.error('[GuzoGo Storage] deleteUserRemote error:', error);
        return { ok: false, message: `Failed to delete user: ${error.message}` };
      }

      this.deleteUser(cleanTarget, currentActorEmail);
      const refreshed = await this.fetchUsersRemote();
      if (!refreshed.ok) {
        return { ok: false, message: refreshed.message };
      }
      return { ok: true, users: refreshed.users };
    } catch (err) {
      console.error('[GuzoGo Storage] deleteUserRemote exception:', err);
      return {
        ok: false,
        message: err instanceof Error ? err.message : 'Failed to delete remote user.',
      };
    }
  },

  // ---------------- Isolated Per-Trainee State ----------------
  loadUserState(emailInput: string): LearnerState {
    const email = normalizeEmail(emailInput);
    const key = getUserStorageKey(email);
    const dirMeta = this.findUserByEmail(email);
    const fallback = createDefaultLearnerState(email, dirMeta);
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as Partial<LearnerState>;
      return {
        ...fallback,
        ...parsed,
        userEmail: email,
        traineeName: dirMeta?.fullName || parsed.traineeName || fallback.traineeName,
        cohortLabel: dirMeta?.cohortNote || parsed.cohortLabel || fallback.cohortLabel,
        lessonProgress: parsed.lessonProgress || {},
        quizAttempts: parsed.quizAttempts || {},
        quizScores: parsed.quizScores || {},
        platformAccounts: {
          ...fallback.platformAccounts,
          ...(parsed.platformAccounts || {}),
        },
        reverseShadowingChecks: {
          ...fallback.reverseShadowingChecks,
          ...(parsed.reverseShadowingChecks || {}),
        },
        rolePlayRubric: {
          ...fallback.rolePlayRubric,
          ...(parsed.rolePlayRubric || {}),
        },
      };
    } catch {
      return fallback;
    }
  },

  saveUserState(emailInput: string, state: LearnerState): void {
    const email = normalizeEmail(emailInput);
    try {
      localStorage.setItem(
        getUserStorageKey(email),
        JSON.stringify({ ...state, userEmail: email })
      );
    } catch {
      // Ignore storage quota issues
    }
  },

  resetUserState(emailInput: string): LearnerState {
    const email = normalizeEmail(emailInput);
    const dirMeta = this.findUserByEmail(email);
    const fresh = createDefaultLearnerState(email, dirMeta);
    this.saveUserState(email, fresh);
    return fresh;
  },

  /**
   * Loads a single trainee's remote progress (never lets stale localStorage overwrite newer remote).
   * If Supabase is configured and the trainee has no row yet (e.g. first sign-in), immediately
   * upserts a starter trainee_progress row so they appear in Trainer tracking right away.
   */
  async loadUserStateRemote(
    emailInput: string
  ): Promise<{ ok: boolean; state: LearnerState; error?: string }> {
    const email = normalizeEmail(emailInput);
    const dirMeta = this.findUserByEmail(email);
    const sb = getSupabaseClient();
    if (!sb) {
      return { ok: true, state: this.loadUserState(email) };
    }

    try {
      const { data, error } = await sb
        .from('trainee_progress')
        .select('user_email, progress_json, last_active_at, updated_at')
        .eq('user_email', email)
        .maybeSingle();

      if (error) {
        console.error('[GuzoGo Storage] loadUserStateRemote error:', error);
        return {
          ok: false,
          state: this.loadUserState(email),
          error: error.message,
        };
      }

      if (!data) {
        // First-time sign-in with no row yet: upsert starter row (Module 1 Page 1, 0%)
        const nowIso = new Date().toISOString();
        const starter: LearnerState = {
          ...createDefaultLearnerState(email, dirMeta),
          lastActiveAt: nowIso,
          remoteSynced: true,
        };
        const { error: upsertErr } = await sb.from('trainee_progress').upsert(
          {
            user_email: email,
            progress_json: starter,
            last_active_at: nowIso,
          },
          { onConflict: 'user_email' }
        );
        if (upsertErr) {
          console.error('[GuzoGo Storage] first-signin starter upsert error:', upsertErr);
          return { ok: false, state: starter, error: upsertErr.message };
        }
        this.saveUserState(email, starter);
        return { ok: true, state: starter };
      }

      const merged = mergeProgressPayload(email, dirMeta, data as DbProgressRow);
      this.saveUserState(email, merged);
      return { ok: true, state: merged };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load remote progress.';
      console.error('[GuzoGo Storage] loadUserStateRemote exception:', err);
      return {
        ok: false,
        state: this.loadUserState(email),
        error: msg,
      };
    }
  },

  /**
   * Fetches ALL users (role = 'trainee') and ALL rows from `trainee_progress` in parallel,
   * left-joined by normalized lowercase email so every trainee—including 0% trainees—appears accurately.
   */
  async fetchTrainerCohortRemote(): Promise<{
    ok: boolean;
    users: ManagedUser[];
    traineeStates: Record<string, LearnerState>;
    syncedAt: string;
    error?: string;
  }> {
    const syncedAt = new Date().toISOString();
    const localUsers = this.loadUsers();
    const buildLocalFallback = (): Record<string, LearnerState> => {
      const map: Record<string, LearnerState> = {};
      localUsers
        .filter((u) => u.role === 'trainee')
        .forEach((u) => {
          map[u.email] = {
            ...this.loadUserState(u.email),
            remoteSynced: false,
          };
        });
      return map;
    };

    const sb = getSupabaseClient();
    if (!sb) {
      return {
        ok: true,
        users: localUsers,
        traineeStates: buildLocalFallback(),
        syncedAt,
      };
    }

    try {
      const [usersRes, progressRes] = await Promise.all([
        sb.from('users').select('*').order('created_at', { ascending: true }),
        sb.from('trainee_progress').select('user_email, progress_json, last_active_at, updated_at'),
      ]);

      const err = usersRes.error || progressRes.error;
      if (err) {
        console.error('[GuzoGo Storage] fetchTrainerCohortRemote error:', err);
        return {
          ok: false,
          users: localUsers,
          traineeStates: buildLocalFallback(),
          syncedAt,
          error: err.message,
        };
      }

      const mappedUsers = ((usersRes.data || []) as DbUserRow[]).map(mapDbRowToManagedUser);
      this.saveUsers(mappedUsers);

      const progressByEmail = new Map<string, DbProgressRow>();
      ((progressRes.data || []) as DbProgressRow[]).forEach((row) => {
        progressByEmail.set(normalizeEmail(row.user_email), row);
      });

      const traineeStates: Record<string, LearnerState> = {};
      mappedUsers
        .filter((u) => u.role === 'trainee')
        .forEach((u) => {
          const remoteRow = progressByEmail.get(normalizeEmail(u.email));
          const merged = mergeProgressPayload(u.email, u, remoteRow);
          traineeStates[u.email] = merged;
          // Refresh local cache cleanly from remote authority
          if (remoteRow) {
            this.saveUserState(u.email, merged);
          }
        });

      return {
        ok: true,
        users: mappedUsers,
        traineeStates,
        syncedAt,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sync cohort from Supabase.';
      console.error('[GuzoGo Storage] fetchTrainerCohortRemote exception:', err);
      return {
        ok: false,
        users: localUsers,
        traineeStates: buildLocalFallback(),
        syncedAt,
        error: msg,
      };
    }
  },

  async saveUserStateRemote(
    emailInput: string,
    state: LearnerState
  ): Promise<{ ok: boolean; error?: string; lastActiveAt: string }> {
    const email = normalizeEmail(emailInput);
    const nowIso = new Date().toISOString();
    const payload: LearnerState = {
      ...state,
      userEmail: email,
      lastActiveAt: nowIso,
    };

    const sb = getSupabaseClient();
    if (!sb) {
      this.saveUserState(email, { ...payload, remoteSynced: false });
      return { ok: true, lastActiveAt: nowIso };
    }

    try {
      const { error } = await sb.from('trainee_progress').upsert(
        {
          user_email: email,
          progress_json: { ...payload, remoteSynced: true },
          last_active_at: nowIso,
        },
        { onConflict: 'user_email' }
      );
      if (error) {
        console.error('[GuzoGo Storage] saveUserStateRemote error:', error);
        this.saveUserState(email, payload);
        return { ok: false, error: error.message, lastActiveAt: nowIso };
      }
      this.saveUserState(email, { ...payload, remoteSynced: true });
      return { ok: true, lastActiveAt: nowIso };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error syncing progress.';
      console.error('[GuzoGo Storage] saveUserStateRemote exception:', err);
      this.saveUserState(email, payload);
      return { ok: false, error: msg, lastActiveAt: nowIso };
    }
  },

  async resetUserStateRemote(
    emailInput: string
  ): Promise<{ ok: true; state: LearnerState } | { ok: false; message: string }> {
    const email = normalizeEmail(emailInput);
    const dirMeta = this.findUserByEmail(email);
    const nowIso = new Date().toISOString();
    const sb = getSupabaseClient();
    const fresh: LearnerState = {
      ...createDefaultLearnerState(email, dirMeta),
      lastActiveAt: nowIso,
      remoteSynced: Boolean(sb),
    };

    if (sb) {
      try {
        const { error } = await sb.from('trainee_progress').upsert(
          {
            user_email: email,
            progress_json: fresh,
            last_active_at: nowIso,
          },
          { onConflict: 'user_email' }
        );
        if (error) {
          console.error('[GuzoGo Storage] resetUserStateRemote error:', error);
          return { ok: false, message: `Remote reset failed: ${error.message}` };
        }
      } catch (err) {
        console.error('[GuzoGo Storage] resetUserStateRemote exception:', err);
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Remote reset failed.',
        };
      }
    }

    this.saveUserState(email, fresh);
    return { ok: true, state: fresh };
  },

  /**
   * Subscribes Trainer Workspace to live Postgres changes on `trainee_progress` and `users`.
   */
  subscribeToCohortRealtime(onChange: () => void): () => void {
    const sb = getSupabaseClient();
    if (!sb) return () => {};

    const channel = sb
      .channel('guzogo_trainer_cohort_live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'trainee_progress' },
        () => onChange()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'users' },
        () => onChange()
      )
      .subscribe();

    return () => {
      void sb.removeChannel(channel);
    };
  },

  // ---------------- Shared Trainer Admin Store ----------------
  loadAdminState(): AdminSharedState {
    const fallback = createDefaultAdminState();
    try {
      const raw = localStorage.getItem(ADMIN_STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as Partial<AdminSharedState>;
      return {
        platformUrlOverrides: {
          ...fallback.platformUrlOverrides,
          ...(parsed.platformUrlOverrides || {}),
        },
        privateVideoUrls: {
          ...fallback.privateVideoUrls,
          ...(parsed.privateVideoUrls || {}),
        },
        imageUrlOverrides: {
          ...fallback.imageUrlOverrides,
          ...(parsed.imageUrlOverrides || {}),
        },
        cmsModules: Array.isArray(parsed.cmsModules) ? parsed.cmsModules : undefined,
        questionBankOverrides: parsed.questionBankOverrides || undefined,
        videoOverrides: parsed.videoOverrides || undefined,
      };
    } catch {
      return fallback;
    }
  },

  saveAdminState(adminState: AdminSharedState): void {
    try {
      localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(adminState));
    } catch {
      // Ignore
    }
  },

  async loadAdminStateRemote(): Promise<AdminSharedState> {
    const localAdmin = this.loadAdminState();
    const sb = getSupabaseClient();
    if (!sb) return localAdmin;

    try {
      const { data, error } = await sb
        .from('course_overrides')
        .select('payload_json')
        .eq('id', CMS_OVERRIDE_ROW_ID)
        .maybeSingle();

      if (error || !data?.payload_json) {
        if (error) console.error('[GuzoGo Storage] loadAdminStateRemote error:', error);
        return localAdmin;
      }

      const fallback = createDefaultAdminState();
      const parsed = data.payload_json as Partial<AdminSharedState>;
      const merged: AdminSharedState = {
        platformUrlOverrides: {
          ...fallback.platformUrlOverrides,
          ...(parsed.platformUrlOverrides || {}),
        },
        privateVideoUrls: {
          ...fallback.privateVideoUrls,
          ...(parsed.privateVideoUrls || {}),
        },
        imageUrlOverrides: {
          ...fallback.imageUrlOverrides,
          ...(parsed.imageUrlOverrides || {}),
        },
        cmsModules: Array.isArray(parsed.cmsModules) ? parsed.cmsModules : undefined,
        questionBankOverrides: parsed.questionBankOverrides || undefined,
        videoOverrides: parsed.videoOverrides || undefined,
      };
      this.saveAdminState(merged);
      return merged;
    } catch (err) {
      console.error('[GuzoGo Storage] loadAdminStateRemote exception:', err);
      return localAdmin;
    }
  },

  async saveAdminStateRemote(
    adminState: AdminSharedState
  ): Promise<{ ok: boolean; error?: string }> {
    this.saveAdminState(adminState);
    const sb = getSupabaseClient();
    if (!sb) return { ok: true };

    try {
      const { error } = await sb.from('course_overrides').upsert(
        {
          id: CMS_OVERRIDE_ROW_ID,
          content_type: 'cms_bundle',
          target_id: 'all',
          payload_json: adminState,
        },
        { onConflict: 'id' }
      );
      if (error) {
        console.error('[GuzoGo Storage] saveAdminStateRemote error:', error);
        return { ok: false, error: error.message };
      }
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error syncing CMS changes.';
      console.error('[GuzoGo Storage] saveAdminStateRemote exception:', err);
      return {
        ok: false,
        error: msg,
      };
    }
  },
};
