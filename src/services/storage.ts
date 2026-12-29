import { MEDIA_ASSETS } from '../data/media';
import { REAL_PLATFORMS } from '../data/platforms';
import { INITIAL_COHORT_RECORDS } from '../data/referenceLibrary';
import { SEEDED_USERS } from '../data/usersSeed';
import { VIDEO_RESOURCES } from '../data/videos';
import {
  getSupabaseClient,
  getSupabaseConfigStatus,
  isSupabaseConfigured,
} from '../lib/supabase';
import {
  AccountProvisionStatus,
  AdminSharedState,
  LearnerState,
  LessonProgress,
  ManagedUser,
  PageQuizAttempt,
  PlatformId,
  UserRole,
  UserStatus,
} from '../types/lms';

type QuizScoreRecord = LearnerState['quizScores'][string];
import {
  deriveDisplayNameFromEmail,
  normalizeEmail,
  validateEmail,
} from '../utils/emailValidation';

export { normalizeEmail };

const USERS_DIRECTORY_KEY = 'guzogo_academy:users';
const SEED_VERSION_KEY = 'guzogo_academy:seed_v5';
const USER_PREFIX = 'guzogo_academy:user:';
const LEGACY_MERGED_PREFIX = 'guzogo_academy:legacy_merged:';
const ADMIN_STORAGE_KEY = 'guzogo_academy:admin';
const CMS_OVERRIDE_ROW_ID = 'global_cms_state';

const REMOVED_DUMMY_EMAILS = new Set([
  'trainer1@guzogo.com',
  'trainer2@guzogo.com',
  'trainee1@guzogo.com',
  'trainee2@guzogo.com',
]);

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

function getLegacyMergedKey(email: string): string {
  return `${LEGACY_MERGED_PREFIX}${normalizeEmail(email)}`;
}

function getPositionRank(moduleId?: string, pageId?: string): number {
  const modMatch = (moduleId || '').match(/\d+/);
  const pageMatch = (pageId || '').match(/p(\d+)/i);
  const modNum = modMatch ? Number(modMatch[0]) : 1;
  const pageNum = pageMatch ? Number(pageMatch[1]) : 1;
  return modNum * 100 + pageNum;
}

function rankPlatformStatus(status?: AccountProvisionStatus): number {
  if (status === 'Verified') return 3;
  if (status === 'Account Created') return 2;
  return 1;
}

function mergeLessonProgressMaps(
  remoteMap: Record<string, LessonProgress>,
  localMap: Record<string, LessonProgress>
): Record<string, LessonProgress> {
  const merged: Record<string, LessonProgress> = {};
  const allKeys = new Set([...Object.keys(remoteMap || {}), ...Object.keys(localMap || {})]);

  allKeys.forEach((lessonId) => {
    const r = remoteMap[lessonId];
    const l = localMap[lessonId];
    if (!r && l) {
      merged[lessonId] = l;
      return;
    }
    if (r && !l) {
      merged[lessonId] = r;
      return;
    }
    if (!r || !l) return;

    const attemptMap = new Map<string, PageQuizAttempt>();
    [...(r.attempts || []), ...(l.attempts || [])].forEach((att) => {
      const key = `${att.attemptNumber}::${att.attemptedAt}`;
      if (!attemptMap.has(key)) attemptMap.set(key, att);
    });
    const combinedAttempts = Array.from(attemptMap.values()).sort((a, b) => {
      if (a.attemptNumber !== b.attemptNumber) return a.attemptNumber - b.attemptNumber;
      return new Date(a.attemptedAt).getTime() - new Date(b.attemptedAt).getTime();
    });

    const usedQuestionIds = Array.from(
      new Set([...(r.usedQuestionIds || []), ...(l.usedQuestionIds || [])])
    );

    const activeDraw =
      (l.attempts?.length || 0) > (r.attempts?.length || 0)
        ? l.activeDraw ?? r.activeDraw ?? null
        : r.activeDraw ?? l.activeDraw ?? null;

    merged[lessonId] = {
      lessonId,
      usedQuestionIds,
      currentRound: Math.max(r.currentRound || 1, l.currentRound || 1),
      attempts: combinedAttempts,
      bestScorePct: Math.max(r.bestScorePct || 0, l.bestScorePct || 0),
      passed: Boolean(r.passed || l.passed),
      activeDraw,
    };
  });

  return merged;
}

