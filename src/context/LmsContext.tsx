import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { COURSE_MODULES } from '../data/modules';
import { REAL_PLATFORMS } from '../data/platforms';
import { authService } from '../services/auth';
import {
  deepClone,
  resolveLiveModules,
  resolveLiveQuestionBanks,
  resolveLiveVideos,
} from '../services/cmsHelpers';
import {
  gradeLessonAttempt,
  hydrateTrainerRecoveredAttempt,
  isTrainerRecoveredAttempt,
  prepareNextAttemptDraw,
} from '../services/quizEngine';
import {
  computeTraineeProgressMetrics,
  isLivePagePassed,
} from '../services/progressMetrics';
import {
  createDefaultLearnerState,
  normalizeEmail,
  storageService,
  SyncStatusInfo,
} from '../services/storage';
import {
  AccountProvisionStatus,
  AdminRouteTab,
  AdminSharedState,
  AuthSession,
  BankQuestion,
  CourseModule,
  DrawnQuestionSnapshot,
  LearnerState,
  LessonProgress,
  ManagedUser,
  OtpRequestResult,
  OtpVerifyResult,
  PageQuizAttempt,
  PlatformId,
  RolePlayRubricScore,
  ShadowingEntry,
  TraineeProgressHistoryEntry,
  UserRole,
  VideoResource,
} from '../types/lms';

export type AppPage =
  | 'login'
  | 'dashboard'
  | 'course'
  | 'results'
  | 'platforms'
  | 'library'
  | 'certification'
  | 'admin';

export interface UnlockBannerInfo {
  moduleNumber: number;
  title: string;
  unlocksLabel: string;
}

interface LmsContextValue {
  session: AuthSession | null;
  requestOtp: (email: string) => Promise<OtpRequestResult>;
  verifyOtp: (email: string, code: string) => Promise<OtpVerifyResult>;
  signOut: () => void;
  role: UserRole;
  adminTab: AdminRouteTab;
  setAdminTab: (tab: AdminRouteTab) => void;
  isTrainerPreviewMode: boolean;
  enterTrainerPreview: (targetPage?: Exclude<AppPage, 'login' | 'admin'>, modId?: string, pageId?: string) => void;
  exitTrainerPreviewToAdmin: () => void;
  isStrictLockedView: boolean;
  activePage: AppPage;
  setActivePage: (page: AppPage) => void;
  blockedRouteReason: string | null;
  state: LearnerState;
  isHydrated: boolean;
  isSavingProgress: boolean;
  hasPendingOutbox: boolean;
  lastSavedAt: string | null;
  retryProgressSave: () => Promise<boolean>;
  saveProgressNow: () => Promise<{ ok: boolean; savedAt?: string; queuedOffline?: boolean }>;
  setTraineeName: (name: string) => void;
  openLessonPage: (moduleId: string, pageId: string) => void;
  openResultsPage: (moduleId: string, pageId: string) => void;
  openCurrentActiveStep: () => void;
  confirmPageCompletedToggle: (pageId: string) => void;
  ensureActiveQuizDraw: (pageId: string) => DrawnQuestionSnapshot[];
  submitPageQuizAttempt: (
    moduleId: string,
    pageId: string,
    selectedIndices: number[]
  ) => Promise<boolean>;
  retakePageQuiz: (moduleId: string, pageId: string) => void;
  advanceFromResults: (moduleId: string, pageId: string) => Promise<boolean>;
  markNonQuizPageCompleteAndContinue: (
    moduleId: string,
    pageId: string
  ) => Promise<boolean>;
  ensureCertWrittenDraw: () => {
    attemptNumber: number;
    round: number;
    questions: DrawnQuestionSnapshot[];
  };
  submitCertWrittenAttempt: (selectedIndices: number[]) => {
    attempt: PageQuizAttempt;
    policyPct: number;
    paymentPct: number;
  } | null;
  resetCertWrittenDrawForRetake: () => void;
  toggleVideoWatched: (videoId: string, watched?: boolean) => void;
  togglePlatformSetupCheck: (platformId: PlatformId, key: string) => void;
  togglePlatformPracticalCheck: (platformId: PlatformId, key: string) => void;
  addShadowingLog: (entry: Omit<ShadowingEntry, 'id'>) => void;
  toggleReverseShadowingCheck: (key: string) => void;
  saveDay15ExamResult: (result: NonNullable<LearnerState['day15ExamResult']>) => void;

  // Shared Admin & Live Trainee Oversight (Trainer Workspace)
  syncStatus: SyncStatusInfo;
  cohortSyncError: string | null;
  progressSaveError: string | null;
  dismissProgressSaveError: () => void;
  lastSyncedAt: string | null;
  isRefreshingCohort: boolean;
  users: ManagedUser[];
  createManagedUser: (
    input: Omit<ManagedUser, 'createdAt'>
  ) => Promise<{ ok: true; users: ManagedUser[] } | { ok: false; message: string }>;
  updateManagedUser: (
    originalEmail: string,
    patch: Partial<
      Pick<ManagedUser, 'fullName' | 'role' | 'status' | 'cohortNote' | 'lastActiveAt'>
    >
  ) => Promise<{ ok: true; users: ManagedUser[] } | { ok: false; message: string }>;
  deleteManagedUser: (
    targetEmail: string
  ) => Promise<{ ok: true; users: ManagedUser[] } | { ok: false; message: string }>;
  allTraineeStates: Record<string, LearnerState>;
  refreshAllTraineeStates: () => Promise<void>;
  loadSingleTraineeForInspect: (email: string) => Promise<void>;
  updateTraineePlatformStatus: (
    email: string,
    platformId: PlatformId,
    status: AccountProvisionStatus
  ) => void;
  updateTraineePlatformVerified: (
    email: string,
    platformId: PlatformId,
    verified: boolean
  ) => void;
  updateTraineePlatformLoginEmail: (
    email: string,
    platformId: PlatformId,
    loginEmail: string
  ) => void;
  toggleTraineeShadowingApproval: (email: string, id: string) => void;
  setTraineeReverseShadowingApproved: (email: string, val: boolean) => void;
  updateTraineeRolePlayRubric: (email: string, rubric: RolePlayRubricScore) => void;
  setTraineeUnlockedUpToModule: (email: string, moduleNumber: number) => void;
  resetTraineeLessonBank: (email: string, lessonId: string) => void;
  resetTraineeAccount: (
    email: string
  ) => Promise<{ ok: true; state: LearnerState } | { ok: false; message: string }>;
  fetchTraineeHistory: (
    email: string
  ) => Promise<{ ok: boolean; entries: TraineeProgressHistoryEntry[]; error?: string }>;
  restoreTraineeSnapshot: (
    email: string,
    snapshotJson: Partial<LearnerState>,
    reason: string
  ) => Promise<{ ok: true; state: LearnerState } | { ok: false; message: string }>;
  applyTrainerManualRecovery: (
    email: string,
    targetCompletedPageIds: string[],
    reason: string
  ) => Promise<{ ok: true; state: LearnerState } | { ok: false; message: string }>;
  applyTrainerPositionSync: (
    email: string,
    targetCompletedPageIds: string[],
    reason: string
  ) => Promise<{ ok: true; state: LearnerState } | { ok: false; message: string }>;
  hydrateTrainerRecoveredEntry: (
    email: string,
    lessonId: string
  ) => Promise<{ ok: boolean; message?: string }>;

  privateVideoUrls: Record<string, string>;
  setPrivateVideoUrl: (videoId: string, url: string) => void;
  platformUrlOverrides: Record<PlatformId, string>;
  setPlatformUrlOverride: (platformId: PlatformId, url: string) => void;
  imageUrlOverrides: Record<string, string>;
  setImageUrlOverride: (key: string, url: string) => void;

  // Live Merged CMS Store (modules, question banks, videos overlaid on seed files)
  liveModules: CourseModule[];
  liveQuestionBanks: Record<string, BankQuestion[]>;
  liveVideos: Record<string, VideoResource>;
  hasCmsCourseOverrides: boolean;
  saveCmsModules: (modules: CourseModule[]) => void;
  resetCmsPageToDefault: (moduleId: string, pageId: string) => void;
  resetAllCmsModulesToDefault: () => void;
  upsertQuestionInBank: (bankId: string, question: BankQuestion) => void;
  deleteQuestionFromBank: (bankId: string, questionId: string) => void;
  resetQuestionBankToDefault: (bankId: string) => void;
  upsertVideoResource: (video: VideoResource) => void;
  setQuestionBankForLesson: (bankId: string, questions: BankQuestion[]) => void;

  unlockBanner: UnlockBannerInfo | null;
  dismissUnlockBanner: () => void;
  isModuleUnlocked: (moduleNumber: number) => boolean;
  isModuleCompleted: (mod: CourseModule) => boolean;
  isPageUnlocked: (moduleId: string, pageId: string) => boolean;
  isPagePassed: (moduleId: string, pageId: string) => boolean;
  isPlatformUnlocked: (platformId: PlatformId) => boolean;
  isCertificationUnlocked: boolean;
  currentActiveTarget: { module: CourseModule; pageId: string };
  metrics: {
    overallProgressPct: number;
    currentModuleNumber: number;
    completedModulesCount: number;
    totalModulesCount: number;
    pagesPassedCount: number;
    totalPagesCount: number;
    avgQuizScore: number;
    accountsReadyCount: number;
    readinessLabel: string;
  };
}

const LmsContext = createContext<LmsContextValue | null>(null);

function loadTraineesMap(users: ManagedUser[]): Record<string, LearnerState> {
  const map: Record<string, LearnerState> = {};
  users
    .filter((u) => u.role === 'trainee')
    .forEach((u) => {
      const loaded = storageService.loadUserState(u.email);
      if (u.fullName && loaded.traineeName !== u.fullName) {
        loaded.traineeName = u.fullName;
      }
      map[u.email] = loaded;
    });
  return map;
}

