import React, { useState, useEffect, useRef } from 'react';
import { User, ExamForTaking, SubmissionResult } from '../types.ts';
import { api } from '../api/client.ts';
import {
  Clock,
  AlertTriangle,
  CheckCircle2,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Send,
  Flag,
  HelpCircle,
  RotateCcw,
} from 'lucide-react';

interface ExamTakingViewProps {
  examId: string;
  user: User;
  onSubmitSuccess: (result: SubmissionResult) => void;
  onCancelAndReturn: () => void;
}

export const ExamTakingView: React.FC<ExamTakingViewProps> = ({
  examId,
  user,
  onSubmitSuccess,
  onCancelAndReturn,
}) => {
  const [exam, setExam] = useState<ExamForTaking | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [markedForReview, setMarkedForReview] = useState<Record<string, boolean>>({});

  const [secondsRemaining, setSecondsRemaining] = useState<number>(0);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [showConfirmModal, setShowConfirmModal] = useState<boolean>(false);
  const [showExitModal, setShowExitModal] = useState<boolean>(false);

  const totalTimeSecondsRef = useRef<number>(0);
  const timerIntervalRef = useRef<any>(null);

  // Fetch sanitized exam
  useEffect(() => {
    let isMounted = true;

    async function loadExam() {
      try {
        setLoading(true);
        setError(null);
        const data = await api.getExamForTaking(examId);
        if (isMounted) {
          setExam(data);
          const totalSecs = (data.durationMinutes || 15) * 60;
          totalTimeSecondsRef.current = totalSecs;
          setSecondsRemaining(totalSecs);
        }
      } catch (err: any) {
        if (isMounted) {
          setError(err.message || 'Failed to load examination.');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadExam();

    return () => {
      isMounted = false;
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [examId]);

  // Live Timer Countdown
  useEffect(() => {
    if (!exam || secondsRemaining <= 0) return;

    timerIntervalRef.current = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timerIntervalRef.current);
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [exam]);

  // Handle Option Selection
  const handleSelectOption = (questionId: string, optionIndex: number) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: optionIndex,
    }));
  };

  const handleClearAnswer = (questionId: string) => {
    setAnswers((prev) => {
      const copy = { ...prev };
      delete copy[questionId];
      return copy;
    });
  };

  const handleToggleReview = (questionId: string) => {
    setMarkedForReview((prev) => ({
      ...prev,
      [questionId]: !prev[questionId],
    }));
  };

  // Submit Logic
  const handlePerformSubmit = async () => {
    if (!exam || submitting) return;
    setSubmitting(true);
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);

    const timeSpentSeconds = Math.max(1, totalTimeSecondsRef.current - secondsRemaining);

    try {
      const result = await api.submitExam(exam._id, {
        userId: user._id,
        userName: user.name,
        userEmail: user.email,
        answers,
        timeSpentSeconds,
      });
      onSubmitSuccess(result);
    } catch (err: any) {
      alert(err.message || 'Failed to submit examination.');
      setSubmitting(false);
    }
  };

  const handleAutoSubmit = () => {
    alert('Time has expired! Submitting your answers automatically now.');
    handlePerformSubmit();
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center">
        <div className="animate-spin w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full mb-4"></div>
        <h3 className="text-base font-bold text-slate-800">Preparing Examination Environment...</h3>
        <p className="text-xs text-slate-500 mt-1">Downloading questions and initializing timer</p>
      </div>
    );
  }

  if (error || !exam) {
    return (
      <div className="max-w-md mx-auto my-16 bg-white p-8 rounded-2xl border border-slate-200 text-center shadow-md">
        <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-slate-800">Unable to Start Exam</h3>
        <p className="text-xs text-slate-500 mt-2">{error || 'Exam could not be retrieved.'}</p>
        <button
          onClick={onCancelAndReturn}
          className="mt-6 px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-semibold"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  const currentQ = exam.questions[currentIndex];
  const answeredCount = Object.keys(answers).length;
  const totalCount = exam.questions.length;
  const unansweredCount = totalCount - answeredCount;
  const progressPercent = totalCount > 0 ? Math.round((answeredCount / totalCount) * 100) : 0;

  // Format timer
  const minutesLeft = Math.floor(secondsRemaining / 60);
  const secondsLeft = secondsRemaining % 60;
  const isTimeCritical = secondsRemaining < 120; // less than 2 minutes

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Top Test Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-5 mb-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
                {exam.category}
              </span>
              <span className="text-xs text-slate-500">
                Student: <span className="font-semibold text-slate-700">{user.name}</span>
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900">{exam.title}</h1>
          </div>

          {/* Live Timer & Submit CTA */}
          <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
            <div
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border font-mono font-bold text-sm sm:text-base ${
                isTimeCritical
                  ? 'bg-rose-50 border-rose-200 text-rose-700 animate-pulse'
                  : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
            >
              <Clock className={`w-4 h-4 ${isTimeCritical ? 'text-rose-600' : 'text-slate-500'}`} />
              <span>
                {String(minutesLeft).padStart(2, '0')}:{String(secondsLeft).padStart(2, '0')}
              </span>
            </div>

            <button
              id="btn-trigger-submit-modal"
              onClick={() => setShowConfirmModal(true)}
              className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm shadow-emerald-200 transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Finish & Submit</span>
            </button>
          </div>
        </div>

        {/* Question Progress Bar */}
        <div className="mt-4 pt-4 border-t border-slate-100">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-semibold text-slate-700 flex items-center gap-1.5">
              <span>Questions Completed:</span>
              <span className="font-mono text-indigo-600 font-bold">{answeredCount}</span>
              <span className="text-slate-400">/</span>
              <span className="font-mono text-slate-600 font-bold">{totalCount}</span>
            </span>
            <span className="text-xs font-bold text-indigo-600 font-mono">
              {progressPercent}%
            </span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
            <div
              className="bg-indigo-600 h-2.5 rounded-full transition-all duration-300 ease-out"
              style={{ width: `${progressPercent}%` }}
              role="progressbar"
              aria-valuenow={answeredCount}
              aria-valuemin={0}
              aria-valuemax={totalCount}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Question Content (8 cols) */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-8 flex flex-col justify-between min-h-[500px]">
          <div>
            {/* Question meta header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                  Question {currentIndex + 1} of {totalCount}
                </span>
                <span className="px-2 py-0.5 bg-slate-100 rounded text-[11px] font-semibold text-slate-600">
                  {currentQ.points || 10} Points
                </span>
              </div>

              <button
                onClick={() => handleToggleReview(currentQ.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  markedForReview[currentQ.id]
                    ? 'bg-amber-100 text-amber-800 border border-amber-300'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>{markedForReview[currentQ.id] ? 'Marked for Review' : 'Mark for Review'}</span>
              </button>
            </div>

            {/* Question Text */}
            <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-relaxed mb-6">
              {currentQ.text}
            </h2>

            {/* Options List */}
            <div className="space-y-3">
              {currentQ.options.map((optionText, optIdx) => {
                const isSelected = answers[currentQ.id] === optIdx;
                const optionLetters = ['A', 'B', 'C', 'D', 'E', 'F'];

                return (
                  <label
                    key={optIdx}
                    onClick={() => handleSelectOption(currentQ.id, optIdx)}
                    className={`flex items-center gap-3.5 p-4 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/50 shadow-xs'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/60 bg-white'
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 transition-colors ${
                        isSelected
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {optionLetters[optIdx] || optIdx + 1}
                    </div>

                    <span className="text-xs sm:text-sm font-medium text-slate-800 flex-1 leading-snug">
                      {optionText}
                    </span>

                    <input
                      type="radio"
                      name={`q_${currentQ.id}`}
                      checked={isSelected}
                      onChange={() => handleSelectOption(currentQ.id, optIdx)}
                      className="text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                    />
                  </label>
                );
              })}
            </div>
          </div>

          {/* Bottom Actions Bar */}
          <div className="pt-6 mt-8 border-t border-slate-100 flex items-center justify-between gap-3">
            <div>
              {answers[currentQ.id] !== undefined && (
                <button
                  onClick={() => handleClearAnswer(currentQ.id)}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
                >
                  Clear Selection
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                id="btn-prev-question"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                className="flex items-center gap-1 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 disabled:opacity-40 disabled:pointer-events-none transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>

              {currentIndex < totalCount - 1 ? (
                <button
                  id="btn-next-question"
                  onClick={() => setCurrentIndex((prev) => Math.min(totalCount - 1, prev + 1))}
                  className="flex items-center gap-1 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition-colors"
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  id="btn-submit-exam-finish"
                  onClick={() => setShowConfirmModal(true)}
                  className="flex items-center gap-1 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors"
                >
                  <span>Submit Exam</span>
                  <Send className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Question Palette & Progress (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              Question Navigator
            </h3>

            {/* Status Legend */}
            <div className="grid grid-cols-2 gap-2 text-[11px] mb-4 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-1.5 text-slate-600">
                <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block"></span>
                <span>Answered ({answeredCount})</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-600">
                <span className="w-3 h-3 rounded-full bg-amber-400 inline-block"></span>
                <span>Review ({Object.keys(markedForReview).filter((k) => markedForReview[k]).length})</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-600">
                <span className="w-3 h-3 rounded-full bg-slate-200 inline-block"></span>
                <span>Unanswered ({unansweredCount})</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-600">
                <span className="w-3 h-3 rounded-full bg-indigo-600 inline-block"></span>
                <span>Current</span>
              </div>
            </div>

            {/* Questions Grid */}
            <div className="grid grid-cols-5 gap-2">
              {exam.questions.map((q, idx) => {
                const isCurrent = idx === currentIndex;
                const isAnswered = answers[q.id] !== undefined;
                const isReview = markedForReview[q.id];

                let btnStyles = 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100';

                if (isCurrent) {
                  btnStyles = 'bg-indigo-600 text-white border-indigo-600 ring-2 ring-indigo-300 font-bold';
                } else if (isReview) {
                  btnStyles = 'bg-amber-100 text-amber-800 border-amber-300 font-semibold';
                } else if (isAnswered) {
                  btnStyles = 'bg-emerald-100 text-emerald-800 border-emerald-300 font-semibold';
                }

                return (
                  <button
                    key={q.id}
                    id={`btn-nav-q-${idx + 1}`}
                    onClick={() => setCurrentIndex(idx)}
                    className={`h-9 rounded-xl border text-xs flex items-center justify-center transition-all ${btnStyles}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            {/* Instructions & Exit */}
            <div className="mt-6 pt-4 border-t border-slate-100">
              <button
                onClick={() => setShowExitModal(true)}
                className="w-full py-2 text-center text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition-colors"
              >
                Quit / Cancel Exam
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 mb-2">Ready to submit exam?</h3>
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed mb-4">
              Please review your completion summary before submitting. Once submitted, your answers will be graded and you cannot return to modify them.
            </p>

            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-2 text-xs mb-6">
              <div className="flex justify-between font-medium">
                <span className="text-slate-600">Total Questions:</span>
                <span className="font-bold text-slate-900">{totalCount}</span>
              </div>
              <div className="flex justify-between font-medium">
                <span className="text-emerald-700">Answered:</span>
                <span className="font-bold text-emerald-700">{answeredCount}</span>
              </div>
              <div className="flex justify-between font-medium">
                <span className="text-amber-700">Unanswered:</span>
                <span className="font-bold text-amber-700">{unansweredCount}</span>
              </div>
              <div className="flex justify-between font-medium">
                <span className="text-slate-600">Time Remaining:</span>
                <span className="font-bold font-mono text-slate-800">
                  {minutesLeft}m {secondsLeft}s
                </span>
              </div>
            </div>

            {unansweredCount > 0 && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs mb-4 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
                <span>You have {unansweredCount} unanswered questions!</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3">
              <button
                disabled={submitting}
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors"
              >
                Back to Questions
              </button>
              <button
                id="btn-confirm-submit"
                disabled={submitting}
                onClick={handlePerformSubmit}
                className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
              >
                {submitting ? 'Submitting...' : 'Confirm Submission'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Exit Exam Modal */}
      {showExitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 mb-2">Abandon this exam?</h3>
            <p className="text-xs text-slate-500 leading-relaxed mb-4">
              If you cancel now, your answers will not be recorded and you will return to the student dashboard.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setShowExitModal(false)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Continue Exam
              </button>
              <button
                id="btn-confirm-quit"
                onClick={onCancelAndReturn}
                className="px-3 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg"
              >
                Yes, Quit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
