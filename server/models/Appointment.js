import mongoose from 'mongoose';

const appointmentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    doctor: {
      type: String,
      required: [true, 'Doctor name is required'],
      trim: true
    },
    specialty: {
      type: String,
      default: 'General Medicine',
      trim: true
    },
    date: {
      type: String,
      required: [true, 'Appointment date is required'],
      trim: true
    },
    month: {
      type: String,
      default: ''
    },
    day: {
      type: String,
      default: ''
    },
    time: {
      type: String,
      required: [true, 'Appointment time is required'],
      trim: true
    },
    department: {
      type: String,
      default: 'Medix Outpatient Care Center',
      trim: true
    },
    status: {
      type: String,
      enum: ['Upcoming', 'Completed', 'Cancelled'],
      default: 'Upcoming'
    },
    visitType: {
      type: String,
      default: 'In-Person Consultation',
      trim: true
    },
    reason: {
      type: String,
      required: [true, 'Reason for visit is required'],
      trim: true
    },
    notes: {
      type: String,
      default: '',
      trim: true
    },
    initials: {
      type: String,
      default: 'MS'
    }
  },
  {
    timestamps: true
  }
);

appointmentSchema.pre('save', function () {
  if (this.date && (!this.month || !this.day)) {
    const parsed = new Date(`${this.date}T00:00:00`);
    if (!Number.isNaN(parsed.getTime())) {
      this.month = parsed.toLocaleString('en-US', { month: 'short' }).toUpperCase();
      this.day = String(parsed.getDate()).padStart(2, '0');
    }
  }
  if (this.doctor && !this.initials) {
    const clean = this.doctor.replace(/^Dr\.\s*/i, '').trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    this.initials = parts.length >= 2
      ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
      : clean.slice(0, 2).toUpperCase();
  }
});

appointmentSchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret) => {
    ret.id = String(ret._id);
    return ret;
  }
});

const Appointment = mongoose.model('Appointment', appointmentSchema);
export default Appointment;
