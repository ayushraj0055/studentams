import bcrypt from 'bcryptjs';
import { query, withTransaction } from '../config/db.js';
import { signAuthToken } from '../middleware/auth.js';
import { createHttpError } from '../middleware/errorHandler.js';
import { logAudit } from '../services/auditService.js';

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      throw createHttpError(400, 'Email and password are required.');
    }

    const users = await query(
      `SELECT u.*, s.id AS student_id, s.roll_number, s.department_id AS student_department_id,
              s.course_id AS student_course_id, s.semester_id AS student_semester_id,
              s.section_id AS student_section_id,
              f.id AS faculty_id, f.employee_code, f.department_id AS faculty_department_id
       FROM users u
       LEFT JOIN students s ON s.user_id = u.id
       LEFT JOIN faculty f ON f.user_id = u.id
       WHERE u.email = ?
       LIMIT 1`,
      [email.trim().toLowerCase()]
    );

    const user = users[0];
    if (!user || !user.is_active) {
      throw createHttpError(401, 'Invalid email or password.');
    }

    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      throw createHttpError(401, 'Invalid email or password.');
    }

    await query('UPDATE users SET last_login_at = NOW() WHERE id = ?', [user.id]);
    await logAudit({
      actorUserId: user.id,
      actorRole: user.role,
      action: 'USER_LOGIN',
      entityType: 'users',
      entityId: user.id,
      ipAddress: req.ip,
    });

    const token = signAuthToken(user);

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        role: user.role,
        phone: user.phone,
        studentId: user.student_id || null,
        rollNumber: user.roll_number || null,
        facultyId: user.faculty_id || null,
        employeeCode: user.employee_code || null,
        departmentId: user.student_department_id || user.faculty_department_id || null,
        courseId: user.student_course_id || null,
        semesterId: user.student_semester_id || null,
        sectionId: user.student_section_id || null,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function register(req, res, next) {
  try {
    const {
      email,
      password,
      fullName,
      phone = null,
      rollNumber,
      departmentId = 1,
      courseId = 1,
      semesterId = 1,
      sectionId = 1,
      admissionYear = new Date().getFullYear(),
    } = req.body;

    if (!email || !password || !fullName || !rollNumber) {
      throw createHttpError(400, 'fullName, email, password, and rollNumber are required.');
    }
    if (String(password).length < 6) {
      throw createHttpError(400, 'Password must be at least 6 characters.');
    }

    // Public registration always creates a STUDENT account (prevents privilege escalation)
    const passwordHash = await bcrypt.hash(password, 10);

    const created = await withTransaction(async (conn) => {
      const [userRes] = await conn.execute(
        `INSERT INTO users (email, password_hash, full_name, role, phone, is_active)
         VALUES (?, ?, ?, 'STUDENT', ?, 1)`,
        [email.trim().toLowerCase(), passwordHash, fullName.trim(), phone]
      );
      const userId = userRes.insertId;

      const [studentRes] = await conn.execute(
        `INSERT INTO students
          (user_id, roll_number, department_id, course_id, semester_id, section_id, admission_year, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTIVE')`,
        [userId, rollNumber.trim(), departmentId, courseId, semesterId, sectionId, admissionYear]
      );

      return { userId, studentId: studentRes.insertId };
    });

    await logAudit({
      actorUserId: created.userId,
      actorRole: 'STUDENT',
      action: 'STUDENT_REGISTERED',
      entityType: 'students',
      entityId: created.studentId,
      ipAddress: req.ip,
    });

    const token = signAuthToken({
      id: created.userId,
      email: email.trim().toLowerCase(),
      role: 'STUDENT',
      full_name: fullName.trim(),
    });

    res.status(201).json({
      token,
      user: {
        id: created.userId,
        email: email.trim().toLowerCase(),
        fullName: fullName.trim(),
        role: 'STUDENT',
        phone,
        studentId: created.studentId,
        rollNumber: rollNumber.trim(),
        departmentId,
        courseId,
        semesterId,
        sectionId,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getProfile(req, res, next) {
  try {
    const [profile] = await query(
      `SELECT u.id, u.email, u.full_name, u.role, u.phone, u.is_active, u.last_login_at, u.created_at,
              s.id AS student_id, s.roll_number, s.registration_number, s.admission_year, s.date_of_birth,
              s.gender, s.address, s.guardian_name, s.guardian_phone, s.status AS student_status,
              f.id AS faculty_id, f.employee_code, f.designation, f.qualification, f.specialization,
              f.joining_date, f.office_room, f.status AS faculty_status,
              d.name AS department_name, d.code AS department_code,
              c.name AS course_name, sem.name AS semester_name, sec.name AS section_name
       FROM users u
       LEFT JOIN students s ON s.user_id = u.id
       LEFT JOIN faculty f ON f.user_id = u.id
       LEFT JOIN departments d ON d.id = COALESCE(s.department_id, f.department_id)
       LEFT JOIN courses c ON c.id = s.course_id
       LEFT JOIN semesters sem ON sem.id = s.semester_id
       LEFT JOIN sections sec ON sec.id = s.section_id
       WHERE u.id = ?
       LIMIT 1`,
      [req.user.id]
    );

    if (!profile) {
      throw createHttpError(404, 'Profile not found.');
    }

    res.json({ profile });
  } catch (err) {
    next(err);
  }
}
