import { Router } from 'express';
import {
  assignFacultySubject,
  createFaculty,
  listFaculty,
  updateFaculty,
} from '../controllers/facultyController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);
router.get('/', authorize('ADMIN', 'FACULTY', 'STUDENT'), listFaculty);
router.post('/', authorize('ADMIN'), createFaculty);
router.put('/:id', authorize('ADMIN'), updateFaculty);
router.post('/:id/assign', authorize('ADMIN'), assignFacultySubject);

export default router;
