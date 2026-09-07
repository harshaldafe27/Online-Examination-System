import express, { Request, Response, Router } from 'express';
import bcrypt from 'bcryptjs';
import { db, UserDoc, ExamDoc, SubmissionDoc, QuestionDoc, initMongo } from './db.ts';
import { initMySQL } from './mysql.ts';

export const apiRouter = Router();
apiRouter.use(express.json());

// --- AUTH ENDPOINTS ---

// Student Signup
apiRouter.post('/auth/signup', async (req: Request, res: Response) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      res.status(400).json({ error: 'Name, email, and password are required.' });
      return;
    }

    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const existing = await db.users.findByEmail(email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const newUser = await db.users.insertOne({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      passwordHash,
      role: 'student',
      createdAt: new Date().toISOString(),
    });

    res.status(201).json({
      message: 'Registration successful',
      user: {
        _id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
      },
    });
  } catch (err: any) {
    console.error('Signup error:', err);
    res.status(500).json({ error: 'Failed to create account.' });
  }
});

// Student Login
apiRouter.post('/auth/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = await db.users.findByEmail(email);
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    res.json({
      message: 'Login successful',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err: any) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Authentication failed.' });
  }
});

// Admin Login (Only one admin with pre-stored credentials)
apiRouter.post('/auth/admin-login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: 'Admin email and password are required.' });
      return;
    }

    const user = await db.users.findByEmail(email);
    if (!user || user.role !== 'admin') {
      res.status(403).json({ error: 'Access denied. Account is not registered as administrator.' });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      res.status(401).json({ error: 'Invalid admin credentials.' });
      return;
    }

    res.json({
      message: 'Admin authorization granted',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err: any) {
    console.error('Admin login error:', err);
    res.status(500).json({ error: 'Admin authentication failed.' });
  }
});

// --- EXAM ENDPOINTS (STUDENT VIEW) ---

// List all active exams for students to select
apiRouter.get('/exams', async (_req: Request, res: Response) => {
  try {
    const exams = await db.exams.findActive();
    const summary = exams.map((e) => ({
      _id: e._id,
      title: e.title,
      description: e.description,
      category: e.category,
      durationMinutes: e.durationMinutes,
      passPercentage: e.passPercentage,
      questionCount: e.questions.length,
      totalPoints: e.questions.reduce((sum, q) => sum + (q.points || 10), 0),
      createdAt: e.createdAt,
    }));
    res.json(summary);
  } catch (err: any) {
    console.error('Error fetching exams:', err);
    res.status(500).json({ error: 'Failed to fetch exam list.' });
  }
});

// Fetch single exam for student attempt (STRIPS OUT answers to prevent cheating!)
apiRouter.get('/exams/:id/take', async (req: Request, res: Response) => {
  try {
    const exam = await db.exams.findById(req.params.id);
    if (!exam) {
      res.status(404).json({ error: 'Exam not found.' });
      return;
    }

    // Sanitize questions: strip correctOptionIndex and explanation
    const sanitizedQuestions = exam.questions.map((q) => ({
      id: q.id,
      text: q.text,
      options: q.options,
      points: q.points || 10,
    }));

    res.json({
      _id: exam._id,
      title: exam.title,
      description: exam.description,
      category: exam.category,
      durationMinutes: exam.durationMinutes,
      passPercentage: exam.passPercentage,
      questions: sanitizedQuestions,
      totalQuestions: sanitizedQuestions.length,
    });
  } catch (err: any) {
    console.error('Error fetching exam for attempt:', err);
    res.status(500).json({ error: 'Failed to load exam.' });
  }
});

