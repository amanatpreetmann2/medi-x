import Medication from '../models/Medication.js';

/**
 * GET /api/medicines
 * Get scheduled medications for the authenticated patient.
 */
export async function getMedications(req, res, next) {
  try {
    const filter = { user: req.user._id };
    if (req.query.period && req.query.period !== 'All') {
      filter.period = req.query.period;
    }

    const medications = await Medication.find(filter).sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      count: medications.length,
      medications
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/medicines
 * Add a medication/prescription for the authenticated patient.
 */
export async function createMedication(req, res, next) {
  try {
    const {
      name,
      dosage,
      unit,
      period,
      time,
      instructions,
      doctor,
      specialty,
      purpose,
      startDate,
      endDate,
      refillsRemaining
    } = req.body;

    if (!name || !dosage) {
      return res.status(400).json({
        success: false,
        message: 'Medication name and dosage are required.'
      });
    }

    const existingCount = await Medication.countDocuments({ user: req.user._id });
    if (existingCount >= 10) {
      return res.status(400).json({
        success: false,
        message: 'Daily limit reached! A patient can schedule a maximum of 10 doses per day.'
      });
    }

    const medication = await Medication.create({
      user: req.user._id,
      name: name.trim(),
      dosage: dosage.trim(),
      unit: unit?.trim() || '1 tablet',
      period: period || 'Morning',
      time: time?.trim() || '8:00 AM',
      instructions: instructions?.trim() || 'Take with water after meal.',
      doctor: doctor?.trim() || 'Dr. Manav Sharma',
      specialty: specialty?.trim() || 'General Medicine',
      purpose: purpose?.trim() || 'Therapeutic Prescription',
      startDate: startDate || new Date().toISOString().split('T')[0],
      endDate: endDate || 'Ongoing',
      refillsRemaining: Number.isFinite(Number(refillsRemaining)) ? Number(refillsRemaining) : 3,
      taken: false,
      takenTime: ''
    });

    return res.status(201).json({
      success: true,
      message: `${medication.name} added to medication schedule.`,
      medication
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/medicines/:id
 * Update a medication or toggle taken state.
 */
export async function updateMedication(req, res, next) {
  try {
    const medication = await Medication.findOne({
      _id: req.params.id,
      user: req.user._id
    });

    if (!medication) {
      return res.status(404).json({
        success: false,
        message: 'Medication not found.'
      });
    }

    const fields = ['name', 'dosage', 'unit', 'period', 'time', 'instructions', 'doctor', 'specialty', 'purpose', 'taken', 'takenTime', 'refillsRemaining'];
    for (const key of fields) {
      if (req.body[key] !== undefined) {
        medication[key] = req.body[key];
      }
    }

    if (req.body.taken !== undefined && req.body.takenTime === undefined) {
      medication.takenTime = req.body.taken
        ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : '';
    }

    await medication.save();

    return res.status(200).json({
      success: true,
      message: 'Medication updated.',
      medication
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/medicines/:id/toggle
 * Toggle dose taken status for the authenticated patient's medication.
 */
export async function toggleMedicationDose(req, res, next) {
  try {
    const medication = await Medication.findOne({
      _id: req.params.id,
      user: req.user._id
    });

    if (!medication) {
      return res.status(404).json({
        success: false,
        message: 'Medication not found.'
      });
    }

    medication.taken = !medication.taken;
    medication.takenTime = medication.taken
      ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : '';

    await medication.save();

    return res.status(200).json({
      success: true,
      message: medication.taken
        ? `${medication.name} marked as TAKEN.`
        : `${medication.name} marked as PENDING.`,
      medication
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/medicines/:id
 */
export async function deleteMedication(req, res, next) {
  try {
    const deleted = await Medication.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Medication not found.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Medication deleted.'
    });
  } catch (err) {
    next(err);
  }
}
