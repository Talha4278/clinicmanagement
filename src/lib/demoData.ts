import {
  Patient,
  Appointment,
  Invoice,
  InvoiceItem,
  Examination,
  Treatment,
  Prescription,
  PrescriptionItem,
  InventoryItem,
  Staff,
  StaffRole,
  PaymentMethod,
} from './types';

export const DEMO_ROLE_KEY = 'dentivista_demo_role';

export function isDemoMode(): boolean {
  if (typeof window === 'undefined') return false;
  return !!localStorage.getItem(DEMO_ROLE_KEY);
}

export function getDemoRole(): 'doctor' | 'admin' | 'receptionist' | null {
  if (typeof window === 'undefined') return null;
  return (localStorage.getItem(DEMO_ROLE_KEY) as 'doctor' | 'admin' | 'receptionist') || null;
}

// Dynamic date helpers
const now = new Date();
const todayStr = now.toISOString().split('T')[0];
const yesterdayStr = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];
const tomorrowStr = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];
const inTwoDaysStr = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
const inFiveDaysStr = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
const lastWeekStr = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

export function getRelativeDemoIso(daysAgo: number, hour: number = 11, minute: number = 0): string {
  const d = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

// ─── DEMO STAFF ──────────────────────────────────────────────────────
export const DEMO_STAFF_MEMBERS: Staff[] = [
  {
    id: 'staff-demo-doc',
    user_id: 'user-demo-doc',
    clinic_id: 'clinic-dentivista-01',
    name: 'Dr. Sarah Tariq',
    role: 'doctor',
    email: 'sarah@dentivista.com',
    phone: '+92 300 5551234',
    specialization: 'Lead Dental Surgeon & Implantologist',
    active: true,
    created_at: new Date(now.getTime() - 120 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'staff-demo-admin',
    user_id: 'user-demo-admin',
    clinic_id: 'clinic-dentivista-01',
    name: 'Clinic Administrator',
    role: 'admin',
    email: 'admin@dentivista.com',
    phone: '+92 300 1112233',
    specialization: 'Operations & Management',
    active: true,
    created_at: new Date(now.getTime() - 150 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'staff-demo-rec',
    user_id: 'user-demo-rec',
    clinic_id: 'clinic-dentivista-01',
    name: 'Ayesha Khan',
    role: 'receptionist',
    email: 'reception@dentivista.com',
    phone: '+92 300 4445566',
    specialization: 'Front Desk & Patient Coordinator',
    active: true,
    created_at: new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'staff-demo-doc2',
    user_id: 'user-demo-doc2',
    clinic_id: 'clinic-dentivista-01',
    name: 'Dr. Hamza Malik',
    role: 'doctor',
    email: 'hamza.malik@dentivista.com',
    phone: '+92 300 7778899',
    specialization: 'Consultant Orthodontist',
    active: true,
    created_at: new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000).toISOString(),
  },
];

// ─── DEMO PATIENTS ───────────────────────────────────────────────────
export const DEMO_PATIENTS: Patient[] = [
  {
    id: 'pat-demo-01',
    name: 'Tariq Mehmood',
    email: 'tariq.mehmood@example.com',
    phone: '+92 300 1234567',
    date_of_birth: '1979-05-14',
    gender: 'male',
    blood_group: 'B+',
    address: 'House #45, Block C, Gulshan-e-Iqbal, Multan',
    emergency_contact: 'Wife - 0301-7654321',
    medical_history: 'Hypertension (managed with Amlodipine 5mg). No known drug allergies.',
    notes: 'Sensitive to cold on lower right quadrant. Very cooperative patient.',
    created_at: lastWeekStr,
    updated_at: todayStr,
  },
  {
    id: 'pat-demo-02',
    name: 'Fatima Zahra',
    email: 'fatima.zahra@example.com',
    phone: '+92 321 9876543',
    date_of_birth: '1996-11-22',
    gender: 'female',
    blood_group: 'O+',
    address: 'Flat 4B, Royal Orchard Heights, Multan',
    emergency_contact: 'Brother - 0322-8765432',
    medical_history: 'None reported. Asthmatic (carries Salbutamol inhaler).',
    notes: 'Interested in smile aesthetics & porcelain veneers for anterior diastema.',
    created_at: lastWeekStr,
    updated_at: todayStr,
  },
  {
    id: 'pat-demo-03',
    name: 'Muhammad Bilal',
    email: 'bilal.muhammad@example.com',
    phone: '+92 333 4567890',
    date_of_birth: '1990-08-30',
    gender: 'male',
    blood_group: 'A+',
    address: 'Street 9, Officers Colony, Cantt, Multan',
    emergency_contact: 'Father - 0334-1122334',
    medical_history: 'ALLERGIC TO PENICILLIN. Mild seasonal sinusitis.',
    notes: 'Implant consultation for missing upper left premolar #24.',
    created_at: lastWeekStr,
    updated_at: todayStr,
  },
  {
    id: 'pat-demo-04',
    name: 'Zainab Bibi (Child)',
    email: 'sana.parent@example.com',
    phone: '+92 301 2345678',
    date_of_birth: '2018-03-12',
    gender: 'female',
    blood_group: 'AB+',
    address: 'Sector B, DHA Phase 1, Multan',
    emergency_contact: 'Mother: Sana Bibi - 0301-2345678',
    medical_history: 'No known systemic health conditions or allergies.',
    notes: 'Pediatric checkup for primary molar decay. Very calm during dental examinations.',
    created_at: yesterdayStr,
    updated_at: todayStr,
  },
  {
    id: 'pat-demo-05',
    name: 'Usman Ali',
    email: 'usman.ali99@example.com',
    phone: '+92 345 6789012',
    date_of_birth: '1972-01-19',
    gender: 'male',
    blood_group: 'O-',
    address: 'Model Town, Street 12, Multan',
    emergency_contact: 'Son - 0346-5544332',
    medical_history: 'Type 2 Diabetes (HbA1c 6.8). Regular morning insulin.',
    notes: 'Moderate generalized periodontitis. Needs deep scaling & root planing recall.',
    created_at: lastWeekStr,
    updated_at: todayStr,
  },
];

// ─── DEMO APPOINTMENTS ───────────────────────────────────────────────
export const DEMO_APPOINTMENTS: Appointment[] = [
  {
    id: 'apt-demo-01',
    patient_id: 'pat-demo-01',
    doctor_id: 'staff-demo-doc',
    appointment_date: todayStr,
    appointment_time: '10:00',
    duration_minutes: 45,
    status: 'scheduled',
    procedure: 'Composite Restoration (Tooth #46)',
    notes: 'Class II restoration. Anesthesia recommended.',
    created_at: yesterdayStr,
    updated_at: todayStr,
    patient: DEMO_PATIENTS[0],
    doctor: DEMO_STAFF_MEMBERS[0],
  },
  {
    id: 'apt-demo-02',
    patient_id: 'pat-demo-03',
    doctor_id: 'staff-demo-doc',
    appointment_date: todayStr,
    appointment_time: '11:30',
    duration_minutes: 60,
    status: 'scheduled',
    procedure: 'Titanium Dental Implant Consultation',
    notes: 'Review CBCT 3D scan and discuss bone grafting.',
    created_at: yesterdayStr,
    updated_at: todayStr,
    patient: DEMO_PATIENTS[2],
    doctor: DEMO_STAFF_MEMBERS[0],
  },
  {
    id: 'apt-demo-03',
    patient_id: 'pat-demo-02',
    doctor_id: 'staff-demo-doc',
    appointment_date: todayStr,
    appointment_time: '14:00',
    duration_minutes: 40,
    status: 'completed',
    procedure: 'Ultrasonic Scaling & Polishing',
    notes: 'Procedure went smoothly. Post-care instructions delivered.',
    created_at: yesterdayStr,
    updated_at: todayStr,
    patient: DEMO_PATIENTS[1],
    doctor: DEMO_STAFF_MEMBERS[0],
  },
  {
    id: 'apt-demo-04',
    patient_id: 'pat-demo-04',
    doctor_id: 'staff-demo-doc',
    appointment_date: tomorrowStr,
    appointment_time: '15:30',
    duration_minutes: 30,
    status: 'scheduled',
    procedure: 'Pediatric Preventive Sealants (#54, #64)',
    notes: 'Child friendly appointment. Give reward sticker after.',
    created_at: yesterdayStr,
    updated_at: todayStr,
    patient: DEMO_PATIENTS[3],
    doctor: DEMO_STAFF_MEMBERS[0],
  },
  {
    id: 'apt-demo-05',
    patient_id: 'pat-demo-05',
    doctor_id: 'staff-demo-doc',
    appointment_date: yesterdayStr,
    appointment_time: '11:00',
    duration_minutes: 45,
    status: 'no_show',
    procedure: 'Gingival Deep Cleaning & Root Planing',
    notes: 'Patient was unreachable. Sent WhatsApp reschedule message.',
    created_at: lastWeekStr,
    updated_at: yesterdayStr,
    patient: DEMO_PATIENTS[4],
    doctor: DEMO_STAFF_MEMBERS[0],
  },
  {
    id: 'apt-demo-06',
    patient_id: 'pat-demo-01',
    doctor_id: 'staff-demo-doc',
    appointment_date: inTwoDaysStr,
    appointment_time: '16:00',
    duration_minutes: 45,
    status: 'scheduled',
    procedure: 'Zirconia Crown Placement (#25)',
    notes: 'Crown received from dental lab with verified margins.',
    created_at: yesterdayStr,
    updated_at: todayStr,
    patient: DEMO_PATIENTS[0],
    doctor: DEMO_STAFF_MEMBERS[0],
  },
  {
    id: 'apt-demo-07',
    patient_id: 'pat-demo-02',
    doctor_id: 'staff-demo-doc2',
    appointment_date: inFiveDaysStr,
    appointment_time: '12:00',
    duration_minutes: 30,
    status: 'scheduled',
    procedure: 'Orthodontic Alignment Consultation',
    notes: 'Clear aligners evaluation with Dr. Hamza Malik.',
    created_at: todayStr,
    updated_at: todayStr,
    patient: DEMO_PATIENTS[1],
    doctor: DEMO_STAFF_MEMBERS[3],
  },
];

// ─── DEMO DENTAL EXAMINATIONS ────────────────────────────────────────
export const DEMO_EXAMINATIONS: Examination[] = [
  {
    id: 'exam-demo-01',
    patient_id: 'pat-demo-01',
    doctor_id: 'staff-demo-doc',
    examination_date: lastWeekStr,
    dentition_type: 'adult',
    chief_complaint: 'Severe throbbing pain and hot/cold sensitivity on lower right tooth #46.',
    gingival_condition: 'Localized marginal inflammation & bleeding at #46',
    plaque_level: 'Moderate',
    soft_tissue_notes: 'Oral mucosa, palate, and tongue appear healthy without ulcerations.',
    teeth_findings: {
      '46': {
        toothNumber: '46',
        toothName: 'Lower Right First Molar',
        findings: ['caries'],
        surfaces: ['O', 'D'],
        notes: 'Deep disto-occlusal carious lesion encroaching pulp chamber.',
        updatedAt: lastWeekStr,
      },
      '16': {
        toothNumber: '16',
        toothName: 'Upper Right First Molar',
        findings: ['filling'],
        surfaces: ['O'],
        notes: 'Sound amalgam restoration present, margins intact.',
        updatedAt: lastWeekStr,
      },
      '24': {
        toothNumber: '24',
        toothName: 'Upper Left First Premolar',
        findings: ['rct'],
        surfaces: ['O'],
        notes: 'Completed endodontic treatment, radiographically sound.',
        updatedAt: lastWeekStr,
      },
      '25': {
        toothNumber: '25',
        toothName: 'Upper Left Second Premolar',
        findings: ['crown'],
        surfaces: ['B', 'L', 'M', 'D', 'O'],
        notes: 'Full coverage Zirconia crown.',
        updatedAt: lastWeekStr,
      },
      '36': {
        toothNumber: '36',
        toothName: 'Lower Left First Molar',
        findings: ['implant'],
        surfaces: ['O'],
        notes: 'Titanium implant fixture well-integrated, screw-retained crown.',
        updatedAt: lastWeekStr,
      },
      '18': {
        toothNumber: '18',
        toothName: 'Upper Right Third Molar',
        findings: ['missing'],
        surfaces: [],
        notes: 'Surgically extracted 2 years ago.',
        updatedAt: lastWeekStr,
      },
    },
    clinical_notes: 'Vitality test negative on #46. Percussion sensitive. Treatment plan: Root Canal Treatment followed by PFM or Zirconia crown.',
    treatment_plan_notes: 'Phase 1: RCT #46 + Meds. Phase 2: Core buildup + Crown #46.',
    created_at: lastWeekStr,
    patient: DEMO_PATIENTS[0],
    doctor: DEMO_STAFF_MEMBERS[0],
  },
  {
    id: 'exam-demo-02',
    patient_id: 'pat-demo-04',
    doctor_id: 'staff-demo-doc',
    examination_date: yesterdayStr,
    dentition_type: 'child',
    chief_complaint: 'Mother noticed small brown spot on upper right baby tooth.',
    gingival_condition: 'Healthy pink gingiva',
    plaque_level: 'Mild',
    soft_tissue_notes: 'No aphthous ulcers, healthy frenum attachments.',
    teeth_findings: {
      '54': {
        toothNumber: '54',
        toothName: 'Upper Right First Primary Molar',
        findings: ['caries'],
        surfaces: ['O'],
        notes: 'Superficial enamel-dentin lesion.',
        updatedAt: yesterdayStr,
      },
      '64': {
        toothNumber: '64',
        toothName: 'Upper Left First Primary Molar',
        findings: ['filling'],
        surfaces: ['O'],
        notes: 'Preventive composite pit and fissure sealant.',
        updatedAt: yesterdayStr,
      },
      '75': {
        toothNumber: '75',
        toothName: 'Lower Left Second Primary Molar',
        findings: ['caries'],
        surfaces: ['O'],
        notes: 'Incipient occlusal caries, fluoride treatment indicated.',
        updatedAt: yesterdayStr,
      },
    },
    clinical_notes: 'High caries risk index. Recommended dietary counseling on sugary snacks and twice daily brushing with fluoridated toothpaste.',
    treatment_plan_notes: '1. Glass Ionomer / Composite filling on #54. 2. Topical APF fluoride gel.',
    created_at: yesterdayStr,
    patient: DEMO_PATIENTS[3],
    doctor: DEMO_STAFF_MEMBERS[0],
  },
];

// ─── DEMO TREATMENTS ─────────────────────────────────────────────────
export const DEMO_TREATMENTS: Treatment[] = [
  {
    id: 'trt-demo-01',
    patient_id: 'pat-demo-01',
    doctor_id: 'staff-demo-doc',
    treatment_date: lastWeekStr,
    tooth_number: '46',
    procedure_name: 'Root Canal Treatment (RCT - Molar)',
    cost: 15000,
    status: 'completed',
    notes: 'Access cavity prepared, biomechanical preparation completed with rotary files, obturated with gutta-percha and AH Plus sealer.',
    invoice_id: 'inv-demo-01',
    created_at: lastWeekStr,
    patient: DEMO_PATIENTS[0],
    doctor: DEMO_STAFF_MEMBERS[0],
  },
  {
    id: 'trt-demo-02',
    patient_id: 'pat-demo-01',
    doctor_id: 'staff-demo-doc',
    treatment_date: todayStr,
    tooth_number: '46',
    procedure_name: 'Composite Restoration (Tooth-Colored Filling)',
    cost: 6500,
    status: 'in_progress',
    notes: 'Post-endodontic core restoration using 3M Filtek Z350 XT shade A2.',
    invoice_id: 'inv-demo-01',
    created_at: todayStr,
    patient: DEMO_PATIENTS[0],
    doctor: DEMO_STAFF_MEMBERS[0],
  },
  {
    id: 'trt-demo-03',
    patient_id: 'pat-demo-03',
    doctor_id: 'staff-demo-doc',
    treatment_date: todayStr,
    tooth_number: '24',
    procedure_name: 'Titanium Dental Implant Placement',
    cost: 85000,
    status: 'planned',
    notes: 'Osseointegrated 3.8 x 11.5mm titanium fixture with primary stability >35Ncm.',
    invoice_id: 'inv-demo-02',
    created_at: todayStr,
    patient: DEMO_PATIENTS[2],
    doctor: DEMO_STAFF_MEMBERS[0],
  },
  {
    id: 'trt-demo-04',
    patient_id: 'pat-demo-02',
    doctor_id: 'staff-demo-doc',
    treatment_date: todayStr,
    tooth_number: 'Upper & Lower',
    procedure_name: 'Ultrasonic Scaling & Polishing',
    cost: 5000,
    status: 'completed',
    notes: 'Supragingival and subgingival plaque debridement. Fluoride polishing paste applied.',
    invoice_id: 'inv-demo-03',
    created_at: todayStr,
    patient: DEMO_PATIENTS[1],
    doctor: DEMO_STAFF_MEMBERS[0],
  },
  {
    id: 'trt-demo-05',
    patient_id: 'pat-demo-04',
    doctor_id: 'staff-demo-doc',
    treatment_date: yesterdayStr,
    tooth_number: '54',
    procedure_name: 'Pediatric Composite Restoration',
    cost: 4500,
    status: 'completed',
    notes: 'Minimal cavity prep, bonded with Kerr OptiBond and restorative flowable composite.',
    invoice_id: null,
    created_at: yesterdayStr,
    patient: DEMO_PATIENTS[3],
    doctor: DEMO_STAFF_MEMBERS[0],
  },
];

// ─── DEMO PRESCRIPTIONS ──────────────────────────────────────────────
export const DEMO_PRESCRIPTIONS: (Prescription & { items: PrescriptionItem[] })[] = [
  {
    id: 'pr-demo-01',
    patient_id: 'pat-demo-01',
    doctor_id: 'staff-demo-doc',
    prescription_date: todayStr,
    diagnosis: 'Acute Pulpitis & Post-Endodontic Therapy #46',
    notes: 'Take medications with plenty of water. Avoid hot or extremely cold beverages on the right jaw.',
    created_at: todayStr,
    patient: DEMO_PATIENTS[0],
    doctor: DEMO_STAFF_MEMBERS[0],
    items: [
      {
        id: 'pi-demo-01',
        prescription_id: 'pr-demo-01',
        medicine_name: 'Augmentin (Amoxicillin/Clavulanate) 625mg',
        dosage: '1 Tablet',
        frequency: 'Three times daily (TDS / 8-hourly)',
        duration: '5 Days',
        instructions: 'Take after meals to avoid gastrointestinal upset',
      },
      {
        id: 'pi-demo-02',
        prescription_id: 'pr-demo-01',
        medicine_name: 'Ibuprofen (Brufen) 400mg',
        dosage: '1 Tablet',
        frequency: 'As needed for severe pain (SOS / Max 3x daily)',
        duration: '3 Days',
        instructions: 'Always take after eating food',
      },
      {
        id: 'pi-demo-03',
        prescription_id: 'pr-demo-01',
        medicine_name: 'Chlorhexidine Gluconate 0.2% Mouthwash',
        dosage: '10 ml',
        frequency: 'Twice daily after brushing',
        duration: '7 Days',
        instructions: 'Rinse mouth vigorously for 60 seconds; do not eat or drink for 30 minutes after',
      },
    ],
  },
  {
    id: 'pr-demo-02',
    patient_id: 'pat-demo-03',
    doctor_id: 'staff-demo-doc',
    prescription_date: yesterdayStr,
    diagnosis: 'Pre-Implant Surgical Prophylaxis (Penicillin Allergic)',
    notes: 'Patient has documented Penicillin allergy; Azithromycin prescribed as alternative.',
    created_at: yesterdayStr,
    patient: DEMO_PATIENTS[2],
    doctor: DEMO_STAFF_MEMBERS[0],
    items: [
      {
        id: 'pi-demo-04',
        prescription_id: 'pr-demo-02',
        medicine_name: 'Azithromycin (Azomax) 500mg',
        dosage: '1 Capsule',
        frequency: 'Once daily (OD)',
        duration: '3 Days',
        instructions: 'Take 1 hour before meal or 2 hours after meal',
      },
      {
        id: 'pi-demo-05',
        prescription_id: 'pr-demo-02',
        medicine_name: 'Panadol Extra (Paracetamol 500mg + Caffeine)',
        dosage: '2 Tablets',
        frequency: 'Every 6 to 8 hours as needed',
        duration: '3 Days',
        instructions: 'For mild post-operative discomfort',
      },
    ],
  },
];

// ─── DEMO INVENTORY ITEMS ────────────────────────────────────────────
export const DEMO_INVENTORY: InventoryItem[] = [
  {
    id: 'inv-item-01',
    name: 'Septodont Lignospan 2% Dental Anesthetic Cartridges',
    category: 'Dental Anesthetics',
    sku: 'SKU-LIGNO-01',
    batch_number: 'B2408-091',
    quantity: 4,
    unit: 'boxes',
    min_stock_level: 5, // LOW STOCK TRIGGER!
    cost_price: 3200,
    sale_price: 4500,
    expiry_date: '2027-04-30',
    supplier: 'Septodont Middle East Dist.',
    location: 'Cabinet A - Shelf 1 (Cold storage)',
    notes: 'Lidocaine 2% with Epinephrine 1:100,000. Reorder needed immediately.',
    created_at: lastWeekStr,
    updated_at: todayStr,
  },
  {
    id: 'inv-item-02',
    name: '3M Filtek Z350 XT Universal Restorative Composite (A2)',
    category: 'Restorative Materials',
    sku: 'SKU-FLTK-A2',
    batch_number: '3M-99120',
    quantity: 14,
    unit: 'syringes',
    min_stock_level: 4,
    cost_price: 4800,
    sale_price: 6800,
    expiry_date: '2028-02-15',
    supplier: '3M Oral Care Pakistan',
    location: 'Cabinet B - Shelf 2',
    notes: 'Premium nanohybrid aesthetic composite.',
    created_at: lastWeekStr,
    updated_at: todayStr,
  },
  {
    id: 'inv-item-03',
    name: 'Kerr OptiBond Universal Dental Adhesive (5ml)',
    category: 'Dental Bonding',
    sku: 'SKU-KERR-BOND',
    batch_number: 'KB-5501',
    quantity: 2,
    unit: 'bottles',
    min_stock_level: 3, // LOW STOCK TRIGGER!
    cost_price: 5200,
    sale_price: 7500,
    expiry_date: '2026-11-30',
    supplier: 'Kerr Dental Supplies',
    location: 'Cabinet B - Shelf 3',
    notes: 'Single component self-etch light cure bonding agent.',
    created_at: lastWeekStr,
    updated_at: todayStr,
  },
  {
    id: 'inv-item-04',
    name: 'Medicom Powder-Free Nitrile Examination Gloves (Medium)',
    category: 'PPE & Infection Control',
    sku: 'SKU-GLV-MED-100',
    batch_number: 'MDC-8819',
    quantity: 28,
    unit: 'boxes',
    min_stock_level: 10,
    cost_price: 950,
    sale_price: 1300,
    expiry_date: '2029-08-31',
    supplier: 'Medicom Healthcare',
    location: 'Supply Storage Room 2',
    notes: 'Latex-free, textured fingertips for non-slip grip.',
    created_at: lastWeekStr,
    updated_at: todayStr,
  },
  {
    id: 'inv-item-05',
    name: 'Septodont Dental Needles 27G Long (0.4 x 35mm)',
    category: 'Disposables',
    sku: 'SKU-NDL-27G',
    batch_number: 'SPT-449',
    quantity: 3,
    unit: 'boxes',
    min_stock_level: 5, // LOW STOCK TRIGGER!
    cost_price: 1100,
    sale_price: 1600,
    expiry_date: '2028-06-30',
    supplier: 'Septodont Middle East Dist.',
    location: 'Cabinet A - Shelf 2',
    notes: 'Siliconized stainless steel cannulas. Low stock warning active.',
    created_at: lastWeekStr,
    updated_at: todayStr,
  },
  {
    id: 'inv-item-06',
    name: 'Sterilization Self-Seal Autoclave Pouches 90x230mm',
    category: 'Infection Control',
    sku: 'SKU-PCH-9023',
    batch_number: 'ST-0034',
    quantity: 210,
    unit: 'pouches',
    min_stock_level: 50,
    cost_price: 12,
    sale_price: 25,
    expiry_date: '2030-01-01',
    supplier: 'Medicom Healthcare',
    location: 'Sterilization Room Drawer 1',
    notes: 'Class 4 chemical steam sterilization indicator strips.',
    created_at: lastWeekStr,
    updated_at: todayStr,
  },
];

// ─── DEMO INVOICES ───────────────────────────────────────────────────
export const DEMO_INVOICES: (Invoice & { items: InvoiceItem[] })[] = [
  {
    id: 'inv-demo-01',
    invoice_number: 'INV-2026-001',
    patient_id: 'pat-demo-01',
    doctor_id: 'staff-demo-doc',
    issue_date: todayStr,
    due_date: todayStr,
    subtotal: 21500,
    discount: 0,
    tax: 0,
    total: 21500,
    paid_amount: 21500,
    payment_status: 'paid',
    payment_method: 'card',
    notes: 'Paid in full via Visa debit card. Official clinic tax receipt issued.',
    created_at: getRelativeDemoIso(0, 9, 30),
    updated_at: getRelativeDemoIso(0, 9, 30),
    patient: DEMO_PATIENTS[0],
    doctor: DEMO_STAFF_MEMBERS[0],
    items: [
      {
        id: 'ii-demo-01',
        invoice_id: 'inv-demo-01',
        description: 'Root Canal Treatment (RCT - Molar #46)',
        quantity: 1,
        unit_price: 15000,
        total: 15000,
      },
      {
        id: 'ii-demo-02',
        invoice_id: 'inv-demo-01',
        description: 'Post-Endodontic Composite Restoration (#46)',
        quantity: 1,
        unit_price: 6500,
        total: 6500,
      },
    ],
  },
  {
    id: 'inv-demo-01b',
    invoice_number: 'INV-2026-001B',
    patient_id: 'pat-demo-04',
    doctor_id: 'staff-demo-doc2',
    issue_date: todayStr,
    due_date: todayStr,
    subtotal: 12000,
    discount: 0,
    tax: 0,
    total: 12000,
    paid_amount: 12000,
    payment_status: 'paid',
    payment_method: 'cash',
    notes: 'Orthodontic monthly wire change and elastomeric chain activation.',
    created_at: getRelativeDemoIso(0, 11, 45),
    updated_at: getRelativeDemoIso(0, 11, 45),
    patient: DEMO_PATIENTS[3] || DEMO_PATIENTS[0],
    doctor: DEMO_STAFF_MEMBERS[3] || DEMO_STAFF_MEMBERS[0],
    items: [
      {
        id: 'ii-demo-01b',
        invoice_id: 'inv-demo-01b',
        description: 'Orthodontic Fixed Appliance Maintenance & Wire Alignment',
        quantity: 1,
        unit_price: 12000,
        total: 12000,
      },
    ],
  },
  {
    id: 'inv-demo-01c',
    invoice_number: 'INV-2026-001C',
    patient_id: 'pat-demo-02',
    doctor_id: 'staff-demo-doc',
    issue_date: todayStr,
    due_date: inFiveDaysStr,
    subtotal: 28000,
    discount: 0,
    tax: 0,
    total: 28000,
    paid_amount: 0,
    payment_status: 'pending',
    payment_method: 'card',
    notes: 'All-Ceramic E-Max Aesthetic Crown preparation. Balance pending cementation.',
    created_at: getRelativeDemoIso(0, 15, 15),
    updated_at: getRelativeDemoIso(0, 15, 15),
    patient: DEMO_PATIENTS[1],
    doctor: DEMO_STAFF_MEMBERS[0],
    items: [
      {
        id: 'ii-demo-01c',
        invoice_id: 'inv-demo-01c',
        description: 'IPS E.Max Lithium Disilicate Ceramic Crown (#11)',
        quantity: 1,
        unit_price: 28000,
        total: 28000,
      },
    ],
  },
  {
    id: 'inv-demo-02',
    invoice_number: 'INV-2026-002',
    patient_id: 'pat-demo-03',
    doctor_id: 'staff-demo-doc',
    issue_date: yesterdayStr,
    due_date: inFiveDaysStr,
    subtotal: 85000,
    discount: 0,
    tax: 0,
    total: 85000,
    paid_amount: 40000,
    payment_status: 'partial',
    payment_method: 'bank_transfer',
    notes: 'Advance surgical deposit paid (Rs. 40,000). Remaining balance Rs. 45,000 due upon abutment placement.',
    created_at: getRelativeDemoIso(1, 10, 0),
    updated_at: getRelativeDemoIso(1, 10, 0),
    patient: DEMO_PATIENTS[2],
    doctor: DEMO_STAFF_MEMBERS[0],
    items: [
      {
        id: 'ii-demo-03',
        invoice_id: 'inv-demo-02',
        description: 'Titanium Dental Implant Fixture & Surgical Placement (#24)',
        quantity: 1,
        unit_price: 85000,
        total: 85000,
      },
    ],
  },
  {
    id: 'inv-demo-02b',
    invoice_number: 'INV-2026-002B',
    patient_id: 'pat-demo-01',
    doctor_id: 'staff-demo-doc2',
    issue_date: yesterdayStr,
    due_date: yesterdayStr,
    subtotal: 8500,
    discount: 500,
    tax: 0,
    total: 8000,
    paid_amount: 8000,
    payment_status: 'paid',
    payment_method: 'cash',
    notes: 'Full mouth scaling and deep ultrasonic prophylaxis.',
    created_at: getRelativeDemoIso(1, 14, 30),
    updated_at: getRelativeDemoIso(1, 14, 30),
    patient: DEMO_PATIENTS[0],
    doctor: DEMO_STAFF_MEMBERS[3] || DEMO_STAFF_MEMBERS[0],
    items: [
      {
        id: 'ii-demo-02b',
        invoice_id: 'inv-demo-02b',
        description: 'Ultrasonic Scaling, Root Planing & Air-Flow Polishing',
        quantity: 1,
        unit_price: 8500,
        total: 8500,
      },
    ],
  },
  {
    id: 'inv-demo-03',
    invoice_number: 'INV-2026-003',
    patient_id: 'pat-demo-02',
    doctor_id: 'staff-demo-doc',
    issue_date: lastWeekStr,
    due_date: yesterdayStr,
    subtotal: 18000,
    discount: 0,
    tax: 0,
    total: 18000,
    paid_amount: 0,
    payment_status: 'pending',
    payment_method: 'cash',
    notes: 'Comprehensive Aesthetic Consultation & Diagnostic Mockup. Payment reminder sent via WhatsApp.',
    created_at: getRelativeDemoIso(4, 11, 0),
    updated_at: getRelativeDemoIso(4, 11, 0),
    patient: DEMO_PATIENTS[1],
    doctor: DEMO_STAFF_MEMBERS[0],
    items: [
      {
        id: 'ii-demo-04',
        invoice_id: 'inv-demo-03',
        description: 'Digital Smile Design & Diagnostic Wax-Up Mockup',
        quantity: 1,
        unit_price: 18000,
        total: 18000,
      },
    ],
  },
  {
    id: 'inv-demo-04',
    invoice_number: 'INV-2026-004',
    patient_id: 'pat-demo-03',
    doctor_id: 'staff-demo-doc2',
    issue_date: getRelativeDemoIso(2, 10, 0).split('T')[0],
    due_date: getRelativeDemoIso(2, 10, 0).split('T')[0],
    subtotal: 55000,
    discount: 5000,
    tax: 0,
    total: 50000,
    paid_amount: 50000,
    payment_status: 'paid',
    payment_method: 'bank_transfer',
    notes: 'Clear Aligner Series Stage 1 Fabrication & Delivery.',
    created_at: getRelativeDemoIso(2, 11, 30),
    updated_at: getRelativeDemoIso(2, 11, 30),
    patient: DEMO_PATIENTS[2],
    doctor: DEMO_STAFF_MEMBERS[3] || DEMO_STAFF_MEMBERS[0],
    items: [
      {
        id: 'ii-demo-05',
        invoice_id: 'inv-demo-04',
        description: 'Clear Aligner Phase 1 Setup & Custom Trays (Upper & Lower)',
        quantity: 1,
        unit_price: 55000,
        total: 55000,
      },
    ],
  },
  {
    id: 'inv-demo-05',
    invoice_number: 'INV-2026-005',
    patient_id: 'pat-demo-01',
    doctor_id: 'staff-demo-doc',
    issue_date: getRelativeDemoIso(5, 16, 0).split('T')[0],
    due_date: getRelativeDemoIso(5, 16, 0).split('T')[0],
    subtotal: 35000,
    discount: 0,
    tax: 0,
    total: 35000,
    paid_amount: 35000,
    payment_status: 'paid',
    payment_method: 'card',
    notes: 'In-office Laser Teeth Whitening session with desensitizing varnish application.',
    created_at: getRelativeDemoIso(5, 16, 15),
    updated_at: getRelativeDemoIso(5, 16, 15),
    patient: DEMO_PATIENTS[0],
    doctor: DEMO_STAFF_MEMBERS[0],
    items: [
      {
        id: 'ii-demo-06',
        invoice_id: 'inv-demo-05',
        description: 'Advanced Diode Laser Teeth Whitening (Dual Arch)',
        quantity: 1,
        unit_price: 35000,
        total: 35000,
      },
    ],
  },
  {
    id: 'inv-demo-06',
    invoice_number: 'INV-2026-006',
    patient_id: 'pat-demo-04',
    doctor_id: 'staff-demo-doc',
    issue_date: getRelativeDemoIso(9, 12, 0).split('T')[0],
    due_date: getRelativeDemoIso(9, 12, 0).split('T')[0],
    subtotal: 24000,
    discount: 0,
    tax: 0,
    total: 24000,
    paid_amount: 24000,
    payment_status: 'paid',
    payment_method: 'card',
    notes: 'Surgical impaction extraction with suture placement.',
    created_at: getRelativeDemoIso(9, 12, 45),
    updated_at: getRelativeDemoIso(9, 12, 45),
    patient: DEMO_PATIENTS[3] || DEMO_PATIENTS[0],
    doctor: DEMO_STAFF_MEMBERS[0],
    items: [
      {
        id: 'ii-demo-07',
        invoice_id: 'inv-demo-06',
        description: 'Surgical Transalveolar Extraction (Impacted Wisdom Tooth #38)',
        quantity: 1,
        unit_price: 24000,
        total: 24000,
      },
    ],
  },
  {
    id: 'inv-demo-07',
    invoice_number: 'INV-2026-007',
    patient_id: 'pat-demo-02',
    doctor_id: 'staff-demo-doc2',
    issue_date: getRelativeDemoIso(14, 15, 0).split('T')[0],
    due_date: getRelativeDemoIso(14, 15, 0).split('T')[0],
    subtotal: 16000,
    discount: 0,
    tax: 0,
    total: 16000,
    paid_amount: 16000,
    payment_status: 'paid',
    payment_method: 'cash',
    notes: 'Pediatric pulpotomy and stainless steel crown restoration.',
    created_at: getRelativeDemoIso(14, 15, 20),
    updated_at: getRelativeDemoIso(14, 15, 20),
    patient: DEMO_PATIENTS[1],
    doctor: DEMO_STAFF_MEMBERS[3] || DEMO_STAFF_MEMBERS[0],
    items: [
      {
        id: 'ii-demo-08',
        invoice_id: 'inv-demo-07',
        description: 'Pediatric Pulpotomy & Preformed Crown Placement (#85)',
        quantity: 1,
        unit_price: 16000,
        total: 16000,
      },
    ],
  },
  {
    id: 'inv-demo-08',
    invoice_number: 'INV-2026-008',
    patient_id: 'pat-demo-03',
    doctor_id: 'staff-demo-doc',
    issue_date: getRelativeDemoIso(21, 10, 0).split('T')[0],
    due_date: getRelativeDemoIso(21, 10, 0).split('T')[0],
    subtotal: 48000,
    discount: 0,
    tax: 0,
    total: 48000,
    paid_amount: 48000,
    payment_status: 'paid',
    payment_method: 'bank_transfer',
    notes: '3-Unit Zirconia Fixed Partial Denture Bridge (#14-#16).',
    created_at: getRelativeDemoIso(21, 10, 15),
    updated_at: getRelativeDemoIso(21, 10, 15),
    patient: DEMO_PATIENTS[2],
    doctor: DEMO_STAFF_MEMBERS[0],
    items: [
      {
        id: 'ii-demo-09',
        invoice_id: 'inv-demo-08',
        description: 'High-Translucency Multi-Layered Zirconia Bridge (3 Units)',
        quantity: 1,
        unit_price: 48000,
        total: 48000,
      },
    ],
  },
  {
    id: 'inv-demo-09',
    invoice_number: 'INV-2026-009',
    patient_id: 'pat-demo-01',
    doctor_id: 'staff-demo-doc',
    issue_date: getRelativeDemoIso(35, 11, 0).split('T')[0],
    due_date: getRelativeDemoIso(35, 11, 0).split('T')[0],
    subtotal: 62000,
    discount: 2000,
    tax: 0,
    total: 60000,
    paid_amount: 60000,
    payment_status: 'paid',
    payment_method: 'card',
    notes: 'Porcelain Laminate Veneers (Anterior Quad).',
    created_at: getRelativeDemoIso(35, 11, 30),
    updated_at: getRelativeDemoIso(35, 11, 30),
    patient: DEMO_PATIENTS[0],
    doctor: DEMO_STAFF_MEMBERS[0],
    items: [
      {
        id: 'ii-demo-10',
        invoice_id: 'inv-demo-09',
        description: 'Minimal Prep Porcelain Laminate Veneers (#12, #11, #21, #22)',
        quantity: 1,
        unit_price: 62000,
        total: 62000,
      },
    ],
  },
  {
    id: 'inv-demo-10',
    invoice_number: 'INV-2026-010',
    patient_id: 'pat-demo-02',
    doctor_id: 'staff-demo-doc2',
    issue_date: getRelativeDemoIso(65, 14, 0).split('T')[0],
    due_date: getRelativeDemoIso(65, 14, 0).split('T')[0],
    subtotal: 75000,
    discount: 0,
    tax: 0,
    total: 75000,
    paid_amount: 75000,
    payment_status: 'paid',
    payment_method: 'bank_transfer',
    notes: 'Ceramic Self-Ligating Braces Full Bonding.',
    created_at: getRelativeDemoIso(65, 14, 15),
    updated_at: getRelativeDemoIso(65, 14, 15),
    patient: DEMO_PATIENTS[1],
    doctor: DEMO_STAFF_MEMBERS[3] || DEMO_STAFF_MEMBERS[0],
    items: [
      {
        id: 'ii-demo-11',
        invoice_id: 'inv-demo-10',
        description: 'Damon Clear Aesthetic Self-Ligating Fixed Orthodontic Setup',
        quantity: 1,
        unit_price: 75000,
        total: 75000,
      },
    ],
  },
  {
    id: 'inv-demo-11',
    invoice_number: 'INV-2026-011',
    patient_id: 'pat-demo-03',
    doctor_id: 'staff-demo-doc',
    issue_date: getRelativeDemoIso(95, 10, 0).split('T')[0],
    due_date: getRelativeDemoIso(95, 10, 0).split('T')[0],
    subtotal: 95000,
    discount: 5000,
    tax: 0,
    total: 90000,
    paid_amount: 90000,
    payment_status: 'paid',
    payment_method: 'card',
    notes: 'Full arch rehabilitation stage 1 and implant prosthetic loading.',
    created_at: getRelativeDemoIso(95, 10, 45),
    updated_at: getRelativeDemoIso(95, 10, 45),
    patient: DEMO_PATIENTS[2],
    doctor: DEMO_STAFF_MEMBERS[0],
    items: [
      {
        id: 'ii-demo-12',
        invoice_id: 'inv-demo-11',
        description: 'Prosthetic Screw-Retained Implant Crown & Custom Abutment (#16, #26)',
        quantity: 2,
        unit_price: 47500,
        total: 95000,
      },
    ],
  },
  {
    id: 'inv-demo-12',
    invoice_number: 'INV-2026-012',
    patient_id: 'pat-demo-04',
    doctor_id: 'staff-demo-doc2',
    issue_date: getRelativeDemoIso(130, 16, 0).split('T')[0],
    due_date: getRelativeDemoIso(130, 16, 0).split('T')[0],
    subtotal: 20000,
    discount: 0,
    tax: 0,
    total: 20000,
    paid_amount: 20000,
    payment_status: 'paid',
    payment_method: 'cash',
    notes: 'Post-orthodontic Vivera Essix clear retainers dual jaw.',
    created_at: getRelativeDemoIso(130, 16, 30),
    updated_at: getRelativeDemoIso(130, 16, 30),
    patient: DEMO_PATIENTS[3] || DEMO_PATIENTS[0],
    doctor: DEMO_STAFF_MEMBERS[3] || DEMO_STAFF_MEMBERS[0],
    items: [
      {
        id: 'ii-demo-13',
        invoice_id: 'inv-demo-12',
        description: 'Thermoformed Clear Essix Orthodontic Retainers (Upper & Lower)',
        quantity: 1,
        unit_price: 20000,
        total: 20000,
      },
    ],
  },
  {
    id: 'inv-demo-13',
    invoice_number: 'INV-2026-013',
    patient_id: 'pat-demo-01',
    doctor_id: 'staff-demo-doc',
    issue_date: getRelativeDemoIso(170, 11, 0).split('T')[0],
    due_date: getRelativeDemoIso(170, 11, 0).split('T')[0],
    subtotal: 38000,
    discount: 0,
    tax: 0,
    total: 38000,
    paid_amount: 38000,
    payment_status: 'paid',
    payment_method: 'card',
    notes: 'Anterior composite bonding and diastema closure.',
    created_at: getRelativeDemoIso(170, 11, 15),
    updated_at: getRelativeDemoIso(170, 11, 15),
    patient: DEMO_PATIENTS[0],
    doctor: DEMO_STAFF_MEMBERS[0],
    items: [
      {
        id: 'ii-demo-14',
        invoice_id: 'inv-demo-13',
        description: 'Direct Aesthetic Resin Composite Bonding (#11, #21)',
        quantity: 2,
        unit_price: 19000,
        total: 38000,
      },
    ],
  },
];

// ─── STORAGE KEYS FOR DEMO SANDBOX ───────────────────────────────────
export const DEMO_STORAGE_KEYS = {
  patients: 'dentivista_demo_patients',
  appointments: 'dentivista_demo_appointments',
  invoices: 'dentivista_demo_invoices',
  treatments: 'dentivista_demo_treatments',
  prescriptions: 'dentivista_demo_prescriptions',
  examinations: 'dentivista_demo_examinations',
  inventory: 'dentivista_demo_inventory',
  staff: 'dentivista_demo_staff',
  initialized: 'clinsyst_demo_data_seeded_v3',
};
const STORAGE_KEYS = DEMO_STORAGE_KEYS;

/**
 * Checks if a string ID belongs to a demo record
 */
export function isDemoIdentifier(id?: string | null): boolean {
  if (!id || typeof id !== 'string') return false;
  return (
    id.startsWith('inv-item-') ||
    id.startsWith('inv-demo-') ||
    id.startsWith('exam-demo-') ||
    id.startsWith('trt-demo-') ||
    id.startsWith('pr-demo-') ||
    id.startsWith('pi-demo-') ||
    id.startsWith('pat-demo-') ||
    id.startsWith('apt-demo-') ||
    id.startsWith('staff-demo-') ||
    id === 'clinic-dentivista-01' ||
    ['inv-1', 'inv-2', 'inv-3', 'inv-4', 'inv-5', 'inv-6', 'exam-1', 'trt-1', 'trt-2', 'trt-3', 'rx-1'].includes(id)
  );
}

/**
 * Checks if any record object belongs to demo data
 */
export function isDemoRecord(item: any): boolean {
  if (!item || typeof item !== 'object') return false;
  if (item.id && isDemoIdentifier(item.id)) return true;
  if (item.patient_id && isDemoIdentifier(item.patient_id)) return true;
  if (item.doctor_id && isDemoIdentifier(item.doctor_id)) return true;
  if (item.invoice_id && isDemoIdentifier(item.invoice_id)) return true;
  if (item.sku && typeof item.sku === 'string' && (
    item.sku.startsWith('SKU-LIGNO') ||
    item.sku.startsWith('SKU-FLTK') ||
    item.sku.startsWith('SKU-KERR') ||
    item.sku.startsWith('SKU-GLV') ||
    item.sku.startsWith('SKU-NDL') ||
    item.sku.startsWith('SKU-PCH')
  )) {
    return true;
  }
  return false;
}

/**
 * Removes contaminated demo items from actual clinic localStorage keys
 */
export function cleanLegacyDemoData(): void {
  if (typeof window === 'undefined') return;
  const legacyKeys = [
    'dentivista_inventory',
    'dentivista_examinations',
    'dentivista_treatments',
    'dentivista_prescriptions',
  ];
  for (const k of legacyKeys) {
    try {
      const raw = localStorage.getItem(k);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const cleanOnly = parsed.filter((item: any) => !isDemoRecord(item));
          if (cleanOnly.length === 0) {
            localStorage.removeItem(k);
          } else {
            localStorage.setItem(k, JSON.stringify(cleanOnly));
          }
        }
      }
    } catch {
      localStorage.removeItem(k);
    }
  }
}

