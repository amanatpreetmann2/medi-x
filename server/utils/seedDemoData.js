import User from '../models/User.js';
import Appointment from '../models/Appointment.js';
import Medication from '../models/Medication.js';
import HealthRecord from '../models/HealthRecord.js';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function buildVitalTrendRecords(userId, seriesMap) {
  const docs = [];
  const now = Date.now();

  const configs = [
    { metricType: 'heart', unit: 'bpm', status: 'Optimal Range', values: seriesMap.heart },
    { metricType: 'bp', unit: 'mmHg', status: 'Normal', values: seriesMap.bp, diastolic: 80 },
    { metricType: 'glucose', unit: 'mg/dL', status: 'Normal Fasting', values: seriesMap.glucose },
    { metricType: 'steps', unit: 'steps', status: 'Daily Goal', values: seriesMap.steps }
  ];

  for (const cfg of configs) {
    cfg.values.forEach((val, idx) => {
      docs.push({
        user: userId,
        recordType: 'vital',
        metricType: cfg.metricType,
        value: val,
        systolic: cfg.metricType === 'bp' ? val : null,
        diastolic: cfg.metricType === 'bp' ? cfg.diastolic : null,
        displayValue: cfg.metricType === 'bp' ? `${val}/${cfg.diastolic} mmHg` : `${val} ${cfg.unit}`,
        unit: cfg.unit,
        label: DAYS[idx],
        status: cfg.status,
        recordedAt: new Date(now - (6 - idx) * 86400000),
        isDemoData: true
      });
    });
  }
  return docs;
}

/**
 * Seeds starter demonstration vitals & welcome record for newly registered users.
 */
export async function seedStarterRecordsForUser(userDoc) {
  const vitalDocs = buildVitalTrendRecords(userDoc._id, {
    heart: [69, 73, 71, 75, 72, 70, 72],
    bp: [118, 122, 120, 121, 119, 120, 120],
    glucose: [92, 96, 94, 97, 95, 93, 94],
    steps: [7100, 8200, 8900, 7600, 8450, 9600, 8400]
  });

  await HealthRecord.insertMany([
    ...vitalDocs,
    {
      user: userDoc._id,
      recordType: 'report',
      category: 'Baseline Screening',
      title: 'Initial Portal Onboarding Health Check (Demo)',
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
      doctor: 'Dr. Manav Sharma',
      initials: 'MS',
      status: 'NORMAL',
      type: 'normal-report',
      summary: 'Sample demonstration baseline record created on account registration. Update with clinical reports as needed.',
      isDemoData: true
    }
  ]);
}

