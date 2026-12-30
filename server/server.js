import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import db, {
  createSession,
  deleteSession,
  generateRollNumber,
  getDbPath,
  getSession,
  hashPassword,
  sanitizeStudent,
  verifyPassword,
} from './db.js';
import { cleanString, normalizeDigits, validateStudentPayload } from './validation.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Extract bearer token helper
function extractToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return '';
}

// Auth middlewares
function requireAuth(req, res, next) {
  const token = extractToken(req);
  const session = getSession(token);
  if (!session) {
    return res.status(401).json({ message: 'Please log in to access this resource.' });
  }
  req.auth = {
    token,
    role: session.role,
    userId: session.user_id,
    email: session.email,
  };
  next();
}

function requireTeacher(req, res, next) {
  if (req.auth?.role !== 'teacher') {
    return res.status(403).json({
      message: 'Access denied. Students can only view and edit their own details.',
    });
  }
  next();
}

function requireStudent(req, res, next) {
  if (req.auth?.role !== 'student') {
    return res.status(403).json({ message: 'Student account required for this action.' });
  }
  next();
}

// Shared helper to update a student record by ID
function updateStudentRecord(id, body, res, successMessage) {
  const existing = db.prepare('SELECT * FROM students WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ message: 'Student record not found.' });
  }

  const { isValid, errors, data } = validateStudentPayload(body, { requirePassword: false });
  if (!isValid) {
    return res.status(400).json({
      message: 'Please fix the highlighted validation errors.',
      errors,
    });
  }

  if (!data.roll_number) {
    data.roll_number = existing.roll_number || generateRollNumber();
  }

  try {
    db.prepare(`
      UPDATE students SET
        roll_number = ?,
        first_name = ?,
        last_name = ?,
        email = ?,
        phone = ?,
        alternate_phone = ?,
        dob = ?,
        gender = ?,
        blood_group = ?,
        category = ?,
        nationality = ?,
        id_number = ?,
        address = ?,
        city = ?,
        state = ?,
        pincode = ?,
        country = ?,
        father_name = ?,
        mother_name = ?,
        guardian_phone = ?,
        guardian_occupation = ?,
        course = ?,
        branch = ?,
        semester = ?,
        admission_date = ?,
        percentage = ?,
        skills = ?,
        bio = ?,
        updated_at = datetime('now', 'localtime')
      WHERE id = ?
    `).run(
      data.roll_number,
      data.first_name,
      data.last_name,
      data.email,
      data.phone,
      data.alternate_phone,
      data.dob,
      data.gender,
      data.blood_group,
      data.category,
      data.nationality,
      data.id_number,
      data.address,
      data.city,
      data.state,
      data.pincode,
      data.country,
      data.father_name,
      data.mother_name,
      data.guardian_phone,
      data.guardian_occupation,
      data.course,
      data.branch,
      data.semester,
      data.admission_date,
      data.percentage,
      data.skills,
      data.bio,
      id
    );

    const updated = db.prepare('SELECT * FROM students WHERE id = ?').get(id);
    return res.json({
      message: successMessage,
      student: sanitizeStudent(updated),
    });
  } catch (err) {
    if (String(err.message).includes('UNIQUE constraint failed: students.email')) {
      return res.status(409).json({
        message: 'Another student is already using this email address.',
        errors: { email: 'This email is already registered.' },
      });
    }
    if (String(err.message).includes('UNIQUE constraint failed: students.roll_number')) {
      return res.status(409).json({
        message: 'Another student is already using this roll number.',
        errors: { roll_number: 'This roll number is already taken.' },
      });
    }
    console.error('Update error:', err);
    return res.status(500).json({ message: 'Database error while updating student details.' });
  }
}

/* ================= PUBLIC HEALTH ================= */

app.get('/api/health', (_req, res) => {
  const row = db.prepare('SELECT COUNT(*) AS total FROM students').get();
  res.json({
    status: 'ok',
    database: 'sqlite (node:sqlite)',
    dbFile: path.basename(getDbPath()),
    totalStudents: Number(row.total),
    timestamp: new Date().toISOString(),
  });
});

