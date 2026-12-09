import express from 'express';
import {
  registerUser,
  loginUser,
  googleAuth,
  getCurrentUser,
  logoutUser
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireDatabase } from '../middleware/errorMiddleware.js';

const router = express.Router();

router.use(requireDatabase);

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/google', googleAuth);
router.get('/me', protect, getCurrentUser);
router.post('/logout', protect, logoutUser);

export default router;
