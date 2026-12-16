import { Router } from 'express';
import {
  createCourse,
  createDepartment,
  createSection,
  createSemester,
  createSubject,
  getAcademicCatalog,
  listAuditLogs,
  updateCampusLocation,
} from '../controllers/academicController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);
router.get('/catalog', getAcademicCatalog);
router.post('/departments', authorize('ADMIN'), createDepartment);
router.post('/courses', authorize('ADMIN'), createCourse);
router.post('/semesters', authorize('ADMIN'), createSemester);
router.post('/sections', authorize('ADMIN'), createSection);
router.post('/subjects', authorize('ADMIN'), createSubject);
router.put('/campus-locations', authorize('ADMIN'), updateCampusLocation);
router.get('/audit-logs', authorize('ADMIN'), listAuditLogs);

export default router;
