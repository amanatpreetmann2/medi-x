/**
 * Medix Healthcare Portal - Demo Switcher & Email Audit Helpers
 * Core patient CRUD, appointments, medications, and health records live in MongoDB Atlas.
 */

const STORAGE_KEYS = {
  PATIENTS: 'medix_db_patients',
  EMAIL_RECIPIENTS: 'medix_db_email_recipients',
  EMAIL_LOGS: 'medix_db_email_logs',
  DOSE_LOGS: 'medix_db_dose_logs'
};

const DEFAULT_PATIENTS = [
  {
    id: 'MX-1001',
    name: 'Kabir Patel',
    age: 45,
    gender: 'Male',
    email: 'kabir.patel@medix.com',
    password: 'MedixPatient2026!',
    phone: '+1 (555) 234-5678',
    bloodGroup: 'B+',
    primaryPhysician: 'Dr. Manav Sharma, MD (Cardiologist)',
    chronicConditions: [
      'Hypertension (Stage 1)',
      'Mild Intermittent Asthma',
      'Seasonal Allergic Rhinitis',
      'Vitamin D Deficiency'
    ],
    knownAllergies: [{ allergen: 'Penicillin', severity: 'Moderate', reaction: 'Rash' }],
    vitals: { bp: '124/82 mmHg', bpStatus: 'Normal (Controlled)', pulse: '72 bpm', spo2: '98%', temp: '98.6 °F', glucose: '94 mg/dL' },
    medications: [
      { id: 'med_101', name: 'Lisinopril', dosage: '10mg', period: 'Morning', time: '8:00 AM', doctor: 'Dr. Manav Sharma', taken: true },
      { id: 'med_102', name: 'Atorvastatin', dosage: '20mg', period: 'Evening', time: '7:30 PM', doctor: 'Dr. Manav Sharma', taken: false },
      { id: 'med_103', name: 'Montelukast (Singulair)', dosage: '10mg', period: 'Night', time: '9:30 PM', doctor: 'Dr. Rohan Malhotra', taken: false },
      { id: 'med_104', name: 'Cholecalciferol (Vitamin D3)', dosage: '2000 IU', period: 'Afternoon', time: '1:30 PM', doctor: 'Dr. Arjun Verma', taken: true }
    ],
    appointments: [
      { id: 'APT-1001', doctor: 'Dr. Manav Sharma', specialty: 'Cardiology', date: '2026-11-04', time: '10:00 AM', department: 'Cardiovascular Care Center', status: 'Upcoming', reason: 'Hypertension Follow-up', initials: 'MS' }
    ]
  },
  {
    id: 'MX-1002',
    name: 'Ananya Singh',
    age: 38,
    gender: 'Female',
    email: 'ananya.singh@medix.com',
    password: 'MedixPatient2026!',
    phone: '+1 (555) 789-0123',
    bloodGroup: 'O+',
    primaryPhysician: 'Dr. Meera Kapoor, MD (Endocrinologist)',
    chronicConditions: [
      'Type 2 Diabetes Mellitus',
      'Hyperlipidemia',
      'Hypothyroidism',
      'Gastroesophageal Reflux Disease (GERD)'
    ],
    knownAllergies: [{ allergen: 'Sulfa Antibiotics', severity: 'Moderate', reaction: 'Hives' }],
    vitals: { bp: '122/78 mmHg', bpStatus: 'Normal (Controlled)', pulse: '74 bpm', spo2: '98%', temp: '98.4 °F', glucose: '124 mg/dL' },
    medications: [
      { id: 'med_201', name: 'Metformin HCl ER', dosage: '1000mg', period: 'Morning', time: '8:00 AM', doctor: 'Dr. Meera Kapoor', taken: true },
      { id: 'med_202', name: 'Levothyroxine Sodium', dosage: '50mcg', period: 'Morning', time: '6:45 AM', doctor: 'Dr. Meera Kapoor', taken: true },
      { id: 'med_203', name: 'Pantoprazole (Protonix)', dosage: '40mg', period: 'Morning', time: '7:15 AM', doctor: 'Dr. Sneha Kulkarni', taken: false },
      { id: 'med_204', name: 'Sitagliptin (Januvia)', dosage: '100mg', period: 'Afternoon', time: '1:00 PM', doctor: 'Dr. Meera Kapoor', taken: false }
    ],
    appointments: [
      { id: 'APT-2001', doctor: 'Dr. Jatin Garg', specialty: 'Endocrinology', date: '2026-11-08', time: '11:15 AM', department: 'Diabetes & Metabolism Institute', status: 'Upcoming', reason: 'Quarterly HbA1c Review', initials: 'JG' }
    ]
  },
  {
    id: 'MX-1003',
    name: 'Rahul Mehta',
    age: 29,
    gender: 'Male',
    email: 'rahul.mehta@medix.com',
    password: 'MedixPatient2026!',
    phone: '+1 (555) 456-7890',
    bloodGroup: 'AB+',
    primaryPhysician: 'Dr. Arjun Verma, MS (Orthopedics & Sports Medicine)',
    chronicConditions: [
      'Post-ACL Reconstruction (Rehab Phase 3)',
      'Iron Deficiency Anemia',
      'Episodic Migraine',
      'Mild Eczema'
    ],
    knownAllergies: [],
    vitals: { bp: '118/76 mmHg', bpStatus: 'Optimal', pulse: '66 bpm', spo2: '99%', temp: '98.6 °F', glucose: '88 mg/dL' },
    medications: [
      { id: 'med_301', name: 'Ferrous Sulfate', dosage: '325mg', period: 'Morning', time: '7:30 AM', doctor: 'Dr. Jatin Garg', taken: true },
      { id: 'med_302', name: 'Naproxen Sodium', dosage: '250mg', period: 'Evening', time: '7:00 PM', doctor: 'Dr. Arjun Verma', taken: false },
      { id: 'med_303', name: 'Sumatriptan', dosage: '50mg', period: 'Afternoon', time: '2:00 PM', doctor: 'Dr. Jatin Garg', taken: false },
      { id: 'med_304', name: 'Hydrocortisone 1% Cream', dosage: 'Topical', period: 'Night', time: '9:30 PM', doctor: 'Dr. Priya Nair', taken: false }
    ],
    appointments: [
      { id: 'APT-3001', doctor: 'Dr. Manav Sharma', specialty: 'Sports Medicine', date: '2026-11-12', time: '04:00 PM', department: 'Sports Rehab Center', status: 'Upcoming', reason: 'Post-ACL Functional Assessment', initials: 'MS' }
    ]
  }
];

