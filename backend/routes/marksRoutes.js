import { Router } from 'express';
import {
  createExamination,
  getStudentMarks,
  listExaminations,
  listMarks,
  publishExaminationResults,
  updateMarkById,
  upsertMarks,
} from '../controllers/marksController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);
router.get('/examinations', listExaminations);
router.post('/examinations', authorize('ADMIN'), createExamination);
router.get('/', authorize('ADMIN', 'FACULTY'), listMarks);
router.post('/', authorize('ADMIN', 'FACULTY'), upsertMarks);
router.put('/:id', authorize('ADMIN', 'FACULTY'), updateMarkById);
router.post('/publish', authorize('ADMIN'), publishExaminationResults);
router.get('/student/:id', authorize('ADMIN', 'FACULTY', 'STUDENT'), getStudentMarks);

export default router;
