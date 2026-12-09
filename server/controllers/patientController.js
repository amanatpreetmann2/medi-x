import User from '../models/User.js';
import Appointment from '../models/Appointment.js';
import Medication from '../models/Medication.js';
import HealthRecord from '../models/HealthRecord.js';

/**
 * GET /api/patients/me
 * Return authenticated patient profile plus summary counts from MongoDB.
 */
export async function getPatientProfile(req, res, next) {
  try {
    const userId = req.user._id;
    const [appointmentCount, medicationCount, reportCount] = await Promise.all([
      Appointment.countDocuments({ user: userId }),
      Medication.countDocuments({ user: userId }),
      HealthRecord.countDocuments({ user: userId, recordType: 'report' })
    ]);

    return res.status(200).json({
      success: true,
      patient: req.user.toSafeObject(),
      stats: {
        appointments: appointmentCount,
        medications: medicationCount,
        reports: reportCount
      }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/patients/me
 * Update authenticated patient profile details in MongoDB.
 */
export async function updatePatientProfile(req, res, next) {
  try {
    const allowedFields = [
      'name',
      'email',
      'phone',
      'age',
      'dob',
      'gender',
      'bloodGroup',
      'address',
      'primaryPhysician',
      'emergencyContact',
      'knownAllergies',
      'chronicConditions',
      'medicalHistory',
      'vitals'
    ];

    const updates = {};
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    if (updates.email) {
      const cleanEmail = String(updates.email).trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return res.status(400).json({
          success: false,
          message: 'Please provide a valid email address.'
        });
      }
      const existing = await User.findOne({ email: cleanEmail, _id: { $ne: req.user._id } });
      if (existing) {
        return res.status(409).json({
          success: false,
          message: 'That email address is already in use by another account.'
        });
      }
      updates.email = cleanEmail;
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    return res.status(200).json({
      success: true,
      message: 'Patient profile updated successfully.',
      patient: updatedUser.toSafeObject()
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/patients/me/notifications/:notifId/read
 */
export async function markNotificationRead(req, res, next) {
  try {
    const { notifId } = req.params;
    const user = await User.findById(req.user._id);
    user.notifications = (user.notifications || []).map((n) =>
      n.id === notifId ? { ...n.toObject(), read: true } : n
    );
    await user.save();

    return res.status(200).json({
      success: true,
      notifications: user.notifications
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/patients/me/notifications/read-all
 */
export async function markAllNotificationsRead(req, res, next) {
  try {
    const user = await User.findById(req.user._id);
    user.notifications = (user.notifications || []).map((n) => ({
      ...n.toObject(),
      read: true
    }));
    await user.save();

    return res.status(200).json({
      success: true,
      notifications: user.notifications
    });
  } catch (err) {
    next(err);
  }
}
