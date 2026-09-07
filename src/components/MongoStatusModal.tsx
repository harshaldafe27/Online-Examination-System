import React, { useState } from 'react';
import { DbStatus } from '../types.ts';
import { api } from '../api/client.ts';
import {
  Database,
  CheckCircle2,
  Server,
  Layers,
  Link2,
  AlertCircle,
  Copy,
  Check,
} from 'lucide-react';

interface MongoStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  dbStatus: DbStatus | null;
  onStatusUpdated: (status: DbStatus) => void;
}

export const MongoStatusModal: React.FC<MongoStatusModalProps> = ({
  isOpen,
  onClose,
  dbStatus,
  onStatusUpdated,
}) => {
  const [customUri, setCustomUri] = useState('');
  const [connecting, setConnecting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customUri.trim()) return;

    setConnecting(true);
    setMessage(null);
    setError(null);

    try {
      const res = await api.connectMongoUri(customUri.trim());
      setMessage(res.message);
      onStatusUpdated(res.status);
    } catch (err: any) {
      setError(err.message || 'Failed to connect to MongoDB cluster.');
    } finally {
      setConnecting(false);
    }
  };

  const copySampleUri = () => {
    navigator.clipboard.writeText('mongodb+srv://<user>:<password>@cluster0.mongodb.net/exam_system');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-100 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">MongoDB Storage Architecture</h3>
              <p className="text-xs text-slate-500">Document Engine & Data Collections</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1 text-sm font-bold"
          >
            ✕
          </button>
        </div>

        {/* Current Status Pill */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 mb-4">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-slate-500 font-medium">Active Datastore:</span>
            <span className="font-bold flex items-center gap-1 text-emerald-700">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              {dbStatus?.type || 'MongoDB Document Engine'}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-slate-200/70 text-center">
            <div className="bg-white p-2 rounded-lg border border-slate-100">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Users</div>
              <div className="text-sm font-bold text-slate-800 mt-0.5">
                {dbStatus?.counts.users ?? 0}
              </div>
            </div>
            <div className="bg-white p-2 rounded-lg border border-slate-100">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Exams</div>
              <div className="text-sm font-bold text-slate-800 mt-0.5">
                {dbStatus?.counts.exams ?? 0}
              </div>
            </div>
            <div className="bg-white p-2 rounded-lg border border-slate-100">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Submissions</div>
              <div className="text-sm font-bold text-slate-800 mt-0.5">
                {dbStatus?.counts.submissions ?? 0}
              </div>
            </div>
          </div>
        </div>

        {/* Connect External MongoDB URI */}
        <form onSubmit={handleConnect} className="space-y-3 mb-4">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-700">Connect External MongoDB Cluster</label>
            <button
              type="button"
              onClick={copySampleUri}
              className="text-[11px] font-medium text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? 'Copied sample' : 'Sample URI'}</span>
            </button>
          </div>

          <input
            type="text"
            value={customUri}
            onChange={(e) => setCustomUri(e.target.value)}
            placeholder="mongodb+srv://user:pass@cluster.mongodb.net/exam_system"
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />

          <div className="flex items-center justify-end gap-2">
            <button
              type="submit"
              disabled={connecting || !customUri.trim()}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs disabled:opacity-50 transition-colors flex items-center gap-1.5"
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>{connecting ? 'Connecting...' : 'Connect Cluster'}</span>
            </button>
          </div>
        </form>

        {error && (
          <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2 mb-3">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2 mb-3">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{message}</span>
          </div>
        )}

        <div className="pt-3 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