// Submit exam answers & compute score on server
apiRouter.post('/exams/:id/submit', async (req: Request, res: Response) => {
  try {
    const { userId, userName, userEmail, answers, timeSpentSeconds } = req.body;
    if (!userId || !userEmail) {
      res.status(400).json({ error: 'Student information is required for submission.' });
      return;
    }

    const exam = await db.exams.findById(req.params.id);
    if (!exam) {
      res.status(404).json({ error: 'Exam not found.' });
      return;
    }

    let correctCount = 0;
    let earnedScore = 0;
    let totalPossiblePoints = 0;

    const evaluatedAnswers = exam.questions.map((q) => {
      const qPoints = q.points || 10;
      totalPossiblePoints += qPoints;

      const userChoice = answers ? answers[q.id] : null;
      const isCorrect = userChoice !== null && userChoice !== undefined && Number(userChoice) === q.correctOptionIndex;

      if (isCorrect) {
        correctCount += 1;
        earnedScore += qPoints;
      }

      return {
        questionId: q.id,
        selectedOptionIndex: userChoice !== null && userChoice !== undefined ? Number(userChoice) : null,
        isCorrect,
        pointsAwarded: isCorrect ? qPoints : 0,
      };
    });

    const percentage = totalPossiblePoints > 0 ? Math.round((earnedScore / totalPossiblePoints) * 100) : 0;
    const isPassed = percentage >= exam.passPercentage;

    const savedSubmission = await db.submissions.insertOne({
      examId: exam._id,
      examTitle: exam.title,
      userId,
      userName: userName || 'Student',
      userEmail,
      answers: evaluatedAnswers,
      totalQuestions: exam.questions.length,
      correctCount,
      score: earnedScore,
      totalPossiblePoints,
      percentage,
      isPassed,
      timeSpentSeconds: Number(timeSpentSeconds) || 0,
    });

    // Provide full breakdown with explanation and option texts for result review
    const detailedBreakdown = exam.questions.map((q) => {
      const evalAns = evaluatedAnswers.find((a) => a.questionId === q.id);
      return {
        id: q.id,
        text: q.text,
        options: q.options,
        correctOptionIndex: q.correctOptionIndex,
        selectedOptionIndex: evalAns?.selectedOptionIndex ?? null,
        isCorrect: evalAns?.isCorrect ?? false,
        points: q.points || 10,
        pointsAwarded: evalAns?.pointsAwarded ?? 0,
        explanation: q.explanation || '',
      };
    });

    res.status(201).json({
      submissionId: savedSubmission._id,
      examTitle: exam.title,
      examCategory: exam.category,
      passPercentage: exam.passPercentage,
      totalQuestions: exam.questions.length,
      correctCount,
      score: earnedScore,
      totalPossiblePoints,
      percentage,
      isPassed,
      timeSpentSeconds: Number(timeSpentSeconds) || 0,
      submittedAt: savedSubmission.submittedAt,
      detailedBreakdown,
    });
  } catch (err: any) {
    console.error('Error submitting exam:', err);
    res.status(500).json({ error: 'Failed to record exam submission.' });
  }
});

// Student's personal past submissions
apiRouter.get('/submissions/my', async (req: Request, res: Response) => {
  try {
    const userId = req.query.userId as string;
    if (!userId) {
      res.status(400).json({ error: 'userId query parameter is required.' });
      return;
    }

    const list = await db.submissions.findByUser(userId);
    res.json(list);
  } catch (err: any) {
    console.error('Error fetching student submissions:', err);
    res.status(500).json({ error: 'Failed to load past submissions.' });
  }
});

// View single submission result with breakdown
apiRouter.get('/submissions/:id', async (req: Request, res: Response) => {
  try {
    const submission = await db.submissions.findById(req.params.id);
    if (!submission) {
      res.status(404).json({ error: 'Submission not found.' });
      return;
    }

    const exam = await db.exams.findById(submission.examId);

    const detailedBreakdown = exam
      ? exam.questions.map((q) => {
          const evalAns = submission.answers.find((a) => a.questionId === q.id);
          return {
            id: q.id,
            text: q.text,
            options: q.options,
            correctOptionIndex: q.correctOptionIndex,
            selectedOptionIndex: evalAns?.selectedOptionIndex ?? null,
            isCorrect: evalAns?.isCorrect ?? false,
            points: q.points || 10,
            pointsAwarded: evalAns?.pointsAwarded ?? 0,
            explanation: q.explanation || '',
          };
        })
      : [];

    res.json({
      ...submission,
      passPercentage: exam?.passPercentage || 50,
      detailedBreakdown,
    });
  } catch (err: any) {
    console.error('Error loading submission:', err);
    res.status(500).json({ error: 'Failed to load result.' });
  }
});

// --- ADMIN ENDPOINTS ---

// Admin: List all student attempted exams and scores
apiRouter.get('/admin/submissions', async (req: Request, res: Response) => {
  try {
    const submissions = await db.submissions.findAll();
    res.json(submissions);
  } catch (err: any) {
    console.error('Error fetching admin submissions:', err);
    res.status(500).json({ error: 'Failed to load student submissions.' });
  }
});

// Admin: Performance Statistics
apiRouter.get('/admin/stats', async (_req: Request, res: Response) => {
  try {
    const allSubmissions = await db.submissions.findAll();
    const allExams = await db.exams.findAll();

    const totalAttempts = allSubmissions.length;
    const passedAttempts = allSubmissions.filter((s) => s.isPassed).length;
    const avgPercentage =
      totalAttempts > 0
        ? Math.round(allSubmissions.reduce((sum, s) => sum + s.percentage, 0) / totalAttempts)
        : 0;

    // Unique students who attempted
    const uniqueStudentEmails = new Set(allSubmissions.map((s) => s.userEmail.toLowerCase()));

    res.json({
      totalExams: allExams.length,
      activeExams: allExams.filter((e) => e.isActive).length,
      totalAttempts,
      passedAttempts,
      passRate: totalAttempts > 0 ? Math.round((passedAttempts / totalAttempts) * 100) : 0,
      averagePercentage: avgPercentage,
      uniqueStudentsCount: uniqueStudentEmails.size,
    });
  } catch (err: any) {
    console.error('Error calculating admin stats:', err);
    res.status(500).json({ error: 'Failed to compute stats.' });
  }
});

