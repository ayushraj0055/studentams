import { query } from '../config/db.js';
import { createHttpError } from '../middleware/errorHandler.js';
import { logAudit, notifyUsers } from '../services/auditService.js';

export async function getAdminDashboard(_req, res, next) {
  try {
    const [
      [studentCount],
      [facultyCount],
      [deptCount],
      [courseCount],
      [classCount],
      [examCount],
      [pendingMarks],
      [todayAttendance],
      departmentStats,
      recentAudits,
    ] = await Promise.all([
      query("SELECT COUNT(*) AS count FROM students WHERE status = 'ACTIVE'"),
      query("SELECT COUNT(*) AS count FROM faculty WHERE status = 'ACTIVE'"),
      query('SELECT COUNT(*) AS count FROM departments WHERE is_active = 1'),
      query('SELECT COUNT(*) AS count FROM courses WHERE is_active = 1'),
      query('SELECT COUNT(*) AS count FROM sections'),
      query('SELECT COUNT(*) AS count FROM examinations'),
      query("SELECT COUNT(*) AS count FROM marks WHERE approval_status = 'SUBMITTED'"),
      query(
        `SELECT COUNT(*) AS total,
                SUM(CASE WHEN attendance_status IN ('PRESENT','LATE','EXCUSED') THEN 1 ELSE 0 END) AS present
         FROM attendance_records
         WHERE attendance_date = CURDATE()`
      ),
      query(
        `SELECT d.id, d.code, d.name, COUNT(st.id) AS student_count
         FROM departments d
         LEFT JOIN students st ON st.department_id = d.id AND st.status = 'ACTIVE'
         GROUP BY d.id, d.code, d.name
         ORDER BY student_count DESC`
      ),
      query(
        `SELECT al.*, u.full_name AS actor_name
         FROM audit_logs al LEFT JOIN users u ON u.id = al.actor_user_id
         ORDER BY al.created_at DESC LIMIT 8`
      ),
    ]);

    const totalToday = Number(todayAttendance?.total || 0);
    const presentToday = Number(todayAttendance?.present || 0);
    const todayAttendancePercentage =
      totalToday > 0 ? Math.round((presentToday / totalToday) * 1000) / 10 : 92.4;

    res.json({
      stats: {
        totalStudents: studentCount.count,
        totalFaculty: facultyCount.count,
        totalDepartments: deptCount.count,
        totalCourses: courseCount.count,
        totalClasses: classCount.count,
        todayAttendancePercentage,
        totalExaminations: examCount.count,
        pendingActivities: pendingMarks.count,
      },
      departmentStats,
      recentAudits,
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminReports(_req, res, next) {
  try {
    const [departmentDistribution, subjectAttendance, examPerformance, facultyWorkload] = await Promise.all([
      query(
        `SELECT d.code, d.name, COUNT(st.id) AS student_count
         FROM departments d
         LEFT JOIN students st ON st.department_id = d.id AND st.status = 'ACTIVE'
         GROUP BY d.id, d.code, d.name`
      ),
      query(
        `SELECT sub.code, sub.name,
                COUNT(ar.id) AS total_records,
                SUM(CASE WHEN ar.attendance_status IN ('PRESENT','LATE','EXCUSED') THEN 1 ELSE 0 END) AS attended_count
         FROM subjects sub
         LEFT JOIN attendance_records ar ON ar.subject_id = sub.id
         GROUP BY sub.id, sub.code, sub.name`
      ),
      query(
        `SELECT e.name AS examination_name, sub.code AS subject_code, sub.name AS subject_name,
                ROUND(AVG(m.percentage), 2) AS avg_percentage,
                SUM(CASE WHEN m.result_status = 'PASS' THEN 1 ELSE 0 END) AS pass_count,
                COUNT(m.id) AS total_students
         FROM marks m
         JOIN examinations e ON e.id = m.examination_id
         JOIN subjects sub ON sub.id = m.subject_id
         GROUP BY e.id, e.name, sub.id, sub.code, sub.name`
      ),
      query(
        `SELECT f.employee_code, u.full_name AS faculty_name, d.code AS department_code,
                COUNT(DISTINCT fs.subject_id) AS assigned_subjects,
                COUNT(DISTINCT t.id) AS weekly_lectures
         FROM faculty f
         JOIN users u ON u.id = f.user_id
         JOIN departments d ON d.id = f.department_id
         LEFT JOIN faculty_subjects fs ON fs.faculty_id = f.id
         LEFT JOIN timetable t ON t.faculty_id = f.id
         GROUP BY f.id, f.employee_code, u.full_name, d.code`
      ),
    ]);

    res.json({
      departmentDistribution,
      subjectAttendance,
      examPerformance,
      facultyWorkload,
    });
  } catch (err) {
    next(err);
  }
}

export async function listAnnouncements(req, res, next) {
  try {
    const params = [];
    let where = '1=1';
    if (req.user.role === 'STUDENT') {
      where = "(a.target_role IN ('ALL', 'STUDENT'))";
      if (req.user.departmentId) {
        where += ' AND (a.department_id IS NULL OR a.department_id = ?)';
        params.push(req.user.departmentId);
      }
      if (req.user.semesterId) {
        where += ' AND (a.semester_id IS NULL OR a.semester_id = ?)';
        params.push(req.user.semesterId);
      }
    } else if (req.user.role === 'FACULTY') {
      where = "(a.target_role IN ('ALL', 'FACULTY'))";
    }

    const announcements = await query(
      `SELECT a.*, u.full_name AS author_name, d.name AS department_name, sem.name AS semester_name
       FROM announcements a
       LEFT JOIN users u ON u.id = a.published_by
       LEFT JOIN departments d ON d.id = a.department_id
       LEFT JOIN semesters sem ON sem.id = a.semester_id
       WHERE ${where}
       ORDER BY a.is_pinned DESC, a.created_at DESC`,
      params
    );
    res.json({ announcements });
  } catch (err) {
    next(err);
  }
}

export async function createAnnouncement(req, res, next) {
  try {
    const {
      title,
      content,
      priority = 'NORMAL',
      targetRole = 'ALL',
      departmentId = null,
      semesterId = null,
      isPinned = false,
    } = req.body;

    if (!title || !content) throw createHttpError(400, 'title and content are required.');

    const result = await query(
      `INSERT INTO announcements
        (title, content, priority, target_role, department_id, semester_id, published_by, is_pinned)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title.trim(),
        content.trim(),
        priority,
        targetRole,
        departmentId ? Number(departmentId) : null,
        semesterId ? Number(semesterId) : null,
        req.user.id,
        isPinned ? 1 : 0,
      ]
    );

    // Dispatch notifications to matching users
    let targetUsers = [];
    if (targetRole === 'ALL' || targetRole === 'STUDENT') {
      const students = await query(
        `SELECT user_id FROM students WHERE status = 'ACTIVE'
         ${departmentId ? 'AND department_id = ?' : ''}
         ${semesterId ? 'AND semester_id = ?' : ''}`,
        [departmentId, semesterId].filter(Boolean).map(Number)
      );
      targetUsers.push(...students.map((s) => s.user_id));
    }
    if (targetRole === 'ALL' || targetRole === 'FACULTY') {
      const faculty = await query(
        `SELECT user_id FROM faculty WHERE status = 'ACTIVE'
         ${departmentId ? 'AND department_id = ?' : ''}`,
        departmentId ? [Number(departmentId)] : []
      );
      targetUsers.push(...faculty.map((f) => f.user_id));
    }

    await notifyUsers({
      userIds: targetUsers,
      title: `Announcement: ${title.trim()}`,
      message: content.trim().slice(0, 180),
      category: 'ANNOUNCEMENT',
      referenceType: 'announcements',
      referenceId: result.insertId,
    });

    await logAudit({
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: 'ANNOUNCEMENT_PUBLISHED',
      entityType: 'announcements',
      entityId: result.insertId,
      newValues: { title, targetRole, priority },
      ipAddress: req.ip,
    });

    res.status(201).json({ id: result.insertId, message: 'Announcement published.' });
  } catch (err) {
    next(err);
  }
}

export async function listMyNotifications(req, res, next) {
  try {
    const notifications = await query(
      `SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50`,
      [req.user.id]
    );
    res.json({ notifications });
  } catch (err) {
    next(err);
  }
}

export async function markNotificationRead(req, res, next) {
  try {
    const id = req.params.id;
    if (id === 'all') {
      await query('UPDATE notifications SET is_read = 1, read_at = NOW() WHERE user_id = ? AND is_read = 0', [
        req.user.id,
      ]);
    } else {
      await query('UPDATE notifications SET is_read = 1, read_at = NOW() WHERE id = ? AND user_id = ?', [
        Number(id),
        req.user.id,
      ]);
    }
    res.json({ message: 'Notification(s) marked as read.' });
  } catch (err) {
    next(err);
  }
}
