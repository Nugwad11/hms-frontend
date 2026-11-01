/**
 * Domain types.
 *
 * Every field, status and enum here is taken from the HeliumPlus module manuals
 * in /docs. Reference the source PDF when extending so naming stays consistent.
 */

/* ---------------------------------------------------------------- patients */

export type Sex = "Male" | "Female";

/** "Billing Profile" → Private | Insurance scheme (FInd And Create Module) */
export type BillingProfile = "Private" | "Insurance";

export type AllergenSeverity = "Mild" | "Moderate" | "Severe";

export interface Patient {
  emrId: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  sex: Sex;
  phone: string;
  email: string;
  bloodGroup: string;
  /** Billing Profile (FInd And Create Module) */
  billingProfile: BillingProfile;
  insurer?: string;
  policyNumber?: string;
  /** Outstanding balance on the patient account (Billing) */
  outstandingBalance: number;
  creditLimit: number;
  registeredAt: string;
  lastVisit?: string;
  /** Allergens (Nursing Services / Clinical Task) */
  allergens: Allergen[];
}

export interface Allergen {
  id: string;
  category: "Drug" | "Food" | "Environmental" | "Other";
  allergen: string;
  reaction: string;
  severity: AllergenSeverity;
  recordedAt: string;
}

/* ----------------------------------------------------------- appointments */

/** Appointment type (Appointment Scheduling, p2) */
export type AppointmentType =
  | "Regular visit"
  | "Follow up visit"
  | "Investigation review";

/** "filter appointment by state" (Appointment Scheduling, p6) */
export type AppointmentState = "Confirmed" | "Unconfirmed" | "Missed";

export interface Appointment {
  id: string;
  patientEmrId: string;
  patientName: string;
  patientPhone?: string | null;
  /** "Select ' Clinic ', then enter a duration" */
  clinic: string | null;
  /** "Select the clinic ' Department '" */
  department: string | null;
  /** "who do you want to see" */
  clinician: string | null;
  /** "Consulting room" */
  room?: string;
  type: AppointmentType;
  state: AppointmentState;
  start: string;
  durationMinutes: number;
  /** Walk-in patients are registered on the fly (Appointment Scheduling, p7) */
  walkIn: boolean;
  referredBy?: string;
  referralCompany?: string;
  checkedIn: boolean;
}

export interface Clinic {
  name: string;
  departments: string[];
}

/** Resources calendar — locations, devices (Appointment Scheduling, p6) */
export interface Resource {
  id: string;
  name: string;
  kind: "Location" | "Device";
  /** e.g. "Operating Theatre 1", "MRI Machine" */
  bookedToday: number;
}

/* ------------------------------------------------------------- encounters */

/** Encounter line state (Medical Encounter) */
export type EncounterState =
  | "Scheduled"
  | "Checked in"
  | "In progress"
  | "Completed"
  | "Cancelled";

/** The 11-step Chart/SOAP clerking process (Medical Encounter, p2) */
export const CLERKING_STEPS = [
  "Chief complaint",
  "History of presenting illness",
  "Past medical history",
  "Drug history",
  "Allergy check",
  "Examination",
  "Diagnosis",
  "Management plan",
  "Radiology investigation",
  "Prescription",
  "Sign & close",
] as const;

export type ClerkingStep = (typeof CLERKING_STEPS)[number];

export interface Encounter {
  id: string;
  patientEmrId: string;
  patientName: string;
  clinic: string;
  clinician: string;
  type: AppointmentType;
  state: EncounterState;
  scheduledAt: string;
  startedAt?: string;
  concludedAt?: string;
  /** Which clerking step the chart is on, 1-indexed */
  currentStep?: number;
  /** Set once the chart is signed on step 11 */
  signedOff: boolean;
  primaryDiagnosis?: string;
  /** "Within this Facility" | "To Another Facility" (Medical Encounter, p4) */
  referredTo?: "Within this Facility" | "To Another Facility";
  referredSpecialisation?: string;
}

/* ------------------------------------------------------ inpatient / wards */

export type BedStatus = "Occupied" | "Available" | "Cleaning" | "Reserved";

export interface Bed {
  id: string;
  ward: string;
  label: string;
  status: BedStatus;
  patientEmrId?: string;
  /** Daily bed charge starts when a bed is assigned (Inpatient Care, p4) */
  admittedAt?: string;
  /** Primary caregiver, must be a consultant on the system (Inpatient Care, p2) */
  consultant?: string;
  /** EWS band derived from latest vitals */
  ewsScore?: number;
}

