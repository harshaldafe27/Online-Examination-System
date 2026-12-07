import mysql, { Pool, RowDataPacket } from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import { UserDoc, ExamDoc, SubmissionDoc } from './db.ts';

let pool: Pool | null = null;
let isConnected = false;
let hasAttemptedConnection = false;
let connectionError: string | null = null;

function toMySQLDateTime(date = new Date()): string {
  return date.toISOString().slice(0, 19).replace('T', ' ');
}

// Row mappers to ensure identical object structure with MongoDB/FileStore
function mapUserRow(row: any): UserDoc {
  return {
    _id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  };
}

function mapExamRow(row: any): ExamDoc {
  return {
    _id: row.id,
    title: row.title,
    description: row.description || '',
    category: row.category,
    durationMinutes: Number(row.duration_minutes),
    passPercentage: Number(row.pass_percentage),
    questions: typeof row.questions === 'string' ? JSON.parse(row.questions) : row.questions || [],
    createdBy: row.created_by,
    isActive: Boolean(row.is_active),
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  };
}

function mapSubmissionRow(row: any): SubmissionDoc {
  return {
    _id: row.id,
    examId: row.exam_id,
    examTitle: row.exam_title,
    userId: row.user_id,
    userName: row.user_name,
    userEmail: row.user_email,
    answers: typeof row.answers === 'string' ? JSON.parse(row.answers) : row.answers || [],
    totalQuestions: Number(row.total_questions),
    correctCount: Number(row.correct_count),
    score: Number(row.score),
    totalPossiblePoints: Number(row.total_possible_points),
    percentage: Number(row.percentage),
    isPassed: Boolean(row.is_passed),
    timeSpentSeconds: Number(row.time_spent_seconds),
    submittedAt: row.submitted_at instanceof Date ? row.submitted_at.toISOString() : String(row.submitted_at),
  };
}

export function isMySQLConfigured(): boolean {
  return Boolean(process.env.MYSQL_HOST && process.env.MYSQL_HOST.trim() !== '');
}

export function isMySQLActive(): boolean {
  return isConnected && pool !== null;
}

export async function initMySQL(): Promise<boolean> {
  if (!isMySQLConfigured()) {
    return false;
  }

  if (hasAttemptedConnection) {
    return isConnected;
  }

  hasAttemptedConnection = true;

  const host = process.env.MYSQL_HOST || 'localhost';
  const port = Number(process.env.MYSQL_PORT || 3306);
  const user = process.env.MYSQL_USER || 'root';
  const password = process.env.MYSQL_PASSWORD || '';
  const database = process.env.MYSQL_DATABASE || 'exam_system';

  try {
    console.log(`[MySQL] Attempting connection to ${user}@${host}:${port}/${database}...`);
    
    // Create connection pool
    pool = mysql.createPool({
      host,
      port,
      user,
      password,
      database,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      enableKeepAlive: true,
      keepAliveInitialDelay: 0,
    });

    // Verify connectivity
    const connection = await pool.getConnection();
    connection.release();

    // Auto-create tables if not existing
    await createTablesIfNotExist();

    // Seed default admin and sample data if tables are empty
    await seedInitialDataIfEmpty();

    isConnected = true;
    connectionError = null;
    console.log(`[MySQL] Successfully connected to database: ${database} at ${host}:${port}`);
    return true;
  } catch (err: any) {
    isConnected = false;
    connectionError = err.message || 'Unknown MySQL connection error';
    console.warn(`[MySQL] Connection failed (${err.code || err.message}). Falling back to local store.`);
    return false;
  }
}