/**
 * Seeds comprehensive demo data into localStorage when demo account is accessed.
 * Demo data is strictly isolated inside dentivista_demo_* keys and never touches actual clinics.
 */
export function seedDemoData(force: boolean = false) {
  if (typeof window === 'undefined') return;

  // Clean any old legacy keys that mistakenly held demo records
  cleanLegacyDemoData();

  if (force || !localStorage.getItem(STORAGE_KEYS.initialized)) {
    localStorage.setItem(STORAGE_KEYS.patients, JSON.stringify(DEMO_PATIENTS));
    localStorage.setItem(STORAGE_KEYS.appointments, JSON.stringify(DEMO_APPOINTMENTS));
    localStorage.setItem(STORAGE_KEYS.invoices, JSON.stringify(DEMO_INVOICES));
    localStorage.setItem(STORAGE_KEYS.treatments, JSON.stringify(DEMO_TREATMENTS));
    localStorage.setItem(STORAGE_KEYS.prescriptions, JSON.stringify(DEMO_PRESCRIPTIONS));
    localStorage.setItem(STORAGE_KEYS.examinations, JSON.stringify(DEMO_EXAMINATIONS));
    localStorage.setItem(STORAGE_KEYS.inventory, JSON.stringify(DEMO_INVENTORY));
    localStorage.setItem(STORAGE_KEYS.staff, JSON.stringify(DEMO_STAFF_MEMBERS));
    localStorage.setItem(STORAGE_KEYS.initialized, 'true');
  }
}

