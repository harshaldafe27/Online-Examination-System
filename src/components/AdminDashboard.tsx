import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { User, SubmissionResult, AdminStats } from '../types.ts';
import { api } from '../api/client.ts';
import {
  PlusCircle,
  Users,
  Award,
  CheckCircle2,
  XCircle,
  FileText,
  Search,
  RotateCcw,
  Trash2,
  Eye,
  Clock,
  ArrowUpDown,
  Filter,
  Layers,
  Sparkles,
  ExternalLink,
} from 'lucide-react';

interface AdminDashboardProps {
  user: User;
  onGoToSetExam: () => void;
  onOpenDbModal: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  user,
  onGoToSetExam,
  onOpenDbModal,
}) => {
  const [submissions, setSubmissions] = useState<SubmissionResult[]>([]);
  const [adminExams, setAdminExams] = useState<any[]>([]);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedExamFilter, setSelectedExamFilter] = useState('All');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<'All' | 'Passed' | 'Failed'>('All');

  // Selected submission modal breakdown
  const [selectedSubmissionForModal, setSelectedSubmissionForModal] = useState<SubmissionResult | null>(null);
  const [loadingModalDetail, setLoadingModalDetail] = useState<boolean>(false);

  const loadAdminData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [subsData, statsData, examsData] = await Promise.all([
        api.getAdminSubmissions(),
        api.getAdminStats(),
        api.getAdminExams(),
      ]);
      setSubmissions(subsData);
      setStats(statsData);
      setAdminExams(examsData);
    } catch (err: any) {
      setError(err.message || 'Failed to load administrator data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleDeleteExam = async (examId: string, title: string) => {
    if (!confirm(`Are you sure you want to delete the exam "${title}"? This cannot be undone.`)) {
      return;
    }
    try {
      await api.deleteExam(examId);
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete exam.');
    }
  };

  const handleOpenBreakdownModal = async (sub: SubmissionResult) => {
    try {
      setLoadingModalDetail(true);
      const detailed = await api.getSubmissionById(sub._id || sub.submissionId || '');
      setSelectedSubmissionForModal(detailed);
    } catch (err) {
      setSelectedSubmissionForModal(sub);
    } finally {
      setLoadingModalDetail(false);
    }
  };

  // Filter submissions
  const filteredSubmissions = submissions.filter((s) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      s.userName.toLowerCase().includes(q) ||
      s.userEmail.toLowerCase().includes(q) ||
      s.examTitle.toLowerCase().includes(q);

    const matchesExam = selectedExamFilter === 'All' || s.examTitle === selectedExamFilter;
    const matchesStatus =
      selectedStatusFilter === 'All' ||
      (selectedStatusFilter === 'Passed' && s.isPassed) ||
      (selectedStatusFilter === 'Failed' && !s.isPassed);

    return matchesSearch && matchesExam && matchesStatus;
  });

  const uniqueExamTitles = ['All', ...Array.from(new Set(submissions.map((s) => s.examTitle)))];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Admin Top Header Banner */}
      <div className="bg-gradient-to-r from-purple-900 via-slate-900 to-indigo-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-purple-950/20 mb-8 relative overflow-hidden flex items-center min-h-[140px]">
        <div className="relative z-10 w-full flex flex-col md:flex-row md:items-center justify-between gap-6 my-auto">
          <div className="flex flex-col justify-center">
            <div className="flex items-center gap-2 mb-2">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-purple-500/20 text-purple-200 border border-purple-400/30">
                Master Administration Control
              </span>
              <span className="text-xs text-purple-200">
                Logged in as: <strong className="text-white">{user.email}</strong>
              </span>
            </div>
            <motion.h1
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
              className="text-2xl sm:text-3xl font-extrabold tracking-tight"
            >
              Exam Administration & Grading Dashboard
            </motion.h1>
          </div>

          {/* Primary Action Button: Set New Exam */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              id="btn-set-new-exam"
              onClick={onGoToSetExam}
              className="px-5 py-3 rounded-xl bg-purple-500 hover:bg-purple-600 text-white font-bold text-xs sm:text-sm shadow-lg shadow-purple-500/30 transition-all flex items-center gap-2 shrink-0 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Set New Exam</span>
            </button>
          </div>
        </div>
      </div>

      {/* Aggregate Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Total Exams Created</span>
              <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <FileText className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 text-2xl font-black text-slate-900">{stats.totalExams}</div>
            <span className="text-[11px] text-slate-400 mt-1 block">
              {stats.activeExams} active examinations
            </span>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Student Attempts</span>
              <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 text-2xl font-black text-slate-900">{stats.totalAttempts}</div>
            <span className="text-[11px] text-slate-400 mt-1 block">
              Across {stats.uniqueStudentsCount} unique students
            </span>
          </div>
        </div>
      )}

      {/* Main Content: Student Attempts and Scores */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden mb-10">
        {/* Table Header / Filters Bar */}
        <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Student Exam Attempts & Scores</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Live submission logs recorded in MongoDB collection: <span className="font-mono font-semibold">submissions</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            {/* Search Input */}
            <div className="relative flex-1 sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="input-admin-search"
                type="text"
                placeholder="Search student or exam..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            {/* Exam Filter Dropdown */}
            {uniqueExamTitles.length > 2 && (
              <select
                id="select-exam-filter"
                value={selectedExamFilter}
                onChange={(e) => setSelectedExamFilter(e.target.value)}
                className="text-xs py-1.5 px-2.5 border border-slate-200 rounded-lg bg-slate-50 text-slate-700 focus:outline-none"
              >
                {uniqueExamTitles.map((t) => (
                  <option key={t} value={t}>
                    {t === 'All' ? 'All Exams' : t}
                  </option>
                ))}
              </select>
            )}

            {/* Status Filter */}
            <select
              id="select-status-filter"
              value={selectedStatusFilter}
              onChange={(e) => setSelectedStatusFilter(e.target.value as any)}
              className="text-xs py-1.5 px-2.5 border border-slate-200 rounded-lg bg-slate-50 text-slate-700 focus:outline-none"
            >
              <option value="All">All Statuses</option>
              <option value="Passed">Passed Only</option>
              <option value="Failed">Failed Only</option>
            </select>

            {/* Refresh */}
            <button
              id="btn-admin-refresh"
              onClick={loadAdminData}
              className="p-1.5 text-slate-500 hover:text-purple-600 hover:bg-purple-50 border border-slate-200 rounded-lg transition-colors"
              title="Refresh submissions"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Submissions Table */}
        {loading ? (
          <div className="py-16 text-center text-slate-400">
            <div className="animate-spin w-8 h-8 border-3 border-purple-600 border-t-transparent rounded-full mx-auto mb-3"></div>
            <p className="text-sm font-medium">Fetching submissions from MongoDB...</p>
          </div>
        ) : filteredSubmissions.length === 0 ? (
          <div className="py-16 text-center p-6">
            <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800">No attempts found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              No student submissions match your selected filters. When students take tests, their scores appear here immediately.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold tracking-wider">
                <tr>
                  <th className="py-3 px-4 sm:px-6">Student</th>
                  <th className="py-3 px-4">Exam Title</th>
                  <th className="py-3 px-4">Score / Max</th>
                  <th className="py-3 px-4">Percentage</th>
                  <th className="py-3 px-4">Result</th>
                  <th className="py-3 px-4">Duration</th>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSubmissions.map((sub) => {
                  const mins = Math.floor(sub.timeSpentSeconds / 60);
                  const secs = sub.timeSpentSeconds % 60;
                  return (
                    <tr key={sub._id || sub.submittedAt} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 sm:px-6">
                        <div className="font-bold text-slate-900">{sub.userName}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{sub.userEmail}</div>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-800">
                        {sub.examTitle}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-700">
                        <span className="font-bold text-slate-900">{sub.score}</span> / {sub.totalPossiblePoints}
                      </td>
                      <td className="py-3.5 px-4 font-black text-slate-900">
                        {sub.percentage}%
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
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
                      <td className="py-3.5 px-4 text-slate-500 font-mono text-xs">
                        {mins}m {secs}s
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 text-xs">
                        {new Date(sub.submittedAt).toLocaleDateString()} at{' '}
                        {new Date(sub.submittedAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          id={`btn-admin-view-breakdown-${sub._id}`}
                          onClick={() => handleOpenBreakdownModal(sub)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 hover:border-purple-300 hover:text-purple-700 hover:bg-purple-50 text-xs font-semibold text-slate-700 transition-colors bg-white shadow-2xs"
                        >
                          <Eye className="w-3.5 h-3.5 text-purple-600" />
                          <span>Review</span>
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

      {/* Section 2: Manage Exams Created by Admin */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Manage Examinations ({adminExams.length})</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Available exams visible to students for testing in the student dashboard.
            </p>
          </div>
          <button
            id="btn-set-exam-secondary"
            onClick={onGoToSetExam}
            className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5"
          >
            <PlusCircle className="w-4 h-4" />
            <span>+ Set New Exam</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {adminExams.map((exam) => (
            <div
              key={exam._id}
              className="p-5 rounded-xl border border-slate-200 hover:border-purple-200 transition-all bg-slate-50/50 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-purple-100 text-purple-800">
                    {exam.category || 'General'}
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {exam.questions?.length || 0} Questions
                  </span>
                </div>
                <h3 className="font-bold text-slate-900 text-sm leading-snug">{exam.title}</h3>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">{exam.description}</p>

                <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between text-xs text-slate-600">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>{exam.durationMinutes} mins</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <Award className="w-3.5 h-3.5 text-slate-400" />
                    <span>Pass: {exam.passPercentage}%</span>
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-end">
                <button
                  id={`btn-delete-exam-${exam._id}`}
                  onClick={() => handleDeleteExam(exam._id, exam.title)}
                  className="text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2.5 py-1 rounded-lg transition-colors flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Exam</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Submission Detail Modal */}
      {selectedSubmissionForModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 my-8 max-h-[85vh] flex flex-col">
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-4 border-b border-slate-100 mb-4">
              <div>
                <span className="text-xs font-bold text-purple-600 uppercase tracking-wider">
                  Student Attempt Review
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  {selectedSubmissionForModal.examTitle}
                </h3>
                <p className="text-xs text-slate-500">
                  Student: <strong className="text-slate-800">{selectedSubmissionForModal.userName}</strong> ({selectedSubmissionForModal.userEmail})
                </p>
              </div>

              <button
                onClick={() => setSelectedSubmissionForModal(null)}
                className="text-slate-400 hover:text-slate-700 p-1 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {/* Quick Score Metrics */}
            <div className="grid grid-cols-3 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200 mb-4 text-center">
              <div>
                <div className="text-[11px] text-slate-400 font-medium">Score Earned</div>
                <div className="text-base font-bold text-slate-900">
                  {selectedSubmissionForModal.score} / {selectedSubmissionForModal.totalPossiblePoints}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400 font-medium">Percentage</div>
                <div className="text-base font-black text-slate-900">
                  {selectedSubmissionForModal.percentage}%
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400 font-medium">Status</div>
                <div className="mt-0.5">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold ${
                      selectedSubmissionForModal.isPassed
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {selectedSubmissionForModal.isPassed ? 'Passed' : 'Failed'}
                  </span>
                </div>
              </div>
            </div>

            {/* Questions breakdown scrollable */}
            <div className="overflow-y-auto space-y-4 pr-1 flex-1">
              {selectedSubmissionForModal.detailedBreakdown?.map((q, idx) => (
                <div
                  key={q.id || idx}
                  className={`p-4 rounded-xl border text-xs ${
                    q.isCorrect ? 'border-emerald-200 bg-emerald-50/20' : 'border-rose-200 bg-rose-50/20'
                  }`}
                >
                  <div className="flex items-center justify-between font-bold mb-2">
                    <span className="text-slate-700">Question {idx + 1}</span>
                    <span className={q.isCorrect ? 'text-emerald-700' : 'text-rose-700'}>
                      {q.isCorrect ? `Correct (+${q.pointsAwarded} pts)` : 'Incorrect (0 pts)'}
                    </span>
                  </div>
                  <p className="font-semibold text-slate-900 mb-3">{q.text}</p>

                  <div className="space-y-1.5">
                    {q.options.map((opt, optIdx) => {
                      const isCorrect = q.correctOptionIndex === optIdx;
                      const isStudent = q.selectedOptionIndex === optIdx;

                      let rowStyle = 'bg-white border-slate-200 text-slate-600';
                      if (isCorrect) {
                        rowStyle = 'bg-emerald-50 border-emerald-400 text-emerald-900 font-medium';
                      } else if (isStudent && !isCorrect) {
                        rowStyle = 'bg-rose-50 border-rose-400 text-rose-900';
                      }

                      return (
                        <div
                          key={optIdx}
                          className={`p-2 rounded-lg border flex items-center justify-between ${rowStyle}`}
                        >
                          <span>{opt}</span>
                          <div className="flex items-center gap-1.5 font-bold text-[10px]">
                            {isStudent && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-700 text-white">
                                Student Answer
                              </span>
                            )}
                            {isCorrect && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white">
                                Correct Answer
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {q.explanation && (
                    <div className="mt-2.5 p-2 bg-slate-50 rounded-lg text-slate-600 border border-slate-200 text-[11px]">
                      <strong>Explanation:</strong> {q.explanation}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Modal Footer */}
            <div className="pt-4 mt-4 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setSelectedSubmissionForModal(null)}
                className="px-4 py-2 bg-slate-800 text-white rounded-xl text-xs font-semibold hover:bg-slate-900"
              >
                Close Review
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
