import React, { useEffect, useState } from 'react';
import { SubmissionResult } from '../types.ts';
import { api } from '../api/client.ts';
import {
  Trophy,
  XCircle,
  CheckCircle2,
  ArrowLeft,
  Clock,
  Award,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  Check,
  X,
} from 'lucide-react';

interface ExamResultViewProps {
  submissionId?: string;
  initialResult?: SubmissionResult | null;
  onReturnToDashboard: () => void;
  onRetakeExam?: (examId: string) => void;
}

export const ExamResultView: React.FC<ExamResultViewProps> = ({
  submissionId,
  initialResult,
  onReturnToDashboard,
  onRetakeExam,
}) => {
  const [result, setResult] = useState<SubmissionResult | null>(initialResult || null);
  const [loading, setLoading] = useState<boolean>(!initialResult && !!submissionId);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialResult) {
      setResult(initialResult);
      return;
    }

    if (submissionId) {
      setLoading(true);
      api
        .getSubmissionById(submissionId)
        .then((data) => {
          setResult(data);
          setLoading(false);
        })
        .catch((err) => {
          setError(err.message || 'Failed to retrieve examination results.');
          setLoading(false);
        });
    }
  }, [submissionId, initialResult]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center">
        <div className="animate-spin w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full mb-4"></div>
        <h3 className="text-base font-bold text-slate-800">Calculating Examination Results...</h3>
        <p className="text-xs text-slate-500 mt-1">Evaluating answers and generating score breakdown</p>
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="max-w-md mx-auto my-16 bg-white p-8 rounded-2xl border border-slate-200 text-center shadow-md">
        <XCircle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-slate-800">Result Not Found</h3>
        <p className="text-xs text-slate-500 mt-2">{error || 'Could not load submission data.'}</p>
        <button
          onClick={onReturnToDashboard}
          className="mt-6 px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-semibold"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  const mins = Math.floor(result.timeSpentSeconds / 60);
  const secs = result.timeSpentSeconds % 60;
  const passRequirement = result.passPercentage || 50;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Back button */}
      <div className="mb-6 flex items-center justify-between">
        <button
          id="btn-return-dashboard-top"
          onClick={onReturnToDashboard}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-bold text-slate-700 hover:text-indigo-600 hover:bg-white rounded-lg border border-slate-200 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Exam Dashboard</span>
        </button>

        <span className="text-xs text-slate-400 font-medium">
          Submitted on {new Date(result.submittedAt).toLocaleString()}
        </span>
      </div>

      {/* Main Scorecard Banner */}
      <div
        className={`rounded-3xl border p-6 sm:p-8 text-center relative overflow-hidden shadow-xl mb-8 ${
          result.isPassed
            ? 'bg-gradient-to-b from-emerald-500/10 via-emerald-500/5 to-white border-emerald-200'
            : 'bg-gradient-to-b from-rose-500/10 via-rose-500/5 to-white border-rose-200'
        }`}
      >
        <div className="max-w-2xl mx-auto">
          {/* Trophy / Status Icon */}
          <div
            className={`w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center shadow-lg ${
              result.isPassed
                ? 'bg-emerald-600 text-white shadow-emerald-200'
                : 'bg-rose-600 text-white shadow-rose-200'
            }`}
          >
            {result.isPassed ? <Trophy className="w-8 h-8" /> : <XCircle className="w-8 h-8" />}
          </div>

          <span
            className={`inline-block px-3 py-1 rounded-full text-xs font-bold tracking-wide uppercase mb-2 ${
              result.isPassed
                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                : 'bg-rose-100 text-rose-800 border border-rose-300'
            }`}
          >
            {result.isPassed ? 'Exam Passed' : 'Exam Failed'}
          </span>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {result.examTitle}
          </h1>

          <p className="text-xs sm:text-sm text-slate-600 mt-2">
            Student: <span className="font-semibold text-slate-800">{result.userName}</span> ({result.userEmail})
          </p>

          {/* Large Score Metric */}
          <div className="my-6 py-4 px-6 bg-white/80 backdrop-blur-xs rounded-2xl border border-slate-200/80 inline-flex flex-col items-center shadow-xs">
            <div className="text-4xl sm:text-5xl font-black text-slate-900 tracking-tight">
              {result.percentage}%
            </div>
            <div className="text-xs font-bold text-slate-500 mt-1">
              Score: {result.score} / {result.totalPossiblePoints} Marks
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Passing requirement: {passRequirement}%
            </div>
          </div>

          {/* Quick Metrics 4-grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-lg mx-auto text-left">
            <div className="bg-white rounded-xl p-3 border border-slate-200">
              <div className="text-[11px] text-slate-400 font-medium">Total Questions</div>
              <div className="text-base font-bold text-slate-800 mt-0.5">{result.totalQuestions}</div>
            </div>
            <div className="bg-white rounded-xl p-3 border border-slate-200">
              <div className="text-[11px] text-emerald-600 font-medium">Correct Answers</div>
              <div className="text-base font-bold text-emerald-700 mt-0.5">{result.correctCount}</div>
            </div>
            <div className="bg-white rounded-xl p-3 border border-slate-200">
              <div className="text-[11px] text-rose-500 font-medium">Incorrect</div>
              <div className="text-base font-bold text-rose-600 mt-0.5">
                {result.totalQuestions - result.correctCount}
              </div>
            </div>
            <div className="bg-white rounded-xl p-3 border border-slate-200">
              <div className="text-[11px] text-slate-400 font-medium">Time Taken</div>
              <div className="text-base font-bold text-slate-800 mt-0.5 font-mono">
                {mins}m {secs}s
              </div>
            </div>
          </div>

          {/* Action CTA Buttons */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              id="btn-return-dashboard-main"
              onClick={onReturnToDashboard}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-indigo-200 transition-all flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to Exam Dashboard</span>
            </button>

            {onRetakeExam && (
              <button
                id="btn-retake-exam"
                onClick={() => onRetakeExam(result.examId)}
                className="px-5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-semibold text-xs sm:text-sm shadow-xs transition-colors flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4 text-slate-500" />
                <span>Retake This Exam</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Detailed Question Review Section */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-8">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Detailed Question Breakdown</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Review your submitted answers compared with correct solutions and pedagogical explanations.
            </p>
          </div>
          <span className="text-xs font-bold text-slate-400">
            {result.detailedBreakdown?.length || 0} Questions
          </span>
        </div>

        <div className="space-y-6">
          {result.detailedBreakdown?.map((q, idx) => {
            const isAnswered = q.selectedOptionIndex !== null && q.selectedOptionIndex !== undefined;
            const letters = ['A', 'B', 'C', 'D', 'E'];

            return (
              <div
                key={q.id || idx}
                className={`p-5 rounded-2xl border transition-all ${
                  q.isCorrect
                    ? 'border-emerald-200 bg-emerald-50/20'
                    : 'border-rose-200 bg-rose-50/20'
                }`}
              >
                {/* Question Header & Points */}
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700">
                      Question {idx + 1}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 ${
                        q.isCorrect
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {q.isCorrect ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" /> Correct
                        </>
                      ) : (
                        <>
                          <X className="w-3 h-3 text-rose-600" /> Incorrect
                        </>
                      )}
                    </span>
                  </div>

                  <span className="text-xs font-bold font-mono text-slate-700">
                    +{q.pointsAwarded} / {q.points} pts
                  </span>
                </div>

                {/* Question Text */}
                <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-snug mb-4">
                  {q.text}
                </h3>

                {/* Options List */}
                <div className="space-y-2 mb-4">
                  {q.options.map((optText, optIdx) => {
                    const isStudentChoice = q.selectedOptionIndex === optIdx;
                    const isCorrectAnswer = q.correctOptionIndex === optIdx;

                    let optBg = 'bg-white border-slate-200 text-slate-700';

                    if (isCorrectAnswer) {
                      optBg = 'bg-emerald-50 border-emerald-400 text-emerald-950 font-medium';
                    } else if (isStudentChoice && !isCorrectAnswer) {
                      optBg = 'bg-rose-50 border-rose-400 text-rose-950 line-through decoration-rose-400';
                    }

                    return (
                      <div
                        key={optIdx}
                        className={`flex items-center justify-between p-3 rounded-xl border text-xs sm:text-sm ${optBg}`}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`w-6 h-6 rounded-md flex items-center justify-center font-bold text-xs shrink-0 ${
                              isCorrectAnswer
                                ? 'bg-emerald-600 text-white'
                                : isStudentChoice
                                ? 'bg-rose-600 text-white'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {letters[optIdx] || optIdx + 1}
                          </span>
                          <span className="leading-snug">{optText}</span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {isStudentChoice && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-white">
                              Your Choice
                            </span>
                          )}
                          {isCorrectAnswer && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-600 text-white flex items-center gap-1">
                              <Check className="w-2.5 h-2.5" /> Correct Answer
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Explanation Box */}
                {q.explanation && (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 flex items-start gap-2.5">
                    <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-slate-900 block mb-0.5">Explanation:</span>
                      <p className="leading-relaxed text-slate-600">{q.explanation}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Bottom Return Button */}
        <div className="mt-8 pt-6 border-t border-slate-100 flex justify-center">
          <button
            id="btn-return-dashboard-bottom"
            onClick={onReturnToDashboard}
            className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-indigo-200 transition-all flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Exam Dashboard</span>
          </button>
        </div>
      </div>
    </div>
  );
};
