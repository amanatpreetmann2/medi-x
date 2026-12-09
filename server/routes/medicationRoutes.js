import express from 'express';
import {
  getMedications,
  createMedication,
  updateMedication,
  toggleMedicationDose,
  deleteMedication
} from '../controllers/medicationController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireDatabase } from '../middleware/errorMiddleware.js';

const router = express.Router();

router.use(requireDatabase, protect);

router.route('/')
  .get(getMedications)
  .post(createMedication);

router.patch('/:id/toggle', toggleMedicationDose);

router.route('/:id')
  .put(updateMedication)
  .delete(deleteMedication);

export default router;
