import { CourseModule, LearnerState, LessonPage } from '../types/lms';

export interface PageProgressSummary {
  pageId: string;
  pageNumber: number;
  title: string;
  hasQuiz: boolean;
  status: 'Passed' | 'Current' | 'Locked';
  bestScorePct: number | null;
  attemptsCount: number;
  awaitingDeviceQuizLog: boolean;
}

export interface ModuleProgressSummary {
  moduleId: string;
  moduleNumber: number;
  title: string;
  passedCount: number;
  totalPages: number;
  unlocked: boolean;
  pages: PageProgressSummary[];
}

export interface TraineeProgressMetrics {
  passedPageIds: Set<string>;
  passedCount: number;
  totalPages: number;
  overallPct: number;
  completedModulesCount: number;
  highestUnlockedModule: number;
  currentModuleNumber: number;
  currentModuleId: string;
  currentPageId: string;
  currentPageNumber: number;
  currentPageTitle: string;
  currentStepLabel: string;
  isCourseCompleted: boolean;
  avgQuizScore: number | null;
  submittedAttemptsCount: number;
  accountsReadyCount: number;
  hasActivity: boolean;
  awaitingQuizLogCount: number;
  lastActiveAt: string | null;
  progressState: 'Not Started' | 'In Progress' | 'Completed';
  certStatus: string;
  moduleBreakdown: ModuleProgressSummary[];
}

export function isLivePagePassed(st: LearnerState, page: LessonPage): boolean {
  const completedIds = Array.isArray(st.completedPageIds) ? st.completedPageIds : [];
  const recoveredIds = Array.isArray(st.trainerRecoveredPageIds)
    ? st.trainerRecoveredPageIds
    : [];
  const positionSyncIds = Array.isArray(st.trainerPositionSyncPageIds)
    ? st.trainerPositionSyncPageIds
    : [];
  const isTrainerSynced =
    (recoveredIds.includes(page.id) || positionSyncIds.includes(page.id)) &&
    completedIds.includes(page.id);

  if (page.quiz) {
    const prog = st.lessonProgress?.[page.id];
    const legacyAttempt = st.quizAttempts?.[page.id];
    const passedQuiz = prog ? Boolean(prog.passed) : Boolean(legacyAttempt?.passed);
    if (!passedQuiz && !isTrainerSynced) return false;
    const signOffId = page.quiz.requireTrainerPlatformSignOff;
    if (signOffId && !st.platformAccounts?.[signOffId]?.trainerVerified && !isTrainerSynced) {
      return false;
    }
    return completedIds.includes(page.id);
  }

  if (page.showFinalExamEntry) {
    return st.day15ExamResult?.passed === true || isTrainerSynced;
  }

  return completedIds.includes(page.id);
}

/**
 * Computes isolated, independent trainee metrics from `st` and `modules`:
 * - Passed / %: count of unique passed pages that exist in `modules`.
 * - Current Step: first unpassed unlocked page in sequential curriculum order (M1 P1 -> M9).
 * - Avg Quiz: mean of actual submitted quiz attempt percentages (or null when 0 attempts).
 * - Last Active: `st.lastActiveAt` strictly when real activity exists (or null -> "Not Started").
 */