// Admin: List all exams with full questions and answers
apiRouter.get('/admin/exams', async (_req: Request, res: Response) => {
  try {
    const exams = await db.exams.findAll();
    res.json(exams);
  } catch (err: any) {
    console.error('Error fetching admin exams:', err);
    res.status(500).json({ error: 'Failed to load exams.' });
  }
});

// Admin: Set New Exam (add questions, options, correct answers)
apiRouter.post('/admin/exams', async (req: Request, res: Response) => {
  try {
    const { title, description, category, durationMinutes, passPercentage, questions, createdBy } = req.body;

    if (!title || !title.trim()) {
      res.status(400).json({ error: 'Exam title is required.' });
      return;
    }

    if (!questions || !Array.isArray(questions) || questions.length === 0) {
      res.status(400).json({ error: 'At least one question is required.' });
      return;
    }

    // Validate each question
    const formattedQuestions: QuestionDoc[] = questions.map((q: any, idx: number) => {
      if (!q.text || !q.text.trim()) {
        throw new Error(`Question #${idx + 1} must have question text.`);
      }
      if (!Array.isArray(q.options) || q.options.length < 2) {
        throw new Error(`Question #${idx + 1} must have at least two options.`);
      }
      const correctIdx = Number(q.correctOptionIndex);
      if (isNaN(correctIdx) || correctIdx < 0 || correctIdx >= q.options.length) {
        throw new Error(`Question #${idx + 1} has an invalid correct option.`);
      }

      return {
        id: q.id || `q_${Date.now()}_${idx}`,
        text: q.text.trim(),
        options: q.options.map((opt: string) => (opt ? String(opt).trim() : '')),
        correctOptionIndex: correctIdx,
        points: Number(q.points) > 0 ? Number(q.points) : 10,
        explanation: q.explanation ? String(q.explanation).trim() : '',
      };
    });

    const newExam = await db.exams.insertOne({
      title: title.trim(),
      description: description ? description.trim() : '',
      category: category ? category.trim() : 'General',
      durationMinutes: Number(durationMinutes) > 0 ? Number(durationMinutes) : 15,
      passPercentage: Number(passPercentage) >= 0 && Number(passPercentage) <= 100 ? Number(passPercentage) : 50,
      questions: formattedQuestions,
      createdBy: createdBy || 'admin@exam.com',
      isActive: true,
    });

    res.status(201).json({
      message: 'Exam created successfully',
      exam: newExam,
    });
  } catch (err: any) {
    console.error('Error creating exam:', err);
    res.status(400).json({ error: err.message || 'Failed to create exam.' });
  }
});

// Admin: Delete exam
apiRouter.delete('/admin/exams/:id', async (req: Request, res: Response) => {
  try {
    const success = await db.exams.deleteById(req.params.id);
    if (!success) {
      res.status(404).json({ error: 'Exam not found or already deleted.' });
      return;
    }
    res.json({ message: 'Exam deleted successfully.' });
  } catch (err: any) {
    console.error('Error deleting exam:', err);
    res.status(500).json({ error: 'Failed to delete exam.' });
  }
});

// Database & MongoDB status endpoint
apiRouter.get('/db/status', async (_req: Request, res: Response) => {
  try {
    const status = await db.getStatus();
    res.json(status);
  } catch (err: any) {
    console.error('Error checking DB status:', err);
    res.status(500).json({ error: 'Failed to check database status.' });
  }
});

// Admin: Test & Connect custom MongoDB URI on-the-fly
apiRouter.post('/db/connect', async (req: Request, res: Response) => {
  try {
    const { uri } = req.body;
    if (!uri) {
      res.status(400).json({ error: 'MongoDB URI string is required.' });
      return;
    }
    process.env.MONGODB_URI = uri;
    const connected = await initMongo();
    if (!connected) {
      res.status(400).json({
        success: false,
        error: 'Could not connect to MongoDB with the provided URI. Please check credentials and network access.',
      });
      return;
    }
    const status = await db.getStatus();
    res.json({ success: true, message: 'Successfully connected to MongoDB cluster!', status });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to connect' });
  }
});

// Admin: Test & Connect local MySQL on-the-fly
apiRouter.post('/db/mysql-connect', async (req: Request, res: Response) => {
  try {
    const { host, port, user, password, database } = req.body;
    if (host) process.env.MYSQL_HOST = host;
    if (port) process.env.MYSQL_PORT = String(port);
    if (user) process.env.MYSQL_USER = user;
    if (password !== undefined) process.env.MYSQL_PASSWORD = password;
    if (database) process.env.MYSQL_DATABASE = database;

    const connected = await initMySQL();
    if (!connected) {
      res.status(400).json({
        success: false,
        error: 'Could not connect to MySQL server with the provided credentials.',
      });
      return;
    }

    const status = await db.getStatus();
    res.json({ success: true, message: 'Successfully connected to MySQL database!', status });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to connect to MySQL' });
  }
});
