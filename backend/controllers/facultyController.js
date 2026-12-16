import bcrypt from 'bcryptjs';
import { query, withTransaction } from '../config/db.js';
import { createHttpError } from '../middleware/errorHandler.js';
import { logAudit } from '../services/auditService.js';

export async function listFaculty(req, res, next) {
  try {
    const { departmentId } = req.query;
    const params = [];
    let whereClause = '1=1';
    if (departmentId) {
      whereClause += ' AND f.department_id = ?';
      params.push(Number(departmentId));
    }

    const facultyRows = await query(
      `SELECT f.*, u.email, u.full_name, u.phone, u.is_active,
              d.name AS department_name, d.code AS department_code
       FROM faculty f
       JOIN users u ON u.id = f.user_id
       JOIN departments d ON d.id = f.department_id
       WHERE ${whereClause}
       ORDER BY u.full_name ASC`,
      params
    );

    const assignments = await query(
      `SELECT fs.*, sub.code AS subject_code, sub.name AS subject_name,
              sec.name AS section_name, sem.name AS semester_name
       FROM faculty_subjects fs
       JOIN subjects sub ON sub.id = fs.subject_id
       JOIN sections sec ON sec.id = fs.section_id
       JOIN semesters sem ON sem.id = sec.semester_id`
    );

    const mapByFaculty = new Map();
    for (const item of assignments) {
      if (!mapByFaculty.has(item.faculty_id)) mapByFaculty.set(item.faculty_id, []);
      mapByFaculty.get(item.faculty_id).push(item);
    }

    const faculty = facultyRows.map((f) => ({
      ...f,
      assignments: mapByFaculty.get(f.id) || [],
    }));

    res.json({ faculty });
  } catch (err) {
    next(err);
  }
}

export async function createFaculty(req, res, next) {
  try {
    const {
      fullName,
      email,
      password = 'Password@123',
      phone = null,
      employeeCode,
      departmentId,
      designation = 'Assistant Professor',
      qualification = null,
      specialization = null,
      joiningDate = null,
      officeRoom = null,
    } = req.body;

    if (!fullName || !email || !employeeCode || !departmentId) {
      throw createHttpError(400, 'fullName, email, employeeCode, and departmentId are required.');
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const created = await withTransaction(async (conn) => {
      const [userRes] = await conn.execute(
        `INSERT INTO users (email, password_hash, full_name, role, phone, is_active)
         VALUES (?, ?, ?, 'FACULTY', ?, 1)`,
        [email.trim().toLowerCase(), passwordHash, fullName.trim(), phone]
      );
      const [facRes] = await conn.execute(
        `INSERT INTO faculty
          (user_id, employee_code, department_id, designation, qualification, specialization, joining_date, office_room, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE')`,
        [
          userRes.insertId,
          employeeCode.trim(),
          Number(departmentId),
          designation,
          qualification,
          specialization,
          joiningDate,
          officeRoom,
        ]
      );
      return { id: facRes.insertId, userId: userRes.insertId };
    });

    await logAudit({
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: 'FACULTY_CREATED',
      entityType: 'faculty',
      entityId: created.id,
      newValues: { employeeCode, email, departmentId },
      ipAddress: req.ip,
    });

    res.status(201).json({ id: created.id, userId: created.userId, message: 'Faculty created successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function updateFaculty(req, res, next) {
  try {
    const facultyId = Number(req.params.id);
    const [existing] = await query(
      `SELECT f.*, u.email, u.full_name, u.phone
       FROM faculty f JOIN users u ON u.id = f.user_id
       WHERE f.id = ? LIMIT 1`,
      [facultyId]
    );
    if (!existing) {
      throw createHttpError(404, 'Faculty record not found.');
    }

    const {
      fullName = existing.full_name,
      email = existing.email,
      phone = existing.phone,
      employeeCode = existing.employee_code,
      departmentId = existing.department_id,
      designation = existing.designation,
      qualification = existing.qualification,
      specialization = existing.specialization,
      officeRoom = existing.office_room,
      status = existing.status,
    } = req.body;

    await withTransaction(async (conn) => {
      await conn.execute(
        `UPDATE users SET full_name = ?, email = ?, phone = ?, is_active = ? WHERE id = ?`,
        [fullName.trim(), email.trim().toLowerCase(), phone, status === 'ACTIVE' ? 1 : 0, existing.user_id]
      );
      await conn.execute(
        `UPDATE faculty
         SET employee_code = ?, department_id = ?, designation = ?, qualification = ?,
             specialization = ?, office_room = ?, status = ?
         WHERE id = ?`,
        [
          employeeCode.trim(),
          Number(departmentId),
          designation,
          qualification,
          specialization,
          officeRoom,
          status,
          facultyId,
        ]
      );
    });

    await logAudit({
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: 'FACULTY_UPDATED',
      entityType: 'faculty',
      entityId: facultyId,
      newValues: { employeeCode, departmentId, status },
      ipAddress: req.ip,
    });

    res.json({ message: 'Faculty details updated.' });
  } catch (err) {
    next(err);
  }
}

export async function assignFacultySubject(req, res, next) {
  try {
    const facultyId = Number(req.params.id);
    const { subjectId, sectionId, academicYear = '2026-27', isPrimary = true } = req.body;
    if (!subjectId || !sectionId) {
      throw createHttpError(400, 'subjectId and sectionId are required.');
    }

    const [resInsert] = [
      await query(
        `INSERT INTO faculty_subjects (faculty_id, subject_id, section_id, academic_year, is_primary)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE is_primary = VALUES(is_primary)`,
        [facultyId, Number(subjectId), Number(sectionId), academicYear, isPrimary ? 1 : 0]
      ),
    ];

    await logAudit({
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: 'FACULTY_SUBJECT_ASSIGNED',
      entityType: 'faculty_subjects',
      entityId: resInsert.insertId || `${facultyId}-${subjectId}-${sectionId}`,
      newValues: { facultyId, subjectId, sectionId, academicYear },
      ipAddress: req.ip,
    });

    res.status(201).json({ message: 'Subject and section assigned to faculty.' });
  } catch (err) {
    next(err);
  }
}