/**
 * Safely retrieve demo patients
 */
export function getDemoPatients(): Patient[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.patients);
    if (raw) return JSON.parse(raw);
  } catch {}
  return DEMO_PATIENTS;
}

export function saveDemoPatient(patient: Partial<Patient> & { name: string }): Patient {
  const list = getDemoPatients();
  const existingIdx = list.findIndex(p => p.id === patient.id);
  const nowStr = new Date().toISOString();

  let saved: Patient;
  if (existingIdx >= 0) {
    saved = { ...list[existingIdx], ...patient, updated_at: nowStr };
    list[existingIdx] = saved;
  } else {
    saved = {
      id: patient.id || `pat-demo-${Date.now()}`,
      name: patient.name,
      email: patient.email || null,
      phone: patient.phone || '',
      date_of_birth: patient.date_of_birth || null,
      gender: patient.gender || null,
      blood_group: patient.blood_group || null,
      address: patient.address || null,
      emergency_contact: patient.emergency_contact || null,
      medical_history: patient.medical_history || null,
      notes: patient.notes || null,
      created_at: nowStr,
      updated_at: nowStr,
    };
    list.unshift(saved);
  }

  localStorage.setItem(STORAGE_KEYS.patients, JSON.stringify(list));
  return saved;
}

/**
 * Safely retrieve demo appointments
 */
