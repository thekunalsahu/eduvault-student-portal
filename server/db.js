import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'students.db');
const db = new DatabaseSync(dbPath);

db.exec(`PRAGMA journal_mode = WAL;`);

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

// Create students table
db.exec(`
  CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    roll_number TEXT UNIQUE,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT DEFAULT '',
    phone TEXT NOT NULL,
    alternate_phone TEXT DEFAULT '',
    dob TEXT NOT NULL,
    gender TEXT NOT NULL,
    blood_group TEXT DEFAULT '',
    category TEXT DEFAULT '',
    nationality TEXT DEFAULT 'Indian',
    id_number TEXT DEFAULT '',
    address TEXT NOT NULL,
    city TEXT NOT NULL,
    state TEXT NOT NULL,
    pincode TEXT NOT NULL,
    country TEXT DEFAULT 'India',
    father_name TEXT NOT NULL,
    mother_name TEXT DEFAULT '',
    guardian_phone TEXT DEFAULT '',
    guardian_occupation TEXT DEFAULT '',
    course TEXT NOT NULL,
    branch TEXT DEFAULT '',
    semester TEXT NOT NULL,
    admission_date TEXT DEFAULT '',
    percentage REAL,
    skills TEXT DEFAULT '',
    bio TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    updated_at TEXT DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS teachers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    department TEXT DEFAULT 'Computer Science',
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    role TEXT NOT NULL,
    user_id INTEGER NOT NULL,
    email TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    expires_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_students_course ON students(course);
  CREATE INDEX IF NOT EXISTS idx_students_email ON students(email);
  CREATE INDEX IF NOT EXISTS idx_students_roll ON students(roll_number);
  CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(role, user_id);
`);

// Safe migration: add password_hash to existing students table if upgrading from v1
const studentColumns = db.prepare(`PRAGMA table_info(students)`).all();
if (!studentColumns.some((col) => col.name === 'password_hash')) {
  db.exec(`ALTER TABLE students ADD COLUMN password_hash TEXT DEFAULT ''`);
}

// Seed initial sample students only if empty
const countRow = db.prepare('SELECT COUNT(*) AS count FROM students').get();
if (countRow.count === 0) {
  const defaultStudentHash = hashPassword('Student@123');
  const seedStmt = db.prepare(`
    INSERT INTO students (
      roll_number, first_name, last_name, email, password_hash, phone, alternate_phone,
      dob, gender, blood_group, category, nationality, id_number,
      address, city, state, pincode, country,
      father_name, mother_name, guardian_phone, guardian_occupation,
      course, branch, semester, admission_date, percentage, skills, bio
    ) VALUES (
      ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?, ?
    )
  `);

  const sampleStudents = [
    [
      'STU-2026-001', 'Aarav', 'Sharma', 'aarav.sharma@example.com', defaultStudentHash, '9876543210', '9876543211',
      '2004-05-14', 'Male', 'O+', 'General', 'Indian', 'XXXX-XXXX-4821',
      '42 MG Road, Indiranagar', 'Bengaluru', 'Karnataka', '560038', 'India',
      'Rajesh Sharma', 'Sunita Sharma', '9876500001', 'Software Engineer',
      'B.Tech', 'Computer Science', 'Semester 5', '2024-08-01', 88.5,
      'React, Node.js, SQL, Python', 'Interested in full-stack web development and distributed systems.'
    ],
    [
      'STU-2026-002', 'Priya', 'Verma', 'priya.verma@example.com', defaultStudentHash, '9812345678', '',
      '2005-02-22', 'Female', 'A+', 'OBC', 'Indian', 'XXXX-XXXX-9104',
      '18 Civil Lines, Near Park', 'Jaipur', 'Rajasthan', '302006', 'India',
      'Mahesh Verma', 'Kavita Verma', '9812300002', 'Business Owner',
      'BCA', 'Web Technologies', 'Semester 3', '2025-07-15', 91.2,
      'JavaScript, UI/UX, Java, HTML/CSS', 'Passionate about accessible frontend design and mobile apps.'
    ],
    [
      'STU-2026-003', 'Rohan', 'Patel', 'rohan.patel@example.com', defaultStudentHash, '9898981234', '9898985678',
      '2003-11-08', 'Male', 'B+', 'General', 'Indian', '',
      '104 Satellite Road, Navrangpura', 'Ahmedabad', 'Gujarat', '380009', 'India',
      'Kiran Patel', 'Meena Patel', '9898900003', 'Architect',
      'MCA', 'Data Science', 'Semester 2', '2026-01-10', 84.0,
      'Python, SQL, Machine Learning, Express', 'Exploring analytics pipelines and REST API development.'
    ]
  ];

  for (const row of sampleStudents) {
    seedStmt.run(...row);
  }
} else {
  // Backfill demo password for any migrated sample rows that have no password hash yet
  const emptyPwRows = db
    .prepare(`SELECT id FROM students WHERE password_hash IS NULL OR password_hash = ''`)
    .all();
  if (emptyPwRows.length > 0) {
    const updatePw = db.prepare(`UPDATE students SET password_hash = ? WHERE id = ?`);
    for (const row of emptyPwRows) {
      updatePw.run(hashPassword('Student@123'), row.id);
    }
  }
}

// Seed default teacher account if none exists
const teacherCount = db.prepare('SELECT COUNT(*) AS count FROM teachers').get();
if (teacherCount.count === 0) {
  db.prepare(`
    INSERT INTO teachers (name, email, password_hash, department)
    VALUES (?, ?, ?, ?)
  `).run('Prof. Ananya Mehta', 'teacher@eduvault.edu', hashPassword('Teacher@123'), 'Computer Science');
}

export function sanitizeStudent(row) {
  if (!row) return null;
  const { password_hash, ...safe } = row;
  return safe;
}

export function createSession(role, userId, email) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  db.prepare(`
    INSERT INTO sessions (token, role, user_id, email, expires_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(token, role, userId, email, expiresAt);
  return { token, expiresAt };
}

export function getSession(token) {
  if (!token) return null;
  const row = db.prepare('SELECT * FROM sessions WHERE token = ?').get(token);
  if (!row) return null;
  if (new Date(row.expires_at) < new Date()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return null;
  }
  return row;
}

export function deleteSession(token) {
  if (!token) return;
  db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

export function generateRollNumber() {
  const year = new Date().getFullYear();
  const row = db.prepare('SELECT COALESCE(MAX(id), 0) AS maxId FROM students').get();
  const next = String(Number(row.maxId) + 1).padStart(3, '0');
  return `STU-${year}-${next}`;
}

export function getDbPath() {
  return dbPath;
}

export default db;