export interface Ward {
  name: string;
  beds: Bed[];
}

/** Discharge options (Inpatient Care, p7) */
export type DischargeType = "Normal discharge" | "Refer to another facility" | "Deceased";

export interface Admission {
  id: string;
  patientEmrId: string;
  patientName: string;
  requestedAt: string;
  admitted: boolean;
  /** Inbound = admitted but no bed assigned yet (Inpatient Care, p4) */
  inbound: boolean;
  bedId?: string;
  consultant?: string;
  discharge?: DischargeType;
  dischargedAt?: string;
}

/* ------------------------------------------------------------------- labs */

/** Lab request pipeline (Lab Module) */
export type LabState =
  | "Open Request"
  | "Specimen taken"
  | "Received"
  | "Result filled"
  | "Awaiting approval"
  | "Approved"
  | "Rejected"
  | "Cancelled";

export interface LabRequest {
  id: string;
  patientEmrId: string;
  patientName: string;
  testName: string;
  panel?: string;
  businessUnit: string;
  /** Ordered from Chart/SOAP step or the Laboratory module */
  orderedVia: "Laboratory module" | "Chart/SOAP" | "Patient profile";
  requestedAt: string;
  state: LabState;
  priority: "Routine" | "Urgent" | "STAT";
  /** Specimen taken is compulsory (Lab tests, p2) */
  specimen?: { takenAt: string; takenBy: string };
  receivedAt?: string;
  result?: LabResult[];
  approvedAt?: string;
  rejectedReason?: string;
}

export interface LabResult {
  test: string;
  value: string;
  unit: string;
  referenceRange: string;
  /** "abnormal high or abnormal low" (Lab tests) */
  flag?: "Abnormal High" | "Abnormal Low" | "Normal";
}

/* ---------------------------------------------------------------- imaging */

export type ImagingState =
  | "Open request"
  | "Captured"
  | "Awaiting"
  | "Approved"
  | "Rejected";

export interface ImagingRequest {
  id: string;
  patientEmrId: string;
  patientName: string;
  investigation: string;
  businessUnit: string;
  orderedVia: "Imaging module" | "Chart/SOAP" | "Patient profile";
  requestedAt: string;
  state: ImagingState;
  /** Scanned but not yet reported — can no longer be cancelled */
  capturedAt?: string;
  reportNotes?: string;
  attachments?: string[];
  approvedAt?: string;
  rejectedReason?: string;
}

/* -------------------------------------------------------------- pharmacy */

export type PrescriptionState =
  | "Open"
  | "Filled"
  | "Completed"
  | "Substituted"
  | "Cancelled";

export interface PrescriptionLine {
  id: string;
  /** WHO Essential Drug List generic, preloaded */
  generic: string;
  brand: string;
  strength: string;
  /** e.g. "8 hourly" */
  frequency: string;
  dose?: string;
  durationDays: number;
  refillable: boolean;
  note?: string;
}

export interface Prescription {
  id: string;
  patientEmrId: string;
  patientName: string;
  /** Mandatory (Pharmacy, p3) */
  businessUnit: string;
  /** Drug formulary — generics and brands covered by a health plan */
  formulary?: string;
  writtenAt: string;
  writtenVia: "Encounter Chart/SOAP" | "Patient regimen tab" | "Pharmacy module";
  state: PrescriptionState;
  lines: PrescriptionLine[];
  /** Internal by default, external when it came from another facility */
  origin: "Internal" | "External";
  /** Allergy alert surfaced when the drug was prescribed (Pharmacy, p7) */
  allergyAlert?: string;
  substitution?: { from: string; to: string; reason: string; at: string };
  dispensedAt?: string;
  /** Costed automatically once filled */
  cost?: number;
  outstandingBill?: number;
}

export interface DrugBatch {
  id: string;
  brand: string;
  batchNo: string;
  expiry: string;
  /** Only batches with valid expiry and stock above zero are listed */
  stock: number;
  unit: string;
  /** Force stock availability for dispensing below zero */
  forceAvailable: boolean;
}

/* ------------------------------------------------------------- procedures */

