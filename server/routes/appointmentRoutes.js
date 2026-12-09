import express from 'express';
import {
  getAppointments,
  createAppointment,
  updateAppointment,
  cancelAppointment,
  deleteAppointment
} from '../controllers/appointmentController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireDatabase } from '../middleware/errorMiddleware.js';

const router = express.Router();

router.use(requireDatabase, protect);

router.route('/')
  .get(getAppointments)
  .post(createAppointment);

router.put('/:id/cancel', cancelAppointment);

router.route('/:id')
  .put(updateAppointment)
  .delete(deleteAppointment);

export default router;
