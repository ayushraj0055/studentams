import { query } from '../config/db.js';
import { createHttpError } from '../middleware/errorHandler.js';
import { logAudit } from '../services/auditService.js';

async function checkTimetableConflicts({
  excludeId = null,
  sectionId,
  facultyId,
  classroom,
  dayOfWeek,
  startTime,
  endTime,
}) {
  const overlapClause = '(start_time < ? AND end_time > ?)';
  const excludeClause = excludeId ? 'AND id != ?' : '';

  const baseParams = [dayOfWeek, endTime, startTime];
  if (excludeId) baseParams.push(excludeId);

  const [roomConflict] = await query(
    `SELECT id FROM timetable
     WHERE day_of_week = ? AND ${overlapClause} ${excludeClause} AND classroom = ?
     LIMIT 1`,
    [...baseParams, classroom]
  );
  if (roomConflict) {
    return `Classroom ${classroom} is already booked on ${dayOfWeek} during this time slot.`;
  }

  const [facultyConflict] = await query(
    `SELECT id FROM timetable
     WHERE day_of_week = ? AND ${overlapClause} ${excludeClause} AND faculty_id = ?
     LIMIT 1`,
    [...baseParams, facultyId]
  );
  if (facultyConflict) {
    return `Selected faculty already has another class scheduled on ${dayOfWeek} during this time slot.`;
  }

  const [sectionConflict] = await query(
    `SELECT id FROM timetable
     WHERE day_of_week = ? AND ${overlapClause} ${excludeClause} AND section_id = ?
     LIMIT 1`,
    [...baseParams, sectionId]
  );
  if (sectionConflict) {
    return `This class section already has a lecture scheduled on ${dayOfWeek} during this time slot.`;
  }

  return null;
}

export async function listTimetable(req, res, next) {
  try {
    const { sectionId, facultyId, departmentId } = req.query;
    const conditions = ['1=1'];
    const params = [];

    if (sectionId) {
      conditions.push('t.section_id = ?');
      params.push(Number(sectionId));
    }
    if (facultyId) {
      conditions.push('t.faculty_id = ?');
      params.push(Number(facultyId));
    }
    if (departmentId) {
      conditions.push('t.department_id = ?');
      params.push(Number(departmentId));
    }

    const entries = await query(
      `SELECT t.*, sub.code AS subject_code, sub.name AS subject_name, sub.subject_type,
              u.full_name AS faculty_name, d.code AS department_code,
              sem.name AS semester_name, sec.name AS section_name
       FROM timetable t
       JOIN subjects sub ON sub.id = t.subject_id
       JOIN faculty f ON f.id = t.faculty_id
       JOIN users u ON u.id = f.user_id
       JOIN departments d ON d.id = t.department_id
       JOIN semesters sem ON sem.id = t.semester_id
       JOIN sections sec ON sec.id = t.section_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY FIELD(t.day_of_week, 'MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'),
                t.start_time ASC`,
      params
    );

    res.json({ timetable: entries });
  } catch (err) {
    next(err);
  }
}

