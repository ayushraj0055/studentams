import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { query } from '../config/db.js';

/**
 * Signs a JWT token for an authenticated user.
 */
export function signAuthToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      fullName: user.full_name,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

/**
 * Verifies Bearer JWT token and attaches req.user with role profile IDs.
 */
export async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!token) {
      return res.status(401).json({ error: 'Authentication token is required.' });
    }

    const decoded = jwt.verify(token, env.jwtSecret);
    const users = await query(
      `SELECT u.id, u.email, u.full_name, u.role, u.phone, u.is_active,
              s.id AS student_id, s.roll_number, s.department_id AS student_department_id,
              s.course_id AS student_course_id, s.semester_id AS student_semester_id,
              s.section_id AS student_section_id,
              f.id AS faculty_id, f.employee_code, f.department_id AS faculty_department_id
       FROM users u
       LEFT JOIN students s ON s.user_id = u.id
       LEFT JOIN faculty f ON f.user_id = u.id
       WHERE u.id = ?
       LIMIT 1`,
      [decoded.sub]
    );

    const user = users[0];
    if (!user || !user.is_active) {
      return res.status(401).json({ error: 'User account is inactive or no longer exists.' });
    }

    req.user = {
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
    };

    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

/**
 * Role-based access control guard.
 */
export function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access denied. Required role: ${allowedRoles.join(' or ')}.`,
      });
    }
    return next();
  };
}
