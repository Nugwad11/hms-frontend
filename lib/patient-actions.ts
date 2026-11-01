import { apiFetch } from "./api";
import type { Patient } from "./types";

export interface CollectVitalsInput {
  emrId: string;
  temperature?: number | null;
  pulse?: number | null;
  systolicBp?: number | null;
  diastolicBp?: number | null;
  respiratoryRate?: number | null;
  spo2?: number | null;
  avpu?: "Alert" | "Voice" | "Pain" | "Unresponsive" | null;
  weightKg?: number | null;
  heightCm?: number | null;
  painScore?: number | null;
  notes?: string | null;
}

export interface VitalsResult {
  id: string;
  patientEmrId: string;
  temperature: number | null;
  pulse: number | null;
  systolicBp: number | null;
  diastolicBp: number | null;
  respiratoryRate: number | null;
  spo2: number | null;
  avpu: string | null;
  weightKg: number | null;
  heightCm: number | null;
  painScore: number | null;
  recordedAt: string;
  recordedByName: string | null;
  ews?: {
    score: number;
    level: 0 | 1 | 2 | 3;
    label: string;
  } | null;
}

export interface AddAllergenInput {
  emrId: string;
  category: "Drug" | "Food" | "Environmental" | "Other";
  allergen: string;
  reaction?: string | null;
  severity: "Mild" | "Moderate" | "Severe";
}

export interface AllergenResult {
  id: string;
  category: "Drug" | "Food" | "Environmental" | "Other";
  allergen: string;
  reaction: string | null;
  severity: "Mild" | "Moderate" | "Severe";
  recordedAt: string;
}

export interface PatientPaymentInput {
  emrId: string;
  amount: number;
  method: string;
  reference?: string | null;
  notes?: string | null;
}

export interface PaymentResult {
  paymentId: string;
  reference: string;
  outstandingBalance: number;
}

export interface CreateReferralInput {
  emrId: string;
  type: "Internal" | "External";
  targetSpecialty?: string | null;
  targetFacility?: string | null;
  priority: "Routine" | "Urgent" | "Emergency";
  referralReason: string;
  clinicalNotes?: string | null;
  vitals?: {
    bloodPressure?: string | null;
    pulse?: number | null;
    temperature?: number | null;
    respiratoryRate?: number | null;
    spo2?: number | null;
  } | null;
  diagnosis?: string | null;
  treatments?: string | null;
  prescriptions?: string | null;
}

export interface ReferralResult {
  id: string;
  referralReason: string;
  createdAt: string;
}

export interface UpdatePatientInput {
  firstName?: string;
  lastName?: string;
  middleName?: string | null;
  dateOfBirth?: string;
  sex?: "Male" | "Female";
  phone?: string | null;
  email?: string | null;
  bloodGroup?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string;
  maritalStatus?: "Single" | "Married" | "Divorced" | "Widowed" | "Separated" | "Other" | null;
  occupation?: string | null;
  nationality?: string | null;
  religion?: string | null;
  billingProfile?: "Private" | "Insurance";
  insurer?: string | null;
  policyNumber?: string | null;
  creditLimit?: number;
  notes?: string | null;
}

/** Record vital signs for a patient with live EWS calculation */
export async function collectPatientVitals(input: CollectVitalsInput): Promise<VitalsResult> {
  return apiFetch<VitalsResult>("/patients/vitals", {
    method: "POST",
    body: input,
  });
}

/** Add a recorded allergen for a patient */
export async function addPatientAllergen(input: AddAllergenInput): Promise<AllergenResult> {
  return apiFetch<AllergenResult>("/patients/allergens", {
    method: "POST",
    body: input,
  });
}

/** Record payment towards patient's outstanding balance */
export async function payPatientOutstanding(input: PatientPaymentInput): Promise<PaymentResult> {
  return apiFetch<PaymentResult>("/patients/payments", {
    method: "POST",
    body: input,
  });
}

/** Create a referral for a patient */
export async function referPatient(input: CreateReferralInput): Promise<ReferralResult> {
  return apiFetch<ReferralResult>("/patients/referrals", {
    method: "POST",
    body: input,
  });
}

/** Update demographics and profile of a patient */
export async function updatePatient(emrId: string, input: UpdatePatientInput): Promise<Patient> {
  return apiFetch<Patient>(`/patients/${encodeURIComponent(emrId)}`, {
    method: "PATCH",
    body: input,
  });
}

/** Soft-delete a patient record */
export async function deletePatient(emrId: string): Promise<void> {
  return apiFetch<void>(`/patients/${encodeURIComponent(emrId)}`, {
    method: "DELETE",
  });
}

