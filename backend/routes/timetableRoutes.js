import { Router } from 'express';
import {
  createTimetableEntry,
  getFacultyTimetable,
  getStudentTimetable,
  listTimetable,
  updateTimetableEntry,
} from '../controllers/timetableController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);
router.get('/', listTimetable);
router.post('/', authorize('ADMIN'), createTimetableEntry);
router.put('/:id', authorize('ADMIN'), updateTimetableEntry);
router.get('/student/:id', authorize('ADMIN', 'FACULTY', 'STUDENT'), getStudentTimetable);
router.get('/faculty/:id', authorize('ADMIN', 'FACULTY'), getFacultyTimetable);

export default router;
