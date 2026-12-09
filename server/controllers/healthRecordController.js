import HealthRecord from '../models/HealthRecord.js';
import User from '../models/User.js';

const METRIC_META = {
  heart: { title: 'Heart Rate', unit: 'bpm', defaultStatus: 'Optimal Range' },
  bp: { title: 'Blood Pressure', unit: 'mmHg', defaultStatus: 'Normal' },
  glucose: { title: 'Blood Glucose', unit: 'mg/dL', defaultStatus: 'Normal Fasting' },
  steps: { title: 'Daily Activity', unit: 'steps', defaultStatus: 'Daily Goal' }
};

/**
 * GET /api/health-records
 * Returns lab/diagnostic reports and vital measurement records for the authenticated user.
 */
export async function getHealthRecords(req, res, next) {
  try {
    const userId = req.user._id;
    const [reports, vitals] = await Promise.all([
      HealthRecord.find({ user: userId, recordType: 'report' }).sort({ createdAt: -1 }),
      HealthRecord.find({ user: userId, recordType: 'vital' }).sort({ recordedAt: 1, createdAt: 1 })
    ]);

    const groupedTrends = {
      heart: [],
      bp: [],
      glucose: [],
      steps: []
    };

    for (const v of vitals) {
      if (v.metricType && groupedTrends[v.metricType]) {
        groupedTrends[v.metricType].push(v);
      }
    }

    // Keep the most recent 7 readings per metric for HealthChart
    for (const key of Object.keys(groupedTrends)) {
      if (groupedTrends[key].length > 7) {
        groupedTrends[key] = groupedTrends[key].slice(-7);
      }
    }

    return res.status(200).json({
      success: true,
      reports,
      vitals,
      trends: groupedTrends
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/health-records
 * Create a new health report or vital reading for the authenticated patient.
 */
export async function createHealthRecord(req, res, next) {
  try {
    const {
      recordType = 'report',
      category,
      title,
      date,
      doctor,
      status,
      type,
      summary,
      metricType,
      value,
      systolic,
      diastolic,
      label
    } = req.body;

    if (recordType === 'vital') {
      if (!metricType || !METRIC_META[metricType]) {
        return res.status(400).json({
          success: false,
          message: 'Valid metricType (heart, bp, glucose, steps) is required.'
        });
      }

      const numVal = Number(metricType === 'bp' ? systolic ?? value : value);
      if (!Number.isFinite(numVal) || numVal <= 0) {
        return res.status(400).json({
          success: false,
          message: 'A positive numeric measurement value is required.'
        });
      }

      const diasNum = metricType === 'bp' ? Number(diastolic || 80) : null;
      const meta = METRIC_META[metricType];
      const displayValue =
        metricType === 'bp'
          ? `${numVal}/${diasNum} ${meta.unit}`
          : `${numVal} ${meta.unit}`;

      const dayLabel =
        label?.trim() ||
        new Date().toLocaleDateString('en-US', { weekday: 'short' });

      const vitalRecord = await HealthRecord.create({
        user: req.user._id,
        recordType: 'vital',
        metricType,
        value: numVal,
        systolic: metricType === 'bp' ? numVal : null,
        diastolic: diasNum,
        displayValue,
        unit: meta.unit,
        label: dayLabel,
        status: status?.trim() || meta.defaultStatus,
        recordedAt: new Date(),
        isDemoData: false
      });

      // Also reflect latest user-entered vital on patient summary
      const vitalFieldMap = {
        heart: { pulse: `${numVal} bpm` },
        bp: { bp: `${numVal}/${diasNum} mmHg`, bpStatus: status?.trim() || 'Recorded' },
        glucose: { glucose: `${numVal} mg/dL` }
      };

      if (vitalFieldMap[metricType]) {
        await User.findByIdAndUpdate(req.user._id, {
          $set: {
            ...Object.fromEntries(
              Object.entries(vitalFieldMap[metricType]).map(([k, v]) => [`vitals.${k}`, v])
            ),
            'vitals.isDemoData': false
          }
        });
      }

      return res.status(201).json({
        success: true,
        message: `${meta.title} measurement saved.`,
        record: vitalRecord
      });
    }

    // Lab / Diagnostic report creation
    if (!title || typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Report title is required.'
      });
    }

    const docName = (doctor || 'Dr. Manav Sharma').trim();
    const cleanDoc = docName.replace(/^Dr\.\s*/i, '').trim();
    const docParts = cleanDoc.split(/\s+/).filter(Boolean);
    const initials = docParts.length >= 2
      ? (docParts[0][0] + docParts[docParts.length - 1][0]).toUpperCase()
      : cleanDoc.slice(0, 2).toUpperCase() || 'MS';

    const report = await HealthRecord.create({
      user: req.user._id,
      recordType: 'report',
      category: category?.trim() || 'Blood Work',
      title: title.trim(),
      date: date?.trim() || new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
      doctor: docName,
      initials,
      status: status?.trim() || 'NORMAL',
      type: type || 'normal-report',
      summary: summary?.trim() || '',
      isDemoData: Boolean(req.body.isDemoData)
    });

    return res.status(201).json({
      success: true,
      message: 'Health record added.',
      record: report
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/health-records/:id
 */
export async function updateHealthRecord(req, res, next) {
  try {
    const record = await HealthRecord.findOne({
      _id: req.params.id,
      user: req.user._id
    });

    if (!record) {
      return res.status(404).json({
        success: false,
        message: 'Health record not found.'
      });
    }

    const allowed = ['category', 'title', 'date', 'doctor', 'status', 'type', 'summary', 'value', 'systolic', 'diastolic', 'displayValue'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        record[key] = req.body[key];
      }
    }

    await record.save();

    return res.status(200).json({
      success: true,
      message: 'Health record updated.',
      record
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/health-records/:id
 */
export async function deleteHealthRecord(req, res, next) {
  try {
    const deleted = await HealthRecord.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Health record not found.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Health record deleted.'
    });
  } catch (err) {
    next(err);
  }
}
