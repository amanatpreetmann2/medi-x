import crypto from 'crypto';
import User from '../models/User.js';
import { generateToken } from '../middleware/authMiddleware.js';
import { seedStarterRecordsForUser } from '../utils/seedDemoData.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * POST /api/auth/register
 * Register a new patient account in MongoDB with bcrypt-hashed password.
 */
export async function registerUser(req, res, next) {
  try {
    const { name, email, password, phone, bloodGroup, gender, age } = req.body;

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Full name must be at least 2 characters.'
      });
    }

    const cleanEmail = (email || '').trim().toLowerCase();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.'
      });
    }

    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters.'
      });
    }

    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists. Please sign in instead.'
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: cleanEmail,
      password,
      phone: phone?.trim() || '',
      bloodGroup: bloodGroup || 'B+',
      gender: gender || 'Prefer not to say',
      age: Number.isFinite(Number(age)) ? Number(age) : 30,
      notifications: [
        {
          id: `notif_${Date.now()}`,
          category: 'system',
          title: 'Welcome to Medix Portal',
          message: 'Your patient account is active. Baseline demonstration vitals are marked as sample data.',
          timestamp: 'Just now',
          read: false,
          priority: 'medium'
        }
      ]
    });

    await seedStarterRecordsForUser(user);

    const token = generateToken(user._id);
    return res.status(201).json({
      success: true,
      message: 'Account registered successfully.',
      token,
      user: user.toSafeObject()
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/auth/login
 * Authenticate patient with email and password.
 */
export async function loginUser(req, res, next) {
  try {
    const { email, password } = req.body;
    const cleanEmail = (email || '').trim().toLowerCase();

    if (!EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.'
      });
    }

    if (!password || typeof password !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Password is required.'
      });
    }

    const user = await User.findOne({ email: cleanEmail }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    const token = generateToken(user._id);
    return res.status(200).json({
      success: true,
      message: 'Signed in successfully.',
      token,
      user: user.toSafeObject()
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/auth/google
 * Authenticate or provision a demo Google-linked patient account.
 */
export async function googleAuth(req, res, next) {
  try {
    const { email, name, avatar } = req.body;
    const cleanEmail = (email || '').trim().toLowerCase();

    if (!EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: 'A valid Google email address is required.'
      });
    }

    let user = await User.findOne({ email: cleanEmail });
    if (!user) {
      const randomSecret = crypto.randomBytes(24).toString('hex');
      user = await User.create({
        name: (name || cleanEmail.split('@')[0]).trim(),
        email: cleanEmail,
        password: randomSecret,
        avatar: avatar || null,
        provider: 'google'
      });
      await seedStarterRecordsForUser(user);
    } else if (avatar && !user.avatar) {
      user.avatar = avatar;
      await user.save();
    }

    const token = generateToken(user._id);
    return res.status(200).json({
      success: true,
      message: 'Signed in with Google successfully.',
      token,
      user: user.toSafeObject()
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/auth/me
 * Return authenticated patient profile.
 */
export async function getCurrentUser(req, res) {
  return res.status(200).json({
    success: true,
    user: req.user.toSafeObject()
  });
}

/**
 * POST /api/auth/logout
 * Stateless JWT logout acknowledgement.
 */
export async function logoutUser(_req, res) {
  return res.status(200).json({
    success: true,
    message: 'Logged out successfully.'
  });
}
