import bcrypt from 'bcryptjs';
import { query, withTransaction } from '../config/db.js';
import { createHttpError } from '../middleware/errorHandler.js';
import { logAudit } from '../services/auditService.js';

export async function listStudents(req, res, next) {
  try {
    const { departmentId, semesterId, sectionId, status, search } = req.query;
    const conditions = ['1=1'];
    const params = [];

    if (departmentId) {
      conditions.push('s.department_id = ?');
      params.push(Number(departmentId));
    }
    if (semesterId) {
      conditions.push('s.semester_id = ?');
      params.push(Number(semesterId));
    }
    if (sectionId) {
      conditions.push('s.section_id = ?');
      params.push(Number(sectionId));
    }
    if (status) {
      conditions.push('s.status = ?');
      params.push(status);
    }
    if (search) {
      conditions.push('(u.full_name LIKE ? OR s.roll_number LIKE ? OR u.email LIKE ?)');
      const term = `%${search.trim()}%`;
      params.push(term, term, term);
    }

    // Faculty can view students in their assigned sections or department
    if (req.user.role === 'FACULTY' && req.user.facultyId) {
      conditions.push(
        `(s.section_id IN (SELECT DISTINCT section_id FROM faculty_subjects WHERE faculty_id = ?)
          OR s.department_id = ?)`
      );
      params.push(req.user.facultyId, req.user.departmentId || 0);
    }

    const students = await query(
      `SELECT s.*, u.email, u.full_name, u.phone, u.is_active,
              d.name AS department_name, d.code AS department_code,
              c.name AS course_name, c.code AS course_code,
              sem.name AS semester_name, sem.semester_number,
              sec.name AS section_name
       FROM students s
       JOIN users u ON u.id = s.user_id
       JOIN departments d ON d.id = s.department_id
       JOIN courses c ON c.id = s.course_id
       JOIN semesters sem ON sem.id = s.semester_id
       JOIN sections sec ON sec.id = s.section_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY s.roll_number ASC`,
      params
    );

    res.json({ students });
  } catch (err) {
    next(err);
  }
}