async function createTablesIfNotExist() {
  if (!pool) return;

  // Users Table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS \`users\` (
      \`id\` VARCHAR(64) NOT NULL PRIMARY KEY,
      \`name\` VARCHAR(120) NOT NULL,
      \`email\` VARCHAR(191) NOT NULL UNIQUE,
      \`password_hash\` VARCHAR(255) NOT NULL,
      \`role\` ENUM('student', 'admin') NOT NULL DEFAULT 'student',
      \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  // Exams Table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS \`exams\` (
      \`id\` VARCHAR(64) NOT NULL PRIMARY KEY,
      \`title\` VARCHAR(255) NOT NULL,
      \`description\` TEXT,
      \`category\` VARCHAR(100) NOT NULL,
      \`duration_minutes\` INT NOT NULL DEFAULT 15,
      \`pass_percentage\` INT NOT NULL DEFAULT 60,
      \`questions\` JSON NOT NULL,
      \`created_by\` VARCHAR(191) NOT NULL,
      \`is_active\` BOOLEAN DEFAULT TRUE,
      \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  // Submissions Table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS \`submissions\` (
      \`id\` VARCHAR(64) NOT NULL PRIMARY KEY,
      \`exam_id\` VARCHAR(64) NOT NULL,
      \`exam_title\` VARCHAR(255) NOT NULL,
      \`user_id\` VARCHAR(64) NOT NULL,
      \`user_name\` VARCHAR(120) NOT NULL,
      \`user_email\` VARCHAR(191) NOT NULL,
      \`answers\` JSON NOT NULL,
      \`total_questions\` INT NOT NULL,
      \`correct_count\` INT NOT NULL,
      \`score\` INT NOT NULL,
      \`total_possible_points\` INT NOT NULL,
      \`percentage\` DECIMAL(5,2) NOT NULL,
      \`is_passed\` BOOLEAN NOT NULL,
      \`time_spent_seconds\` INT NOT NULL,
      \`submitted_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX \`idx_user_id\` (\`user_id\`),
      INDEX \`idx_exam_id\` (\`exam_id\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);
}

async function seedInitialDataIfEmpty() {
  if (!pool) return;

  const [usersCountRows] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) as count FROM `users`');
  const usersCount = Number((usersCountRows[0] as any).count || 0);

  if (usersCount === 0) {
    const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
    const adminHash = bcrypt.hashSync(adminPassword, 10);
    const studentHash = bcrypt.hashSync('student123', 10);

    await pool.query(
      `INSERT INTO \`users\` (\`id\`, \`name\`, \`email\`, \`password_hash\`, \`role\`, \`created_at\`) VALUES
       (?, ?, ?, ?, ?, NOW()),
       (?, ?, ?, ?, ?, NOW())`,
      [
        'usr_admin_01', 'System Administrator', 'admin@exam.com', adminHash, 'admin',
        'usr_std_01', 'Sophia Chen', 'sophia.chen@example.edu', studentHash, 'student'
      ]
    );
    console.log('[MySQL] Seeded default users (admin@exam.com and sophia.chen@example.edu)');
  }

  const [examsCountRows] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) as count FROM `exams`');
  const examsCount = Number((examsCountRows[0] as any).count || 0);

  if (examsCount === 0) {
    const sampleQuestions = [
      {
        id: 'q1',
        text: 'What will be the output of `console.log(typeof null)` in JavaScript?',
        options: ['"null"', '"undefined"', '"object"', '"boolean"'],
        correctOptionIndex: 2,
        points: 10,
        explanation: 'In JavaScript, typeof null returns "object" due to legacy design.',
      },
      {
        id: 'q2',
        text: 'Which React hook is primarily utilized to encapsulate side-effects?',
        options: ['useState', 'useEffect', 'useMemo', 'useReducer'],
        correctOptionIndex: 1,
        points: 10,
        explanation: 'useEffect is specifically engineered to handle mutations, subscriptions, timers, and external API requests.',
      },
      {
        id: 'q3',
        text: 'What is the architectural purpose of a Promise in asynchronous JavaScript?',
        options: [
          'To block the single execution thread',
          'To represent an eventual completion or failure of an asynchronous operation',
          'To convert asynchronous functions directly into synchronous routines',
          'To encrypt network packets',
        ],
        correctOptionIndex: 1,
        points: 10,
        explanation: 'A Promise acts as a proxy for a value not necessarily known when created.',
      },
    ];

    await pool.query(
      `INSERT INTO \`exams\` (\`id\`, \`title\`, \`description\`, \`category\`, \`duration_minutes\`, \`pass_percentage\`, \`questions\`, \`created_by\`, \`is_active\`, \`created_at\`)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, NOW())`,
      [
        'exam_js_01',
        'Full-Stack Web Development & Modern JavaScript',
        'Test your comprehensive knowledge of modern asynchronous JavaScript and React fundamentals.',
        'Software Engineering',
        15,
        60,
        JSON.stringify(sampleQuestions),
        'admin@exam.com',
      ]
    );
    console.log('[MySQL] Seeded initial sample exam');
  }
}

