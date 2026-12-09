import Appointment from '../models/Appointment.js';

/**
 * GET /api/appointments
 * Fetch appointments belonging to the authenticated patient.
 */
export async function getAppointments(req, res, next) {
  try {
    const filter = { user: req.user._id };
    if (req.query.status && req.query.status !== 'All') {
      filter.status = req.query.status;
    }

    const appointments = await Appointment.find(filter).sort({ date: -1, createdAt: -1 });
    return res.status(200).json({
      success: true,
      count: appointments.length,
      appointments
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/appointments
 * Create a new appointment for the authenticated patient.
 */
export async function createAppointment(req, res, next) {
  try {
    const { doctor, specialty, date, time, department, visitType, reason, notes } = req.body;

    if (!doctor || !date || !time || !reason) {
      return res.status(400).json({
        success: false,
        message: 'Doctor, date, time, and reason for visit are required.'
      });
    }

    const appointment = await Appointment.create({
      user: req.user._id,
      doctor: doctor.trim(),
      specialty: specialty?.trim() || 'Cardiology',
      date: date.trim(),
      time: time.trim(),
      department: department?.trim() || 'Medix Outpatient Care Center',
      visitType: visitType?.trim() || 'In-Person Consultation',
      reason: reason.trim(),
      notes: notes?.trim() || '',
      status: 'Upcoming'
    });

    return res.status(201).json({
      success: true,
      message: `Appointment booked with ${appointment.doctor}.`,
      appointment
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/appointments/:id
 * Update/reschedule an appointment owned by the authenticated patient.
 */
export async function updateAppointment(req, res, next) {
  try {
    const appointment = await Appointment.findOne({
      _id: req.params.id,
      user: req.user._id
    });

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.'
      });
    }

    const { date, time, status, doctor, specialty, department, visitType, reason, notes } = req.body;
    if (date) {
      appointment.date = date.trim();
      const parsed = new Date(`${appointment.date}T00:00:00`);
      if (!Number.isNaN(parsed.getTime())) {
        appointment.month = parsed.toLocaleString('en-US', { month: 'short' }).toUpperCase();
        appointment.day = String(parsed.getDate()).padStart(2, '0');
      }
    }
    if (time) appointment.time = time.trim();
    if (status) appointment.status = status;
    if (doctor) appointment.doctor = doctor.trim();
    if (specialty) appointment.specialty = specialty.trim();
    if (department) appointment.department = department.trim();
    if (visitType) appointment.visitType = visitType.trim();
    if (reason) appointment.reason = reason.trim();
    if (notes !== undefined) appointment.notes = notes;

    await appointment.save();

    return res.status(200).json({
      success: true,
      message: 'Appointment updated successfully.',
      appointment
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/appointments/:id/cancel
 * Cancel an appointment owned by the authenticated patient.
 */
export async function cancelAppointment(req, res, next) {
  try {
    const appointment = await Appointment.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { $set: { status: 'Cancelled' } },
      { new: true }
    );

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Appointment cancelled.',
      appointment
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/appointments/:id
 * Delete an appointment owned by the authenticated patient.
 */
export async function deleteAppointment(req, res, next) {
  try {
    const deleted = await Appointment.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Appointment removed.'
    });
  } catch (err) {
    next(err);
  }
}