export async function createTimetableEntry(req, res, next) {
  try {
    const {
      departmentId,
      semesterId,
      sectionId,
      subjectId,
      facultyId,
      dayOfWeek,
      startTime,
      endTime,
      classroom,
      isPublished = true,
    } = req.body;

    if (!departmentId || !semesterId || !sectionId || !subjectId || !facultyId || !dayOfWeek || !startTime || !endTime || !classroom) {
      throw createHttpError(400, 'All timetable slot fields are required.');
    }
    if (startTime >= endTime) {
      throw createHttpError(400, 'endTime must be after startTime.');
    }

    const conflict = await checkTimetableConflicts({
      sectionId: Number(sectionId),
      facultyId: Number(facultyId),
      classroom: classroom.trim(),
      dayOfWeek: dayOfWeek.toUpperCase(),
      startTime,
      endTime,
    });
    if (conflict) {
      throw createHttpError(409, conflict);
    }

    const result = await query(
      `INSERT INTO timetable
        (department_id, semester_id, section_id, subject_id, faculty_id, day_of_week,
         start_time, end_time, classroom, is_published)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        Number(departmentId),
        Number(semesterId),
        Number(sectionId),
        Number(subjectId),
        Number(facultyId),
        dayOfWeek.toUpperCase(),
        startTime,
        endTime,
        classroom.trim(),
        isPublished ? 1 : 0,
      ]
    );

    await logAudit({
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: 'TIMETABLE_SLOT_CREATED',
      entityType: 'timetable',
      entityId: result.insertId,
      newValues: { dayOfWeek, startTime, endTime, classroom, subjectId, facultyId },
      ipAddress: req.ip,
    });

    res.status(201).json({ id: result.insertId, message: 'Timetable slot added.' });
  } catch (err) {
    next(err);
  }
}

export async function updateTimetableEntry(req, res, next) {
  try {
    const id = Number(req.params.id);
    const [existing] = await query('SELECT * FROM timetable WHERE id = ? LIMIT 1', [id]);
    if (!existing) throw createHttpError(404, 'Timetable entry not found.');

    const updated = {
      departmentId: Number(req.body.departmentId ?? existing.department_id),
      semesterId: Number(req.body.semesterId ?? existing.semester_id),
      sectionId: Number(req.body.sectionId ?? existing.section_id),
      subjectId: Number(req.body.subjectId ?? existing.subject_id),
      facultyId: Number(req.body.facultyId ?? existing.faculty_id),
      dayOfWeek: (req.body.dayOfWeek ?? existing.day_of_week).toUpperCase(),
      startTime: req.body.startTime ?? existing.start_time,
      endTime: req.body.endTime ?? existing.end_time,
      classroom: (req.body.classroom ?? existing.classroom).trim(),
      isPublished: req.body.isPublished ?? Boolean(existing.is_published),
    };

    if (updated.startTime >= updated.endTime) {
      throw createHttpError(400, 'endTime must be after startTime.');
    }

    const conflict = await checkTimetableConflicts({ excludeId: id, ...updated });
    if (conflict) {
      throw createHttpError(409, conflict);
    }

    await query(
      `UPDATE timetable
       SET department_id = ?, semester_id = ?, section_id = ?, subject_id = ?, faculty_id = ?,
           day_of_week = ?, start_time = ?, end_time = ?, classroom = ?, is_published = ?
       WHERE id = ?`,
      [
        updated.departmentId,
        updated.semesterId,
        updated.sectionId,
        updated.subjectId,
        updated.facultyId,
        updated.dayOfWeek,
        updated.startTime,
        updated.endTime,
        updated.classroom,
        updated.isPublished ? 1 : 0,
        id,
      ]
    );

    res.json({ message: 'Timetable updated.' });
  } catch (err) {
    next(err);
  }
}

export async function getStudentTimetable(req, res, next) {
  try {
    const studentId = Number(req.params.id);
    if (req.user.role === 'STUDENT' && req.user.studentId !== studentId) {
      throw createHttpError(403, 'You can only view your own timetable.');
    }
    const [student] = await query('SELECT section_id FROM students WHERE id = ? LIMIT 1', [studentId]);
    if (!student) throw createHttpError(404, 'Student not found.');

    const timetable = await query(
      `SELECT t.*, sub.code AS subject_code, sub.name AS subject_name, sub.subject_type,
              u.full_name AS faculty_name, f.office_room
       FROM timetable t
       JOIN subjects sub ON sub.id = t.subject_id
       JOIN faculty f ON f.id = t.faculty_id
       JOIN users u ON u.id = f.user_id
       WHERE t.section_id = ? AND t.is_published = 1
       ORDER BY FIELD(t.day_of_week, 'MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'),
                t.start_time ASC`,
      [student.section_id]
    );

    res.json({ timetable });
  } catch (err) {
    next(err);
  }
}

export async function getFacultyTimetable(req, res, next) {
  try {
    const facultyId = Number(req.params.id);
    const timetable = await query(
      `SELECT t.*, sub.code AS subject_code, sub.name AS subject_name, sub.subject_type,
              d.code AS department_code, sem.name AS semester_name, sec.name AS section_name
       FROM timetable t
       JOIN subjects sub ON sub.id = t.subject_id
       JOIN departments d ON d.id = t.department_id
       JOIN semesters sem ON sem.id = t.semester_id
       JOIN sections sec ON sec.id = t.section_id
       WHERE t.faculty_id = ?
       ORDER BY FIELD(t.day_of_week, 'MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'),
                t.start_time ASC`,
      [facultyId]
    );
    res.json({ timetable });
  } catch (err) {
    next(err);
  }
}
