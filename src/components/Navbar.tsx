import React from 'react';
import { User, DbStatus } from '../types.ts';
import {
  GraduationCap,
  ShieldCheck,
  LogOut,
  Database,
  User as UserIcon,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

interface NavbarProps {
  user: User | null;
  dbStatus: DbStatus | null;
  onLogout: () => void;
  onOpenDbModal: () => void;
  onSwitchPortal?: (role: 'student' | 'admin') => void;
  activeView: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  user,
  dbStatus,
  onLogout,
  onOpenDbModal,
  onSwitchPortal,
  activeView,
}) => {
  return (
    <header id="app-header" className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-200">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg text-slate-900 tracking-tight">ExamPortal</span>
              <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                Online
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium">Evaluation & Testing System</p>
          </div>
        </div>

        {/* Center/Right Items */}
        <div className="flex items-center gap-3 sm:gap-4">
          {/* MongoDB Status Pill - Visible only for Admin */}
          {user?.role === 'admin' && (
            <button
              id="btn-db-status"
              onClick={onOpenDbModal}
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-700 transition-colors"
              title="Click to view MongoDB status"
            >
              <Database className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden md:inline">MongoDB:</span>
              {dbStatus?.connected ? (
                <span className="flex items-center gap-1 text-emerald-700 font-semibold">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Connected
                </span>
              ) : (
                <span className="flex items-center gap-1 text-emerald-700 font-semibold">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Ready
                </span>
              )}
            </button>
          )}

          {user ? (
            <div className="flex items-center gap-3">
              {/* Role Badge & Name */}
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200">
                {user.role === 'admin' ? (
                  <ShieldCheck className="w-4 h-4 text-purple-600" />
                ) : (
                  <UserIcon className="w-4 h-4 text-indigo-600" />
                )}
                <div className="text-left leading-tight hidden sm:block">
                  <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <span>{user.name}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded font-semibold uppercase tracking-wider ${
                        user.role === 'admin'
                          ? 'bg-purple-100 text-purple-800'
                          : 'bg-indigo-100 text-indigo-800'
                      }`}
                    >
                      {user.role}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 truncate max-w-[140px]">{user.email}</div>
                </div>
              </div>

              {/* Logout Button */}
              <button
                id="btn-logout"
                onClick={onLogout}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold transition-colors"
                title="Sign out of current account"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 font-medium">Please sign in to proceed</span>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
