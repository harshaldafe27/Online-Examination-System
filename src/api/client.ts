import {
  User,
  ExamSummary,
  ExamForTaking,
  SubmissionResult,
  AdminStats,
  DbStatus,
} from '../types.ts';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data as T;
}

export const api = {
  // Auth
  signup: (payload: { name: string; email: string; password: string }) =>
    request<{ message: string; user: User }>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    request<{ message: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminLogin: (payload: { email: string; password: string }) =>
    request<{ message: string; user: User }>('/api/auth/admin-login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Student Exams
  getExams: () => request<ExamSummary[]>('/api/exams'),

  getExamForTaking: (examId: string) => request<ExamForTaking>(`/api/exams/${examId}/take`),

  submitExam: (
    examId: string,
    payload: {
      userId: string;
      userName: string;
      userEmail: string;
      answers: Record<string, number>;
      timeSpentSeconds: number;
    }
  ) =>
    request<SubmissionResult>(`/api/exams/${examId}/submit`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMySubmissions: (userId: string) =>
    request<SubmissionResult[]>(`/api/submissions/my?userId=${encodeURIComponent(userId)}`),

  getSubmissionById: (submissionId: string) =>
    request<SubmissionResult>(`/api/submissions/${submissionId}`),

  // Admin Portal
  getAdminSubmissions: () => request<SubmissionResult[]>('/api/admin/submissions'),

  getAdminStats: () => request<AdminStats>('/api/admin/stats'),

  getAdminExams: () => request<any[]>('/api/admin/exams'),

  createExam: (payload: {
    title: string;
    description: string;
    category: string;
    durationMinutes: number;
    passPercentage: number;
    questions: Array<{
      text: string;
      options: string[];
      correctOptionIndex: number;
      points: number;
      explanation?: string;
    }>;
    createdBy?: string;
  }) =>
    request<{ message: string; exam: any }>('/api/admin/exams', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteExam: (examId: string) =>
    request<{ message: string }>(`/api/admin/exams/${examId}`, {
      method: 'DELETE',
    }),

  // DB Status
  getDbStatus: () => request<DbStatus>('/api/db/status'),

  connectMongoUri: (uri: string) =>
    request<{ success: boolean; message: string; status: DbStatus }>('/api/db/connect', {
      method: 'POST',
      body: JSON.stringify({ uri }),
    }),

  connectMySQL: (payload: { host: string; port?: number; user: string; password?: string; database: string }) =>
    request<{ success: boolean; message: string; status: DbStatus }>('/api/db/mysql-connect', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