export async function createStudent(req, res, next) {
  try {
    const {
      fullName,
      email,
      password = 'Password@123',
      phone = null,
      rollNumber,
      registrationNumber = null,
      departmentId,
      courseId,
      semesterId,
      sectionId,
      admissionYear = new Date().getFullYear(),
      dateOfBirth = null,
      gender = null,
      address = null,
      guardianName = null,
      guardianPhone = null,
    } = req.body;

    if (!fullName || !email || !rollNumber || !departmentId || !courseId || !semesterId || !sectionId) {
      throw createHttpError(
        400,
        'fullName, email, rollNumber, departmentId, courseId, semesterId, and sectionId are required.'
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const result = await withTransaction(async (conn) => {
      const [userRes] = await conn.execute(
        `INSERT INTO users (email, password_hash, full_name, role, phone, is_active)
         VALUES (?, ?, ?, 'STUDENT', ?, 1)`,
        [email.trim().toLowerCase(), passwordHash, fullName.trim(), phone]
      );

      const [studentRes] = await conn.execute(
        `INSERT INTO students
          (user_id, roll_number, registration_number, department_id, course_id, semester_id, section_id,
           admission_year, date_of_birth, gender, address, guardian_name, guardian_phone, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE')`,
        [
          userRes.insertId,
          rollNumber.trim(),
          registrationNumber,
          Number(departmentId),
          Number(courseId),
          Number(semesterId),
          Number(sectionId),
          Number(admissionYear),
          dateOfBirth,
          gender,
          address,
          guardianName,
          guardianPhone,
        ]
      );

      return { id: studentRes.insertId, userId: userRes.insertId };
    });

    await logAudit({
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: 'STUDENT_CREATED',
      entityType: 'students',
      entityId: result.id,
      newValues: { rollNumber, email, departmentId, semesterId, sectionId },
      ipAddress: req.ip,
    });

    res.status(201).json({ id: result.id, userId: result.userId, message: 'Student created successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function bulkImportStudents(req, res, next) {
  try {
    const { students } = req.body;
    if (!Array.isArray(students) || students.length === 0) {
      throw createHttpError(400, 'students array is required for CSV/Excel import.');
    }

    const defaultHash = await bcrypt.hash('Password@123', 10);
    let importedCount = 0;
    const errors = [];

    for (const [index, row] of students.entries()) {
      try {
        if (!row.fullName || !row.email || !row.rollNumber) {
          throw new Error('Missing fullName, email, or rollNumber');
        }
        await withTransaction(async (conn) => {
          const [userRes] = await conn.execute(
            `INSERT INTO users (email, password_hash, full_name, role, phone, is_active)
             VALUES (?, ?, ?, 'STUDENT', ?, 1)`,
            [row.email.trim().toLowerCase(), defaultHash, row.fullName.trim(), row.phone || null]
          );
          await conn.execute(
            `INSERT INTO students
              (user_id, roll_number, registration_number, department_id, course_id, semester_id, section_id, admission_year, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE')`,
            [
              userRes.insertId,
              row.rollNumber.trim(),
              row.registrationNumber || null,
              Number(row.departmentId || 1),
              Number(row.courseId || 1),
              Number(row.semesterId || 1),
              Number(row.sectionId || 1),
              Number(row.admissionYear || new Date().getFullYear()),
            ]
          );
        });
        importedCount += 1;
      } catch (rowErr) {
        errors.push({ row: index + 1, rollNumber: row.rollNumber, error: rowErr.message });
      }
    }

    await logAudit({
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: 'STUDENTS_BULK_IMPORTED',
      entityType: 'students',
      newValues: { importedCount, failedCount: errors.length },
      ipAddress: req.ip,
    });

    res.status(201).json({ importedCount, errors });
  } catch (err) {
    next(err);
  }
}

export async function updateStudent(req, res, next) {
  try {
    const studentId = Number(req.params.id);
    const existingRows = await query(
      `SELECT s.*, u.email, u.full_name, u.phone, u.is_active
       FROM students s JOIN users u ON u.id = s.user_id
       WHERE s.id = ? LIMIT 1`,
      [studentId]
    );
    const existing = existingRows[0];
    if (!existing) {
      throw createHttpError(404, 'Student not found.');
    }

    const {
      fullName = existing.full_name,
      email = existing.email,
      phone = existing.phone,
      rollNumber = existing.roll_number,
      registrationNumber = existing.registration_number,
      departmentId = existing.department_id,
      courseId = existing.course_id,
      semesterId = existing.semester_id,
      sectionId = existing.section_id,
      admissionYear = existing.admission_year,
      dateOfBirth = existing.date_of_birth,
      gender = existing.gender,
      address = existing.address,
      guardianName = existing.guardian_name,
      guardianPhone = existing.guardian_phone,
      status = existing.status,
    } = req.body;

    const isActive = status === 'INACTIVE' ? 0 : 1;

    await withTransaction(async (conn) => {
      await conn.execute(
        `UPDATE users SET full_name = ?, email = ?, phone = ?, is_active = ? WHERE id = ?`,
        [fullName.trim(), email.trim().toLowerCase(), phone, isActive, existing.user_id]
      );
      await conn.execute(
        `UPDATE students
         SET roll_number = ?, registration_number = ?, department_id = ?, course_id = ?,
             semester_id = ?, section_id = ?, admission_year = ?, date_of_birth = ?,
             gender = ?, address = ?, guardian_name = ?, guardian_phone = ?, status = ?
         WHERE id = ?`,
        [
          rollNumber.trim(),
          registrationNumber,
          Number(departmentId),
          Number(courseId),
          Number(semesterId),
          Number(sectionId),
          Number(admissionYear),
          dateOfBirth,
          gender,
          address,
          guardianName,
          guardianPhone,
          status,
          studentId,
        ]
      );
    });

    await logAudit({
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: 'STUDENT_UPDATED',
      entityType: 'students',
      entityId: studentId,
      oldValues: { rollNumber: existing.roll_number, status: existing.status },
      newValues: { rollNumber, status, departmentId, semesterId, sectionId },
      ipAddress: req.ip,
    });

    res.json({ message: 'Student updated successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function deleteOrDeactivateStudent(req, res, next) {
  try {
    const studentId = Number(req.params.id);
    const permanent = req.query.permanent === 'true';
    const [existing] = await query('SELECT id, user_id, roll_number FROM students WHERE id = ?', [studentId]);
    if (!existing) {
      throw createHttpError(404, 'Student not found.');
    }

    if (permanent) {
      await query('DELETE FROM users WHERE id = ?', [existing.user_id]);
    } else {
      await withTransaction(async (conn) => {
        await conn.execute("UPDATE students SET status = 'INACTIVE' WHERE id = ?", [studentId]);
        await conn.execute('UPDATE users SET is_active = 0 WHERE id = ?', [existing.user_id]);
      });
    }

    await logAudit({
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: permanent ? 'STUDENT_DELETED' : 'STUDENT_DEACTIVATED',
      entityType: 'students',
      entityId: studentId,
      oldValues: { rollNumber: existing.roll_number },
      ipAddress: req.ip,
    });

    res.json({
      message: permanent ? 'Student account deleted permanently.' : 'Student account deactivated.',
    });
  } catch (err) {
    next(err);
  }
}
