import express from 'express';
import {
  getHealthRecords,
  createHealthRecord,
  updateHealthRecord,
  deleteHealthRecord
} from '../controllers/healthRecordController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireDatabase } from '../middleware/errorMiddleware.js';

const router = express.Router();

router.use(requireDatabase, protect);

router.route('/')
  .get(getHealthRecords)
  .post(createHealthRecord);

router.route('/:id')
  .put(updateHealthRecord)
  .delete(deleteHealthRecord);

export default router;
