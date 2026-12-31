import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Cloud,
  CloudOff,
  Compass,
  Database,
  Edit3,
  Eye,
  GraduationCap,
  History,
  KeyRound,
  LayoutDashboard,
  Lock,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Sliders,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useLms } from '../../context/LmsContext';
import { REAL_PLATFORMS } from '../../data/platforms';
import { getUnseenQuestionCount, isTrainerRecoveredAttempt } from '../../services/quizEngine';
import { computeTraineeProgressMetrics } from '../../services/progressMetrics';
import {
  createDefaultLearnerState,
  normalizeEmail,
} from '../../services/storage';
import {
  deriveDisplayNameFromEmail,
  sanitizeEmailInput,
  validateEmail,
} from '../../utils/emailValidation';
import {
  AccountProvisionStatus,
  AdminRouteTab,
  LearnerState,
  ManagedUser,
  TraineeProgressHistoryEntry,
  UserRole,
  UserStatus,
} from '../../types/lms';
import { RadioDropdown } from '../ui/RadioDropdown';
import { CourseCmsPanel } from './CourseCmsPanel';
import { QuestionBankPanel } from './QuestionBankPanel';

function formatSyncTime(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function formatDateTime(iso?: string | null): string {
  if (!iso) return 'Never';
  let d = new Date(iso);
  if (Number.isNaN(d.getTime()) && iso.includes(' EAT')) {
    const normalized = iso.replace(' EAT', ':00+03:00').replace(' ', 'T');
    d = new Date(normalized);
  }
  if (Number.isNaN(d.getTime())) return iso;
  try {
    const formatted = d.toLocaleString('en-US', {
      timeZone: 'Africa/Addis_Ababa',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
    return `${formatted} EAT`;
  } catch {
    return d.toLocaleString();
  }
}

function formatRelativeAgo(iso?: string | null): string {
  if (!iso) return '';
  const ms = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(ms) || ms < 0) return '';
  const mins = Math.floor(ms / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export const TrainerAdminView: React.FC = () => {
  const {
    session,
    adminTab,
    setAdminTab,
    syncStatus,
    cohortSyncError,
    lastSyncedAt,
    isRefreshingCohort,
    users,
    createManagedUser,
    updateManagedUser,
    deleteManagedUser,
    allTraineeStates,
    refreshAllTraineeStates,
    loadSingleTraineeForInspect,
    enterTrainerPreview,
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
    liveModules,
    liveQuestionBanks,
  } = useLms();

  const traineeUsers = useMemo(
    () => users.filter((u) => u.role === 'trainee'),
    [users]
  );
  const activeTraineeUsers = useMemo(
    () => traineeUsers.filter((u) => u.status === 'Active'),
    [traineeUsers]
  );
  const activeTrainerUsers = useMemo(
    () => users.filter((u) => u.role === 'trainer' && u.status === 'Active'),
    [users]
  );

  // Selected Trainee for drawer & certifications
  const [selectedTraineeEmail, setSelectedTraineeEmail] = useState<string>(
    () => traineeUsers[0]?.email || ''
  );
  const [drawerTraineeEmail, setDrawerTraineeEmail] = useState<string | null>(null);
  const [studentStatusFilter, setStudentStatusFilter] = useState<'Active' | 'Inactive' | 'All'>('Active');

  // Users CRUD Modal State
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'all' | UserRole>('all');
  const [userStatusFilter, setUserStatusFilter] = useState<'all' | UserStatus>('all');
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);
  const [formFullName, setFormFullName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formEmailTouched, setFormEmailTouched] = useState(false);
  const [formRole, setFormRole] = useState<UserRole>('trainee');
  const [formStatus, setFormStatus] = useState<UserStatus>('Active');
  const [formCohortNote, setFormCohortNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSavingUser, setIsSavingUser] = useState(false);
  const [userActionFeedback, setUserActionFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [deleteTargetUser, setDeleteTargetUser] = useState<ManagedUser | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Live Quiz Lessons List (syncs with Course CMS edits)
  const quizLessons = useMemo(
    () => [
      ...liveModules.flatMap((m) =>
        m.pages
          .filter((p) => p.quiz)
          .map((p) => ({
            id: p.id,
            label: `M${m.number} · Page ${p.pageNumber}: ${p.title}`,
          }))
      ),
      { id: 'cert-written', label: 'Module 9 · Day 15 Written Exam Bank' },
    ],
    [liveModules]
  );

  // Progress indexed strictly inside a Map keyed by row.user_email.trim().toLowerCase()
  const progressMap = useMemo(() => {
    const map = new Map<string, LearnerState>();
    Object.entries(allTraineeStates).forEach(([key, val]) => {
      if (val) {
        map.set(normalizeEmail(val.userEmail || key), val);
      }
    });
    return map;
  }, [allTraineeStates]);

  const [resetConfirmTarget, setResetConfirmTarget] = useState<ManagedUser | null>(null);
  const [isResettingSingle, setIsResettingSingle] = useState(false);

  // Adjust / Restore Progress & Sync Current Position state inside Inspect drawer
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [recoveryTab, setRecoveryTab] = useState<'snapshots' | 'manual' | 'position'>('snapshots');
  const [historyEntries, setHistoryEntries] = useState<TraineeProgressHistoryEntry[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [snapshotConfirmEntry, setSnapshotConfirmEntry] =
    useState<TraineeProgressHistoryEntry | null>(null);
  const [isRestoringSnapshot, setIsRestoringSnapshot] = useState(false);
  const [manualSelectedPageIds, setManualSelectedPageIds] = useState<string[]>([]);
  const [manualReason, setManualReason] = useState('');
  const [manualConfirmOpen, setManualConfirmOpen] = useState(false);
  const [isApplyingManual, setIsApplyingManual] = useState(false);
  const [positionTargetPageId, setPositionTargetPageId] = useState<string>('m1-p1');
  const [positionReason, setPositionReason] = useState<string>(
    'Trainer position sync — awaiting full quiz log from trainee device'
  );
  const [positionConfirmOpen, setPositionConfirmOpen] = useState(false);
  const [isApplyingPosition, setIsApplyingPosition] = useState(false);
  const [hydratingLessonId, setHydratingLessonId] = useState<string | null>(null);
  const [recoveryFeedback, setRecoveryFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const orderedCurriculumPages = useMemo(
    () =>
      liveModules.flatMap((m) =>
        m.pages.map((p) => ({
          id: p.id,
          moduleId: m.id,
          moduleNumber: m.number,
          pageNumber: p.pageNumber,
          title: p.title,
          label: `M${m.number} · Page ${p.pageNumber} — ${p.title}`,
        }))
      ),
    [liveModules]
  );

  const getPrerequisitePageIdsForTarget = (targetPageId: string): string[] => {
    const idx = orderedCurriculumPages.findIndex((p) => p.id === targetPageId);
    if (idx <= 0) return [];
    return orderedCurriculumPages.slice(0, idx).map((p) => p.id);
  };

  const loadDrawerHistory = async (emailInput: string) => {
    setHistoryLoading(true);
    setHistoryError(null);
    const res = await fetchTraineeHistory(emailInput);
    setHistoryLoading(false);
    setHistoryEntries(res.entries);
    if (!res.ok) {
      setHistoryError(res.error || 'Could not load history snapshots.');
    }
  };

  const openInspectDrawer = (emailInput: string) => {
    const clean = normalizeEmail(emailInput);
    setDrawerTraineeEmail(clean);
    setExpandedAttemptKey(null);
    setRecoveryOpen(false);
    setRecoveryFeedback(null);
    setManualReason('');
    const current = progressMap.get(clean) || createDefaultLearnerState(clean);
    const currentMetrics = computeTraineeProgressMetrics(current, liveModules);
    setManualSelectedPageIds([...(current.completedPageIds || [])]);
    setPositionTargetPageId(currentMetrics.currentPageId || 'm1-p1');
    setPositionReason('Trainer position sync — awaiting full quiz log from trainee device');
    void loadSingleTraineeForInspect(clean);
    void loadDrawerHistory(clean);
  };

  // Ensure selectedTraineeEmail stays valid if a user was deleted
  const normalizedSelectedEmail = normalizeEmail(selectedTraineeEmail);
  const effectiveSelectedTraineeEmail = progressMap.has(normalizedSelectedEmail)
    ? normalizedSelectedEmail
    : normalizeEmail(traineeUsers[0]?.email || '');
  const selectedTrainee = effectiveSelectedTraineeEmail
    ? progressMap.get(effectiveSelectedTraineeEmail) ||
      createDefaultLearnerState(
        effectiveSelectedTraineeEmail,
        traineeUsers.find((u) => normalizeEmail(u.email) === effectiveSelectedTraineeEmail)
      )
    : undefined;

  const normalizedDrawerEmail = drawerTraineeEmail ? normalizeEmail(drawerTraineeEmail) : null;
  const drawerUser = normalizedDrawerEmail
    ? users.find((u) => normalizeEmail(u.email) === normalizedDrawerEmail)
    : undefined;
  const drawerTrainee = normalizedDrawerEmail
    ? progressMap.get(normalizedDrawerEmail) ||
      createDefaultLearnerState(normalizedDrawerEmail, drawerUser)
    : undefined;
  const [expandedAttemptKey, setExpandedAttemptKey] = useState<string | null>(null);

  const rubric = selectedTrainee?.rolePlayRubric;
  const rubricTotal = rubric
    ? rubric.greetingAndTone +
      rubric.discoveryAndNeeds +
      rubric.policyAndSpellingReadback +
      rubric.platformAndPricingAccuracy +
      rubric.closingAndDocumentation
    : 0;

  // Overview KPIs computed strictly across distinct active trainees using each trainee's isolated record
  const overviewStats = useMemo(() => {
    const distinctSeen = new Set<string>();
    const rows = activeTraineeUsers
      .filter((u) => {
        const email = normalizeEmail(u.email);
        if (!email || distinctSeen.has(email)) return false;
        distinctSeen.add(email);
        return true;
      })
      .map((u) => {
        const email = normalizeEmail(u.email);
        const st = progressMap.get(email) || createDefaultLearnerState(email, u);
        return {
          user: u,
          state: st,
          metrics: computeTraineeProgressMetrics(st, liveModules),
        };
      });

    const avgCompletion = rows.length
      ? Math.round(rows.reduce((acc, r) => acc + r.metrics.overallPct, 0) / rows.length)
      : 0;
    const completedCount = rows.filter((r) => r.metrics.isCourseCompleted).length;
    const pendingCerts = rows.filter((r) => !r.state.day15ExamResult?.passed).length;
    const pendingAccounts = rows.reduce(
      (acc, r) => acc + (3 - r.metrics.accountsReadyCount),
      0
    );
    return {
      activeStudents: rows.length,
      activeTrainers: activeTrainerUsers.length,
      completedCount,
      avgCompletion,
      pendingCerts,
      pendingAccounts,
    };
  }, [activeTraineeUsers, activeTrainerUsers, progressMap, liveModules]);

  // Recent Quiz Activity Feed across all trainees
  const recentActivity = useMemo(() => {
    const items: {
      email: string;
      name: string;
      lessonId: string;
      attemptNumber: number;
      pct: number;
      passed: boolean;
      submittedAt: string;
    }[] = [];

    traineeUsers.forEach((u) => {
      const email = normalizeEmail(u.email);
      const st = progressMap.get(email);
      if (!st) return;
      Object.values(st.lessonProgress || {}).forEach((prog) => {
        (prog.attempts || []).forEach((att) => {
          items.push({
            email,
            name: u.fullName,
            lessonId: prog.lessonId,
            attemptNumber: att.attemptNumber,
            pct: att.pct,
            passed: att.passed,
            submittedAt: att.attemptedAt,
          });
        });
      });
    });

    return items
      .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
      .slice(0, 8);
  }, [traineeUsers, progressMap]);

  const filteredStudents = useMemo(() => {
    return traineeUsers.filter((u) => {
      if (studentStatusFilter !== 'All' && u.status !== studentStatusFilter) return false;
      return true;
    });
  }, [traineeUsers, studentStatusFilter]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (userRoleFilter !== 'all' && u.role !== userRoleFilter) return false;
      if (userStatusFilter !== 'all' && u.status !== userStatusFilter) return false;
      if (
        q &&
        !u.fullName.toLowerCase().includes(q) &&
        !u.email.toLowerCase().includes(q) &&
        !(u.cohortNote || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [users, userSearch, userRoleFilter, userStatusFilter]);

  const formEmailValidation = useMemo(
    () =>
      editingUser ? { valid: true, sanitized: editingUser.email, normalized: editingUser.email } : validateEmail(formEmail, users),
    [editingUser, formEmail, users]
  );

  const openCreateUserModal = (defaultRole: UserRole = 'trainee') => {
    setEditingUser(null);
    setFormFullName('');
    setFormEmail('');
    setFormEmailTouched(false);
    setFormRole(defaultRole);
    setFormStatus('Active');
    setFormCohortNote('');
    setFormError(null);
    setUserModalOpen(true);
  };

  const openEditUserModal = (u: ManagedUser) => {
    setEditingUser(u);
    setFormFullName(u.fullName);
    setFormEmail(u.email);
    setFormEmailTouched(false);
    setFormRole(u.role);
    setFormStatus(u.status);
    setFormCohortNote(u.cohortNote || '');
    setFormError(null);
    setUserModalOpen(true);
  };

  const handleSaveUserModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingUser) return;
    setFormError(null);
    setFormEmailTouched(true);

    if (editingUser) {
      if (!formFullName.trim()) {
        setFormError('Please enter the user’s full name.');
        return;
      }
      setIsSavingUser(true);
      const res = await updateManagedUser(editingUser.email, {
        fullName: formFullName.trim(),
        role: formRole,
        status: formStatus,
        cohortNote: formCohortNote.trim() || undefined,
      });
      setIsSavingUser(false);
      if (!res.ok) {
        setFormError(res.message);
        return;
      }
      setUserActionFeedback({
        ok: true,
        message: `Updated ${editingUser.email} successfully.`,
      });
      setUserModalOpen(false);
      return;
    }

    const sanitizedEmail = sanitizeEmailInput(formEmail);
    setFormEmail(sanitizedEmail);
    const check = validateEmail(sanitizedEmail, users);
    if (!check.valid) {
      setFormError(check.error || 'Please enter a valid email address.');
      return;
    }

    const resolvedName =
      formFullName.trim() || deriveDisplayNameFromEmail(check.normalized);

    setIsSavingUser(true);
    const res = await createManagedUser({
      email: check.normalized,
      fullName: resolvedName,
      role: formRole,
      status: formStatus,
      cohortNote: formCohortNote.trim() || undefined,
    });
    setIsSavingUser(false);

    if (!res.ok) {
      setFormError(res.message);
      return;
    }

    if (formRole === 'trainee') {
      setSelectedTraineeEmail(check.normalized);
    }
    setUserActionFeedback({
      ok: true,
      message: `Added ${check.normalized} (${formRole}) to directory.`,
    });
    setUserModalOpen(false);
  };

  const handleConfirmDeleteUser = async () => {
    if (!deleteTargetUser || isSavingUser) return;
    setIsSavingUser(true);
    const res = await deleteManagedUser(deleteTargetUser.email);
    setIsSavingUser(false);
    if (!res.ok) {
      setDeleteError(res.message);
      return;
    }
    if (drawerTraineeEmail === deleteTargetUser.email) {
      setDrawerTraineeEmail(null);
    }
    setUserActionFeedback({
      ok: true,
      message: `Removed ${deleteTargetUser.email} from directory.`,
    });
    setDeleteTargetUser(null);
    setDeleteError(null);
  };

  const handleToggleUserStatus = async (u: ManagedUser) => {
    if (session?.email === u.email || isSavingUser) return;
    const nextStatus: UserStatus = u.status === 'Active' ? 'Inactive' : 'Active';
    setIsSavingUser(true);
    const res = await updateManagedUser(u.email, { status: nextStatus });
    setIsSavingUser(false);
    if (!res.ok) {
      setUserActionFeedback({ ok: false, message: res.message });
      return;
    }
    setUserActionFeedback({
      ok: true,
      message: `${u.email} marked ${nextStatus}.`,
    });
  };

  const renderSyncPill = () => {
    const isRemote = syncStatus.mode === 'remote-active';
    const errorCause = syncStatus.detail || syncStatus.label;
    return (
      <div className="inline-flex flex-wrap items-center gap-2">
        <span
          title={errorCause}
          className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold border ${
            isRemote
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-brand-blue text-brand-yellow border-brand-blue'
          }`}
        >
          {isRemote ? (
            <>
              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
              <Cloud className="w-3.5 h-3.5 text-emerald-700" />
              <span>Live Supabase Sync: Connected</span>
            </>
          ) : (
            <>
              <CloudOff className="w-3.5 h-3.5 shrink-0" />
              <span>{errorCause}</span>
            </>
          )}
        </span>
        {!isRemote && (
          <button
            type="button"
            onClick={() => void refreshAllTraineeStates()}
            disabled={isRefreshingCohort}
            className="px-3 py-1 rounded-full border border-brand-blue bg-white text-brand-blue text-xs font-bold hover:bg-brand-blue-tint inline-flex items-center gap-1"
          >
            <RefreshCw className={`w-3 h-3 ${isRefreshingCohort ? 'animate-spin' : ''}`} />
            <span>Retry</span>
          </button>
        )}
      </div>
    );
  };

  const renderSyncErrorBanner = () =>
    cohortSyncError ? (
      <div
        role="alert"
        className="rounded-2xl border border-brand-blue bg-brand-blue text-white p-4 flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex items-start gap-2.5 text-sm">
          <AlertCircle className="w-5 h-5 text-brand-yellow shrink-0 mt-0.5" />
          <div>
            <div className="font-bold text-brand-yellow">Supabase Sync Warning</div>
            <div className="text-white/90 text-xs sm:text-sm mt-0.5">{cohortSyncError}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void refreshAllTraineeStates()}
          className="px-4 py-2 rounded-xl bg-brand-yellow text-brand-blue text-xs font-bold inline-flex items-center gap-1.5 hover:brightness-95 shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingCohort ? 'animate-spin' : ''}`} />
          <span>Retry</span>
        </button>
      </div>
    ) : null;

  const sidebarTabs: { id: AdminRouteTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'course', label: 'Course', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'students', label: 'Students', icon: <GraduationCap className="w-4 h-4" /> },
    { id: 'users', label: 'Users', icon: <Users className="w-4 h-4" /> },
    { id: 'questions', label: 'Question Banks', icon: <Database className="w-4 h-4" /> },
    { id: 'certifications', label: 'Certifications & Rubric', icon: <Award className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col lg:flex-row items-start gap-8">
        {/* Dedicated Trainer Workspace Sidebar */}
        <aside className="w-full lg:w-72 shrink-0 rounded-2xl border border-brand-border bg-white shadow-card p-4 space-y-5 lg:sticky lg:top-24">
          <div className="p-4 rounded-xl bg-brand-blue text-white space-y-1">
            <div className="text-xs font-bold uppercase text-brand-yellow flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              <span>Trainer Workspace</span>
            </div>
            <div className="text-[16px] font-bold truncate">{session?.displayName}</div>
            <div className="text-xs text-white/75 truncate">{session?.email}</div>
          </div>

          <nav className="space-y-1.5" aria-label="Trainer Workspace navigation">
            {sidebarTabs.map((item) => {
              const active = adminTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setAdminTab(item.id)}
                  className={`w-full text-left px-4 py-3 rounded-xl text-[15px] font-semibold flex items-center justify-between gap-3 transition-all min-h-[48px] ${
                    active
                      ? 'bg-brand-blue text-white shadow-sm'
                      : 'text-brand-ink hover:bg-brand-blue-tint'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span className={active ? 'text-brand-yellow' : 'text-brand-blue'}>
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'students' && (
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                        active
                          ? 'bg-brand-yellow text-brand-blue'
                          : 'bg-brand-blue-tint text-brand-blue'
                      }`}
                    >
                      {activeTraineeUsers.length}
                    </span>
                  )}
                  {item.id === 'users' && (
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                        active
                          ? 'bg-brand-yellow text-brand-blue'
                          : 'bg-brand-blue-tint text-brand-blue'
                      }`}
                    >
                      {users.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="border-t border-brand-border pt-4 space-y-2.5">
            <button
              type="button"
              onClick={() => enterTrainerPreview('course', 'm1', 'm1-p1')}
              className="w-full px-4 py-3 rounded-xl bg-brand-yellow text-brand-blue text-[15px] font-bold inline-flex items-center justify-center gap-2 hover:brightness-95 min-h-[48px]"
            >
              <Eye className="w-4 h-4" />
              <span>Preview Curriculum</span>
            </button>
            <button
              type="button"
              onClick={() => void refreshAllTraineeStates()}
              disabled={isRefreshingCohort}
              className="w-full px-4 py-2.5 rounded-xl border border-brand-border text-xs font-bold text-brand-blue hover:bg-brand-blue-tint inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingCohort ? 'animate-spin' : ''}`} />
              <span>{isRefreshingCohort ? 'Syncing...' : 'Refresh Progress'}</span>
            </button>
            <div className="text-[11px] text-center text-brand-muted">
              Last synced: <span className="font-mono">{formatSyncTime(lastSyncedAt)}</span>
            </div>
          </div>
        </aside>

        {/* Main Trainer Stage */}
        <main className="flex-1 min-w-0 space-y-8 w-full">
          {renderSyncErrorBanner()}

          {/* TAB 1: OVERVIEW (/admin) */}
          {adminTab === 'overview' && (
            <div className="space-y-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-brand-yellow text-brand-blue">
                      GuzoGo Academy · Solget Travel PLC
                    </span>
                    {renderSyncPill()}
                  </div>
                  <h1 className="mt-1.5">Trainer Operations Overview</h1>
                  <p className="text-[17px] text-brand-muted">
                    Monitor active trainees, manage registered emails, provision real platform seats, and inspect cohort readiness.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => openCreateUserModal('trainee')}
                    className="px-4 py-3 rounded-xl bg-brand-yellow text-brand-blue text-sm font-bold inline-flex items-center gap-2 hover:brightness-95 min-h-[46px]"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>+ Add Student Email</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdminTab('users')}
                    className="px-4 py-3 rounded-xl bg-brand-blue text-white text-sm font-bold inline-flex items-center gap-2 min-h-[46px]"
                  >
                    <Users className="w-4 h-4 text-brand-yellow" />
                    <span>Manage Users</span>
                  </button>
                </div>
              </div>

              {/* Snapshot KPI Cards */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card">
                  <div className="text-xs font-bold uppercase text-brand-muted">
                    Active Students
                  </div>
                  <div className="mt-2 text-3xl font-bold text-brand-blue">
                    {overviewStats.activeStudents}
                  </div>
                  <div className="mt-1 text-xs text-brand-muted">
                    {overviewStats.completedCount} completed · {traineeUsers.length} total
                  </div>
                </div>
                <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card">
                  <div className="text-xs font-bold uppercase text-brand-muted">
                    Active Trainers
                  </div>
                  <div className="mt-2 text-3xl font-bold text-brand-blue">
                    {overviewStats.activeTrainers}
                  </div>
                  <div className="mt-1 text-xs text-brand-muted">OTP Admin Access</div>
                </div>
                <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card">
                  <div className="text-xs font-bold uppercase text-brand-muted">
                    Avg Completion
                  </div>
                  <div className="mt-2 text-3xl font-bold text-brand-blue">
                    {overviewStats.avgCompletion}%
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-brand-blue-tint mt-2 overflow-hidden">
                    <div
                      className="h-full bg-brand-yellow"
                      style={{ width: `${overviewStats.avgCompletion}%` }}
                    />
                  </div>
                </div>
                <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card">
                  <div className="text-xs font-bold uppercase text-brand-muted">
                    Pending Certs
                  </div>
                  <div className="mt-2 text-3xl font-bold text-brand-blue">
                    {overviewStats.pendingCerts}
                  </div>
                  <div className="mt-1 text-xs text-brand-muted">Day 15 Gate</div>
                </div>
                <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card">
                  <div className="text-xs font-bold uppercase text-brand-muted">
                    Platform Seats Pending
                  </div>
                  <div className="mt-2 text-3xl font-bold text-brand-blue">
                    {overviewStats.pendingAccounts}
                  </div>
                  <div className="mt-1 text-xs text-brand-muted">Across 3 Portals</div>
                </div>
              </div>

              {/* Recent Quiz Activity Feed */}
              <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-[20px] flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-brand-blue" />
                    <span>Recent Trainee Quiz Activity</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setAdminTab('students')}
                    className="text-sm font-bold text-brand-blue hover:underline"
                  >
                    View Full Student Roster →
                  </button>
                </div>

                {recentActivity.length === 0 ? (
                  <p className="text-[15px] text-brand-muted py-4">
                    No quiz attempts recorded yet across active trainees. Once trainees complete
                    10-question accordion checks, live attempt logs appear here automatically.
                  </p>
                ) : (
                  <div className="divide-y divide-brand-border">
                    {recentActivity.map((item, idx) => (
                      <div
                        key={`${item.email}-${item.lessonId}-${item.attemptNumber}-${idx}`}
                        className="py-3.5 flex flex-wrap items-center justify-between gap-3 text-[15px]"
                      >
                        <div>
                          <span className="font-bold text-brand-blue">{item.name}</span>{' '}
                          <span className="text-xs font-mono text-brand-muted">
                            ({item.email})
                          </span>
                          <div className="text-xs text-brand-muted mt-0.5">
                            Lesson <span className="font-mono font-bold">{item.lessonId}</span> ·
                            Attempt #{item.attemptNumber} ·{' '}
                            {new Date(item.submittedAt).toLocaleString()}
                          </div>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold ${
                            item.passed
                              ? 'bg-brand-yellow text-brand-blue'
                              : 'bg-brand-blue text-white'
                          }`}
                        >
                          {item.pct}% ({item.passed ? 'Passed' : 'Needs Review'})
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: COURSE (/admin/course) — Preview & Inline CMS Editor */}
          {adminTab === 'course' && <CourseCmsPanel />}

          {/* TAB 3: STUDENTS (/admin/students) */}
          {adminTab === 'students' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-brand-yellow text-brand-blue">
                      Dynamic Trainee Roster
                    </span>
                    {renderSyncPill()}
                  </div>
                  <h1 className="mt-1.5">Students</h1>
                  <p className="text-[17px] text-brand-muted">
                    Every trainee registered in Users appears here automatically with isolated progress, quiz bank tracking, and portal readiness.
                  </p>
                </div>
                <div className="flex flex-wrap items-end gap-3">
                  <button
                    type="button"
                    onClick={() => void refreshAllTraineeStates()}
                    disabled={isRefreshingCohort}
                    className="px-4 py-3 rounded-xl border border-brand-border bg-white text-sm font-bold text-brand-blue hover:bg-brand-blue-tint inline-flex items-center gap-2 min-h-[48px] disabled:opacity-60"
                  >
                    <RefreshCw
                      className={`w-4 h-4 ${isRefreshingCohort ? 'animate-spin' : ''}`}
                    />
                    <div className="text-left leading-tight">
                      <div>{isRefreshingCohort ? 'Refreshing...' : 'Refresh Progress'}</div>
                      <div className="text-[10px] font-mono text-brand-muted">
                        Last synced: {formatSyncTime(lastSyncedAt)}
                      </div>
                    </div>
                  </button>
                  <div className="min-w-[200px]">
                    <RadioDropdown
                      label="Filter Status"
                      value={studentStatusFilter}
                      onChange={(val) =>
                        setStudentStatusFilter(val as 'Active' | 'Inactive' | 'All')
                      }
                      options={[
                        { value: 'Active', label: 'Active Students Only' },
                        { value: 'Inactive', label: 'Inactive Students Only' },
                        { value: 'All', label: 'All Students' },
                      ]}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => openCreateUserModal('trainee')}
                    className="px-4 py-3 rounded-xl bg-brand-yellow text-brand-blue text-sm font-bold inline-flex items-center gap-2 hover:brightness-95 min-h-[48px]"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>+ Add Student Email</span>
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-brand-border bg-white shadow-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[14px]">
                    <thead className="bg-brand-blue-tint border-b border-brand-border text-brand-blue">
                      <tr>
                        <th className="py-3.5 px-3.5 font-bold">Student</th>
                        <th className="py-3.5 px-2.5 font-bold whitespace-nowrap">Status</th>
                        <th className="py-3.5 px-3 font-bold">Current Step</th>
                        <th className="py-3.5 px-3 font-bold whitespace-nowrap">Passed / %</th>
                        <th className="py-3.5 px-2.5 font-bold whitespace-nowrap">Avg Quiz</th>
                        <th className="py-3.5 px-3 font-bold whitespace-nowrap">Last Active</th>
                        <th className="py-3.5 px-3 font-bold whitespace-nowrap">Progress State</th>
                        <th className="py-3.5 px-3.5 font-bold text-right whitespace-nowrap sticky right-0 bg-brand-blue-tint">
                          Details
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-brand-border">
                      {filteredStudents.length === 0 ? (
                        <tr>
                          <td
                            colSpan={8}
                            className="py-8 px-5 text-center text-brand-muted"
                          >
                            No students match the selected status filter. Click{' '}
                            <strong>+ Add Student Email</strong> to onboard a new specialist.
                          </td>
                        </tr>
                      ) : (
                        filteredStudents.map((u) => {
                          const normalizedStudentEmail = normalizeEmail(u.email);
                          const st =
                            progressMap.get(normalizedStudentEmail) ||
                            createDefaultLearnerState(normalizedStudentEmail, u);
                          const sum = computeTraineeProgressMetrics(st, liveModules);
                          const relAgo = formatRelativeAgo(sum.lastActiveAt);
                          return (
                            <tr
                              key={normalizedStudentEmail}
                              onClick={() => openInspectDrawer(normalizedStudentEmail)}
                              className="group hover:bg-brand-blue-tint/35 cursor-pointer transition-colors"
                            >
                              <td className="py-3.5 px-3.5 max-w-[215px]">
                                <div className="font-bold text-brand-blue truncate">
                                  {u.fullName}
                                </div>
                                <div className="text-xs font-mono text-brand-muted truncate">
                                  {normalizedStudentEmail}
                                </div>
                                {u.cohortNote && (
                                  <div className="text-[11px] text-brand-muted mt-0.5 truncate">
                                    {u.cohortNote}
                                  </div>
                                )}
                              </td>
                              <td className="py-3.5 px-2.5 whitespace-nowrap">
                                <span
                                  className={`px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap ${
                                    u.status === 'Active'
                                      ? 'bg-brand-yellow text-brand-blue'
                                      : 'bg-brand-blue-tint text-brand-muted'
                                  }`}
                                >
                                  {u.status}
                                </span>
                              </td>
                              <td className="py-3.5 px-3 min-w-[145px] max-w-[190px]">
                                <div className="font-bold text-brand-blue whitespace-nowrap">
                                  {sum.currentStepLabel}
                                </div>
                                {sum.currentPageTitle && (
                                  <div
                                    title={sum.currentPageTitle}
                                    className="text-[11px] text-brand-muted truncate mt-0.5"
                                  >
                                    {sum.currentPageTitle}
                                  </div>
                                )}
                              </td>
                              <td className="py-3.5 px-3 whitespace-nowrap">
                                <div className="font-bold text-brand-blue">
                                  {sum.passedCount}/{sum.totalPages} ({sum.overallPct}%)
                                </div>
                                <div className="w-20 h-1.5 rounded-full bg-brand-blue-tint overflow-hidden mt-1">
                                  <div
                                    className="h-full bg-brand-yellow"
                                    style={{ width: `${sum.overallPct}%` }}
                                  />
                                </div>
                              </td>
                              <td className="py-3.5 px-2.5 font-bold text-brand-blue whitespace-nowrap">
                                {sum.avgQuizScore !== null ? `${sum.avgQuizScore}%` : '—'}
                              </td>
                              <td className="py-3.5 px-3 text-xs text-brand-muted whitespace-nowrap">
                                {sum.lastActiveAt ? (
                                  <div>
                                    <div className="font-mono text-brand-blue font-semibold">
                                      {formatDateTime(sum.lastActiveAt)}
                                    </div>
                                    {relAgo && (
                                      <div className="text-[11px] text-brand-muted">{relAgo}</div>
                                    )}
                                  </div>
                                ) : (
                                  <span>Not Started</span>
                                )}
                              </td>
                              <td className="py-3.5 px-3 whitespace-nowrap">
                                <span
                                  className={`px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap ${
                                    sum.progressState === 'Completed'
                                      ? 'bg-brand-yellow text-brand-blue'
                                      : sum.progressState === 'Not Started'
                                      ? 'bg-white border border-brand-border text-brand-muted'
                                      : 'bg-brand-blue-tint text-brand-blue'
                                  }`}
                                >
                                  {sum.progressState}
                                </span>
                              </td>
                              <td className="py-3.5 px-3.5 text-right whitespace-nowrap sticky right-0 bg-white group-hover:bg-brand-blue-tint/40">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openInspectDrawer(normalizedStudentEmail);
                                  }}
                                  className="px-3.5 py-2 rounded-xl bg-brand-blue text-white text-xs font-bold hover:bg-brand-blue-dark whitespace-nowrap"
                                >
                                  Inspect
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: USERS (/admin/users) — Full Dynamic Email & Access CRUD */}
          {adminTab === 'users' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-brand-blue text-brand-yellow">
                      OTP Access Control Directory
                    </span>
                    {renderSyncPill()}
                  </div>
                  <h1 className="mt-1.5">Users &amp; Email Management</h1>
                  <p className="text-[17px] text-brand-muted">
                    Create, edit, deactivate, or delete any trainee or trainer email (any valid domain). Active users can immediately sign in on /login with OTP.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openCreateUserModal('trainee')}
                  className="px-5 py-3 rounded-xl bg-brand-yellow text-brand-blue text-sm font-bold inline-flex items-center gap-2 hover:brightness-95 min-h-[48px]"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ Create User</span>
                </button>
              </div>

              {userActionFeedback && (
                <div
                  role="status"
                  className={`p-3.5 rounded-xl border text-xs font-bold flex items-center justify-between gap-3 ${
                    userActionFeedback.ok
                      ? 'bg-brand-yellow-soft border-brand-yellow text-brand-blue'
                      : 'bg-brand-blue text-brand-yellow border-brand-blue'
                  }`}
                >
                  <span>{userActionFeedback.message}</span>
                  <button
                    type="button"
                    onClick={() => setUserActionFeedback(null)}
                    className="underline text-[11px]"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {/* Search & Radio Filters */}
              <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card grid sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                <div className="sm:col-span-2 relative">
                  <label className="text-xs font-bold uppercase text-brand-muted block mb-1.5">
                    Search Name, Email, or Cohort Note
                  </label>
                  <div className="relative">
                    <Search className="w-4 h-4 text-brand-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search by name, gmail, guzogo.com..."
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-brand-border text-[15px]"
                    />
                  </div>
                </div>
                <RadioDropdown
                  label="Role Filter"
                  value={userRoleFilter}
                  onChange={(val) => setUserRoleFilter(val as 'all' | UserRole)}
                  options={[
                    { value: 'all', label: 'All Roles' },
                    { value: 'trainee', label: 'Trainees Only' },
                    { value: 'trainer', label: 'Trainers Only' },
                  ]}
                />
                <RadioDropdown
                  label="Status Filter"
                  value={userStatusFilter}
                  onChange={(val) => setUserStatusFilter(val as 'all' | UserStatus)}
                  options={[
                    { value: 'all', label: 'All Statuses' },
                    { value: 'Active', label: 'Active Only' },
                    { value: 'Inactive', label: 'Inactive Only' },
                  ]}
                />
              </div>

              {/* Users Directory Table */}
              <div className="rounded-2xl border border-brand-border bg-white shadow-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[15px]">
                    <thead className="bg-brand-blue-tint border-b border-brand-border text-brand-blue">
                      <tr>
                        <th className="py-4 px-5 font-bold">Full Name &amp; Note</th>
                        <th className="py-4 px-5 font-bold">Email Address</th>
                        <th className="py-4 px-5 font-bold">Role</th>
                        <th className="py-4 px-5 font-bold">OTP Status</th>
                        <th className="py-4 px-5 font-bold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-brand-border">
                      {filteredUsers.map((u) => {
                        const isSelf = session?.email === u.email;
                        return (
                          <tr key={u.email} className="hover:bg-brand-blue-tint/25">
                            <td className="py-4 px-5">
                              <div className="font-bold text-brand-blue flex items-center gap-2">
                                <span>{u.fullName}</span>
                                {isSelf && (
                                  <span className="px-2 py-0.5 rounded bg-brand-blue-tint text-[11px] font-bold text-brand-blue">
                                    You
                                  </span>
                                )}
                              </div>
                              {u.cohortNote && (
                                <div className="text-xs text-brand-muted mt-0.5">
                                  {u.cohortNote}
                                </div>
                              )}
                            </td>
                            <td className="py-4 px-5 font-mono text-sm text-brand-ink">
                              {u.email}
                            </td>
                            <td className="py-4 px-5">
                              <span
                                className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${
                                  u.role === 'trainer'
                                    ? 'bg-brand-blue text-brand-yellow'
                                    : 'bg-brand-blue-tint text-brand-blue'
                                }`}
                              >
                                {u.role}
                              </span>
                            </td>
                            <td className="py-4 px-5">
                              <button
                                type="button"
                                disabled={isSelf || isSavingUser}
                                onClick={() => void handleToggleUserStatus(u)}
                                title={
                                  isSelf
                                    ? 'Cannot deactivate your own signed-in account'
                                    : 'Toggle Active / Inactive OTP sign-in'
                                }
                                className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${
                                  u.status === 'Active'
                                    ? 'bg-brand-yellow text-brand-blue'
                                    : 'bg-brand-blue-tint text-brand-muted border border-brand-border'
                                } ${isSelf ? 'opacity-70 cursor-not-allowed' : 'hover:brightness-95'}`}
                              >
                                {u.status}
                              </button>
                            </td>
                            <td className="py-4 px-5">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => openEditUserModal(u)}
                                  className="px-3 py-1.5 rounded-xl border border-brand-border text-xs font-bold text-brand-blue hover:bg-brand-blue-tint inline-flex items-center gap-1"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>Edit</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={isSelf}
                                  onClick={() => {
                                    setDeleteError(null);
                                    setDeleteTargetUser(u);
                                  }}
                                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1 ${
                                    isSelf
                                      ? 'border-brand-border text-brand-muted/50 cursor-not-allowed'
                                      : 'border-brand-border text-brand-blue hover:bg-brand-blue hover:text-white'
                                  }`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Delete</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: QUESTION BANKS (/admin/questions) — Full Create & Edit */}
          {adminTab === 'questions' && <QuestionBankPanel />}

          {/* TAB 6: CERTIFICATIONS & RUBRIC (/admin/certifications) */}
          {adminTab === 'certifications' && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-brand-border bg-brand-blue-tint p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-bold uppercase text-brand-blue">
                    Shadowing, Role-Play Rubric &amp; Release Sign-Off
                  </div>
                  <div className="text-[17px] font-bold text-brand-blue">
                    {selectedTrainee?.traineeName || 'Select a Trainee'} (
                    {effectiveSelectedTraineeEmail || 'None'})
                  </div>
                </div>
                {traineeUsers.length > 0 && (
                  <div className="min-w-[280px]">
                    <RadioDropdown
                      label="Select Trainee"
                      value={effectiveSelectedTraineeEmail}
                      onChange={setSelectedTraineeEmail}
                      options={traineeUsers.map((u) => ({
                        value: u.email,
                        label: `${u.fullName} (${u.email})`,
                      }))}
                    />
                  </div>
                )}
              </div>

              {selectedTrainee && rubric && (
                <>
                  <div className="rounded-2xl border border-brand-blue bg-white p-5 flex flex-wrap items-center justify-between gap-4 shadow-card">
                    <label className="inline-flex items-center gap-3 text-[16px] font-bold text-brand-blue cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedTrainee.reverseShadowingTrainerApproved}
                        onChange={(e) =>
                          setTraineeReverseShadowingApproved(
                            effectiveSelectedTraineeEmail,
                            e.target.checked
                          )
                        }
                        className="w-5 h-5 accent-brand-blue"
                      />
                      <span>Approve Day 14 Reverse Shadowing Pre-Release Sign-Off</span>
                    </label>
                    <span className="px-3 py-1 rounded-full bg-brand-blue-tint text-brand-blue text-xs font-bold">
                      {computeTraineeProgressMetrics(selectedTrainee, liveModules).certStatus}
                    </span>
                  </div>

                  <div className="grid lg:grid-cols-2 gap-6">
                    <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card space-y-4">
                      <div className="flex items-center justify-between">
                        <h2 className="text-[20px] flex items-center gap-2">
                          <Sliders className="w-5 h-5" />
                          <span>CX Role-Play Rubric (20% Weight)</span>
                        </h2>
                        <span className="px-3 py-1 rounded-full bg-brand-yellow text-brand-blue text-xs font-bold">
                          {rubricTotal}/100
                        </span>
                      </div>

                      {(
                        [
                          ['greetingAndTone', '1. Greeting, Warmth & Bilingual Tone (0–20)'],
                          ['discoveryAndNeeds', '2. Discovery, District & Bed Matching (0–20)'],
                          [
                            'policyAndSpellingReadback',
                            '3. Passport Spelling & EAT Policy Readback (0–20)',
                          ],
                          [
                            'platformAndPricingAccuracy',
                            '4. Real Platform & ETB Pricing Accuracy (0–20)',
                          ],
                          ['closingAndDocumentation', '5. Closing SLA & Handover Remarks (0–20)'],
                        ] as const
                      ).map(([key, label]) => (
                        <div key={key} className="space-y-1">
                          <div className="flex justify-between text-sm">
                            <span className="font-semibold text-brand-blue">{label}</span>
                            <span className="font-mono font-bold text-brand-blue">
                              {rubric[key]}/20
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={20}
                            value={rubric[key]}
                            onChange={(e) =>
                              updateTraineeRolePlayRubric(effectiveSelectedTraineeEmail, {
                                ...rubric,
                                [key]: Number(e.target.value),
                              })
                            }
                            className="w-full accent-brand-blue"
                          />
                        </div>
                      ))}

                      <textarea
                        rows={3}
                        value={rubric.evaluatorNote}
                        onChange={(e) =>
                          updateTraineeRolePlayRubric(effectiveSelectedTraineeEmail, {
                            ...rubric,
                            evaluatorNote: e.target.value,
                          })
                        }
                        className="w-full p-3 rounded-xl border border-brand-border text-sm"
                      />
                    </div>

                    <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card space-y-4">
                      <h2 className="text-[20px] flex items-center gap-2">
                        <ClipboardCheck className="w-5 h-5" />
                        <span>Day 13 Live Shadowing Entries</span>
                      </h2>
                      {selectedTrainee.shadowingLogs.length === 0 ? (
                        <p className="text-sm text-brand-muted">
                          No shadowing entries logged yet by {effectiveSelectedTraineeEmail}.
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {selectedTrainee.shadowingLogs.map((log) => (
                            <div
                              key={log.id}
                              className="rounded-xl bg-brand-blue-tint p-4 flex flex-wrap items-center justify-between gap-3 text-sm"
                            >
                              <div>
                                <strong className="font-mono text-brand-blue">
                                  {log.bookingRef} · {log.platform}
                                </strong>
                                <div className="text-brand-ink">{log.notes}</div>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  toggleTraineeShadowingApproval(
                                    effectiveSelectedTraineeEmail,
                                    log.id
                                  )
                                }
                                className={`px-3.5 py-2 rounded-xl text-xs font-bold ${
                                  log.approved
                                    ? 'bg-brand-yellow text-brand-blue'
                                    : 'bg-brand-blue text-white'
                                }`}
                              >
                                {log.approved ? 'Approved ✓' : 'Approve'}
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </main>
      </div>

      {/* STUDENT DETAIL SLIDE-OVER DRAWER */}
      {drawerTraineeEmail && drawerTrainee && drawerUser && (
        <div className="fixed inset-0 z-50 flex justify-end bg-brand-blue/35 backdrop-blur-[1px]">
          <div className="w-full max-w-3xl bg-white h-full overflow-y-auto shadow-2xl border-l border-brand-border p-6 sm:p-8 space-y-8">
            <div className="flex items-start justify-between gap-4 border-b border-brand-border pb-5">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-brand-yellow text-brand-blue">
                    Student Detail Inspector
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold inline-flex items-center gap-1 ${
                      drawerTrainee.remoteSynced
                        ? 'bg-brand-blue-tint text-brand-blue'
                        : 'bg-white border border-brand-border text-brand-muted'
                    }`}
                  >
                    {drawerTrainee.remoteSynced ? (
                      <>
                        <Cloud className="w-3 h-3" />
                        <span>Synced to Cloud DB</span>
                      </>
                    ) : (
                      <>
                        <CloudOff className="w-3 h-3" />
                        <span>{syncStatus.mode === 'remote-active' ? 'Starter / Not Yet Started' : 'Local Browser Data'}</span>
                      </>
                    )}
                  </span>
                </div>
                <h2 className="text-2xl font-bold text-brand-blue">
                  {drawerUser.fullName}
                </h2>
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <span className="px-3 py-1 rounded-full bg-brand-blue text-white font-mono font-bold">
                    {normalizeEmail(drawerUser.email)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-brand-muted">
                    <Clock className="w-3.5 h-3.5" />
                    Last active:{' '}
                    {(() => {
                      const dm = computeTraineeProgressMetrics(drawerTrainee, liveModules);
                      return dm.lastActiveAt ? formatDateTime(dm.lastActiveAt) : 'Not Started';
                    })()}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDrawerTraineeEmail(null);
                  setExpandedAttemptKey(null);
                }}
                className="p-2 rounded-xl border border-brand-border text-brand-blue hover:bg-brand-blue-tint"
                aria-label="Close student drawer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {renderSyncErrorBanner()}

            {/* Lock Override & Confirmation-Guarded Single-Trainee Reset */}
            <div className="rounded-2xl border border-brand-border bg-brand-blue-tint p-5 flex flex-wrap items-end justify-between gap-4">
              <div className="min-w-[240px]">
                <RadioDropdown
                  label="Trainer Lock Override"
                  value={String(drawerTrainee.trainerUnlockedUpToModule || 1)}
                  onChange={(val) =>
                    setTraineeUnlockedUpToModule(drawerUser.email, Number(val))
                  }
                  options={liveModules.map((m) => ({
                    value: String(m.number),
                    label:
                      m.number === 1
                        ? 'Module 1 Only (Strict)'
                        : `Unlock Up to Module ${m.number}`,
                  }))}
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setRecoveryTab('position');
                  setRecoveryOpen(true);
                  const currentMetrics = computeTraineeProgressMetrics(drawerTrainee, liveModules);
                  const cleanEmail = normalizeEmail(drawerUser.email);
                  if (cleanEmail === 'kalkidanfelekeki@gmail.com' && currentMetrics.passedCount < 22) {
                    setPositionTargetPageId('m5-p2');
                  } else if (cleanEmail === 'abelataklti9@gmail.com' && currentMetrics.passedCount < 18) {
                    setPositionTargetPageId('m4-p2');
                  } else {
                    setPositionTargetPageId(currentMetrics.currentPageId || 'm1-p1');
                  }
                }}
                className="px-4 py-3 rounded-xl bg-brand-yellow text-brand-blue text-sm font-bold hover:brightness-95 inline-flex items-center gap-2 min-h-[46px]"
              >
                <Compass className="w-4 h-4" />
                <span>Sync / Set Current Position</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const nextOpen = !recoveryOpen;
                  setRecoveryOpen(nextOpen);
                  if (nextOpen) {
                    if (recoveryTab === 'position') setRecoveryTab('snapshots');
                    setManualSelectedPageIds([...(drawerTrainee.completedPageIds || [])]);
                    void loadDrawerHistory(drawerUser.email);
                  }
                }}
                className="px-4 py-3 rounded-xl bg-brand-blue text-white text-sm font-bold hover:bg-brand-blue-dark inline-flex items-center gap-2 min-h-[46px]"
              >
                <History className="w-4 h-4 text-brand-yellow" />
                <span>Adjust / Restore Progress</span>
              </button>
              <button
                type="button"
                onClick={() => setResetConfirmTarget(drawerUser)}
                className="px-4 py-3 rounded-xl bg-white border border-brand-border text-sm font-bold text-brand-blue hover:bg-brand-yellow hover:border-brand-yellow inline-flex items-center gap-2 min-h-[46px]"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset This Trainee Only</span>
              </button>
            </div>

            {recoveryFeedback && (
              <div
                role="status"
                className={`rounded-xl p-3.5 text-xs font-bold border flex items-center justify-between gap-2 ${
                  recoveryFeedback.ok
                    ? 'bg-brand-yellow-soft border-brand-yellow text-brand-blue'
                    : 'bg-brand-blue text-brand-yellow border-brand-blue'
                }`}
              >
                <span>{recoveryFeedback.message}</span>
                <button
                  type="button"
                  onClick={() => setRecoveryFeedback(null)}
                  className="underline text-[11px]"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Confirmation-Guarded Trainer Adjust / Restore Progress Panel */}
            {recoveryOpen && (
              <div className="rounded-2xl border-2 border-brand-blue bg-white p-5 space-y-4 shadow-card">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-border pb-3">
                  <div>
                    <h3 className="text-[17px] font-bold text-brand-blue flex items-center gap-2">
                      <History className="w-4 h-4" />
                      <span>Adjust / Restore Progress ({normalizeEmail(drawerUser.email)})</span>
                    </h3>
                    <p className="text-xs text-brand-muted mt-0.5">
                      Restore an automatic Supabase history snapshot or manually recover modules/pages without inventing fake quiz scores.
                    </p>
                  </div>
                  <div className="inline-flex p-1 rounded-xl bg-brand-blue-tint border border-brand-border gap-1">
                    <button
                      type="button"
                      onClick={() => setRecoveryTab('snapshots')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                        recoveryTab === 'snapshots'
                          ? 'bg-brand-blue text-white'
                          : 'text-brand-muted hover:text-brand-blue'
                      }`}
                    >
                      History Snapshots ({historyEntries.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRecoveryTab('manual');
                        setManualSelectedPageIds([...(drawerTrainee.completedPageIds || [])]);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                        recoveryTab === 'manual'
                          ? 'bg-brand-blue text-white'
                          : 'text-brand-muted hover:text-brand-blue'
                      }`}
                    >
                      Manual Page Recovery
                    </button>
                    <button
                      type="button"
                      onClick={() => setRecoveryTab('position')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                        recoveryTab === 'position'
                          ? 'bg-brand-blue text-white'
                          : 'text-brand-muted hover:text-brand-blue'
                      }`}
                    >
                      Sync Current Position
                    </button>
                  </div>
                </div>

                {recoveryTab === 'position' ? (
                  <div className="space-y-4">
                    <div className="rounded-xl bg-brand-blue-tint border border-brand-border p-3.5 text-xs text-brand-blue space-y-1">
                      <div className="font-bold">
                        Safe Position Alignment (Zero Fabricated Quiz Scores)
                      </div>
                      <p className="text-brand-muted leading-relaxed">
                        Unlocks prerequisite modules/pages up to the trainee&apos;s current active step with metadata flag{' '}
                        <span className="font-mono text-brand-blue">source: &apos;trainer_position_sync&apos;</span>. Existing real quiz attempts are preserved untouched, and pages without attempts show{' '}
                        <strong>Awaiting full quiz log from trainee device</strong> until the trainee opens the app on their device.
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPositionTargetPageId('m5-p2');
                          setPositionReason(
                            'Aligned Kalkidan to M5 · Page 2 (M1–M4 + M5·P1) — awaiting full quiz log from trainee device'
                          );
                        }}
                        className="px-3 py-1.5 rounded-lg border border-brand-border bg-brand-yellow-soft text-xs font-bold text-brand-blue hover:bg-brand-yellow"
                      >
                        Preset: Unlock through M5 · Page 2 (22/42 · 52%)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPositionTargetPageId('m4-p2');
                          setPositionReason(
                            'Aligned Abel to M4 · Page 2 (M1–M3 + M4·P1) — preserving existing quiz attempts; awaiting full quiz log from trainee device'
                          );
                        }}
                        className="px-3 py-1.5 rounded-lg border border-brand-border bg-brand-blue-tint text-xs font-bold text-brand-blue hover:bg-brand-yellow"
                      >
                        Preset: Unlock through M4 · Page 2 (18/42 · 43%)
                      </button>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <RadioDropdown
                        label="Target Active Step (Trainee Resumes Here)"
                        value={positionTargetPageId}
                        onChange={(val) => setPositionTargetPageId(val)}
                        options={orderedCurriculumPages.map((p) => ({
                          value: p.id,
                          label: p.label,
                        }))}
                      />
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold uppercase text-brand-blue">
                          Sync Audit Note
                        </label>
                        <input
                          type="text"
                          value={positionReason}
                          onChange={(e) => setPositionReason(e.target.value)}
                          placeholder="Reason for position sync"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-sm"
                        />
                      </div>
                    </div>

                    {(() => {
                      const prereqIds = getPrerequisitePageIdsForTarget(positionTargetPageId);
                      const targetMeta = orderedCurriculumPages.find(
                        (p) => p.id === positionTargetPageId
                      );
                      const totalCount = orderedCurriculumPages.length || 42;
                      const pct = Math.round((prereqIds.length / totalCount) * 100);
                      return (
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          <span className="text-xs text-brand-muted">
                            Target: <strong>{targetMeta?.label || positionTargetPageId}</strong> · Marks{' '}
                            <strong>
                              {prereqIds.length}/{totalCount} ({pct}%)
                            </strong>{' '}
                            prerequisite pages unlocked via <span className="font-mono">trainer_position_sync</span>.
                          </span>
                          <button
                            type="button"
                            disabled={prereqIds.length === 0 || !positionReason.trim()}
                            onClick={() => setPositionConfirmOpen(true)}
                            className="px-4 py-2.5 rounded-xl bg-brand-yellow text-brand-blue text-xs font-bold hover:brightness-95 disabled:opacity-45 disabled:cursor-not-allowed"
                          >
                            Review &amp; Sync Position
                          </button>
                        </div>
                      );
                    })()}
                  </div>
                ) : recoveryTab === 'snapshots' ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-brand-muted">
                        Automatic BEFORE UPDATE / DELETE backups from trainee_progress_history
                      </span>
                      <button
                        type="button"
                        disabled={historyLoading}
                        onClick={() => void loadDrawerHistory(drawerUser.email)}
                        className="px-3 py-1 rounded-lg border border-brand-border text-xs font-bold text-brand-blue hover:bg-brand-blue-tint inline-flex items-center gap-1"
                      >
                        <RefreshCw className={`w-3 h-3 ${historyLoading ? 'animate-spin' : ''}`} />
                        <span>Refresh Snapshots</span>
                      </button>
                    </div>

                    {historyError && (
                      <div className="rounded-xl border border-brand-blue/25 bg-brand-blue-tint p-3 text-xs text-brand-blue">
                        {historyError}
                      </div>
                    )}

                    {historyLoading ? (
                      <div className="py-4 text-xs text-brand-muted">Loading snapshots...</div>
                    ) : historyEntries.length === 0 ? (
                      <div className="rounded-xl border border-brand-border bg-brand-blue-tint/40 p-4 text-xs text-brand-muted">
                        No backup snapshots recorded yet for {normalizeEmail(drawerUser.email)}. Every update/reset creates one automatically once the history trigger migration is active.
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                        {historyEntries.map((entry) => {
                          const snapState = {
                            ...createDefaultLearnerState(drawerUser.email, drawerUser),
                            ...entry.progressJson,
                            userEmail: normalizeEmail(drawerUser.email),
                          };
                          const snapMetrics = computeTraineeProgressMetrics(snapState, liveModules);
                          return (
                            <div
                              key={entry.id}
                              className="rounded-xl border border-brand-border bg-brand-blue-tint/30 p-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                            >
                              <div className="space-y-0.5">
                                <div className="font-bold text-brand-blue flex flex-wrap items-center gap-2">
                                  <span>{formatDateTime(entry.createdAt)}</span>
                                  <span className="px-2 py-0.5 rounded-full bg-brand-yellow text-brand-blue text-[11px]">
                                    {snapMetrics.passedCount}/{snapMetrics.totalPages} passed · {snapMetrics.currentStepLabel}
                                  </span>
                                </div>
                                <div className="text-brand-muted">
                                  {entry.reason || 'Auto-snapshot before progress update'}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => setSnapshotConfirmEntry(entry)}
                                className="px-3.5 py-1.5 rounded-lg bg-brand-blue text-white font-bold hover:bg-brand-blue-dark shrink-0"
                              >
                                Restore Snapshot
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-wrap gap-2">
                      {[1, 2, 3, 4].map((upToMod) => (
                        <button
                          key={upToMod}
                          type="button"
                          onClick={() => {
                            const ids = liveModules
                              .filter((m) => m.number <= upToMod)
                              .flatMap((m) => m.pages.map((p) => p.id));
                            setManualSelectedPageIds((prev) =>
                              Array.from(new Set([...prev, ...ids]))
                            );
                          }}
                          className="px-3 py-1.5 rounded-lg border border-brand-border bg-brand-blue-tint/50 text-xs font-bold text-brand-blue hover:bg-brand-yellow"
                        >
                          Select Modules 1–{upToMod} Passed
                        </button>
                      ))}
                    </div>

                    <div className="grid sm:grid-cols-2 gap-2.5 max-h-[240px] overflow-y-auto pr-1">
                      {liveModules.map((mod) => {
                        const modPageIds = mod.pages.map((p) => p.id);
                        const allModChecked = modPageIds.every((id) =>
                          manualSelectedPageIds.includes(id)
                        );
                        return (
                          <div
                            key={mod.id}
                            className="rounded-xl border border-brand-border p-3 space-y-2 text-xs"
                          >
                            <label className="flex items-center justify-between gap-2 font-bold text-brand-blue cursor-pointer">
                              <span className="truncate">
                                M{mod.number}: {mod.title}
                              </span>
                              <input
                                type="checkbox"
                                checked={allModChecked}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setManualSelectedPageIds((prev) =>
                                      Array.from(new Set([...prev, ...modPageIds]))
                                    );
                                  } else {
                                    const setMod = new Set(modPageIds);
                                    setManualSelectedPageIds((prev) =>
                                      prev.filter((id) => !setMod.has(id))
                                    );
                                  }
                                }}
                                className="w-4 h-4 accent-brand-blue shrink-0"
                              />
                            </label>
                            <div className="space-y-1 pl-1">
                              {mod.pages.map((p) => (
                                <label
                                  key={p.id}
                                  className="flex items-center gap-2 text-[11px] text-brand-ink cursor-pointer"
                                >
                                  <input
                                    type="checkbox"
                                    checked={manualSelectedPageIds.includes(p.id)}
                                    onChange={(e) => {
                                      if (e.target.checked) {
                                        setManualSelectedPageIds((prev) =>
                                          Array.from(new Set([...prev, p.id]))
                                        );
                                      } else {
                                        setManualSelectedPageIds((prev) =>
                                          prev.filter((id) => id !== p.id)
                                        );
                                      }
                                    }}
                                    className="w-3.5 h-3.5 accent-brand-blue shrink-0"
                                  />
                                  <span className="truncate">
                                    P{p.pageNumber}. {p.title}
                                  </span>
                                </label>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold uppercase text-brand-blue">
                        Required Recovery Note *
                      </label>
                      <input
                        type="text"
                        value={manualReason}
                        onChange={(e) => setManualReason(e.target.value)}
                        placeholder="Manual recovery after reload-revert bug"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-sm"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-1">
                      <span className="text-xs text-brand-muted">
                        Selected: <strong>{manualSelectedPageIds.length}</strong> pages (existing quiz attempts kept intact; zero fake scores added)
                      </span>
                      <button
                        type="button"
                        disabled={!manualReason.trim() || manualSelectedPageIds.length === 0}
                        onClick={() => setManualConfirmOpen(true)}
                        className="px-4 py-2.5 rounded-xl bg-brand-yellow text-brand-blue text-xs font-bold hover:brightness-95 disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        Review &amp; Apply Recovery
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Top Drawer Location, Progress Bar, Avg Quiz & Last Active Strip */}
            {(() => {
              const drawerSum = computeTraineeProgressMetrics(drawerTrainee, liveModules);
              const drawerRelAgo = formatRelativeAgo(drawerSum.lastActiveAt);
              return (
                <div className="space-y-6">
                  {drawerSum.awaitingQuizLogCount > 0 && (
                    <div className="rounded-xl border border-brand-yellow bg-brand-yellow-soft px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-brand-blue">
                      <span className="font-bold">
                        Awaiting full quiz log from trainee device · {drawerSum.awaitingQuizLogCount} page
                        {drawerSum.awaitingQuizLogCount === 1 ? '' : 's'} unlocked via trainer position sync
                      </span>
                      <span className="text-brand-muted">
                        Real quiz scores auto-merge when trainee opens the LMS on their device.
                      </span>
                    </div>
                  )}
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="rounded-xl border border-brand-border bg-white p-4">
                      <div className="text-[11px] font-bold uppercase text-brand-muted">
                        Current Step (Reached)
                      </div>
                      <div className="mt-1 text-base font-bold text-brand-blue">
                        {drawerSum.currentStepLabel}
                      </div>
                      <div className="text-xs text-brand-muted truncate mt-0.5">
                        {drawerSum.currentPageTitle || 'Active Step'}
                      </div>
                    </div>

                    <div className="rounded-xl border border-brand-border bg-white p-4">
                      <div className="text-[11px] font-bold uppercase text-brand-muted">
                        Passed / %
                      </div>
                      <div className="mt-1 text-base font-bold text-brand-blue">
                        {drawerSum.passedCount}/{drawerSum.totalPages} pages ({drawerSum.overallPct}%)
                      </div>
                      <div className="w-full h-2 rounded-full bg-brand-blue-tint overflow-hidden mt-2">
                        <div
                          className="h-full bg-brand-yellow"
                          style={{ width: `${drawerSum.overallPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="rounded-xl border border-brand-border bg-white p-4">
                      <div className="text-[11px] font-bold uppercase text-brand-muted">
                        Avg Quiz Score
                      </div>
                      <div className="mt-1 text-xl font-bold text-brand-blue">
                        {drawerSum.avgQuizScore !== null ? `${drawerSum.avgQuizScore}%` : '—'}
                      </div>
                      <div className="text-xs text-brand-muted mt-0.5">
                        {drawerSum.submittedAttemptsCount > 0
                          ? `${drawerSum.submittedAttemptsCount} attempt${
                              drawerSum.submittedAttemptsCount === 1 ? '' : 's'
                            } · ${drawerSum.progressState}`
                          : drawerSum.progressState}
                      </div>
                    </div>

                    <div className="rounded-xl border border-brand-border bg-white p-4">
                      <div className="text-[11px] font-bold uppercase text-brand-muted">
                        Last Active (EAT)
                      </div>
                      <div className="mt-1 text-xs font-mono font-bold text-brand-blue">
                        {drawerSum.lastActiveAt
                          ? formatDateTime(drawerSum.lastActiveAt)
                          : 'Not Started'}
                      </div>
                      <div className="text-[11px] text-brand-muted mt-0.5">
                        {drawerRelAgo || 'No submitted activity yet'}
                      </div>
                    </div>
                  </div>

                  {/* Per-Module & Per-Page Status Breakdown */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-[18px] font-bold text-brand-blue">
                        Modules 1–9 Breakdown ({drawerSum.passedCount}/{drawerSum.totalPages} Passed)
                      </h3>
                      <span className="text-xs font-bold text-brand-blue">
                        {drawerSum.completedModulesCount}/{liveModules.length} Modules Complete
                      </span>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-3 max-h-[380px] overflow-y-auto pr-1">
                      {drawerSum.moduleBreakdown.map((mod) => (
                        <div
                          key={mod.moduleId}
                          className="rounded-xl border border-brand-border bg-white p-3.5 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs font-bold text-brand-blue">
                            <span className="truncate">
                              M{mod.moduleNumber}: {mod.title}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-brand-blue-tint text-brand-blue text-[11px] font-bold shrink-0">
                              {mod.passedCount} / {mod.totalPages} passed
                            </span>
                          </div>
                          <div className="space-y-1">
                            {mod.pages.map((p) => (
                              <div
                                key={p.pageId}
                                className="flex items-center justify-between gap-2 text-xs py-1.5 px-2.5 rounded-lg bg-brand-blue-tint/45"
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="truncate font-semibold text-brand-ink">
                                    P{p.pageNumber}. {p.title}
                                  </div>
                                  {p.hasQuiz && (
                                    <div className="text-[10px] text-brand-muted font-mono">
                                      {p.attemptsCount > 0
                                        ? `Best: ${p.bestScorePct ?? 0}% · ${p.attemptsCount} attempt${
                                            p.attemptsCount === 1 ? '' : 's'
                                          }`
                                        : p.awaitingDeviceQuizLog
                                        ? 'Awaiting full quiz log from trainee device'
                                        : 'Best: — · 0 attempts'}
                                    </div>
                                  )}
                                </div>
                                <span
                                  className={`px-2 py-0.5 rounded-full font-bold shrink-0 inline-flex items-center gap-1 ${
                                    p.status === 'Passed'
                                      ? 'bg-brand-yellow text-brand-blue'
                                      : p.status === 'Current'
                                      ? 'bg-brand-blue text-white'
                                      : 'bg-white border border-brand-border text-brand-muted'
                                  }`}
                                >
                                  {p.status === 'Passed' && (
                                    <CheckCircle2 className="w-3 h-3" />
                                  )}
                                  {p.status === 'Locked' && <Lock className="w-3 h-3" />}
                                  <span>{p.status}</span>
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Shadowing & Pre-Release Approvals inside Drawer */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[18px] font-bold text-brand-blue flex items-center gap-2">
                  <ClipboardCheck className="w-5 h-5" />
                  <span>Shadowing &amp; Release Approvals</span>
                </h3>
                <label className="inline-flex items-center gap-2 text-xs font-bold text-brand-blue cursor-pointer">
                  <input
                    type="checkbox"
                    checked={drawerTrainee.reverseShadowingTrainerApproved}
                    onChange={(e) =>
                      setTraineeReverseShadowingApproved(drawerUser.email, e.target.checked)
                    }
                    className="w-4 h-4 accent-brand-blue"
                  />
                  <span>Day 14 Reverse Shadowing Approved</span>
                </label>
              </div>
              {drawerTrainee.shadowingLogs.length === 0 ? (
                <div className="rounded-xl border border-brand-border bg-brand-blue-tint/40 p-4 text-xs text-brand-muted">
                  No Day 13 live shadowing entries logged yet by {drawerUser.email}.
                </div>
              ) : (
                <div className="space-y-2">
                  {drawerTrainee.shadowingLogs.map((log) => (
                    <div
                      key={log.id}
                      className="rounded-xl border border-brand-border bg-white p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <strong className="font-mono text-brand-blue">
                          {log.bookingRef} · {log.platform}
                        </strong>
                        <div className="text-brand-ink mt-0.5">{log.notes}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          toggleTraineeShadowingApproval(drawerUser.email, log.id)
                        }
                        className={`px-3 py-1.5 rounded-lg font-bold ${
                          log.approved
                            ? 'bg-brand-yellow text-brand-blue'
                            : 'bg-brand-blue text-white'
                        }`}
                      >
                        {log.approved ? 'Shadowing Approved ✓' : 'Approve Shadowing'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Real Platform Accounts Provisioning */}
            <div className="space-y-3">
              <h3 className="text-[18px] font-bold text-brand-blue flex items-center gap-2">
                <KeyRound className="w-5 h-5" />
                <span>Real Platform Account Readiness</span>
              </h3>
              <div className="grid sm:grid-cols-3 gap-4">
                {REAL_PLATFORMS.map((p) => {
                  const acct = drawerTrainee.platformAccounts[p.id];
                  return (
                    <div
                      key={p.id}
                      className="rounded-xl border border-brand-border bg-white p-4 space-y-3"
                    >
                      <div className="font-bold text-brand-blue text-sm">{p.shortName}</div>
                      <input
                        type="text"
                        value={acct.loginEmail}
                        onChange={(e) =>
                          updateTraineePlatformLoginEmail(
                            drawerUser.email,
                            p.id,
                            e.target.value
                          )
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-brand-border text-xs font-mono"
                      />
                      <RadioDropdown
                        label="Status"
                        value={acct.status}
                        onChange={(val) =>
                          updateTraineePlatformStatus(
                            drawerUser.email,
                            p.id,
                            val as AccountProvisionStatus
                          )
                        }
                        options={[
                          { value: 'Pending Admin Setup', label: 'Pending Admin Setup' },
                          { value: 'Account Created', label: 'Account Created' },
                          { value: 'Verified', label: 'Verified' },
                        ]}
                      />
                      <label className="flex items-center gap-2 text-xs font-bold text-brand-blue cursor-pointer">
                        <input
                          type="checkbox"
                          checked={acct.trainerVerified}
                          onChange={(e) =>
                            updateTraineePlatformVerified(
                              drawerUser.email,
                              p.id,
                              e.target.checked
                            )
                          }
                          className="w-4 h-4 accent-brand-blue"
                        />
                        <span>Practical Sign-Off</span>
                      </label>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Per-Lesson Attempts & 50-Question Bank Cycles */}
            <div className="space-y-3">
              <h3 className="text-[18px] font-bold text-brand-blue">
                Attempt History &amp; Unseen Questions per 50-Question Bank
              </h3>
              <div className="rounded-2xl border border-brand-border overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-brand-blue-tint border-b border-brand-border text-brand-blue">
                      <tr>
                        <th className="py-3 px-4 font-bold">Lesson</th>
                        <th className="py-3 px-4 font-bold">Attempts</th>
                        <th className="py-3 px-4 font-bold">Unseen</th>
                        <th className="py-3 px-4 font-bold">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-brand-border">
                      {quizLessons.map((item) => {
                        const prog = drawerTrainee.lessonProgress[item.id];
                        const bank = liveQuestionBanks[item.id] || [];
                        const unseen = getUnseenQuestionCount(bank, prog);
                        const attempts =
                          prog?.attempts && prog.attempts.length > 0
                            ? prog.attempts
                            : drawerTrainee.quizAttempts?.[item.id]
                            ? [drawerTrainee.quizAttempts[item.id]]
                            : [];
                        const hasUnhydratedRecovered = attempts.some(
                          (att) =>
                            isTrainerRecoveredAttempt(att) &&
                            !(att.answers?.length) &&
                            !(att.questions?.length)
                        );
                        const hasAnyRecovered = attempts.some((att) =>
                          isTrainerRecoveredAttempt(att)
                        );

                        return (
                          <React.Fragment key={item.id}>
                            <tr>
                              <td className="py-3 px-4 font-semibold text-brand-blue">
                                <div>{item.label}</div>
                                {hasAnyRecovered && (
                                  <span className="mt-1 inline-block px-2 py-0.5 rounded-full bg-brand-yellow-soft border border-brand-yellow text-[10px] font-bold text-brand-blue">
                                    Recovered 10/10 by Trainer
                                  </span>
                                )}
                              </td>
                              <td className="py-3 px-4">
                                {attempts.length === 0 ? (
                                  <span className="text-brand-muted text-xs">—</span>
                                ) : (
                                  <div className="flex flex-wrap gap-1">
                                    {attempts.map((att) => {
                                      const attKey = `${item.id}:${att.attemptNumber}`;
                                      const isExpanded = expandedAttemptKey === attKey;
                                      const missedCountForAtt =
                                        (att.missedQuestionIds || []).length;
                                      return (
                                        <button
                                          key={att.attemptNumber}
                                          type="button"
                                          onClick={() =>
                                            setExpandedAttemptKey(isExpanded ? null : attKey)
                                          }
                                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold transition-all ${
                                            att.passed
                                              ? 'bg-brand-yellow text-brand-blue'
                                              : 'bg-brand-blue text-white'
                                          }`}
                                          title="Click to inspect attempt details"
                                        >
                                          #{att.attemptNumber}: {att.scoreCount}/
                                          {att.totalCount || 10}
                                          {missedCountForAtt > 0
                                            ? ` (${missedCountForAtt} missed)`
                                            : ''}
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                              </td>
                              <td className="py-3 px-4 font-mono text-xs font-bold text-brand-blue">
                                {unseen}/{bank.length}
                              </td>
                              <td className="py-3 px-4">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {hasUnhydratedRecovered && (
                                    <button
                                      type="button"
                                      disabled={hydratingLessonId === item.id}
                                      onClick={async () => {
                                        setHydratingLessonId(item.id);
                                        const res = await hydrateTrainerRecoveredEntry(
                                          drawerUser.email,
                                          item.id
                                        );
                                        setHydratingLessonId(null);
                                        setRecoveryFeedback({
                                          ok: res.ok,
                                          message:
                                            res.message ||
                                            (res.ok
                                              ? `Hydrated 10 bank questions for ${item.id}.`
                                              : 'Hydration failed.'),
                                        });
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-brand-yellow text-brand-blue text-xs font-bold hover:brightness-95 disabled:opacity-60"
                                    >
                                      {hydratingLessonId === item.id
                                        ? 'Hydrating...'
                                        : 'Hydrate 10 Questions'}
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      resetTraineeLessonBank(drawerUser.email, item.id)
                                    }
                                    className="px-2.5 py-1 rounded-lg border border-brand-border text-xs font-bold text-brand-blue hover:bg-brand-blue-tint"
                                  >
                                    Reset Lesson Bank
                                  </button>
                                </div>
                              </td>
                            </tr>
                            {attempts.map((att) => {
                              const attKey = `${item.id}:${att.attemptNumber}`;
                              if (expandedAttemptKey !== attKey) return null;
                              const isRec = isTrainerRecoveredAttempt(att);
                              const hasStoredQuestions =
                                (att.answers?.length || 0) > 0 ||
                                (att.questions?.length || 0) > 0;
                              const missedDetails = (att.missedQuestionIds || []).map((qid) => {
                                const qObj = bank.find((q) => q.id === qid);
                                return {
                                  id: qid,
                                  stem: qObj?.stem || qid,
                                };
                              });
                              return (
                                <tr key={attKey} className="bg-brand-blue-tint/40">
                                  <td colSpan={4} className="px-4 py-3 text-xs space-y-1.5">
                                    <div className="font-bold text-brand-blue flex flex-wrap items-center gap-2">
                                      <span>
                                        Attempt #{att.attemptNumber} ({att.pct}%) ·{' '}
                                        {formatDateTime(att.submittedAt || att.attemptedAt)}
                                      </span>
                                      {isRec && (
                                        <span className="px-2 py-0.5 rounded-full bg-brand-yellow-soft border border-brand-yellow text-[10px] font-bold text-brand-blue">
                                          Recovered 10/10 by Trainer
                                        </span>
                                      )}
                                    </div>
                                    {isRec && !hasStoredQuestions ? (
                                      <div className="text-brand-muted">
                                        Recovered 10/10 entry with empty questions/answers. Click{' '}
                                        <strong className="text-brand-blue">Hydrate 10 Questions</strong>{' '}
                                        to populate 10 real questions from /src/data/questions/.
                                      </div>
                                    ) : missedDetails.length === 0 ? (
                                      <div className="text-brand-blue font-semibold">
                                        100% score — zero missed questions.
                                      </div>
                                    ) : (
                                      <ul className="space-y-1">
                                        {missedDetails.map((md) => (
                                          <li key={md.id} className="text-brand-ink">
                                            <span className="font-mono font-bold text-brand-blue mr-1.5">
                                              [{md.id}]
                                            </span>
                                            {md.stem}
                                          </li>
                                        ))}
                                      </ul>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CREATE / EDIT USER MODAL */}
      {userModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-blue/40 backdrop-blur-[1px]">
          <div className="w-full max-w-md rounded-2xl bg-white border border-brand-border shadow-2xl overflow-hidden">
            <div className="bg-brand-blue px-6 py-5 flex items-center justify-between text-white">
              <div className="flex items-center gap-2.5">
                <UserCheck className="w-5 h-5 text-brand-yellow" />
                <h2 className="text-lg font-bold text-white">
                  {editingUser ? 'Edit User Account' : 'Create Authorized User'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setUserModalOpen(false)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveUserModal} className="p-6 space-y-4" noValidate>
              <div>
                <label className="text-xs font-bold uppercase text-brand-blue block mb-1.5">
                  Full Name {editingUser ? '*' : '(Optional — defaults from email)'}
                </label>
                <input
                  type="text"
                  required={Boolean(editingUser)}
                  value={formFullName}
                  onChange={(e) => setFormFullName(e.target.value)}
                  placeholder="e.g., Dawit Haile"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-[15px]"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-brand-blue block mb-1.5">
                  Email Address * (Any Domain Allowed)
                </label>
                <input
                  type="email"
                  required
                  disabled={Boolean(editingUser)}
                  aria-invalid={Boolean(formEmailTouched && !formEmailValidation.valid)}
                  value={formEmail}
                  onChange={(e) => {
                    setFormEmail(sanitizeEmailInput(e.target.value));
                    if (formError) setFormError(null);
                  }}
                  onBlur={() => {
                    setFormEmailTouched(true);
                    setFormEmail((prev) => sanitizeEmailInput(prev));
                  }}
                  placeholder="e.g., specialist@gmail.com or name@guzogo.com"
                  className={`w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-[15px] ${
                    editingUser ? 'bg-brand-blue-tint text-brand-muted cursor-not-allowed' : ''
                  }`}
                />
                {!editingUser && formEmailTouched && !formEmailValidation.valid && (
                  <p className="mt-1.5 text-xs font-semibold text-brand-blue flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{formEmailValidation.error}</span>
                  </p>
                )}
                {!editingUser && formEmailValidation.valid && formEmailValidation.hint && (
                  <div className="mt-1.5 text-xs text-brand-muted flex items-center justify-between gap-2">
                    <span>{formEmailValidation.hint}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const fixedDomain = formEmailValidation.hint!
                          .replace('Did you mean @', '')
                          .replace('?', '');
                        const [local] = formEmailValidation.sanitized.split('@');
                        setFormEmail(`${local}@${fixedDomain}`);
                      }}
                      className="font-bold text-brand-blue underline shrink-0"
                    >
                      Fix
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold uppercase text-brand-blue block mb-1.5">
                    Role
                  </label>
                  <div className="space-y-2">
                    {(['trainee', 'trainer'] as const).map((r) => (
                      <label
                        key={r}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer text-sm font-bold capitalize ${
                          formRole === r
                            ? 'border-brand-blue bg-brand-blue-tint text-brand-blue'
                            : 'border-brand-border text-brand-muted'
                        }`}
                      >
                        <input
                          type="radio"
                          name="user-role"
                          checked={formRole === r}
                          onChange={() => setFormRole(r)}
                          className="accent-brand-blue"
                        />
                        <span>{r}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase text-brand-blue block mb-1.5">
                    OTP Access Status
                  </label>
                  <div className="space-y-2">
                    {(['Active', 'Inactive'] as const).map((st) => (
                      <label
                        key={st}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer text-sm font-bold ${
                          formStatus === st
                            ? 'border-brand-blue bg-brand-yellow-soft text-brand-blue'
                            : 'border-brand-border text-brand-muted'
                        }`}
                      >
                        <input
                          type="radio"
                          name="user-status"
                          checked={formStatus === st}
                          onChange={() => setFormStatus(st)}
                          className="accent-brand-blue"
                        />
                        <span>{st}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-brand-blue block mb-1.5">
                  Cohort / Department Note (Optional)
                </label>
                <input
                  type="text"
                  value={formCohortNote}
                  onChange={(e) => setFormCohortNote(e.target.value)}
                  placeholder="e.g., Cohort Feb 2026 — Night Shift CX"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-[15px]"
                />
              </div>

              {formError && (
                <div className="p-3 rounded-xl bg-brand-blue-tint border border-brand-blue/20 text-xs font-semibold text-brand-blue flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setUserModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-brand-border text-sm font-bold text-brand-blue hover:bg-brand-blue-tint"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    isSavingUser ||
                    (!editingUser && !formEmailValidation.valid) ||
                    (Boolean(editingUser) && !formFullName.trim())
                  }
                  className="px-5 py-2.5 rounded-xl bg-brand-blue text-white text-sm font-bold hover:bg-brand-blue-dark disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  {isSavingUser
                    ? 'Saving...'
                    : editingUser
                    ? 'Save Changes'
                    : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RESTORE SNAPSHOT CONFIRMATION MODAL */}
      {snapshotConfirmEntry && drawerUser && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-brand-blue/45 backdrop-blur-[1px]">
          <div className="w-full max-w-md rounded-2xl bg-white border border-brand-border shadow-2xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-brand-blue">Restore Progress Snapshot?</h3>
            <p className="text-sm text-brand-muted leading-relaxed">
              This will restore snapshot <strong>#{snapshotConfirmEntry.id}</strong> (saved{' '}
              <strong>{formatDateTime(snapshotConfirmEntry.createdAt)}</strong>) strictly for{' '}
              <strong>{drawerUser.fullName}</strong> (
              <span className="font-mono text-brand-blue">{normalizeEmail(drawerUser.email)}</span>
              ). A backup of the current row will be saved automatically first.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isRestoringSnapshot}
                onClick={() => setSnapshotConfirmEntry(null)}
                className="px-4 py-2 rounded-xl border border-brand-border text-sm font-bold text-brand-blue"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isRestoringSnapshot}
                onClick={async () => {
                  setIsRestoringSnapshot(true);
                  const res = await restoreTraineeSnapshot(
                    normalizeEmail(drawerUser.email),
                    snapshotConfirmEntry.progressJson,
                    `Restored snapshot #${snapshotConfirmEntry.id} (${snapshotConfirmEntry.reason || 'auto-backup'})`
                  );
                  setIsRestoringSnapshot(false);
                  setSnapshotConfirmEntry(null);
                  setRecoveryFeedback({
                    ok: res.ok,
                    message: res.ok
                      ? `Snapshot #${snapshotConfirmEntry.id} restored cleanly for ${normalizeEmail(drawerUser.email)}.`
                      : res.message,
                  });
                  if (res.ok) void loadDrawerHistory(drawerUser.email);
                }}
                className="px-4 py-2 rounded-xl bg-brand-blue text-white text-sm font-bold hover:bg-brand-blue-dark disabled:opacity-50"
              >
                {isRestoringSnapshot ? 'Restoring...' : 'Confirm Restore'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SYNC CURRENT POSITION CONFIRMATION MODAL */}
      {positionConfirmOpen && drawerUser && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-brand-blue/45 backdrop-blur-[1px]">
          {(() => {
            const prereqIds = getPrerequisitePageIdsForTarget(positionTargetPageId);
            const targetMeta = orderedCurriculumPages.find(
              (p) => p.id === positionTargetPageId
            );
            const totalCount = orderedCurriculumPages.length || 42;
            const pct = Math.round((prereqIds.length / totalCount) * 100);
            return (
              <div className="w-full max-w-md rounded-2xl bg-white border border-brand-border shadow-2xl p-6 space-y-4">
                <h3 className="text-lg font-bold text-brand-blue">
                  Sync Current Trainee Position?
                </h3>
                <p className="text-sm text-brand-muted leading-relaxed">
                  This will align <strong>{drawerUser.fullName}</strong> (
                  <span className="font-mono text-brand-blue">{normalizeEmail(drawerUser.email)}</span>
                  ) to resume at <strong>{targetMeta?.label || positionTargetPageId}</strong> (
                  <strong>
                    {prereqIds.length}/{totalCount} · {pct}%
                  </strong>
                  ), preserving all real quiz attempts with zero fabricated scores.
                </p>
                <div className="rounded-xl bg-brand-blue-tint p-3 text-xs text-brand-blue">
                  <strong>Note:</strong> {positionReason.trim()}
                </div>
                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    disabled={isApplyingPosition}
                    onClick={() => setPositionConfirmOpen(false)}
                    className="px-4 py-2 rounded-xl border border-brand-border text-sm font-bold text-brand-blue"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={isApplyingPosition}
                    onClick={async () => {
                      setIsApplyingPosition(true);
                      const res = await applyTrainerPositionSync(
                        normalizeEmail(drawerUser.email),
                        prereqIds,
                        positionReason.trim()
                      );
                      setIsApplyingPosition(false);
                      setPositionConfirmOpen(false);
                      setRecoveryFeedback({
                        ok: res.ok,
                        message: res.ok
                          ? `Synced ${normalizeEmail(drawerUser.email)} to ${targetMeta?.label || positionTargetPageId} (${prereqIds.length}/${totalCount}, ${pct}%).`
                          : res.message,
                      });
                      if (res.ok) {
                        void loadDrawerHistory(drawerUser.email);
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-brand-yellow text-brand-blue text-sm font-bold hover:brightness-95 disabled:opacity-50"
                  >
                    {isApplyingPosition ? 'Syncing to Supabase...' : 'Confirm Position Sync'}
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* MANUAL RECOVERY CONFIRMATION MODAL */}
      {manualConfirmOpen && drawerUser && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-brand-blue/45 backdrop-blur-[1px]">
          <div className="w-full max-w-md rounded-2xl bg-white border border-brand-border shadow-2xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-brand-blue">Apply Manual Page Recovery?</h3>
            <p className="text-sm text-brand-muted leading-relaxed">
              This will mark <strong>{manualSelectedPageIds.length}</strong> selected pages completed
              strictly for <strong>{drawerUser.fullName}</strong> (
              <span className="font-mono text-brand-blue">{normalizeEmail(drawerUser.email)}</span>
              ) without inventing any fake quiz attempt scores.
            </p>
            <div className="rounded-xl bg-brand-blue-tint p-3 text-xs text-brand-blue">
              <strong>Reason:</strong> {manualReason.trim()}
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isApplyingManual}
                onClick={() => setManualConfirmOpen(false)}
                className="px-4 py-2 rounded-xl border border-brand-border text-sm font-bold text-brand-blue"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isApplyingManual}
                onClick={async () => {
                  setIsApplyingManual(true);
                  const res = await applyTrainerManualRecovery(
                    normalizeEmail(drawerUser.email),
                    manualSelectedPageIds,
                    manualReason.trim()
                  );
                  setIsApplyingManual(false);
                  setManualConfirmOpen(false);
                  setRecoveryFeedback({
                    ok: res.ok,
                    message: res.ok
                      ? `Updated ${normalizeEmail(drawerUser.email)} cleanly (${manualReason.trim()}).`
                      : res.message,
                  });
                  if (res.ok) {
                    setManualReason('');
                    void loadDrawerHistory(drawerUser.email);
                  }
                }}
                className="px-4 py-2 rounded-xl bg-brand-yellow text-brand-blue text-sm font-bold hover:brightness-95 disabled:opacity-50"
              >
                {isApplyingManual ? 'Saving to Supabase...' : 'Confirm Recovery'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RESET SINGLE TRAINEE CONFIRMATION MODAL */}
      {resetConfirmTarget && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-brand-blue/45 backdrop-blur-[1px]">
          <div className="w-full max-w-md rounded-2xl bg-white border border-brand-border shadow-2xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-brand-blue">Reset This Trainee Only?</h3>
            <p className="text-sm text-brand-muted leading-relaxed">
              This will reset progress, quiz attempts, and unlocked modules back to{' '}
              <strong>Module 1 · Page 1 (0%)</strong> strictly for{' '}
              <strong>{resetConfirmTarget.fullName}</strong> (
              <span className="font-mono text-brand-blue">
                {normalizeEmail(resetConfirmTarget.email)}
              </span>
              ). All other students remain untouched.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isResettingSingle}
                onClick={() => setResetConfirmTarget(null)}
                className="px-4 py-2 rounded-xl border border-brand-border text-sm font-bold text-brand-blue"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isResettingSingle}
                onClick={async () => {
                  setIsResettingSingle(true);
                  await resetTraineeAccount(normalizeEmail(resetConfirmTarget.email));
                  setIsResettingSingle(false);
                  setResetConfirmTarget(null);
                }}
                className="px-4 py-2 rounded-xl bg-brand-blue text-white text-sm font-bold hover:bg-brand-blue-dark disabled:opacity-50"
              >
                {isResettingSingle ? 'Resetting...' : 'Confirm Reset'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE USER CONFIRMATION MODAL */}
      {deleteTargetUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-blue/40 backdrop-blur-[1px]">
          <div className="w-full max-w-md rounded-2xl bg-white border border-brand-border shadow-2xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-brand-blue">Remove User Access?</h3>
            <p className="text-sm text-brand-muted leading-relaxed">
              Deleting <strong>{deleteTargetUser.fullName}</strong> (
              <span className="font-mono">{deleteTargetUser.email}</span>) removes them from the
              authorized OTP directory immediately.
            </p>
            {deleteError && (
              <div className="p-3 rounded-xl bg-brand-blue-tint text-xs font-semibold text-brand-blue">
                {deleteError}
              </div>
            )}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTargetUser(null)}
                className="px-4 py-2 rounded-xl border border-brand-border text-sm font-bold text-brand-blue"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSavingUser}
                onClick={handleConfirmDeleteUser}
                className="px-4 py-2 rounded-xl bg-brand-blue text-white text-sm font-bold hover:bg-brand-blue-dark disabled:opacity-50"
              >
                {isSavingUser ? 'Deleting from Supabase...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
