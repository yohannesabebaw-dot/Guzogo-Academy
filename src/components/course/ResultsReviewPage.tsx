import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Lock,
  RotateCcw,
  Video,
} from 'lucide-react';
import { useLms } from '../../context/LmsContext';
import {
  getUnseenQuestionCount,
  isTrainerRecoveredAttempt,
  resolveAttemptQuestions,
} from '../../services/quizEngine';
import {
  CourseBridgeBanner,
  MilestoneCelebrationArt,
} from '../visuals/EditorialIllustrations';

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export const ResultsReviewPage: React.FC = () => {
  const {
    state,
    liveModules,
    liveQuestionBanks,
    isStrictLockedView,
    isModuleUnlocked,
    isPageUnlocked,
    openLessonPage,
    retakePageQuiz,
    advanceFromResults,
    openCurrentActiveStep,
  } = useLms();

  const [filter, setFilter] = useState<'all' | 'correct' | 'missed'>('all');
  const [saveUiState, setSaveUiState] = useState<'idle' | 'saving' | 'saved'>('idle');

  useEffect(() => {
    setSaveUiState('idle');
  }, [state.activePageId]);

  const mod = liveModules.find((m) => m.id === state.activeModuleId) || liveModules[0];
  const page = mod.pages.find((p) => p.id === state.activePageId) || mod.pages[0];
  const lessonProg = state.lessonProgress[page.id];
  const attempt =
    lessonProg?.attempts[lessonProg.attempts.length - 1] || state.quizAttempts[page.id];
  const bank = liveQuestionBanks[page.id] || [];
  const unseenLeft = getUnseenQuestionCount(bank, lessonProg);

  if (
    isStrictLockedView &&
    (!isModuleUnlocked(mod.number) || !isPageUnlocked(mod.id, page.id))
  ) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="rounded-2xl border-2 border-brand-border bg-white p-8 shadow-elevated text-center space-y-5">
          <Lock className="w-10 h-10 text-brand-blue mx-auto" />
          <h1>Results Page Locked</h1>
          <p className="text-[17px] text-brand-muted">
            Complete your current active page first before reviewing future module results.
          </p>
          <button
            type="button"
            onClick={openCurrentActiveStep}
            className="px-6 py-3 rounded-xl bg-brand-yellow text-brand-blue font-bold text-[15px]"
          >
            Return to Active Page
          </button>
        </div>
      </div>
    );
  }

  if (!page.quiz || !attempt) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="rounded-2xl border border-brand-border bg-white p-8 text-center space-y-5">
          <h2>No Quiz Attempt Found</h2>
          <p className="text-[17px] text-brand-muted">
            Confirm completion and submit the 10-question check on this page first.
          </p>
          <button
            type="button"
            onClick={() => openLessonPage(mod.id, page.id)}
            className="px-6 py-3 rounded-xl bg-brand-yellow text-brand-blue font-bold text-[15px]"
          >
            Go to Lesson Page
          </button>
        </div>
      </div>
    );
  }

  const questions = resolveAttemptQuestions(attempt, bank);
  const isRecoveredEntry = isTrainerRecoveredAttempt(attempt);
  const missedCount = Math.max(0, (attempt.totalCount || 10) - (attempt.scoreCount || 0));
  const signOffReq = page.quiz.requireTrainerPlatformSignOff;
  const signOffPending =
    isStrictLockedView && signOffReq && !state.platformAccounts[signOffReq].trainerVerified;

  const filteredQuestions = useMemo(() => {
    return questions
      .map((q, idx) => {
        const chosenIndex =
          attempt.answers?.[idx]?.selectedOptionIndex ??
          attempt.selectedIndices?.[idx] ??
          -1;
        return {
          q,
          idx,
          chosenIndex,
          isCorrect: chosenIndex === q.shuffledCorrectIndex,
        };
      })
      .filter((item) => {
        if (filter === 'correct') return item.isCorrect;
        if (filter === 'missed') return !item.isCorrect;
        return true;
      });
  }, [questions, attempt.answers, attempt.selectedIndices, filter]);

  const pageIdx = mod.pages.findIndex((p) => p.id === page.id);
  const isLastPageOfModule = pageIdx === mod.pages.length - 1;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Breadcrumb Back */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => openLessonPage(mod.id, page.id)}
          className="inline-flex items-center gap-2 text-sm font-bold text-brand-blue hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>
            Back to Module {mod.number} · Page {page.pageNumber}: {page.title}
          </span>
        </button>
        <span className="text-xs font-mono text-brand-muted">
          Attempt #{attempt.attemptNumber} · {attempt.attemptedAt}
        </span>
      </div>

      {/* Score Hero Banner */}
      <section
        className={`rounded-2xl p-6 sm:p-8 border-2 shadow-card space-y-4 ${
          attempt.passed
            ? 'bg-brand-blue text-white border-brand-blue'
            : 'bg-brand-yellow-soft text-brand-blue border-brand-yellow'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 flex-1 min-w-[260px]">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                  attempt.passed
                    ? 'bg-brand-yellow text-brand-blue'
                    : 'bg-brand-blue text-white'
                }`}
              >
                {attempt.passed ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Passed — Ready to Advance
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-3.5 h-3.5 text-brand-yellow" />
                    Needs Review — Retake With New Questions
                  </>
                )}
              </span>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold ${
                  attempt.passed
                    ? 'bg-white/15 text-white'
                    : 'bg-white text-brand-blue border border-brand-border'
                }`}
              >
                Attempt #{attempt.attemptNumber} · Round {attempt.round}
              </span>
              {isRecoveredEntry && (
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/15 text-brand-yellow border border-brand-yellow/40">
                  Recovered 10/10 by Trainer
                </span>
              )}
            </div>
            <h1 className={`pt-1 ${attempt.passed ? 'text-white' : 'text-brand-blue'}`}>
              Knowledge Check Results: {attempt.scoreCount} / {attempt.totalCount} ({attempt.pct}%)
            </h1>
            <p className={attempt.passed ? 'text-white/80 text-[17px]' : 'text-brand-ink text-[17px]'}>
              Module {mod.number} · {page.title} (Required: {attempt.requiredPct}%)
            </p>
          </div>
          <MilestoneCelebrationArt passed={attempt.passed} />
        </div>
      </section>

      {/* Summary KPI Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card">
          <div className="text-xs font-semibold text-brand-muted">Answered Correctly</div>
          <div className="text-2xl font-bold text-brand-blue mt-1">{attempt.scoreCount}</div>
        </div>
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card">
          <div className="text-xs font-semibold text-brand-muted">Missed Questions</div>
          <div className="text-2xl font-bold text-brand-blue mt-1">{missedCount}</div>
        </div>
        <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-card">
          <div className="text-xs font-semibold text-brand-muted">Score %</div>
          <div className="text-2xl font-bold text-brand-blue mt-1">{attempt.pct}%</div>
        </div>
        <div className="rounded-2xl border border-brand-yellow bg-brand-yellow-soft p-5 shadow-card">
          <div className="text-xs font-bold text-brand-blue">Unseen Questions Left</div>
          <div className="text-2xl font-bold text-brand-blue mt-1">
            {unseenLeft}/{bank.length}
          </div>
        </div>
      </section>

      {/* Filter Tabs (Radio Pill Group) */}
      <div
        role="radiogroup"
        aria-label="Filter Review Questions"
        className="inline-flex flex-wrap p-1.5 rounded-2xl bg-brand-blue-tint border border-brand-border gap-1"
      >
        {[
          { id: 'all', label: `All Questions (${questions.length})` },
          { id: 'correct', label: `Correct (${attempt.scoreCount})` },
          { id: 'missed', label: `Missed (${missedCount})` },
        ].map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setFilter(tab.id as 'all' | 'correct' | 'missed')}
              className={`px-4 py-2 rounded-xl text-sm font-bold transition-all min-h-[42px] ${
                active
                  ? 'bg-brand-blue text-white shadow-sm'
                  : 'text-brand-muted hover:text-brand-blue'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Question-by-Question Review Cards */}
      <div className="space-y-5">
        {questions.length === 0 ? (
          <div className="rounded-2xl border border-brand-border bg-brand-blue-tint/50 p-6 sm:p-8 space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-yellow text-brand-blue text-xs font-bold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Recovered 10/10 by Trainer</span>
            </div>
            <p className="text-[16px] text-brand-blue font-semibold pt-1">
              This 10/10 passing score was restored by a Trainer from your prior session.
            </p>
            <p className="text-sm text-brand-muted leading-relaxed">
              Your completion for Module {mod.number} · Page {page.pageNumber} is recorded and
              verified. You can continue straight to the next lesson below or retake anytime for
              fresh practice questions.
            </p>
          </div>
        ) : (
          filteredQuestions.map(({ q, idx, chosenIndex, isCorrect }) => (
          <article
            key={q.questionId}
            className={`rounded-2xl border p-6 sm:p-7 bg-white shadow-card space-y-4 ${
              isCorrect ? 'border-brand-border' : 'border-brand-blue/60'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-blue-tint text-brand-blue text-xs font-semibold">
                  {q.source === 'video' ? (
                    <Video className="w-3.5 h-3.5" />
                  ) : (
                    <BookOpen className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {q.source === 'video' ? 'Video' : 'Reading Material'}
                    {q.timestamp ? ` · ${q.timestamp}` : ''}
                  </span>
                </span>
                <span className="px-2.5 py-1 rounded-full bg-brand-blue-tint/70 text-brand-muted text-xs font-semibold capitalize">
                  {q.difficulty}
                </span>
              </div>

              <span
                className={`px-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1.5 ${
                  isCorrect
                    ? 'bg-brand-yellow-soft border border-brand-yellow text-brand-blue'
                    : 'bg-brand-blue text-white'
                }`}
              >
                {isCorrect ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Correct
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-3.5 h-3.5 text-brand-yellow" />
                    Missed
                  </>
                )}
              </span>
            </div>

            <h3 className="text-[18px] font-bold text-brand-blue leading-relaxed">
              {idx + 1}. {q.stem}
            </h3>

            <div className="space-y-2 text-[16px]">
              <div
                className={`p-3.5 rounded-xl border ${
                  isCorrect
                    ? 'bg-brand-yellow-soft border-brand-yellow text-brand-blue font-semibold'
                    : 'bg-brand-blue-tint border-brand-border text-brand-ink'
                }`}
              >
                <span className="font-bold">Your Answer: </span>
                {chosenIndex >= 0
                  ? `${LETTERS[chosenIndex]}. ${q.shuffledOptions[chosenIndex]}`
                  : 'No selection'}
              </div>

              {!isCorrect && (
                <div className="p-3.5 rounded-xl border border-brand-yellow bg-brand-yellow-soft text-brand-blue font-semibold">
                  <span className="font-bold">Correct Answer: </span>
                  {LETTERS[q.shuffledCorrectIndex]}. {q.shuffledOptions[q.shuffledCorrectIndex]}
                </div>
              )}
            </div>

            <div className="rounded-xl bg-brand-blue-tint/70 p-4 text-[16px] text-brand-ink leading-[1.65]">
              <strong className="text-brand-blue">Explanation: </strong>
              {q.explanation}
            </div>
          </article>
        ))
        )}
      </div>

      {/* Trainer Platform Sign-Off Reminder */}
      {attempt.passed && signOffPending && (
        <div className="rounded-2xl border border-brand-yellow bg-brand-yellow-soft p-5 text-[16px] text-brand-blue font-semibold">
          Quiz score passed! Ask your Trainer to mark your real{' '}
          <span className="underline">{signOffReq}</span> practical tasks verified in the Trainer
          Workspace before advancing to Module {mod.number + 1}.
        </div>
      )}

      {/* Illustrated Module Unlocked Transition Card */}
      {attempt.passed && isLastPageOfModule && mod.number < 9 && !signOffPending && (
        <CourseBridgeBanner
          nextTitle={`Module ${mod.number + 1} Unlocked!`}
          nextSubtitle={`Unlocks: ${mod.unlocksLabel}`}
        />
      )}

      {/* Bottom Action Bar */}
      <div className="rounded-2xl border border-brand-border bg-white p-5 flex flex-wrap items-center justify-between gap-4">
        {attempt.passed ? (
          <>
            <button
              type="button"
              onClick={() => openLessonPage(mod.id, page.id)}
              className="px-5 py-3 rounded-xl border border-brand-border text-[15px] font-bold text-brand-blue hover:bg-brand-blue-tint min-h-[48px]"
            >
              Review Reading &amp; Video
            </button>
            <button
              type="button"
              disabled={Boolean(signOffPending) || saveUiState === 'saving'}
              onClick={async () => {
                setSaveUiState('saving');
                const ok = await advanceFromResults(mod.id, page.id);
                setSaveUiState(ok ? 'saved' : 'idle');
              }}
              className={`px-7 py-3.5 rounded-xl text-[16px] font-bold inline-flex items-center gap-2 min-h-[50px] ${
                signOffPending || saveUiState === 'saving'
                  ? 'bg-[#F2F2F7] text-[#8E8DA8] border border-brand-border cursor-not-allowed'
                  : 'bg-brand-yellow text-brand-blue hover:brightness-95 shadow-sm'
              }`}
            >
              <span>
                {saveUiState === 'saving'
                  ? 'Saving to cloud...'
                  : saveUiState === 'saved'
                  ? 'Saved ✓'
                  : isLastPageOfModule
                  ? mod.number < 9
                    ? `Save & Go to Module ${mod.number + 1} →`
                    : 'Save & Open Final Certification →'
                  : 'Save & Continue to Next Page →'}
              </span>
              {saveUiState === 'idle' && <ArrowRight className="w-4 h-4" />}
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => openLessonPage(mod.id, page.id)}
              className="px-5 py-3 rounded-xl border border-brand-border text-[15px] font-bold text-brand-blue hover:bg-brand-blue-tint min-h-[48px]"
            >
              Review Reading &amp; Video
            </button>
            <button
              type="button"
              onClick={() => retakePageQuiz(mod.id, page.id)}
              className="px-7 py-3.5 rounded-xl bg-brand-blue text-white text-[16px] font-bold inline-flex items-center gap-2 hover:bg-brand-blue-dark min-h-[50px]"
            >
              <RotateCcw className="w-4 h-4 text-brand-yellow" />
              <span>Retake With 10 New Questions</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
};
