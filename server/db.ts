import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { MongoClient, Db } from 'mongodb';
import { initMySQL, isMySQLActive, isMySQLConfigured, mysqlDb } from './mysql.ts';

export interface UserDoc {
  _id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: 'student' | 'admin';
  createdAt: string;
}

export interface QuestionDoc {
  id: string;
  text: string;
  options: string[]; // 4 options
  correctOptionIndex: number; // 0-based index
  points: number;
  explanation?: string;
}

export interface ExamDoc {
  _id: string;
  title: string;
  description: string;
  category: string;
  durationMinutes: number;
  passPercentage: number;
  questions: QuestionDoc[];
  createdAt: string;
  createdBy: string;
  isActive: boolean;
}

export interface SubmissionAnswer {
  questionId: string;
  selectedOptionIndex: number | null;
  isCorrect: boolean;
  pointsAwarded: number;
}

export interface SubmissionDoc {
  _id: string;
  examId: string;
  examTitle: string;
  userId: string;
  userName: string;
  userEmail: string;
  answers: SubmissionAnswer[];
  totalQuestions: number;
  correctCount: number;
  score: number;
  totalPossiblePoints: number;
  percentage: number;
  isPassed: boolean;
  timeSpentSeconds: number;
  submittedAt: string;
}

interface DatabaseSchema {
  users: UserDoc[];
  exams: ExamDoc[];
  submissions: SubmissionDoc[];
}

const isVercel = Boolean(process.env.VERCEL);
const DATA_DIR = isVercel ? path.resolve('/tmp', 'data') : path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'mongodb_store.json');

let realMongoClient: MongoClient | null = null;
let realDb: Db | null = null;
let isRealMongoConnected = false;
let connectionAttempted = false;