/** "Open, Start, Conclude, and Cancel procedure" (Procedure, p5) */
export type ProcedureStatus = "Open" | "Started" | "Concluded" | "Cancelled";

export interface ProcedureRequest {
  /** Unique Procedure ID, e.g. RQ16/06/0005 */
  id: string;
  patientEmrId: string;
  patientName: string;
  location: string;
  businessUnit: string;
  category?: string;
  procedureName: string;
  primaryDiagnosis?: string;
  requestNote?: string;
  referredBy?: string;
  status: ProcedureStatus;
  /** "Bill Now" prices immediately, "Bill Later" defers to the unbilled tab */
  billing: "Bill Now" | "Bill Later";
  orderedVia: "Procedure module" | "Patient profile";
  requestedAt: string;
  /** Only active once status is Started (Procedure, p9) */
  resources?: ProcedureResource[];
  consumables?: { name: string; quantity: number }[];
  medicationsUsed?: string[];
  notes?: ProcedureNote[];
  attachments?: string[];
  equipment?: string[];
}

export interface ProcedureResource {
  role: string;
  staff: string;
}

export interface ProcedureNote {
  id: string;
  specialty: string;
  type: "Pre-procedure" | "Findings" | "Post-procedure";
  body: string;
  at: string;
}

/** Pre-procedure checklist items (Procedure, p8) */
export interface ChecklistItem {
  id: string;
  label: string;
  verified: boolean;
}

/* ---------------------------------------------------------------- billing */

export type ClaimState = "Draft" | "Open" | "Paid";

export interface Claim {
  id: string;
  patientEmrId: string;
  patientName: string;
  insurer: string;
  amount: number;
  /** Draft → Open → Paid (Billing, p4) */
  state: ClaimState;
  lines: number;
  raisedAt: string;
  paidAt?: string;
  paCode?: string;
}

export interface BillLine {
  id: string;
  patientEmrId: string;
  patientName: string;
  description: string;
  category: "Lab" | "Procedure" | "Radiology" | "Drug" | "Consumable" | "Nursing" | "Misc";
  serviceCentre: string;
  amount: number;
  orderedAt: string;
  billed: boolean;
}

export type UnbilledTab =
  | "Unbilled"
  | "To be reviewed"
  | "Insurance Bills"
  | "Invoice/Claims"
  | "Holding Account"
  | "PA Codes"
  | "Quotation"
  | "Packages";

/* ------------------------------------------------------------- dashboard */

/** Bed occupancy counts — the return of `bedOccupancy()` in `lib/mock-data.ts`. */
export interface BedOccupancy {
  total: number;
  occupied: number;
  available: number;
  cleaning: number;
  reserved: number;
  percentOccupied: number;
}

/**
 * `GET /api/v1/dashboard/summary` — the 23-key KPI object.
 *
 * Field-for-field the return of `dashboardCounts()` in `lib/mock-data.ts`, which
 * is the contract (guide §8.6). `beds` is the occupancy object above, not a
 * count, which is why a hand count of the "numbers" lands on 22 rather than 23.
 */
export interface DashboardSummary {
  appointmentsToday: number;
  checkedIn: number;
  awaitingConfirmation: number;
  walkIns: number;
  encountersInProgress: number;
  awaitingCharting: number;
  inbound: number;
  beds: BedOccupancy;
  labOpen: number;
  labAwaitingApproval: number;
  labRejected: number;
  imagingAwaiting: number;
  prescriptionsOpen: number;
  prescriptionsFilled: number;
  allergyAlerts: number;
  proceduresStarted: number;
  unbilledCount: number;
  unbilledTotal: number;
  claimsOpen: number;
  claimsDraft: number;
  claimsOutstanding: number;
  tasksDue: number;
  tasksOverdue: number;
}

/* ----------------------------------------------------- clinical tasks/vitals */

export interface VitalReading {
  id: string;
  patientEmrId: string;
  /** Respiratory rate, SpO2, temperature, BP, pulse, AVPU (Inpatient Care, p5) */
  recordedAt: string;
  recordedBy: string;
  respiratoryRate: number;
  oxygenSaturation: number;
  temperature: number;
  systolic: number;
  diastolic: number;
  pulse: number;
  avpu: "A" | "V" | "P" | "U";
}

export type ClinicalTaskCategory =
  | "Temperature"
  | "Blood pressure"
  | "Pulse"
  | "Respiratory rate"
  | "Oxygen saturation"
  | "Weight"
  | "Fluid balance"
  | "Medication";