/* ================= AUTHENTICATION ================= */

// Register a new student account + save full student details
app.post('/api/auth/register', (req, res) => {
  const { isValid, errors, data, password } = validateStudentPayload(req.body, {
    requirePassword: true,
  });

  if (!isValid) {
    return res.status(400).json({
      message: 'Please fix the highlighted validation errors.',
      errors,
    });
  }

  if (!data.roll_number) {
    data.roll_number = generateRollNumber();
  }

  const passwordHash = hashPassword(password);

  try {
    const result = db.prepare(`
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
    `).run(
      data.roll_number,
      data.first_name,
      data.last_name,
      data.email,
      passwordHash,
      data.phone,
      data.alternate_phone,
      data.dob,
      data.gender,
      data.blood_group,
      data.category,
      data.nationality,
      data.id_number,
      data.address,
      data.city,
      data.state,
      data.pincode,
      data.country,
      data.father_name,
      data.mother_name,
      data.guardian_phone,
      data.guardian_occupation,
      data.course,
      data.branch,
      data.semester,
      data.admission_date,
      data.percentage,
      data.skills,
      data.bio
    );

    const created = db
      .prepare('SELECT id, roll_number, first_name, last_name, email, course, semester FROM students WHERE id = ?')
      .get(Number(result.lastInsertRowid));

    return res.status(201).json({
      message: 'Account created and student details saved! Please log in to verify and view your profile.',
      account: created,
    });
  } catch (err) {
    if (String(err.message).includes('UNIQUE constraint failed: students.email')) {
      return res.status(409).json({
        message: 'An account with this email address already exists.',
        errors: { email: 'This email is already registered.' },
      });
    }
    if (String(err.message).includes('UNIQUE constraint failed: students.roll_number')) {
      return res.status(409).json({
        message: 'This roll number is already registered.',
        errors: { roll_number: 'This roll number is already taken.' },
      });
    }
    console.error('Register error:', err);
    return res.status(500).json({ message: 'Database error while creating student account.' });
  }
});

// Login for Student OR Teacher
app.post('/api/auth/login', (req, res) => {
  const role = req.body?.role === 'teacher' ? 'teacher' : 'student';
  const email = cleanString(req.body?.email).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    return res.status(400).json({
      message: 'Please enter both email address and password.',
    });
  }

  if (role === 'student') {
    const student = db.prepare('SELECT * FROM students WHERE email = ?').get(email);
    if (!student || !verifyPassword(password, student.password_hash)) {
      return res.status(401).json({
        message: 'Invalid student email or password. Please try again.',
      });
    }

    const { token, expiresAt } = createSession('student', student.id, student.email);
    return res.json({
      message: `Welcome back, ${student.first_name}!`,
      token,
      expiresAt,
      user: {
        role: 'student',
        id: student.id,
        name: `${student.first_name} ${student.last_name}`,
        email: student.email,
        roll_number: student.roll_number,
      },
      student: sanitizeStudent(student),
    });
  }

  // Teacher login
  const teacher = db.prepare('SELECT * FROM teachers WHERE email = ?').get(email);
  if (!teacher || !verifyPassword(password, teacher.password_hash)) {
    return res.status(401).json({
      message: 'Invalid teacher email or password.',
    });
  }

  const { token, expiresAt } = createSession('teacher', teacher.id, teacher.email);
  return res.json({
    message: `Welcome, ${teacher.name}!`,
    token,
    expiresAt,
    user: {
      role: 'teacher',
      id: teacher.id,
      name: teacher.name,
      email: teacher.email,
      department: teacher.department,
    },
  });
});

// Logout
app.post('/api/auth/logout', (req, res) => {
  const token = extractToken(req);
  deleteSession(token);
  res.json({ message: 'You have been logged out securely.' });
});