// MySQL Driver API Implementation
export const mysqlDb = {
  getStatus: async () => {
    if (!isConnected || !pool) {
      return {
        configured: isMySQLConfigured(),
        connected: false,
        error: connectionError,
        host: process.env.MYSQL_HOST || null,
        database: process.env.MYSQL_DATABASE || null,
      };
    }

    try {
      const [uRows] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) as count FROM `users`');
      const [eRows] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) as count FROM `exams`');
      const [sRows] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) as count FROM `submissions`');

      return {
        configured: true,
        connected: true,
        type: 'MySQL Relational Database',
        host: process.env.MYSQL_HOST,
        port: process.env.MYSQL_PORT || 3306,
        databaseName: process.env.MYSQL_DATABASE || 'exam_system',
        counts: {
          users: Number((uRows[0] as any).count || 0),
          exams: Number((eRows[0] as any).count || 0),
          submissions: Number((sRows[0] as any).count || 0),
        },
      };
    } catch (err: any) {
      return {
        configured: true,
        connected: false,
        error: err.message,
      };
    }
  },

  users: {
    findByEmail: async (email: string): Promise<UserDoc | null> => {
      if (!pool) return null;
      const [rows] = await pool.query<RowDataPacket[]>(
        'SELECT * FROM `users` WHERE LOWER(`email`) = ? LIMIT 1',
        [email.toLowerCase().trim()]
      );
      if (rows.length === 0) return null;
      return mapUserRow(rows[0]);
    },

    findById: async (id: string): Promise<UserDoc | null> => {
      if (!pool) return null;
      const [rows] = await pool.query<RowDataPacket[]>(
        'SELECT * FROM `users` WHERE `id` = ? LIMIT 1',
        [id]
      );
      if (rows.length === 0) return null;
      return mapUserRow(rows[0]);
    },

    insertOne: async (user: Omit<UserDoc, '_id'>): Promise<UserDoc> => {
      if (!pool) throw new Error('MySQL pool is not initialized');
      const id = 'usr_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 7);
      const email = user.email.toLowerCase().trim();
      const createdAt = toMySQLDateTime();

      await pool.query(
        'INSERT INTO `users` (`id`, `name`, `email`, `password_hash`, `role`, `created_at`) VALUES (?, ?, ?, ?, ?, ?)',
        [id, user.name.trim(), email, user.passwordHash, user.role, createdAt]
      );

      return {
        _id: id,
        ...user,
        email,
        createdAt,
      };
    },
  },

  exams: {
    findActive: async (): Promise<ExamDoc[]> => {
      if (!pool) return [];
      const [rows] = await pool.query<RowDataPacket[]>(
        'SELECT * FROM `exams` WHERE `is_active` = 1 ORDER BY `created_at` DESC'
      );
      return rows.map(mapExamRow);
    },

    findAll: async (): Promise<ExamDoc[]> => {
      if (!pool) return [];
      const [rows] = await pool.query<RowDataPacket[]>(
        'SELECT * FROM `exams` ORDER BY `created_at` DESC'
      );
      return rows.map(mapExamRow);
    },

    findById: async (id: string): Promise<ExamDoc | null> => {
      if (!pool) return null;
      const [rows] = await pool.query<RowDataPacket[]>(
        'SELECT * FROM `exams` WHERE `id` = ? LIMIT 1',
        [id]
      );
      if (rows.length === 0) return null;
      return mapExamRow(rows[0]);
    },

    insertOne: async (examData: Omit<ExamDoc, '_id' | 'createdAt'>): Promise<ExamDoc> => {
      if (!pool) throw new Error('MySQL pool is not initialized');
      const id = 'exam_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
      const createdAt = toMySQLDateTime();

      await pool.query(
        `INSERT INTO \`exams\` (\`id\`, \`title\`, \`description\`, \`category\`, \`duration_minutes\`, \`pass_percentage\`, \`questions\`, \`created_by\`, \`is_active\`, \`created_at\`)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          examData.title,
          examData.description || '',
          examData.category,
          examData.durationMinutes,
          examData.passPercentage,
          JSON.stringify(examData.questions || []),
          examData.createdBy,
          examData.isActive ? 1 : 0,
          createdAt,
        ]
      );

      return {
        _id: id,
        ...examData,
        createdAt,
      };
    },

    deleteById: async (id: string): Promise<boolean> => {
      if (!pool) return false;
      const [res] = await pool.query<any>('DELETE FROM `exams` WHERE `id` = ?', [id]);
      return res.affectedRows > 0;
    },
  },

  submissions: {
    findAll: async (): Promise<SubmissionDoc[]> => {
      if (!pool) return [];
      const [rows] = await pool.query<RowDataPacket[]>(
        'SELECT * FROM `submissions` ORDER BY `submitted_at` DESC'
      );
      return rows.map(mapSubmissionRow);
    },

    findByUser: async (userId: string): Promise<SubmissionDoc[]> => {
      if (!pool) return [];
      const [rows] = await pool.query<RowDataPacket[]>(
        'SELECT * FROM `submissions` WHERE `user_id` = ? ORDER BY `submitted_at` DESC',
        [userId]
      );
      return rows.map(mapSubmissionRow);
    },

    findById: async (id: string): Promise<SubmissionDoc | null> => {
      if (!pool) return null;
      const [rows] = await pool.query<RowDataPacket[]>(
        'SELECT * FROM `submissions` WHERE `id` = ? LIMIT 1',
        [id]
      );
      if (rows.length === 0) return null;
      return mapSubmissionRow(rows[0]);
    },

    insertOne: async (submission: Omit<SubmissionDoc, '_id' | 'submittedAt'>): Promise<SubmissionDoc> => {
      if (!pool) throw new Error('MySQL pool is not initialized');
      const id = 'sub_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 7);
      const submittedAt = toMySQLDateTime();

      await pool.query(
        `INSERT INTO \`submissions\` (
          \`id\`, \`exam_id\`, \`exam_title\`, \`user_id\`, \`user_name\`, \`user_email\`,
          \`answers\`, \`total_questions\`, \`correct_count\`, \`score\`, \`total_possible_points\`,
          \`percentage\`, \`is_passed\`, \`time_spent_seconds\`, \`submitted_at\`
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          submission.examId,
          submission.examTitle,
          submission.userId,
          submission.userName,
          submission.userEmail,
          JSON.stringify(submission.answers || []),
          submission.totalQuestions,
          submission.correctCount,
          submission.score,
          submission.totalPossiblePoints,
          submission.percentage,
          submission.isPassed ? 1 : 0,
          submission.timeSpentSeconds,
          submittedAt,
        ]
      );

      return {
        _id: id,
        ...submission,
        submittedAt,
      };
    },
  },
};
