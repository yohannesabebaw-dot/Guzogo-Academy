import {
  BankQuestion,
  CompactAttemptAnswer,
  DrawnQuestionSnapshot,
  LessonProgress,
  PageQuizAttempt,
} from '../types/lms';

const DRAW_SIZE = 10;

export function formatEatDateTime(dateInput: Date | string = new Date()): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) {
    return typeof dateInput === 'string' ? dateInput : '';
  }
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Addis_Ababa',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(date);
    const get = (type: string) => parts.find((p) => p.type === type)?.value || '00';
    const hourRaw = get('hour');
    const hour = hourRaw === '24' ? '00' : hourRaw;
    return `${get('year')}-${get('month')}-${get('day')} ${hour}:${get('minute')} EAT`;
  } catch {
    const eatMs = date.getTime() + 3 * 60 * 60 * 1000;
    const d = new Date(eatMs);
    return `${d.toISOString().slice(0, 16).replace('T', ' ')} EAT`;
  }
}

export function isTrainerRecoveredAttempt(attempt?: PageQuizAttempt | null): boolean {
  if (!attempt) return false;
  return (
    attempt.source === 'trainer_recovered_10_of_10' ||
    ((attempt.answers?.length || 0) === 0 &&
      (attempt.questions?.length || 0) === 0 &&
      (attempt.selectedIndices?.length || 0) === 0 &&
      Boolean(attempt.passed))
  );
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function createShuffledSnapshot(q: BankQuestion): DrawnQuestionSnapshot {
  const order = shuffleArray<0 | 1 | 2 | 3>([0, 1, 2, 3]) as [
    number,
    number,
    number,
    number,
  ];
  const shuffledOptions: [string, string, string, string] = [
    q.options[order[0]],
    q.options[order[1]],
    q.options[order[2]],
    q.options[order[3]],
  ];
  const shuffledCorrectIndex = order.indexOf(q.correctIndex);

  return {
    questionId: q.id,
    stem: q.stem,
    shuffledOptions,
    shuffledCorrectIndex,
    optionOrder: order,
    source: q.source,
    timestamp: q.timestamp,
    difficulty: q.difficulty,
    explanation: q.explanation,
    category: q.category || 'general',
  };
}

export function createEmptyLessonProgress(lessonId: string): LessonProgress {
  return {
    lessonId,
    usedQuestionIds: [],
    currentRound: 1,
    activeDraw: null,
    attempts: [],
    passed: false,
    bestScorePct: 0,
  };
}

export function getUnseenQuestionCount(
  bank: BankQuestion[],
  progress?: LessonProgress
): number {
  if (!progress) return bank.length;
  const used = new Set(progress.usedQuestionIds);
  return bank.filter((q) => !used.has(q.id)).length;
}

/**
 * Resolves question text, shuffled options, and explanations client-side from `/src/data/questions/`
 * for compact attempt records while keeping full backward compatibility with legacy stored objects
 * and safely returning `[]` for trainer-recovered entries that have empty questions/answers.
 */
export function resolveAttemptQuestions(
  attempt: PageQuizAttempt,
  bank: BankQuestion[]
): DrawnQuestionSnapshot[] {
  if (Array.isArray(attempt.questions) && attempt.questions.length > 0) {
    return attempt.questions;
  }

  const byId = new Map(bank.map((q) => [q.id, q]));

  if (Array.isArray(attempt.answers) && attempt.answers.length > 0) {
    return attempt.answers.map((ans) => {
      const q = byId.get(ans.questionId);
      const order: [number, number, number, number] =
        ans.optionOrder && ans.optionOrder.length === 4 ? ans.optionOrder : [0, 1, 2, 3];

      if (!q) {
        return {
          questionId: ans.questionId,
          stem: `Question ${ans.questionId}`,
          shuffledOptions: ['Option A', 'Option B', 'Option C', 'Option D'],
          shuffledCorrectIndex: ans.isCorrect ? ans.selectedOptionIndex : 0,
          optionOrder: order,
          source: 'reading',
          difficulty: 'comprehension',
          explanation: 'Question details resolved from the lesson bank.',
          category: 'general',
        };
      }

      const shuffledOptions: [string, string, string, string] = [
        q.options[order[0]] ?? q.options[0],
        q.options[order[1]] ?? q.options[1],
        q.options[order[2]] ?? q.options[2],
        q.options[order[3]] ?? q.options[3],
      ];
      const shuffledCorrectIndex = Math.max(0, order.indexOf(q.correctIndex));

      return {
        questionId: q.id,
        stem: q.stem,
        shuffledOptions,
        shuffledCorrectIndex,
        optionOrder: order,
        source: q.source,
        timestamp: q.timestamp,
        difficulty: q.difficulty,
        explanation: q.explanation,
        category: q.category || 'general',
      };
    });
  }

  if (Array.isArray(attempt.questionIds) && attempt.questionIds.length > 0) {
    return attempt.questionIds.map((qid, idx) => {
      const q = byId.get(qid);
      const selectedIdx = attempt.selectedIndices?.[idx] ?? -1;
      if (!q) {
        return {
          questionId: qid,
          stem: `Question ${qid}`,
          shuffledOptions: ['Option A', 'Option B', 'Option C', 'Option D'],
          shuffledCorrectIndex: selectedIdx >= 0 ? selectedIdx : 0,
          optionOrder: [0, 1, 2, 3],
          source: 'reading',
          difficulty: 'comprehension',
          explanation: 'Question details resolved from the lesson bank.',
          category: 'general',
        };
      }
      return {
        questionId: q.id,
        stem: q.stem,
        shuffledOptions: [...q.options] as [string, string, string, string],
        shuffledCorrectIndex: q.correctIndex,
        optionOrder: [0, 1, 2, 3],
        source: q.source,
        timestamp: q.timestamp,
        difficulty: q.difficulty,
        explanation: q.explanation,
        category: q.category || 'general',
      };
    });
  }

  return [];
}

/**
 * Populates a trainer-recovered 10/10 attempt with 10 real questions & matching correct answers
 * from the lesson's question bank so both Trainee `/results` and Trainer `Inspect` can review them.
 */
export function hydrateTrainerRecoveredAttempt(
  attempt: PageQuizAttempt,
  bank: BankQuestion[],
  existingUsedIds: string[] = []
): { hydratedAttempt: PageQuizAttempt; addedQuestionIds: string[] } {
  const usedSet = new Set(existingUsedIds);
  const unused = bank.filter((q) => !usedSet.has(q.id));
  const pool = unused.length >= DRAW_SIZE ? unused : bank;
  const chosen = pool.slice(0, Math.min(DRAW_SIZE, pool.length));
  const compactAnswers: CompactAttemptAnswer[] = chosen.map((q) => ({
    questionId: q.id,
    selectedOptionIndex: q.correctIndex,
    optionOrder: [0, 1, 2, 3],
    isCorrect: true,
  }));

  const hydratedAttempt: PageQuizAttempt = {
    ...attempt,
    source: attempt.source || 'trainer_recovered_10_of_10',
    answers: compactAnswers,
    questionIds: chosen.map((q) => q.id),
    selectedIndices: compactAnswers.map((a) => a.selectedOptionIndex),
    questions: undefined,
    scoreCount: chosen.length,
    totalCount: chosen.length,
    score: 100,
    pct: 100,
    passed: true,
    missedQuestionIds: [],
  };

  return {
    hydratedAttempt,
    addedQuestionIds: chosen.map((q) => q.id),
  };
}

/**
 * Stratified non-repeating draw of 10 questions from a 50-question bank:
 * - Zero overlap across Attempts 1–5 (50 unique questions -> 5 clean attempts)
 * - Balanced ~5-6 reading + ~4-5 video whenever bank has >= 15 video questions
 * - On Day 15 written exam ('cert-written'), guarantees policy & payment coverage in every draw
 * - When all 50 are exhausted (Attempt 6+), starts next round while excluding previous attempt's 10 IDs
 */
export function prepareNextAttemptDraw(
  lessonId: string,
  bank: BankQuestion[],
  existingProgress?: LessonProgress
): {
  progress: LessonProgress;
  draw: NonNullable<LessonProgress['activeDraw']>;
} {
  const progress = existingProgress
    ? { ...existingProgress }
    : createEmptyLessonProgress(lessonId);

  const drawSize = Math.min(DRAW_SIZE, bank.length);

  if (
    progress.activeDraw &&
    drawSize > 0 &&
    progress.activeDraw.questions.length === drawSize
  ) {
    return { progress, draw: progress.activeDraw };
  }

  let usedSet = new Set(progress.usedQuestionIds);
  let available = bank.filter((q) => !usedSet.has(q.id));
  let nextRound = progress.currentRound || 1;

  if (available.length < drawSize) {
    nextRound += 1;
    const prevAttempt = progress.attempts[progress.attempts.length - 1];
    const prevQIds = prevAttempt
      ? (prevAttempt.answers?.map((a) => a.questionId) ||
          prevAttempt.questions?.map((q) => q.questionId) ||
          [])
      : [];
    const prevIds = new Set(prevQIds);
    usedSet = new Set();
    available = bank.filter((q) => !prevIds.has(q.id));
    if (available.length < drawSize) {
      available = [...bank];
    }
  }

  let chosen: BankQuestion[] = [];

  if (lessonId === 'cert-written') {
    const availPolicy = shuffleArray(
      available.filter((q) => q.category === 'cancellation-policy')
    );
    const availPay = shuffleArray(
      available.filter((q) => q.category === 'payment-verification')
    );
    const takePolicy = availPolicy.slice(0, Math.min(2, availPolicy.length));
    const takePay = availPay.slice(0, Math.min(2, availPay.length));
    const pickedIds = new Set([...takePolicy, ...takePay].map((q) => q.id));
    const remainingPool = shuffleArray(available.filter((q) => !pickedIds.has(q.id)));
    chosen = [
      ...takePolicy,
      ...takePay,
      ...remainingPool.slice(0, Math.max(0, drawSize - pickedIds.size)),
    ];
  } else {
    const availVideo = shuffleArray(available.filter((q) => q.source === 'video'));
    const availReading = shuffleArray(available.filter((q) => q.source === 'reading'));
    const totalVideoInBank = bank.filter((q) => q.source === 'video').length;

    if (totalVideoInBank >= 15 && availVideo.length > 0 && availReading.length > 0) {
      const targetVideo = Math.min(4, availVideo.length);
      const targetReading = Math.min(drawSize - targetVideo, availReading.length);
      const pickedVideo = availVideo.slice(0, targetVideo);
      const pickedReading = availReading.slice(0, targetReading);
      const pickedIds = new Set([...pickedVideo, ...pickedReading].map((q) => q.id));
      const fill = shuffleArray(available.filter((q) => !pickedIds.has(q.id)));
      chosen = [
        ...pickedReading,
        ...pickedVideo,
        ...fill.slice(0, Math.max(0, drawSize - pickedIds.size)),
      ];
    } else {
      chosen = shuffleArray(available).slice(0, drawSize);
    }
  }

  const snapshots = shuffleArray(chosen).map(createShuffledSnapshot);
  const nextAttemptNumber = progress.attempts.length + 1;
  const nextUsedIds = [...Array.from(usedSet), ...chosen.map((q) => q.id)];

  const draw = {
    attemptNumber: nextAttemptNumber,
    round: nextRound,
    questions: snapshots,
  };

  const updatedProgress: LessonProgress = {
    ...progress,
    currentRound: nextRound,
    usedQuestionIds: nextUsedIds,
    activeDraw: draw,
  };

  return { progress: updatedProgress, draw };
}

export function gradeLessonAttempt(
  lessonId: string,
  progress: LessonProgress,
  selectedIndices: number[],
  requiredPct: number
): {
  attempt: PageQuizAttempt;
  updatedProgress: LessonProgress;
  policyPct: number;
  paymentPct: number;
} {
  const activeDraw = progress.activeDraw;
  if (!activeDraw) {
    throw new Error(`No active drawn attempt found for ${lessonId}`);
  }

  let correct = 0;
  let policyTotal = 0;
  let policyCorrect = 0;
  let payTotal = 0;
  let payCorrect = 0;
  const missedQuestionIds: string[] = [];
  const compactAnswers: CompactAttemptAnswer[] = [];

  activeDraw.questions.forEach((q, idx) => {
    const picked = selectedIndices[idx] ?? -1;
    const ok = picked === q.shuffledCorrectIndex;
    if (ok) correct += 1;
    else missedQuestionIds.push(q.questionId);

    compactAnswers.push({
      questionId: q.questionId,
      selectedOptionIndex: picked,
      optionOrder: q.optionOrder,
      isCorrect: ok,
    });

    if (q.category === 'cancellation-policy') {
      policyTotal += 1;
      if (ok) policyCorrect += 1;
    }
    if (q.category === 'payment-verification') {
      payTotal += 1;
      if (ok) payCorrect += 1;
    }
  });

  const pct = Math.round((correct / activeDraw.questions.length) * 100);
  const policyPct = policyTotal ? Math.round((policyCorrect / policyTotal) * 100) : 100;
  const paymentPct = payTotal ? Math.round((payCorrect / payTotal) * 100) : 100;
  const passed = pct >= requiredPct;
  const isoNow = new Date().toISOString();

  // Store compact attempt payload in DB/state (question stems/options/explanations resolved client-side)
  const attempt: PageQuizAttempt = {
    attemptId: `${lessonId}-att-${activeDraw.attemptNumber}-${Date.now()}`,
    attemptNumber: activeDraw.attemptNumber,
    round: activeDraw.round,
    lessonId,
    pageId: lessonId,
    answers: compactAnswers,
    questionIds: compactAnswers.map((a) => a.questionId),
    selectedIndices,
    scoreCount: correct,
    totalCount: activeDraw.questions.length,
    score: pct,
    pct,
    passed,
    requiredPct,
    attemptedAt: formatEatDateTime(isoNow),
    submittedAt: isoNow,
    missedQuestionIds,
  };

  const updatedProgress: LessonProgress = {
    ...progress,
    activeDraw: null,
    attempts: [...progress.attempts, attempt],
    passed: progress.passed || passed,
    bestScorePct: Math.max(progress.bestScorePct || 0, pct),
  };

  return { attempt, updatedProgress, policyPct, paymentPct };
}
