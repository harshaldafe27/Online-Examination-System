export type UserRole = 'student' | 'admin';

export interface User {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface QuestionSummary {
  id: string;
  text: string;
  options: string[];
  points: number;
}

export interface QuestionFull extends QuestionSummary {
  correctOptionIndex: number;
  explanation?: string;
}

export interface ExamSummary {
  _id: string;
  title: string;
  description: string;
  category: string;
  durationMinutes: number;
  passPercentage: number;
  questionCount: number;
  totalPoints: number;
  createdAt: string;
}

export interface ExamForTaking {
  _id: string;
  title: string;
  description: string;
  category: string;
  durationMinutes: number;
  passPercentage: number;
  questions: QuestionSummary[];
  totalQuestions: number;
}

export interface DetailedQuestionBreakdown {
  id: string;
  text: string;
  options: string[];
  correctOptionIndex: number;
  selectedOptionIndex: number | null;
  isCorrect: boolean;
  points: number;
  pointsAwarded: number;
  explanation: string;
}

export interface SubmissionResult {
  _id?: string;
  submissionId?: string;
  examId: string;
  examTitle: string;
  examCategory?: string;
  userId: string;
  userName: string;
  userEmail: string;
  totalQuestions: number;
  correctCount: number;
  score: number;
  totalPossiblePoints: number;
  percentage: number;
  isPassed: boolean;
  passPercentage?: number;
  timeSpentSeconds: number;
  submittedAt: string;
  detailedBreakdown?: DetailedQuestionBreakdown[];
}

export interface AdminStats {
  totalExams: number;
  activeExams: number;
  totalAttempts: number;
  passedAttempts: number;
  passRate: number;
  averagePercentage: number;
  uniqueStudentsCount: number;
}

export interface DbStatus {
  connected: boolean;
  type: string;
  databaseName?: string;
  storageFile?: string;
  counts: {
    users: number;
    exams: number;
    submissions: number;
  };
}