const DEMO_PATIENTS_SEED = [
  {
    profile: {
      patientId: 'MX-1001',
      name: 'Kabir Patel',
      email: 'kabir.patel@medix.com',
      password: 'MedixPatient2026!',
      age: 45,
      dob: '1981-05-14',
      gender: 'Male',
      phone: '+1 (555) 234-5678',
      bloodGroup: 'B+',
      address: '742 Heritage Boulevard, Edison, NJ 08820',
      primaryPhysician: 'Dr. Manav Sharma, MD (Cardiologist)',
      emergencyContact: { name: 'Priya Patel', relationship: 'Spouse', phone: '+1 (555) 901-2345' },
      knownAllergies: [
        { allergen: 'Penicillin', severity: 'Moderate', reaction: 'Diffuse cutaneous rash & pruritus' },
        { allergen: 'Peanuts', severity: 'Severe', reaction: 'Anaphylaxis - Epipen prescribed' }
      ],
      chronicConditions: [
        'Hypertension (Stage 1)',
        'Mild Intermittent Asthma',
        'Seasonal Allergic Rhinitis',
        'Vitamin D Deficiency'
      ],
      medicalHistory: 'Fictional demo profile: Diagnosed with essential hypertension in 2021. Controlled with Lisinopril. Childhood asthma.',
      vitals: {
        bp: '124/82 mmHg',
        bpStatus: 'Normal (Controlled)',
        pulse: '72 bpm',
        spo2: '98%',
        temp: '98.6 °F',
        glucose: '94 mg/dL',
        weight: '74 kg (163 lbs)',
        bmi: '24.2 kg/m²',
        isDemoData: true
      },
      notifications: [
        {
          id: 'notif_101',
          category: 'appointment',
          title: 'Upcoming Cardiology Appointment',
          message: 'Your follow-up with Dr. Manav Sharma is scheduled for Nov 04, 2026 at 10:00 AM.',
          timestamp: '2 hours ago',
          read: false,
          priority: 'high'
        },
        {
          id: 'notif_102',
          category: 'medication',
          title: 'Evening Medication Reminder',
          message: 'Atorvastatin 20mg is scheduled for 7:30 PM today.',
          timestamp: '5 hours ago',
          read: false,
          priority: 'medium'
        }
      ],
      isDemoAccount: true
    },
    medications: [
      {
        name: 'Lisinopril',
        dosage: '10mg',
        unit: '1 tablet daily',
        period: 'Morning',
        time: '8:00 AM',
        instructions: 'Take with food and full glass of water. Do not skip doses.',
        doctor: 'Dr. Manav Sharma',
        specialty: 'Cardiology',
        rxNumber: 'RX-492019',
        refillsRemaining: 3,
        purpose: 'Blood Pressure Control',
        taken: true,
        takenTime: '8:15 AM'
      },
      {
        name: 'Albuterol Inhaler (Ventolin HFA)',
        dosage: '90mcg',
        unit: '2 puffs',
        period: 'Morning',
        time: '8:30 AM',
        instructions: 'Rinse mouth with water following use.',
        doctor: 'Dr. Jatin Garg',
        specialty: 'Pulmonology',
        rxNumber: 'RX-881920',
        refillsRemaining: 2,
        purpose: 'Asthma Maintenance',
        taken: true,
        takenTime: '8:35 AM'
      },
      {
        name: 'Daily Multivitamin + Zinc',
        dosage: 'Standard',
        unit: '1 softgel',
        period: 'Afternoon',
        time: '1:00 PM',
        instructions: 'Take with midday meal.',
        doctor: 'Dr. Jatin Garg',
        specialty: 'Internal Medicine',
        rxNumber: 'RX-339102',
        refillsRemaining: 5,
        purpose: 'General Wellness',
        taken: false
      },
      {
        name: 'Atorvastatin (Lipitor)',
        dosage: '20mg',
        unit: '1 tablet',
        period: 'Evening',
        time: '7:30 PM',
        instructions: 'Take with water after dinner. Avoid grapefruit juice.',
        doctor: 'Dr. Manav Sharma',
        specialty: 'Cardiology',
        rxNumber: 'RX-492022',
        refillsRemaining: 4,
        purpose: 'Cholesterol & Lipid Management',
        taken: false
      },
      {
        name: 'Magnesium Glycinate',
        dosage: '200mg',
        unit: '1 capsule',
        period: 'Night',
        time: '10:00 PM',
        instructions: 'Take 30 minutes before bedtime with water.',
        doctor: 'Dr. Manav Sharma',
        specialty: 'Cardiology',
        rxNumber: 'RX-119204',
        refillsRemaining: 6,
        purpose: 'Musculoskeletal Relaxation',
        taken: false
      },
      {
        name: 'Montelukast (Singulair)',
        dosage: '10mg',
        unit: '1 tablet',
        period: 'Night',
        time: '9:30 PM',
        instructions: 'Take once daily at night for airway and allergy protection.',
        doctor: 'Dr. Rohan Malhotra',
        specialty: 'Pulmonology',
        rxNumber: 'RX-540281',
        refillsRemaining: 4,
        purpose: 'Allergic Rhinitis & Asthma Prevention',
        taken: false
      },
      {
        name: 'Cholecalciferol (Vitamin D3)',
        dosage: '2000 IU',
        unit: '1 softgel',
        period: 'Afternoon',
        time: '1:30 PM',
        instructions: 'Take after lunch for optimal absorption.',
        doctor: 'Dr. Arjun Verma',
        specialty: 'Orthopedics',
        rxNumber: 'RX-540319',
        refillsRemaining: 5,
        purpose: 'Vitamin D Deficiency & Bone Health',
        taken: true,
        takenTime: '1:40 PM'
      }
    ],
    appointments: [
      {
        doctor: 'Dr. Manav Sharma',
        specialty: 'Cardiology',
        date: '2026-11-04',
        month: 'NOV',
        day: '04',
        time: '10:00 AM',
        department: 'Cardiovascular Care Center - Suite 4B',
        status: 'Upcoming',
        visitType: 'In-Person Consultation',
        reason: 'Hypertension 3-Month Follow-up & BP Monitoring',
        notes: 'Please bring your 14-day home blood pressure logbook.',
        initials: 'MS'
      },
      {
        doctor: 'Dr. Jatin Garg',
        specialty: 'Neurology & Pulmonology',
        date: '2026-11-18',
        month: 'NOV',
        day: '18',
        time: '02:30 PM',
        department: 'Specialty Health Clinic - Room 208',
        status: 'Upcoming',
        visitType: 'Diagnostic Check',
        reason: 'Annual Respiratory & Neurological Review',
        notes: 'Refrain from caffeine 4 hours prior.',
        initials: 'JG'
      },
      {
        doctor: 'Dr. Manav Sharma',
        specialty: 'Cardiology',
        date: '2026-09-12',
        month: 'SEP',
        day: '12',
        time: '09:15 AM',
        department: 'Cardiovascular Care Center',
        status: 'Completed',
        visitType: 'Diagnostic ECG',
        reason: 'Baseline Resting 12-Lead Electrocardiogram (ECG)',
        notes: 'Normal sinus rhythm confirmed at 72 bpm.',
        initials: 'MS'
      }
    ],
    reports: [
      {
        recordType: 'report',
        category: 'Blood Work',
        title: 'Comprehensive Metabolic Panel (CMP-14)',
        date: 'Oct 12, 2026',
        doctor: 'Dr. Jatin Garg',
        initials: 'JG',
        status: 'NORMAL',
        type: 'normal-report',
        summary: 'Sample demo data: Sodium 139 mEq/L, Potassium 4.1 mEq/L, Creatinine 0.85 mg/dL within optimal limits.',
        isDemoData: true
      },
      {
        recordType: 'report',
        category: 'Diagnostic Imaging',
        title: 'Chest Radiograph (PA & Lateral)',
        date: 'Sep 28, 2026',
        doctor: 'Dr. Jatin Garg',
        initials: 'JG',
        status: 'NORMAL',
        type: 'normal-report',
        summary: 'Sample demo data: Lungs clear bilaterally. Cardiothoracic ratio normal (<50%).',
        isDemoData: true
      },
      {
        recordType: 'report',
        category: 'Lipid Panel',
        title: 'Fasting Lipid & Cholesterol Panel',
        date: 'Sep 12, 2026',
        doctor: 'Dr. Manav Sharma',
        initials: 'MS',
        status: 'REVIEWED',
        type: 'review-report',
        summary: 'Sample demo data: Total Cholesterol 198 mg/dL, HDL 56 mg/dL, LDL 118 mg/dL.',
        isDemoData: true
      }
    ],
    trends: {
      heart: [68, 74, 71, 78, 72, 70, 72],
      bp: [120, 124, 122, 126, 124, 121, 124],
      glucose: [92, 98, 94, 99, 95, 93, 94],
      steps: [7200, 8100, 9300, 7900, 8450, 10200, 8450]
    }
  },
  {
    profile: {
      patientId: 'MX-1002',
      name: 'Ananya Singh',
      email: 'ananya.singh@medix.com',
      password: 'MedixPatient2026!',
      age: 38,
      dob: '1988-09-22',
      gender: 'Female',
      phone: '+1 (555) 789-0123',
      bloodGroup: 'O+',
      address: '1428 Elm Creek Road, Austin, TX 78701',
      primaryPhysician: 'Dr. Jatin Garg, MD (Endocrinologist)',
      emergencyContact: { name: 'Rohan Singh', relationship: 'Spouse', phone: '+1 (555) 432-1098' },
      knownAllergies: [
        { allergen: 'Sulfa Antibiotics', severity: 'Moderate', reaction: 'Generalized hives' }
      ],
      chronicConditions: [
        'Type 2 Diabetes Mellitus',
        'Hyperlipidemia',
        'Hypothyroidism',
        'Gastroesophageal Reflux Disease (GERD)'
      ],
      medicalHistory: 'Fictional demo profile: Managed with Metformin ER and lifestyle modifications.',
      vitals: {
        bp: '122/78 mmHg',
        bpStatus: 'Normal (Controlled)',
        pulse: '74 bpm',
        spo2: '98%',
        temp: '98.4 °F',
        glucose: '124 mg/dL',
        weight: '62 kg (136 lbs)',
        bmi: '23.4 kg/m²',
        isDemoData: true
      },
      notifications: [
        {
          id: 'notif_201',
          category: 'appointment',
          title: 'Upcoming Endocrinology Consultation',
          message: 'Your HbA1c review with Dr. Jatin Garg is set for Nov 08 at 11:15 AM.',
          timestamp: '1 day ago',
          read: false,
          priority: 'high'
        }
      ],
      isDemoAccount: true
    },
    medications: [
      {
        name: 'Metformin HCl Extended-Release',
        dosage: '1000mg',
        unit: '1 tablet',
        period: 'Morning',
        time: '8:00 AM',
        instructions: 'Take with breakfast.',
        doctor: 'Dr. Jatin Garg',
        specialty: 'Endocrinology',
        rxNumber: 'RX-772019',
        refillsRemaining: 5,
        purpose: 'Glycemic Regulation',
        taken: true,
        takenTime: '8:05 AM'
      },
      {
        name: 'Rosuvastatin (Crestor)',
        dosage: '10mg',
        unit: '1 tablet',
        period: 'Evening',
        time: '8:00 PM',
        instructions: 'Take with water following dinner.',
        doctor: 'Dr. Manav Sharma',
        specialty: 'Cardiology',
        rxNumber: 'RX-663910',
        refillsRemaining: 2,
        purpose: 'Cardiovascular Risk Reduction',
        taken: false
      },
      {
        name: 'Levothyroxine Sodium',
        dosage: '50mcg',
        unit: '1 tablet',
        period: 'Morning',
        time: '6:45 AM',
        instructions: 'Take on an empty stomach 30–45 minutes before breakfast.',
        doctor: 'Dr. Meera Kapoor',
        specialty: 'Endocrinology',
        rxNumber: 'RX-772410',
        refillsRemaining: 5,
        purpose: 'Hypothyroidism Hormone Replacement',
        taken: true,
        takenTime: '6:50 AM'
      },
      {
        name: 'Pantoprazole (Protonix)',
        dosage: '40mg',
        unit: '1 delayed-release tablet',
        period: 'Morning',
        time: '7:15 AM',
        instructions: 'Swallow whole 30 minutes before breakfast.',
        doctor: 'Dr. Sneha Kulkarni',
        specialty: 'Gastroenterology',
        rxNumber: 'RX-772588',
        refillsRemaining: 3,
        purpose: 'Acid Reflux & GERD Relief',
        taken: false
      },
      {
        name: 'Sitagliptin (Januvia)',
        dosage: '100mg',
        unit: '1 tablet',
        period: 'Afternoon',
        time: '1:00 PM',
        instructions: 'Take once daily with midday meal.',
        doctor: 'Dr. Meera Kapoor',
        specialty: 'Endocrinology',
        rxNumber: 'RX-772690',
        refillsRemaining: 4,
        purpose: 'Post-Meal Glycemic Control',
        taken: false
      }
    ],
    appointments: [
      {
        doctor: 'Dr. Jatin Garg',
        specialty: 'Endocrinology',
        date: '2026-11-08',
        month: 'NOV',
        day: '08',
        time: '11:15 AM',
        department: 'Diabetes & Metabolism Institute - Suite 3',
        status: 'Upcoming',
        visitType: 'Consultation & Review',
        reason: 'Quarterly HbA1c & Diabetic Care Assessment',
        notes: 'Fasting blood draw scheduled 45 minutes prior.',
        initials: 'JG'
      },
      {
        doctor: 'Dr. Manav Sharma',
        specialty: 'Cardiology',
        date: '2026-11-22',
        month: 'NOV',
        day: '22',
        time: '09:00 AM',
        department: 'Cardiovascular Care Center',
        status: 'Upcoming',
        visitType: 'Follow-up Evaluation',
        reason: 'Preventive Lipid & Vascular Screening',
        initials: 'MS'
      }
    ],
    reports: [
      {
        recordType: 'report',
        category: 'Endocrinology',
        title: 'Glycated Hemoglobin (HbA1c) & Glucose Panel',
        date: 'Oct 08, 2026',
        doctor: 'Dr. Jatin Garg',
        initials: 'JG',
        status: 'NORMAL',
        type: 'normal-report',
        summary: 'Sample demo data: HbA1c 7.1%, Fasting Blood Glucose 124 mg/dL.',
        isDemoData: true
      }
    ],
    trends: {
      heart: [72, 76, 74, 75, 73, 74, 74],
      bp: [120, 122, 121, 124, 122, 119, 122],
      glucose: [128, 122, 125, 130, 124, 121, 124],
      steps: [6400, 7500, 8100, 7800, 8200, 9100, 8000]
    }
  },
  {
    profile: {
      patientId: 'MX-1003',
      name: 'Rahul Mehta',
      email: 'rahul.mehta@medix.com',
      password: 'MedixPatient2026!',
      age: 29,
      dob: '1997-03-18',
      gender: 'Male',
      phone: '+1 (555) 456-7890',
      bloodGroup: 'AB+',
      address: '3200 Ocean Boulevard, San Diego, CA 92109',
      primaryPhysician: 'Dr. Manav Sharma, MD (Sports Medicine)',
      emergencyContact: { name: 'Neha Mehta', relationship: 'Sister', phone: '+1 (555) 876-5432' },
      knownAllergies: [],
      chronicConditions: [
        'Post-ACL Reconstruction (Rehab Phase 3)',
        'Iron Deficiency Anemia',
        'Episodic Migraine',
        'Mild Eczema'
      ],
      medicalHistory: 'Fictional demo profile: Post-ACL rehab with physical therapy.',
      vitals: {
        bp: '118/76 mmHg',
        bpStatus: 'Optimal',
        pulse: '66 bpm',
        spo2: '99%',
        temp: '98.6 °F',
        glucose: '88 mg/dL',
        weight: '72 kg (158 lbs)',
        bmi: '22.4 kg/m²',
        isDemoData: true
      },
      notifications: [
        {
          id: 'notif_301',
          category: 'appointment',
          title: 'Rehab Assessment Scheduled',
          message: 'Post-ACL functional test with Dr. Manav Sharma on Nov 12 at 4:00 PM.',
          timestamp: '1 day ago',
          read: false,
          priority: 'high'
        }
      ],
      isDemoAccount: true
    },
    medications: [
      {
        name: 'Ferrous Sulfate',
        dosage: '325mg',
        unit: '1 tablet',
        period: 'Morning',
        time: '7:30 AM',
        instructions: 'Take on empty stomach with Vitamin C.',
        doctor: 'Dr. Jatin Garg',
        specialty: 'Hematology',
        rxNumber: 'RX-884102',
        refillsRemaining: 1,
        purpose: 'Iron Therapy',
        taken: true,
        takenTime: '7:40 AM'
      },
      {
        name: 'Calcium Citrate + Vitamin D3',
        dosage: '600mg / 400 IU',
        unit: '1 caplet',
        period: 'Evening',
        time: '7:00 PM',
        instructions: 'Take with dinner.',
        doctor: 'Dr. Manav Sharma',
        specialty: 'Orthopedics',
        rxNumber: 'RX-119842',
        refillsRemaining: 4,
        purpose: 'Bone Mineral Density',
        taken: false
      },
      {
        name: 'Naproxen Sodium',
        dosage: '250mg',
        unit: '1 tablet',
        period: 'Evening',
        time: '7:30 PM',
        instructions: 'Take with dinner to reduce joint inflammation.',
        doctor: 'Dr. Arjun Verma',
        specialty: 'Orthopedics',
        rxNumber: 'RX-119915',
        refillsRemaining: 2,
        purpose: 'Post-ACL Joint Inflammation',
        taken: false
      },
      {
        name: 'Sumatriptan',
        dosage: '50mg',
        unit: '1 tablet',
        period: 'Afternoon',
        time: '2:00 PM',
        instructions: 'Take at the first sign of migraine headache.',
        doctor: 'Dr. Jatin Garg',
        specialty: 'Neurology',
        rxNumber: 'RX-119940',
        refillsRemaining: 3,
        purpose: 'Acute Migraine Relief',
        taken: false
      },
      {
        name: 'Hydrocortisone 1% Cream',
        dosage: 'Topical',
        unit: 'Thin layer',
        period: 'Night',
        time: '9:30 PM',
        instructions: 'Apply thinly to affected skin patches before sleep.',
        doctor: 'Dr. Priya Nair',
        specialty: 'Dermatology',
        rxNumber: 'RX-119972',
        refillsRemaining: 3,
        purpose: 'Mild Eczema Flare Management',
        taken: false
      }
    ],
    appointments: [
      {
        doctor: 'Dr. Manav Sharma',
        specialty: 'Sports Medicine',
        date: '2026-11-12',
        month: 'NOV',
        day: '12',
        time: '04:00 PM',
        department: 'Sports Performance & Rehab Center',
        status: 'Upcoming',
        visitType: 'Rehab Progression Test',
        reason: 'Post-ACL 16-Week Functional Assessment',
        initials: 'MS'
      }
    ],
    reports: [
      {
        recordType: 'report',
        category: 'Hematology',
        title: 'Complete Blood Count (CBC) with Ferritin',
        date: 'Oct 02, 2026',
        doctor: 'Dr. Jatin Garg',
        initials: 'JG',
        status: 'NORMAL',
        type: 'normal-report',
        summary: 'Sample demo data: Hemoglobin 13.2 g/dL, Ferritin 38 ng/mL.',
        isDemoData: true
      }
    ],
    trends: {
      heart: [64, 66, 65, 68, 66, 65, 66],
      bp: [116, 118, 117, 120, 118, 116, 118],
      glucose: [86, 89, 88, 90, 88, 87, 88],
      steps: [8500, 9200, 9800, 8900, 9400, 10800, 9500]
    }
  }
];

