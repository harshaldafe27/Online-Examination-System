import React, { useState, useEffect } from 'react';
import { User, DbStatus, SubmissionResult } from './types.ts';
import { api } from './api/client.ts';
import { Navbar } from './components/Navbar.tsx';
import { AuthView } from './components/AuthView.tsx';
import { StudentDashboard } from './components/StudentDashboard.tsx';
import { ExamTakingView } from './components/ExamTakingView.tsx';
import { ExamResultView } from './components/ExamResultView.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { SetExamDashboard } from './components/SetExamDashboard.tsx';
import { MongoStatusModal } from './components/MongoStatusModal.tsx';

type AppView =
  | 'auth'
  | 'student-dashboard'
  | 'student-taking'
  | 'student-result'
  | 'admin-dashboard'
  | 'admin-set-exam';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem('exam_user_session');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [activeView, setActiveView] = useState<AppView>(() => {
    try {
      const savedUser = localStorage.getItem('exam_user_session');
      if (savedUser) {
        const parsed = JSON.parse(savedUser);
        return parsed.role === 'admin' ? 'admin-dashboard' : 'student-dashboard';
      }
    } catch {}
    return 'auth';
  });

  // Flow parameters
  const [activeExamIdForTaking, setActiveExamIdForTaking] = useState<string | null>(null);
  const [activeSubmissionResult, setActiveSubmissionResult] = useState<SubmissionResult | null>(null);
  const [activeSubmissionIdForReview, setActiveSubmissionIdForReview] = useState<string | null>(null);

  // DB Status
  const [dbStatus, setDbStatus] = useState<DbStatus | null>(null);
  const [isDbModalOpen, setIsDbModalOpen] = useState<boolean>(false);

  // Poll DB Status on mount
  useEffect(() => {
    api
      .getDbStatus()
      .then(setDbStatus)
      .catch(() => {});
  }, []);

  // Sync user changes to localStorage
  const handleAuthSuccess = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem('exam_user_session', JSON.stringify(user));
    if (user.role === 'admin') {
      setActiveView('admin-dashboard');
    } else {
      setActiveView('student-dashboard');
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('exam_user_session');
    setActiveExamIdForTaking(null);
    setActiveSubmissionResult(null);
    setActiveSubmissionIdForReview(null);
    setActiveView('auth');
  };

  // Student Flow Navigation
  const handleSelectExamToAttempt = (examId: string) => {
    setActiveExamIdForTaking(examId);
    setActiveSubmissionResult(null);
    setActiveSubmissionIdForReview(null);
    setActiveView('student-taking');
  };

  const handleSubmitExamSuccess = (result: SubmissionResult) => {
    setActiveSubmissionResult(result);
    setActiveSubmissionIdForReview(result._id || result.submissionId || null);
    setActiveView('student-result');
  };

  const handleViewPastResult = (submissionId: string) => {
    setActiveSubmissionResult(null);
    setActiveSubmissionIdForReview(submissionId);
    setActiveView('student-result');
  };

  const handleReturnToStudentDashboard = () => {
    setActiveExamIdForTaking(null);
    setActiveSubmissionResult(null);
    setActiveSubmissionIdForReview(null);
    setActiveView('student-dashboard');
  };

  // Admin Flow Navigation
  const handleGoToSetExam = () => {
    setActiveView('admin-set-exam');
  };

  const handleBackToAdminDashboard = () => {
    setActiveView('admin-dashboard');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      {/* Top Navigation */}
      <Navbar
        user={currentUser}
        dbStatus={dbStatus}
        onLogout={handleLogout}
        onOpenDbModal={() => setIsDbModalOpen(true)}
        activeView={activeView}
      />

      {/* Main App Content Viewport */}
      <main className="flex-1">
        {/* State 1: Unauthenticated -> Auth Screen */}
        {!currentUser && (
          <AuthView onAuthSuccess={handleAuthSuccess} initialRole="student" />
        )}

        {/* State 2: Student Flow */}
        {currentUser && currentUser.role === 'student' && (
          <>
            {activeView === 'student-dashboard' && (
              <StudentDashboard
                user={currentUser}
                onSelectExamToAttempt={handleSelectExamToAttempt}
                onViewPastResult={handleViewPastResult}
              />
            )}

            {activeView === 'student-taking' && activeExamIdForTaking && (
              <ExamTakingView
                examId={activeExamIdForTaking}
                user={currentUser}
                onSubmitSuccess={handleSubmitExamSuccess}
                onCancelAndReturn={handleReturnToStudentDashboard}
              />
            )}

            {activeView === 'student-result' && (
              <ExamResultView
                initialResult={activeSubmissionResult}
                submissionId={activeSubmissionIdForReview || undefined}
                onReturnToDashboard={handleReturnToStudentDashboard}
                onRetakeExam={(examId) => handleSelectExamToAttempt(examId)}
              />
            )}
          </>
        )}

        {/* State 3: Admin Flow */}
        {currentUser && currentUser.role === 'admin' && (
          <>
            {activeView === 'admin-dashboard' && (
              <AdminDashboard
                user={currentUser}
                onGoToSetExam={handleGoToSetExam}
                onOpenDbModal={() => setIsDbModalOpen(true)}
              />
            )}

            {activeView === 'admin-set-exam' && (
              <SetExamDashboard
                user={currentUser}
                onBackToDashboard={handleBackToAdminDashboard}
                onExamCreatedSuccess={handleBackToAdminDashboard}
              />
            )}
          </>
        )}
      </main>

      {/* MongoDB Status and Details Modal */}
      <MongoStatusModal
        isOpen={isDbModalOpen}
        onClose={() => setIsDbModalOpen(false)}
        dbStatus={dbStatus}
        onStatusUpdated={(newStatus) => setDbStatus(newStatus)}
      />
    </div>
  );
}
