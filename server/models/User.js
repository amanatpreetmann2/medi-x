import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const allergySchema = new mongoose.Schema(
  {
    allergen: { type: String, required: true, trim: true },
    severity: { type: String, default: 'Moderate', trim: true },
    reaction: { type: String, default: '', trim: true }
  },
  { _id: false }
);

const notificationSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    category: { type: String, default: 'system' },
    title: { type: String, required: true },
    message: { type: String, required: true },
    timestamp: { type: String, default: 'Just now' },
    read: { type: Boolean, default: false },
    priority: { type: String, default: 'medium' }
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Patient name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters']
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address']
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false
    },
    patientId: {
      type: String,
      unique: true,
      trim: true
    },
    role: {
      type: String,
      enum: ['Patient', 'Admin'],
      default: 'Patient'
    },
    provider: {
      type: String,
      enum: ['local', 'google'],
      default: 'local'
    },
    avatar: {
      type: String,
      default: null
    },
    age: {
      type: Number,
      default: 32
    },
    dob: {
      type: String,
      default: '1994-01-15'
    },
    gender: {
      type: String,
      default: 'Prefer not to say'
    },
    phone: {
      type: String,
      default: ''
    },
    bloodGroup: {
      type: String,
      default: 'B+'
    },
    address: {
      type: String,
      default: ''
    },
    primaryPhysician: {
      type: String,
      default: 'Dr. Manav Sharma, MD (Cardiology)'
    },
    emergencyContact: {
      name: { type: String, default: '' },
      relationship: { type: String, default: 'Family' },
      phone: { type: String, default: '' }
    },
    knownAllergies: {
      type: [allergySchema],
      default: []
    },
    chronicConditions: {
      type: [String],
      default: []
    },
    medicalHistory: {
      type: String,
      default: 'No significant prior medical history recorded.'
    },
    vitals: {
      bp: { type: String, default: '120/80 mmHg' },
      bpStatus: { type: String, default: 'Demo Baseline' },
      pulse: { type: String, default: '72 bpm' },
      spo2: { type: String, default: '98%' },
      temp: { type: String, default: '98.6 °F' },
      glucose: { type: String, default: '95 mg/dL' },
      weight: { type: String, default: '70 kg' },
      bmi: { type: String, default: '23.1 kg/m²' },
      isDemoData: { type: Boolean, default: true }
    },
    notifications: {
      type: [notificationSchema],
      default: []
    },
    isDemoAccount: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

// Generate unique patientId & hash password before saving
userSchema.pre('save', async function () {
  if (!this.patientId) {
    const suffix = Math.floor(1000 + Math.random() * 9000);
    this.patientId = `MX-${suffix}`;
  }

  if (this.isModified('password') && this.password) {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
  }
});

// Compare entered password with hashed password in MongoDB
userSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

// Strip sensitive fields when serializing
userSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  delete obj.password;
  obj.id = obj.patientId || String(obj._id);
  return obj;
};

const User = mongoose.model('User', userSchema);
export default User;
