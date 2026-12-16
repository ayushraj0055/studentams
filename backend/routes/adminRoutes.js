import { Router } from 'express';
import {
  createAnnouncement,
  getAdminDashboard,
  getAdminReports,
  listAnnouncements,
  listMyNotifications,
  markNotificationRead,
} from '../controllers/adminController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);
router.get('/dashboard', authorize('ADMIN'), getAdminDashboard);
router.get('/reports', authorize('ADMIN'), getAdminReports);
router.get('/announcements', listAnnouncements);
router.post('/announcements', authorize('ADMIN'), createAnnouncement);
router.get('/notifications', listMyNotifications);
router.put('/notifications/:id/read', markNotificationRead);

export default router;