export interface ClinicalTask {
  id: string;
  patientEmrId: string;
  patientName: string;
  category: ClinicalTaskCategory;
  /** Number of times the task should be executed */
  taskCount: number;
  interval: string;
  startTime: string;
  completedCount: number;
  lastReading?: string;
  status: "Due" | "Overdue" | "Completed";
}

/** MAR — Medication Administration Record (Inpatient Care, p9) */
/** Medical History tab — condition, onset and whether it is still active. */
export interface MedicalHistoryEntry {
  id: string;
  patientEmrId: string;
  condition: string;
  since: string;
  status: "Active" | "Chronic" | "Resolved";
  notes?: string;
  recordedAt: string;
}

/** Documents tab — New Attachment with a Document Category. */
export interface PatientDocument {
  id: string;
  patientEmrId: string;
  title: string;
  category: string;
  fileName: string;
  sizeKb: number;
  uploadedAt: string;
  uploadedBy: string;
}

export interface MarEntry {
  id: string;
  patientEmrId: string;
  drug: string;
  strength: string;
  frequency: string;
  route: string;
  dueAt: string;
  /** Administered / not administered; PRN drugs can repeat (Inpatient Care, p11) */
  status: "Due" | "Administered" | "Not administered";
  doseGiven?: string;
  comment?: string;
  /** "as needed" — needs administration count */
  prn: boolean;
  timesGiven: number;
}

export interface FluidEntry {
  id: string;
  direction: "Input" | "Output";
  route: string;
  volumeMl: number;
  recordedAt: string;
  recordedBy: string;
}

export interface SpecialEvent {
  id: string;
  /** Omitted for ward-level events that belong to no single patient. */
  patientEmrId?: string;
  patientName?: string;
  title: string;
  details: string;
  at: string;
  recordedBy: string;
}

/* ------------------------------------------------------------- appointments */

export interface PhysiotherapySession {
  /** Reg ID, e.g. PT/16/05/0001 */
  id: string;
  patientEmrId: string;
  patientName: string;
  bookedAt: string;
  sessionsAvailable: number;
  sessionsUsed?: number;
  dischargedAt?: string;
  outcome?: string;
  notes?: string;
  sessionNotes?: Array<{ at: string; note: string; author?: string }>;
}

export interface AntenatalVisit {
  visitNumber: number;
  week: number;
  title: string;
  description: string;
  scheduledDate: string;
  appointmentId: string;
  status: "Scheduled" | "Completed" | "Missed";
}

export interface AntenatalEnrollment {
  patientEmrId: string;
  patientName: string;
  bookedAt: string;
  /** Reason for antenatal booking (Antenatal, p3) */
  reason: "Routine" | "Complication";
  complicationNote?: string;
  obstetrician: string;
  lmp?: string;
  lmpSource: "Patient" | "Scan" | "Unknown";
  edd: string;
  fatherName: string;
  fatherPhone: string;
  fatherBloodGroup?: string;
  gravida?: number;
  para?: number;
  miscarriages?: number;
  packagePlan?: string;
  visits?: AntenatalVisit[];
}

export interface MedicalReport {
  id: string;
  patientEmrId: string;
  patientName: string;
  businessCentre: string;
  medicalExam: string;
  requestNote?: string;
  referredBy?: string;
  referralCompany?: string;
  state: "Open" | "Approved" | "Cancelled";
  notes?: { id: string; body: string; at: string }[];
  requestedAt: string;
}

export interface ConsumableRequest {
  id: string;
  patientEmrId: string;
  patientName: string;
  item: string;
  /** "Request Item" or "Request Item on Combo" */
  onCombo: boolean;
  businessUnit: string;
  state: "Open" | "Filled" | "Completed" | "Cancelled";
  quantity?: number;
  batch?: string;
  requestedAt: string;
  cancelReason?: string;
}

export interface ReferralCompany {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  address?: string;
}

export interface Referral {
  id: string;
  companyId: string;
  companyName: string;
  referrerName: string;
  phone: string;
  createdAt: string;
  reason?: string | null;
  responseDueAt?: string | null;
  patient?: {
    id: string;
    emrId: string;
    firstName: string;
    lastName: string;
    phone: string | null;
    dateOfBirth: string;
    sex: string;
  } | null;
}