// Seed initial records
const getInitialSeed = (): DatabaseSchema => {
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
  const adminHash = bcrypt.hashSync(adminPassword, 10);
  const student1Hash = bcrypt.hashSync('student123', 10);
  const student2Hash = bcrypt.hashSync('student123', 10);

  const initialUsers: UserDoc[] = [
    {
      _id: 'usr_admin_01',
      name: 'System Administrator',
      email: 'admin@exam.com',
      passwordHash: adminHash,
      role: 'admin',
      createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
    },
    {
      _id: 'usr_std_01',
      name: 'Sophia Chen',
      email: 'sophia.chen@example.edu',
      passwordHash: student1Hash,
      role: 'student',
      createdAt: new Date(Date.now() - 15 * 86400000).toISOString(),
    },
    {
      _id: 'usr_std_02',
      name: 'Marcus Vance',
      email: 'marcus.v@example.edu',
      passwordHash: student2Hash,
      role: 'student',
      createdAt: new Date(Date.now() - 10 * 86400000).toISOString(),
    },
  ];

  const initialExams: ExamDoc[] = [
    {
      _id: 'exam_js_01',
      title: 'Full-Stack Web Development & Modern JavaScript',
      description: 'Test your comprehensive knowledge of asynchronous programming, React fundamentals, ES6+ features, and RESTful API architecture.',
      category: 'Software Engineering',
      durationMinutes: 15,
      passPercentage: 60,
      createdAt: new Date(Date.now() - 14 * 86400000).toISOString(),
      createdBy: 'admin@exam.com',
      isActive: true,
      questions: [
        {
          id: 'q1',
          text: 'What will be the output of `console.log(typeof null)` in JavaScript?',
          options: ['"null"', '"undefined"', '"object"', '"boolean"'],
          correctOptionIndex: 2,
          points: 10,
          explanation: 'In JavaScript, typeof null returns "object" due to a historical design legacy in the language implementation.',
        },
        {
          id: 'q2',
          text: 'Which React hook is primarily utilized to encapsulate and execute side-effects after DOM renders?',
          options: ['useState', 'useEffect', 'useMemo', 'useReducer'],
          correctOptionIndex: 1,
          points: 10,
          explanation: 'useEffect is specifically engineered to handle mutations, subscriptions, timers, and external API requests after rendering.',
        },
        {
          id: 'q3',
          text: 'What is the primary architectural purpose of a Promise in asynchronous JavaScript?',
          options: [
            'To block the single execution thread until a heavy task finishes',
            'To represent an eventual completion or failure of an asynchronous operation',
            'To convert asynchronous functions directly into synchronous routines',
            'To encrypt network packets sent via fetch',
          ],
          correctOptionIndex: 1,
          points: 10,
          explanation: 'A Promise acts as a proxy for a value not necessarily known when the promise is created, facilitating clean asynchronous flow.',
        },
        {
          id: 'q4',
          text: 'Which HTTP method is conventionally designated as idempotent when updating a complete resource representation?',
          options: ['POST', 'PUT', 'PATCH', 'CONNECT'],
          correctOptionIndex: 1,
          points: 10,
          explanation: 'PUT is idempotent according to RFC 7231, meaning multiple identical requests must yield the exact same resource state.',
        },
        {
          id: 'q5',
          text: 'In Node.js event-driven architecture, what role does the Event Loop play?',
          options: [
            'Compiles TypeScript files to machine byte-code',
            'Orchestrates non-blocking I/O operations by delegating tasks and executing callbacks',
            'Encrypts HTTP cookies across client sessions',
            'Allocates hardware graphics RAM for rendering components',
          ],
          correctOptionIndex: 1,
          points: 10,
          explanation: 'The event loop allows Node.js to perform non-blocking I/O operations by offloading operations to the system kernel whenever possible.',
        },
      ],
    },
    {
      _id: 'exam_py_02',
      title: 'Python Programming & Data Structures',
      description: 'Assess foundational Python proficiency including collections, memory semantics, decorators, and algorithmic complexity.',
      category: 'Computer Science',
      durationMinutes: 10,
      passPercentage: 50,
      createdAt: new Date(Date.now() - 7 * 86400000).toISOString(),
      createdBy: 'admin@exam.com',
      isActive: true,
      questions: [
        {
          id: 'q2_1',
          text: 'Which of the following Python standard data structures is immutable?',
          options: ['List', 'Dictionary', 'Set', 'Tuple'],
          correctOptionIndex: 3,
          points: 10,
          explanation: 'Tuples in Python cannot have their elements altered, inserted, or removed once initialized.',
        },
        {
          id: 'q2_2',
          text: 'What is the average time complexity for accessing a key in a Python dictionary (hash map)?',
          options: ['O(1)', 'O(n)', 'O(log n)', 'O(n^2)'],
          correctOptionIndex: 0,
          points: 10,
          explanation: 'Due to hash-table hashing, dictionary lookup operates in O(1) constant amortized time.',
        },
        {
          id: 'q2_3',
          text: 'What does the `@` symbol denote when positioned above a function definition in Python?',
          options: ['An asynchronous background thread', 'A function decorator', 'A global variable declaration', 'A C-extension hook'],
          correctOptionIndex: 1,
          points: 10,
          explanation: 'The @ syntax is syntactic sugar for wrapping a function inside a decorator callable.',
        },
        {
          id: 'q2_4',
          text: 'What is the purpose of the `__init__` method in a Python class?',
          options: [
            'To clean up heap memory when an object is garbage collected',
            'To initialize the attributes of a newly created instance',
            'To declare static class methods',
            'To define custom operator overloading for addition',
          ],
          correctOptionIndex: 1,
          points: 10,
          explanation: '__init__ is the initializer method called automatically right after an instance has been allocated by __new__.',
        },
      ],
    },
    {
      _id: 'exam_db_03',
      title: 'Database Architecture & MongoDB Fundamentals',
      description: 'Evaluate your understanding of document datastores, indexing strategies, ACID guarantees, and BSON query operators.',
      category: 'Database Systems',
      durationMinutes: 12,
      passPercentage: 70,
      createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
      createdBy: 'admin@exam.com',
      isActive: true,
      questions: [
        {
          id: 'q3_1',
          text: 'What is the binary JSON encoding standard natively utilized by MongoDB called?',
          options: ['JSONB', 'BSON', 'ProtoBuf', 'Avro'],
          correctOptionIndex: 1,
          points: 10,
          explanation: 'BSON (Binary JSON) extends JSON with support for dates, raw binary data, 64-bit integers, and ObjectIds.',
        },
        {
          id: 'q3_2',
          text: 'Which operator in MongoDB is used to update the value of a specific field without overwriting the entire document?',
          options: ['$modify', '$replace', '$set', '$push'],
          correctOptionIndex: 2,
          points: 10,
          explanation: 'The $set operator replaces the value of a field with the specified value while retaining other document properties.',
        },
        {
          id: 'q3_3',
          text: 'What index type should you create in MongoDB to enforce uniqueness across user email addresses?',
          options: ['TTL Index', 'Unique Index', 'Geospatial 2dsphere Index', 'Text Wildcard Index'],
          correctOptionIndex: 1,
          points: 10,
          explanation: 'A unique index causes MongoDB to reject duplicate values for the indexed field (e.g. { unique: true }).',
        },
        {
          id: 'q3_4',
          text: 'In MongoDB aggregation framework, which pipeline stage filters documents similarly to a find query?',
          options: ['$filter', '$where', '$match', '$project'],
          correctOptionIndex: 2,
          points: 10,
          explanation: '$match filters the documents to pass only the documents that match the specified condition(s) to the next pipeline stage.',
        },
      ],
    },
  ];

  const initialSubmissions: SubmissionDoc[] = [
    {
      _id: 'sub_01',
      examId: 'exam_js_01',
      examTitle: 'Full-Stack Web Development & Modern JavaScript',
      userId: 'usr_std_01',
      userName: 'Sophia Chen',
      userEmail: 'sophia.chen@example.edu',
      answers: [
        { questionId: 'q1', selectedOptionIndex: 2, isCorrect: true, pointsAwarded: 10 },
        { questionId: 'q2', selectedOptionIndex: 1, isCorrect: true, pointsAwarded: 10 },
        { questionId: 'q3', selectedOptionIndex: 1, isCorrect: true, pointsAwarded: 10 },
        { questionId: 'q4', selectedOptionIndex: 1, isCorrect: true, pointsAwarded: 10 },
        { questionId: 'q5', selectedOptionIndex: 1, isCorrect: true, pointsAwarded: 10 },
      ],
      totalQuestions: 5,
      correctCount: 5,
      score: 50,
      totalPossiblePoints: 50,
      percentage: 100,
      isPassed: true,
      timeSpentSeconds: 520,
      submittedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    },
    {
      _id: 'sub_02',
      examId: 'exam_py_02',
      examTitle: 'Python Programming & Data Structures',
      userId: 'usr_std_02',
      userName: 'Marcus Vance',
      userEmail: 'marcus.v@example.edu',
      answers: [
        { questionId: 'q2_1', selectedOptionIndex: 3, isCorrect: true, pointsAwarded: 10 },
        { questionId: 'q2_2', selectedOptionIndex: 0, isCorrect: true, pointsAwarded: 10 },
        { questionId: 'q2_3', selectedOptionIndex: 0, isCorrect: false, pointsAwarded: 0 },
        { questionId: 'q2_4', selectedOptionIndex: 1, isCorrect: true, pointsAwarded: 10 },
      ],
      totalQuestions: 4,
      correctCount: 3,
      score: 30,
      totalPossiblePoints: 40,
      percentage: 75,
      isPassed: true,
      timeSpentSeconds: 340,
      submittedAt: new Date(Date.now() - 1 * 86400000).toISOString(),
    },
  ];

  return {
    users: initialUsers,
    exams: initialExams,
    submissions: initialSubmissions,
  };
};

