import React, { useState } from 'react';
import { User, UserRole } from '../types.ts';
import { api } from '../api/client.ts';
import {
  GraduationCap,
  ShieldCheck,
  User as UserIcon,
  Lock,
  Mail,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

interface AuthViewProps {
  onAuthSuccess: (user: User) => void;
  initialRole?: UserRole;
}

export const AuthView: React.FC<AuthViewProps> = ({ onAuthSuccess, initialRole = 'student' }) => {
  const [activePortal, setActivePortal] = useState<UserRole>(initialRole);
  const [isStudentSignUp, setIsStudentSignUp] = useState<boolean>(false);

  // Form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const resetMessages = () => {
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const handlePortalSwitch = (portal: UserRole) => {
    setActivePortal(portal);
    resetMessages();
    setEmail('');
    setPassword('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);

    try {
      if (activePortal === 'admin') {
        const res = await api.adminLogin({ email, password });
        setSuccessMessage('Admin verification successful. Access granted.');
        setTimeout(() => {
          onAuthSuccess(res.user);
        }, 300);
      } else if (isStudentSignUp) {
        if (!name.trim()) {
          throw new Error('Please enter your full name.');
        }
        if (password !== confirmPassword) {
          throw new Error('Passwords do not match. Please verify.');
        }
        const res = await api.signup({ name, email, password });
        setSuccessMessage('Registration successful! Redirecting to student dashboard...');
        setTimeout(() => {
          onAuthSuccess(res.user);
        }, 400);
      } else {
        const res = await api.login({ email, password });
        setSuccessMessage('Welcome back! Loading your dashboard...');
        setTimeout(() => {
          onAuthSuccess(res.user);
        }, 300);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-slate-50">
      <div className="max-w-md w-full">
        {/* Portal Type Switcher */}
        <div className="mb-6 p-1 bg-slate-200/80 rounded-xl flex items-center shadow-inner">
          <button
            id="tab-portal-student"
            type="button"
            onClick={() => handlePortalSwitch('student')}
            className={`flex-1 py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
              activePortal === 'student'
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            <span>Student Portal</span>
          </button>
          <button
            id="tab-portal-admin"
            type="button"
            onClick={() => handlePortalSwitch('admin')}
            className={`flex-1 py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
              activePortal === 'admin'
                ? 'bg-white text-purple-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Admin Portal</span>
          </button>
        </div>

        {/* Card Box */}
        <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/60 border border-slate-200/80 p-6 sm:p-8">
          {/* Header */}
          <div className="text-center mb-6">
            <div
              className={`w-12 h-12 mx-auto mb-3 rounded-2xl flex items-center justify-center shadow-md ${
                activePortal === 'admin'
                  ? 'bg-purple-600 text-white shadow-purple-200'
                  : 'bg-indigo-600 text-white shadow-indigo-200'
              }`}
            >
              {activePortal === 'admin' ? (
                <ShieldCheck className="w-6 h-6" />
              ) : (
                <GraduationCap className="w-6 h-6" />
              )}
            </div>

            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              {activePortal === 'admin'
                ? 'Admin Control Login'
                : isStudentSignUp
                ? 'Create Student Account'
                : 'Student Examination Login'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              {activePortal === 'admin'
                ? 'Sign in with your administrator account'
                : isStudentSignUp
                ? 'Register your profile to access exams set by administrators'
                : 'Sign in to access assigned exams, attempt tests, and view scores'}
            </p>
          </div>

          {/* Student Sub-Tab Switcher */}
          {activePortal === 'student' && (
            <div className="flex border-b border-slate-200 mb-6">
              <button
                id="btn-subtab-signin"
                type="button"
                onClick={() => {
                  setIsStudentSignUp(false);
                  resetMessages();
                }}
                className={`flex-1 pb-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors ${
                  !isStudentSignUp
                    ? 'border-indigo-600 text-indigo-600'
                    : 'border-transparent text-slate-500 hover:text-slate-700'
                }`}
              >
                Sign In
              </button>
              <button
                id="btn-subtab-signup"
                type="button"
                onClick={() => {
                  setIsStudentSignUp(true);
                  resetMessages();
                }}
                className={`flex-1 pb-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors ${
                  isStudentSignUp
                    ? 'border-indigo-600 text-indigo-600'
                    : 'border-transparent text-slate-500 hover:text-slate-700'
                }`}
              >
                Sign Up (New Student)
              </button>
            </div>
          )}

          {/* Error / Success Alerts */}
          {errorMessage && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Auth Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Full Name for Student Sign Up */}
            {activePortal === 'student' && isStudentSignUp && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <UserIcon className="w-4 h-4" />
                  </div>
                  <input
                    id="input-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Alex Johnson"
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                  />
                </div>
              </div>
            )}

            {/* Email */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  id="input-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={activePortal === 'admin' ? 'admin@exam.com' : 'student@example.edu'}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  id="input-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                />
              </div>
            </div>

            {/* Confirm Password for Student Sign Up */}
            {activePortal === 'student' && isStudentSignUp && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Confirm Password</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    id="input-confirm-password"
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                  />
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              id="btn-submit-auth"
              type="submit"
              disabled={loading}
              className={`w-full mt-2 py-2.5 px-4 rounded-xl text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-md transition-all ${
                activePortal === 'admin'
                  ? 'bg-purple-600 hover:bg-purple-700 shadow-purple-200'
                  : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200'
              } disabled:opacity-70`}
            >
              {loading ? (
                <span>Authenticating...</span>
              ) : (
                <>
                  <span>
                    {activePortal === 'admin'
                      ? 'Sign In to Admin Dashboard'
                      : isStudentSignUp
                      ? 'Create Student Account'
                      : 'Sign In to Exam Portal'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
