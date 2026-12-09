import express from 'express';
import {
  getPatientProfile,
  updatePatientProfile,
  markNotificationRead,
  markAllNotificationsRead
} from '../controllers/patientController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireDatabase } from '../middleware/errorMiddleware.js';

const router = express.Router();

router.use(requireDatabase, protect);

router.get('/me', getPatientProfile);
router.put('/me', updatePatientProfile);
router.put('/me/notifications/read-all', markAllNotificationsRead);
router.put('/me/notifications/:notifId/read', markNotificationRead);

export default router;