const DEFAULT_EMAIL_RECIPIENTS = [
  {
    id: 'rec_evaluator',
    name: 'College Faculty Evaluator',
    email: 'evaluator@university.edu',
    role: 'Course Instructor / Evaluator',
    description: 'Receives test evaluation reports and demo notification alerts',
    preferences: ['appointment_confirmation', 'appointment_reminder', 'medicine_schedule', 'health_summary'],
    active: true
  },
  {
    id: 'rec_student',
    name: 'Student Project Presenter',
    email: 'student.presenter@college.edu',
    role: 'Project Demonstrator',
    description: 'Receives live demonstration notifications during evaluation',
    preferences: ['appointment_confirmation', 'medicine_schedule', 'health_summary'],
    active: true
  },
  {
    id: 'rec_hospital_desk',
    name: 'Medix Clinical Records Desk',
    email: 'clinical.records@medix-hospital.org',
    role: 'Hospital Department Archive',
    description: 'Receives formal clinic appointment confirmations and audit logs',
    preferences: ['appointment_confirmation', 'appointment_reminder'],
    active: true
  }
];

const readJson = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
};

const cloneDefaults = () => JSON.parse(JSON.stringify(DEFAULT_PATIENTS));

export function getAllPatients() {
  const stored = readJson(STORAGE_KEYS.PATIENTS, null);
  if (!Array.isArray(stored) || !stored.length) {
    const fresh = cloneDefaults();
    localStorage.setItem(STORAGE_KEYS.PATIENTS, JSON.stringify(fresh));
    return fresh;
  }
  return stored;
}

export function getPatientById(id) {
  const list = getAllPatients();
  return list.find((p) => p.id === id) || list[0];
}

export function bookAppointment(patientId, appointmentData) {
  const patients = getAllPatients();
  const idx = patients.findIndex((p) => p.id === patientId);
  if (idx === -1) return null;
  const newAppt = {
    id: `APT-${Date.now().toString().slice(-4)}`,
    status: 'Upcoming',
    initials: 'MS',
    ...appointmentData
  };
  patients[idx].appointments = [newAppt, ...(patients[idx].appointments || [])];
  localStorage.setItem(STORAGE_KEYS.PATIENTS, JSON.stringify(patients));
  return newAppt;
}

export function getDoseLogs() {
  const logs = readJson(STORAGE_KEYS.DOSE_LOGS, []);
  return Array.isArray(logs) ? logs : [];
}

export function getEmailRecipients() {
  const recs = readJson(STORAGE_KEYS.EMAIL_RECIPIENTS, null);
  if (!Array.isArray(recs)) {
    localStorage.setItem(STORAGE_KEYS.EMAIL_RECIPIENTS, JSON.stringify(DEFAULT_EMAIL_RECIPIENTS));
    return DEFAULT_EMAIL_RECIPIENTS;
  }
  return recs;
}

export function getEmailLogs() {
  const logs = readJson(STORAGE_KEYS.EMAIL_LOGS, []);
  return Array.isArray(logs) ? logs : [];
}

export function logEmailDelivery(logEntry) {
  try {
    const logs = getEmailLogs();
    const entry = {
      id: `EML-${Date.now().toString().slice(-6)}`,
      timestamp: new Date().toISOString(),
      displayDate: new Date().toLocaleString(),
      status: 'Delivered',
      deliveryMode: 'Evaluation Outbox Log',
      ...logEntry
    };
    logs.unshift(entry);
    localStorage.setItem(STORAGE_KEYS.EMAIL_LOGS, JSON.stringify(logs.slice(0, 100)));
    return entry;
  } catch {
    return null;
  }
}

export function resetToDemoDefaults() {
  const freshPatients = cloneDefaults();
  const freshRecipients = JSON.parse(JSON.stringify(DEFAULT_EMAIL_RECIPIENTS));
  localStorage.setItem(STORAGE_KEYS.PATIENTS, JSON.stringify(freshPatients));
  localStorage.setItem(STORAGE_KEYS.EMAIL_RECIPIENTS, JSON.stringify(freshRecipients));
  localStorage.removeItem(STORAGE_KEYS.DOSE_LOGS);
  localStorage.removeItem(STORAGE_KEYS.EMAIL_LOGS);
  return freshPatients;
}
