export type UserRole = 'trainee' | 'trainer';

export type UserStatus = 'Active' | 'Inactive';

export type AdminRouteTab =
  | 'overview'
  | 'course'
  | 'students'
  | 'users'
  | 'questions'
  | 'certifications';

export type LessonType = 'Concept' | 'Video' | 'Reference' | 'Platform Lab' | 'Gate Quiz';

export type WeekNumber = 1 | 2 | 3;

export type PlatformId = 'call-center' | 'partner-portal' | 'amadeus';

export type AccountProvisionStatus =
  | 'Pending Admin Setup'
  | 'Account Created'
  | 'Verified';

export type QuestionSource = 'reading' | 'video';

export type QuestionDifficulty = 'recall' | 'comprehension' | 'scenario';

export type QuestionCategory =
  | 'general'
  | 'cancellation-policy'
  | 'payment-verification'
  | 'gds'
  | 'cx';

export interface ManagedUser {
  email: string;
  fullName: string;
  role: UserRole;
  status: UserStatus;
  cohortNote?: string;
  createdAt: string;
  lastActiveAt?: string;
}

export interface AuthSession {
  email: string;
  role: UserRole;
  displayName: string;
  cohort: string;
  signedInAt: string;
}

export type OtpRequestResult =
  | { ok: true; email: string; detectedRole: UserRole; fullName: string }
  | { ok: false; message: string };

export type OtpVerifyResult =
  | { ok: true; session: AuthSession }
  | { ok: false; message: string };

export interface VideoChapter {
  time: string;
  label: string;
}

export interface VideoResource {
  id: string;
  kind: 'youtube' | 'internal';
  youtubeId?: string;
  privateUrl?: string;
  title: string;
  creator: string;
  duration: string;
  takeaways: string[];
  chapters?: VideoChapter[];
}

export interface IconCardItem {
  iconName: string;
  imageKey?: string;
  code?: string;
  title: string;
  subtitle?: string;
  details: string[];
  warning?: string;
}