export function computeTraineeProgressMetrics(
  st: LearnerState,
  modules: CourseModule[]
): TraineeProgressMetrics {
  const passedPageIds = new Set<string>();
  let totalPages = 0;
  let completedModulesCount = 0;
  let sequentialUnlockedMod = 1;

  for (let mIdx = 0; mIdx < modules.length; mIdx++) {
    const mod = modules[mIdx];
    totalPages += mod.pages.length;
    let modAllPassed = mod.pages.length > 0;
    for (const p of mod.pages) {
      if (isLivePagePassed(st, p)) {
        passedPageIds.add(p.id);
      } else {
        modAllPassed = false;
      }
    }
    if (modAllPassed) {
      completedModulesCount += 1;
      if (mod.number === sequentialUnlockedMod && mIdx < modules.length - 1) {
        sequentialUnlockedMod = mod.number + 1;
      }
    }
  }

  const highestUnlockedModule = Math.max(
    sequentialUnlockedMod,
    st.trainerUnlockedUpToModule || 1
  );

  // Locate exact next unpassed unlocked page strictly from passedPageIds in sequential order
  let nextMod: CourseModule | null = null;
  let nextPage: LessonPage | null = null;

  for (const mod of modules) {
    for (const p of mod.pages) {
      if (!passedPageIds.has(p.id)) {
        nextMod = mod;
        nextPage = p;
        break;
      }
    }
    if (nextPage) break;
  }

  const isCourseCompleted = totalPages > 0 && passedPageIds.size === totalPages;
  const fallbackLastMod = modules[modules.length - 1] || modules[0];
  const fallbackLastPage =
    fallbackLastMod?.pages[fallbackLastMod.pages.length - 1] || fallbackLastMod?.pages[0];

  const currentModule = nextMod || fallbackLastMod;
  const currentPage = nextPage || fallbackLastPage;

  const currentModuleNumber = currentModule?.number || 1;
  const currentModuleId = currentModule?.id || 'm1';
  const currentPageId = currentPage?.id || 'm1-p1';
  const currentPageNumber = currentPage?.pageNumber || 1;
  const currentPageTitle = isCourseCompleted
    ? 'All Modules & Day 15 Gate Passed'
    : currentPage?.title || '';
  const currentStepLabel = isCourseCompleted
    ? 'Course Completed'
    : `M${currentModuleNumber} · Page ${currentPageNumber}`;

  // Avg Quiz: strictly from actual submitted quiz attempts (never 0% or 100% without attempts)
  const attemptPcts: number[] = [];
  const lessonProgEntries = Object.entries(st.lessonProgress || {});
  const seenLessonIdsWithAttempts = new Set<string>();

  for (const [lessonId, lp] of lessonProgEntries) {
    const atts = Array.isArray(lp?.attempts) ? lp.attempts : [];
    if (atts.length > 0) {
      seenLessonIdsWithAttempts.add(lessonId);
      for (const att of atts) {
        if (typeof att.pct === 'number' && !Number.isNaN(att.pct)) {
          attemptPcts.push(att.pct);
        }
      }
    }
  }

  for (const [lessonId, legacyAtt] of Object.entries(st.quizAttempts || {})) {
    if (
      !seenLessonIdsWithAttempts.has(lessonId) &&
      legacyAtt &&
      typeof legacyAtt.pct === 'number' &&
      !Number.isNaN(legacyAtt.pct)
    ) {
      attemptPcts.push(legacyAtt.pct);
    }
  }

  const submittedAttemptsCount = attemptPcts.length;
  const avgQuizScore =
    submittedAttemptsCount > 0
      ? Math.round(attemptPcts.reduce((sum, v) => sum + v, 0) / submittedAttemptsCount)
      : null;

  const accountsReadyCount = Object.values(st.platformAccounts || {}).filter(
    (a) => a.status === 'Account Created' || a.status === 'Verified'
  ).length;

  const hasActivity =
    passedPageIds.size > 0 ||
    submittedAttemptsCount > 0 ||
    (st.confirmedCompletionPages?.length || 0) > 0 ||
    (st.watchedVideoIds?.length || 0) > 0 ||
    (st.shadowingLogs?.length || 0) > 0 ||
    Boolean(st.day15ExamResult) ||
    (st.trainerRecoveredPageIds?.length || 0) > 0 ||
    (st.trainerPositionSyncPageIds?.length || 0) > 0;

  const lastActiveAt = hasActivity && st.lastActiveAt ? st.lastActiveAt : null;

  const overallPct = totalPages > 0 ? Math.round((passedPageIds.size / totalPages) * 100) : 0;

  const progressState: 'Not Started' | 'In Progress' | 'Completed' = isCourseCompleted
    ? 'Completed'
    : !hasActivity
    ? 'Not Started'
    : 'In Progress';

  const certStatus = st.day15ExamResult?.passed
    ? `Certified (${st.day15ExamResult.overallScore}%)`
    : st.day15ExamResult
    ? `Attempted (${st.day15ExamResult.overallScore}%)`
    : !hasActivity
    ? 'Not Started'
    : isCourseCompleted
    ? 'Completed'
    : 'In Progress';

  const positionSyncSet = new Set(st.trainerPositionSyncPageIds || []);
  let awaitingQuizLogCount = 0;

  const moduleBreakdown: ModuleProgressSummary[] = modules.map((mod) => {
    const modUnlocked = mod.number <= highestUnlockedModule;
    let modPassed = 0;

    const pages: PageProgressSummary[] = mod.pages.map((p, idx) => {
      const passed = passedPageIds.has(p.id);
      if (passed) modPassed += 1;
      const prog = st.lessonProgress?.[p.id];
      const attemptsCount = prog?.attempts?.length || (st.quizAttempts?.[p.id] ? 1 : 0);
      const awaitingDeviceQuizLog =
        Boolean(p.quiz) && passed && positionSyncSet.has(p.id) && attemptsCount === 0;
      if (awaitingDeviceQuizLog) awaitingQuizLogCount += 1;
      const bestScorePct =
        attemptsCount > 0
          ? prog?.attempts?.length
            ? Math.max(...prog.attempts.map((a) => a.pct))
            : st.quizAttempts?.[p.id]?.pct ?? null
          : null;

      const prevPage = idx > 0 ? mod.pages[idx - 1] : null;
      const prevPassed = !prevPage ? true : passedPageIds.has(prevPage.id);

      const status: 'Passed' | 'Current' | 'Locked' = passed
        ? 'Passed'
        : (!isCourseCompleted && p.id === currentPageId) || (modUnlocked && prevPassed)
        ? 'Current'
        : 'Locked';

      return {
        pageId: p.id,
        pageNumber: p.pageNumber,
        title: p.title,
        hasQuiz: Boolean(p.quiz),
        status,
        bestScorePct,
        attemptsCount,
        awaitingDeviceQuizLog,
      };
    });

    return {
      moduleId: mod.id,
      moduleNumber: mod.number,
      title: mod.title,
      passedCount: modPassed,
      totalPages: mod.pages.length,
      unlocked: modUnlocked,
      pages,
    };
  });

  return {
    passedPageIds,
    passedCount: passedPageIds.size,
    totalPages,
    overallPct,
    completedModulesCount,
    highestUnlockedModule,
    currentModuleNumber,
    currentModuleId,
    currentPageId,
    currentPageNumber,
    currentPageTitle,
    currentStepLabel,
    isCourseCompleted,
    avgQuizScore,
    submittedAttemptsCount,
    accountsReadyCount,
    hasActivity,
    awaitingQuizLogCount,
    lastActiveAt,
    progressState,
    certStatus,
    moduleBreakdown,
  };
}
