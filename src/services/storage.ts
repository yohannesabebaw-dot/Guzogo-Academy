import { MEDIA_ASSETS } from '../data/media';
import { COURSE_MODULES } from '../data/modules';
import { REAL_PLATFORMS } from '../data/platforms';
import { SEEDED_USERS } from '../data/usersSeed';
import { VIDEO_RESOURCES } from '../data/videos';
import {
  getSupabaseClient,
  getSupabaseConfigStatus,
  getSupabaseCredentials,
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
const OUTBOX_CACHE_PREFIX = 'guzogo_academy:outbox:';
const LEGACY_USER_PREFIX = 'guzogo_academy:user:';
const LEGACY_MERGED_PREFIX = 'guzogo_academy:legacy_merged:';
const ADMIN_STORAGE_KEY = 'guzogo_academy:admin';
const CMS_VERSION_KEY = 'guzogo_academy:cms_version';
const CMS_OVERRIDE_ROW_ID = 'global_cms_state';
const SAVE_TIMEOUT_MS = 8000;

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

export function getOutboxStorageKey(email: string): string {
  return `${OUTBOX_CACHE_PREFIX}${normalizeEmail(email)}`;
}

export interface OutboxRecord {
  userEmail: string;
  state: LearnerState;
  reason: string;
  queuedAt: string;
}

function withTimeout<T>(
  promise: PromiseLike<T>,
  ms = SAVE_TIMEOUT_MS,
  timeoutMessage = `Cloud save timed out after ${Math.round(ms / 1000)}s.`
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(timeoutMessage)), ms);
    Promise.resolve(promise)
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

function parseTimestampMs(val?: string | null): number {
  if (!val) return 0;
  let d = new Date(val);
  if (Number.isNaN(d.getTime()) && val.includes(' EAT')) {
    const normalized = val.replace(' EAT', ':00+03:00').replace(' ', 'T');
    d = new Date(normalized);
  }
  return Number.isNaN(d.getTime()) ? 0 : d.getTime();
}

function compactAttempt(attempt: PageQuizAttempt): PageQuizAttempt {
  const answers =
    Array.isArray(attempt.answers) && attempt.answers.length > 0
      ? attempt.answers
      : Array.isArray(attempt.questions) && attempt.questions.length > 0
      ? attempt.questions.map((q, idx) => {
          const chosenIdx = attempt.selectedIndices?.[idx] ?? -1;
          return {
            questionId: q.questionId,
            selectedOptionIndex: chosenIdx,
            optionOrder: q.optionOrder,
            isCorrect: chosenIdx === q.shuffledCorrectIndex,
          };
        })
      : undefined;

  const questionIds =
    Array.isArray(attempt.questionIds) && attempt.questionIds.length > 0
      ? attempt.questionIds
      : answers
      ? answers.map((a) => a.questionId)
      : undefined;

  return {
    attemptId: attempt.attemptId || `${attempt.pageId}-a${attempt.attemptNumber}`,
    attemptNumber: attempt.attemptNumber,
    round: attempt.round,
    lessonId: attempt.lessonId || attempt.pageId,
    pageId: attempt.pageId,
    ...(attempt.source ? { source: attempt.source } : {}),
    ...(answers ? { answers } : {}),
    ...(questionIds ? { questionIds } : {}),
    selectedIndices:
      attempt.selectedIndices || (answers ? answers.map((a) => a.selectedOptionIndex) : []),
    scoreCount: attempt.scoreCount,
    totalCount: attempt.totalCount,
    pct: attempt.pct,
    passed: attempt.passed,
    requiredPct: attempt.requiredPct,
    attemptedAt: attempt.attemptedAt,
    submittedAt: attempt.submittedAt || attempt.attemptedAt,
    missedQuestionIds: attempt.missedQuestionIds || [],
  };
}

