export const DOCTORS = [
  {
    name: "Dr. Manav Sharma",
    specialty: "Cardiology",
    rating: "4.9",
    initials: "MS",
    description:
      "Specializing in preventive cardiology, hypertension care, and heart failure management with personalized care.",
    treats: ["Hypertension", "Coronary Artery Disease", "Arrhythmia", "High Cholesterol"],
    next: "Today",
    location: "Main Campus",
    department: "Cardiovascular Care Center - Suite 4B",
    experience: "14+ Years Experience",
    education: "MD, AIIMS • Fellowship in Interventional Cardiology",
    languages: "English, Hindi"
  },
  {
    name: "Dr. Jatin Garg",
    specialty: "Neurology",
    rating: "4.8",
    initials: "JG",
    description:
      "Expert in general medicine, metabolic care, and neurological diagnostics with patient-centered care.",
    treats: ["Migraine", "Epilepsy", "Peripheral Neuropathy", "Vertigo"],
    next: "Tomorrow",
    location: "Telehealth & Main Campus",
    department: "Neurology & Brain Health Wing - Room 204",
    experience: "11+ Years Experience",
    education: "MD, Maulana Azad Medical College • Clinical Fellowship",
    languages: "English, Hindi"
  },
  {
    name: "Dr. Meera Kapoor",
    specialty: "Endocrinology",
    rating: "4.9",
    initials: "MK",
    description:
      "Focused on diabetes management, thyroid disorders, PCOS, and long-term metabolic and hormonal balance.",
    treats: ["Type 2 Diabetes", "Hypothyroidism", "PCOS", "Metabolic Syndrome"],
    next: "Today",
    location: "Diabetes & Metabolism Institute",
    department: "Diabetes & Metabolism Institute - Suite 3",
    experience: "12+ Years Experience",
    education: "DM Endocrinology, PGIMER • Clinical Research Fellow",
    languages: "English, Hindi, Punjabi"
  },
  {
    name: "Dr. Rohan Malhotra",
    specialty: "Pulmonology",
    rating: "4.8",
    initials: "RM",
    description:
      "Treats chronic respiratory illnesses, asthma, COPD, allergic rhinitis, and sleep-related breathing disorders.",
    treats: ["Asthma", "COPD", "Allergic Rhinitis", "Sleep Apnea"],
    next: "Tomorrow",
    location: "Respiratory Care Wing",
    department: "Pulmonary & Respiratory Center - Suite 2C",
    experience: "10+ Years Experience",
    education: "MD Pulmonary Medicine, CMC Vellore",
    languages: "English, Hindi"
  },
  {
    name: "Dr. Priya Nair",
    specialty: "Dermatology",
    rating: "4.9",
    initials: "PN",
    description:
      "Provides evidence-based care for eczema, psoriasis, acne, skin allergies, and chronic dermatologic conditions.",
    treats: ["Eczema", "Psoriasis", "Acne Vulgaris", "Allergic Dermatitis"],
    next: "Today",
    location: "Telehealth & Outpatient Clinic",
    department: "Dermatology & Allergy Clinic - Room 112",
    experience: "9+ Years Experience",
    education: "MD Dermatology, KEM Hospital Mumbai",
    languages: "English, Hindi, Malayalam"
  },
  {
    name: "Dr. Arjun Verma",
    specialty: "Orthopedics",
    rating: "4.7",
    initials: "AV",
    description:
      "Specializes in joint pain, osteoarthritis, sports injuries, ACL rehabilitation, and spine mobility care.",
    treats: ["Osteoarthritis", "ACL & Sports Injury", "Lower Back Pain", "Vitamin D Deficiency"],
    next: "Thu, 10:30 AM",
    location: "Sports Rehab Center",
    department: "Orthopedics & Sports Rehab Center - Suite 1A",
    experience: "13+ Years Experience",
    education: "MS Orthopedics • Fellowship in Sports Medicine",
    languages: "English, Hindi"
  },
  {
    name: "Dr. Sneha Kulkarni",
    specialty: "Gastroenterology",
    rating: "4.8",
    initials: "SK",
    description:
      "Dedicated to digestive wellness, acid reflux (GERD), irritable bowel syndrome, and liver health management.",
    treats: ["GERD (Acid Reflux)", "Irritable Bowel Syndrome", "Gastritis", "Fatty Liver"],
    next: "Tomorrow",
    location: "Digestive Health Unit",
    department: "Gastroenterology & Liver Care - Room 305",
    experience: "11+ Years Experience",
    education: "DM Gastroenterology, Seth GS Medical College",
    languages: "English, Hindi, Marathi"
  },
  {
    name: "Dr. Vikramaditya Rao",
    specialty: "Pediatrics",
    rating: "4.9",
    initials: "VR",
    description:
      "Comprehensive pediatric care covering childhood respiratory infections, immunizations, allergies, and nutrition.",
    treats: ["Pediatric Asthma", "Childhood Infections", "Fever & Viral Care", "Growth & Nutrition"],
    next: "Today",
    location: "Family & Child Care Wing",
    department: "Pediatrics & Adolescent Care - Suite 108",
    experience: "15+ Years Experience",
    education: "MD Pediatrics, JIPMER • Pediatric Allergy Certification",
    languages: "English, Hindi, Telugu"
  }
];

export const DOCTOR_SPECIALTIES = Array.from(
  new Set(DOCTORS.map((doctor) => doctor.specialty))
);
