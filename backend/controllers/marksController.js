import { query } from '../config/db.js';
import { createHttpError } from '../middleware/errorHandler.js';
import { computeMarkOutcome, DEFAULT_GRADING_RULES } from '../utils/grading.js';
import { logAudit, notifyUsers } from '../services/auditService.js';

export async function listExaminations(_req, res, next) {
  try {
    const examinations = await query(
      `SELECT e.*, d.code AS department_code, d.name AS department_name,
              sem.name AS semester_name
       FROM examinations e
       JOIN departments d ON d.id = e.department_id
       JOIN semesters sem ON sem.id = e.semester_id
       ORDER BY e.exam_date DESC, e.id DESC`
    );
    res.json({ examinations });
  } catch (err) {
    next(err);
  }
}

export async function createExamination(req, res, next) {
  try {
    const {
      name,
      examType = 'FINAL',
      departmentId,
      semesterId,
      academicYear = '2026-27',
      examDate = null,
      maxInternalMarks = 40,
      maxExternalMarks = 60,
      passingMarks = 40,
      gradingRules = DEFAULT_GRADING_RULES,
    } = req.body;

    if (!name || !departmentId || !semesterId) {
      throw createHttpError(400, 'name, departmentId, and semesterId are required.');
    }

    const result = await query(
      `INSERT INTO examinations
        (name, exam_type, department_id, semester_id, academic_year, exam_date,
         max_internal_marks, max_external_marks, passing_marks, status, grading_rules_json, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'MARKS_OPEN', ?, ?)`,
      [
        name.trim(),
        examType,
        Number(departmentId),
        Number(semesterId),
        academicYear,
        examDate,
        Number(maxInternalMarks),
        Number(maxExternalMarks),
        Number(passingMarks),
        JSON.stringify(gradingRules),
        req.user.id,
      ]
    );

    await logAudit({
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: 'EXAMINATION_CREATED',
      entityType: 'examinations',
      entityId: result.insertId,
      newValues: { name, examType, departmentId, semesterId },
      ipAddress: req.ip,
    });

    res.status(201).json({ id: result.insertId, message: 'Examination created.' });
  } catch (err) {
    next(err);
  }
}

export async function listMarks(req, res, next) {
  try {
    const { examinationId, subjectId, studentId } = req.query;
    const conditions = ['1=1'];
    const params = [];

    if (examinationId) {
      conditions.push('m.examination_id = ?');
      params.push(Number(examinationId));
    }
    if (subjectId) {
      conditions.push('m.subject_id = ?');
      params.push(Number(subjectId));
    }
    if (studentId) {
      conditions.push('m.student_id = ?');
      params.push(Number(studentId));
    }
    if (req.user.role === 'FACULTY' && req.user.facultyId) {
      conditions.push('m.faculty_id = ?');
      params.push(req.user.facultyId);
    }

    const marks = await query(
      `SELECT m.*, st.roll_number, u.full_name AS student_name,
              sub.code AS subject_code, sub.name AS subject_name,
              e.name AS examination_name, e.exam_type, e.status AS exam_status
       FROM marks m
       JOIN students st ON st.id = m.student_id
       JOIN users u ON u.id = st.user_id
       JOIN subjects sub ON sub.id = m.subject_id
       JOIN examinations e ON e.id = m.examination_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY e.id DESC, st.roll_number ASC, sub.code ASC`,
      params
    );

    res.json({ marks });
  } catch (err) {
    next(err);
  }
}

