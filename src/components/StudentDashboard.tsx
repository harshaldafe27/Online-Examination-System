import React, { useState, useEffect } from 'react';
import { User, ExamSummary, SubmissionResult } from '../types.ts';
import { api } from '../api/client.ts';
import {
  BookOpen,
  Clock,
  Award,
  CheckCircle2,
  XCircle,
  Play,
  History,
  Search,
  ChevronRight,
  TrendingUp,
  FileCheck2,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';

interface StudentDashboardProps {
  user: User;
  onSelectExamToAttempt: (examId: string) => void;
  onViewPastResult: (submissionId: string) => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  user,
  onSelectExamToAttempt,
  onViewPastResult,
}) => {
  const [exams, setExams] = useState<ExamSummary[]>([]);
  const [mySubmissions, setMySubmissions] = useState<SubmissionResult[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'available' | 'history'>('available');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [examsData, subsData] = await Promise.all([
        api.getExams(),
        api.getMySubmissions(user._id),
      ]);
      setExams(examsData);
      setMySubmissions(subsData);
    } catch (err: any) {
      setError(err.message || 'Failed to load exam data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user._id]);

  // Extract unique categories
  const categories = ['All', ...Array.from(new Set(exams.map((e) => e.category || 'General')))];

  // Filter exams
  const filteredExams = exams.filter((e) => {
    const matchesSearch =
      e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || e.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Calculate Student Stats
  const totalCompleted = mySubmissions.length;
  const passedCount = mySubmissions.filter((s) => s.isPassed).length;
  const avgScore =
    totalCompleted > 0
      ? Math.round(mySubmissions.reduce((sum, s) => sum + s.percentage, 0) / totalCompleted)
      : 0;

  // Map of examId -> latest submission
  const submissionsByExam: Record<string, SubmissionResult> = {};
  mySubmissions.forEach((sub) => {
    if (!submissionsByExam[sub.examId]) {
      submissionsByExam[sub.examId] = sub;
    }
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-indigo-700 via-indigo-800 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-indigo-900/10 mb-8 relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-10 pointer-events-none flex items-center justify-end pr-8">
          <BookOpen className="w-64 h-64" />
        </div>

        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/15 text-indigo-100 backdrop-blur-xs mb-3 border border-white/10">
            Student Assessment Portal
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome back, {user.name}!
          </h1>
          <p className="mt-2 text-indigo-100 text-sm leading-relaxed">
            Select an examination below to begin your test. All exams are timed and graded automatically with immediate detailed result breakdown.
          </p>

          {/* Quick Metrics Bar */}
          <div className="mt-6 grid grid-cols-3 gap-3 sm:gap-4 max-w-md">
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-3 border border-white/10">
              <div className="text-xs text-indigo-200 font-medium">Tests Taken</div>
              <div className="text-xl font-bold mt-0.5">{totalCompleted}</div>
            </div>
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-3 border border-white/10">
              <div className="text-xs text-indigo-200 font-medium">Avg Score</div>
              <div className="text-xl font-bold mt-0.5">{avgScore}%</div>
            </div>
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-3 border border-white/10">
              <div className="text-xs text-indigo-200 font-medium">Passed</div>
              <div className="text-xl font-bold mt-0.5">{passedCount}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200 pb-4 mb-6">
        <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-xl">
          <button
            id="tab-available-exams"
            onClick={() => setActiveTab('available')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
              activeTab === 'available'
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Available Exams ({exams.length})</span>
          </button>
          <button
            id="tab-exam-history"
            onClick={() => setActiveTab('history')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
              activeTab === 'history'
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <History className="w-4 h-4" />
            <span>My Results History ({mySubmissions.length})</span>
          </button>
        </div>

        {activeTab === 'available' && (
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="search-exams"
                type="text"
                placeholder="Search exams..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs sm:text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <button
              id="btn-refresh-exams"
              onClick={loadData}
              className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 border border-slate-200 rounded-lg transition-colors"
              title="Refresh exams list"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Error state */}
      {error && (
        <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={loadData}
            className="text-xs font-bold underline hover:text-rose-900"
          >
            Retry
          </button>
        </div>
      )}

      {/* Tab 1: Available Exams */}
      {activeTab === 'available' && (
        <div>
          {/* Category Chips */}
          {categories.length > 2 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-4 scrollbar-none">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                    selectedCategory === cat
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          {loading ? (
            <div className="py-16 text-center text-slate-400">
              <div className="animate-spin w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full mx-auto mb-3"></div>
              <p className="text-sm font-medium">Loading available exams from database...</p>
            </div>
          ) : filteredExams.length === 0 ? (
            <div className="py-16 text-center bg-white rounded-2xl border border-slate-200 p-8">
              <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-800">No exams available</h3>
              <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-sm mx-auto">
                There are currently no active exams matching your criteria. Check back later or ask an administrator to set an exam.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredExams.map((exam) => {
                const pastSub = submissionsByExam[exam._id];
                return (
                  <div
                    key={exam._id}
                    id={`exam-card-${exam._id}`}
                    className="bg-white rounded-2xl border border-slate-200 hover:border-indigo-300 hover:shadow-lg hover:shadow-indigo-100/50 transition-all flex flex-col justify-between overflow-hidden group"
                  >
                    <div className="p-6">
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="px-2.5 py-1 text-[11px] font-bold rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100">
                          {exam.category || 'General'}
                        </span>
                        {pastSub && (
                          <span
                            className={`px-2 py-0.5 text-[10px] font-bold rounded-full flex items-center gap-1 ${
                              pastSub.isPassed
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                          >
                            {pastSub.isPassed ? (
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <XCircle className="w-3 h-3 text-rose-600" />
                            )}
                            {pastSub.percentage}% Score
                          </span>
                        )}
                      </div>

                      <h3 className="text-lg font-bold text-slate-900 group-hover:text-indigo-600 transition-colors leading-snug">
                        {exam.title}
                      </h3>
                      <p className="text-xs text-slate-500 mt-2 line-clamp-2 leading-relaxed">
                        {exam.description || 'Comprehensive evaluation covering key curriculum concepts and objective knowledge.'}
                      </p>

                      {/* Exam Specs */}
                      <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-3 gap-2 text-center">
                        <div className="bg-slate-50 rounded-lg p-2 border border-slate-100">
                          <div className="flex items-center justify-center text-slate-400 mb-1">
                            <Clock className="w-3.5 h-3.5" />
                          </div>
                          <span className="text-xs font-bold text-slate-800 block">
                            {exam.durationMinutes} min
                          </span>
                          <span className="text-[10px] text-slate-400">Duration</span>
                        </div>
                        <div className="bg-slate-50 rounded-lg p-2 border border-slate-100">
                          <div className="flex items-center justify-center text-slate-400 mb-1">
                            <FileCheck2 className="w-3.5 h-3.5" />
                          </div>
                          <span className="text-xs font-bold text-slate-800 block">
                            {exam.questionCount} Qs
                          </span>
                          <span className="text-[10px] text-slate-400">Questions</span>
                        </div>
                        <div className="bg-slate-50 rounded-lg p-2 border border-slate-100">
                          <div className="flex items-center justify-center text-slate-400 mb-1">
                            <Award className="w-3.5 h-3.5" />
                          </div>
                          <span className="text-xs font-bold text-slate-800 block">
                            {exam.passPercentage}%
                          </span>
                          <span className="text-[10px] text-slate-400">To Pass</span>
                        </div>
                      </div>
                    </div>

                    {/* Bottom Action Footer */}
                    <div className="p-4 bg-slate-50/70 border-t border-slate-100 flex items-center gap-2">
                      {pastSub && (
                        <button
                          id={`btn-view-past-${exam._id}`}
                          onClick={() => onViewPastResult(pastSub._id || pastSub.submissionId || '')}
                          className="flex-1 py-2 px-3 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors"
                        >
                          View Result
                        </button>
                      )}
                      <button
                        id={`btn-attempt-${exam._id}`}
                        onClick={() => onSelectExamToAttempt(exam._id)}
                        className={`flex-1 py-2 px-4 text-xs font-bold text-white rounded-xl shadow-sm transition-all flex items-center justify-center gap-1.5 ${
                          pastSub
                            ? 'bg-slate-800 hover:bg-slate-900'
                            : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200'
                        }`}
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>{pastSub ? 'Retake Exam' : 'Attempt Exam'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Results History */}
      {activeTab === 'history' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          {mySubmissions.length === 0 ? (
            <div className="py-16 text-center p-8">
              <History className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-800">No past attempts recorded</h3>
              <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-sm mx-auto">
                You have not completed any examinations yet. Head over to the Available Exams tab and start a test!
              </p>
              <button
                onClick={() => setActiveTab('available')}
                className="mt-4 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition-colors"
              >
                Browse Exams
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold tracking-wider">
                  <tr>
                    <th className="py-3.5 px-4 sm:px-6">Exam Title</th>
                    <th className="py-3.5 px-4">Score</th>
                    <th className="py-3.5 px-4">Percentage</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Time Spent</th>
                    <th className="py-3.5 px-4">Submitted</th>
                    <th className="py-3.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {mySubmissions.map((sub) => {
                    const mins = Math.floor(sub.timeSpentSeconds / 60);
                    const secs = sub.timeSpentSeconds % 60;
                    return (
                      <tr key={sub._id || sub.submittedAt} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-4 px-4 sm:px-6 font-semibold text-slate-900">
                          {sub.examTitle}
                        </td>
                        <td className="py-4 px-4 text-slate-700 font-medium">
                          <span className="font-bold text-slate-900">{sub.score}</span> / {sub.totalPossiblePoints}
                        </td>
                        <td className="py-4 px-4 font-bold text-slate-900">
                          {sub.percentage}%
                        </td>
                        <td className="py-4 px-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              sub.isPassed
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                          >
                            {sub.isPassed ? (
                              <>
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Passed
                              </>
                            ) : (
                              <>
                                <XCircle className="w-3 h-3 text-rose-600" /> Failed
                              </>
                            )}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-slate-500 font-mono text-xs">
                          {mins}m {secs}s
                        </td>
                        <td className="py-4 px-4 text-slate-500 text-xs">
                          {new Date(sub.submittedAt).toLocaleDateString()} at{' '}
                          {new Date(sub.submittedAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="py-4 px-4 text-right">
                          <button
                            id={`btn-review-sub-${sub._id}`}
                            onClick={() => onViewPastResult(sub._id || '')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-indigo-300 hover:text-indigo-600 text-xs font-semibold text-slate-700 transition-colors bg-white"
                          >
                            <span>Breakdown</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