function compactLearnerStateForRemote(
  state: LearnerState,
  modules: CourseModule[] = COURSE_MODULES
): LearnerState {
  const cloned = cloneValue(state);
  const completedSet = new Set(cloned.completedPageIds || []);
  const compactLessonProgress: Record<string, LessonProgress> = {};

  Object.entries(cloned.lessonProgress || {}).forEach(([lessonId, lp]) => {
    const compactedAttempts = (lp.attempts || []).map(compactAttempt);
    const hasPassed =
      Boolean(lp.passed) ||
      compactedAttempts.some((a) => a.passed) ||
      completedSet.has(lessonId);

    compactLessonProgress[lessonId] = {
      ...lp,
      passed: hasPassed,
      attempts: compactedAttempts,
      // Explicitly clear activeDraw on pass so passed lessons never keep stale activeDraw payloads
      activeDraw: hasPassed ? null : lp.activeDraw ? cloneValue(lp.activeDraw) : null,
    };
  });

  // Avoid duplicating attempts in both `quizAttempts` and `lessonProgress`:
  // only keep `quizAttempts[k]` if `lessonProgress[k].attempts` has no records for `k`
  const compactQuizAttempts: Record<string, PageQuizAttempt> = {};
  Object.entries(cloned.quizAttempts || {}).forEach(([k, att]) => {
    if ((compactLessonProgress[k]?.attempts?.length || 0) === 0) {
      compactQuizAttempts[k] = compactAttempt(att);
    }
  });

  // Automatically clear trainerPositionSync markers for any page that now has real quiz attempts
  const cleanedPositionSyncIds = Array.from(
    new Set(
      (cloned.trainerPositionSyncPageIds || []).filter(
        (pid) => (compactLessonProgress[pid]?.attempts?.length || 0) === 0
      )
    )
  );

  // Strip cohortRecords completely from individual trainee progress_json rows
  const { cohortRecords: _omittedCohortRecords, ...withoutCohortRecords } = cloned;
  const compacted: LearnerState = {
    ...withoutCohortRecords,
    lessonProgress: compactLessonProgress,
    quizAttempts: compactQuizAttempts,
    trainerPositionSyncPageIds: cleanedPositionSyncIds,
  };

  // Always keep activeModuleId, activePageId & trainerUnlockedUpToModule synced to union of completedPageIds
  const metrics = computeTraineeProgressMetrics(compacted, modules);
  compacted.activeModuleId = metrics.currentModuleId;
  compacted.activePageId = metrics.currentPageId;
  compacted.trainerUnlockedUpToModule = Math.max(
    compacted.trainerUnlockedUpToModule || 1,
    metrics.highestUnlockedModule
  );

  return compacted;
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
  const positionSyncCount = Array.isArray(st.trainerPositionSyncPageIds)
    ? st.trainerPositionSyncPageIds.length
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
    positionSyncCount > 0 ||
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
    const attemptDensity = (a: PageQuizAttempt) =>
      (a.answers?.length || 0) + (a.questions?.length || 0) + (a.selectedIndices?.length || 0);
    [...(r.attempts || []), ...(l.attempts || [])].forEach((att) => {
      const key =
        att.attemptId || `${att.pageId || lessonId}::${att.attemptNumber}::${att.attemptedAt}`;
      const compacted = compactAttempt(cloneValue(att));
      const existing = attemptMap.get(key);
      if (!existing || attemptDensity(compacted) > attemptDensity(existing)) {
        attemptMap.set(key, compacted);
      }
    });
    const combinedAttempts = Array.from(attemptMap.values()).sort((a, b) => {
      if (a.attemptNumber !== b.attemptNumber) return a.attemptNumber - b.attemptNumber;
      return parseTimestampMs(a.submittedAt || a.attemptedAt) - parseTimestampMs(b.submittedAt || b.attemptedAt);
    });

    const usedQuestionIds = Array.from(
      new Set([...(r.usedQuestionIds || []), ...(l.usedQuestionIds || [])])
    );
    const mergedPassed = Boolean(r.passed || l.passed || combinedAttempts.some((a) => a.passed));

    const activeDraw = mergedPassed
      ? null
      : (l.attempts?.length || 0) > (r.attempts?.length || 0)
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
      passed: mergedPassed,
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
  const lessonProgress = mergeLessonProgressMaps(
    remoteState.lessonProgress || {},
    localState.lessonProgress || {}
  );
  const trainerPositionSyncPageIds = Array.from(
    new Set([
      ...(remoteState.trainerPositionSyncPageIds || []),
      ...(localState.trainerPositionSyncPageIds || []),
    ])
  ).filter((pid) => (lessonProgress[pid]?.attempts?.length || 0) === 0);
  const confirmedCompletionPages = Array.from(
    new Set([
      ...(remoteState.confirmedCompletionPages || []),
      ...(localState.confirmedCompletionPages || []),
    ])
  );
  const watchedVideoIds = Array.from(
    new Set([...(remoteState.watchedVideoIds || []), ...(localState.watchedVideoIds || [])])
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
    trainerPositionSyncPageIds,
    positionSyncMeta: localState.positionSyncMeta || remoteState.positionSyncMeta,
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

  // Recalculate sequential currentModule / currentPage & trainerUnlockedUpToModule strictly from merged passedPages
  const computed = computeTraineeProgressMetrics(mergedCandidate, modules);
  mergedCandidate.activeModuleId = computed.currentModuleId;
  mergedCandidate.activePageId = computed.currentPageId;
  mergedCandidate.trainerUnlockedUpToModule = Math.max(
    mergedCandidate.trainerUnlockedUpToModule || 1,
    computed.highestUnlockedModule
  );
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

  const remotePositionSync = new Set(remoteState.trainerPositionSyncPageIds || []);
  if ((merged.trainerPositionSyncPageIds || []).some((id) => !remotePositionSync.has(id))) {
    return true;
  }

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
    const mAnsTotal = mProg.attempts.reduce((s, a) => s + (a.answers?.length || 0), 0);
    const rAnsTotal = rProg.attempts.reduce((s, a) => s + (a.answers?.length || 0), 0);
    if (mAnsTotal > rAnsTotal) return true;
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
    trainerPositionSyncPageIds: Array.isArray(parsed.trainerPositionSyncPageIds)
      ? [...parsed.trainerPositionSyncPageIds]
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
  acc.trainerUnlockedUpToModule = Math.max(
    acc.trainerUnlockedUpToModule || 1,
    metrics.highestUnlockedModule
  );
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
  const res = await withTimeout(
    sb.from('trainee_progress').select('*').ilike('user_email', `%${escaped}%`),
    SAVE_TIMEOUT_MS,
    'Timed out fetching trainee progress from Supabase.'
  );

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
  const compactPayload = compactLearnerStateForRemote({
    ...payload,
    userEmail: normalizedEmail,
  });

  const executeUpsert = async (includeNullTimestamp: boolean) => {
    if (includeNullTimestamp) {
      return withTimeout(
        sb
          .from('trainee_progress')
          .upsert(
            {
              user_email: normalizedEmail,
              progress_json: compactPayload,
              last_active_at: lastActiveAt,
            },
            { onConflict: 'user_email' }
          )
          .select('user_email, updated_at, last_active_at')
          .single(),
        SAVE_TIMEOUT_MS
      );
    }
    return withTimeout(
      sb
        .from('trainee_progress')
        .upsert(
          {
            user_email: normalizedEmail,
            progress_json: compactPayload,
          },
          { onConflict: 'user_email' }
        )
        .select('user_email, updated_at, last_active_at')
        .single(),
      SAVE_TIMEOUT_MS
    );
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

  const returnedMeta = res.data as {
    user_email: string;
    updated_at?: string | null;
    last_active_at?: string | null;
  };
  if (normalizeEmail(returnedMeta.user_email) !== normalizedEmail) {
    return {
      ok: false,
      error: `Row verification mismatch: expected ${normalizedEmail}, got ${returnedMeta.user_email}.`,
    };
  }

  const verifiedState = rowToLearnerState(normalizedEmail, undefined, {
    user_email: normalizedEmail,
    progress_json: compactPayload,
    last_active_at: returnedMeta.last_active_at ?? lastActiveAt,
    updated_at: returnedMeta.updated_at,
  });
  const metrics = computeTraineeProgressMetrics(verifiedState, modules);
  verifiedState.activeModuleId = metrics.currentModuleId;
  verifiedState.activePageId = metrics.currentPageId;
  verifiedState.trainerUnlockedUpToModule = Math.max(
    verifiedState.trainerUnlockedUpToModule || 1,
    metrics.highestUnlockedModule
  );
  verifiedState.remoteSynced = true;

  return { ok: true, verifiedState };
}

function parseOwnedLearnerPayload(
  raw: string,
  email: string,
  dirMeta?: Partial<ManagedUser>
): LearnerState | null {
  try {
    const parsedRaw = JSON.parse(raw) as
      | (Partial<LearnerState> & { user_email?: string; state?: Partial<LearnerState> })
      | null;
    if (!parsedRaw || typeof parsedRaw !== 'object') return null;

    // Support both raw LearnerState payloads and OutboxRecord envelopes ({ userEmail, state })
    const inner =
      parsedRaw.state && typeof parsedRaw.state === 'object' ? parsedRaw.state : parsedRaw;
    const taggedEmail = normalizeEmail(
      parsedRaw.userEmail || parsedRaw.user_email || inner.userEmail || ''
    );
    if (!taggedEmail || taggedEmail !== email) {
      return null;
    }

    const base = createDefaultLearnerState(email, dirMeta);
    const merged: LearnerState = {
      ...base,
      ...cloneValue(inner),
      userEmail: email,
      traineeName: dirMeta?.fullName || inner.traineeName || base.traineeName,
      cohortLabel: dirMeta?.cohortNote || inner.cohortLabel || base.cohortLabel,
      completedPageIds: Array.isArray(inner.completedPageIds)
        ? [...inner.completedPageIds]
        : [],
      trainerRecoveredPageIds: Array.isArray(inner.trainerRecoveredPageIds)
        ? [...inner.trainerRecoveredPageIds]
        : [],
      trainerPositionSyncPageIds: Array.isArray(inner.trainerPositionSyncPageIds)
        ? [...inner.trainerPositionSyncPageIds]
        : [],
      confirmedCompletionPages: Array.isArray(inner.confirmedCompletionPages)
        ? [...inner.confirmedCompletionPages]
        : [],
      watchedVideoIds: Array.isArray(inner.watchedVideoIds)
        ? [...inner.watchedVideoIds]
        : [],
      lessonProgress: inner.lessonProgress ? cloneValue(inner.lessonProgress) : {},
      quizAttempts: inner.quizAttempts ? cloneValue(inner.quizAttempts) : {},
      quizScores: inner.quizScores ? cloneValue(inner.quizScores) : {},
      platformAccounts: {
        ...base.platformAccounts,
        ...(inner.platformAccounts ? cloneValue(inner.platformAccounts) : {}),
      },
      shadowingLogs: Array.isArray(inner.shadowingLogs)
        ? cloneValue(inner.shadowingLogs)
        : [],
      reverseShadowingChecks: {
        ...base.reverseShadowingChecks,
        ...(inner.reverseShadowingChecks || {}),
      },
      rolePlayRubric: {
        ...base.rolePlayRubric,
        ...(inner.rolePlayRubric || {}),
      },
    };
    if (!hasGenuineTraineeActivity(merged)) {
      merged.lastActiveAt = undefined;
    }
    return merged;
  } catch {
    return null;
  }
}

function collectAllEmailScopedDeviceStates(
  emailInput: string,
  dirMeta?: Partial<ManagedUser>
): { states: LearnerState[]; legacyKeysFound: string[]; outboxFound: boolean } {
  clearSharedUnscopedProgressKeys();
  const email = normalizeEmail(emailInput);
  if (!email || email === 'trainer-preview@guzogo.com') {
    return { states: [], legacyKeysFound: [], outboxFound: false };
  }

  const states: LearnerState[] = [];
  const legacyKeysFound: string[] = [];
  let outboxFound = false;
  const inspectedKeys = new Set<string>();

  const inspectKey = (key: string, isLegacy = false, isOutbox = false) => {
    if (inspectedKeys.has(key)) return;
    inspectedKeys.add(key);
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return;
      const parsed = parseOwnedLearnerPayload(raw, email, dirMeta);
      if (!parsed) return;
      states.push(parsed);
      if (isLegacy) legacyKeysFound.push(key);
      if (isOutbox) outboxFound = true;
    } catch {
      // Ignore storage access errors
    }
  };

  inspectKey(getUserStorageKey(email), false, false);
  inspectKey(getLegacyUserKey(email), true, false);
  inspectKey(getOutboxStorageKey(email), false, true);

  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || inspectedKeys.has(key)) continue;
      if (key === SESSION_STORAGE_KEY || key === USERS_DIRECTORY_KEY || key === ADMIN_STORAGE_KEY) {
        continue;
      }
      if (key.toLowerCase().includes(email)) {
        inspectKey(key, !key.startsWith(PROGRESS_CACHE_PREFIX) && !key.startsWith(OUTBOX_CACHE_PREFIX));
      }
    }
  } catch {
    // Ignore storage enumeration failures
  }

  return { states, legacyKeysFound, outboxFound };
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
      const parsed = parseOwnedLearnerPayload(raw, email, dirMeta);
      if (!parsed) {
        console.warn(
          `[GuzoGo Storage] Ignoring untagged or mismatched cached progress at ${key} (expected=${email})`
        );
        return null;
      }
      return parsed;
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
    trainerPositionSyncPageIds: [],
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
      const [usersProbe, progressProbe] = await withTimeout(
        Promise.all([
          sb.from('users').select('email', { head: true, count: 'exact' }),
          sb.from('trainee_progress').select('user_email', { head: true, count: 'exact' }),
        ]),
        SAVE_TIMEOUT_MS,
        'Supabase connectivity check timed out.'
      );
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
      const { data, error } = await withTimeout(
        sb.from('users').select('*').eq('email', clean).maybeSingle(),
        SAVE_TIMEOUT_MS,
        'Timed out checking user directory.'
      );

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
   * Automatic additive device-sync routine (`syncDeviceProgressToSupabase`):
   * Scans ONLY email-scoped keys belonging to the exact signed-in email,
   * merges additively against the current Supabase row (never shrinking remote),
   * and upserts to Supabase + clears any pending outbox if device holds newer progress.
   */
  async syncDeviceProgressToSupabase(
    emailInput: string,
    modules: CourseModule[] = COURSE_MODULES
  ): Promise<{
    ok: boolean;
    state: LearnerState;
    uploadedFromDevice: boolean;
    error?: string;
  }> {
    const email = normalizeEmail(emailInput);
    if (!email || email === 'trainer-preview@guzogo.com') {
      return {
        ok: true,
        state: createDefaultLearnerState(email),
        uploadedFromDevice: false,
      };
    }

    const dirMeta = this.findUserByEmail(email);
    const { states: deviceStates, legacyKeysFound, outboxFound } =
      collectAllEmailScopedDeviceStates(email, dirMeta);

    let combinedDeviceState: LearnerState | null = null;
    for (const devState of deviceStates) {
      combinedDeviceState = combinedDeviceState
        ? mergeFurtherAheadLearnerState(email, dirMeta, combinedDeviceState, devState, modules)
        : devState;
    }

    const sb = getSupabaseClient();
    if (!sb) {
      const local = combinedDeviceState || this.loadUserState(email);
      logProgressSync(email, 'device-sync', local, 'local-offline', modules);
      return { ok: true, state: local, uploadedFromDevice: false };
    }

    try {
      const fetchRes = await fetchMatchingProgressRowsRemote(sb, email);
      if (!fetchRes.ok) {
        const fallback = combinedDeviceState || this.loadUserState(email);
        return {
          ok: false,
          state: fallback,
          uploadedFromDevice: false,
          error: fetchRes.error,
        };
      }

      const { state: remoteState, hasRemoteRow, hadDuplicates } = mergeRowsListIntoState(
        email,
        dirMeta,
        fetchRes.rows,
        modules
      );

      const merged = combinedDeviceState
        ? mergeFurtherAheadLearnerState(email, dirMeta, remoteState, combinedDeviceState, modules)
        : remoteState;

      const ahead =
        !hasRemoteRow ||
        hadDuplicates ||
        outboxFound ||
        (combinedDeviceState ? isMergedAheadOfRemote(merged, true, remoteState) : false);

      if (ahead) {
        const activeTs = hasGenuineTraineeActivity(merged)
          ? merged.lastActiveAt || new Date().toISOString()
          : null;
        const payload: LearnerState = {
          ...cloneValue(merged),
          userEmail: email,
          lastActiveAt: activeTs || undefined,
          lastMutationReason: outboxFound
            ? 'Flushed offline outbox to cloud'
            : !hasRemoteRow
            ? 'Initial starter row created'
            : 'Synced ahead device progress to cloud',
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
          return {
            ok: false,
            state: merged,
            uploadedFromDevice: false,
            error: verified.error,
          };
        }

        this.clearOutboxState(email);
        legacyKeysFound.forEach((lk) => {
          try {
            localStorage.removeItem(lk);
          } catch {
            // Ignore
          }
        });
        try {
          localStorage.setItem(getLegacyMergedKey(email), '1');
        } catch {
          // Ignore
        }
        this.saveUserState(email, verified.verifiedState);
        logProgressSync(
          email,
          'device-sync+upload',
          verified.verifiedState,
          'supabase-verified',
          modules
        );
        return {
          ok: true,
          state: verified.verifiedState,
          uploadedFromDevice: true,
        };
      }

      try {
        localStorage.setItem(getLegacyMergedKey(email), '1');
      } catch {
        // Ignore
      }
      this.saveUserState(email, remoteState);
      logProgressSync(email, 'device-sync', remoteState, 'supabase', modules);
      return { ok: true, state: remoteState, uploadedFromDevice: false };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sync device progress.';
      console.error('[ProgressSync] syncDeviceProgressToSupabase exception:', err);
      return {
        ok: false,
        state: combinedDeviceState || this.loadUserState(email),
        uploadedFromDevice: false,
        error: msg,
      };
    }
  },

  readOutboxEntry(emailInput: string): OutboxRecord | null {
    const email = normalizeEmail(emailInput);
    if (!email || email === 'trainer-preview@guzogo.com') return null;
    try {
      const raw = localStorage.getItem(getOutboxStorageKey(email));
      if (!raw) return null;
      const parsed = JSON.parse(raw) as OutboxRecord;
      if (!parsed || normalizeEmail(parsed.userEmail) !== email || !parsed.state) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  },

  hasPendingOutbox(emailInput: string): boolean {
    return Boolean(this.readOutboxEntry(emailInput));
  },

  enqueueOutboxState(emailInput: string, state: LearnerState, reason = 'Pending cloud sync'): void {
    const email = normalizeEmail(emailInput);
    if (!email || email === 'trainer-preview@guzogo.com') return;
    if (normalizeEmail(state.userEmail) !== email) return;
    try {
      const record: OutboxRecord = {
        userEmail: email,
        state: compactLearnerStateForRemote({ ...state, userEmail: email }),
        reason,
        queuedAt: new Date().toISOString(),
      };
      localStorage.setItem(getOutboxStorageKey(email), JSON.stringify(record));
    } catch {
      // Ignore storage quota issues
    }
  },

  clearOutboxState(emailInput: string): void {
    const email = normalizeEmail(emailInput);
    if (!email) return;
    try {
      localStorage.removeItem(getOutboxStorageKey(email));
    } catch {
      // Ignore
    }
  },

  async flushOutboxRemote(
    emailInput: string,
    modules: CourseModule[] = COURSE_MODULES,
    options?: { keepalive?: boolean }
  ): Promise<{ ok: boolean; flushed: boolean; state?: LearnerState; error?: string }> {
    const email = normalizeEmail(emailInput);
    const outbox = this.readOutboxEntry(email);
    if (!outbox) {
      return { ok: true, flushed: false };
    }

    if (options?.keepalive) {
      const creds = getSupabaseCredentials();
      if (!creds) return { ok: false, flushed: false, error: 'Supabase not configured.' };
      try {
        const compactPayload = compactLearnerStateForRemote({
          ...outbox.state,
          userEmail: email,
          lastMutationReason: outbox.reason,
          remoteSynced: true,
        });
        const activeTs = hasGenuineTraineeActivity(compactPayload)
          ? compactPayload.lastActiveAt || new Date().toISOString()
          : null;
        void fetch(`${creds.url}/rest/v1/trainee_progress?on_conflict=user_email`, {
          method: 'POST',
          headers: {
            apikey: creds.anonKey,
            Authorization: `Bearer ${creds.anonKey}`,
            'Content-Type': 'application/json',
            Prefer: 'resolution=merge-duplicates,return=minimal',
          },
          body: JSON.stringify([
            {
              user_email: email,
              progress_json: compactPayload,
              last_active_at: activeTs,
            },
          ]),
          keepalive: true,
        });
        return { ok: true, flushed: true };
      } catch (err) {
        return {
          ok: false,
          flushed: false,
          error: err instanceof Error ? err.message : 'Keepalive flush error.',
        };
      }
    }

    const res = await this.saveUserStateRemote(email, outbox.state, {
      reason: outbox.reason,
      modules,
    });
    if (res.ok) {
      this.clearOutboxState(email);
      return { ok: true, flushed: true, state: res.state };
    }
    return { ok: false, flushed: false, error: res.error };
  },

  /**
   * Loads a single trainee's progress from Supabase (merging any duplicate case-variant rows),
   * scanning email-scoped device keys and never overwriting a further-ahead Supabase row.
   */
  async loadUserStateRemote(
    emailInput: string,
    modules: CourseModule[] = COURSE_MODULES
  ): Promise<{ ok: boolean; state: LearnerState; error?: string }> {
    const res = await this.syncDeviceProgressToSupabase(emailInput, modules);
    return {
      ok: res.ok,
      state: res.state,
      error: res.error,
    };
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
      const [usersRes, progressRes] = await withTimeout(
        Promise.all([
          sb.from('users').select('*').order('created_at', { ascending: true }),
          sb.from('trainee_progress').select('*'),
        ]),
        SAVE_TIMEOUT_MS,
        'Timed out loading cohort from Supabase.'
      );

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
   * Monotonic additive-only save + lightweight `.select('user_email, updated_at, last_active_at').single()` verification.
   * On network drop / timeout, queues into email-scoped outbox (`guzogo_academy:outbox:<email>`).
   */
  async saveUserStateRemote(
    emailInput: string,
    state: LearnerState,
    options?: { reason?: string; modules?: CourseModule[]; queueOfflineOnFailure?: boolean }
  ): Promise<{
    ok: boolean;
    state?: LearnerState;
    error?: string;
    lastActiveAt?: string;
    queuedOffline?: boolean;
  }> {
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
      const compacted = compactLearnerStateForRemote(state, modules);
      const computed = computeTraineeProgressMetrics(compacted, modules);
      const localPayload: LearnerState = {
        ...compacted,
        userEmail: normalizedEmail,
        activeModuleId: computed.currentModuleId,
        activePageId: computed.currentPageId,
        trainerUnlockedUpToModule: Math.max(
          compacted.trainerUnlockedUpToModule || 1,
          computed.highestUnlockedModule
        ),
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
      const remoteFetch = await withTimeout(
        fetchMatchingProgressRowsRemote(sb, normalizedEmail),
        SAVE_TIMEOUT_MS,
        'Timed out reading current cloud progress.'
      );
      if (!remoteFetch.ok) {
        const errMsg = `Pre-save sync read failed: ${remoteFetch.error || 'Unknown error'}`;
        console.error(`[ProgressSync] ${errMsg}`);
        if (options?.queueOfflineOnFailure !== false) {
          this.enqueueOutboxState(normalizedEmail, state, options?.reason || 'Queued offline');
          this.saveUserState(normalizedEmail, { ...state, remoteSynced: false });
          return {
            ok: false,
            state,
            error: errMsg,
            queuedOffline: true,
          };
        }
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
        if (options?.queueOfflineOnFailure !== false) {
          this.enqueueOutboxState(normalizedEmail, targetPayload, targetPayload.lastMutationReason);
          this.saveUserState(normalizedEmail, { ...targetPayload, remoteSynced: false });
          return {
            ok: false,
            state: targetPayload,
            error: verified.error,
            queuedOffline: true,
          };
        }
        return { ok: false, error: verified.error };
      }

      this.clearOutboxState(normalizedEmail);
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
        queuedOffline: false,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error syncing progress.';
      console.error('[ProgressSync] saveUserStateRemote exception:', err);
      if (options?.queueOfflineOnFailure !== false) {
        this.enqueueOutboxState(normalizedEmail, state, options?.reason || 'Queued offline');
        this.saveUserState(normalizedEmail, { ...state, remoteSynced: false });
        return { ok: false, state, error: msg, queuedOffline: true };
      }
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
   * Trainer-only `Sync / Set Current Position` action:
   * Unlocks a trainee through exact prerequisite pages (e.g. M5·P2 = M1–M4 + M5·P1) with
   * metadata flag `source: 'trainer_position_sync'` and ZERO fabricated quiz attempt scores.
   * Any page that already has real quiz attempts clears its position-sync marker automatically.
   */
  async applyTrainerPositionSyncRemote(
    emailInput: string,
    targetCompletedPageIds: string[],
    reason: string,
    modules: CourseModule[] = COURSE_MODULES
  ): Promise<{ ok: true; state: LearnerState } | { ok: false; message: string }> {
    const cleanReason = reason.trim() || 'Synced current trainee position';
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

      // Preserve any pages where trainee already submitted real quiz attempts
      const realPassedPageIds = Object.entries(baseState.lessonProgress || {})
        .filter(([, lp]) => lp?.passed && (lp?.attempts?.length || 0) > 0)
        .map(([pid]) => pid);

      const mergedCompleted = Array.from(
        new Set([...(baseState.completedPageIds || []), ...cleanSelected, ...realPassedPageIds])
      );

      // Only mark pages lacking real quiz attempts as awaiting device quiz log
      const positionSyncPageIds = Array.from(
        new Set([
          ...(baseState.trainerPositionSyncPageIds || []),
          ...cleanSelected,
        ])
      ).filter((pid) => (baseState.lessonProgress?.[pid]?.attempts?.length || 0) === 0);

      const nowIso = new Date().toISOString();
      const nextState: LearnerState = {
        ...cloneValue(baseState),
        userEmail: normalizedEmail,
        completedPageIds: mergedCompleted,
        trainerPositionSyncPageIds: positionSyncPageIds,
        positionSyncMeta: {
          source: 'trainer_position_sync',
          syncedAt: nowIso,
          note: cleanReason,
        },
        lastMutationReason: cleanReason,
        lastActiveAt: nowIso,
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
        'trainer-position-sync',
        verified.verifiedState,
        'supabase-verified',
        modules
      );
      return { ok: true, state: verified.verifiedState };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Position sync write failed.';
      console.error('[ProgressSync] applyTrainerPositionSyncRemote exception:', err);
      return { ok: false, message: msg };
    }
  },

  parseRealtimeProgressRow(
    rawRow: unknown,
    usersList: ManagedUser[] = [],
    modules: CourseModule[] = COURSE_MODULES
  ): { email: string; state: LearnerState } | null {
    const row = rawRow as DbProgressRow | null;
    if (!row?.user_email) return null;
    const email = normalizeEmail(row.user_email);
    if (!email) return null;
    const userMeta =
      usersList.find((u) => normalizeEmail(u.email) === email) || this.findUserByEmail(email);
    const state = rowToLearnerState(email, userMeta, row);
    const computed = computeTraineeProgressMetrics(state, modules);
    state.activeModuleId = computed.currentModuleId;
    state.activePageId = computed.currentPageId;
    state.trainerUnlockedUpToModule = Math.max(
      state.trainerUnlockedUpToModule || 1,
      computed.highestUnlockedModule
    );
    state.remoteSynced = true;
    return { email, state };
  },

  mergeTraineeStates(
    emailInput: string,
    remoteState: LearnerState,
    localState: LearnerState,
    modules: CourseModule[] = COURSE_MODULES
  ): LearnerState {
    const email = normalizeEmail(emailInput);
    const dirMeta = this.findUserByEmail(email);
    return mergeFurtherAheadLearnerState(email, dirMeta, remoteState, localState, modules);
  },

  /**
   * Subscribes the currently signed-in Trainee directly to their own row in `trainee_progress`
   * (`user_email=eq.<email>`) so progress written on another device or recovered by a Trainer
   * propagates live without reload reverts.
   */
  subscribeToTraineeProgressRealtime(
    emailInput: string,
    onRemoteRow: (rawRow: unknown) => void
  ): () => void {
    const email = normalizeEmail(emailInput);
    const sb = getSupabaseClient();
    if (!sb || !email || email === 'trainer-preview@guzogo.com') return () => {};

    const channel = sb
      .channel(`guzogo_trainee_live_${email}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'trainee_progress',
          filter: `user_email=eq.${email}`,
        },
        (payload) => {
          if (payload.new && typeof payload.new === 'object') {
            onRemoteRow(payload.new);
          }
        }
      )
      .subscribe();

    return () => {
      void sb.removeChannel(channel);
    };
  },

  parseRealtimeUserRow(rawRow: unknown): ManagedUser | null {
    const row = rawRow as DbUserRow | null;
    if (!row?.email) return null;
    return mapDbRowToManagedUser(row);
  },

  /**
   * Singleton-friendly Realtime subscription emitting structured row patches
   * (`INSERT`, `UPDATE`, `DELETE`) for `trainee_progress` and `users` so Trainer views
   * patch single rows in memory without re-fetching the entire cohort.
   */
  subscribeToCohortRealtimePatches(handlers: {
    onProgressUpsert: (rawRow: unknown, email: string) => void;
    onProgressDelete: (email: string) => void;
    onUserUpsert: (rawRow: unknown, email: string) => void;
    onUserDelete: (email: string) => void;
  }): () => void {
    const sb = getSupabaseClient();
    if (!sb) return () => {};

    const channel = sb
      .channel('guzogo_trainer_cohort_live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'trainee_progress' },
        (payload) => {
          const eventType = payload.eventType;
          const newRec = payload.new as { user_email?: string } | null;
          const oldRec = payload.old as { user_email?: string } | null;
          const rawEmail = newRec?.user_email || oldRec?.user_email || '';
          const email = normalizeEmail(rawEmail);
          if (!email) return;
          if (eventType === 'DELETE') {
            handlers.onProgressDelete(email);
          } else if (newRec) {
            handlers.onProgressUpsert(newRec, email);
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'users' },
        (payload) => {
          const eventType = payload.eventType;
          const newRec = payload.new as { email?: string } | null;
          const oldRec = payload.old as { email?: string } | null;
          const rawEmail = newRec?.email || oldRec?.email || '';
          const email = normalizeEmail(rawEmail);
          if (!email) return;
          if (eventType === 'DELETE') {
            handlers.onUserDelete(email);
          } else if (newRec) {
            handlers.onUserUpsert(newRec, email);
          }
        }
      )
      .subscribe();

    return () => {
      void sb.removeChannel(channel);
    };
  },

  /**
   * Backward-compatible wrapper kept for any callers listening for changed email strings.
   */
  subscribeToCohortRealtime(
    onProgressEvent: (changedEmail: string | null) => void,
    onUserEvent?: (changedEmail: string | null) => void
  ): () => void {
    return this.subscribeToCohortRealtimePatches({
      onProgressUpsert: (_row, email) => onProgressEvent(email),
      onProgressDelete: (email) => onProgressEvent(email),
      onUserUpsert: (_row, email) =>
        onUserEvent ? onUserEvent(email) : onProgressEvent(null),
      onUserDelete: (email) =>
        onUserEvent ? onUserEvent(email) : onProgressEvent(null),
    });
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
      // Lightweight version check first so trainees don't re-download multi-MB CMS bundles unnecessarily
      const versionProbe = await withTimeout(
        sb
          .from('course_overrides')
          .select('updated_at')
          .eq('id', CMS_OVERRIDE_ROW_ID)
          .maybeSingle(),
        SAVE_TIMEOUT_MS,
        'Timed out checking CMS version.'
      );

      if (versionProbe.error) {
        console.error('[GuzoGo Storage] loadAdminStateRemote version check error:', versionProbe.error);
        return localAdmin;
      }
      if (!versionProbe.data) {
        return localAdmin;
      }

      const remoteUpdatedAt = String((versionProbe.data as { updated_at?: string }).updated_at || '');
      let cachedVersion = '';
      let hasCachedAdmin = false;
      try {
        cachedVersion = localStorage.getItem(CMS_VERSION_KEY) || '';
        hasCachedAdmin = Boolean(localStorage.getItem(ADMIN_STORAGE_KEY));
      } catch {
        cachedVersion = '';
      }

      if (remoteUpdatedAt && cachedVersion === remoteUpdatedAt && hasCachedAdmin) {
        return localAdmin;
      }

      const { data, error } = await withTimeout(
        sb
          .from('course_overrides')
          .select('payload_json, updated_at')
          .eq('id', CMS_OVERRIDE_ROW_ID)
          .maybeSingle(),
        30000,
        'Timed out loading CMS bundle.'
      );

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
      const nextVer = String((data as { updated_at?: string }).updated_at || remoteUpdatedAt || '');
      if (nextVer) {
        try {
          localStorage.setItem(CMS_VERSION_KEY, nextVer);
        } catch {
          // Ignore
        }
      }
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
      const { data, error } = await sb
        .from('course_overrides')
        .upsert(
          {
            id: CMS_OVERRIDE_ROW_ID,
            content_type: 'cms_bundle',
            target_id: 'all',
            payload_json: adminState,
          },
          { onConflict: 'id' }
        )
        .select('updated_at')
        .single();
      if (error) {
        console.error('[GuzoGo Storage] saveAdminStateRemote error:', error);
        return { ok: false, error: error.message };
      }
      const nextVer = String((data as { updated_at?: string } | null)?.updated_at || '');
      if (nextVer) {
        try {
          localStorage.setItem(CMS_VERSION_KEY, nextVer);
        } catch {
          // Ignore
        }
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
