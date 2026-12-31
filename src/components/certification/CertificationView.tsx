import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Lock,
  Printer,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { useLms } from '../../context/LmsContext';
import { REAL_PLATFORMS } from '../../data/platforms';
import { getUnseenQuestionCount, resolveAttemptQuestions } from '../../services/quizEngine';
import { CertificateRibbonArt } from '../visuals/EditorialIllustrations';

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export const CertificationView: React.FC = () => {
  const {
    state,
    liveQuestionBanks,
    saveDay15ExamResult,
    setTraineeName,
    isCertificationUnlocked,
    openCurrentActiveStep,
    openLessonPage,
    ensureCertWrittenDraw,
    submitCertWrittenAttempt,
    resetCertWrittenDrawForRetake,
  } = useLms();

  const [selected, setSelected] = useState<Record<number, number>>({});

  const certBank = liveQuestionBanks['cert-written'] || [];
  const certProg = state.lessonProgress['cert-written'];
  const activeDraw = certProg?.activeDraw;
  const lastAttempt = certProg?.attempts[certProg.attempts.length - 1];
  const unseenLeft = getUnseenQuestionCount(certBank, certProg);

  useEffect(() => {
    if (isCertificationUnlocked && !activeDraw && !lastAttempt && certBank.length > 0) {
      ensureCertWrittenDraw();
    }
  }, [isCertificationUnlocked, activeDraw, lastAttempt, certBank.length, ensureCertWrittenDraw]);

  // Component 2 (50%): Trainer-scored Real-Platform Practical Verification + Reverse Shadowing
  const practicalScore = useMemo(() => {
    const platformsDone = REAL_PLATFORMS.filter(
      (p) => state.platformAccounts[p.id].trainerVerified
    ).length;
    const tasksCompletedRatio =
      REAL_PLATFORMS.reduce((sum, p) => {
        const acct = state.platformAccounts[p.id];
        const done = p.practicalTasksChecklist.filter(
          (_, idx) => acct.practicalChecks[`task-${idx}`]
        ).length;
        return sum + done / p.practicalTasksChecklist.length;
      }, 0) / REAL_PLATFORMS.length;

    const trainerPart = (platformsDone / REAL_PLATFORMS.length) * 60;
    const taskPart = tasksCompletedRatio * 25;
    const reversePart = state.reverseShadowingTrainerApproved ? 15 : 0;
    return Math.round(trainerPart + taskPart + reversePart);
  }, [state.platformAccounts, state.reverseShadowingTrainerApproved]);

  // Component 3 (20%): Live CX Role-Play Rubric
  const rolePlayPct = useMemo(() => {
    const r = state.rolePlayRubric;
    return (
      r.greetingAndTone +
      r.discoveryAndNeeds +
      r.policyAndSpellingReadback +
      r.platformAndPricingAccuracy +
      r.closingAndDocumentation
    );
  }, [state.rolePlayRubric]);

  // HARD LOCK GATE
  if (!isCertificationUnlocked) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="rounded-2xl border-2 border-brand-border bg-white p-8 shadow-elevated text-center space-y-6">
          <div className="w-14 h-14 rounded-2xl bg-brand-blue-tint border border-brand-border mx-auto flex items-center justify-center text-brand-blue">
            <Lock className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <span className="px-3 py-1 rounded-full bg-brand-blue-tint text-brand-blue text-xs font-bold">
              Certification Locked
            </span>
            <h1>Complete Modules 1–8 to Unlock Day 15 Certification</h1>
            <p className="text-[17px] text-brand-muted">
              The Final Certification Exam and GuzoGo Academy Certificate unlock only after all
              8 training modules are 100% completed.
            </p>
          </div>
          <button
            type="button"
            onClick={openCurrentActiveStep}
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-brand-yellow text-brand-blue font-bold text-[16px] min-h-[48px]"
          >
            <span>Return to Current Active Page</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  const questionsToRender = activeDraw?.questions || [];
  const allAnswered =
    questionsToRender.length === 10 &&
    questionsToRender.every((_, idx) => selected[idx] !== undefined);

  const submitExam = () => {
    if (!allAnswered) return;
    const indices = questionsToRender.map((_, idx) => selected[idx]);
    const graded = submitCertWrittenAttempt(indices);
    if (!graded) return;

    const { attempt, policyPct, paymentPct } = graded;
    const overallScore = Math.round(
      attempt.pct * 0.3 + practicalScore * 0.5 + rolePlayPct * 0.2
    );
    const passed = overallScore >= 90 && policyPct === 100 && paymentPct === 100;

    saveDay15ExamResult({
      submitted: true,
      writtenScore: attempt.pct,
      practicalScore,
      rolePlayScore: rolePlayPct,
      overallScore,
      policyAccuracy: policyPct,
      paymentAccuracy: paymentPct,
      passed,
      completedAt: new Date().toISOString().slice(0, 10),
      attemptNumber: attempt.attemptNumber,
    });
  };

  const handleRetake = () => {
    setSelected({});
    resetCertWrittenDrawForRetake();
  };

  const exam = state.day15ExamResult;
  const needsRemediation = exam && !exam.passed && exam.overallScore >= 75;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 no-print">
        <div className="space-y-1.5">
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-brand-yellow text-brand-blue">
            Day 15 Certification Gate · 50-Question Non-Repeating Bank
          </span>
          <h1>Final Specialist Certification Exam</h1>
          <p className="text-[17px] text-brand-muted">
            Pass rule: <strong>&gt;= 90% overall</strong> AND <strong>100% accuracy</strong> on
            cancellation-policy and payment-verification questions.
          </p>
        </div>

        <div className="w-full sm:w-72">
          <label className="block text-xs font-bold uppercase text-brand-muted mb-1.5">
            Name on Certificate
          </label>
          <input
            type="text"
            value={state.traineeName}
            onChange={(e) => setTraineeName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-[15px] font-semibold text-brand-blue"
          />
        </div>
      </div>

      {/* 3 Weighted Components */}
      <div className="grid md:grid-cols-3 gap-5 no-print">
        <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card">
          <div className="text-xs font-bold uppercase text-brand-muted">30% Weight</div>
          <h3 className="mt-1">Written &amp; Policy Exam</h3>
          <div className="text-3xl font-bold text-brand-blue mt-3">
            {exam ? `${exam.writtenScore}%` : 'Pending'}
          </div>
          <p className="text-sm text-brand-muted mt-1">
            50-question non-repeating bank · {unseenLeft}/50 unseen remaining.
          </p>
        </div>

        <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card">
          <div className="text-xs font-bold uppercase text-brand-muted">50% Weight</div>
          <h3 className="mt-1">Real-Platform Practical</h3>
          <div className="text-3xl font-bold text-brand-blue mt-3">{practicalScore}%</div>
          <p className="text-sm text-brand-muted mt-1">
            Trainer-verified Call Center, Partner &amp; Amadeus tasks + Reverse Shadowing.
          </p>
        </div>

        <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card">
          <div className="text-xs font-bold uppercase text-brand-muted">20% Weight</div>
          <h3 className="mt-1">Live CX Role-Play Rubric</h3>
          <div className="text-3xl font-bold text-brand-blue mt-3">{rolePlayPct}%</div>
          <p className="text-sm text-brand-muted mt-1">
            Scored by {state.rolePlayRubric.evaluatedBy}
          </p>
        </div>
      </div>

      {/* Result Banner + 2-Day Remediation Plan */}
      {exam && (
        <div
          className={`rounded-2xl border p-6 space-y-4 ${
            exam.passed
              ? 'bg-brand-yellow-soft border-brand-yellow text-brand-blue'
              : 'bg-brand-blue-tint border-brand-blue text-brand-blue'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-[20px] font-bold">
              {exam.passed ? <Award className="w-6 h-6" /> : <AlertTriangle className="w-6 h-6" />}
              <span>
                Weighted Score: {exam.overallScore}% (Attempt #{exam.attemptNumber || 1}) —{' '}
                {exam.passed ? 'CERTIFIED SPECIALIST ✓' : 'NOT YET CERTIFIED'}
              </span>
            </div>
            <div className="text-sm font-bold">
              Policy Gate: {exam.policyAccuracy}% (Req 100%) · Payment Gate:{' '}
              {exam.paymentAccuracy}% (Req 100%)
            </div>
          </div>

          {!exam.passed && (
            <div className="rounded-xl bg-white border border-brand-border p-5 space-y-3 text-[16px]">
              <div className="font-bold text-brand-blue">
                {needsRemediation
                  ? 'Targeted 2-Day Remediation Plan (Score 75%–89%)'
                  : 'Remediation & Re-Study Checklist (< 75%)'}
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => openLessonPage('m2', 'm2-p2')}
                  className="px-4 py-2 rounded-xl border border-brand-border text-sm font-bold text-brand-blue hover:bg-brand-blue-tint"
                >
                  Review Module 2: Time Zones &amp; Cutoffs
                </button>
                <button
                  type="button"
                  onClick={() => openLessonPage('m4', 'm4-p3')}
                  className="px-4 py-2 rounded-xl border border-brand-border text-sm font-bold text-brand-blue hover:bg-brand-blue-tint"
                >
                  Review Module 4: Payment Code vs. HCN
                </button>
                <button
                  type="button"
                  onClick={() => openLessonPage('m5', 'm5-p4')}
                  className="px-4 py-2 rounded-xl border border-brand-border text-sm font-bold text-brand-blue hover:bg-brand-blue-tint"
                >
                  Review Module 5: Call Center Tasks
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Printable Branded Certificate */}
      {exam?.passed && (
        <section className="rounded-3xl border-4 border-brand-blue bg-white p-8 sm:p-12 shadow-elevated space-y-6 text-center print-sheet">
          <div className="flex items-center justify-between no-print">
            <span className="text-xs font-bold text-brand-muted">Official Credential</span>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 rounded-xl bg-brand-blue text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4 text-brand-yellow" />
              <span>Print Certificate</span>
            </button>
          </div>

          <img
            src="/guzogo-logo.png"
            alt="GuzoGo"
            className="h-16 w-auto mx-auto object-contain"
          />

          <CertificateRibbonArt />

          <div className="space-y-1">
            <div className="text-xs font-bold uppercase tracking-[0.2em] text-brand-muted">
              Solget Travel PLC · Addis Ababa, Ethiopia
            </div>
            <h2 className="text-3xl font-bold text-brand-blue">
              GuzoGo Academy Completion Certificate
            </h2>
          </div>

          <p className="text-[17px] text-brand-muted">This certifies that</p>
          <div className="space-y-1">
            <div className="text-2xl sm:text-3xl font-bold text-brand-blue border-b-2 border-brand-yellow inline-block px-8 pb-2">
              {state.traineeName}
            </div>
            <div className="text-sm font-mono font-semibold text-brand-muted">
              {state.userEmail}
            </div>
          </div>
          <p className="text-[17px] text-brand-ink max-w-2xl mx-auto leading-[1.7]">
            has successfully completed the 3-Week (15-Day){' '}
            <strong>International Hotel Booking &amp; Customer Experience Specialist</strong>{' '}
            program, passing all real-platform checks (Call Center Portal, Partner Portal,
            Amadeus Connect), bilingual CX evaluations, and certification gates with{' '}
            <strong>{exam.overallScore}% overall</strong> and{' '}
            <strong>100% policy &amp; payment accuracy</strong>.
          </p>

          <div className="grid sm:grid-cols-3 gap-4 max-w-xl mx-auto pt-4 text-sm">
            <div className="p-3.5 rounded-xl bg-brand-blue-tint">
              <div className="text-brand-muted">Completion Date</div>
              <strong className="text-brand-blue">{exam.completedAt}</strong>
            </div>
            <div className="p-3.5 rounded-xl bg-brand-blue-tint">
              <div className="text-brand-muted">Cohort</div>
              <strong className="text-brand-blue">{state.cohortLabel}</strong>
            </div>
            <div className="p-3.5 rounded-xl bg-brand-yellow-soft border border-brand-yellow">
              <div className="text-brand-blue font-semibold">Credential</div>
              <strong className="text-brand-blue inline-flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" />
                Certified Specialist
              </strong>
            </div>
          </div>
        </section>
      )}

      {/* Active 10-Question Non-Repeating Written Exam OR Last Attempt Review + Retake */}
      <section className="rounded-2xl border border-brand-border bg-white p-6 sm:p-8 shadow-card space-y-6 no-print">
        <div className="border-b border-brand-border pb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5" />
              <span>
                Written &amp; Policy Exam ·{' '}
                {activeDraw
                  ? `Attempt #${activeDraw.attemptNumber} (10 Questions)`
                  : `Attempt #${lastAttempt?.attemptNumber || 1} Review`}
              </span>
            </h2>
            <p className="text-[16px] text-brand-muted mt-1">
              Draws 10 non-overlapping questions per attempt from the 50-question certification bank ({unseenLeft}/50 fresh unseen remaining).
            </p>
          </div>
          {!activeDraw && (
            <button
              type="button"
              onClick={handleRetake}
              className="px-5 py-3 rounded-xl bg-brand-blue text-white text-sm font-bold inline-flex items-center gap-2 hover:bg-brand-blue-dark"
            >
              <RotateCcw className="w-4 h-4 text-brand-yellow" />
              <span>Retake With 10 New Questions</span>
            </button>
          )}
        </div>

        {activeDraw ? (
          <>
            <div className="space-y-6">
              {questionsToRender.map((q, idx) => {
                const picked = selected[idx];
                return (
                  <div key={q.questionId} className="rounded-xl border border-brand-border p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[17px] font-bold text-brand-blue">
                        {idx + 1}. {q.stem}
                      </p>
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-brand-yellow-soft text-brand-blue shrink-0">
                        {q.category}
                      </span>
                    </div>
                    <div className="space-y-2.5">
                      {q.shuffledOptions.map((opt, oi) => (
                        <label
                          key={oi}
                          className={`flex items-start gap-3 p-4 rounded-xl border text-[16px] cursor-pointer min-h-[48px] ${
                            picked === oi
                              ? 'border-brand-blue bg-brand-blue-tint font-semibold text-brand-blue'
                              : 'border-brand-border hover:border-brand-blue/50'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`cert-${activeDraw.attemptNumber}-${q.questionId}`}
                            checked={picked === oi}
                            onChange={() =>
                              setSelected((prev) => ({ ...prev, [idx]: oi }))
                            }
                            className="mt-1 accent-brand-blue"
                          />
                          <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-brand-blue-soft text-brand-blue mt-0.5 shrink-0">
                            {LETTERS[oi]}
                          </span>
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              disabled={!allAnswered}
              onClick={submitExam}
              className={`px-6 py-3.5 rounded-xl font-bold text-[16px] min-h-[48px] ${
                allAnswered
                  ? 'bg-brand-yellow text-brand-blue hover:brightness-95'
                  : 'bg-[#F2F2F7] text-[#9B9AB4] border border-brand-border cursor-not-allowed'
              }`}
            >
              Submit &amp; Calculate Certification Result
            </button>
          </>
        ) : (
          lastAttempt && (
            <div className="space-y-5">
              {resolveAttemptQuestions(lastAttempt, liveQuestionBanks['cert-written'] || []).map((q, idx) => {
                const picked =
                  lastAttempt.answers?.[idx]?.selectedOptionIndex ??
                  lastAttempt.selectedIndices[idx];
                const ok = picked === q.shuffledCorrectIndex;
                return (
                  <div key={q.questionId} className="rounded-xl border border-brand-border p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[17px] font-bold text-brand-blue">
                        {idx + 1}. {q.stem}
                      </p>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 ${
                          ok ? 'bg-brand-yellow text-brand-blue' : 'bg-brand-blue text-white'
                        }`}
                      >
                        {ok ? 'Correct' : 'Missed'}
                      </span>
                    </div>
                    <div className="text-[15px] space-y-1">
                      <div>
                        <strong>Your Answer: </strong>
                        {LETTERS[picked]}. {q.shuffledOptions[picked]}
                      </div>
                      {!ok && (
                        <div className="text-brand-blue font-semibold">
                          <strong>Correct Answer: </strong>
                          {LETTERS[q.shuffledCorrectIndex]}. {q.shuffledOptions[q.shuffledCorrectIndex]}
                        </div>
                      )}
                    </div>
                    <div className="rounded-xl bg-brand-blue-tint p-4 text-[15px] text-brand-ink">
                      <strong>Explanation: </strong>
                      {q.explanation}
                    </div>
                  </div>
                );
              })}
            </div>
          )
        )}
      </section>
    </div>
  );
};
