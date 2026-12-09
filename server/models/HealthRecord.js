import mongoose from 'mongoose';

const healthRecordSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    recordType: {
      type: String,
      enum: ['report', 'vital'],
      default: 'report',
      index: true
    },
    // Diagnostic / Lab Report Fields
    category: {
      type: String,
      default: 'Blood Work',
      trim: true
    },
    title: {
      type: String,
      trim: true
    },
    date: {
      type: String,
      default: () =>
        new Date().toLocaleDateString('en-US', {
          month: 'short',
          day: '2-digit',
          year: 'numeric'
        })
    },
    doctor: {
      type: String,
      default: 'Dr. Manav Sharma',
      trim: true
    },
    initials: {
      type: String,
      default: 'MS'
    },
    status: {
      type: String,
      default: 'NORMAL',
      trim: true
    },
    type: {
      type: String,
      enum: ['normal-report', 'review-report', 'pending-report'],
      default: 'normal-report'
    },
    summary: {
      type: String,
      default: '',
      trim: true
    },
    // Vital / Trend Measurement Fields (for HealthChart & Vitals tracking)
    metricType: {
      type: String,
      enum: ['heart', 'bp', 'glucose', 'steps', null],
      default: null
    },
    value: {
      type: Number,
      default: null
    },
    systolic: {
      type: Number,
      default: null
    },
    diastolic: {
      type: Number,
      default: null
    },
    displayValue: {
      type: String,
      default: ''
    },
    unit: {
      type: String,
      default: ''
    },
    label: {
      type: String,
      default: ''
    },
    recordedAt: {
      type: Date,
      default: Date.now
    },
    // Clearly distinguish sample demonstration measurements from patient-entered measurements
    isDemoData: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

healthRecordSchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret) => {
    ret.id = String(ret._id);
    return ret;
  }
});

const HealthRecord = mongoose.model('HealthRecord', healthRecordSchema);
export default HealthRecord;
