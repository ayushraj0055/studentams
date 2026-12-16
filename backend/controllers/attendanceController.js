import crypto from 'node:crypto';
import { query, withTransaction } from '../config/db.js';
import { createHttpError } from '../middleware/errorHandler.js';
import { calculateDistanceMeters, validateGpsPayload } from '../utils/geo.js';
import { logAudit, notifyUsers } from '../services/auditService.js';

export async function createAttendanceSession(req, res, next) {
  try {
    const {
      departmentId,
      semesterId,
      sectionId,
      subjectId,
      campusLocationId = 1,
      sessionDate,
      startTime,
      durationMinutes = 15,
      notes = null,
    } = req.body;

    if (!departmentId || !semesterId || !sectionId || !subjectId || !sessionDate || !startTime) {
      throw createHttpError(
        400,
        'departmentId, semesterId, sectionId, subjectId, sessionDate, and startTime are required.'
      );
    }

    let facultyId = req.body.facultyId ? Number(req.body.facultyId) : req.user.facultyId;
    if (!facultyId) {
      throw createHttpError(400, 'facultyId is required to start an attendance session.');
    }

    // Security: Faculty can only start sessions for classes assigned to them
    if (req.user.role === 'FACULTY') {
      facultyId = req.user.facultyId;
      const assigned = await query(
        `SELECT id FROM faculty_subjects
         WHERE faculty_id = ? AND subject_id = ? AND section_id = ?
         LIMIT 1`,
        [facultyId, Number(subjectId), Number(sectionId)]
      );
      if (!assigned.length) {
        throw createHttpError(403, 'You are not assigned to teach this subject and section.');
      }
    }

    const sessionCode = `SES-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const duration = Math.max(5, Math.min(180, Number(durationMinutes)));

    const result = await query(
      `INSERT INTO attendance_sessions
        (session_code, department_id, semester_id, section_id, subject_id, faculty_id,
         campus_location_id, session_date, start_time, duration_minutes, expires_at, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE), 'ACTIVE', ?)`,
      [
        sessionCode,
        Number(departmentId),
        Number(semesterId),
        Number(sectionId),
        Number(subjectId),
        facultyId,
        Number(campusLocationId),
        sessionDate,
        startTime,
        duration,
        duration,
        notes,
      ]
    );

    await logAudit({
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: 'ATTENDANCE_SESSION_STARTED',
      entityType: 'attendance_sessions',
      entityId: result.insertId,
      newValues: { sessionCode, subjectId, sectionId, duration },
      ipAddress: req.ip,
    });

    res.status(201).json({
      id: result.insertId,
      sessionCode,
      message: 'GPS attendance session started.',
    });
  } catch (err) {
    next(err);
  }
}

export async function listActiveSessions(req, res, next) {
  try {
    // Auto-close expired active sessions
    await query(
      `UPDATE attendance_sessions SET status = 'CLOSED'
       WHERE status = 'ACTIVE' AND expires_at < NOW()`
    );

    const conditions = ['1=1'];
    const params = [];

    if (req.user.role === 'STUDENT') {
      conditions.push("s.status = 'ACTIVE'");
      conditions.push('s.department_id = ? AND s.semester_id = ? AND s.section_id = ?');
      params.push(req.user.departmentId, req.user.semesterId, req.user.sectionId);
    } else if (req.user.role === 'FACULTY' && req.user.facultyId) {
      conditions.push('s.faculty_id = ?');
      params.push(req.user.facultyId);
    }

    const sessions = await query(
      `SELECT s.*, sub.code AS subject_code, sub.name AS subject_name,
              d.code AS department_code, d.name AS department_name,
              sem.name AS semester_name, sec.name AS section_name,
              u.full_name AS faculty_name,
              cl.name AS campus_name, cl.latitude AS campus_latitude,
              cl.longitude AS campus_longitude, cl.radius_meters
       FROM attendance_sessions s
       JOIN subjects sub ON sub.id = s.subject_id
       JOIN departments d ON d.id = s.department_id
       JOIN semesters sem ON sem.id = s.semester_id
       JOIN sections sec ON sec.id = s.section_id
       JOIN faculty f ON f.id = s.faculty_id
       JOIN users u ON u.id = f.user_id
       JOIN campus_locations cl ON cl.id = s.campus_location_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY s.status = 'ACTIVE' DESC, s.created_at DESC
       LIMIT 50`,
      params
    );

    // For students, include whether they already marked each session
    if (req.user.role === 'STUDENT' && req.user.studentId && sessions.length > 0) {
      const markedRows = await query(
        'SELECT session_id, attendance_status, distance_meters, location_status, check_in_time FROM attendance_records WHERE student_id = ?',
        [req.user.studentId]
      );
      const markedMap = new Map(markedRows.map((r) => [r.session_id, r]));
      for (const s of sessions) {
        s.myRecord = markedMap.get(s.id) || null;
      }
    }

    res.json({ sessions });
  } catch (err) {
    next(err);
  }
}

export async function closeAttendanceSession(req, res, next) {
  try {
    const sessionId = Number(req.params.id);
    const [session] = await query('SELECT * FROM attendance_sessions WHERE id = ? LIMIT 1', [sessionId]);
    if (!session) throw createHttpError(404, 'Attendance session not found.');

    if (req.user.role === 'FACULTY' && session.faculty_id !== req.user.facultyId) {
      throw createHttpError(403, 'You can only close your own attendance sessions.');
    }

    await query("UPDATE attendance_sessions SET status = 'CLOSED' WHERE id = ?", [sessionId]);

    // Optionally mark unmarked students in this section as ABSENT
    if (req.body?.markRemainingAbsent) {
      const unmarkedStudents = await query(
        `SELECT st.id, st.user_id FROM students st
         WHERE st.department_id = ? AND st.semester_id = ? AND st.section_id = ? AND st.status = 'ACTIVE'
           AND st.id NOT IN (SELECT student_id FROM attendance_records WHERE session_id = ?)`,
        [session.department_id, session.semester_id, session.section_id, sessionId]
      );

      for (const st of unmarkedStudents) {
        await query(
          `INSERT INTO attendance_records
            (session_id, student_id, subject_id, faculty_id, attendance_date, location_status, attendance_status, remarks, marked_by_user_id)
           VALUES (?, ?, ?, ?, ?, 'MANUAL', 'ABSENT', 'Auto-marked absent when session closed', ?)`,
          [sessionId, st.id, session.subject_id, session.faculty_id, session.session_date, req.user.id]
        );
      }
    }

    await logAudit({
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: 'ATTENDANCE_SESSION_CLOSED',
      entityType: 'attendance_sessions',
      entityId: sessionId,
      ipAddress: req.ip,
    });

    res.json({ message: 'Attendance session closed.' });
  } catch (err) {
    next(err);
  }
}

/**
 * Student GPS Attendance Check-in
 * - Strictly derives student identity from JWT (req.user.studentId)
 * - Validates GPS coordinates & anti-spoofing rules on backend
 * - Computes Haversine distance against campus_locations
 * - Prevents duplicate submissions
 */
export async function markStudentAttendance(req, res, next) {
  try {
    if (req.user.role !== 'STUDENT' || !req.user.studentId) {
      throw createHttpError(403, 'Only authenticated students can submit GPS check-in attendance.');
    }

    const { sessionId, latitude, longitude, accuracyMeters = null, isMocked = false, deviceFingerprint = null } =
      req.body;

    if (!sessionId) {
      throw createHttpError(400, 'sessionId is required.');
    }

    const [session] = await query(
      `SELECT s.*, cl.latitude AS campus_latitude, cl.longitude AS campus_longitude,
              cl.radius_meters, cl.name AS campus_name
       FROM attendance_sessions s
       JOIN campus_locations cl ON cl.id = s.campus_location_id
       WHERE s.id = ?
       LIMIT 1`,
      [Number(sessionId)]
    );

    if (!session) {
      throw createHttpError(404, 'Attendance session not found.');
    }

    if (session.status !== 'ACTIVE' || new Date(session.expires_at).getTime() < Date.now()) {
      await query("UPDATE attendance_sessions SET status = 'CLOSED' WHERE id = ?", [session.id]);
      throw createHttpError(400, 'This attendance session has expired or been closed.');
    }

    // Ensure student belongs to session's class cohort
    if (
      req.user.departmentId !== session.department_id ||
      req.user.semesterId !== session.semester_id ||
      req.user.sectionId !== session.section_id
    ) {
      throw createHttpError(403, 'You are not enrolled in this class section.');
    }

    // Prevent duplicate attendance for same session
    const [existing] = await query(
      'SELECT id FROM attendance_records WHERE session_id = ? AND student_id = ? LIMIT 1',
      [session.id, req.user.studentId]
    );
    if (existing) {
      throw createHttpError(409, 'Attendance has already been recorded for this session.');
    }

    // Check previous GPS attempt for velocity-spoof detection
    const recentAudits = await query(
      `SELECT new_values_json, created_at FROM audit_logs
       WHERE actor_user_id = ? AND entity_type = 'attendance_gps_attempt'
       ORDER BY created_at DESC LIMIT 1`,
      [req.user.id]
    );
    let previousAttempt = null;
    if (recentAudits[0]?.new_values_json) {
      const parsed =
        typeof recentAudits[0].new_values_json === 'string'
          ? JSON.parse(recentAudits[0].new_values_json)
          : recentAudits[0].new_values_json;
      previousAttempt = { ...parsed, createdAt: recentAudits[0].created_at };
    }

    const gpsCheck = validateGpsPayload({
      latitude,
      longitude,
      accuracyMeters,
      isMocked,
      previousAttempt,
    });

    const lat = Number(latitude);
    const lon = Number(longitude);
    const distanceMeters =
      Number.isFinite(lat) && Number.isFinite(lon)
        ? calculateDistanceMeters(lat, lon, Number(session.campus_latitude), Number(session.campus_longitude))
        : null;

    if (!gpsCheck.valid) {
      await logAudit({
        actorUserId: req.user.id,
        actorRole: 'STUDENT',
        action: gpsCheck.spoofSuspected ? 'ATTENDANCE_SPOOF_REJECTED' : 'ATTENDANCE_GPS_INVALID',
        entityType: 'attendance_gps_attempt',
        entityId: session.id,
        newValues: {
          sessionId: session.id,
          studentId: req.user.studentId,
          rollNumber: req.user.rollNumber,
          latitude: lat,
          longitude: lon,
          accuracyMeters,
          distanceMeters,
          locationStatus: gpsCheck.spoofSuspected ? 'SPOOF_SUSPECTED' : 'OUT_OF_RANGE',
        },
        reason: gpsCheck.reason,
        ipAddress: req.ip,
      });
      throw createHttpError(403, gpsCheck.reason);
    }

    if (distanceMeters > Number(session.radius_meters)) {
      await logAudit({
        actorUserId: req.user.id,
        actorRole: 'STUDENT',
        action: 'ATTENDANCE_LOCATION_REJECTED',
        entityType: 'attendance_gps_attempt',
        entityId: session.id,
        newValues: {
          sessionId: session.id,
          studentId: req.user.studentId,
          rollNumber: req.user.rollNumber,
          latitude: lat,
          longitude: lon,
          accuracyMeters,
          distanceMeters,
          allowedRadius: session.radius_meters,
          locationStatus: 'OUT_OF_RANGE',
        },
        reason: `Outside permitted campus radius (${distanceMeters}m > ${session.radius_meters}m)`,
        ipAddress: req.ip,
      });

      return res.status(403).json({
        verified: false,
        distanceMeters,
        allowedRadiusMeters: session.radius_meters,
        locationStatus: 'OUT_OF_RANGE',
        error: `You are outside the permitted attendance location. Distance from ${session.campus_name}: ${distanceMeters}m (Allowed: ${session.radius_meters}m).`,
      });
    }

    // Determine PRESENT vs LATE (10-minute grace period from session creation)
    const elapsedMinutes = (Date.now() - new Date(session.created_at).getTime()) / 60000;
    const attendanceStatus = elapsedMinutes > 10 ? 'LATE' : 'PRESENT';

    const insertRes = await query(
      `INSERT INTO attendance_records
        (session_id, student_id, subject_id, faculty_id, attendance_date, check_in_time,
         latitude, longitude, accuracy_meters, distance_meters, location_status,
         attendance_status, device_fingerprint, ip_address, remarks, marked_by_user_id)
       VALUES (?, ?, ?, ?, ?, NOW(), ?, ?, ?, ?, 'VERIFIED', ?, ?, ?, ?, ?)`,
      [
        session.id,
        req.user.studentId,
        session.subject_id,
        session.faculty_id,
        session.session_date,
        lat,
        lon,
        accuracyMeters !== null ? Number(accuracyMeters) : null,
        distanceMeters,
        attendanceStatus,
        deviceFingerprint,
        req.ip,
        'You are inside the permitted campus area. GPS verified.',
        req.user.id,
      ]
    );

    await logAudit({
      actorUserId: req.user.id,
      actorRole: 'STUDENT',
      action: 'ATTENDANCE_GPS_VERIFIED',
      entityType: 'attendance_gps_attempt',
      entityId: session.id,
      newValues: {
        recordId: insertRes.insertId,
        sessionId: session.id,
        studentId: req.user.studentId,
        latitude: lat,
        longitude: lon,
        distanceMeters,
        attendanceStatus,
      },
      ipAddress: req.ip,
    });

    res.status(201).json({
      verified: true,
      recordId: insertRes.insertId,
      attendanceStatus,
      locationStatus: 'VERIFIED',
      distanceMeters,
      allowedRadiusMeters: session.radius_meters,
      message: 'You are inside the permitted campus area. Attendance marked successfully.',
    });
  } catch (err) {
    next(err);
  }
}

export async function getStudentAttendance(req, res, next) {
  try {
    const requestedStudentId = Number(req.params.id);
    if (req.user.role === 'STUDENT' && req.user.studentId !== requestedStudentId) {
      throw createHttpError(403, 'You can only view your own attendance records.');
    }

    const records = await query(
      `SELECT ar.*, sub.code AS subject_code, sub.name AS subject_name,
              u.full_name AS faculty_name, ses.session_code, ses.start_time
       FROM attendance_records ar
       JOIN subjects sub ON sub.id = ar.subject_id
       JOIN faculty f ON f.id = ar.faculty_id
       JOIN users u ON u.id = f.user_id
       JOIN attendance_sessions ses ON ses.id = ar.session_id
       WHERE ar.student_id = ?
       ORDER BY ar.attendance_date DESC, ar.created_at DESC`,
      [requestedStudentId]
    );

    // Subject-wise summary
    const subjectMap = new Map();
    for (const r of records) {
      if (!subjectMap.has(r.subject_id)) {
        subjectMap.set(r.subject_id, {
          subjectId: r.subject_id,
          subjectCode: r.subject_code,
          subjectName: r.subject_name,
          totalClasses: 0,
          presentCount: 0,
          lateCount: 0,
          excusedCount: 0,
          absentCount: 0,
        });
      }
      const entry = subjectMap.get(r.subject_id);
      entry.totalClasses += 1;
      if (r.attendance_status === 'PRESENT') entry.presentCount += 1;
      else if (r.attendance_status === 'LATE') entry.lateCount += 1;
      else if (r.attendance_status === 'EXCUSED') entry.excusedCount += 1;
      else entry.absentCount += 1;
    }

    const subjectSummary = [...subjectMap.values()].map((s) => {
      const attended = s.presentCount + s.lateCount + s.excusedCount;
      const percentage = s.totalClasses > 0 ? Math.round((attended / s.totalClasses) * 1000) / 10 : 100;
      return { ...s, attendedClasses: attended, percentage };
    });

    const totalConducted = records.length;
    const totalPresent = records.filter((r) =>
      ['PRESENT', 'LATE', 'EXCUSED'].includes(r.attendance_status)
    ).length;
    const overallPercentage =
      totalConducted > 0 ? Math.round((totalPresent / totalConducted) * 1000) / 10 : 100;

    res.json({
      records,
      subjectSummary,
      summary: {
        totalConducted,
        totalPresent,
        overallPercentage,
        lowAttendanceWarning: overallPercentage < 75,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function correctAttendanceRecord(req, res, next) {
  try {
    const recordId = Number(req.params.id);
    const { attendanceStatus, reason } = req.body;
    if (!['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'].includes(attendanceStatus) || !reason) {
      throw createHttpError(400, 'Valid attendanceStatus and correction reason are required.');
    }

    const [existing] = await query('SELECT * FROM attendance_records WHERE id = ? LIMIT 1', [recordId]);
    if (!existing) throw createHttpError(404, 'Attendance record not found.');

    if (req.user.role === 'FACULTY' && existing.faculty_id !== req.user.facultyId) {
      throw createHttpError(403, 'You can only correct attendance for your assigned classes.');
    }

    await query(
      `UPDATE attendance_records
       SET attendance_status = ?, remarks = ?, marked_by_user_id = ?
       WHERE id = ?`,
      [attendanceStatus, reason.trim(), req.user.id, recordId]
    );

    await logAudit({
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: 'ATTENDANCE_CORRECTED',
      entityType: 'attendance_records',
      entityId: recordId,
      oldValues: { attendance_status: existing.attendance_status },
      newValues: { attendance_status: attendanceStatus },
      reason: reason.trim(),
      ipAddress: req.ip,
    });

    // Notify student of manual attendance update
    const [student] = await query('SELECT user_id FROM students WHERE id = ?', [existing.student_id]);
    if (student) {
      await notifyUsers({
        userIds: [student.user_id],
        title: 'Attendance Record Updated',
        message: `Your attendance on ${existing.attendance_date} was updated to ${attendanceStatus} (${reason.trim()}).`,
        category: 'ATTENDANCE',
        referenceType: 'attendance_records',
        referenceId: recordId,
      });
    }

    res.json({ message: 'Attendance record updated with audit trail.' });
  } catch (err) {
    next(err);
  }
}

export async function getAttendanceReports(req, res, next) {
  try {
    const { sessionId, departmentId, subjectId } = req.query;
    const conditions = ['1=1'];
    const params = [];

    if (sessionId) {
      conditions.push('ar.session_id = ?');
      params.push(Number(sessionId));
    }
    if (departmentId) {
      conditions.push('st.department_id = ?');
      params.push(Number(departmentId));
    }
    if (subjectId) {
      conditions.push('ar.subject_id = ?');
      params.push(Number(subjectId));
    }
    if (req.user.role === 'FACULTY' && req.user.facultyId) {
      conditions.push('ar.faculty_id = ?');
      params.push(req.user.facultyId);
    }

    const records = await query(
      `SELECT ar.*, st.roll_number, u.full_name AS student_name,
              sub.code AS subject_code, sub.name AS subject_name,
              fu.full_name AS faculty_name, ses.session_code
       FROM attendance_records ar
       JOIN students st ON st.id = ar.student_id
       JOIN users u ON u.id = st.user_id
       JOIN subjects sub ON sub.id = ar.subject_id
       JOIN faculty f ON f.id = ar.faculty_id
       JOIN users fu ON fu.id = f.user_id
       JOIN attendance_sessions ses ON ses.id = ar.session_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY ar.attendance_date DESC, st.roll_number ASC
       LIMIT 300`,
      params
    );

    const rejectedAttempts = await query(
      `SELECT al.id, al.action, al.entity_id AS session_id, al.new_values_json, al.reason, al.created_at,
              u.full_name AS student_name, st.roll_number
       FROM audit_logs al
       LEFT JOIN users u ON u.id = al.actor_user_id
       LEFT JOIN students st ON st.user_id = u.id
       WHERE al.action IN ('ATTENDANCE_LOCATION_REJECTED', 'ATTENDANCE_SPOOF_REJECTED', 'ATTENDANCE_GPS_INVALID')
       ORDER BY al.created_at DESC
       LIMIT 100`
    );

    res.json({ records, rejectedAttempts });
  } catch (err) {
    next(err);
  }
}