export function getDemoAppointments(): Appointment[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.appointments);
    if (raw) return JSON.parse(raw);
  } catch {}
  return DEMO_APPOINTMENTS;
}

export function saveDemoAppointment(apt: Partial<Appointment> & { patient_id: string }): Appointment {
  const list = getDemoAppointments();
  const patients = getDemoPatients();
  const staff = DEMO_STAFF_MEMBERS;
  const existingIdx = list.findIndex(a => a.id === apt.id);
  const nowStr = new Date().toISOString();

  const patient = patients.find(p => p.id === apt.patient_id);
  const doctor = staff.find(s => s.id === apt.doctor_id);

  let saved: Appointment;
  if (existingIdx >= 0) {
    saved = {
      ...list[existingIdx],
      ...apt,
      patient: patient || list[existingIdx].patient,
      doctor: doctor || list[existingIdx].doctor,
      updated_at: nowStr,
    };
    list[existingIdx] = saved;
  } else {
    saved = {
      id: apt.id || `apt-demo-${Date.now()}`,
      patient_id: apt.patient_id,
      doctor_id: apt.doctor_id || staff[0].id,
      appointment_date: apt.appointment_date || todayStr,
      appointment_time: apt.appointment_time || '10:00',
      duration_minutes: apt.duration_minutes || 30,
      status: apt.status || 'scheduled',
      procedure: apt.procedure || 'Dental Checkup',
      notes: apt.notes || null,
      created_at: nowStr,
      updated_at: nowStr,
      patient,
      doctor,
    };
    list.unshift(saved);
  }

  localStorage.setItem(STORAGE_KEYS.appointments, JSON.stringify(list));
  return saved;
}