// Self-service Student Password Reset (verified by Email + DOB + Phone)
app.post('/api/auth/reset-password', (req, res) => {
  const email = cleanString(req.body?.email).toLowerCase();
  const dob = cleanString(req.body?.dob);
  const phone = normalizeDigits(req.body?.phone);
  const newPassword = typeof req.body?.new_password === 'string' ? req.body.new_password : '';

  if (!email || !dob || !phone || !newPassword) {
    return res.status(400).json({
      message: 'Email, date of birth, phone number, and new password are all required.',
    });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({
      message: 'New password must be at least 6 characters long.',
    });
  }

  const student = db
    .prepare('SELECT id, email, dob, phone FROM students WHERE email = ?')
    .get(email);

  if (!student || student.dob !== dob || student.phone !== phone) {
    return res.status(401).json({
      message: 'Verification failed. Email, date of birth, or phone number did not match our records.',
    });
  }

  db.prepare(`
    UPDATE students
    SET password_hash = ?, updated_at = datetime('now', 'localtime')
    WHERE id = ?
  `).run(hashPassword(newPassword), student.id);

  // Invalidate old sessions for security
  db.prepare(`DELETE FROM sessions WHERE role = 'student' AND user_id = ?`).run(student.id);

  res.json({
    message: 'Password reset successful! You can now log in with your new password.',
  });
});

/* ================= CURRENT LOGGED-IN USER ================= */

// Get current session profile (Student gets ONLY their own record)
app.get('/api/me', requireAuth, (req, res) => {
  if (req.auth.role === 'student') {
    const student = db.prepare('SELECT * FROM students WHERE id = ?').get(req.auth.userId);
    if (!student) {
      deleteSession(req.auth.token);
      return res.status(404).json({ message: 'Student account not found.' });
    }
    return res.json({
      role: 'student',
      user: {
        role: 'student',
        id: student.id,
        name: `${student.first_name} ${student.last_name}`,
        email: student.email,
        roll_number: student.roll_number,
      },
      student: sanitizeStudent(student),
    });
  }

  const teacher = db
    .prepare('SELECT id, name, email, department, created_at FROM teachers WHERE id = ?')
    .get(req.auth.userId);
  if (!teacher) {
    deleteSession(req.auth.token);
    return res.status(404).json({ message: 'Teacher account not found.' });
  }
  return res.json({
    role: 'teacher',
    user: {
      role: 'teacher',
      ...teacher,
    },
  });
});

// Update ONLY the logged-in student's own record
app.put('/api/me', requireAuth, requireStudent, (req, res) => {
  return updateStudentRecord(
    req.auth.userId,
    req.body,
    res,
    'Your profile details have been updated successfully.'
  );
});

// Change password for logged-in student
app.put('/api/me/password', requireAuth, requireStudent, (req, res) => {
  const currentPassword = typeof req.body?.current_password === 'string' ? req.body.current_password : '';
  const newPassword = typeof req.body?.new_password === 'string' ? req.body.new_password : '';

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: 'Both current and new password are required.' });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ message: 'New password must be at least 6 characters.' });
  }

  const student = db
    .prepare('SELECT id, password_hash FROM students WHERE id = ?')
    .get(req.auth.userId);
  if (!student || !verifyPassword(currentPassword, student.password_hash)) {
    return res.status(401).json({ message: 'Current password is incorrect.' });
  }

  db.prepare(`
    UPDATE students SET password_hash = ?, updated_at = datetime('now', 'localtime') WHERE id = ?
  `).run(hashPassword(newPassword), student.id);

  res.json({ message: 'Password updated successfully.' });
});

/* ================= TEACHER-ONLY DIRECTORY API ================= */