const ADMIN_TAB_PATHS: Record<AdminRouteTab, string> = {
  overview: '/admin',
  course: '/admin/course',
  students: '/admin/students',
  users: '/admin/users',
  questions: '/admin/questions',
  certifications: '/admin/certifications',
};

function parseAdminTabFromPath(cleanPath: string): AdminRouteTab | null {
  if (cleanPath === '/admin') return 'overview';
  if (cleanPath === '/admin/course') return 'course';
  if (cleanPath === '/admin/students') return 'students';
  if (cleanPath === '/admin/users') return 'users';
  if (cleanPath === '/admin/questions') return 'questions';
  if (cleanPath === '/admin/certifications') return 'certifications';
  if (cleanPath.startsWith('/admin/')) return 'overview';
  return null;
}

export const LmsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<AuthSession | null>(() =>
    authService.getSession()
  );
  const [users, setUsers] = useState<ManagedUser[]>(() => storageService.loadUsers());
  const [syncStatus, setSyncStatus] = useState<SyncStatusInfo>({
    mode: 'local-only',
    label: 'Checking sync mode...',
  });
  const [cohortSyncError, setCohortSyncError] = useState<string | null>(null);
  const [progressSaveError, setProgressSaveError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [isRefreshingCohort, setIsRefreshingCohort] = useState(false);
  const [isHydrated, setIsHydrated] = useState<boolean>(() => !authService.getSession());
  const [isSavingProgress, setIsSavingProgress] = useState(false);
  const [hasPendingOutbox, setHasPendingOutbox] = useState<boolean>(() => {
    const s = authService.getSession();
    return s?.role === 'trainee' ? storageService.hasPendingOutbox(s.email) : false;
  });
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [adminTab, setAdminTabState] = useState<AdminRouteTab>('overview');
  const [activePage, setActivePageState] = useState<AppPage>(() => {
    const s = authService.getSession();
    if (!s) return 'login';
    return s.role === 'trainer' ? 'admin' : 'dashboard';
  });
  const [blockedRouteReason, setBlockedRouteReason] = useState<string | null>(null);
  const [unlockBanner, setUnlockBanner] = useState<UnlockBannerInfo | null>(null);

  // Logged-in trainee state (saved per email), OR ephemeral state when Trainer previews curriculum
  const [state, setState] = useState<LearnerState>(() => {
    const s = authService.getSession();
    if (s?.role === 'trainee') return storageService.loadUserState(s.email);
    return createDefaultLearnerState('trainer-preview@guzogo.com');
  });

  // Admin shared config + live map of all registered trainees
  const [adminState, setAdminState] = useState<AdminSharedState>(() =>
    storageService.loadAdminState()
  );
  const [allTraineeStates, setAllTraineeStates] = useState<Record<string, LearnerState>>(() =>
    loadTraineesMap(storageService.loadUsers())
  );

  const role: UserRole = session?.role || 'trainee';
  const isTrainerPreviewMode = Boolean(session?.role === 'trainer' && activePage !== 'admin');
  const isStrictLockedView = session?.role !== 'trainer';

  const liveModules = useMemo(
    () => resolveLiveModules(adminState.cmsModules),
    [adminState.cmsModules]
  );
  const liveQuestionBanks = useMemo(
    () => resolveLiveQuestionBanks(adminState.questionBankOverrides),
    [adminState.questionBankOverrides]
  );
  const liveVideos = useMemo(
    () =>
      resolveLiveVideos({
        videoOverrides: adminState.videoOverrides,
        privateVideoUrls: adminState.privateVideoUrls,
      }),
    [adminState.videoOverrides, adminState.privateVideoUrls]
  );
  const totalPagesCount = useMemo(
    () => liveModules.reduce((sum, m) => sum + m.pages.length, 0),
    [liveModules]
  );

  const syncUrl = useCallback((path: string) => {
    try {
      if (window.location.pathname !== path) {
        window.history.pushState({}, '', path);
      }
    } catch {
      // Ignore history API issues
    }
  }, []);

  const hydratedAdminRef = useRef(false);
  const adminDirtyRef = useRef(false);
  const hydratedTraineeEmailRef = useRef<string | null>(null);
  const activeAuthEpochRef = useRef(0);
  const isHydratedRef = useRef(isHydrated);
  isHydratedRef.current = isHydrated;
  const latestStateRef = useRef(state);
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const usersRef = useRef(users);
  usersRef.current = users;
  const liveModulesRef = useRef(liveModules);
  liveModulesRef.current = liveModules;
  const saveQueueRef = useRef<Promise<boolean>>(Promise.resolve(true));
  const pendingRetryRef = useRef<{ state: LearnerState; reason: string } | null>(null);
  const deviceSyncInFlightRef = useRef(false);

  const commitStateLocally = useCallback((updater: (prev: LearnerState) => LearnerState): LearnerState => {
    const next = updater(latestStateRef.current);
    latestStateRef.current = next;
    setState(next);
    return next;
  }, []);

  const persistTraineeStateDetailed = useCallback(
    (
      nextState: LearnerState,
      reason: string
    ): Promise<{ ok: boolean; savedAt?: string; queuedOffline?: boolean }> => {
      const currentSession = sessionRef.current;
      if (currentSession?.role !== 'trainee') {
        return Promise.resolve({ ok: true });
      }
      if (!isHydratedRef.current || hydratedTraineeEmailRef.current !== normalizeEmail(currentSession.email)) {
        console.warn('[ProgressSync] Blocked premature save prior to remote hydration:', reason);
        return Promise.resolve({ ok: false });
      }

      const sessionEmail = normalizeEmail(currentSession.email);
      const opEpoch = activeAuthEpochRef.current;
      pendingRetryRef.current = { state: nextState, reason };

      let detailedResult: { ok: boolean; savedAt?: string; queuedOffline?: boolean } = {
        ok: false,
      };

      const chained = saveQueueRef.current.then(async () => {
        if (opEpoch !== activeAuthEpochRef.current) return false;
        setIsSavingProgress(true);
        try {
          const res = await storageService.saveUserStateRemote(sessionEmail, nextState, {
            reason,
            modules: liveModulesRef.current,
          });
          if (opEpoch !== activeAuthEpochRef.current) return false;

          if (!res.ok || !res.state) {
            if (res.queuedOffline) {
              setHasPendingOutbox(true);
              setProgressSaveError(
                'Offline / Save pending — will auto-sync when connected.'
              );
              detailedResult = { ok: false, queuedOffline: true };
              return false;
            }
            const errMsg = res.error || 'Failed to save your progress to Supabase.';
            setProgressSaveError(errMsg);
            detailedResult = { ok: false, queuedOffline: false };
            return false;
          }

          if (pendingRetryRef.current?.state === nextState) {
            pendingRetryRef.current = null;
          }
          setHasPendingOutbox(false);
          setProgressSaveError(null);
          const savedTimestamp = new Date().toISOString();
          setLastSavedAt(savedTimestamp);
          detailedResult = { ok: true, savedAt: savedTimestamp, queuedOffline: false };

          const verified = res.state;
          commitStateLocally((prev) => ({
            ...verified,
            activeModuleId: prev.activeModuleId,
            activePageId: prev.activePageId,
          }));
          setAllTraineeStates((prev) => ({
            ...prev,
            [sessionEmail]: verified,
          }));
          return true;
        } finally {
          if (opEpoch === activeAuthEpochRef.current) {
            setIsSavingProgress(false);
          }
        }
      });

      saveQueueRef.current = chained.catch(() => false);
      return saveQueueRef.current.then(() => detailedResult);
    },
    [commitStateLocally]
  );

  const persistTraineeStateNow = useCallback(
    async (nextState: LearnerState, reason: string): Promise<boolean> => {
      const res = await persistTraineeStateDetailed(nextState, reason);
      return res.ok;
    },
    [persistTraineeStateDetailed]
  );

  const retryProgressSave = useCallback(async (): Promise<boolean> => {
    const currentSession = sessionRef.current;
    if (currentSession?.role === 'trainee' && storageService.hasPendingOutbox(currentSession.email)) {
      const cleanEmail = normalizeEmail(currentSession.email);
      setIsSavingProgress(true);
      try {
        const flushed = await storageService.flushOutboxRemote(cleanEmail, liveModulesRef.current);
        if (flushed.ok && flushed.state) {
          setHasPendingOutbox(false);
          setProgressSaveError(null);
          setLastSavedAt(new Date().toISOString());
          commitStateLocally((prev) => ({
            ...flushed.state!,
            activeModuleId: prev.activeModuleId,
            activePageId: prev.activePageId,
          }));
          return true;
        }
      } finally {
        setIsSavingProgress(false);
      }
    }
    const pending = pendingRetryRef.current;
    const targetState = pending ? pending.state : latestStateRef.current;
    const reason = pending ? pending.reason : 'manual-retry-save';
    return persistTraineeStateNow(targetState, reason);
  }, [persistTraineeStateNow, commitStateLocally]);

  const saveProgressNow = useCallback(async (): Promise<{
    ok: boolean;
    savedAt?: string;
    queuedOffline?: boolean;
  }> => {
    const currentSession = sessionRef.current;
    if (currentSession?.role !== 'trainee') {
      return { ok: true, savedAt: new Date().toISOString() };
    }
    const res = await persistTraineeStateDetailed(latestStateRef.current, 'manual-save-button');
    return res;
  }, [persistTraineeStateDetailed]);

  const refreshAllTraineeStates = useCallback(async () => {
    setIsRefreshingCohort(true);
    try {
      const [status, cohort] = await Promise.all([
        storageService.checkSyncStatus(),
        storageService.fetchTrainerCohortRemote(liveModules),
      ]);
      setSyncStatus(status);
      setUsers(cohort.users);
      setAllTraineeStates(cohort.traineeStates);
      setLastSyncedAt(cohort.syncedAt);
      if (!cohort.ok) {
        setCohortSyncError(cohort.error || 'Failed to sync cohort progress from Supabase.');
      } else {
        setCohortSyncError(null);
      }
    } finally {
      setIsRefreshingCohort(false);
    }
  }, [liveModules]);

  const loadSingleTraineeForInspect = useCallback(
    async (emailInput: string) => {
      const clean = normalizeEmail(emailInput);
      if (!clean) return;
      const meta = users.find((u) => normalizeEmail(u.email) === clean);
      const res = await storageService.loadTraineeRowForTrainerRemote(clean, meta, liveModules);
      setAllTraineeStates((prev) => ({
        ...prev,
        [clean]: res.state,
      }));
      setLastSyncedAt(new Date().toISOString());
      if (!res.ok && res.error) {
        setCohortSyncError(`Failed to load ${clean} from Supabase: ${res.error}`);
      }
    },
    [users, liveModules]
  );

  // Runs ONCE on mount (`[]`) so updating CMS `liveModules` never cancels in-flight hydration.
  // Wrapped in try/finally + 9s safety timeout so UI never freezes on "Syncing..." if network drops.
  useEffect(() => {
    let active = true;
    const bootEpoch = activeAuthEpochRef.current;

    const releaseHydration = () => {
      if (!active || bootEpoch !== activeAuthEpochRef.current) return;
      isHydratedRef.current = true;
      setIsHydrated(true);
    };

    const failsafeTimer = setTimeout(() => {
      if (!active || isHydratedRef.current) return;
      console.warn('[GuzoGo Boot] Hydration safety timeout reached (9s) — releasing UI with cached state.');
      releaseHydration();
    }, 9000);

    (async () => {
      try {
        // Hydrate CMS overrides & sync status in background so large CMS payloads never delay boot
        void storageService
          .loadAdminStateRemote()
          .then((remoteAdmin) => {
            if (!active || bootEpoch !== activeAuthEpochRef.current) return;
            hydratedAdminRef.current = true;
            adminDirtyRef.current = false;
            setAdminState(remoteAdmin);
          })
          .catch((err) => {
            console.warn('[GuzoGo Boot] Background CMS hydration skipped:', err);
          });

        void storageService
          .checkSyncStatus()
          .then((status) => {
            if (!active || bootEpoch !== activeAuthEpochRef.current) return;
            setSyncStatus(status);
          })
          .catch(() => {
            // Ignored; primary fetches also report sync errors
          });

        const verified = await authService.verifySessionRemote();
        if (!active || bootEpoch !== activeAuthEpochRef.current) return;

        hydratedAdminRef.current = true;
        setSession(verified);
        const currentMods = resolveLiveModules(storageService.loadAdminState().cmsModules);

        if (verified?.role === 'trainee') {
          const cleanEmail = normalizeEmail(verified.email);
          const remoteRes = await storageService.syncDeviceProgressToSupabase(cleanEmail, currentMods);
          if (!active || bootEpoch !== activeAuthEpochRef.current) return;
          hydratedTraineeEmailRef.current = cleanEmail;
          latestStateRef.current = remoteRes.state;
          setState(remoteRes.state);
          setHasPendingOutbox(storageService.hasPendingOutbox(cleanEmail));
          if (remoteRes.ok) {
            setProgressSaveError(null);
            setLastSavedAt(new Date().toISOString());
          } else if (remoteRes.error) {
            setProgressSaveError(`Unable to load remote progress: ${remoteRes.error}`);
          }
        } else if (verified?.role === 'trainer') {
          hydratedTraineeEmailRef.current = null;
          setIsRefreshingCohort(true);
          try {
            const cohort = await storageService.fetchTrainerCohortRemote(currentMods);
            if (!active || bootEpoch !== activeAuthEpochRef.current) return;
            setUsers(cohort.users);
            setAllTraineeStates(cohort.traineeStates);
            setLastSyncedAt(cohort.syncedAt);
            if (!cohort.ok) {
              setCohortSyncError(cohort.error || 'Failed to sync cohort progress from Supabase.');
            } else {
              setCohortSyncError(null);
              setSyncStatus({ mode: 'remote-active', label: 'Live Supabase Sync: Connected' });
            }
          } finally {
            if (active && bootEpoch === activeAuthEpochRef.current) {
              setIsRefreshingCohort(false);
            }
          }
        } else {
          hydratedTraineeEmailRef.current = null;
        }
      } catch (err) {
        console.error('[GuzoGo Boot] Unexpected hydration error:', err);
      } finally {
        clearTimeout(failsafeTimer);
        releaseHydration();
      }
    })();

    return () => {
      active = false;
      clearTimeout(failsafeTimer);
    };
  }, []);

  // Automatic device-sync & offline-outbox flush for signed-in trainees
  // Triggers on tab focus (`visibilitychange`), `online` reconnect, and `pagehide` (`keepalive`)
  useEffect(() => {
    if (session?.role !== 'trainee') return;
    const cleanEmail = normalizeEmail(session.email);
    const opEpoch = activeAuthEpochRef.current;

    const runAutoDeviceSync = async () => {
      if (deviceSyncInFlightRef.current || !isHydratedRef.current) return;
      deviceSyncInFlightRef.current = true;
      try {
        const syncRes = await storageService.syncDeviceProgressToSupabase(
          cleanEmail,
          liveModulesRef.current
        );
        if (opEpoch !== activeAuthEpochRef.current) return;
        if (syncRes.ok) {
          setHasPendingOutbox(storageService.hasPendingOutbox(cleanEmail));
          setProgressSaveError(null);
          if (syncRes.uploadedFromDevice) {
            setLastSavedAt(new Date().toISOString());
          }
          commitStateLocally((prev) => ({
            ...syncRes.state,
            activeModuleId: prev.activeModuleId,
            activePageId: prev.activePageId,
          }));
        }
      } finally {
        deviceSyncInFlightRef.current = false;
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void runAutoDeviceSync();
      } else if (storageService.hasPendingOutbox(cleanEmail)) {
        void storageService.flushOutboxRemote(cleanEmail, liveModulesRef.current, {
          keepalive: true,
        });
      }
    };

    const handleOnline = () => {
      void runAutoDeviceSync();
    };

    const handlePageHide = () => {
      if (storageService.hasPendingOutbox(cleanEmail)) {
        void storageService.flushOutboxRemote(cleanEmail, liveModulesRef.current, {
          keepalive: true,
        });
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('online', handleOnline);
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [session?.role, session?.email, commitStateLocally]);

  // One singleton Realtime channel per Trainer session: patches ONLY changed row in-memory
  useEffect(() => {
    if (session?.role !== 'trainer') return;
    const unsubscribe = storageService.subscribeToCohortRealtimePatches({
      onProgressUpsert: (rawRow, email) => {
        const parsed = storageService.parseRealtimeProgressRow(
          rawRow,
          usersRef.current,
          liveModulesRef.current
        );
        if (!parsed) return;
        setAllTraineeStates((prev) => ({
          ...prev,
          [email]: parsed.state,
        }));
        setLastSyncedAt(new Date().toISOString());
        setCohortSyncError(null);
      },
      onProgressDelete: (email) => {
        const meta = usersRef.current.find((u) => normalizeEmail(u.email) === email);
        setAllTraineeStates((prev) => ({
          ...prev,
          [email]: createDefaultLearnerState(email, meta),
        }));
        setLastSyncedAt(new Date().toISOString());
      },
      onUserUpsert: (rawRow, email) => {
        const user = storageService.parseRealtimeUserRow(rawRow);
        if (!user) return;
        setUsers((prev) => {
          const idx = prev.findIndex((u) => normalizeEmail(u.email) === email);
          const next = [...prev];
          if (idx >= 0) next[idx] = user;
          else next.push(user);
          storageService.saveUsers(next);
          return next;
        });
        if (user.role === 'trainee') {
          setAllTraineeStates((prev) =>
            prev[email] ? prev : { ...prev, [email]: createDefaultLearnerState(email, user) }
          );
        }
        setLastSyncedAt(new Date().toISOString());
      },
      onUserDelete: (email) => {
        setUsers((prev) => {
          const next = prev.filter((u) => normalizeEmail(u.email) !== email);
          storageService.saveUsers(next);
          return next;
        });
        setAllTraineeStates((prev) => {
          if (!(email in prev)) return prev;
          const next = { ...prev };
          delete next[email];
          return next;
        });
        setLastSyncedAt(new Date().toISOString());
      },
    });
    return () => {
      unsubscribe();
    };
  }, [session?.role]);

  // Trainee Realtime subscription (`user_email=eq.<email>`) so multi-device or Trainer updates sync live
  useEffect(() => {
    if (session?.role !== 'trainee' || !isHydrated) return;
    const cleanEmail = normalizeEmail(session.email);
    const opEpoch = activeAuthEpochRef.current;

    const unsubscribe = storageService.subscribeToTraineeProgressRealtime(
      cleanEmail,
      (rawRow) => {
        if (opEpoch !== activeAuthEpochRef.current) return;
        const parsed = storageService.parseRealtimeProgressRow(
          rawRow,
          usersRef.current,
          liveModulesRef.current
        );
        if (!parsed || parsed.email !== cleanEmail) return;

        const isExplicitReset =
          parsed.state.lastMutationReason === 'Explicit Trainer Reset to Module 1' &&
          parsed.state.completedPageIds.length === 0;

        if (isExplicitReset) {
          storageService.saveUserState(cleanEmail, parsed.state);
          commitStateLocally(() => parsed.state);
          return;
        }

        const merged = storageService.mergeTraineeStates(
          cleanEmail,
          parsed.state,
          latestStateRef.current,
          liveModulesRef.current
        );
        storageService.saveUserState(cleanEmail, merged);
        commitStateLocally((prev) => ({
          ...merged,
          // Keep current viewing page while staying unlocked, unless active page was behind synced progress
          activeModuleId: prev.activeModuleId || merged.activeModuleId,
          activePageId: prev.activePageId || merged.activePageId,
        }));
      }
    );

    return () => {
      unsubscribe();
    };
  }, [session?.role, session?.email, isHydrated, commitStateLocally]);

  useEffect(() => {
    if (hydratedAdminRef.current && adminDirtyRef.current) {
      adminDirtyRef.current = false;
      void storageService.saveAdminStateRemote(adminState);
    }
  }, [adminState]);

  const isPagePassed = useCallback(
    (moduleId: string, pageId: string): boolean => {
      const mod = liveModules.find((m) => m.id === moduleId);
      const page = mod?.pages.find((p) => p.id === pageId);
      if (!page) return false;
      return isLivePagePassed(state, page);
    },
    [liveModules, state]
  );

  const isModuleCompleted = useCallback(
    (mod: CourseModule): boolean => mod.pages.every((p) => isPagePassed(mod.id, p.id)),
    [isPagePassed]
  );

  const highestUnlockedModule = useMemo(() => {
    let unlocked = 1;
    for (let i = 0; i < liveModules.length - 1; i++) {
      const mod = liveModules[i];
      if (isModuleCompleted(mod)) {
        unlocked = mod.number + 1;
      } else {
        break;
      }
    }
    return Math.max(unlocked, state.trainerUnlockedUpToModule || 1);
  }, [liveModules, isModuleCompleted, state.trainerUnlockedUpToModule]);

  const isModuleUnlocked = useCallback(
    (moduleNumber: number): boolean => {
      if (!isStrictLockedView) return true;
      return moduleNumber <= highestUnlockedModule;
    },
    [isStrictLockedView, highestUnlockedModule]
  );

  const isPageUnlocked = useCallback(
    (moduleId: string, pageId: string): boolean => {
      if (!isStrictLockedView) return true;
      const mod = liveModules.find((m) => m.id === moduleId);
      if (!mod || !isModuleUnlocked(mod.number)) return false;
      const idx = mod.pages.findIndex((p) => p.id === pageId);
      if (idx <= 0) return idx === 0;
      return isPagePassed(mod.id, mod.pages[idx - 1].id);
    },
    [liveModules, isStrictLockedView, isModuleUnlocked, isPagePassed]
  );

  const isPlatformUnlocked = useCallback(
    (platformId: PlatformId): boolean => {
      if (!isStrictLockedView) return true;
      const cfg = REAL_PLATFORMS.find((p) => p.id === platformId);
      return cfg ? highestUnlockedModule >= cfg.requiredModule : false;
    },
    [isStrictLockedView, highestUnlockedModule]
  );

  const isCertificationUnlocked = useMemo(() => {
    if (!isStrictLockedView) return true;
    return highestUnlockedModule >= liveModules.length;
  }, [isStrictLockedView, highestUnlockedModule, liveModules.length]);

  const currentActiveTarget = useMemo(() => {
    const activeMod =
      liveModules.find(
        (m) => m.number === Math.min(liveModules.length, highestUnlockedModule)
      ) || liveModules[0];
    const nextPage =
      activeMod.pages.find((p) => !isPagePassed(activeMod.id, p.id)) ||
      activeMod.pages[activeMod.pages.length - 1];
    return { module: activeMod, pageId: nextPage.id };
  }, [liveModules, highestUnlockedModule, isPagePassed]);

  // Strict Route & Auth Guard
  const applyPathRouting = useCallback(
    (pathname: string, currentSession: AuthSession | null) => {
      if (!currentSession) {
        setBlockedRouteReason(null);
        setActivePageState('login');
        syncUrl('/login');
        return;
      }

      const clean = pathname.replace(/\/+$/, '') || '/';

      // Hard guard: Trainees CANNOT visit /admin or /admin/*
      if (currentSession.role === 'trainee' && (clean === '/admin' || clean.startsWith('/admin/'))) {
        setBlockedRouteReason(null);
        setActivePageState('dashboard');
        syncUrl('/dashboard');
        return;
      }

      if (clean === '/' || clean === '/login') {
        setBlockedRouteReason(null);
        const home = currentSession.role === 'trainer' ? 'admin' : 'dashboard';
        if (home === 'admin') setAdminTabState('overview');
        setActivePageState(home);
        syncUrl(home === 'admin' ? '/admin' : '/dashboard');
        return;
      }

      const parsedAdminTab = parseAdminTabFromPath(clean);
      if (parsedAdminTab && currentSession.role === 'trainer') {
        setBlockedRouteReason(null);
        setAdminTabState(parsedAdminTab);
        setActivePageState('admin');
        syncUrl(ADMIN_TAB_PATHS[parsedAdminTab]);
        return;
      }

      if (clean === '/dashboard') {
        if (currentSession.role === 'trainer') {
          setActivePageState('dashboard');
          return;
        }
        setBlockedRouteReason(null);
        setActivePageState('dashboard');
        return;
      }

      const resMatch = clean.match(/^\/modules\/(m?\d+)\/lessons\/([^/]+)\/results$/);
      if (resMatch) {
        const modNum = Number(resMatch[1].replace('m', ''));
        const mod = liveModules.find((m) => m.number === modNum);
        const pageId = resMatch[2];
        if (!mod) {
          const home = currentSession.role === 'trainer' ? 'admin' : 'dashboard';
          if (home === 'admin') setAdminTabState('overview');
          setActivePageState(home);
          syncUrl(home === 'admin' ? '/admin' : '/dashboard');
          return;
        }
        if (
          currentSession.role === 'trainee' &&
          (!isModuleUnlocked(modNum) || !isPageUnlocked(mod.id, pageId))
        ) {
          setBlockedRouteReason(
            `Module ${modNum} (${pageId}) is locked. Complete your current active step first.`
          );
          setActivePageState('course');
          return;
        }
        setBlockedRouteReason(null);
        setState((prev) => ({ ...prev, activeModuleId: mod.id, activePageId: pageId }));
        setActivePageState('results');
        return;
      }

      const modMatch = clean.match(/^\/modules\/(m?\d+)(?:\/lessons\/([^/]+))?$/);
      if (modMatch) {
        const modNum = Number(modMatch[1].replace('m', ''));
        const mod = liveModules.find((m) => m.number === modNum);
        if (!mod) {
          const home = currentSession.role === 'trainer' ? 'admin' : 'dashboard';
          if (home === 'admin') setAdminTabState('overview');
          setActivePageState(home);
          syncUrl(home === 'admin' ? '/admin' : '/dashboard');
          return;
        }
        if (currentSession.role === 'trainee' && !isModuleUnlocked(modNum)) {
          setBlockedRouteReason(
            `Module ${modNum} is locked. Finish 100% of Module ${modNum - 1} to unlock it.`
          );
          setActivePageState('course');
          return;
        }
        const reqPage = modMatch[2];
        if (reqPage && currentSession.role === 'trainee' && !isPageUnlocked(mod.id, reqPage)) {
          setBlockedRouteReason(
            `That page inside Module ${modNum} is locked until you pass the previous page's 10-question check.`
          );
          setActivePageState('course');
          return;
        }
        setBlockedRouteReason(null);
        const targetPage =
          reqPage && mod.pages.some((p) => p.id === reqPage)
            ? reqPage
            : mod.pages.find((p) => !isPagePassed(mod.id, p.id))?.id || mod.pages[0].id;
        setState((prev) => ({
          ...prev,
          activeModuleId: mod.id,
          activePageId: targetPage,
        }));
        setActivePageState('course');
        return;
      }

      if (clean === '/platforms') {
        setBlockedRouteReason(null);
        setActivePageState('platforms');
        return;
      }
      if (clean === '/library') {
        setBlockedRouteReason(null);
        setActivePageState('library');
        return;
      }
      if (clean === '/certification') {
        setBlockedRouteReason(null);
        setActivePageState('certification');
        return;
      }

      // Fallback redirect for any unmatched or nested unknown path
      setBlockedRouteReason(null);
      const fallbackHome = currentSession.role === 'trainer' ? 'admin' : 'dashboard';
      if (fallbackHome === 'admin') setAdminTabState('overview');
      setActivePageState(fallbackHome);
      syncUrl(fallbackHome === 'admin' ? '/admin' : '/dashboard');
    },
    [liveModules, isModuleUnlocked, isPageUnlocked, isPagePassed, syncUrl]
  );

  useEffect(() => {
    if (session?.role === 'trainee' && !isHydrated) {
      return;
    }
    applyPathRouting(window.location.pathname, session);
    const onPop = () => applyPathRouting(window.location.pathname, session);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [applyPathRouting, session, isHydrated]);

  const requestOtp = async (emailInput: string): Promise<OtpRequestResult> => {
    return authService.requestOtp(emailInput);
  };

  const verifyOtp = async (
    emailInput: string,
    codeInput: string
  ): Promise<OtpVerifyResult> => {
    const res = await authService.verifyOtp(emailInput, codeInput);
    if (!res.ok) return res;

    activeAuthEpochRef.current += 1;
    const opEpoch = activeAuthEpochRef.current;
    const nextEmail = normalizeEmail(res.session.email);
    hydratedTraineeEmailRef.current = null;
    isHydratedRef.current = false;
    setIsHydrated(false);
    pendingRetryRef.current = null;
    const cleanBlank =
      res.session.role === 'trainee'
        ? createDefaultLearnerState(nextEmail)
        : createDefaultLearnerState('trainer-preview@guzogo.com');
    latestStateRef.current = cleanBlank;
    setState(cleanBlank);
    setAllTraineeStates({});
    setSession(res.session);
    setBlockedRouteReason(null);
    setUnlockBanner(null);
    setProgressSaveError(null);
    setCohortSyncError(null);

    try {
      // Refresh CMS overrides in background so sign-in opens immediately (<2s)
      void storageService
        .loadAdminStateRemote()
        .then((remoteAdmin) => {
          if (opEpoch !== activeAuthEpochRef.current) return;
          hydratedAdminRef.current = true;
          adminDirtyRef.current = false;
          setAdminState(remoteAdmin);
        })
        .catch(() => {
          // Cached CMS fallback already loaded
        });

      hydratedAdminRef.current = true;
      const currentMods = resolveLiveModules(storageService.loadAdminState().cmsModules);

      if (res.session.role === 'trainee') {
        const loadedRes = await storageService.syncDeviceProgressToSupabase(
          nextEmail,
          currentMods
        );
        if (opEpoch !== activeAuthEpochRef.current) return res;
        hydratedTraineeEmailRef.current = nextEmail;
        latestStateRef.current = loadedRes.state;
        setState(loadedRes.state);
        setHasPendingOutbox(storageService.hasPendingOutbox(nextEmail));
        if (loadedRes.ok) {
          setProgressSaveError(null);
          setLastSavedAt(new Date().toISOString());
        } else if (loadedRes.error) {
          setProgressSaveError(`Unable to load remote progress: ${loadedRes.error}`);
        }
        setActivePageState('dashboard');
        syncUrl('/dashboard');
      } else {
        hydratedTraineeEmailRef.current = null;
        await refreshAllTraineeStates();
        if (opEpoch !== activeAuthEpochRef.current) return res;
        const previewBlank = createDefaultLearnerState('trainer-preview@guzogo.com');
        latestStateRef.current = previewBlank;
        setState(previewBlank);
        setAdminTabState('overview');
        setActivePageState('admin');
        syncUrl('/admin');
      }
    } finally {
      if (opEpoch === activeAuthEpochRef.current) {
        isHydratedRef.current = true;
        setIsHydrated(true);
      }
    }

    return res;
  };

  const signOut = () => {
    activeAuthEpochRef.current += 1;
    hydratedTraineeEmailRef.current = null;
    isHydratedRef.current = false;
    pendingRetryRef.current = null;
    authService.signOut();
    setSession(null);
    const blank = createDefaultLearnerState('');
    latestStateRef.current = blank;
    setState(blank);
    setIsHydrated(true);
    setHasPendingOutbox(false);
    setLastSavedAt(null);
    setAllTraineeStates({});
    setBlockedRouteReason(null);
    setUnlockBanner(null);
    setProgressSaveError(null);
    setCohortSyncError(null);
    setActivePageState('login');
    syncUrl('/login');
  };

  const setActivePage = (page: AppPage) => {
    if (!session) {
      setActivePageState('login');
      syncUrl('/login');
      return;
    }
    if (session.role === 'trainee' && page === 'admin') {
      setActivePageState('dashboard');
      syncUrl('/dashboard');
      return;
    }
    setBlockedRouteReason(null);
    setActivePageState(page);
    if (page === 'dashboard') syncUrl('/dashboard');
    else if (page === 'course') {
      const mod = liveModules.find((m) => m.id === state.activeModuleId) || liveModules[0];
      syncUrl(`/modules/${mod.id}/lessons/${state.activePageId}`);
    } else if (page === 'results') {
      const mod = liveModules.find((m) => m.id === state.activeModuleId) || liveModules[0];
      syncUrl(`/modules/${mod.id}/lessons/${state.activePageId}/results`);
    } else if (page === 'platforms') syncUrl('/platforms');
    else if (page === 'library') syncUrl('/library');
    else if (page === 'certification') syncUrl('/certification');
    else if (page === 'admin') {
      setAdminTabState('overview');
      syncUrl('/admin');
    }
  };

  const setAdminTab = (tab: AdminRouteTab) => {
    if (session?.role !== 'trainer') return;
    setBlockedRouteReason(null);
    setAdminTabState(tab);
    setActivePageState('admin');
    syncUrl(ADMIN_TAB_PATHS[tab]);
  };

  const enterTrainerPreview = (
    targetPage: Exclude<AppPage, 'login' | 'admin'> = 'course',
    modId = 'm1',
    pageId = 'm1-p1'
  ) => {
    if (session?.role !== 'trainer') return;
    setBlockedRouteReason(null);
    setState((prev) => ({
      ...prev,
      activeModuleId: modId,
      activePageId: pageId,
    }));
    setActivePageState(targetPage);
    if (targetPage === 'course') syncUrl(`/modules/${modId}/lessons/${pageId}`);
    else syncUrl(`/${targetPage}`);
  };

  const exitTrainerPreviewToAdmin = () => {
    if (session?.role !== 'trainer') return;
    setBlockedRouteReason(null);
    setActivePageState('admin');
    syncUrl(ADMIN_TAB_PATHS[adminTab]);
  };

  const openLessonPage = (moduleId: string, pageId: string) => {
    const mod = liveModules.find((m) => m.id === moduleId);
    if (!mod) return;
    if (isStrictLockedView && !isModuleUnlocked(mod.number)) {
      setBlockedRouteReason(
        `Module ${mod.number} is locked. Finish 100% of Module ${mod.number - 1} first.`
      );
      setActivePageState('course');
      syncUrl(`/modules/${mod.id}/lessons/${pageId}`);
      return;
    }
    if (isStrictLockedView && !isPageUnlocked(moduleId, pageId)) return;
    setBlockedRouteReason(null);
    commitStateLocally((prev) => ({
      ...prev,
      activeModuleId: moduleId,
      activePageId: pageId,
    }));
    setActivePageState('course');
    syncUrl(`/modules/${mod.id}/lessons/${pageId}`);
  };

  const openResultsPage = (moduleId: string, pageId: string) => {
    const mod = liveModules.find((m) => m.id === moduleId);
    if (!mod) return;
    setBlockedRouteReason(null);
    commitStateLocally((prev) => ({
      ...prev,
      activeModuleId: moduleId,
      activePageId: pageId,
    }));
    setActivePageState('results');
    syncUrl(`/modules/${mod.id}/lessons/${pageId}/results`);
  };

  const openCurrentActiveStep = () => {
    setBlockedRouteReason(null);
    commitStateLocally((prev) => ({
      ...prev,
      activeModuleId: currentActiveTarget.module.id,
      activePageId: currentActiveTarget.pageId,
    }));
    setActivePageState('course');
    syncUrl(`/modules/${currentActiveTarget.module.id}/lessons/${currentActiveTarget.pageId}`);
  };

  const ensureActiveQuizDraw = useCallback(
    (pageId: string): DrawnQuestionSnapshot[] => {
      const bank = liveQuestionBanks[pageId];
      if (!bank || bank.length === 0) return [];
      const bankById = new Map(bank.map((q) => [q.id, q]));
      const expectedSize = Math.min(10, bank.length);
      const existing = latestStateRef.current.lessonProgress[pageId];
      if (
        existing?.activeDraw &&
        existing.activeDraw.questions.length === expectedSize &&
        existing.activeDraw.questions.every((snap) => bankById.has(snap.questionId))
      ) {
        return existing.activeDraw.questions;
      }
      const { progress, draw } = prepareNextAttemptDraw(
        pageId,
        bank,
        existing ? { ...existing, activeDraw: null } : undefined
      );
      const next = commitStateLocally((prev) => ({
        ...prev,
        lessonProgress: {
          ...prev.lessonProgress,
          [pageId]: progress,
        },
      }));
      void persistTraineeStateNow(next, `draw-quiz:${pageId}`);
      return draw.questions;
    },
    [liveQuestionBanks, commitStateLocally, persistTraineeStateNow]
  );

  const confirmPageCompletedToggle = (pageId: string) => {
    const bank = liveQuestionBanks[pageId];
    const next = commitStateLocally((prev) => {
      const confirmed = prev.confirmedCompletionPages.includes(pageId)
        ? prev.confirmedCompletionPages
        : [...prev.confirmedCompletionPages, pageId];

      if (!bank || bank.length === 0) {
        return { ...prev, confirmedCompletionPages: confirmed };
      }

      const existing = prev.lessonProgress[pageId];
      // Do not generate a fresh activeDraw on an already-passed page (Retake creates one explicitly)
      if (existing?.passed || prev.completedPageIds.includes(pageId)) {
        return {
          ...prev,
          confirmedCompletionPages: confirmed,
          lessonProgress: existing
            ? { ...prev.lessonProgress, [pageId]: { ...existing, activeDraw: null } }
            : prev.lessonProgress,
        };
      }
      const expectedSize = Math.min(10, bank.length);
      const bankIds = new Set(bank.map((q) => q.id));
      if (
        existing?.activeDraw &&
        existing.activeDraw.questions.length === expectedSize &&
        existing.activeDraw.questions.every((snap) => bankIds.has(snap.questionId))
      ) {
        return { ...prev, confirmedCompletionPages: confirmed };
      }

      const { progress } = prepareNextAttemptDraw(
        pageId,
        bank,
        existing ? { ...existing, activeDraw: null } : undefined
      );
      return {
        ...prev,
        confirmedCompletionPages: confirmed,
        lessonProgress: {
          ...prev.lessonProgress,
          [pageId]: progress,
        },
      };
    });
    void persistTraineeStateNow(next, `confirm-module:${pageId}`);
  };

  const submitPageQuizAttempt = async (
    moduleId: string,
    pageId: string,
    selectedIndices: number[]
  ): Promise<boolean> => {
    const mod = liveModules.find((m) => m.id === moduleId);
    const page = mod?.pages.find((p) => p.id === pageId);
    const bank = liveQuestionBanks[pageId];
    if (!mod || !page?.quiz || !bank || bank.length === 0) return false;

    const next = commitStateLocally((prev) => {
      let prog = prev.lessonProgress[pageId];
      if (!prog?.activeDraw) {
        prog = prepareNextAttemptDraw(pageId, bank, prog).progress;
      }
      const { attempt, updatedProgress, policyPct, paymentPct } = gradeLessonAttempt(
        pageId,
        prog,
        selectedIndices,
        page.quiz!.passingScore
      );

      const prevBest = prev.quizScores[pageId];
      const nextCompleted =
        attempt.passed && !prev.completedPageIds.includes(pageId)
          ? [...prev.completedPageIds, pageId]
          : prev.completedPageIds;

      // Avoid duplicating attempts inside both quizAttempts and lessonProgress
      const nextQuizAttempts = { ...(prev.quizAttempts || {}) };
      delete nextQuizAttempts[pageId];

      const draftNext: LearnerState = {
        ...prev,
        completedPageIds: nextCompleted,
        lessonProgress: {
          ...prev.lessonProgress,
          [pageId]: {
            ...updatedProgress,
            activeDraw: null,
          },
        },
        quizAttempts: nextQuizAttempts,
        quizScores: {
          ...prev.quizScores,
          [pageId]: {
            score: prevBest ? Math.max(prevBest.score, attempt.pct) : attempt.pct,
            policyScore: prevBest ? Math.max(prevBest.policyScore, policyPct) : policyPct,
            paymentScore: prevBest ? Math.max(prevBest.paymentScore, paymentPct) : paymentPct,
            attempts: updatedProgress.attempts.length,
          },
        },
        activeModuleId: moduleId,
        activePageId: pageId,
      };
      const nextMetrics = computeTraineeProgressMetrics(draftNext, liveModules);
      draftNext.trainerUnlockedUpToModule = Math.max(
        prev.trainerUnlockedUpToModule || 1,
        nextMetrics.highestUnlockedModule
      );
      return draftNext;
    });

    const saveRes = await persistTraineeStateDetailed(next, `submit-quiz:${pageId}`);
    if (!saveRes.ok && !saveRes.queuedOffline) {
      return false;
    }

    setActivePageState('results');
    syncUrl(`/modules/${mod.id}/lessons/${pageId}/results`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return true;
  };

  const retakePageQuiz = (moduleId: string, pageId: string) => {
    const bank = liveQuestionBanks[pageId];
    const next = commitStateLocally((prev) => {
      const existing = prev.lessonProgress[pageId];
      const nextProgress = bank
        ? prepareNextAttemptDraw(
            pageId,
            bank,
            existing ? { ...existing, activeDraw: null } : undefined
          ).progress
        : existing;

      const confirmed = prev.confirmedCompletionPages.includes(pageId)
        ? prev.confirmedCompletionPages
        : [...prev.confirmedCompletionPages, pageId];

      return {
        ...prev,
        confirmedCompletionPages: confirmed,
        lessonProgress: nextProgress
          ? { ...prev.lessonProgress, [pageId]: nextProgress }
          : prev.lessonProgress,
      };
    });
    void persistTraineeStateNow(next, `retake-quiz:${pageId}`);
    openLessonPage(moduleId, pageId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const advanceFromResults = async (moduleId: string, pageId: string): Promise<boolean> => {
    const mod = liveModules.find((m) => m.id === moduleId);
    if (!mod) return false;

    const saveRes = await persistTraineeStateDetailed(
      latestStateRef.current,
      `advance-from-results:${pageId}`
    );
    if (!saveRes.ok && !saveRes.queuedOffline) {
      return false;
    }

    const idx = mod.pages.findIndex((p) => p.id === pageId);
    const nextPage = idx >= 0 && idx < mod.pages.length - 1 ? mod.pages[idx + 1] : null;

    if (nextPage) {
      openLessonPage(mod.id, nextPage.id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return true;
    }

    const nextMod = liveModules.find((m) => m.number === mod.number + 1);
    if (nextMod && (!isStrictLockedView || isModuleCompleted(mod))) {
      setUnlockBanner({
        moduleNumber: nextMod.number,
        title: nextMod.title,
        unlocksLabel: mod.unlocksLabel,
      });
      openLessonPage(nextMod.id, nextMod.pages[0].id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (mod.number === liveModules.length) {
      setActivePage('certification');
    }
    return true;
  };

  const markNonQuizPageCompleteAndContinue = async (
    moduleId: string,
    pageId: string
  ): Promise<boolean> => {
    const mod = liveModules.find((m) => m.id === moduleId);
    if (!mod) return false;

    const next = commitStateLocally((prev) => {
      const nextCompleted = prev.completedPageIds.includes(pageId)
        ? prev.completedPageIds
        : [...prev.completedPageIds, pageId];
      const draft: LearnerState = {
        ...prev,
        completedPageIds: nextCompleted,
      };
      const m = computeTraineeProgressMetrics(draft, liveModules);
      draft.trainerUnlockedUpToModule = Math.max(
        prev.trainerUnlockedUpToModule || 1,
        m.highestUnlockedModule
      );
      return draft;
    });

    const saveRes = await persistTraineeStateDetailed(next, `complete-page:${pageId}`);
    if (!saveRes.ok && !saveRes.queuedOffline) {
      return false;
    }

    const idx = mod.pages.findIndex((p) => p.id === pageId);
    if (idx < mod.pages.length - 1) {
      openLessonPage(mod.id, mod.pages[idx + 1].id);
    } else {
      const nextMod = liveModules.find((m) => m.number === mod.number + 1);
      if (nextMod && (!isStrictLockedView || isModuleCompleted(mod))) {
        setUnlockBanner({
          moduleNumber: nextMod.number,
          title: nextMod.title,
          unlocksLabel: mod.unlocksLabel,
        });
        openLessonPage(nextMod.id, nextMod.pages[0].id);
      } else if (mod.number === liveModules.length) {
        setActivePage('certification');
      }
    }
    return true;
  };

  // Day 15 Certification Written non-repeating draw
  const ensureCertWrittenDraw = useCallback(() => {
    const bank = liveQuestionBanks['cert-written'] || [];
    const existing = latestStateRef.current.lessonProgress['cert-written'];
    const expectedSize = Math.min(10, bank.length);
    const bankIds = new Set(bank.map((q) => q.id));
    if (
      existing?.activeDraw &&
      existing.activeDraw.questions.length === expectedSize &&
      existing.activeDraw.questions.every((s) => bankIds.has(s.questionId))
    ) {
      return existing.activeDraw;
    }
    const { progress, draw } = prepareNextAttemptDraw(
      'cert-written',
      bank,
      existing ? { ...existing, activeDraw: null } : undefined
    );
    const next = commitStateLocally((prev) => ({
      ...prev,
      lessonProgress: {
        ...prev.lessonProgress,
        'cert-written': progress,
      },
    }));
    void persistTraineeStateNow(next, 'draw-cert-written');
    return draw;
  }, [liveQuestionBanks, commitStateLocally, persistTraineeStateNow]);

  const submitCertWrittenAttempt = (selectedIndices: number[]) => {
    const bank = liveQuestionBanks['cert-written'] || [];
    let prog = latestStateRef.current.lessonProgress['cert-written'];
    if (!prog?.activeDraw) {
      prog = prepareNextAttemptDraw('cert-written', bank, prog).progress;
    }
    const { attempt, updatedProgress, policyPct, paymentPct } = gradeLessonAttempt(
      'cert-written',
      prog,
      selectedIndices,
      80
    );
    const next = commitStateLocally((prev) => ({
      ...prev,
      lessonProgress: {
        ...prev.lessonProgress,
        'cert-written': updatedProgress,
      },
      quizAttempts: {
        ...prev.quizAttempts,
        'cert-written': attempt,
      },
    }));
    void persistTraineeStateNow(next, 'submit-cert-written');
    return { attempt, policyPct, paymentPct };
  };

  const resetCertWrittenDrawForRetake = () => {
    const bank = liveQuestionBanks['cert-written'] || [];
    const next = commitStateLocally((prev) => {
      const existing = prev.lessonProgress['cert-written'];
      const { progress } = prepareNextAttemptDraw(
        'cert-written',
        bank,
        existing ? { ...existing, activeDraw: null } : undefined
      );
      return {
        ...prev,
        lessonProgress: {
          ...prev.lessonProgress,
          'cert-written': progress,
        },
      };
    });
    void persistTraineeStateNow(next, 'retake-cert-written');
  };

  // Live CMS Mutations (Course, Question Banks, Videos)
  const mutateAdminState = (updater: (prev: AdminSharedState) => AdminSharedState) => {
    adminDirtyRef.current = true;
    setAdminState(updater);
  };

  const saveCmsModules = (modules: CourseModule[]) => {
    mutateAdminState((prev) => ({
      ...prev,
      cmsModules: deepClone(modules),
    }));
  };

  const resetCmsPageToDefault = (moduleId: string, pageId: string) => {
    const seedMod = COURSE_MODULES.find((m) => m.id === moduleId);
    const seedPage = seedMod?.pages.find((p) => p.id === pageId);
    if (!seedPage) return;

    mutateAdminState((prev) => {
      const current = deepClone(resolveLiveModules(prev.cmsModules));
      const targetMod = current.find((m) => m.id === moduleId);
      if (!targetMod) return prev;
      const pageIdx = targetMod.pages.findIndex((p) => p.id === pageId);
      if (pageIdx >= 0) {
        targetMod.pages[pageIdx] = deepClone(seedPage);
      }
      const nextVideoOverrides = { ...(prev.videoOverrides || {}) };
      seedPage.videoIds?.forEach((vid) => {
        delete nextVideoOverrides[vid];
      });
      return {
        ...prev,
        cmsModules: current,
        videoOverrides: nextVideoOverrides,
      };
    });
  };

  const resetAllCmsModulesToDefault = () => {
    mutateAdminState((prev) => ({
      ...prev,
      cmsModules: undefined,
      videoOverrides: undefined,
    }));
  };

  const setQuestionBankForLesson = (bankId: string, questions: BankQuestion[]) => {
    mutateAdminState((prev) => ({
      ...prev,
      questionBankOverrides: {
        ...(prev.questionBankOverrides || {}),
        [bankId]: deepClone(questions),
      },
    }));
  };

  const upsertQuestionInBank = (bankId: string, question: BankQuestion) => {
    mutateAdminState((prev) => {
      const currentMap = resolveLiveQuestionBanks(prev.questionBankOverrides);
      const existingList = [...(currentMap[bankId] || [])];
      const idx = existingList.findIndex((q) => q.id === question.id);
      if (idx >= 0) existingList[idx] = deepClone(question);
      else existingList.push(deepClone(question));
      return {
        ...prev,
        questionBankOverrides: {
          ...(prev.questionBankOverrides || {}),
          [bankId]: existingList,
        },
      };
    });
  };

  const deleteQuestionFromBank = (bankId: string, questionId: string) => {
    mutateAdminState((prev) => {
      const currentMap = resolveLiveQuestionBanks(prev.questionBankOverrides);
      const existingList = (currentMap[bankId] || []).filter((q) => q.id !== questionId);
      return {
        ...prev,
        questionBankOverrides: {
          ...(prev.questionBankOverrides || {}),
          [bankId]: existingList,
        },
      };
    });
  };

  const resetQuestionBankToDefault = (bankId: string) => {
    mutateAdminState((prev) => {
      const next = { ...(prev.questionBankOverrides || {}) };
      delete next[bankId];
      return {
        ...prev,
        questionBankOverrides: next,
      };
    });
  };

  const upsertVideoResource = (video: VideoResource) => {
    mutateAdminState((prev) => ({
      ...prev,
      videoOverrides: {
        ...(prev.videoOverrides || {}),
        [video.id]: deepClone(video),
      },
      privateVideoUrls:
        video.kind === 'internal'
          ? { ...prev.privateVideoUrls, [video.id]: video.privateUrl || '' }
          : prev.privateVideoUrls,
    }));
  };

  const createManagedUser = async (input: Omit<ManagedUser, 'createdAt'>) => {
    const res = await storageService.createUserRemote(input);
    if (!res.ok) return res;
    await refreshAllTraineeStates();
    return res;
  };

  const updateManagedUser = async (
    originalEmail: string,
    patch: Partial<
      Pick<ManagedUser, 'fullName' | 'role' | 'status' | 'cohortNote' | 'lastActiveAt'>
    >
  ) => {
    const res = await storageService.updateUserRemote(originalEmail, patch);
    if (!res.ok) return res;

    const cleanEmail = normalizeEmail(originalEmail);
    const targetUser = res.users.find((u) => u.email === cleanEmail);
    if (targetUser?.role === 'trainee') {
      const existingState =
        allTraineeStates[cleanEmail] || storageService.loadUserState(cleanEmail);
      if (targetUser.fullName && existingState.traineeName !== targetUser.fullName) {
        existingState.traineeName = targetUser.fullName;
        await storageService.saveUserStateRemote(cleanEmail, existingState);
      }
    }
    await refreshAllTraineeStates();
    return res;
  };

  const deleteManagedUser = async (targetEmail: string) => {
    const res = await storageService.deleteUserRemote(targetEmail, session?.email);
    if (!res.ok) return res;
    await refreshAllTraineeStates();
    return res;
  };

  // Trainer mutations on isolated trainee accounts (guzogo_academy:user:<email> + Supabase)
  const mutateTrainee = useCallback(
    (email: string, updater: (prev: LearnerState) => LearnerState) => {
      const clean = normalizeEmail(email);
      setAllTraineeStates((prevMap) => {
        const current = prevMap[clean] || storageService.loadUserState(clean);
        const next = updater(current);
        void storageService.saveUserStateRemote(clean, next).then((res) => {
          if (!res.ok && res.error) {
            setCohortSyncError(`Failed to save trainee update to Supabase: ${res.error}`);
          } else {
            setCohortSyncError(null);
            setLastSyncedAt(res.lastActiveAt || new Date().toISOString());
          }
        });
        return { ...prevMap, [clean]: next };
      });
    },
    []
  );

  const updateTraineePlatformStatus = (
    email: string,
    platformId: PlatformId,
    status: AccountProvisionStatus
  ) =>
    mutateTrainee(email, (prev) => ({
      ...prev,
      platformAccounts: {
        ...prev.platformAccounts,
        [platformId]: { ...prev.platformAccounts[platformId], status },
      },
    }));

  const updateTraineePlatformVerified = (
    email: string,
    platformId: PlatformId,
    verified: boolean
  ) =>
    mutateTrainee(email, (prev) => ({
      ...prev,
      platformAccounts: {
        ...prev.platformAccounts,
        [platformId]: {
          ...prev.platformAccounts[platformId],
          trainerVerified: verified,
        },
      },
    }));

  const updateTraineePlatformLoginEmail = (
    email: string,
    platformId: PlatformId,
    loginEmail: string
  ) =>
    mutateTrainee(email, (prev) => ({
      ...prev,
      platformAccounts: {
        ...prev.platformAccounts,
        [platformId]: {
          ...prev.platformAccounts[platformId],
          loginEmail,
        },
      },
    }));

  const toggleTraineeShadowingApproval = (email: string, id: string) =>
    mutateTrainee(email, (prev) => ({
      ...prev,
      shadowingLogs: prev.shadowingLogs.map((l) =>
        l.id === id ? { ...l, approved: !l.approved } : l
      ),
    }));

  const setTraineeReverseShadowingApproved = (email: string, val: boolean) =>
    mutateTrainee(email, (prev) => ({
      ...prev,
      reverseShadowingTrainerApproved: val,
    }));

  const updateTraineeRolePlayRubric = (email: string, rubric: RolePlayRubricScore) =>
    mutateTrainee(email, (prev) => ({
      ...prev,
      rolePlayRubric: rubric,
    }));

  const setTraineeUnlockedUpToModule = (email: string, moduleNumber: number) =>
    mutateTrainee(email, (prev) => ({
      ...prev,
      trainerUnlockedUpToModule: Math.max(1, Math.min(9, moduleNumber)),
    }));

  const resetTraineeLessonBank = (email: string, lessonId: string) =>
    mutateTrainee(email, (prev) => {
      const nextProg: Record<string, LessonProgress> = { ...prev.lessonProgress };
      const existing = nextProg[lessonId];
      if (existing) {
        nextProg[lessonId] = {
          ...existing,
          usedQuestionIds: [],
          currentRound: 1,
          activeDraw: null,
        };
      }
      return {
        ...prev,
        lessonProgress: nextProg,
      };
    });

  const resetTraineeAccount = async (email: string) => {
    const res = await storageService.resetUserStateRemote(email, liveModules);
    if (!res.ok) {
      setCohortSyncError(res.message);
      return res;
    }
    const clean = normalizeEmail(email);
    setCohortSyncError(null);
    setLastSyncedAt(new Date().toISOString());
    setAllTraineeStates((prev) => ({ ...prev, [clean]: res.state }));
    return res;
  };

  const fetchTraineeHistory = async (email: string) => {
    return storageService.fetchTraineeHistoryRemote(email);
  };

  const restoreTraineeSnapshot = async (
    email: string,
    snapshotJson: Partial<LearnerState>,
    reason: string
  ) => {
    const res = await storageService.restoreTraineeSnapshotRemote(
      email,
      snapshotJson,
      reason,
      liveModules
    );
    if (!res.ok) {
      setCohortSyncError(res.message);
      return res;
    }
    const clean = normalizeEmail(email);
    setCohortSyncError(null);
    setLastSyncedAt(new Date().toISOString());
    setAllTraineeStates((prev) => ({ ...prev, [clean]: res.state }));
    return res;
  };

  const applyTrainerManualRecovery = async (
    email: string,
    targetCompletedPageIds: string[],
    reason: string
  ) => {
    const res = await storageService.applyTrainerManualRecoveryRemote(
      email,
      targetCompletedPageIds,
      reason,
      liveModules
    );
    if (!res.ok) {
      setCohortSyncError(res.message);
      return res;
    }
    const clean = normalizeEmail(email);
    setCohortSyncError(null);
    setLastSyncedAt(new Date().toISOString());
    setAllTraineeStates((prev) => ({ ...prev, [clean]: res.state }));
    return res;
  };

  const applyTrainerPositionSync = async (
    email: string,
    targetCompletedPageIds: string[],
    reason: string
  ) => {
    const res = await storageService.applyTrainerPositionSyncRemote(
      email,
      targetCompletedPageIds,
      reason,
      liveModules
    );
    if (!res.ok) {
      setCohortSyncError(res.message);
      return res;
    }
    const clean = normalizeEmail(email);
    setCohortSyncError(null);
    setLastSyncedAt(new Date().toISOString());
    setAllTraineeStates((prev) => ({ ...prev, [clean]: res.state }));
    return res;
  };

  const hydrateTrainerRecoveredEntry = async (
    emailInput: string,
    lessonId: string
  ): Promise<{ ok: boolean; message?: string }> => {
    const clean = normalizeEmail(emailInput);
    const bank = liveQuestionBanks[lessonId] || [];
    if (bank.length === 0) {
      return { ok: false, message: `No question bank found for ${lessonId}.` };
    }

    const current = allTraineeStates[clean] || storageService.loadUserState(clean);
    const existingProg = current.lessonProgress[lessonId];
    const existingUsed = [...(existingProg?.usedQuestionIds || [])];
    const sourceAttempts =
      existingProg?.attempts && existingProg.attempts.length > 0
        ? existingProg.attempts
        : current.quizAttempts?.[lessonId]
        ? [current.quizAttempts[lessonId]]
        : [];

    if (sourceAttempts.length === 0) {
      return { ok: false, message: `No attempts found for ${lessonId}.` };
    }

    let changed = false;
    const addedIds: string[] = [];
    const hydratedAttempts = sourceAttempts.map((att) => {
      const needsHydration =
        isTrainerRecoveredAttempt(att) &&
        !(att.answers?.length) &&
        !(att.questions?.length);
      if (!needsHydration) return att;
      changed = true;
      const { hydratedAttempt, addedQuestionIds } = hydrateTrainerRecoveredAttempt(
        att,
        bank,
        [...existingUsed, ...addedIds]
      );
      addedIds.push(...addedQuestionIds);
      return hydratedAttempt;
    });

    if (!changed) {
      return { ok: true, message: 'Entry already has question details.' };
    }

    const nextQuizAttempts = { ...(current.quizAttempts || {}) };
    delete nextQuizAttempts[lessonId];

    const updatedState: LearnerState = {
      ...deepClone(current),
      userEmail: clean,
      lessonProgress: {
        ...current.lessonProgress,
        [lessonId]: {
          lessonId,
          usedQuestionIds: Array.from(new Set([...existingUsed, ...addedIds])),
          currentRound: existingProg?.currentRound || 1,
          activeDraw: null,
          attempts: hydratedAttempts,
          passed: true,
          bestScorePct: Math.max(existingProg?.bestScorePct || 100, 100),
        },
      },
      quizAttempts: nextQuizAttempts,
      lastMutationReason: `Trainer hydrated recovered 10/10 bank questions for ${lessonId}`,
    };

    const saveRes = await storageService.saveUserStateRemote(clean, updatedState, {
      reason: `hydrate-recovered:${lessonId}`,
      modules: liveModules,
      queueOfflineOnFailure: false,
    });
    if (!saveRes.ok || !saveRes.state) {
      return { ok: false, message: saveRes.error || 'Failed to save hydrated questions.' };
    }
    setCohortSyncError(null);
    setLastSyncedAt(new Date().toISOString());
    setAllTraineeStates((prev) => ({ ...prev, [clean]: saveRes.state! }));
    return {
      ok: true,
      message: `Hydrated 10 questions for ${lessonId} from /src/data/questions/.`,
    };
  };

  // Learner Metrics (computed strictly via shared computeTraineeProgressMetrics)
  const learnerMetrics = useMemo(
    () => computeTraineeProgressMetrics(state, liveModules),
    [state, liveModules]
  );
  const pagesPassedCount = learnerMetrics.passedCount;
  const completedModulesCount = learnerMetrics.completedModulesCount;
  const overallProgressPct = learnerMetrics.overallPct;
  const avgQuizScore = learnerMetrics.avgQuizScore ?? 0;
  const accountsReadyCount = learnerMetrics.accountsReadyCount;

  const readinessLabel = state.day15ExamResult?.passed
    ? 'Certified Specialist'
    : isCertificationUnlocked
    ? 'Ready for Day 15 Exam'
    : `Week ${currentActiveTarget.module.week} Onboarding`;

  return (
    <LmsContext.Provider
      value={{
        session,
        requestOtp,
        verifyOtp,
        signOut,
        role,
        adminTab,
        setAdminTab,
        isTrainerPreviewMode,
        enterTrainerPreview,
        exitTrainerPreviewToAdmin,
        isStrictLockedView,
        activePage,
        setActivePage,
        blockedRouteReason,
        state,
        isHydrated,
        isSavingProgress,
        hasPendingOutbox,
        lastSavedAt,
        retryProgressSave,
        saveProgressNow,
        setTraineeName: (traineeName) => {
          const next = commitStateLocally((prev) => ({ ...prev, traineeName }));
          void persistTraineeStateNow(next, 'update-name');
        },
        openLessonPage,
        openResultsPage,
        openCurrentActiveStep,
        confirmPageCompletedToggle,
        ensureActiveQuizDraw,
        submitPageQuizAttempt,
        retakePageQuiz,
        advanceFromResults,
        markNonQuizPageCompleteAndContinue,
        ensureCertWrittenDraw,
        submitCertWrittenAttempt,
        resetCertWrittenDrawForRetake,
        toggleVideoWatched: (videoId, watched) => {
          const next = commitStateLocally((prev) => {
            const exists = prev.watchedVideoIds.includes(videoId);
            const nextWatched = watched === undefined ? !exists : watched;
            return {
              ...prev,
              watchedVideoIds: nextWatched
                ? exists
                  ? prev.watchedVideoIds
                  : [...prev.watchedVideoIds, videoId]
                : prev.watchedVideoIds.filter((id) => id !== videoId),
            };
          });
          void persistTraineeStateNow(next, `watch-video:${videoId}`);
        },
        togglePlatformSetupCheck: (platformId, key) => {
          const next = commitStateLocally((prev) => ({
            ...prev,
            platformAccounts: {
              ...prev.platformAccounts,
              [platformId]: {
                ...prev.platformAccounts[platformId],
                setupChecks: {
                  ...prev.platformAccounts[platformId].setupChecks,
                  [key]: !prev.platformAccounts[platformId].setupChecks[key],
                },
              },
            },
          }));
          void persistTraineeStateNow(next, `platform-setup:${platformId}`);
        },
        togglePlatformPracticalCheck: (platformId, key) => {
          const next = commitStateLocally((prev) => ({
            ...prev,
            platformAccounts: {
              ...prev.platformAccounts,
              [platformId]: {
                ...prev.platformAccounts[platformId],
                practicalChecks: {
                  ...prev.platformAccounts[platformId].practicalChecks,
                  [key]: !prev.platformAccounts[platformId].practicalChecks[key],
                },
              },
            },
          }));
          void persistTraineeStateNow(next, `platform-task:${platformId}`);
        },
        addShadowingLog: (entry) => {
          const next = commitStateLocally((prev) => ({
            ...prev,
            shadowingLogs: [{ ...entry, id: `sh-${Date.now()}` }, ...prev.shadowingLogs],
          }));
          void persistTraineeStateNow(next, 'add-shadowing-log');
        },
        toggleReverseShadowingCheck: (key) => {
          const next = commitStateLocally((prev) => ({
            ...prev,
            reverseShadowingChecks: {
              ...prev.reverseShadowingChecks,
              [key]: !prev.reverseShadowingChecks[key],
            },
          }));
          void persistTraineeStateNow(next, `reverse-shadowing:${key}`);
        },
        saveDay15ExamResult: (result) => {
          const next = commitStateLocally((prev) => ({ ...prev, day15ExamResult: result }));
          void persistTraineeStateNow(next, 'save-day15-exam');
        },
        syncStatus,
        cohortSyncError,
        progressSaveError,
        dismissProgressSaveError: () => setProgressSaveError(null),
        lastSyncedAt,
        isRefreshingCohort,
        users,
        createManagedUser,
        updateManagedUser,
        deleteManagedUser,
        allTraineeStates,
        refreshAllTraineeStates,
        loadSingleTraineeForInspect,
        updateTraineePlatformStatus,
        updateTraineePlatformVerified,
        updateTraineePlatformLoginEmail,
        toggleTraineeShadowingApproval,
        setTraineeReverseShadowingApproved,
        updateTraineeRolePlayRubric,
        setTraineeUnlockedUpToModule,
        resetTraineeLessonBank,
        resetTraineeAccount,
        fetchTraineeHistory,
        restoreTraineeSnapshot,
        applyTrainerManualRecovery,
        applyTrainerPositionSync,
        hydrateTrainerRecoveredEntry,
        privateVideoUrls: adminState.privateVideoUrls,
        setPrivateVideoUrl: (videoId, url) =>
          mutateAdminState((prev) => ({
            ...prev,
            privateVideoUrls: { ...prev.privateVideoUrls, [videoId]: url },
          })),
        platformUrlOverrides: adminState.platformUrlOverrides,
        setPlatformUrlOverride: (platformId, url) =>
          mutateAdminState((prev) => ({
            ...prev,
            platformUrlOverrides: { ...prev.platformUrlOverrides, [platformId]: url },
          })),
        imageUrlOverrides: adminState.imageUrlOverrides,
        setImageUrlOverride: (key, url) =>
          mutateAdminState((prev) => ({
            ...prev,
            imageUrlOverrides: { ...prev.imageUrlOverrides, [key]: url },
          })),
        liveModules,
        liveQuestionBanks,
        liveVideos,
        hasCmsCourseOverrides: Boolean(adminState.cmsModules?.length),
        saveCmsModules,
        resetCmsPageToDefault,
        resetAllCmsModulesToDefault,
        upsertQuestionInBank,
        deleteQuestionFromBank,
        resetQuestionBankToDefault,
        upsertVideoResource,
        setQuestionBankForLesson,
        unlockBanner,
        dismissUnlockBanner: () => setUnlockBanner(null),
        isModuleUnlocked,
        isModuleCompleted,
        isPageUnlocked,
        isPagePassed,
        isPlatformUnlocked,
        isCertificationUnlocked,
        currentActiveTarget,
        metrics: {
          overallProgressPct,
          currentModuleNumber: Math.min(9, highestUnlockedModule),
          completedModulesCount,
          totalModulesCount: liveModules.length,
          pagesPassedCount,
          totalPagesCount,
          avgQuizScore,
          accountsReadyCount,
          readinessLabel,
        },
      }}
    >
      {children}
    </LmsContext.Provider>
  );
};

export function useLms() {
  const ctx = useContext(LmsContext);
  if (!ctx) throw new Error('useLms must be used inside LmsProvider');
  return ctx;
}
