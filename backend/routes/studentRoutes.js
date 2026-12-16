import { Router } from 'express';
import {
  bulkImportStudents,
  createStudent,
  deleteOrDeactivateStudent,
  listStudents,
  updateStudent,
} from '../controllers/studentController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);
router.get('/', authorize('ADMIN', 'FACULTY'), listStudents);
router.post('/', authorize('ADMIN'), createStudent);
router.post('/import', authorize('ADMIN'), bulkImportStudents);
router.put('/:id', authorize('ADMIN'), updateStudent);
router.delete('/:id', authorize('ADMIN'), deleteOrDeactivateStudent);

export default router;