/**
 * Seed fictional demo patient accounts & records into MongoDB if not already present.
 */
export async function seedDemoPatientsIfMissing() {
  for (const item of DEMO_PATIENTS_SEED) {
    const existing = await User.findOne({ email: item.profile.email });
    if (existing) {
      const existingConditions = new Set(
        (existing.chronicConditions || []).map((c) => c.toLowerCase())
      );
      const missingConditions = (item.profile.chronicConditions || []).filter(
        (c) => !existingConditions.has(c.toLowerCase())
      );
      if (missingConditions.length) {
        await User.updateOne(
          { _id: existing._id },
          { $addToSet: { chronicConditions: { $each: missingConditions } } }
        );
      }

      if (item.medications?.length) {
        const currentMeds = await Medication.find({ user: existing._id }).select('name');
        const currentNames = new Set(currentMeds.map((m) => m.name.toLowerCase()));
        const remainingSlots = Math.max(0, 10 - currentMeds.length);
        const medsToInsert = item.medications
          .filter((m) => !currentNames.has(m.name.toLowerCase()))
          .slice(0, remainingSlots)
          .map((m) => ({ ...m, user: existing._id }));
        if (medsToInsert.length) {
          await Medication.insertMany(medsToInsert);
        }
      }
      continue;
    }

    const user = await User.create(item.profile);

    if (item.medications?.length) {
      await Medication.insertMany(item.medications.map((m) => ({ ...m, user: user._id })));
    }
    if (item.appointments?.length) {
      await Appointment.insertMany(item.appointments.map((a) => ({ ...a, user: user._id })));
    }
    const trendDocs = buildVitalTrendRecords(user._id, item.trends);
    await HealthRecord.insertMany([
      ...item.reports.map((r) => ({ ...r, user: user._id })),
      ...trendDocs
    ]);
  }
}