export async function upsertMarks(req, res, next) {
  try {
    const entries = Array.isArray(req.body.entries) ? req.body.entries : [req.body];
    const submitForApproval = Boolean(req.body.submitForApproval);

    if (!entries.length) {
      throw createHttpError(400, 'At least one mark entry is required.');
    }

    const saved = [];
    for (const item of entries) {
      const { examinationId, studentId, subjectId, internalMarks = 0, externalMarks = 0, isAbsent = false, remarks = null } = item;
      if (!examinationId || !studentId || !subjectId) {
        throw createHttpError(400, 'examinationId, studentId, and subjectId are required.');
      }

      const [exam] = await query('SELECT * FROM examinations WHERE id = ? LIMIT 1', [Number(examinationId)]);
      const [subject] = await query('SELECT * FROM subjects WHERE id = ? LIMIT 1', [Number(subjectId)]);
      if (!exam || !subject) {
        throw createHttpError(404, 'Examination or subject not found.');
      }

      // Faculty scope & lock check
      let facultyId = req.user.facultyId || Number(item.facultyId || 1);
      if (req.user.role === 'FACULTY') {
        const assigned = await query(
          `SELECT fs.id FROM faculty_subjects fs
           JOIN students st ON st.section_id = fs.section_id
           WHERE fs.faculty_id = ? AND fs.subject_id = ? AND st.id = ?
           LIMIT 1`,
          [req.user.facultyId, Number(subjectId), Number(studentId)]
        );
        if (!assigned.length) {
          throw createHttpError(403, 'You can only enter marks for students in your assigned subject/section.');
        }
        if (exam.status === 'PUBLISHED') {
          throw createHttpError(403, 'Published examination marks cannot be modified by faculty.');
        }
      }

      const gradingRules = exam.grading_rules_json
        ? typeof exam.grading_rules_json === 'string'
          ? JSON.parse(exam.grading_rules_json)
          : exam.grading_rules_json
        : DEFAULT_GRADING_RULES;

      const outcome = computeMarkOutcome({
        internalMarks,
        externalMarks,
        maxInternalMarks: exam.max_internal_marks || subject.max_internal_marks,
        maxExternalMarks: exam.max_external_marks || subject.max_external_marks,
        passingMarks: exam.passing_marks || subject.passing_marks,
        isAbsent,
        gradingRules,
      });

      const approvalStatus = submitForApproval ? 'SUBMITTED' : 'DRAFT';

      const result = await query(
        `INSERT INTO marks
          (examination_id, student_id, subject_id, faculty_id, internal_marks, external_marks,
           total_marks, max_marks, percentage, grade, result_status, approval_status, remarks, entered_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           internal_marks = VALUES(internal_marks),
           external_marks = VALUES(external_marks),
           total_marks = VALUES(total_marks),
           max_marks = VALUES(max_marks),
           percentage = VALUES(percentage),
           grade = VALUES(grade),
           result_status = VALUES(result_status),
           approval_status = IF(approval_status = 'PUBLISHED', 'PUBLISHED', VALUES(approval_status)),
           remarks = VALUES(remarks),
           entered_by = VALUES(entered_by)`,
        [
          Number(examinationId),
          Number(studentId),
          Number(subjectId),
          facultyId,
          outcome.internalMarks,
          outcome.externalMarks,
          outcome.totalMarks,
          outcome.maxMarks,
          outcome.percentage,
          outcome.grade,
          outcome.resultStatus,
          approvalStatus,
          remarks,
          req.user.id,
        ]
      );

      saved.push({ id: result.insertId, studentId, subjectId, ...outcome, approvalStatus });
    }

    await logAudit({
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: submitForApproval ? 'MARKS_SUBMITTED_FOR_APPROVAL' : 'MARKS_SAVED',
      entityType: 'marks',
      newValues: { count: saved.length, submitForApproval },
      ipAddress: req.ip,
    });

    res.status(201).json({ saved, message: submitForApproval ? 'Marks submitted for admin approval.' : 'Marks saved.' });
  } catch (err) {
    next(err);
  }
}

