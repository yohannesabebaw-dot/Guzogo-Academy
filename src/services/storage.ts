import { MEDIA_ASSETS } from '../data/media';
import { COURSE_MODULES } from '../data/modules';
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
  AuthSession,
  CourseModule,
  LearnerState,
  LessonProgress,
  ManagedUser,
  PageQuizAttempt,
  PlatformId,
  TraineeProgressHistoryEntry,
  UserRole,
  UserStatus,
} from '../types/lms';
import {
  deriveDisplayNameFromEmail,
  normalizeEmail,
  validateEmail,
} from '../utils/emailValidation';
import { computeTraineeProgressMetrics } from './progressMetrics';

export { normalizeEmail };

type QuizScoreRecord = LearnerState['quizScores'][string];

const SESSION_STORAGE_KEY = 'guzogo_academy:session';
const USERS_DIRECTORY_KEY = 'guzogo_academy:users';
const SEED_VERSION_KEY = 'guzogo_academy:seed_v6';
const PROGRESS_CACHE_PREFIX = 'guzogo_academy:progress:';
const LEGACY_USER_PREFIX = 'guzogo_academy:user:';
const LEGACY_MERGED_PREFIX = 'guzogo_academy:legacy_merged:';
const ADMIN_STORAGE_KEY = 'guzogo_academy:admin';
const CMS_OVERRIDE_ROW_ID = 'global_cms_state';

const SHARED_UNSCOPED_PROGRESS_KEYS = [
  'guzogo_progress',
  'progress',
  'currentProgress',
  'guzogo_academy:progress',
];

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

interface DbHistoryRow {
  id: number;
  user_email: string;
  progress_json: Partial<LearnerState> | null;
  reason?: string | null;
  created_at: string;
}

function cloneValue<T>(val: T): T {
  if (typeof structuredClone === 'function') {
    return structuredClone(val);
  }
  return JSON.parse(JSON.stringify(val)) as T;
}

export function getUserStorageKey(email: string): string {
  return `${PROGRESS_CACHE_PREFIX}${normalizeEmail(email)}`;
}

function getLegacyUserKey(email: string): string {
  return `${LEGACY_USER_PREFIX}${normalizeEmail(email)}`;
}

function getLegacyMergedKey(email: string): string {
  return `${LEGACY_MERGED_PREFIX}${normalizeEmail(email)}`;
}

function clearSharedUnscopedProgressKeys(): void {
  try {
    SHARED_UNSCOPED_PROGRESS_KEYS.forEach((k) => localStorage.removeItem(k));
  } catch {
    // Ignore storage unavailability
  }
}

function readActiveSessionSafe(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    return parsed?.email ? parsed : null;
  } catch {
    return null;
  }
}

function logProgressSync(
  email: string,
  action: string,
  state: LearnerState,
  source: string,
  modules: CourseModule[] = COURSE_MODULES
): void {
  if (typeof console === 'undefined' || typeof console.info !== 'function') return;
  const m = computeTraineeProgressMetrics(state, modules);
  console.info(
    `[ProgressSync] ${normalizeEmail(email)} | ${action} | ${m.passedCount}/${m.totalPages} (${m.overallPct}%) | ${m.currentStepLabel} | ${source}`
  );
}

