import React, { useState } from 'react';
import { User } from '../types.ts';
import { api } from '../api/client.ts';
import {
  ArrowLeft,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Sparkles,
  Save,
  Check,
  BookOpen,
} from 'lucide-react';

interface QuestionFormItem {
  id: string;
  text: string;
  options: [string, string, string, string];
  correctOptionIndex: number; // 0, 1, 2, or 3
  points: number;
  explanation: string;
}

interface SetExamDashboardProps {
  user: User;
  onBackToDashboard: () => void;
  onExamCreatedSuccess: () => void;
}

export const SetExamDashboard: React.FC<SetExamDashboardProps> = ({
  user,
  onBackToDashboard,
  onExamCreatedSuccess,
}) => {
  // Exam metadata
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Computer Science');
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [passPercentage, setPassPercentage] = useState(60);

  // Questions
  const [questions, setQuestions] = useState<QuestionFormItem[]>([
    {
      id: 'q_' + Date.now() + '_1',
      text: 'Which data structure follows the Last-In-First-Out (LIFO) principle?',
      options: ['Queue', 'Stack', 'Array', 'Binary Tree'],
      correctOptionIndex: 1,
      points: 10,
      explanation: 'A Stack operates on the LIFO principle where the most recently inserted element is removed first.',
    },
    {
      id: 'q_' + Date.now() + '_2',
      text: 'What does the ACID acronym stand for in database transaction management?',
      options: [
        'Atomicity, Consistency, Isolation, Durability',
        'Authentication, Confidentiality, Integrity, Decryption',
        'Automatic, Concurrent, Indexed, Distributed',
        'Asynchronous, Cached, Immutable, Deterministic',
      ],
      correctOptionIndex: 0,
      points: 10,
      explanation: 'ACID guarantees database transactions are processed reliably (Atomicity, Consistency, Isolation, Durability).',
    },
  ]);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Add Question
  const handleAddQuestion = () => {
    const newQ: QuestionFormItem = {
      id: 'q_' + Date.now() + '_' + (questions.length + 1),
      text: '',
      options: ['', '', '', ''],
      correctOptionIndex: 0,
      points: 10,
      explanation: '',
    };
    setQuestions([...questions, newQ]);
  };

  // Add Sample Template
  const handleAddSampleQuestion = () => {
    const sampleTemplates = [
      {
        text: 'What is the primary architectural purpose of an index in MongoDB?',
        options: [
          'To encrypt user documents at rest',
          'To optimize query execution speed by supporting efficient document lookups',
          'To partition collections across multiple physical servers',
          'To compress binary attachments',
        ],
        correctOptionIndex: 1,
        points: 10,
        explanation: 'Indexes store a small portion of the collection data set in an easy-to-traverse form to drastically speed up read queries.',
      },
      {
        text: 'In React, what is the role of the virtual DOM?',
        options: [
          'Directly access GPU hardware rendering',
          'A lightweight in-memory representation of real DOM elements for fast diffing and batching',
          'A persistent client database replacing localStorage',
          'A server-side proxy socket',
        ],
        correctOptionIndex: 1,
        points: 10,
        explanation: 'The Virtual DOM allows React to compute changes in memory and update only necessary nodes in the real browser DOM.',
      },
    ];

    const pick = sampleTemplates[questions.length % sampleTemplates.length];
    const newQ: QuestionFormItem = {
      id: 'q_' + Date.now() + '_' + (questions.length + 1),
      text: pick.text,
      options: [...pick.options] as [string, string, string, string],
      correctOptionIndex: pick.correctOptionIndex,
      points: pick.points,
      explanation: pick.explanation,
    };
    setQuestions([...questions, newQ]);
  };

  // Remove Question
  const handleRemoveQuestion = (idx: number) => {
    if (questions.length <= 1) {
      alert('An exam must contain at least one question.');
      return;
    }
    setQuestions(questions.filter((_, i) => i !== idx));
  };

  // Update Question field
  const handleQuestionTextChange = (idx: number, text: string) => {
    const updated = [...questions];
    updated[idx].text = text;
    setQuestions(updated);
  };

  const handleOptionChange = (qIdx: number, optIdx: number, val: string) => {
    const updated = [...questions];
    updated[qIdx].options[optIdx] = val;
    setQuestions(updated);
  };

  const handleCorrectOptionChange = (qIdx: number, correctIdx: number) => {
    const updated = [...questions];
    updated[qIdx].correctOptionIndex = correctIdx;
    setQuestions(updated);
  };

  const handlePointsChange = (qIdx: number, points: number) => {
    const updated = [...questions];
    updated[qIdx].points = Math.max(1, points);
    setQuestions(updated);
  };

  const handleExplanationChange = (qIdx: number, explanation: string) => {
    const updated = [...questions];
    updated[qIdx].explanation = explanation;
    setQuestions(updated);
  };

  // Submit Exam Creation
  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!title.trim()) {
      setError('Please provide an Examination Title.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (questions.length === 0) {
      setError('Please add at least one question to the examination.');
      return;
    }

    // Validate each question
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.text.trim()) {
        setError(`Question #${i + 1} is missing question text.`);
        return;
      }
      for (let o = 0; o < 4; o++) {
        if (!q.options[o].trim()) {
          setError(`Question #${i + 1} has an empty Option ${['A', 'B', 'C', 'D'][o]}. All 4 options are required.`);
          return;
        }
      }
    }

    try {
      setSaving(true);
      await api.createExam({
        title: title.trim(),
        description: description.trim(),
        category: category.trim(),
        durationMinutes: Number(durationMinutes),
        passPercentage: Number(passPercentage),
        questions: questions.map((q) => ({
          text: q.text.trim(),
          options: q.options.map((o) => o.trim()),
          correctOptionIndex: q.correctOptionIndex,
          points: q.points,
          explanation: q.explanation.trim(),
        })),
        createdBy: user.email,
      });

      setSuccess('Examination created and saved to MongoDB successfully!');
      setTimeout(() => {
        onExamCreatedSuccess();
      }, 700);
    } catch (err: any) {
      setError(err.message || 'Failed to save examination.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(false);
    }
  };

  const totalPossiblePoints = questions.reduce((sum, q) => sum + (q.points || 10), 0);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Top Navigation & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <button
            id="btn-back-to-dashboard-top"
            onClick={onBackToDashboard}
            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl border border-slate-200 transition-colors flex items-center gap-1 text-xs font-bold"
            title="Back to Dashboard"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Set New Examination</h1>
            <p className="text-xs text-slate-500">
              Author questions, configure options, and designate correct answer keys for student evaluation.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleAddSampleQuestion}
            className="px-3 py-2 text-xs font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-xl transition-colors flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>+ Sample Question</span>
          </button>

          <button
            id="btn-save-exam-top"
            onClick={handleSaveExam}
            disabled={saving}
            className="px-4 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-xs transition-colors flex items-center gap-1.5 disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Publishing...' : 'Save & Publish'}</span>
          </button>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSaveExam} className="space-y-8">
        {/* Section 1: Exam Settings Card */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-8">
          <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-purple-600" />
            <span>1. General Exam Settings</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Exam Title <span className="text-rose-500">*</span>
              </label>
              <input
                id="input-exam-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Cloud Computing Architecture & MongoDB"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select
                id="select-exam-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white text-slate-800"
              >
                <option value="Computer Science">Computer Science</option>
                <option value="Software Engineering">Software Engineering</option>
                <option value="Database Systems">Database Systems</option>
                <option value="Web Development">Web Development</option>
                <option value="Cloud Architecture">Cloud Architecture</option>
                <option value="General Science">General Science</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Duration (Minutes)
                </label>
                <input
                  id="input-exam-duration"
                  type="number"
                  min="1"
                  max="180"
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Pass Threshold (%)
                </label>
                <input
                  id="input-exam-pass-pct"
                  type="number"
                  min="1"
                  max="100"
                  value={passPercentage}
                  onChange={(e) => setPassPercentage(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white"
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Description / Candidate Instructions
              </label>
              <textarea
                id="input-exam-description"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Provide test instructions, topics covered, or rules for students..."
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white"
              />
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>
              Total Questions: <strong className="text-slate-800">{questions.length}</strong>
            </span>
            <span>
              Total Exam Marks: <strong className="text-slate-800">{totalPossiblePoints} pts</strong>
            </span>
          </div>
        </div>

        {/* Section 2: Questions Builder */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">2. Questions & Answer Key</h2>
              <p className="text-xs text-slate-500">
                For each question, input 4 options and click the radio button next to the <strong>correct answer</strong>.
              </p>
            </div>

            <button
              type="button"
              id="btn-add-question"
              onClick={handleAddQuestion}
              className="px-3.5 py-1.5 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-xs transition-colors flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Question</span>
            </button>
          </div>

          {questions.map((q, qIdx) => {
            const letters = ['A', 'B', 'C', 'D'];

            return (
              <div
                key={q.id}
                id={`question-builder-card-${qIdx + 1}`}
                className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 relative transition-all"
              >
                {/* Card Header */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-md bg-purple-100 text-purple-800 font-bold text-xs flex items-center justify-center">
                      {qIdx + 1}
                    </span>
                    <span className="font-bold text-sm text-slate-800">
                      Question #{qIdx + 1}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                      <span>Points:</span>
                      <input
                        type="number"
                        min="1"
                        max="100"
                        value={q.points}
                        onChange={(e) => handlePointsChange(qIdx, Number(e.target.value))}
                        className="w-14 px-2 py-1 border border-slate-300 rounded-lg text-xs font-mono text-center"
                      />
                    </div>

                    {questions.length > 1 && (
                      <button
                        type="button"
                        id={`btn-remove-question-${qIdx + 1}`}
                        onClick={() => handleRemoveQuestion(qIdx)}
                        className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors"
                        title="Delete this question"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Question Text */}
                <div className="mb-4">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Question Text <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={q.text}
                    onChange={(e) => handleQuestionTextChange(qIdx, e.target.value)}
                    placeholder="Enter the question statement clearly..."
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white"
                  />
                </div>

                {/* 4 Options Grid */}
                <div className="mb-4">
                  <label className="block text-xs font-semibold text-slate-700 mb-2">
                    Options & Correct Answer Selection:
                    <span className="font-normal text-slate-500 ml-1">
                      (Select the radio button beside the correct option)
                    </span>
                  </label>

                  <div className="space-y-2.5">
                    {q.options.map((optVal, optIdx) => {
                      const isCorrect = q.correctOptionIndex === optIdx;

                      return (
                        <div
                          key={optIdx}
                          className={`flex items-center gap-3 p-2.5 rounded-xl border transition-all ${
                            isCorrect
                              ? 'border-emerald-400 bg-emerald-50/50 shadow-2xs'
                              : 'border-slate-200 bg-white'
                          }`}
                        >
                          {/* Radio Selector */}
                          <label className="flex items-center gap-2 cursor-pointer shrink-0">
                            <input
                              type="radio"
                              name={`correct_opt_${q.id}`}
                              checked={isCorrect}
                              onChange={() => handleCorrectOptionChange(qIdx, optIdx)}
                              className="text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                            />
                            <span
                              className={`w-6 h-6 rounded-md flex items-center justify-center font-bold text-xs ${
                                isCorrect
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {letters[optIdx]}
                            </span>
                          </label>

                          {/* Option Text Input */}
                          <input
                            type="text"
                            required
                            value={optVal}
                            onChange={(e) => handleOptionChange(qIdx, optIdx, e.target.value)}
                            placeholder={`Enter Option ${letters[optIdx]} text...`}
                            className="flex-1 px-3 py-1.5 text-xs sm:text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 bg-white"
                          />

                          {isCorrect && (
                            <span className="text-[11px] font-bold text-emerald-700 px-2 py-0.5 rounded-full bg-emerald-100 flex items-center gap-1 shrink-0">
                              <Check className="w-3 h-3" /> Correct
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Explanation Field */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Explanation / Solution Details (Optional, displayed to student during result review)
                  </label>
                  <input
                    type="text"
                    value={q.explanation}
                    onChange={(e) => handleExplanationChange(qIdx, e.target.value)}
                    placeholder="e.g. In Python, tuples are immutable, unlike lists and dictionaries."
                    className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 bg-slate-50"
                  />
                </div>
              </div>
            );
          })}

          <div className="flex justify-center pt-2">
            <button
              type="button"
              id="btn-add-another-question"
              onClick={handleAddQuestion}
              className="px-4 py-2 border-2 border-dashed border-slate-300 hover:border-purple-400 text-slate-600 hover:text-purple-700 rounded-xl text-xs font-bold transition-colors flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>+ Add Another Question</span>
            </button>
          </div>
        </div>

        {/* Bottom Actions Bar */}
        <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
          <button
            type="button"
            id="btn-back-to-dashboard-bottom"
            onClick={onBackToDashboard}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs sm:text-sm transition-colors flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </button>

          <button
            type="submit"
            id="btn-publish-exam-bottom"
            disabled={saving}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-purple-200 transition-all flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Publishing to MongoDB...' : 'Save & Publish Exam'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