export function updateDemoAppointmentStatus(id: string, status: any): boolean {
  const list = getDemoAppointments();
  const idx = list.findIndex(a => a.id === id);
  if (idx >= 0) {
    list[idx].status = status;
    list[idx].updated_at = new Date().toISOString();
    localStorage.setItem(STORAGE_KEYS.appointments, JSON.stringify(list));
    return true;
  }
  return false;
}

/**
 * Safely retrieve demo invoices
 */
export function getDemoInvoices(): (Invoice & { items: InvoiceItem[] })[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.invoices);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length >= DEMO_INVOICES.length) {
        return parsed;
      }
    }
  } catch {}
  return DEMO_INVOICES;
}

export function saveDemoInvoice(
  inv: Partial<Invoice> & {
    patient_id: string;
    total: number;
    items?: (Partial<InvoiceItem> & { description?: string; quantity?: number; unit_price?: number; total?: number })[];
  }
): Invoice & { items: InvoiceItem[] } {
  const list = getDemoInvoices();
  const patients = getDemoPatients();
  const staff = DEMO_STAFF_MEMBERS;
  const existingIdx = list.findIndex(i => i.id === inv.id);
  const nowStr = new Date().toISOString();

  const patient = patients.find(p => p.id === inv.patient_id);
  const doctor = staff.find(s => s.id === inv.doctor_id);

  const invoiceId = inv.id || `inv-demo-${Date.now()}`;
  const mappedItems: InvoiceItem[] = (inv.items || []).map((it, idx) => ({
    id: it.id || `ii-demo-${Date.now()}-${idx}`,
    invoice_id: invoiceId,
    description: it.description || 'Treatment Service',
    quantity: Number(it.quantity) || 1,
    unit_price: Number(it.unit_price) || 0,
    total: (Number(it.quantity) || 1) * (Number(it.unit_price) || 0),
  }));

  let saved: Invoice & { items: InvoiceItem[] };
  if (existingIdx >= 0) {
    saved = {
      ...list[existingIdx],
      ...inv,
      items: mappedItems.length > 0 ? mappedItems : list[existingIdx].items,
      patient: patient || list[existingIdx].patient,
      doctor: doctor || list[existingIdx].doctor,
      updated_at: nowStr,
    };
    list[existingIdx] = saved;
  } else {
    saved = {
      id: invoiceId,
      invoice_number: inv.invoice_number || `INV-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      patient_id: inv.patient_id,
      doctor_id: inv.doctor_id || staff[0].id,
      issue_date: inv.issue_date || todayStr,
      due_date: inv.due_date || todayStr,
      subtotal: Number(inv.subtotal) || Number(inv.total) || 0,
      discount: Number(inv.discount) || 0,
      tax: Number(inv.tax) || 0,
      total: Number(inv.total) || 0,
      paid_amount: Number(inv.paid_amount) || 0,
      payment_status: inv.payment_status || 'pending',
      payment_method: inv.payment_method || 'cash',
      notes: inv.notes || null,
      created_at: nowStr,
      updated_at: nowStr,
      patient,
      doctor,
      items: mappedItems,
    };
    list.unshift(saved);
  }

  localStorage.setItem(STORAGE_KEYS.invoices, JSON.stringify(list));
  return saved;
}

export function updateDemoInvoicePayment(
  id: string,
  paidAmount: number,
  paymentMethod?: PaymentMethod,
  notes?: string
): (Invoice & { items: InvoiceItem[] }) | null {
  const list = getDemoInvoices();
  const idx = list.findIndex(i => i.id === id);
  if (idx >= 0) {
    const inv = list[idx];
    const newPaid = Number(paidAmount);
    inv.paid_amount = newPaid;
    if (newPaid >= inv.total && inv.total > 0) {
      inv.payment_status = 'paid';
    } else if (newPaid > 0) {
      inv.payment_status = 'partial';
    } else {
      inv.payment_status = 'pending';
    }
    if (paymentMethod) inv.payment_method = paymentMethod;
    if (notes !== undefined) inv.notes = notes;
    inv.updated_at = new Date().toISOString();
    localStorage.setItem(STORAGE_KEYS.invoices, JSON.stringify(list));
    return inv;
  }
  return null;
}

export function getDemoInventory(): InventoryItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.inventory);
    if (raw) return JSON.parse(raw);
  } catch {}
  return DEMO_INVENTORY;
}

export function getDemoExaminations(): Examination[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.examinations);
    if (raw) return JSON.parse(raw);
  } catch {}
  return DEMO_EXAMINATIONS;
}

export function getDemoTreatments(): Treatment[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.treatments);
    if (raw) return JSON.parse(raw);
  } catch {}
  return DEMO_TREATMENTS;
}

export function getDemoPrescriptions(): (Prescription & { items: PrescriptionItem[] })[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.prescriptions);
    if (raw) return JSON.parse(raw);
  } catch {}
  return DEMO_PRESCRIPTIONS;
}

export function getDemoStaff(): Staff[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.staff);
    if (raw) return JSON.parse(raw);
  } catch {}
  return DEMO_STAFF_MEMBERS;
}

export function saveDemoStaff(member: Partial<Staff> & { name: string; role: StaffRole }): Staff {
  const list = getDemoStaff();
  const existingIdx = list.findIndex(s => s.id === member.id);
  const nowStr = new Date().toISOString();

  let saved: Staff;
  if (existingIdx >= 0) {
    saved = { ...list[existingIdx], ...member };
    list[existingIdx] = saved;
  } else {
    saved = {
      id: member.id || (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `00000000-0000-4000-8000-${Date.now().toString(16).padStart(12, '0')}`),
      user_id: member.user_id || `user-${Date.now()}`,
      clinic_id: member.clinic_id || 'clinic-dentivista-01',
      name: member.name,
      role: member.role,
      email: member.email || `user${Date.now()}@clinic.local`,
      phone: member.phone || null,
      specialization: member.specialization || null,
      active: member.active !== false,
      created_at: nowStr,
    };
    list.push(saved);
  }

  localStorage.setItem(STORAGE_KEYS.staff, JSON.stringify(list));
  return saved;
}

export function deleteDemoStaff(id: string): void {
  const list = getDemoStaff().filter(s => s.id !== id);
  localStorage.setItem(STORAGE_KEYS.staff, JSON.stringify(list));
}

export function toggleDemoStaff(id: string): void {
  const list = getDemoStaff().map(s => s.id === id ? { ...s, active: !s.active } : s);
  localStorage.setItem(STORAGE_KEYS.staff, JSON.stringify(list));
}

export function saveDemoInventoryItem(item: Partial<InventoryItem> & { name: string }): InventoryItem {
  const list = getDemoInventory();
  const existingIdx = list.findIndex(i => i.id === item.id);
  const nowStr = new Date().toISOString();
  let saved: InventoryItem;
  if (existingIdx >= 0) {
    saved = { ...list[existingIdx], ...item, updated_at: nowStr };
    list[existingIdx] = saved;
  } else {
    saved = {
      id: item.id || `inv-demo-${Date.now()}`,
      name: item.name.trim(),
      category: item.category || 'Dental Materials',
      sku: item.sku || `SKU-${Math.floor(1000 + Math.random() * 9000)}`,
      batch_number: item.batch_number || null,
      quantity: Number(item.quantity) || 0,
      unit: item.unit || 'pcs',
      min_stock_level: Number(item.min_stock_level) || 5,
      cost_price: Number(item.cost_price) || 0,
      sale_price: item.sale_price ? Number(item.sale_price) : null,
      expiry_date: item.expiry_date || null,
      supplier: item.supplier || null,
      location: item.location || null,
      notes: item.notes || null,
      created_at: item.created_at || nowStr,
      updated_at: nowStr,
    };
    list.unshift(saved);
  }
  localStorage.setItem(STORAGE_KEYS.inventory, JSON.stringify(list));
  return saved;
}

export function deleteDemoInventoryItem(id: string): void {
  const list = getDemoInventory().filter(i => i.id !== id);
  localStorage.setItem(STORAGE_KEYS.inventory, JSON.stringify(list));
}

export function saveDemoExamination(exam: Partial<Examination> & { patient_id: string }): Examination {
  const list = getDemoExaminations();
  const existingIdx = list.findIndex(e => e.id === exam.id);
  const nowStr = new Date().toISOString();
  let saved: Examination;
  if (existingIdx >= 0) {
    saved = { ...list[existingIdx], ...exam };
    list[existingIdx] = saved;
  } else {
    saved = {
      id: exam.id || `exam-demo-${Date.now()}`,
      patient_id: exam.patient_id,
      doctor_id: exam.doctor_id || null,
      examination_date: exam.examination_date || nowStr.split('T')[0],
      dentition_type: exam.dentition_type || 'adult',
      chief_complaint: exam.chief_complaint || null,
      gingival_condition: exam.gingival_condition || null,
      plaque_level: exam.plaque_level || null,
      soft_tissue_notes: exam.soft_tissue_notes || null,
      teeth_findings: exam.teeth_findings || {},
      clinical_notes: exam.clinical_notes || null,
      treatment_plan_notes: exam.treatment_plan_notes || null,
      created_at: exam.created_at || nowStr,
    };
    list.unshift(saved);
  }
  localStorage.setItem(STORAGE_KEYS.examinations, JSON.stringify(list));
  return saved;
}

export function deleteDemoExamination(id: string): void {
  const list = getDemoExaminations().filter(e => e.id !== id);
  localStorage.setItem(STORAGE_KEYS.examinations, JSON.stringify(list));
}

export function saveDemoTreatment(treatment: Partial<Treatment> & { patient_id: string; procedure_name: string }): Treatment {
  const list = getDemoTreatments();
  const existingIdx = list.findIndex(t => t.id === treatment.id);
  const nowStr = new Date().toISOString();
  let saved: Treatment;
  if (existingIdx >= 0) {
    saved = { ...list[existingIdx], ...treatment };
    list[existingIdx] = saved;
  } else {
    saved = {
      id: treatment.id || `trt-demo-${Date.now()}`,
      patient_id: treatment.patient_id,
      doctor_id: treatment.doctor_id || null,
      treatment_date: treatment.treatment_date || nowStr.split('T')[0],
      tooth_number: treatment.tooth_number || null,
      procedure_name: treatment.procedure_name.trim(),
      cost: Number(treatment.cost) || 0,
      status: treatment.status || 'planned',
      notes: treatment.notes || null,
      invoice_id: treatment.invoice_id || null,
      created_at: treatment.created_at || nowStr,
    };
    list.unshift(saved);
  }
  localStorage.setItem(STORAGE_KEYS.treatments, JSON.stringify(list));
  return saved;
}

export function deleteDemoTreatment(id: string): void {
  const list = getDemoTreatments().filter(t => t.id !== id);
  localStorage.setItem(STORAGE_KEYS.treatments, JSON.stringify(list));
}

export function saveDemoPrescription(
  rx: Partial<Prescription> & { patient_id: string },
  items: Omit<PrescriptionItem, 'id' | 'prescription_id'>[]
): Prescription & { items: PrescriptionItem[] } {
  const list = getDemoPrescriptions();
  const rxId = rx.id || `pr-demo-${Date.now()}`;
  const nowStr = new Date().toISOString();
  const formattedItems: PrescriptionItem[] = items.map((it, idx) => ({
    id: `pi-demo-${Date.now()}-${idx}`,
    prescription_id: rxId,
    medicine_name: it.medicine_name.trim(),
    dosage: it.dosage.trim(),
    frequency: it.frequency.trim(),
    duration: it.duration.trim(),
    instructions: it.instructions?.trim() || '',
    quantity: it.quantity?.trim() || '',
  }));
  const saved: Prescription & { items: PrescriptionItem[] } = {
    id: rxId,
    patient_id: rx.patient_id,
    doctor_id: rx.doctor_id || null,
    prescription_date: rx.prescription_date || nowStr.split('T')[0],
    diagnosis: rx.diagnosis || null,
    clinical_notes: rx.clinical_notes || null,
    advice: rx.advice || null,
    follow_up_date: rx.follow_up_date || null,
    created_at: rx.created_at || nowStr,
    items: formattedItems,
  };
  const existingIdx = list.findIndex(p => p.id === rxId);
  if (existingIdx >= 0) {
    list[existingIdx] = saved;
  } else {
    list.unshift(saved);
  }
  localStorage.setItem(STORAGE_KEYS.prescriptions, JSON.stringify(list));
  return saved;
}

export function deleteDemoPrescription(id: string): void {
  const list = getDemoPrescriptions().filter(p => p.id !== id);
  localStorage.setItem(STORAGE_KEYS.prescriptions, JSON.stringify(list));
}