export interface CreateEncounterInput {
  patient: string;
  encounterType: "Regular visit" | "Follow up visit" | "Investigation review";
  clinic?: string;
  clinicianId?: string;
  scheduledAt?: string;
}

export interface CreateClinicalTaskInput {
  patient: string;
  category:
    | "Temperature"
    | "Blood pressure"
    | "Pulse"
    | "Respiratory rate"
    | "Oxygen saturation"
    | "Weight"
    | "Fluid balance"
    | "Medication";
  taskCount?: number;
  interval?: string;
  intervalMinutes?: number;
  startsAt?: string;
  status?: "Due" | "Overdue" | "Completed";
}

export interface CreateSpecialEventInput {
  patient?: string;
  title: string;
  details: string;
  at?: string;
}

export interface CreateMarEntryInput {
  patient: string;
  drug: string;
  strength?: string;
  frequency?: string;
  route?: string;
  dueAt?: string;
  status?: "Due" | "Administered" | "Not administered";
  doseGiven?: string;
  comment?: string;
  prn?: boolean;
  timesGiven?: number;
}

export interface CreateLabRequestInput {
  patient: string;
  testName: string;
  panel?: string;
  priority?: "Routine" | "Urgent" | "STAT";
  businessUnit?: string;
  clinicalNotes?: string;
}

export interface CreateImagingRequestInput {
  patient: string;
  investigation: string;
  businessUnit?: string;
  clinicalNotes?: string;
}

export interface PrescriptionLineInput {
  generic: string;
  brand?: string;
  strength?: string;
  frequency?: string;
  dose?: string;
  durationDays?: number;
  refillable?: boolean;
  note?: string;
}

export interface CreatePrescriptionInput {
  patient: string;
  businessUnit?: string;
  writtenVia?: "Encounter Chart/SOAP" | "Patient regimen tab" | "Pharmacy module";
  lines: PrescriptionLineInput[];
  allergyAlert?: string;
}

export interface CreateMedicalHistoryInput {
  patient: string;
  condition: string;
  since: string;
  status?: "Active" | "Chronic" | "Resolved";
  notes?: string;
}

export interface CreateAntenatalInput {
  patient: string;
  reason?: "Routine" | "Complication";
  complicationNote?: string;
  obstetrician?: string;
  lmp?: string;
  lmpSource?: "Patient" | "Scan" | "Unknown";
  edd?: string;
  fatherName?: string;
  fatherPhone?: string;
  fatherBloodGroup?: string;
  gravida?: number;
  para?: number;
  miscarriages?: number;
  packagePlan?: string;
}

export interface CreatePhysiotherapyInput {
  patient: string;
  bookedAt?: string;
  sessionsAvailable?: number;
  notes?: string;
}

export interface CreateDocumentInput {
  patient: string;
  title: string;
  category: string;
  fileName: string;
  sizeKb?: number;
  notes?: string;
}

export async function createPatientEncounter(input: CreateEncounterInput): Promise<any> {
  return apiFetch("/encounters", {
    method: "POST",
    body: input,
  });
}

export async function createPatientClinicalTask(input: CreateClinicalTaskInput): Promise<any> {
  return apiFetch("/clinical-tasks", {
    method: "POST",
    body: input,
  });
}

export async function createPatientSpecialEvent(input: CreateSpecialEventInput): Promise<any> {
  return apiFetch("/special-events", {
    method: "POST",
    body: input,
  });
}

export async function createPatientMarEntry(input: CreateMarEntryInput): Promise<any> {
  return apiFetch("/mar", {
    method: "POST",
    body: input,
  });
}

export async function createPatientLabRequest(input: CreateLabRequestInput): Promise<any> {
  return apiFetch("/lab-requests", {
    method: "POST",
    body: input,
  });
}

export async function createPatientImagingRequest(input: CreateImagingRequestInput): Promise<any> {
  return apiFetch("/imaging-requests", {
    method: "POST",
    body: input,
  });
}

export async function createPatientPrescription(input: CreatePrescriptionInput): Promise<any> {
  return apiFetch("/prescriptions", {
    method: "POST",
    body: input,
  });
}

export async function createPatientMedicalHistory(input: CreateMedicalHistoryInput): Promise<any> {
  return apiFetch("/medical-history", {
    method: "POST",
    body: input,
  });
}

export async function upsertPatientAntenatal(input: CreateAntenatalInput): Promise<any> {
  return apiFetch("/antenatal", {
    method: "POST",
    body: input,
  });
}

export async function createPatientPhysiotherapy(input: CreatePhysiotherapyInput): Promise<any> {
  return apiFetch("/physiotherapy", {
    method: "POST",
    body: input,
  });
}

export async function createPatientDocument(input: CreateDocumentInput): Promise<any> {
  return apiFetch("/attachments", {
    method: "POST",
    body: input,
  });
}

