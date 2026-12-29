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
  prepareNextAttemptDraw,
} from '../services/quizEngine';
import { computeTraineeProgressMetrics } from '../services/progressMetrics';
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
  ) => void;
  retakePageQuiz: (moduleId: string, pageId: string) => void;
  advanceFromResults: (moduleId: string, pageId: string) => void;
  markNonQuizPageCompleteAndContinue: (moduleId: string, pageId: string) => void;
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
  const hydratedTraineeEmailRef = useRef<string | null>(null);
  const activeAuthEpochRef = useRef(0);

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
      const res = await storageService.loadTraineeRowForTrainerRemote(clean, meta);
      setAllTraineeStates((prev) => ({
        ...prev,
        [clean]: res.state,
      }));
      setLastSyncedAt(new Date().toISOString());
      if (!res.ok && res.error) {
        setCohortSyncError(`Failed to load ${clean} from Supabase: ${res.error}`);
      }
    },
    [users]
  );

  // Hydrate sync status, directory, CMS overrides & remote session/progress on boot
  useEffect(() => {
    let active = true;
    const bootEpoch = activeAuthEpochRef.current;
    (async () => {
      const status = await storageService.checkSyncStatus();
      if (!active || bootEpoch !== activeAuthEpochRef.current) return;
      setSyncStatus(status);

      const remoteAdmin = await storageService.loadAdminStateRemote();
      if (!active || bootEpoch !== activeAuthEpochRef.current) return;
      hydratedAdminRef.current = true;
      setAdminState(remoteAdmin);

      const verified = await authService.verifySessionRemote();
      if (!active || bootEpoch !== activeAuthEpochRef.current) return;
      setSession(verified);

      if (verified?.role === 'trainee') {
        const cleanEmail = normalizeEmail(verified.email);
        const remoteRes = await storageService.loadUserStateRemote(cleanEmail);
        if (!active || bootEpoch !== activeAuthEpochRef.current) return;
        hydratedTraineeEmailRef.current = cleanEmail;
        setState(remoteRes.state);
        if (!remoteRes.ok && remoteRes.error) {
          setProgressSaveError(`Unable to load remote progress: ${remoteRes.error}`);
        }
      } else if (verified?.role === 'trainer') {
        hydratedTraineeEmailRef.current = null;
        await refreshAllTraineeStates();
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshAllTraineeStates]);

  // Realtime subscription for Trainer View (filtered by changed user_email on trainee_progress / users)
  useEffect(() => {
    if (session?.role !== 'trainer') return;
    const unsubscribe = storageService.subscribeToCohortRealtime(
      (changedEmail) => {
        if (changedEmail) {
          void loadSingleTraineeForInspect(changedEmail);
        } else {
          void refreshAllTraineeStates();
        }
      },
      () => {
        void refreshAllTraineeStates();
      }
    );
    return () => {
      unsubscribe();
    };
  }, [session?.role, loadSingleTraineeForInspect, refreshAllTraineeStates]);

  // Persist ONLY real trainee state when active session email strictly matches state.userEmail
  useEffect(() => {
    if (session?.role === 'trainee') {
      const sessionEmail = normalizeEmail(session.email);
      const stateEmail = normalizeEmail(state.userEmail);
      if (
        hydratedTraineeEmailRef.current === sessionEmail &&
        stateEmail === sessionEmail
      ) {
        void storageService.saveUserStateRemote(sessionEmail, state).then((res) => {
          if (!res.ok && res.error) {
            setProgressSaveError(`Failed to sync progress to cloud: ${res.error}`);
          } else {
            setProgressSaveError(null);
          }
        });
        setAllTraineeStates((prev) => ({
          ...prev,
          [sessionEmail]: state,
        }));
      }
    }
  }, [session, state]);

  useEffect(() => {
    if (hydratedAdminRef.current) {
      void storageService.saveAdminStateRemote(adminState);
    } else {
      storageService.saveAdminState(adminState);
    }
  }, [adminState]);

  const isPagePassed = useCallback(
    (moduleId: string, pageId: string): boolean => {
      const mod = liveModules.find((m) => m.id === moduleId);
      const page = mod?.pages.find((p) => p.id === pageId);
      if (!page) return false;

      if (page.quiz) {
        const prog = state.lessonProgress[pageId];
        const legacyAttempt = state.quizAttempts[pageId];
        const passedQuiz = prog ? prog.passed : Boolean(legacyAttempt?.passed);
        if (!passedQuiz) return false;
        const signOffId = page.quiz.requireTrainerPlatformSignOff;
        if (signOffId && !state.platformAccounts[signOffId].trainerVerified) {
          return false;
        }
        return state.completedPageIds.includes(pageId);
      }

      if (page.showFinalExamEntry) {
        return state.day15ExamResult?.passed === true;
      }

      return state.completedPageIds.includes(pageId);
    },
    [
      liveModules,
      state.lessonProgress,
      state.quizAttempts,
      state.platformAccounts,
      state.completedPageIds,
      state.day15ExamResult,
    ]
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
          setActivePageState(currentSession.role === 'trainer' ? 'admin' : 'dashboard');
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
          setActivePageState(currentSession.role === 'trainer' ? 'admin' : 'dashboard');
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
      }
    },
    [liveModules, isModuleUnlocked, isPageUnlocked, isPagePassed, syncUrl]
  );

  useEffect(() => {
    applyPathRouting(window.location.pathname, session);
    const onPop = () => applyPathRouting(window.location.pathname, session);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [applyPathRouting, session]);

  const requestOtp = async (emailInput: string): Promise<OtpRequestResult> => {
    return authService.requestOtp(emailInput);
  };

  const verifyOtp = async (
    emailInput: string,
    codeInput: string
  ): Promise<OtpVerifyResult> => {
    const res = await authService.verifyOtp(emailInput, codeInput);
    if (!res.ok) return res;

    // Immediately clear any prior user's in-memory progress & advance auth epoch before switching
    activeAuthEpochRef.current += 1;
    const opEpoch = activeAuthEpochRef.current;
    const nextEmail = normalizeEmail(res.session.email);
    hydratedTraineeEmailRef.current = null;
    setState(
      res.session.role === 'trainee'
        ? createDefaultLearnerState(nextEmail)
        : createDefaultLearnerState('trainer-preview@guzogo.com')
    );
    setAllTraineeStates({});
    setSession(res.session);
    setBlockedRouteReason(null);
    setUnlockBanner(null);
    setProgressSaveError(null);
    setCohortSyncError(null);

    const remoteAdmin = await storageService.loadAdminStateRemote();
    if (opEpoch !== activeAuthEpochRef.current) return res;
    hydratedAdminRef.current = true;
    setAdminState(remoteAdmin);

    if (res.session.role === 'trainee') {
      const loadedRes = await storageService.loadUserStateRemote(nextEmail);
      if (opEpoch !== activeAuthEpochRef.current) return res;
      hydratedTraineeEmailRef.current = nextEmail;
      setState(loadedRes.state);
      if (!loadedRes.ok && loadedRes.error) {
        setProgressSaveError(`Unable to load remote progress: ${loadedRes.error}`);
      } else {
        setProgressSaveError(null);
      }
      setActivePageState('dashboard');
      syncUrl('/dashboard');
    } else {
      hydratedTraineeEmailRef.current = null;
      await refreshAllTraineeStates();
      if (opEpoch !== activeAuthEpochRef.current) return res;
      setState(createDefaultLearnerState('trainer-preview@guzogo.com'));
      setAdminTabState('overview');
      setActivePageState('admin');
      syncUrl('/admin');
    }

    return res;
  };

  const signOut = () => {
    activeAuthEpochRef.current += 1;
    hydratedTraineeEmailRef.current = null;
    authService.signOut();
    setSession(null);
    setState(createDefaultLearnerState(''));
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
    setState((prev) => ({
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
    setState((prev) => ({ ...prev, activeModuleId: moduleId, activePageId: pageId }));
    setActivePageState('results');
    syncUrl(`/modules/${mod.id}/lessons/${pageId}/results`);
  };

  const openCurrentActiveStep = () => {
    setBlockedRouteReason(null);
    setState((prev) => ({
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
      const existing = state.lessonProgress[pageId];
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
      setState((prev) => ({
        ...prev,
        lessonProgress: {
          ...prev.lessonProgress,
          [pageId]: progress,
        },
      }));
      return draw.questions;
    },
    [state.lessonProgress, liveQuestionBanks]
  );

  const confirmPageCompletedToggle = (pageId: string) => {
    const bank = liveQuestionBanks[pageId];
    setState((prev) => {
      const confirmed = prev.confirmedCompletionPages.includes(pageId)
        ? prev.confirmedCompletionPages
        : [...prev.confirmedCompletionPages, pageId];

      if (!bank || bank.length === 0) {
        return { ...prev, confirmedCompletionPages: confirmed };
      }

      const existing = prev.lessonProgress[pageId];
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
  };

  const submitPageQuizAttempt = (
    moduleId: string,
    pageId: string,
    selectedIndices: number[]
  ) => {
    const mod = liveModules.find((m) => m.id === moduleId);
    const page = mod?.pages.find((p) => p.id === pageId);
    const bank = liveQuestionBanks[pageId];
    if (!mod || !page?.quiz || !bank || bank.length === 0) return;

    setState((prev) => {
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

      return {
        ...prev,
        completedPageIds: nextCompleted,
        lessonProgress: {
          ...prev.lessonProgress,
          [pageId]: updatedProgress,
        },
        quizAttempts: { ...prev.quizAttempts, [pageId]: attempt },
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
    });

    setActivePageState('results');
    syncUrl(`/modules/${mod.id}/lessons/${pageId}/results`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const retakePageQuiz = (moduleId: string, pageId: string) => {
    const bank = liveQuestionBanks[pageId];
    setState((prev) => {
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
    openLessonPage(moduleId, pageId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const advanceFromResults = (moduleId: string, pageId: string) => {
    const mod = liveModules.find((m) => m.id === moduleId);
    if (!mod) return;
    const idx = mod.pages.findIndex((p) => p.id === pageId);
    const nextPage = idx >= 0 && idx < mod.pages.length - 1 ? mod.pages[idx + 1] : null;

    if (nextPage) {
      openLessonPage(mod.id, nextPage.id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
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
  };

  const markNonQuizPageCompleteAndContinue = (moduleId: string, pageId: string) => {
    const mod = liveModules.find((m) => m.id === moduleId);
    if (!mod) return;

    setState((prev) => ({
      ...prev,
      completedPageIds: prev.completedPageIds.includes(pageId)
        ? prev.completedPageIds
        : [...prev.completedPageIds, pageId],
    }));

    const idx = mod.pages.findIndex((p) => p.id === pageId);
    if (idx < mod.pages.length - 1) {
      openLessonPage(mod.id, mod.pages[idx + 1].id);
    } else if (mod.number === liveModules.length) {
      setActivePage('certification');
    }
  };

  // Day 15 Certification Written non-repeating draw
  const ensureCertWrittenDraw = useCallback(() => {
    const bank = liveQuestionBanks['cert-written'] || [];
    const existing = state.lessonProgress['cert-written'];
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
    setState((prev) => ({
      ...prev,
      lessonProgress: {
        ...prev.lessonProgress,
        'cert-written': progress,
      },
    }));
    return draw;
  }, [state.lessonProgress, liveQuestionBanks]);

  const submitCertWrittenAttempt = (selectedIndices: number[]) => {
    const bank = liveQuestionBanks['cert-written'] || [];
    let prog = state.lessonProgress['cert-written'];
    if (!prog?.activeDraw) {
      prog = prepareNextAttemptDraw('cert-written', bank, prog).progress;
    }
    const { attempt, updatedProgress, policyPct, paymentPct } = gradeLessonAttempt(
      'cert-written',
      prog,
      selectedIndices,
      80
    );
    setState((prev) => ({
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
    return { attempt, policyPct, paymentPct };
  };

  const resetCertWrittenDrawForRetake = () => {
    const bank = liveQuestionBanks['cert-written'] || [];
    setState((prev) => {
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
  };

  // Live CMS Mutations (Course, Question Banks, Videos)
  const saveCmsModules = (modules: CourseModule[]) => {
    setAdminState((prev) => ({
      ...prev,
      cmsModules: deepClone(modules),
    }));
  };

  const resetCmsPageToDefault = (moduleId: string, pageId: string) => {
    const seedMod = COURSE_MODULES.find((m) => m.id === moduleId);
    const seedPage = seedMod?.pages.find((p) => p.id === pageId);
    if (!seedPage) return;

    setAdminState((prev) => {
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
    setAdminState((prev) => ({
      ...prev,
      cmsModules: undefined,
      videoOverrides: undefined,
    }));
  };

  const setQuestionBankForLesson = (bankId: string, questions: BankQuestion[]) => {
    setAdminState((prev) => ({
      ...prev,
      questionBankOverrides: {
        ...(prev.questionBankOverrides || {}),
        [bankId]: deepClone(questions),
      },
    }));
  };

  const upsertQuestionInBank = (bankId: string, question: BankQuestion) => {
    setAdminState((prev) => {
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
    setAdminState((prev) => {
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
    setAdminState((prev) => {
      const next = { ...(prev.questionBankOverrides || {}) };
      delete next[bankId];
      return {
        ...prev,
        questionBankOverrides: next,
      };
    });
  };

  const upsertVideoResource = (video: VideoResource) => {
    setAdminState((prev) => ({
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
    const res = await storageService.resetUserStateRemote(email);
    if (!res.ok) {
      setCohortSyncError(res.message);
      return res;
    }
    const clean = normalizeEmail(email);
    setCohortSyncError(null);
    setLastSyncedAt(res.state.lastActiveAt || new Date().toISOString());
    setAllTraineeStates((prev) => ({ ...prev, [clean]: res.state }));
    return res;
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
        setTraineeName: (traineeName) => setState((prev) => ({ ...prev, traineeName })),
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
        toggleVideoWatched: (videoId, watched) =>
          setState((prev) => {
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
          }),
        togglePlatformSetupCheck: (platformId, key) =>
          setState((prev) => ({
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
          })),
        togglePlatformPracticalCheck: (platformId, key) =>
          setState((prev) => ({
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
          })),
        addShadowingLog: (entry) =>
          setState((prev) => ({
            ...prev,
            shadowingLogs: [{ ...entry, id: `sh-${Date.now()}` }, ...prev.shadowingLogs],
          })),
        toggleReverseShadowingCheck: (key) =>
          setState((prev) => ({
            ...prev,
            reverseShadowingChecks: {
              ...prev.reverseShadowingChecks,
              [key]: !prev.reverseShadowingChecks[key],
            },
          })),
        saveDay15ExamResult: (result) =>
          setState((prev) => ({ ...prev, day15ExamResult: result })),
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
        privateVideoUrls: adminState.privateVideoUrls,
        setPrivateVideoUrl: (videoId, url) =>
          setAdminState((prev) => ({
            ...prev,
            privateVideoUrls: { ...prev.privateVideoUrls, [videoId]: url },
          })),
        platformUrlOverrides: adminState.platformUrlOverrides,
        setPlatformUrlOverride: (platformId, url) =>
          setAdminState((prev) => ({
            ...prev,
            platformUrlOverrides: { ...prev.platformUrlOverrides, [platformId]: url },
          })),
        imageUrlOverrides: adminState.imageUrlOverrides,
        setImageUrlOverride: (key, url) =>
          setAdminState((prev) => ({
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