function hasGenuineTraineeActivity(st: Partial<LearnerState>): boolean {
  const completedCount = Array.isArray(st.completedPageIds) ? st.completedPageIds.length : 0;
  const recoveredCount = Array.isArray(st.trainerRecoveredPageIds)
    ? st.trainerRecoveredPageIds.length
    : 0;
  const confirmedCount = Array.isArray(st.confirmedCompletionPages)
    ? st.confirmedCompletionPages.length
    : 0;
  const watchedCount = Array.isArray(st.watchedVideoIds) ? st.watchedVideoIds.length : 0;
  const shadowingCount = Array.isArray(st.shadowingLogs) ? st.shadowingLogs.length : 0;
  const attemptsCount = Object.values(st.lessonProgress || {}).reduce(
    (sum, lp) => sum + (Array.isArray(lp?.attempts) ? lp.attempts.length : 0),
    0
  );
  const legacyAttemptsCount = Object.keys(st.quizAttempts || {}).length;
  return (
    completedCount > 0 ||
    recoveredCount > 0 ||
    confirmedCount > 0 ||
    watchedCount > 0 ||
    shadowingCount > 0 ||
    attemptsCount > 0 ||
    legacyAttemptsCount > 0 ||
    Boolean(st.day15ExamResult)
  );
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
      merged[lessonId] = cloneValue(l);
      return;
    }
    if (r && !l) {
      merged[lessonId] = cloneValue(r);
      return;
    }
    if (!r || !l) return;

    const attemptMap = new Map<string, PageQuizAttempt>();
    [...(r.attempts || []), ...(l.attempts || [])].forEach((att) => {
      const key = `${att.pageId || lessonId}::${att.attemptNumber}::${att.attemptedAt}`;
      if (!attemptMap.has(key)) attemptMap.set(key, cloneValue(att));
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
        : (l.activeDraw?.attemptNumber || 0) >= (r.activeDraw?.attemptNumber || 0)
        ? l.activeDraw ?? r.activeDraw ?? null
        : r.activeDraw ?? l.activeDraw ?? null;

    merged[lessonId] = {
      lessonId,
      usedQuestionIds,
      currentRound: Math.max(r.currentRound || 1, l.currentRound || 1),
      attempts: combinedAttempts,
      bestScorePct: Math.max(r.bestScorePct || 0, l.bestScorePct || 0),
      passed: Boolean(r.passed || l.passed),
      activeDraw: activeDraw ? cloneValue(activeDraw) : null,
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
    if (!r && l) merged[k] = cloneValue(l);
    else if (r && !l) merged[k] = cloneValue(r);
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
  localState: LearnerState,
  modules: CourseModule[] = COURSE_MODULES
): LearnerState {
  const email = normalizeEmail(emailInput);
  if (localState.userEmail && normalizeEmail(localState.userEmail) !== email) {
    console.error(
      `[GuzoGo Storage] Refusing merge: payload userEmail (${localState.userEmail}) !== target (${email})`
    );
    return cloneValue(remoteState);
  }

  const completedPageIds = Array.from(
    new Set([...(remoteState.completedPageIds || []), ...(localState.completedPageIds || [])])
  );
  const trainerRecoveredPageIds = Array.from(
    new Set([
      ...(remoteState.trainerRecoveredPageIds || []),
      ...(localState.trainerRecoveredPageIds || []),
    ])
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

  const quizAttempts: Record<string, PageQuizAttempt> = cloneValue(
    remoteState.quizAttempts || {}
  );
  Object.entries(localState.quizAttempts || {}).forEach(([k, lAtt]) => {
    const rAtt = quizAttempts[k];
    if (
      !rAtt ||
      (lAtt.passed && !rAtt.passed) ||
      lAtt.attemptNumber > rAtt.attemptNumber ||
      lAtt.pct > rAtt.pct
    ) {
      quizAttempts[k] = cloneValue(lAtt);
    }
  });

  const platformAccounts = cloneValue(remoteState.platformAccounts);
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
      loginEmail: lAcc.loginEmail || rAcc.loginEmail,
      setupChecks,
      practicalChecks,
      trainerVerified: Boolean(rAcc.trainerVerified || lAcc.trainerVerified),
    };
  });

  const shadowingMap = new Map<string, LearnerState['shadowingLogs'][number]>();
  [...(remoteState.shadowingLogs || []), ...(localState.shadowingLogs || [])].forEach((log) => {
    const prev = shadowingMap.get(log.id);
    shadowingMap.set(log.id, {
      ...cloneValue(log),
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
      ? cloneValue(lCert)
      : rCert
      ? cloneValue(rCert)
      : null;

  const lastActiveTimes = [remoteState.lastActiveAt, localState.lastActiveAt]
    .filter((v): v is string => Boolean(v))
    .sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

  const mergedCandidate: LearnerState = {
    ...cloneValue(remoteState),
    userEmail: email,
    traineeName:
      userMeta?.fullName ||
      localState.traineeName ||
      remoteState.traineeName ||
      deriveDisplayNameFromEmail(email),
    cohortLabel: userMeta?.cohortNote || localState.cohortLabel || remoteState.cohortLabel,
    completedPageIds,
    trainerRecoveredPageIds,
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
    activeModuleId: remoteState.activeModuleId || 'm1',
    activePageId: remoteState.activePageId || 'm1-p1',
  };

  // Recalculate sequential currentModule / currentPage strictly from merged passedPages
  const computed = computeTraineeProgressMetrics(mergedCandidate, modules);
  mergedCandidate.activeModuleId = computed.currentModuleId;
  mergedCandidate.activePageId = computed.currentPageId;
  mergedCandidate.lastActiveAt = hasGenuineTraineeActivity(mergedCandidate)
    ? lastActiveTimes[0] || new Date().toISOString()
    : undefined;

  return mergedCandidate;
}

function isMergedAheadOfRemote(
  merged: LearnerState,
  hasRemoteRow: boolean,
  remoteState: LearnerState
): boolean {
  if (!hasRemoteRow) return true;
  const remoteCompleted = new Set(remoteState.completedPageIds || []);
  if ((merged.completedPageIds || []).some((id) => !remoteCompleted.has(id))) return true;

  const remoteRecovered = new Set(remoteState.trainerRecoveredPageIds || []);
  if ((merged.trainerRecoveredPageIds || []).some((id) => !remoteRecovered.has(id))) return true;

  const remoteConfirmed = new Set(remoteState.confirmedCompletionPages || []);
  if ((merged.confirmedCompletionPages || []).some((id) => !remoteConfirmed.has(id))) {
    return true;
  }

  const remoteWatched = new Set(remoteState.watchedVideoIds || []);
  if ((merged.watchedVideoIds || []).some((id) => !remoteWatched.has(id))) return true;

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
    const rUsed = new Set(rProg.usedQuestionIds || []);
    if ((mProg.usedQuestionIds || []).some((id) => !rUsed.has(id))) return true;
    if (mProg.passed && !rProg.passed) return true;
  }
  return false;
}

function rowToLearnerState(
  emailInput: string,
  userMeta: Partial<ManagedUser> | undefined,
  remoteRow?: DbProgressRow | null
): LearnerState {
  const email = normalizeEmail(emailInput);
  const base = createDefaultLearnerState(email, userMeta);
  const parsed = remoteRow?.progress_json || {};

  if (parsed.userEmail && normalizeEmail(parsed.userEmail) !== email) {
    console.error(
      `[GuzoGo Storage] Ignoring mismatched progress_json payload (${parsed.userEmail}) for row (${email})`
    );
    return {
      ...base,
      lastActiveAt: remoteRow?.last_active_at || undefined,
      remoteSynced: Boolean(remoteRow),
    };
  }

  const candidate: LearnerState = {
    ...base,
    ...cloneValue(parsed),
    userEmail: email,
    traineeName: userMeta?.fullName || parsed.traineeName || base.traineeName,
    cohortLabel: userMeta?.cohortNote || parsed.cohortLabel || base.cohortLabel,
    completedPageIds: Array.isArray(parsed.completedPageIds) ? [...parsed.completedPageIds] : [],
    trainerRecoveredPageIds: Array.isArray(parsed.trainerRecoveredPageIds)
      ? [...parsed.trainerRecoveredPageIds]
      : [],
    confirmedCompletionPages: Array.isArray(parsed.confirmedCompletionPages)
      ? [...parsed.confirmedCompletionPages]
      : [],
    watchedVideoIds: Array.isArray(parsed.watchedVideoIds) ? [...parsed.watchedVideoIds] : [],
    lessonProgress: parsed.lessonProgress ? cloneValue(parsed.lessonProgress) : {},
    quizAttempts: parsed.quizAttempts ? cloneValue(parsed.quizAttempts) : {},
    quizScores: parsed.quizScores ? cloneValue(parsed.quizScores) : {},
    platformAccounts: {
      ...base.platformAccounts,
      ...(parsed.platformAccounts ? cloneValue(parsed.platformAccounts) : {}),
    },
    shadowingLogs: Array.isArray(parsed.shadowingLogs) ? cloneValue(parsed.shadowingLogs) : [],
    reverseShadowingChecks: {
      ...base.reverseShadowingChecks,
      ...(parsed.reverseShadowingChecks || {}),
    },
    rolePlayRubric: {
      ...base.rolePlayRubric,
      ...(parsed.rolePlayRubric || {}),
    },
  };

  const activeTimestamp = hasGenuineTraineeActivity(candidate)
    ? remoteRow?.last_active_at || parsed.lastActiveAt || remoteRow?.updated_at || undefined
    : undefined;

  return {
    ...candidate,
    lastActiveAt: activeTimestamp,
    remoteSynced: Boolean(remoteRow),
  };
}

function mergeRowsListIntoState(
  normalizedEmail: string,
  userMeta: Partial<ManagedUser> | undefined,
  rows: DbProgressRow[],
  modules: CourseModule[] = COURSE_MODULES
): { state: LearnerState; hasRemoteRow: boolean; hadDuplicates: boolean } {
  if (!rows || rows.length === 0) {
    return {
      state: createDefaultLearnerState(normalizedEmail, userMeta),
      hasRemoteRow: false,
      hadDuplicates: false,
    };
  }

  if (rows.length > 1) {
    console.warn(
      `[ProgressSync] Duplicate/case-variant trainee_progress rows detected for ${normalizedEmail}:`,
      rows.map((r) => r.user_email)
    );
  }

  const sorted = [...rows].sort(
    (a, b) =>
      new Date(a.updated_at || a.last_active_at || 0).getTime() -
      new Date(b.updated_at || b.last_active_at || 0).getTime()
  );

  let acc = rowToLearnerState(normalizedEmail, userMeta, sorted[0]);
  for (let i = 1; i < sorted.length; i++) {
    const nextRowState = rowToLearnerState(normalizedEmail, userMeta, sorted[i]);
    acc = mergeFurtherAheadLearnerState(normalizedEmail, userMeta, acc, nextRowState, modules);
  }

  const metrics = computeTraineeProgressMetrics(acc, modules);
  acc.activeModuleId = metrics.currentModuleId;
  acc.activePageId = metrics.currentPageId;
  acc.remoteSynced = true;

  return {
    state: acc,
    hasRemoteRow: true,
    hadDuplicates: rows.length > 1,
  };
}

async function fetchMatchingProgressRowsRemote(
  sb: NonNullable<ReturnType<typeof getSupabaseClient>>,
  normalizedEmail: string
): Promise<{ ok: boolean; rows: DbProgressRow[]; error?: string }> {
  const escaped = normalizedEmail.replace(/([%_\\])/g, '\\$1');
  const res = await sb
    .from('trainee_progress')
    .select('*')
    .ilike('user_email', `%${escaped}%`);

  if (res.error) {
    return { ok: false, rows: [], error: res.error.message };
  }

  const rows = ((res.data || []) as DbProgressRow[]).filter(
    (r) => normalizeEmail(r.user_email) === normalizedEmail
  );

  return { ok: true, rows };
}

async function upsertAndVerifyTraineeProgressRow(
  sb: NonNullable<ReturnType<typeof getSupabaseClient>>,
  normalizedEmail: string,
  payload: LearnerState,
  lastActiveAt: string | null,
  modules: CourseModule[] = COURSE_MODULES
): Promise<{ ok: true; verifiedState: LearnerState } | { ok: false; error: string }> {
  const executeUpsert = async (includeNullTimestamp: boolean) => {
    if (includeNullTimestamp) {
      return sb
        .from('trainee_progress')
        .upsert(
          {
            user_email: normalizedEmail,
            progress_json: payload,
            last_active_at: lastActiveAt,
          },
          { onConflict: 'user_email' }
        )
        .select('*')
        .single();
    }
    return sb
      .from('trainee_progress')
      .upsert(
        {
          user_email: normalizedEmail,
          progress_json: payload,
        },
        { onConflict: 'user_email' }
      )
      .select('*')
      .single();
  };

  let res = await executeUpsert(true);
  if (res.error?.code === '23502' && lastActiveAt === null) {
    res = await executeUpsert(false);
  }

  if (res.error || !res.data) {
    const errMsg = res.error?.message || 'Supabase returned no row after upsert.';
    console.error('[ProgressSync] Supabase upsert verification failed:', res.error || errMsg);
    return { ok: false, error: errMsg };
  }

  const returnedRow = res.data as DbProgressRow;
  if (normalizeEmail(returnedRow.user_email) !== normalizedEmail) {
    return {
      ok: false,
      error: `Row verification mismatch: expected ${normalizedEmail}, got ${returnedRow.user_email}.`,
    };
  }

  const returnedCompleted = new Set(returnedRow.progress_json?.completedPageIds || []);
  const missingPages = (payload.completedPageIds || []).filter((id) => !returnedCompleted.has(id));
  if (missingPages.length > 0) {
    return {
      ok: false,
      error: `Verification failed: saved row is missing completed pages (${missingPages.join(', ')}).`,
    };
  }

  const verifiedState = rowToLearnerState(normalizedEmail, undefined, returnedRow);
  const metrics = computeTraineeProgressMetrics(verifiedState, modules);
  verifiedState.activeModuleId = metrics.currentModuleId;
  verifiedState.activePageId = metrics.currentPageId;
  verifiedState.remoteSynced = true;

  return { ok: true, verifiedState };
}

function readTaggedCachedUserState(emailInput: string): LearnerState | null {
  clearSharedUnscopedProgressKeys();
  const email = normalizeEmail(emailInput);
  if (!email) return null;
  const dirMeta = storageService.findUserByEmail(email);

  const tryParseOwnedKey = (key: string): LearnerState | null => {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<LearnerState> & { user_email?: string };
      const taggedEmail = normalizeEmail(parsed?.userEmail || parsed?.user_email || '');
      if (!taggedEmail || taggedEmail !== email) {
        console.warn(
          `[GuzoGo Storage] Ignoring untagged or mismatched cached progress at ${key} (tagged=${taggedEmail || 'none'}, expected=${email})`
        );
        return null;
      }
      const base = createDefaultLearnerState(email, dirMeta);
      const merged: LearnerState = {
        ...base,
        ...cloneValue(parsed),
        userEmail: email,
        traineeName: dirMeta?.fullName || parsed.traineeName || base.traineeName,
        cohortLabel: dirMeta?.cohortNote || parsed.cohortLabel || base.cohortLabel,
        completedPageIds: Array.isArray(parsed.completedPageIds)
          ? [...parsed.completedPageIds]
          : [],
        trainerRecoveredPageIds: Array.isArray(parsed.trainerRecoveredPageIds)
          ? [...parsed.trainerRecoveredPageIds]
          : [],
        confirmedCompletionPages: Array.isArray(parsed.confirmedCompletionPages)
          ? [...parsed.confirmedCompletionPages]
          : [],
        watchedVideoIds: Array.isArray(parsed.watchedVideoIds)
          ? [...parsed.watchedVideoIds]
          : [],
        lessonProgress: parsed.lessonProgress ? cloneValue(parsed.lessonProgress) : {},
        quizAttempts: parsed.quizAttempts ? cloneValue(parsed.quizAttempts) : {},
        quizScores: parsed.quizScores ? cloneValue(parsed.quizScores) : {},
        platformAccounts: {
          ...base.platformAccounts,
          ...(parsed.platformAccounts ? cloneValue(parsed.platformAccounts) : {}),
        },
        shadowingLogs: Array.isArray(parsed.shadowingLogs)
          ? cloneValue(parsed.shadowingLogs)
          : [],
        reverseShadowingChecks: {
          ...base.reverseShadowingChecks,
          ...(parsed.reverseShadowingChecks || {}),
        },
        rolePlayRubric: {
          ...base.rolePlayRubric,
          ...(parsed.rolePlayRubric || {}),
        },
      };
      if (!hasGenuineTraineeActivity(merged)) {
        merged.lastActiveAt = undefined;
      }
      return merged;
    } catch {
      return null;
    }
  };

  const primary = tryParseOwnedKey(getUserStorageKey(email));
  if (primary) return primary;

  const legacy = tryParseOwnedKey(getLegacyUserKey(email));
  if (legacy) {
    try {
      localStorage.setItem(getUserStorageKey(email), JSON.stringify(legacy));
      localStorage.removeItem(getLegacyUserKey(email));
    } catch {
      // Ignore
    }
    return legacy;
  }

  return null;
}

export function createDefaultLearnerState(
  emailInput = '',
  userMeta?: Partial<ManagedUser>
): LearnerState {
  const email = normalizeEmail(emailInput);
  const displayName =
    userMeta?.fullName || (email ? deriveDisplayNameFromEmail(email) : 'Specialist');
  const emailPrefix = email.split('@')[0] || 'specialist';

  return {
    userEmail: email,
    traineeName: displayName,
    cohortLabel: userMeta?.cohortNote || 'Batch 2026-Q4 · Solget Travel PLC',
    completedPageIds: [],
    trainerRecoveredPageIds: [],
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
    cohortRecords: cloneValue(INITIAL_COHORT_RECORDS),
    trainerUnlockedUpToModule: 1,
    activeModuleId: 'm1',
    activePageId: 'm1-p1',
    lastActiveAt: undefined,
    remoteSynced: false,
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

function stripLegacyCachesOnce(existing: ManagedUser[]): ManagedUser[] {
  clearSharedUnscopedProgressKeys();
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
        localStorage.removeItem(getLegacyUserKey(dummyEmail));
        localStorage.removeItem(getLegacyMergedKey(dummyEmail));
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

function logCohortDiagnostics(
  users: ManagedUser[],
  traineeStates: Record<string, LearnerState>,
  modules: CourseModule[] = COURSE_MODULES
): void {
  const rows = users
    .filter((u) => u.role === 'trainee')
    .map((u) => {
      const email = normalizeEmail(u.email);
      const st = traineeStates[email] || createDefaultLearnerState(email, u);
      const m = computeTraineeProgressMetrics(st, modules);
      return {
        email,
        passedCount: `${m.passedCount}/${m.totalPages} (${m.overallPct}%)`,
        currentStep: `${m.currentStepLabel}${m.currentPageTitle ? ` (${m.currentPageTitle})` : ''}`,
        avgQuiz: m.avgQuizScore !== null ? `${m.avgQuizScore}%` : '—',
        lastActiveAt: m.lastActiveAt || 'Not Started',
      };
    });
  if (typeof console !== 'undefined' && typeof console.info === 'function') {
    console.info('[GuzoGo Trainer Cohort Sync]', rows);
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
    clearSharedUnscopedProgressKeys();
    try {
      const raw = localStorage.getItem(USERS_DIRECTORY_KEY);
      if (!raw) {
        if (isSupabaseConfigured()) {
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
      return stripLegacyCachesOnce(parsed);
    } catch {
      return isSupabaseConfigured() ? [] : cloneValue(SEEDED_USERS);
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
      localStorage.removeItem(getLegacyUserKey(cleanTarget));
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
          lastActiveAt: undefined,
          remoteSynced: true,
        };
        const verified = await upsertAndVerifyTraineeProgressRow(
          sb,
          cleanEmail,
          defaultProgress,
          null
        );
        if (!verified.ok) {
          console.error('[GuzoGo Storage] starter trainee_progress upsert error:', verified.error);
          return {
            ok: false,
            message: `User created, but starter progress row failed: ${verified.error}`,
          };
        }
        this.saveUserState(cleanEmail, verified.verifiedState);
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
        return { ok: false, message: `Failed to delete user from Supabase: ${error.message}` };
      }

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

  // ---------------- Isolated Per-Trainee State ----------------
  loadUserState(emailInput: string): LearnerState {
    const email = normalizeEmail(emailInput);
    const dirMeta = this.findUserByEmail(email);
    const tagged = readTaggedCachedUserState(email);
    if (tagged) return tagged;
    return createDefaultLearnerState(email, dirMeta);
  },

  saveUserState(emailInput: string, state: LearnerState): void {
    const email = normalizeEmail(emailInput);
    if (!email || email === 'trainer-preview@guzogo.com') return;
    if (state.userEmail && normalizeEmail(state.userEmail) !== email) {
      console.error(
        `[GuzoGo Storage] Blocked local cache save mismatch: state.userEmail=${state.userEmail} !== ${email}`
      );
      return;
    }
    clearSharedUnscopedProgressKeys();
    try {
      localStorage.setItem(
        getUserStorageKey(email),
        JSON.stringify({ ...cloneValue(state), userEmail: email })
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
   * Loads a single trainee's progress from Supabase (merging any duplicate case-variant rows),
   * never overwriting a further-ahead Supabase row with older localStorage.
   * Immediately refreshes email-scoped localStorage cache to match the verified remote state.
   */
  async loadUserStateRemote(
    emailInput: string,
    modules: CourseModule[] = COURSE_MODULES
  ): Promise<{ ok: boolean; state: LearnerState; error?: string }> {
    const email = normalizeEmail(emailInput);
    const dirMeta = this.findUserByEmail(email);
    const sb = getSupabaseClient();
    if (!sb) {
      const local = this.loadUserState(email);
      logProgressSync(email, 'hydrate', local, 'local-offline', modules);
      return { ok: true, state: local };
    }

    try {
      const fetchRes = await fetchMatchingProgressRowsRemote(sb, email);
      if (!fetchRes.ok) {
        console.error('[ProgressSync] loadUserStateRemote error:', fetchRes.error);
        const fallback = this.loadUserState(email);
        logProgressSync(email, 'hydrate-error-fallback', fallback, fetchRes.error || 'error', modules);
        return {
          ok: false,
          state: fallback,
          error: fetchRes.error,
        };
      }

      const { state: remoteState, hasRemoteRow, hadDuplicates } = mergeRowsListIntoState(
        email,
        dirMeta,
        fetchRes.rows,
        modules
      );

      let alreadyMigrated = false;
      try {
        alreadyMigrated = localStorage.getItem(getLegacyMergedKey(email)) === '1';
      } catch {
        alreadyMigrated = false;
      }

      // Check local cache ONLY if explicitly tagged with exact normalized email
      const taggedLocal = readTaggedCachedUserState(email);
      if (!alreadyMigrated || hadDuplicates || !hasRemoteRow) {
        const merged = taggedLocal
          ? mergeFurtherAheadLearnerState(email, dirMeta, remoteState, taggedLocal, modules)
          : remoteState;

        const needsUpsert =
          !hasRemoteRow ||
          hadDuplicates ||
          (taggedLocal ? isMergedAheadOfRemote(merged, true, remoteState) : false);

        if (needsUpsert) {
          const activeTs = hasGenuineTraineeActivity(merged)
            ? merged.lastActiveAt || new Date().toISOString()
            : null;
          const payload: LearnerState = {
            ...cloneValue(merged),
            userEmail: email,
            lastActiveAt: activeTs || undefined,
            lastMutationReason: !hasRemoteRow
              ? 'Initial starter row created'
              : hadDuplicates
              ? 'Merged duplicate/case-variant rows'
              : 'Synced ahead email-scoped local progress',
            remoteSynced: true,
          };

          const verified = await upsertAndVerifyTraineeProgressRow(
            sb,
            email,
            payload,
            activeTs,
            modules
          );
          if (!verified.ok) {
            console.error('[ProgressSync] loadUserStateRemote upsert failed:', verified.error);
            return { ok: false, state: merged, error: verified.error };
          }
          try {
            localStorage.setItem(getLegacyMergedKey(email), '1');
          } catch {
            // Ignore
          }
          this.saveUserState(email, verified.verifiedState);
          logProgressSync(email, 'hydrate+merge-upsert', verified.verifiedState, 'supabase-verified', modules);
          return { ok: true, state: verified.verifiedState };
        }
      }

      try {
        localStorage.setItem(getLegacyMergedKey(email), '1');
      } catch {
        // Ignore
      }
      // Refresh local cache cleanly from authoritative Supabase state
      this.saveUserState(email, remoteState);
      logProgressSync(email, 'hydrate', remoteState, 'supabase', modules);
      return { ok: true, state: remoteState };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load remote progress.';
      console.error('[ProgressSync] loadUserStateRemote exception:', err);
      return {
        ok: false,
        state: this.loadUserState(email),
        error: msg,
      };
    }
  },

  /**
   * Targeted single-student fetch for the Trainer `Inspect` drawer:
   * handles case-variant duplicates by merging rather than dropping any row.
   */
  async loadTraineeRowForTrainerRemote(
    emailInput: string,
    userMeta?: Partial<ManagedUser>,
    modules: CourseModule[] = COURSE_MODULES
  ): Promise<{ ok: boolean; state: LearnerState; error?: string }> {
    const email = normalizeEmail(emailInput);
    const meta = userMeta || this.findUserByEmail(email);
    const sb = getSupabaseClient();
    if (!sb) {
      return { ok: true, state: this.loadUserState(email) };
    }

    try {
      const fetchRes = await fetchMatchingProgressRowsRemote(sb, email);
      if (!fetchRes.ok) {
        console.error('[ProgressSync] loadTraineeRowForTrainerRemote error:', fetchRes.error);
        return {
          ok: false,
          state: createDefaultLearnerState(email, meta),
          error: fetchRes.error,
        };
      }

      const { state: resolved } = mergeRowsListIntoState(email, meta, fetchRes.rows, modules);
      logProgressSync(email, 'trainer-inspect-fetch', resolved, 'supabase', modules);
      return { ok: true, state: resolved };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load student record.';
      console.error('[ProgressSync] loadTraineeRowForTrainerRemote exception:', err);
      return {
        ok: false,
        state: createDefaultLearnerState(email, meta),
        error: msg,
      };
    }
  },

  /**
   * Fetches ALL users (role = 'trainee') and ALL rows from `trainee_progress` in parallel,
   * merges any duplicate case-variant rows per normalized email inside a Map, and looks up
   * each student strictly via `progressMap.get(email)`.
   */
  async fetchTrainerCohortRemote(modules: CourseModule[] = COURSE_MODULES): Promise<{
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
          const email = normalizeEmail(u.email);
          map[email] = {
            ...this.loadUserState(email),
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
        sb.from('trainee_progress').select('*'),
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

      const rowsByEmail = new Map<string, DbProgressRow[]>();
      ((progressRes.data || []) as DbProgressRow[]).forEach((row) => {
        const key = normalizeEmail(row.user_email);
        if (!key) return;
        const bucket = rowsByEmail.get(key) || [];
        bucket.push(row);
        rowsByEmail.set(key, bucket);
      });

      const traineeStates: Record<string, LearnerState> = {};
      mappedUsers
        .filter((u) => u.role === 'trainee')
        .forEach((u) => {
          const email = normalizeEmail(u.email);
          const rowsForUser = rowsByEmail.get(email) || [];
          const { state: resolved, hasRemoteRow } = mergeRowsListIntoState(
            email,
            u,
            rowsForUser,
            modules
          );
          traineeStates[email] = resolved;
          if (hasRemoteRow) {
            this.saveUserState(email, resolved);
          }
        });

      logCohortDiagnostics(mappedUsers, traineeStates, modules);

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

  /**
   * Monotonic additive-only save + `.select('*').single()` DB verification.
   * Never drops passed pages, quiz attempts, or usedQuestionIds from existing remote state.
   */
  async saveUserStateRemote(
    emailInput: string,
    state: LearnerState,
    options?: { reason?: string; modules?: CourseModule[] }
  ): Promise<{ ok: boolean; state?: LearnerState; error?: string; lastActiveAt?: string }> {
    const modules = options?.modules || COURSE_MODULES;
    const normalizedEmail = normalizeEmail(emailInput);
    if (!normalizedEmail || normalizedEmail === 'trainer-preview@guzogo.com') {
      const msg = `Invalid target email (${normalizedEmail || 'empty'}) for trainee progress write.`;
      console.error(`[ProgressSync] ${msg}`);
      return { ok: false, error: msg };
    }

    if (normalizeEmail(state.userEmail) !== normalizedEmail) {
      const msg = `Security mismatch blocked: progress.user_email (${state.userEmail}) !== target (${normalizedEmail}).`;
      console.error(`[ProgressSync] ${msg}`);
      return { ok: false, error: msg };
    }

    const activeSession = readActiveSessionSafe();
    if (
      activeSession &&
      activeSession.role === 'trainee' &&
      normalizeEmail(activeSession.email) !== normalizedEmail
    ) {
      const msg = `Session isolation guard blocked cross-account write: session (${activeSession.email}) !== target (${normalizedEmail}).`;
      console.error(`[ProgressSync] ${msg}`);
      return { ok: false, error: msg };
    }

    const sb = getSupabaseClient();
    if (!sb) {
      const active = hasGenuineTraineeActivity(state);
      const activeTimestamp = active ? new Date().toISOString() : undefined;
      const computed = computeTraineeProgressMetrics(state, modules);
      const localPayload: LearnerState = {
        ...cloneValue(state),
        userEmail: normalizedEmail,
        activeModuleId: computed.currentModuleId,
        activePageId: computed.currentPageId,
        lastActiveAt: activeTimestamp,
        lastMutationReason: options?.reason || state.lastMutationReason,
        remoteSynced: false,
      };
      this.saveUserState(normalizedEmail, localPayload);
      logProgressSync(normalizedEmail, options?.reason || 'save', localPayload, 'local-offline', modules);
      return { ok: true, state: localPayload, lastActiveAt: activeTimestamp };
    }

    try {
      // Pre-read latest remote state so concurrent/stale snapshots never overwrite further-ahead data
      const remoteFetch = await fetchMatchingProgressRowsRemote(sb, normalizedEmail);
      if (!remoteFetch.ok) {
        const errMsg = `Pre-save sync read failed: ${remoteFetch.error || 'Unknown error'}`;
        console.error(`[ProgressSync] ${errMsg}`);
        return { ok: false, error: errMsg };
      }

      let targetPayload: LearnerState;
      if (remoteFetch.rows.length > 0) {
        const { state: existingRemote } = mergeRowsListIntoState(
          normalizedEmail,
          undefined,
          remoteFetch.rows,
          modules
        );
        targetPayload = mergeFurtherAheadLearnerState(
          normalizedEmail,
          undefined,
          existingRemote,
          state,
          modules
        );
      } else {
        targetPayload = {
          ...cloneValue(state),
          userEmail: normalizedEmail,
        };
        const computed = computeTraineeProgressMetrics(targetPayload, modules);
        targetPayload.activeModuleId = computed.currentModuleId;
        targetPayload.activePageId = computed.currentPageId;
      }

      const active = hasGenuineTraineeActivity(targetPayload);
      const activeTimestamp = active ? new Date().toISOString() : undefined;
      targetPayload.lastActiveAt = activeTimestamp;
      targetPayload.lastMutationReason = options?.reason || state.lastMutationReason || 'Progress update';
      targetPayload.remoteSynced = true;

      const verified = await upsertAndVerifyTraineeProgressRow(
        sb,
        normalizedEmail,
        targetPayload,
        activeTimestamp || null,
        modules
      );
      if (!verified.ok) {
        return { ok: false, error: verified.error };
      }

      this.saveUserState(normalizedEmail, verified.verifiedState);
      logProgressSync(
        normalizedEmail,
        options?.reason || 'save',
        verified.verifiedState,
        'supabase-verified',
        modules
      );
      return {
        ok: true,
        state: verified.verifiedState,
        lastActiveAt: verified.verifiedState.lastActiveAt,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error syncing progress.';
      console.error('[ProgressSync] saveUserStateRemote exception:', err);
      return { ok: false, error: msg };
    }
  },

  /**
   * Explicit Trainer Reset scoped strictly to one normalized `user_email`.
   * This is the only operation permitted to shrink progress back to Module 1 · Page 1.
   */
  async resetUserStateRemote(
    emailInput: string,
    modules: CourseModule[] = COURSE_MODULES
  ): Promise<{ ok: true; state: LearnerState } | { ok: false; message: string }> {
    const normalizedEmail = normalizeEmail(emailInput);
    const dirMeta = this.findUserByEmail(normalizedEmail);
    const sb = getSupabaseClient();
    const fresh: LearnerState = {
      ...createDefaultLearnerState(normalizedEmail, dirMeta),
      lastActiveAt: undefined,
      lastMutationReason: 'Explicit Trainer Reset to Module 1',
      remoteSynced: Boolean(sb),
    };

    if (sb) {
      try {
        const verified = await upsertAndVerifyTraineeProgressRow(
          sb,
          normalizedEmail,
          fresh,
          null,
          modules
        );
        if (!verified.ok) {
          return { ok: false, message: `Remote reset failed: ${verified.error}` };
        }
        this.saveUserState(normalizedEmail, verified.verifiedState);
        logProgressSync(normalizedEmail, 'trainer-reset', verified.verifiedState, 'supabase-verified', modules);
        return { ok: true, state: verified.verifiedState };
      } catch (err) {
        console.error('[ProgressSync] resetUserStateRemote exception:', err);
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Remote reset failed.',
        };
      }
    }

    this.saveUserState(normalizedEmail, fresh);
    return { ok: true, state: fresh };
  },

  // ---------------- Trainer Progress History & Recovery ----------------
  async fetchTraineeHistoryRemote(
    emailInput: string
  ): Promise<{ ok: boolean; entries: TraineeProgressHistoryEntry[]; error?: string }> {
    const normalizedEmail = normalizeEmail(emailInput);
    const sb = getSupabaseClient();
    if (!sb) {
      return {
        ok: false,
        entries: [],
        error: 'Connect Supabase to inspect trainee_progress_history snapshots.',
      };
    }

    try {
      const { data, error } = await sb
        .from('trainee_progress_history')
        .select('id, user_email, progress_json, reason, created_at')
        .eq('user_email', normalizedEmail)
        .order('created_at', { ascending: false })
        .limit(25);

      if (error) {
        console.error('[ProgressSync] fetchTraineeHistoryRemote error:', error);
        return { ok: false, entries: [], error: error.message };
      }

      const entries: TraineeProgressHistoryEntry[] = ((data || []) as DbHistoryRow[]).map((r) => ({
        id: r.id,
        userEmail: normalizeEmail(r.user_email),
        progressJson: r.progress_json || {},
        reason: r.reason || null,
        createdAt: r.created_at,
      }));
      return { ok: true, entries };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load history snapshots.';
      console.error('[ProgressSync] fetchTraineeHistoryRemote exception:', err);
      return { ok: false, entries: [], error: msg };
    }
  },

  async restoreTraineeSnapshotRemote(
    emailInput: string,
    snapshotJson: Partial<LearnerState>,
    reason: string,
    modules: CourseModule[] = COURSE_MODULES
  ): Promise<{ ok: true; state: LearnerState } | { ok: false; message: string }> {
    const normalizedEmail = normalizeEmail(emailInput);
    const dirMeta = this.findUserByEmail(normalizedEmail);
    const sb = getSupabaseClient();
    if (!sb) {
      return { ok: false, message: 'Supabase must be connected to restore a snapshot.' };
    }

    const cleanReason = reason.trim() || 'Restored from history snapshot';
    const restored = rowToLearnerState(normalizedEmail, dirMeta, {
      user_email: normalizedEmail,
      progress_json: snapshotJson,
    });
    const computed = computeTraineeProgressMetrics(restored, modules);
    restored.activeModuleId = computed.currentModuleId;
    restored.activePageId = computed.currentPageId;
    restored.lastMutationReason = cleanReason;
    restored.lastActiveAt = hasGenuineTraineeActivity(restored)
      ? new Date().toISOString()
      : undefined;
    restored.remoteSynced = true;

    const verified = await upsertAndVerifyTraineeProgressRow(
      sb,
      normalizedEmail,
      restored,
      restored.lastActiveAt || null,
      modules
    );
    if (!verified.ok) {
      return { ok: false, message: verified.error };
    }
    this.saveUserState(normalizedEmail, verified.verifiedState);
    logProgressSync(
      normalizedEmail,
      'trainer-restore-snapshot',
      verified.verifiedState,
      'supabase-verified',
      modules
    );
    return { ok: true, state: verified.verifiedState };
  },

  /**
   * Manually marks completed modules/pages strictly for a single trainee with a required reason note,
   * WITHOUT inventing any fake quiz attempt scores or attempts.
   */
  async applyTrainerManualRecoveryRemote(
    emailInput: string,
    targetCompletedPageIds: string[],
    reason: string,
    modules: CourseModule[] = COURSE_MODULES
  ): Promise<{ ok: true; state: LearnerState } | { ok: false; message: string }> {
    const cleanReason = reason.trim();
    if (!cleanReason) {
      return { ok: false, message: 'A recovery reason note is required.' };
    }

    const normalizedEmail = normalizeEmail(emailInput);
    const dirMeta = this.findUserByEmail(normalizedEmail);
    const sb = getSupabaseClient();

    try {
      let baseState: LearnerState;
      if (sb) {
        const fetchRes = await fetchMatchingProgressRowsRemote(sb, normalizedEmail);
        if (!fetchRes.ok) {
          return { ok: false, message: fetchRes.error || 'Failed to read current trainee state.' };
        }
        baseState = mergeRowsListIntoState(
          normalizedEmail,
          dirMeta,
          fetchRes.rows,
          modules
        ).state;
      } else {
        baseState = this.loadUserState(normalizedEmail);
      }

      const validPageIds = new Set(modules.flatMap((m) => m.pages.map((p) => p.id)));
      const cleanSelected = Array.from(
        new Set(targetCompletedPageIds.filter((id) => validPageIds.has(id)))
      );

      // Union existing passed pages + newly recovered pages (never fabricate quiz scores or attempts)
      const mergedCompleted = Array.from(
        new Set([...(baseState.completedPageIds || []), ...cleanSelected])
      );
      const mergedRecovered = Array.from(
        new Set([...(baseState.trainerRecoveredPageIds || []), ...cleanSelected])
      );

      const nextState: LearnerState = {
        ...cloneValue(baseState),
        userEmail: normalizedEmail,
        completedPageIds: mergedCompleted,
        trainerRecoveredPageIds: mergedRecovered,
        lastMutationReason: cleanReason,
        lastActiveAt: new Date().toISOString(),
        remoteSynced: Boolean(sb),
      };

      const computed = computeTraineeProgressMetrics(nextState, modules);
      nextState.activeModuleId = computed.currentModuleId;
      nextState.activePageId = computed.currentPageId;

      if (!sb) {
        this.saveUserState(normalizedEmail, nextState);
        return { ok: true, state: nextState };
      }

      const verified = await upsertAndVerifyTraineeProgressRow(
        sb,
        normalizedEmail,
        nextState,
        nextState.lastActiveAt || null,
        modules
      );
      if (!verified.ok) {
        return { ok: false, message: verified.error };
      }
      this.saveUserState(normalizedEmail, verified.verifiedState);
      logProgressSync(
        normalizedEmail,
        'trainer-manual-recovery',
        verified.verifiedState,
        'supabase-verified',
        modules
      );
      return { ok: true, state: verified.verifiedState };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Manual recovery write failed.';
      console.error('[ProgressSync] applyTrainerManualRecoveryRemote exception:', err);
      return { ok: false, message: msg };
    }
  },

  /**
   * Subscribes Trainer Workspace to live Postgres changes on `trainee_progress` and `users`,
   * exposing `payload.new.user_email` / `payload.old.user_email` so the matching row refreshes accurately.
   */
  subscribeToCohortRealtime(
    onProgressEvent: (changedEmail: string | null) => void,
    onUserEvent?: (changedEmail: string | null) => void
  ): () => void {
    const sb = getSupabaseClient();
    if (!sb) return () => {};

    const channel = sb
      .channel('guzogo_trainer_cohort_live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'trainee_progress' },
        (payload) => {
          const newRec = payload.new as { user_email?: string } | null;
          const oldRec = payload.old as { user_email?: string } | null;
          const rawEmail = newRec?.user_email || oldRec?.user_email || null;
          onProgressEvent(rawEmail ? normalizeEmail(rawEmail) : null);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'users' },
        (payload) => {
          const newRec = payload.new as { email?: string } | null;
          const oldRec = payload.old as { email?: string } | null;
          const rawEmail = newRec?.email || oldRec?.email || null;
          if (onUserEvent) {
            onUserEvent(rawEmail ? normalizeEmail(rawEmail) : null);
          } else {
            onProgressEvent(null);
          }
        }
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
