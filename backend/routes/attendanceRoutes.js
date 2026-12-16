import { Router } from 'express';
import {
  closeAttendanceSession,
  correctAttendanceRecord,
  createAttendanceSession,
  getAttendanceReports,
  getStudentAttendance,
  listActiveSessions,
  markStudentAttendance,
} from '../controllers/attendanceController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);
router.post('/sessions', authorize('ADMIN', 'FACULTY'), createAttendanceSession);
router.get('/sessions/active', listActiveSessions);
router.post('/sessions/:id/close', authorize('ADMIN', 'FACULTY'), closeAttendanceSession);
router.post('/mark', authorize('STUDENT'), markStudentAttendance);
router.get('/student/:id', authorize('ADMIN', 'FACULTY', 'STUDENT'), getStudentAttendance);
router.put('/records/:id', authorize('ADMIN', 'FACULTY'), correctAttendanceRecord);
router.get('/reports', authorize('ADMIN', 'FACULTY'), getAttendanceReports);

export default router;
