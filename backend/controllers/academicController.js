import { query } from '../config/db.js';
import { createHttpError } from '../middleware/errorHandler.js';
import { logAudit } from '../services/auditService.js';

export async function getAcademicCatalog(_req, res, next) {
  try {
    const [departments, courses, semesters, sections, subjects, campusLocations] = await Promise.all([
      query('SELECT * FROM departments ORDER BY name ASC'),
      query(
        `SELECT c.*, d.name AS department_name, d.code AS department_code
         FROM courses c JOIN departments d ON d.id = c.department_id ORDER BY c.name ASC`
      ),
      query(
        `SELECT sem.*, c.name AS course_name, c.code AS course_code, c.department_id
         FROM semesters sem JOIN courses c ON c.id = sem.course_id
         ORDER BY sem.academic_year DESC, sem.semester_number ASC`
      ),
      query(
        `SELECT sec.*, sem.name AS semester_name, sem.semester_number, sem.course_id, c.department_id
         FROM sections sec
         JOIN semesters sem ON sem.id = sec.semester_id
         JOIN courses c ON c.id = sem.course_id
         ORDER BY sem.semester_number ASC, sec.name ASC`
      ),
      query(
        `SELECT sub.*, d.code AS department_code, d.name AS department_name,
                c.name AS course_name, sem.name AS semester_name
         FROM subjects sub
         JOIN departments d ON d.id = sub.department_id
         JOIN courses c ON c.id = sub.course_id
         JOIN semesters sem ON sem.id = sub.semester_id
         ORDER BY sub.code ASC`
      ),
      query('SELECT * FROM campus_locations ORDER BY is_primary DESC, name ASC'),
    ]);

    res.json({ departments, courses, semesters, sections, subjects, campusLocations });
  } catch (err) {
    next(err);
  }
}

export async function createDepartment(req, res, next) {
  try {
    const { code, name, hodName = null, description = null } = req.body;
    if (!code || !name) throw createHttpError(400, 'code and name are required.');
    const result = await query(
      'INSERT INTO departments (code, name, hod_name, description) VALUES (?, ?, ?, ?)',
      [code.trim().toUpperCase(), name.trim(), hodName, description]
    );
    await logAudit({
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: 'DEPARTMENT_CREATED',
      entityType: 'departments',
      entityId: result.insertId,
      newValues: { code, name },
      ipAddress: req.ip,
    });
    res.status(201).json({ id: result.insertId, message: 'Department created.' });
  } catch (err) {
    next(err);
  }
}

export async function createCourse(req, res, next) {
  try {
    const { departmentId, code, name, degreeType = 'B.Tech', durationSemesters = 8 } = req.body;
    if (!departmentId || !code || !name) {
      throw createHttpError(400, 'departmentId, code, and name are required.');
    }
    const result = await query(
      `INSERT INTO courses (department_id, code, name, degree_type, duration_semesters)
       VALUES (?, ?, ?, ?, ?)`,
      [Number(departmentId), code.trim().toUpperCase(), name.trim(), degreeType, Number(durationSemesters)]
    );
    res.status(201).json({ id: result.insertId, message: 'Course created.' });
  } catch (err) {
    next(err);
  }
}

export async function createSemester(req, res, next) {
  try {
    const {
      courseId,
      semesterNumber,
      name,
      academicYear,
      startDate = null,
      endDate = null,
      isCurrent = true,
    } = req.body;
    if (!courseId || !semesterNumber || !name || !academicYear) {
      throw createHttpError(400, 'courseId, semesterNumber, name, and academicYear are required.');
    }
    const result = await query(
      `INSERT INTO semesters (course_id, semester_number, name, academic_year, start_date, end_date, is_current)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [Number(courseId), Number(semesterNumber), name.trim(), academicYear.trim(), startDate, endDate, isCurrent ? 1 : 0]
    );
    res.status(201).json({ id: result.insertId, message: 'Semester created.' });
  } catch (err) {
    next(err);
  }
}

export async function createSection(req, res, next) {
  try {
    const { semesterId, name, capacity = 60, roomNumber = null } = req.body;
    if (!semesterId || !name) throw createHttpError(400, 'semesterId and name are required.');
    const result = await query(
      'INSERT INTO sections (semester_id, name, capacity, room_number) VALUES (?, ?, ?, ?)',
      [Number(semesterId), name.trim(), Number(capacity), roomNumber]
    );
    res.status(201).json({ id: result.insertId, message: 'Section created.' });
  } catch (err) {
    next(err);
  }
}

export async function createSubject(req, res, next) {
  try {
    const {
      departmentId,
      courseId,
      semesterId,
      code,
      name,
      credits = 4,
      subjectType = 'THEORY',
      maxInternalMarks = 40,
      maxExternalMarks = 60,
      passingMarks = 40,
    } = req.body;
    if (!departmentId || !courseId || !semesterId || !code || !name) {
      throw createHttpError(400, 'departmentId, courseId, semesterId, code, and name are required.');
    }
    const result = await query(
      `INSERT INTO subjects
        (department_id, course_id, semester_id, code, name, credits, subject_type,
         max_internal_marks, max_external_marks, passing_marks)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        Number(departmentId),
        Number(courseId),
        Number(semesterId),
        code.trim().toUpperCase(),
        name.trim(),
        Number(credits),
        subjectType,
        Number(maxInternalMarks),
        Number(maxExternalMarks),
        Number(passingMarks),
      ]
    );
    res.status(201).json({ id: result.insertId, message: 'Subject created.' });
  } catch (err) {
    next(err);
  }
}

export async function updateCampusLocation(req, res, next) {
  try {
    const { id, name, code = 'CAMPUS-MAIN', latitude, longitude, radiusMeters = 100, address = '' } = req.body;
    const lat = Number(latitude);
    const lon = Number(longitude);
    const radius = Number(radiusMeters);

    if (!name || !Number.isFinite(lat) || !Number.isFinite(lon) || radius < 10) {
      throw createHttpError(400, 'Valid campus name, latitude, longitude, and radiusMeters (>=10) are required.');
    }

    if (id) {
      await query(
        `UPDATE campus_locations SET name = ?, latitude = ?, longitude = ?, radius_meters = ?, address = ? WHERE id = ?`,
        [name.trim(), lat, lon, radius, address, Number(id)]
      );
      await logAudit({
        actorUserId: req.user.id,
        actorRole: req.user.role,
        action: 'CAMPUS_GEOFENCE_UPDATED',
        entityType: 'campus_locations',
        entityId: id,
        newValues: { name, latitude: lat, longitude: lon, radiusMeters: radius },
        ipAddress: req.ip,
      });
      return res.json({ message: 'Campus geofence configuration updated.' });
    }

    const result = await query(
      `INSERT INTO campus_locations (name, code, latitude, longitude, radius_meters, address, is_primary, is_active)
       VALUES (?, ?, ?, ?, ?, ?, 0, 1)`,
      [name.trim(), code.trim().toUpperCase(), lat, lon, radius, address]
    );
    res.status(201).json({ id: result.insertId, message: 'Campus location created.' });
  } catch (err) {
    next(err);
  }
}

export async function listAuditLogs(_req, res, next) {
  try {
    const logs = await query(
      `SELECT al.*, u.full_name AS actor_name, u.email AS actor_email
       FROM audit_logs al
       LEFT JOIN users u ON u.id = al.actor_user_id
       ORDER BY al.created_at DESC
       LIMIT 200`
    );
    res.json({ logs });
  } catch (err) {
    next(err);
  }
}
