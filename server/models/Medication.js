import mongoose from 'mongoose';

const medicationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    name: {
      type: String,
      required: [true, 'Medication name is required'],
      trim: true
    },
    dosage: {
      type: String,
      required: [true, 'Dosage is required'],
      trim: true
    },
    unit: {
      type: String,
      default: '1 tablet',
      trim: true
    },
    period: {
      type: String,
      enum: ['Morning', 'Afternoon', 'Evening', 'Night'],
      default: 'Morning'
    },
    time: {
      type: String,
      required: [true, 'Scheduled time is required'],
      trim: true
    },
    instructions: {
      type: String,
      default: 'Take with water after meal.',
      trim: true
    },
    doctor: {
      type: String,
      default: 'Dr. Manav Sharma',
      trim: true
    },
    specialty: {
      type: String,
      default: 'General Medicine',
      trim: true
    },
    startDate: {
      type: String,
      default: () => new Date().toISOString().split('T')[0]
    },
    endDate: {
      type: String,
      default: 'Ongoing'
    },
    rxNumber: {
      type: String,
      default: () => `RX-${Math.floor(100000 + Math.random() * 900000)}`
    },
    refillsRemaining: {
      type: Number,
      default: 3
    },
    purpose: {
      type: String,
      default: 'Therapeutic Prescription',
      trim: true
    },
    taken: {
      type: Boolean,
      default: false
    },
    takenTime: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

medicationSchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret) => {
    ret.id = String(ret._id);
    return ret;
  }
});

const Medication = mongoose.model('Medication', medicationSchema);
export default Medication;
