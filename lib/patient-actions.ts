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
