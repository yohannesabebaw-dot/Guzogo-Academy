import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Circle,
  Sparkles,
} from 'lucide-react';
import { useLms } from '../../context/LmsContext';
import { getUnseenQuestionCount } from '../../services/quizEngine';

interface LessonQuizGateProps {
  moduleId: string;
  pageId: string;
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export const LessonQuizGate: React.FC<LessonQuizGateProps> = ({
  moduleId,
  pageId,
}) => {
  const {
    state,
    isSavingProgress,
    progressSaveError,
    retryProgressSave,
    liveQuestionBanks,
    confirmPageCompletedToggle,
    ensureActiveQuizDraw,
    submitPageQuizAttempt,
    openResultsPage,
  } = useLms();

  const bank = liveQuestionBanks[pageId] || [];
  const lessonProg = state.lessonProgress[pageId];
  const isConfirmed = state.confirmedCompletionPages.includes(pageId);
  const existingAttempt =
    lessonProg?.attempts[lessonProg.attempts.length - 1] || state.quizAttempts[pageId];

  const [accordionOpen, setAccordionOpen] = useState(
    Boolean(isConfirmed && (lessonProg?.activeDraw || !existingAttempt))
  );
  const [selected, setSelected] = useState<Record<number, number>>({});
  const [submitFeedback, setSubmitFeedback] = useState<'idle' | 'saving' | 'saved'>('idle');

  // Drawn question set for the active attempt
  const expectedDrawSize = Math.min(10, bank.length);
  const drawnQuestions = useMemo(() => {
    if (lessonProg?.activeDraw?.questions && lessonProg.activeDraw.questions.length > 0) {
      return lessonProg.activeDraw.questions;
    }
    return [];
  }, [lessonProg?.activeDraw]);

  const currentAttemptNumber =
    lessonProg?.activeDraw?.attemptNumber || (lessonProg?.attempts?.length || 0) + 1;
  const currentRound = lessonProg?.activeDraw?.round || lessonProg?.currentRound || 1;
  const unseenLeft = getUnseenQuestionCount(bank, lessonProg);

  useEffect(() => {
    setSelected({});
    setSubmitFeedback('idle');
    const confirmed = state.confirmedCompletionPages.includes(pageId);
    const prog = state.lessonProgress[pageId];
    if (confirmed && prog?.activeDraw) {
      setAccordionOpen(true);
    } else {
      setAccordionOpen(confirmed && !prog?.attempts?.length);
    }
  }, [pageId, state.confirmedCompletionPages, state.lessonProgress]);

  useEffect(() => {
    if (isConfirmed && accordionOpen && drawnQuestions.length === 0 && bank.length > 0) {
      ensureActiveQuizDraw(pageId);
    }
  }, [isConfirmed, accordionOpen, drawnQuestions.length, bank.length, ensureActiveQuizDraw, pageId]);

  const answeredCount = drawnQuestions.filter((_, idx) => selected[idx] !== undefined).length;
  const allAnswered =
    expectedDrawSize > 0 &&
    drawnQuestions.length === expectedDrawSize &&
    answeredCount === drawnQuestions.length;

  const handleConfirmClick = () => {
    confirmPageCompletedToggle(pageId);
    ensureActiveQuizDraw(pageId);
    setAccordionOpen(true);
  };

  const handleCompleteAndContinue = async () => {
    if (!allAnswered || isSavingProgress || submitFeedback === 'saving') return;
    setSubmitFeedback('saving');
    const indices = drawnQuestions.map((_, idx) => selected[idx]);
    const ok = await submitPageQuizAttempt(moduleId, pageId, indices);
    setSubmitFeedback(ok ? 'saved' : 'idle');
  };

  return (
    <section className="space-y-4 pt-2 no-print">
      <p className="text-[15px] text-brand-muted">
        Finish reading the material, reviewing the visuals, and watching the video above, then
        confirm below to unlock your 10 knowledge-check questions.
      </p>

      {/* Initial Grayed-Out -> Activated Deep Blue Pill Button */}
      <button
        type="button"
        onClick={handleConfirmClick}
        aria-expanded={accordionOpen}
        className={`w-full flex items-center justify-between gap-4 px-6 py-4 rounded-2xl border text-left transition-all duration-200 min-h-[56px] ${
          isConfirmed
            ? 'bg-brand-blue text-white border-brand-blue shadow-card'
            : 'bg-[#F2F2F7] text-[#666587] border-[#DCDCE8] hover:border-brand-blue/50 hover:text-brand-blue'
        }`}
      >
        <span className="flex items-center gap-3 text-[16px] font-bold">
          {isConfirmed ? (
            <CheckCircle2 className="w-5 h-5 text-brand-yellow shrink-0" strokeWidth={2} />
          ) : (
            <Circle className="w-5 h-5 text-[#8A89A6] shrink-0" strokeWidth={1.85} />
          )}
          <span>I have completed the module</span>
        </span>
        <span className="inline-flex items-center gap-2 text-xs font-semibold">
          <span>{isConfirmed ? 'Confirmed' : 'Click to confirm'}</span>
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${
              accordionOpen ? 'rotate-180' : ''
            }`}
          />
        </span>
      </button>

      {existingAttempt && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-brand-blue-tint border border-brand-border px-5 py-3 text-sm">
          <span className="font-semibold text-brand-blue">
            Attempt #{existingAttempt.attemptNumber}: {existingAttempt.scoreCount}/
            {existingAttempt.totalCount} ({existingAttempt.pct}%) —{' '}
            {existingAttempt.passed ? 'Passed' : 'Needs Review'} ·{' '}
            <span className="text-brand-muted font-normal">
              {unseenLeft} of {bank.length} fresh unseen questions remaining
            </span>
          </span>
          <button
            type="button"
            onClick={() => openResultsPage(moduleId, pageId)}
            className="font-bold text-brand-blue underline"
          >
            View Last Results →
          </button>
        </div>
      )}

      {/* Smooth Accordion Reveal: 10-Question Non-Repeating Draw */}
      <div
        className={`overflow-hidden transition-all duration-300 ${
          accordionOpen ? 'max-h-[12000px] opacity-100' : 'max-h-0 opacity-0 pointer-events-none'
        }`}
      >
        {accordionOpen && drawnQuestions.length > 0 && (
          <div className="rounded-2xl border-2 border-brand-blue bg-white shadow-card overflow-hidden mt-2">
            {/* Accordion Header */}
            <div className="px-6 py-5 bg-brand-blue-tint border-b border-brand-border flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-[18px] font-bold text-brand-blue">
                  Knowledge Check · Attempt #{currentAttemptNumber} · 10 Questions (Choose the Best Answer)
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-brand-muted">
                  <span>
                    {unseenLeft} fresh questions reserved in 50-question bank for retakes
                  </span>
                  {currentRound > 1 && (
                    <span className="px-2.5 py-0.5 rounded-full bg-brand-yellow text-brand-blue font-bold inline-flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      Bank Round {currentRound} — Fresh randomized set
                    </span>
                  )}
                </div>
              </div>
              <span
                className={`px-3.5 py-1 rounded-full text-xs font-bold ${
                  allAnswered
                    ? 'bg-brand-yellow text-brand-blue'
                    : 'bg-white border border-brand-border text-brand-blue'
                }`}
              >
                {answeredCount} of 10 answered
              </span>
            </div>

            {/* 10 MCQs — Zero right/wrong feedback revealed inside accordion */}
            <div className="p-6 sm:p-8 space-y-8">
              {drawnQuestions.map((q, qi) => (
                <div
                  key={q.questionId}
                  className="space-y-4 pb-6 border-b border-brand-border last:border-b-0 last:pb-0"
                >
                  <p className="text-[17px] font-bold text-brand-blue leading-[1.6]">
                    {qi + 1}. {q.stem}
                  </p>

                  <div className="space-y-2.5" role="radiogroup" aria-label={q.stem}>
                    {q.shuffledOptions.map((opt, oi) => {
                      const picked = selected[qi] === oi;
                      return (
                        <label
                          key={oi}
                          className={`flex items-start gap-3.5 p-4 rounded-xl border text-[16px] leading-[1.55] cursor-pointer transition-all min-h-[50px] ${
                            picked
                              ? 'border-brand-blue bg-brand-blue-tint text-brand-blue font-semibold'
                              : 'border-brand-border bg-white hover:border-brand-blue/50 text-brand-ink'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`q-${pageId}-${currentAttemptNumber}-${q.questionId}`}
                            checked={picked}
                            onChange={() =>
                              setSelected((prev) => ({
                                ...prev,
                                [qi]: oi,
                              }))
                            }
                            className="w-5 h-5 mt-0.5 accent-brand-blue shrink-0"
                          />
                          <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-brand-blue-soft text-brand-blue mt-0.5 shrink-0">
                            {LETTERS[oi]}
                          </span>
                          <span>{opt}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}

              {/* Complete and Continue Button */}
              {progressSaveError && (
                <div
                  role="alert"
                  className="p-4 rounded-xl border border-brand-blue bg-brand-blue text-white text-sm flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-bold text-brand-yellow">
                      Save Failed — Results Were Not Lost
                    </div>
                    <div className="text-xs text-white/90 mt-0.5">{progressSaveError}</div>
                  </div>
                  <button
                    type="button"
                    disabled={isSavingProgress}
                    onClick={() => void retryProgressSave()}
                    className="px-4 py-2 rounded-lg bg-brand-yellow text-brand-blue text-xs font-bold hover:brightness-95"
                  >
                    {isSavingProgress ? 'Retrying...' : 'Retry Save'}
                  </button>
                </div>
              )}

              <div className="pt-4 border-t border-brand-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <span className="text-sm text-brand-muted">
                  {isSavingProgress || submitFeedback === 'saving'
                    ? 'Saving to cloud...'
                    : submitFeedback === 'saved'
                    ? 'Saved ✓'
                    : allAnswered
                    ? `All ${drawnQuestions.length} questions answered. Save directly to cloud & review results.`
                    : `Answer all ${drawnQuestions.length} questions to submit (${drawnQuestions.length - answeredCount} left).`}
                </span>
                <button
                  type="button"
                  disabled={!allAnswered || isSavingProgress || submitFeedback === 'saving'}
                  onClick={() => void handleCompleteAndContinue()}
                  className={`px-7 py-3.5 rounded-xl font-bold text-[16px] inline-flex items-center justify-center gap-2 transition-all min-h-[50px] ${
                    allAnswered && !isSavingProgress && submitFeedback !== 'saving'
                      ? 'bg-brand-yellow text-brand-blue hover:brightness-95 shadow-sm'
                      : 'bg-[#F2F2F7] text-[#9B9AB4] border border-[#DCDCE8] cursor-not-allowed'
                  }`}
                >
                  <span>
                    {isSavingProgress || submitFeedback === 'saving'
                      ? 'Saving to cloud...'
                      : submitFeedback === 'saved'
                      ? 'Saved ✓'
                      : 'Save Quiz & View Results →'}
                  </span>
                  {submitFeedback === 'idle' && !isSavingProgress && (
                    <ArrowRight className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