export async function updateMarkById(req, res, next) {
  try {
    const markId = Number(req.params.id);
    const [existing] = await query(
      `SELECT m.*, e.max_internal_marks, e.max_external_marks, e.passing_marks, e.grading_rules_json, e.status AS exam_status
       FROM marks m JOIN examinations e ON e.id = m.examination_id
       WHERE m.id = ? LIMIT 1`,
      [markId]
    );
    if (!existing) throw createHttpError(404, 'Mark record not found.');

    if (req.user.role === 'FACULTY' && existing.approval_status === 'PUBLISHED') {
      throw createHttpError(403, 'Published marks can only be corrected by an administrator.');
    }

    const internalMarks = req.body.internalMarks ?? existing.internal_marks;
    const externalMarks = req.body.externalMarks ?? existing.external_marks;
    const isAbsent = req.body.isAbsent ?? false;
    const reason = req.body.reason || 'Marks updated';

    const gradingRules = existing.grading_rules_json
      ? typeof existing.grading_rules_json === 'string'
        ? JSON.parse(existing.grading_rules_json)
        : existing.grading_rules_json
      : DEFAULT_GRADING_RULES;

    const outcome = computeMarkOutcome({
      internalMarks,
      externalMarks,
      maxInternalMarks: existing.max_internal_marks,
      maxExternalMarks: existing.max_external_marks,
      passingMarks: existing.passing_marks,
      isAbsent,
      gradingRules,
    });

    await query(
      `UPDATE marks
       SET internal_marks = ?, external_marks = ?, total_marks = ?, max_marks = ?,
           percentage = ?, grade = ?, result_status = ?, remarks = ?
       WHERE id = ?`,
      [
        outcome.internalMarks,
        outcome.externalMarks,
        outcome.totalMarks,
        outcome.maxMarks,
        outcome.percentage,
        outcome.grade,
        outcome.resultStatus,
        req.body.remarks ?? existing.remarks,
        markId,
      ]
    );

    await logAudit({
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: 'MARKS_EDITED',
      entityType: 'marks',
      entityId: markId,
      oldValues: {
        internal_marks: existing.internal_marks,
        external_marks: existing.external_marks,
        total_marks: existing.total_marks,
        grade: existing.grade,
      },
      newValues: outcome,
      reason,
      ipAddress: req.ip,
    });

    res.json({ message: 'Mark updated with audit log.', outcome });
  } catch (err) {
    next(err);
  }
}

export async function publishExaminationResults(req, res, next) {
  try {
    const { examinationId } = req.body;
    if (!examinationId) throw createHttpError(400, 'examinationId is required.');

    const [exam] = await query('SELECT * FROM examinations WHERE id = ? LIMIT 1', [Number(examinationId)]);
    if (!exam) throw createHttpError(404, 'Examination not found.');

    await query(
      `UPDATE examinations SET status = 'PUBLISHED', published_at = NOW() WHERE id = ?`,
      [exam.id]
    );
    await query(
      `UPDATE marks SET approval_status = 'PUBLISHED', approved_by = ? WHERE examination_id = ?`,
      [req.user.id, exam.id]
    );

    const students = await query(
      `SELECT DISTINCT st.user_id FROM marks m
       JOIN students st ON st.id = m.student_id
       WHERE m.examination_id = ?`,
      [exam.id]
    );

    await notifyUsers({
      userIds: students.map((s) => s.user_id),
      title: `${exam.name} Results Published`,
      message: `Examination results for ${exam.name} have been published. View your mark sheet in Marks & Results.`,
      category: 'MARKS',
      referenceType: 'examinations',
      referenceId: exam.id,
    });

    await logAudit({
      actorUserId: req.user.id,
      actorRole: 'ADMIN',
      action: 'EXAM_RESULTS_PUBLISHED',
      entityType: 'examinations',
      entityId: exam.id,
      ipAddress: req.ip,
    });

    res.json({ message: `Results published for ${exam.name}.` });
  } catch (err) {
    next(err);
  }
}

export async function getStudentMarks(req, res, next) {
  try {
    const requestedStudentId = Number(req.params.id);
    if (req.user.role === 'STUDENT' && req.user.studentId !== requestedStudentId) {
      throw createHttpError(403, 'You can only view your own marks.');
    }

    // Students only see PUBLISHED marks
    const statusFilter = req.user.role === 'STUDENT' ? "AND m.approval_status = 'PUBLISHED'" : '';

    const marks = await query(
      `SELECT m.*, sub.code AS subject_code, sub.name AS subject_name, sub.credits,
              e.name AS examination_name, e.exam_type, e.exam_date, e.academic_year,
              e.max_internal_marks, e.max_external_marks, e.passing_marks
       FROM marks m
       JOIN subjects sub ON sub.id = m.subject_id
       JOIN examinations e ON e.id = m.examination_id
       WHERE m.student_id = ? ${statusFilter}
       ORDER BY e.exam_date DESC, sub.code ASC`,
      [requestedStudentId]
    );

    res.json({ marks });
  } catch (err) {
    next(err);
  }
}