app.get('/api/stats', requireAuth, requireTeacher, (_req, res) => {
  const total = db.prepare('SELECT COUNT(*) AS count FROM students').get().count;
  const courses = db.prepare('SELECT COUNT(DISTINCT course) AS count FROM students').get().count;
  const avgRow = db
    .prepare('SELECT ROUND(AVG(percentage), 1) AS avg FROM students WHERE percentage IS NOT NULL')
    .get();
  const byCourse = db
    .prepare('SELECT course, COUNT(*) AS count FROM students GROUP BY course ORDER BY count DESC')
    .all();

  res.json({
    totalStudents: Number(total),
    totalCourses: Number(courses),
    averagePercentage: avgRow.avg !== null ? Number(avgRow.avg) : 0,
    courseBreakdown: byCourse,
  });
});

app.get('/api/students', requireAuth, requireTeacher, (req, res) => {
  const { search = '', course = '', semester = '', gender = '', sort = 'newest' } = req.query;

  const conditions = [];
  const params = [];

  if (search.trim()) {
    const pattern = `%${search.trim()}%`;
    conditions.push(`(
      first_name LIKE ? OR
      last_name LIKE ? OR
      (first_name || ' ' || last_name) LIKE ? OR
      email LIKE ? OR
      phone LIKE ? OR
      roll_number LIKE ? OR
      city LIKE ? OR
      course LIKE ? OR
      branch LIKE ? OR
      skills LIKE ?
    )`);
    for (let i = 0; i < 10; i++) params.push(pattern);
  }

  if (course.trim()) {
    conditions.push('course = ?');
    params.push(course.trim());
  }
  if (semester.trim()) {
    conditions.push('semester = ?');
    params.push(semester.trim());
  }
  if (gender.trim()) {
    conditions.push('gender = ?');
    params.push(gender.trim());
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const sortMap = {
    newest: 'id DESC',
    oldest: 'id ASC',
    name_asc: 'first_name ASC, last_name ASC',
    name_desc: 'first_name DESC, last_name DESC',
    percentage_desc: 'COALESCE(percentage, -1) DESC, id DESC',
  };
  const orderBy = sortMap[sort] || sortMap.newest;

  const students = db
    .prepare(`SELECT * FROM students ${whereClause} ORDER BY ${orderBy}`)
    .all(...params)
    .map(sanitizeStudent);

  res.json({
    count: students.length,
    students,
  });
});

app.get('/api/students/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'Invalid student ID.' });
  }

  // Strict ownership check: students can ONLY read their own record
  if (req.auth.role === 'student' && req.auth.userId !== id) {
    return res.status(403).json({
      message: 'Access denied. You can only view your own student details.',
    });
  }

  const student = db.prepare('SELECT * FROM students WHERE id = ?').get(id);
  if (!student) {
    return res.status(404).json({ message: 'Student record not found.' });
  }

  res.json({ student: sanitizeStudent(student) });
});

app.put('/api/students/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'Invalid student ID.' });
  }

  if (req.auth.role === 'student' && req.auth.userId !== id) {
    return res.status(403).json({
      message: 'Access denied. You can only edit your own student details.',
    });
  }

  return updateStudentRecord(id, req.body, res, 'Student details updated successfully.');
});

app.delete('/api/students/:id', requireAuth, requireTeacher, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'Invalid student ID.' });
  }

  const existing = db.prepare('SELECT id, first_name, last_name FROM students WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ message: 'Student record not found.' });
  }

  db.prepare(`DELETE FROM sessions WHERE role = 'student' AND user_id = ?`).run(id);
  db.prepare('DELETE FROM students WHERE id = ?').run(id);
  res.json({
    message: `Deleted record for ${existing.first_name} ${existing.last_name}.`,
    deletedId: id,
  });
});

// Serve built React client
const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api')) {
      return res.sendFile(path.join(clientDist, 'index.html'));
    }
    next();
  });
}

app.use('/api', (_req, res) => {
  res.status(404).json({ message: 'API endpoint not found.' });
});

app.listen(PORT, () => {
  console.log(`Student Portal API running at http://localhost:${PORT}`);
  console.log(`SQLite database file: ${getDbPath()}`);
});