function mergeQuizScoresMaps(
  remoteMap: Record<string, QuizScoreRecord>,
  localMap: Record<string, QuizScoreRecord>
): Record<string, QuizScoreRecord> {
  const merged: Record<string, QuizScoreRecord> = {};
  const keys = new Set([...Object.keys(remoteMap || {}), ...Object.keys(localMap || {})]);
  keys.forEach((k) => {
    const r = remoteMap[k];
    const l = localMap[k];
    if (!r && l) merged[k] = l;
    else if (r && !l) merged[k] = r;
    else if (r && l) {
      merged[k] = {
        score: Math.max(r.score, l.score),
        policyScore: Math.max(r.policyScore, l.policyScore),
        paymentScore: Math.max(r.paymentScore, l.paymentScore),
        attempts: Math.max(r.attempts, l.attempts),
      };
    }
  });
  return merged;
}

function mergeFurtherAheadLearnerState(
  emailInput: string,
  userMeta: Partial<ManagedUser> | undefined,
  remoteState: LearnerState,
  localState: LearnerState
): LearnerState {
  const email = normalizeEmail(emailInput);
  const completedPageIds = Array.from(
    new Set([...(remoteState.completedPageIds || []), ...(localState.completedPageIds || [])])
  );
  const confirmedCompletionPages = Array.from(
    new Set([
      ...(remoteState.confirmedCompletionPages || []),
      ...(localState.confirmedCompletionPages || []),
    ])
  );
  const watchedVideoIds = Array.from(
    new Set([...(remoteState.watchedVideoIds || []), ...(localState.watchedVideoIds || [])])
  );

  const lessonProgress = mergeLessonProgressMaps(
    remoteState.lessonProgress || {},
    localState.lessonProgress || {}
  );
  const quizScores = mergeQuizScoresMaps(
    remoteState.quizScores || {},
    localState.quizScores || {}
  );

  const quizAttempts: Record<string, PageQuizAttempt> = {
    ...(remoteState.quizAttempts || {}),
  };
  Object.entries(localState.quizAttempts || {}).forEach(([k, lAtt]) => {
    const rAtt = quizAttempts[k];
    if (!rAtt || (lAtt.passed && !rAtt.passed) || lAtt.pct > rAtt.pct) {
      quizAttempts[k] = lAtt;
    }
  });

  const remotePos = getPositionRank(remoteState.activeModuleId, remoteState.activePageId);
  const localPos = getPositionRank(localState.activeModuleId, localState.activePageId);
  const useLocalPos = localPos > remotePos;

  const platformAccounts = { ...remoteState.platformAccounts };
  (['call-center', 'partner-portal', 'amadeus'] as PlatformId[]).forEach((pid) => {
    const rAcc = remoteState.platformAccounts[pid];
    const lAcc = localState.platformAccounts[pid];
    if (!lAcc) return;
    const setupChecks: Record<string, boolean> = { ...(rAcc.setupChecks || {}) };
    Object.entries(lAcc.setupChecks || {}).forEach(([k, v]) => {
      if (v) setupChecks[k] = true;
    });
    const practicalChecks: Record<string, boolean> = { ...(rAcc.practicalChecks || {}) };
    Object.entries(lAcc.practicalChecks || {}).forEach(([k, v]) => {
      if (v) practicalChecks[k] = true;
    });
    platformAccounts[pid] = {
      status:
        rankPlatformStatus(lAcc.status) > rankPlatformStatus(rAcc.status)
          ? lAcc.status
          : rAcc.status,
      loginEmail: rAcc.loginEmail || lAcc.loginEmail,
      setupChecks,
      practicalChecks,
      trainerVerified: Boolean(rAcc.trainerVerified || lAcc.trainerVerified),
    };
  });

  const shadowingMap = new Map<string, LearnerState['shadowingLogs'][number]>();
  [...(remoteState.shadowingLogs || []), ...(localState.shadowingLogs || [])].forEach((log) => {
    const prev = shadowingMap.get(log.id);
    shadowingMap.set(log.id, {
      ...log,
      approved: Boolean(prev?.approved || log.approved),
    });
  });

  const reverseShadowingChecks: Record<string, boolean> = {
    ...(remoteState.reverseShadowingChecks || {}),
  };
  Object.entries(localState.reverseShadowingChecks || {}).forEach(([k, v]) => {
    if (v) reverseShadowingChecks[k] = true;
  });

  const rCert = remoteState.day15ExamResult;
  const lCert = localState.day15ExamResult;
  const day15ExamResult =
    lCert && (!rCert || (lCert.passed && !rCert.passed) || lCert.overallScore > rCert.overallScore)
      ? lCert
      : rCert;

  const lastActiveTimes = [remoteState.lastActiveAt, localState.lastActiveAt]
    .filter((v): v is string => Boolean(v))
    .sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

  return {
    ...remoteState,
    userEmail: email,
    traineeName:
      userMeta?.fullName ||
      localState.traineeName ||
      remoteState.traineeName ||
      deriveDisplayNameFromEmail(email),
    cohortLabel: userMeta?.cohortNote || localState.cohortLabel || remoteState.cohortLabel,
    completedPageIds,
    confirmedCompletionPages,
    watchedVideoIds,
    lessonProgress,
    quizAttempts,
    quizScores,
    platformAccounts,
    shadowingLogs: Array.from(shadowingMap.values()),
    reverseShadowingChecks,
    reverseShadowingTrainerApproved: Boolean(
      remoteState.reverseShadowingTrainerApproved || localState.reverseShadowingTrainerApproved
    ),
    day15ExamResult,
    trainerUnlockedUpToModule: Math.max(
      remoteState.trainerUnlockedUpToModule || 1,
      localState.trainerUnlockedUpToModule || 1
    ),
    activeModuleId: useLocalPos ? localState.activeModuleId : remoteState.activeModuleId,
    activePageId: useLocalPos ? localState.activePageId : remoteState.activePageId,
    lastActiveAt: lastActiveTimes[0] || new Date().toISOString(),
  };
}