// Local Document Store Manager
function readStore(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (!fs.existsSync(STORE_PATH)) {
    const seed = getInitialSeed();
    fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }

  try {
    const content = fs.readFileSync(STORE_PATH, 'utf-8');
    return JSON.parse(content) as DatabaseSchema;
  } catch (err) {
    console.error('Error reading store file, resetting to initial seed:', err);
    const seed = getInitialSeed();
    fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
}

function writeStore(data: DatabaseSchema) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

// Attempt real MongoDB connection if MONGODB_URI is provided
export async function initMongo(): Promise<boolean> {
  const uri = process.env.MONGODB_URI;
  if (!uri || uri.trim() === '') {
    connectionAttempted = true;
    isRealMongoConnected = false;
    return false;
  }

  if (isRealMongoConnected && realDb) {
    return true;
  }

  try {
    console.log('Connecting to MongoDB via MONGODB_URI...');
    const client = new MongoClient(uri, {
      serverSelectionTimeoutMS: 2500,
      connectTimeoutMS: 2500,
    });
    await client.connect();
    realMongoClient = client;
    realDb = client.db();
    isRealMongoConnected = true;
    connectionAttempted = true;
    console.log('Successfully connected to MongoDB cluster.');

    // Ensure collections and seed if empty
    const usersCount = await realDb.collection('users').countDocuments();
    if (usersCount === 0) {
      console.log('Seeding initial records into real MongoDB collection...');
      const seed = readStore();
      if (seed.users.length > 0) await realDb.collection('users').insertMany(seed.users as any);
      if (seed.exams.length > 0) await realDb.collection('exams').insertMany(seed.exams as any);
      if (seed.submissions.length > 0) await realDb.collection('submissions').insertMany(seed.submissions as any);
    }
    return true;
  } catch (err: any) {
    console.warn('MongoDB connection failed or timed out:', err?.message || err);
    console.warn('Falling back gracefully to the integrated persistent document store.');
    isRealMongoConnected = false;
    connectionAttempted = true;
    return false;
  }
}

// Initialize on module load: prioritize MySQL if configured, otherwise MongoDB/Local Store
if (isMySQLConfigured()) {
  initMySQL().then((active) => {
    if (active) {
      console.log('[Database] Active persistence engine: MySQL');
    } else {
      initMongo().catch(() => {});
    }
  }).catch(() => {
    initMongo().catch(() => {});
  });
} else {
  initMongo().catch(() => {});
}

// Database abstraction layer (seamlessly switches between MySQL, MongoDB, and local store)
export const db = {
  isUsingRealMongo: () => isRealMongoConnected,
  isUsingMySQL: () => isMySQLActive(),

  getStatus: async () => {
    if (isMySQLActive()) {
      return await mysqlDb.getStatus();
    }

    const store = readStore();
    if (isRealMongoConnected && realDb) {
      try {
        const uCount = await realDb.collection('users').countDocuments();
        const eCount = await realDb.collection('exams').countDocuments();
        const sCount = await realDb.collection('submissions').countDocuments();
        return {
          connected: true,
          type: 'MongoDB Cluster (Real Connection)',
          databaseName: realDb.databaseName,
          counts: {
            users: uCount,
            exams: eCount,
            submissions: sCount,
          },
        };
      } catch (e) {
        // fall back
      }
    }

    return {
      connected: false,
      type: 'MongoDB Document Engine (Integrated Durable File Store)',
      storageFile: 'data/mongodb_store.json',
      counts: {
        users: store.users.length,
        exams: store.exams.length,
        submissions: store.submissions.length,
      },
    };
  },

  // USERS
  users: {
    findByEmail: async (email: string): Promise<UserDoc | null> => {
      if (isMySQLActive()) {
        return await mysqlDb.users.findByEmail(email);
      }
      const normalized = email.toLowerCase().trim();
      if (isRealMongoConnected && realDb) {
        const doc = await realDb.collection('users').findOne({ email: normalized });
        return (doc as unknown as UserDoc) || null;
      }
      const store = readStore();
      return store.users.find((u) => u.email.toLowerCase() === normalized) || null;
    },

    findById: async (id: string): Promise<UserDoc | null> => {
      if (isMySQLActive()) {
        return await mysqlDb.users.findById(id);
      }
      if (isRealMongoConnected && realDb) {
        const doc = await realDb.collection('users').findOne({ _id: id as any });
        return (doc as unknown as UserDoc) || null;
      }
      const store = readStore();
      return store.users.find((u) => u._id === id) || null;
    },

    insertOne: async (user: Omit<UserDoc, '_id'>): Promise<UserDoc> => {
      if (isMySQLActive()) {
        return await mysqlDb.users.insertOne(user);
      }
      const newDoc: UserDoc = {
        _id: 'usr_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 7),
        ...user,
        email: user.email.toLowerCase().trim(),
      };

      if (isRealMongoConnected && realDb) {
        await realDb.collection('users').insertOne(newDoc as any);
      }

      const store = readStore();
      store.users.push(newDoc);
      writeStore(store);
      return newDoc;
    },
  },

  // EXAMS
  exams: {
    findActive: async (): Promise<ExamDoc[]> => {
      if (isMySQLActive()) {
        return await mysqlDb.exams.findActive();
      }
      if (isRealMongoConnected && realDb) {
        const docs = await realDb.collection('exams').find({ isActive: true }).sort({ createdAt: -1 }).toArray();
        return docs as unknown as ExamDoc[];
      }
      const store = readStore();
      return store.exams.filter((e) => e.isActive).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    },

    findAll: async (): Promise<ExamDoc[]> => {
      if (isMySQLActive()) {
        return await mysqlDb.exams.findAll();
      }
      if (isRealMongoConnected && realDb) {
        const docs = await realDb.collection('exams').find({}).sort({ createdAt: -1 }).toArray();
        return docs as unknown as ExamDoc[];
      }
      const store = readStore();
      return store.exams.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    },

    findById: async (id: string): Promise<ExamDoc | null> => {
      if (isMySQLActive()) {
        return await mysqlDb.exams.findById(id);
      }
      if (isRealMongoConnected && realDb) {
        const doc = await realDb.collection('exams').findOne({ _id: id as any });
        return (doc as unknown as ExamDoc) || null;
      }
      const store = readStore();
      return store.exams.find((e) => e._id === id) || null;
    },

    insertOne: async (examData: Omit<ExamDoc, '_id' | 'createdAt'>): Promise<ExamDoc> => {
      if (isMySQLActive()) {
        return await mysqlDb.exams.insertOne(examData);
      }
      const newDoc: ExamDoc = {
        _id: 'exam_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6),
        ...examData,
        createdAt: new Date().toISOString(),
      };

      if (isRealMongoConnected && realDb) {
        await realDb.collection('exams').insertOne(newDoc as any);
      }

      const store = readStore();
      store.exams.push(newDoc);
      writeStore(store);
      return newDoc;
    },

    deleteById: async (id: string): Promise<boolean> => {
      if (isMySQLActive()) {
        return await mysqlDb.exams.deleteById(id);
      }
      if (isRealMongoConnected && realDb) {
        await realDb.collection('exams').deleteOne({ _id: id as any });
      }
      const store = readStore();
      const initialLen = store.exams.length;
      store.exams = store.exams.filter((e) => e._id !== id);
      writeStore(store);
      return store.exams.length < initialLen;
    },
  },

  // SUBMISSIONS
  submissions: {
    findAll: async (): Promise<SubmissionDoc[]> => {
      if (isMySQLActive()) {
        return await mysqlDb.submissions.findAll();
      }
      if (isRealMongoConnected && realDb) {
        const docs = await realDb.collection('submissions').find({}).sort({ submittedAt: -1 }).toArray();
        return docs as unknown as SubmissionDoc[];
      }
      const store = readStore();
      return store.submissions.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
    },

    findByUser: async (userId: string): Promise<SubmissionDoc[]> => {
      if (isMySQLActive()) {
        return await mysqlDb.submissions.findByUser(userId);
      }
      if (isRealMongoConnected && realDb) {
        const docs = await realDb.collection('submissions').find({ userId }).sort({ submittedAt: -1 }).toArray();
        return docs as unknown as SubmissionDoc[];
      }
      const store = readStore();
      return store.submissions
        .filter((s) => s.userId === userId)
        .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
    },

    findById: async (id: string): Promise<SubmissionDoc | null> => {
      if (isMySQLActive()) {
        return await mysqlDb.submissions.findById(id);
      }
      if (isRealMongoConnected && realDb) {
        const doc = await realDb.collection('submissions').findOne({ _id: id as any });
        return (doc as unknown as SubmissionDoc) || null;
      }
      const store = readStore();
      return store.submissions.find((s) => s._id === id) || null;
    },

    insertOne: async (submission: Omit<SubmissionDoc, '_id' | 'submittedAt'>): Promise<SubmissionDoc> => {
      if (isMySQLActive()) {
        return await mysqlDb.submissions.insertOne(submission);
      }
      const newDoc: SubmissionDoc = {
        _id: 'sub_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 7),
        ...submission,
        submittedAt: new Date().toISOString(),
      };

      if (isRealMongoConnected && realDb) {
        await realDb.collection('submissions').insertOne(newDoc as any);
      }

      const store = readStore();
      store.submissions.push(newDoc);
      writeStore(store);
      return newDoc;
    },
  },
};