export interface ComparisonTable {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface FlashcardItem {
  id: string;
  code: string;
  front: string;
  back: string;
  guzogoTip: string;
}

export interface CalloutBox {
  type: 'tip' | 'warning' | 'policy';
  title: string;
  body: string;
}

export interface LifecycleStepItem {
  step: number;
  iconName: string;
  title: string;
  detail: string;
}

export interface BankQuestion {
  id: string;
  stem: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  source: QuestionSource;
  timestamp?: string;
  difficulty: QuestionDifficulty;
  explanation: string;
  category?: QuestionCategory;
}

export interface QuizQuestion {
  id: string;
  category: QuestionCategory;
  source: 'Reading Material' | 'Video';
  videoTimestamp?: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface DrawnQuestionSnapshot {
  questionId: string;
  stem: string;
  shuffledOptions: [string, string, string, string];
  shuffledCorrectIndex: number;
  optionOrder: [number, number, number, number];
  source: QuestionSource;
  timestamp?: string;
  difficulty: QuestionDifficulty;
  explanation: string;
  category: QuestionCategory;
}

export interface CompactAttemptAnswer {
  questionId: string;
  selectedOptionIndex: number;
  optionOrder?: [number, number, number, number];
  isCorrect: boolean;
}

export interface PageQuizAttempt {
  attemptId?: string;
  attemptNumber: number;
  round: number;
  lessonId?: string;
  pageId: string;
  /** Optional provenance tag (e.g. 'trainer_recovered_10_of_10') */
  source?: string;
  /** Compact attempt records stored in Supabase; questions resolved client-side from /src/data/questions/ */
  answers?: CompactAttemptAnswer[];
  /** Optional compact question ID list */
  questionIds?: string[];
  /** Legacy fallback for older full-object attempts already stored in Supabase */
  questions?: DrawnQuestionSnapshot[];
  selectedIndices: number[];
  scoreCount: number;
  totalCount: number;
  score?: number;
  pct: number;
  passed: boolean;
  requiredPct: number;
  attemptedAt: string;
  submittedAt?: string;
  missedQuestionIds: string[];
}

export interface LessonProgress {
  lessonId: string;
  usedQuestionIds: string[];
  currentRound: number;
  activeDraw: {
    attemptNumber: number;
    round: number;
    questions: DrawnQuestionSnapshot[];
  } | null;
  attempts: PageQuizAttempt[];
  passed: boolean;
  bestScorePct: number;
}

export interface RealPlatformConfig {
  id: PlatformId;
  name: string;
  shortName: string;
  requiredModule: number;
  url: string;
  description: string;
  defaultLoginHint: string;
  accountChecklist: string[];
  practicalTasksChecklist: string[];
}

export type LessonContentBlock =
  | {
      id: string;
      kind: 'section';
      headingLevel?: 'h2' | 'h3';
      heading: string;
      paragraphs: string[];
      listStyle?: 'bullet' | 'numbered';
      bullets?: string[];
    }
  | {
      id: string;
      kind: 'table';
      title: string;
      headers: string[];
      rows: string[][];
    }
  | {
      id: string;
      kind: 'callout';
      calloutType: 'tip' | 'warning' | 'policy';
      title: string;
      body: string;
    }
  | {
      id: string;
      kind: 'image';
      imageKey?: string;
      url: string;
      alt: string;
      caption?: string;
    }
  | {
      id: string;
      kind: 'video';
      videoId: string;
    };

export interface LessonPage {
  id: string;
  moduleId: string;
  pageNumber: number;
  title: string;
  type: LessonType;
  estimatedMinutes: number;
  summary: string;
  heroImageKey?: string;
  heroImageUrl?: string;
  heroImageAlt?: string;
  heroCaption?: string;
  blocks?: LessonContentBlock[];
  showHotelDepartmentsDiagram?: boolean;
  showBedSizeComparisonDiagram?: boolean;
  showCustomerJourneyIllustration?: boolean;
  showSupplierArchitectureDiagram?: boolean;
  courseBridgeText?: { nextTitle: string; nextSubtitle: string };
  sections?: {
    heading: string;
    paragraphs: string[];
    bullets?: string[];
  }[];
  iconCardsTitle?: string;
  iconCards?: IconCardItem[];
  tables?: ComparisonTable[];
  flashcards?: FlashcardItem[];
  callouts?: CalloutBox[];
  videoIds?: string[];
  lifecycleSteps?: LifecycleStepItem[];
  showDestinationsGuide?: boolean;
  showBilingualTemplates?: boolean;
  platformId?: PlatformId;
  platformMode?: 'setup' | 'tasks';
  showShadowingLog?: boolean;
  showReverseShadowing?: boolean;
  showFinalExamEntry?: boolean;
  quiz?: {
    passingScore: number;
    requireTrainerPlatformSignOff?: PlatformId;
    questions?: QuizQuestion[];
  };
}

export interface CourseModule {
  id: string;
  number: number;
  week: WeekNumber;
  daysLabel: string;
  title: string;
  subtitle: string;
  unlocksLabel: string;
  thumbnailImageKey?: string;
  thumbnailImageUrl?: string;
  pages: LessonPage[];
}

export interface DestinationCityGuide {
  id: string;
  imageKey?: string;
  city: string;
  country: string;
  airportCode: string;
  timezoneLabel: string;
  keyDistricts: string[];
  proximityNotes: string;
  peakSeasonality: string;
  preferredHotels: {
    name: string;
    district: string;
    stars: number;
    etbRangePerNight: string;
    shuttlePolicy: string;
    breakfastIncluded: boolean;
    visaLetterFriendly: boolean;
    checkInQuirk: string;
    backupHotel: string;
  }[];
}

export interface BilingualQuoteTemplate {
  id: string;
  title: string;
  context: string;
  english: string;
  amharic: string;
}

export interface ShadowingEntry {
  id: string;
  date: string;
  channel: string;
  platform: string;
  bookingRef: string;
  notes: string;
  supervisorFeedback: string;
  approved: boolean;
}

export interface RolePlayRubricScore {
  greetingAndTone: number;
  discoveryAndNeeds: number;
  policyAndSpellingReadback: number;
  platformAndPricingAccuracy: number;
  closingAndDocumentation: number;
  evaluatorNote: string;
  evaluatedBy: string;
  evaluatedAt: string;
}

export interface PlatformAccountRecord {
  status: AccountProvisionStatus;
  loginEmail: string;
  setupChecks: Record<string, boolean>;
  practicalChecks: Record<string, boolean>;
  trainerVerified: boolean;
}

export interface TraineeRecord {
  id: string;
  name: string;
  cohort: string;
  currentModule: number;
  completedModules: number;
  avgQuizScore: number;
  accountsReady: number;
  shadowingApproved: boolean;
  day15Status: 'In Progress' | 'Remediation' | 'Certified';
  day15Score?: number;
}

export interface AdminSharedState {
  platformUrlOverrides: Record<PlatformId, string>;
  privateVideoUrls: Record<string, string>;
  imageUrlOverrides: Record<string, string>;
  cmsModules?: CourseModule[];
  questionBankOverrides?: Record<string, BankQuestion[]>;
  videoOverrides?: Record<string, VideoResource>;
}

export interface LearnerState {
  userEmail: string;
  traineeName: string;
  cohortLabel: string;
  completedPageIds: string[];
  confirmedCompletionPages: string[];
  watchedVideoIds: string[];
  lessonProgress: Record<string, LessonProgress>;
  quizAttempts: Record<string, PageQuizAttempt>;
  quizScores: Record<
    string,
    { score: number; policyScore: number; paymentScore: number; attempts: number }
  >;
  platformAccounts: Record<PlatformId, PlatformAccountRecord>;
  shadowingLogs: ShadowingEntry[];
  reverseShadowingChecks: Record<string, boolean>;
  reverseShadowingTrainerApproved: boolean;
  day15ExamResult: {
    submitted: boolean;
    writtenScore: number;
    practicalScore: number;
    rolePlayScore: number;
    overallScore: number;
    policyAccuracy: number;
    paymentAccuracy: number;
    passed: boolean;
    completedAt?: string;
    attemptNumber?: number;
  } | null;
  rolePlayRubric: RolePlayRubricScore;
  /** Reference cohort sample rows kept optional in memory; omitted from trainee_progress DB writes */
  cohortRecords?: TraineeRecord[];
  trainerUnlockedUpToModule: number;
  activeModuleId: string;
  activePageId: string;
  trainerRecoveredPageIds?: string[];
  trainerPositionSyncPageIds?: string[];
  positionSyncMeta?: {
    source: 'trainer_position_sync';
    syncedAt: string;
    note?: string;
  };
  lastActiveAt?: string;
  lastMutationReason?: string;
  remoteSynced?: boolean;
}

export interface TraineeProgressHistoryEntry {
  id: number;
  userEmail: string;
  progressJson: Partial<LearnerState>;
  reason: string | null;
  createdAt: string;
}