function isMergedAheadOfRemote(
  merged: LearnerState,
  hasRemoteRow: boolean,
  remoteState: LearnerState
): boolean {
  if (!hasRemoteRow) return true;
  if (merged.completedPageIds.length > remoteState.completedPageIds.length) return true;
  if (merged.confirmedCompletionPages.length > remoteState.confirmedCompletionPages.length) {
    return true;
  }
  if (merged.watchedVideoIds.length > remoteState.watchedVideoIds.length) return true;
  if (
    getPositionRank(merged.activeModuleId, merged.activePageId) >
    getPositionRank(remoteState.activeModuleId, remoteState.activePageId)
  ) {
    return true;
  }
  if (
    (merged.trainerUnlockedUpToModule || 1) > (remoteState.trainerUnlockedUpToModule || 1)
  ) {
    return true;
  }
  if (merged.shadowingLogs.length > remoteState.shadowingLogs.length) return true;
  if (Boolean(merged.day15ExamResult?.passed) && !remoteState.day15ExamResult?.passed) {
    return true;
  }

  for (const [lessonId, mProg] of Object.entries(merged.lessonProgress)) {
    const rProg = remoteState.lessonProgress[lessonId];
    if (!rProg) return true;
    if (mProg.attempts.length > rProg.attempts.length) return true;
    if (mProg.usedQuestionIds.length > rProg.usedQuestionIds.length) return true;
    if (mProg.passed && !rProg.passed) return true;
  }
  return false;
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
  emailInput = '',
  userMeta?: Partial<ManagedUser>
): LearnerState {
  const email = normalizeEmail(emailInput);
  const displayName = userMeta?.fullName || (email ? deriveDisplayNameFromEmail(email) : 'Specialist');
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
        loginEmail: email ? `${emailPrefix}+b2b@guzogo.com` : '',
        setupChecks: {},
        practicalChecks: {},
        trainerVerified: false,
      },
      amadeus: {
        status: 'Pending Admin Setup',
        loginEmail: 'ADDET08GZ',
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

function stripLegacyDummyCacheOnce(existing: ManagedUser[]): ManagedUser[] {
  try {
    if (localStorage.getItem(SEED_VERSION_KEY) === '1') {
      return existing;
    }
    const cleaned = existing
      .map((u) => ({ ...u, email: normalizeEmail(u.email) }))
      .filter((u) => !REMOVED_DUMMY_EMAILS.has(u.email));
    localStorage.setItem(USERS_DIRECTORY_KEY, JSON.stringify(cleaned));
    REMOVED_DUMMY_EMAILS.forEach((dummyEmail) => {
      try {
        localStorage.removeItem(getUserStorageKey(dummyEmail));
      } catch {
        // Ignore
      }
    });
    localStorage.setItem(SEED_VERSION_KEY, '1');
    return cleaned;
  } catch {
    return existing;
  }
}

export const storageService = {
  // ---------------- Sync Status Inspection ----------------
  async checkSyncStatus(): Promise<SyncStatusInfo> {
    const config = getSupabaseConfigStatus();
    if (!config.configured) {
      return {
        mode: 'local-only',
        label: config.error || 'Supabase environment variables are not configured.',
        detail: config.error,
      };
    }

    const sb = getSupabaseClient();
    if (!sb) {
      return {
        mode: 'local-only',
        label: 'Supabase client could not initialize.',
        detail: config.error,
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
          label: `Supabase Error: ${firstErr.message}`,
          detail: firstErr.message,
        };
      }
      return {
        mode: 'remote-active',
        label: 'Live Supabase Sync: Connected',
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error reaching Supabase';
      console.error('[GuzoGo Storage] Supabase connectivity exception:', err);
      return {
        mode: 'remote-error',
        label: `Supabase Unreachable: ${msg}`,
        detail: msg,
      };
    }
  },

  // ---------------- Local User Directory (Cache + Offline Fallback Only) ----------------
  loadUsers(): ManagedUser[] {
    try {
      const raw = localStorage.getItem(USERS_DIRECTORY_KEY);
      if (!raw) {
        if (isSupabaseConfigured()) {
          // Never auto-seed dummy accounts when Supabase is primary database
          return [];
        }
        const fallbackSeeded = SEEDED_USERS.map((u) => ({
          ...u,
          email: normalizeEmail(u.email),
        }));
        this.saveUsers(fallbackSeeded);
        localStorage.setItem(SEED_VERSION_KEY, '1');
        return fallbackSeeded;
      }
      const parsed = JSON.parse(raw) as ManagedUser[];
      if (!Array.isArray(parsed)) return [];
      return stripLegacyDummyCacheOnce(parsed);
    } catch {
      return isSupabaseConfigured() ? [] : SEEDED_USERS;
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
      localStorage.removeItem(getLegacyMergedKey(cleanTarget));
    } catch {
      // Ignore
    }
    return { ok: true, users: updated };
  },

  // ---------------- Remote Supabase User Directory (Primary Source of Truth) ----------------
  async fetchUsersRemote(): Promise<
    { ok: true; users: ManagedUser[] } | { ok: false; message: string; users: ManagedUser[] }
  > {
    const sb = getSupabaseClient();
    const localUsers = this.loadUsers();
    if (!sb) {
      const cfg = getSupabaseConfigStatus();
      return isSupabaseConfigured()
        ? { ok: true, users: localUsers }
        : { ok: false, message: cfg.error || 'Supabase not configured.', users: localUsers };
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
        // Ensure a deleted user does not linger in local cache
        const pruned = this.loadUsers().filter((u) => normalizeEmail(u.email) !== clean);
        this.saveUsers(pruned);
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
      const cfg = getSupabaseConfigStatus();
      if (isSupabaseConfigured()) {
        return { ok: false, message: cfg.error || 'Supabase client unavailable.' };
      }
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
      // Wait for explicit Supabase DELETE confirmation (trainee_progress cascades via FK)
      const { error } = await sb.from('users').delete().eq('email', cleanTarget);
      if (error) {
        console.error('[GuzoGo Storage] deleteUserRemote error:', error);
        return { ok: false, message: `Failed to delete user from Supabase: ${error.message}` };
      }

      // Verify row is actually removed in case an RLS policy silently blocked DELETE
      const { data: remaining, error: checkError } = await sb
        .from('users')
        .select('email')
        .eq('email', cleanTarget)
        .maybeSingle();

      if (checkError) {
        console.error('[GuzoGo Storage] deleteUserRemote verify error:', checkError);
        return {
          ok: false,
          message: `Delete verification error: ${checkError.message}`,
        };
      }
      if (remaining) {
        return {
          ok: false,
          message:
            'Supabase RLS blocked deleting this user row. Please allow DELETE on public.users.',
        };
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

  // ---------------- Isolated Per-Trainee State (Cache + One-Time Legacy Migration) ----------------
  hasRawUserState(emailInput: string): boolean {
    try {
      return Boolean(localStorage.getItem(getUserStorageKey(emailInput)));
    } catch {
      return false;
    }
  },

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
        completedPageIds: Array.isArray(parsed.completedPageIds) ? parsed.completedPageIds : [],
        confirmedCompletionPages: Array.isArray(parsed.confirmedCompletionPages)
          ? parsed.confirmedCompletionPages
          : [],
        watchedVideoIds: Array.isArray(parsed.watchedVideoIds) ? parsed.watchedVideoIds : [],
        lessonProgress: parsed.lessonProgress || {},
        quizAttempts: parsed.quizAttempts || {},
        quizScores: parsed.quizScores || {},
        platformAccounts: {
          ...fallback.platformAccounts,
          ...(parsed.platformAccounts || {}),
        },
        shadowingLogs: Array.isArray(parsed.shadowingLogs) ? parsed.shadowingLogs : [],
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
   * Loads trainee progress with Supabase as primary source of truth.
   * Performs a safe ONE-TIME legacy migration merge when first authenticating on a browser
   * that already holds further-ahead localStorage progress (e.g., Module 4 locally while DB is empty/behind).
   * After Supabase confirmation, remote DB state is strictly authoritative.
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

      const remoteRow = data as DbProgressRow | null;
      const remoteState = mergeProgressPayload(email, dirMeta, remoteRow);

      let alreadyMigrated = false;
      try {
        alreadyMigrated = localStorage.getItem(getLegacyMergedKey(email)) === '1';
      } catch {
        alreadyMigrated = false;
      }

      if (!alreadyMigrated) {
        const hasLocal = this.hasRawUserState(email);
        const localState = hasLocal ? this.loadUserState(email) : null;
        const merged = localState
          ? mergeFurtherAheadLearnerState(email, dirMeta, remoteState, localState)
          : remoteState;

        const needsUpsert =
          !remoteRow || (localState ? isMergedAheadOfRemote(merged, true, remoteState) : false);

        if (needsUpsert) {
          const nowIso = merged.lastActiveAt || new Date().toISOString();
          const payload: LearnerState = {
            ...merged,
            lastActiveAt: nowIso,
            remoteSynced: true,
          };
          const { error: upsertErr } = await sb.from('trainee_progress').upsert(
            {
              user_email: email,
              progress_json: payload,
              last_active_at: nowIso,
            },
            { onConflict: 'user_email' }
          );
          if (upsertErr) {
            console.error('[GuzoGo Storage] legacy merge / starter upsert error:', upsertErr);
            return { ok: false, state: merged, error: upsertErr.message };
          }
          try {
            localStorage.setItem(getLegacyMergedKey(email), '1');
          } catch {
            // Ignore
          }
          this.saveUserState(email, payload);
          return { ok: true, state: payload };
        }

        try {
          localStorage.setItem(getLegacyMergedKey(email), '1');
        } catch {
          // Ignore
        }
        this.saveUserState(email, remoteState);
        return { ok: true, state: remoteState };
      }

      // Already migrated: Supabase is strictly authoritative
      if (!remoteRow) {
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
          console.error('[GuzoGo Storage] starter upsert error:', upsertErr);
          return { ok: false, state: starter, error: upsertErr.message };
        }
        this.saveUserState(email, starter);
        return { ok: true, state: starter };
      }

      this.saveUserState(email, remoteState);
      return { ok: true, state: remoteState };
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

    const config = getSupabaseConfigStatus();
    const sb = getSupabaseClient();
    if (!sb) {
      return {
        ok: false,
        users: localUsers,
        traineeStates: buildLocalFallback(),
        syncedAt,
        error: config.error || 'Missing Supabase configuration.',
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
