import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Edit3,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useLms } from '../../context/LmsContext';
import { QUESTION_BANKS } from '../../data/questions';
import {
  BankQuestion,
  QuestionCategory,
  QuestionDifficulty,
  QuestionSource,
} from '../../types/lms';
import { RadioDropdown } from '../ui/RadioDropdown';

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export const QuestionBankPanel: React.FC = () => {
  const {
    users,
    liveModules,
    liveQuestionBanks,
    allTraineeStates,
    upsertQuestionInBank,
    deleteQuestionFromBank,
    resetQuestionBankToDefault,
  } = useLms();

  const traineeUsers = useMemo(
    () => users.filter((u) => u.role === 'trainee'),
    [users]
  );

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

  const [selectedBankId, setSelectedBankId] = useState<string>('m1-p1');
  const [bankSearch, setBankSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | QuestionSource>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | QuestionDifficulty>('all');
  const [sortByMissed, setSortByMissed] = useState<'order' | 'missed'>('order');

  // Create / Edit Question Modal State
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<BankQuestion | null>(null);
  const [qStem, setQStem] = useState('');
  const [qOptions, setQOptions] = useState<[string, string, string, string]>(['', '', '', '']);
  const [qCorrectIndex, setQCorrectIndex] = useState<0 | 1 | 2 | 3>(0);
  const [qSource, setQSource] = useState<QuestionSource>('reading');
  const [qTimestamp, setQTimestamp] = useState('');
  const [qDifficulty, setQDifficulty] = useState<QuestionDifficulty>('comprehension');
  const [qCategory, setQCategory] = useState<QuestionCategory>('general');
  const [qExplanation, setQExplanation] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Delete Confirmation Modal
  const [deleteTarget, setDeleteTarget] = useState<BankQuestion | null>(null);

  const missedCountMap = useMemo(() => {
    const counts: Record<string, number> = {};
    traineeUsers.forEach((u) => {
      const st = allTraineeStates[u.email];
      const prog = st?.lessonProgress[selectedBankId];
      prog?.attempts.forEach((att) => {
        att.missedQuestionIds.forEach((qid) => {
          counts[qid] = (counts[qid] || 0) + 1;
        });
      });
    });
    return counts;
  }, [traineeUsers, allTraineeStates, selectedBankId]);

  const currentBank = useMemo(
    () => liveQuestionBanks[selectedBankId] || [],
    [liveQuestionBanks, selectedBankId]
  );

  const hasBankOverride = useMemo(() => {
    const seed = QUESTION_BANKS[selectedBankId];
    if (!seed) return currentBank.length > 0;
    return JSON.stringify(seed) !== JSON.stringify(currentBank);
  }, [selectedBankId, currentBank]);

  const inspectedQuestions = useMemo(() => {
    const qLower = bankSearch.trim().toLowerCase();
    const list = currentBank.filter((q) => {
      if (sourceFilter !== 'all' && q.source !== sourceFilter) return false;
      if (difficultyFilter !== 'all' && q.difficulty !== difficultyFilter) return false;
      if (
        qLower &&
        !q.stem.toLowerCase().includes(qLower) &&
        !q.explanation.toLowerCase().includes(qLower) &&
        !q.id.toLowerCase().includes(qLower)
      ) {
        return false;
      }
      return true;
    });
    if (sortByMissed === 'missed') {
      return [...list].sort(
        (a, b) => (missedCountMap[b.id] || 0) - (missedCountMap[a.id] || 0)
      );
    }
    return list;
  }, [currentBank, bankSearch, sourceFilter, difficultyFilter, sortByMissed, missedCountMap]);

  const openCreateModal = () => {
    setEditingQuestion(null);
    setQStem('');
    setQOptions(['', '', '', '']);
    setQCorrectIndex(0);
    setQSource('reading');
    setQTimestamp('');
    setQDifficulty('comprehension');
    setQCategory('general');
    setQExplanation('');
    setFormError(null);
    setEditorOpen(true);
  };

  const openEditModal = (q: BankQuestion) => {
    setEditingQuestion(q);
    setQStem(q.stem);
    setQOptions([...q.options] as [string, string, string, string]);
    setQCorrectIndex(q.correctIndex);
    setQSource(q.source);
    setQTimestamp(q.timestamp || '');
    setQDifficulty(q.difficulty);
    setQCategory(q.category || 'general');
    setQExplanation(q.explanation);
    setFormError(null);
    setEditorOpen(true);
  };

  const handleSaveQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!qStem.trim()) {
      setFormError('Please enter the question prompt.');
      return;
    }
    if (qOptions.some((opt) => !opt.trim())) {
      setFormError('All 4 answer options (A, B, C, D) are required.');
      return;
    }
    if (!qExplanation.trim()) {
      setFormError('Please enter an explanation shown on the trainee Results Review page.');
      return;
    }

    const saved: BankQuestion = {
      id: editingQuestion?.id || `${selectedBankId}-custom-${Date.now()}`,
      stem: qStem.trim(),
      options: qOptions.map((o) => o.trim()) as [string, string, string, string],
      correctIndex: qCorrectIndex,
      source: qSource,
      timestamp: qSource === 'video' && qTimestamp.trim() ? qTimestamp.trim() : undefined,
      difficulty: qDifficulty,
      category: qCategory,
      explanation: qExplanation.trim(),
    };

    upsertQuestionInBank(selectedBankId, saved);
    setEditorOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-brand-blue text-brand-yellow">
            Trainer-Only Question Editor &amp; Analytics
          </span>
          <h1 className="mt-1.5">Question Bank Manager</h1>
          <p className="text-[16px] text-brand-muted">
            Create, edit, or delete questions in any lesson bank or the Day 15 final exam. Changes sync live to trainee exams and Results Review pages.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {hasBankOverride && QUESTION_BANKS[selectedBankId] && (
            <button
              type="button"
              onClick={() => resetQuestionBankToDefault(selectedBankId)}
              className="px-4 py-3 rounded-xl border border-brand-border bg-white text-sm font-bold text-brand-blue hover:bg-brand-blue-tint inline-flex items-center gap-2 min-h-[46px]"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset Bank to Default</span>
            </button>
          )}
          <button
            type="button"
            onClick={openCreateModal}
            className="px-5 py-3 rounded-xl bg-brand-yellow text-brand-blue text-sm font-bold inline-flex items-center gap-2 hover:brightness-95 min-h-[46px]"
          >
            <Plus className="w-4 h-4" />
            <span>+ Add New Question</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-brand-border bg-white p-6 shadow-card grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="sm:col-span-2">
          <RadioDropdown
            label="Select Lesson / Exam Bank"
            value={selectedBankId}
            onChange={setSelectedBankId}
            options={quizLessons.map((l) => ({ value: l.id, label: l.label }))}
          />
        </div>
        <RadioDropdown
          label="Source Filter"
          value={sourceFilter}
          onChange={(v) => setSourceFilter(v as 'all' | QuestionSource)}
          options={[
            { value: 'all', label: 'All Sources (Reading + Video)' },
            { value: 'reading', label: 'Reading Material Only' },
            { value: 'video', label: 'Video Walkthrough Only' },
          ]}
        />
        <RadioDropdown
          label="Difficulty / Sort"
          value={`${difficultyFilter}:${sortByMissed}`}
          onChange={(v) => {
            const [d, s] = v.split(':');
            setDifficultyFilter(d as 'all' | QuestionDifficulty);
            setSortByMissed(s as 'order' | 'missed');
          }}
          options={[
            { value: 'all:order', label: 'All · Bank Order' },
            { value: 'all:missed', label: 'All · Sort by Most Missed' },
            { value: 'recall:order', label: 'Difficulty: Recall' },
            { value: 'comprehension:order', label: 'Difficulty: Comprehension' },
            { value: 'scenario:order', label: 'Difficulty: Scenario' },
          ]}
        />

        <div className="sm:col-span-2 lg:col-span-4 relative">
          <Search className="w-4 h-4 text-brand-muted absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={bankSearch}
            onChange={(e) => setBankSearch(e.target.value)}
            placeholder="Search question ID, keyword, or explanation..."
            className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-brand-border text-[15px]"
          />
        </div>
      </div>

      <div className="text-sm font-bold text-brand-blue">
        Showing {inspectedQuestions.length} of {currentBank.length} questions in {selectedBankId}
      </div>

      {/* Question Cards with Edit & Delete */}
      <div className="space-y-4">
        {inspectedQuestions.length === 0 ? (
          <div className="rounded-2xl border border-brand-border bg-white p-8 text-center text-brand-muted space-y-3">
            <p>No questions match your current filter in this bank.</p>
            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2.5 rounded-xl bg-brand-yellow text-brand-blue text-sm font-bold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>+ Add New Question</span>
            </button>
          </div>
        ) : (
          inspectedQuestions.map((q) => {
            const missedTimes = missedCountMap[q.id] || 0;
            return (
              <div
                key={q.id}
                className="rounded-2xl border border-brand-border bg-white p-6 shadow-card space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                    <span className="px-2.5 py-1 rounded bg-brand-blue text-brand-yellow font-mono">
                      {q.id}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-brand-blue-tint text-brand-blue">
                      {q.source}
                      {q.timestamp ? ` · ${q.timestamp}` : ''}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-brand-blue-tint text-brand-muted capitalize">
                      {q.difficulty}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {missedTimes > 0 && (
                      <span className="px-3 py-1 rounded-full bg-brand-blue text-brand-yellow text-xs font-bold">
                        Missed {missedTimes}× across cohort
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditModal(q)}
                      className="px-3 py-1.5 rounded-xl border border-brand-border text-xs font-bold text-brand-blue hover:bg-brand-blue-tint inline-flex items-center gap-1"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(q)}
                      className="px-3 py-1.5 rounded-xl border border-brand-border text-xs font-bold text-brand-blue hover:bg-brand-blue hover:text-white inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>

                <p className="text-[17px] font-bold text-brand-blue">{q.stem}</p>

                <div className="grid sm:grid-cols-2 gap-2 text-[15px]">
                  {q.options.map((opt, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-xl border ${
                        idx === q.correctIndex
                          ? 'bg-brand-yellow-soft border-brand-yellow font-bold text-brand-blue'
                          : 'border-brand-border text-brand-ink'
                      }`}
                    >
                      <span className="font-mono text-xs mr-1.5">{LETTERS[idx]}.</span>
                      {idx === q.correctIndex ? '✓ ' : ''}
                      {opt}
                    </div>
                  ))}
                </div>

                <div className="text-sm text-brand-ink bg-brand-blue-tint/70 p-3.5 rounded-xl">
                  <strong>Explanation:</strong> {q.explanation}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* CREATE / EDIT QUESTION MODAL */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-blue/40 backdrop-blur-[1px]">
          <div className="w-full max-w-2xl rounded-2xl bg-white border border-brand-border shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="bg-brand-blue px-6 py-4 flex items-center justify-between text-white shrink-0">
              <h2 className="text-lg font-bold text-white">
                {editingQuestion ? `Edit Question (${editingQuestion.id})` : `Add Question to ${selectedBankId}`}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSaveQuestion}
              className="p-6 space-y-4 overflow-y-auto flex-1"
            >
              <div>
                <label className="text-xs font-bold uppercase text-brand-blue block mb-1.5">
                  Question Text *
                </label>
                <textarea
                  rows={3}
                  value={qStem}
                  onChange={(e) => setQStem(e.target.value)}
                  placeholder="Write the multiple-choice question..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-[15px]"
                />
              </div>

              <div className="space-y-2.5">
                <label className="text-xs font-bold uppercase text-brand-blue block">
                  4 Answer Options &amp; Correct Answer Radio *
                </label>
                {([0, 1, 2, 3] as const).map((idx) => (
                  <div
                    key={idx}
                    className={`flex items-center gap-3 p-2.5 rounded-xl border ${
                      qCorrectIndex === idx
                        ? 'border-brand-yellow bg-brand-yellow-soft/60'
                        : 'border-brand-border bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="correct-answer-idx"
                      checked={qCorrectIndex === idx}
                      onChange={() => setQCorrectIndex(idx)}
                      className="w-4 h-4 accent-brand-blue shrink-0"
                      title={`Mark Option ${LETTERS[idx]} as correct`}
                    />
                    <span className="font-mono text-xs font-bold text-brand-blue w-6 shrink-0">
                      {LETTERS[idx]}
                    </span>
                    <input
                      type="text"
                      value={qOptions[idx]}
                      onChange={(e) => {
                        const next = [...qOptions] as [string, string, string, string];
                        next[idx] = e.target.value;
                        setQOptions(next);
                      }}
                      placeholder={`Option ${LETTERS[idx]} text`}
                      className="flex-1 px-3 py-1.5 rounded-lg border border-brand-border text-sm bg-white"
                    />
                  </div>
                ))}
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold uppercase text-brand-blue block mb-1">
                    Source Tag
                  </label>
                  <select
                    value={qSource}
                    onChange={(e) => setQSource(e.target.value as QuestionSource)}
                    className="w-full px-3 py-2 rounded-xl border border-brand-border text-sm bg-white"
                  >
                    <option value="reading">Reading</option>
                    <option value="video">Video</option>
                  </select>
                </div>

                {qSource === 'video' ? (
                  <div>
                    <label className="text-xs font-bold uppercase text-brand-blue block mb-1">
                      Video Timestamp
                    </label>
                    <input
                      type="text"
                      value={qTimestamp}
                      onChange={(e) => setQTimestamp(e.target.value)}
                      placeholder="e.g., 04:15"
                      className="w-full px-3 py-2 rounded-xl border border-brand-border text-sm font-mono"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="text-xs font-bold uppercase text-brand-blue block mb-1">
                      Category
                    </label>
                    <select
                      value={qCategory}
                      onChange={(e) => setQCategory(e.target.value as QuestionCategory)}
                      className="w-full px-3 py-2 rounded-xl border border-brand-border text-sm bg-white"
                    >
                      <option value="general">General</option>
                      <option value="cancellation-policy">Cancellation Policy</option>
                      <option value="payment-verification">Payment Verification</option>
                      <option value="gds">GDS / Amadeus</option>
                      <option value="cx">Customer Experience</option>
                    </select>
                  </div>
                )}

                <div>
                  <label className="text-xs font-bold uppercase text-brand-blue block mb-1">
                    Difficulty
                  </label>
                  <select
                    value={qDifficulty}
                    onChange={(e) => setQDifficulty(e.target.value as QuestionDifficulty)}
                    className="w-full px-3 py-2 rounded-xl border border-brand-border text-sm bg-white"
                  >
                    <option value="recall">Recall</option>
                    <option value="comprehension">Comprehension</option>
                    <option value="scenario">Scenario</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-brand-blue block mb-1.5">
                  Explanation (Shown on Results Review Page) *
                </label>
                <textarea
                  rows={3}
                  value={qExplanation}
                  onChange={(e) => setQExplanation(e.target.value)}
                  placeholder="Explain why the correct option wins..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-[15px]"
                />
              </div>

              {formError && (
                <div className="p-3 rounded-xl bg-brand-blue-tint text-xs font-semibold text-brand-blue flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-brand-border text-sm font-bold text-brand-blue"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-brand-blue text-white text-sm font-bold hover:bg-brand-blue-dark"
                >
                  {editingQuestion ? 'Save Question Changes' : 'Add Question to Bank'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE QUESTION CONFIRMATION MODAL */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-blue/40 backdrop-blur-[1px]">
          <div className="w-full max-w-md rounded-2xl bg-white border border-brand-border shadow-2xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-brand-blue">Delete Question?</h3>
            <p className="text-sm text-brand-muted leading-relaxed">
              Delete <span className="font-mono font-bold text-brand-blue">{deleteTarget.id}</span>{' '}
              from <span className="font-mono">{selectedBankId}</span>? New trainee quiz draws will
              no longer include this question.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-brand-border text-sm font-bold text-brand-blue"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteQuestionFromBank(selectedBankId, deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="px-4 py-2 rounded-xl bg-brand-blue text-white text-sm font-bold hover:bg-brand-blue-dark"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
