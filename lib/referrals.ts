import { apiFetch } from "./api";
import type { Referral, ReferralCompany } from "./types";

export interface CreateReferralCompanyInput {
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  address?: string;
}

/** List all referrals for this facility */
export async function listReferrals(): Promise<Referral[]> {
  return apiFetch<Referral[]>("/referrals");
}

/** List all active referral companies / partner hospitals */
export async function listReferralCompanies(): Promise<ReferralCompany[]> {
  return apiFetch<ReferralCompany[]>("/referral-companies");
}

/** Add a new referral company / partner hospital */
export async function createReferralCompany(
  input: CreateReferralCompanyInput,
): Promise<ReferralCompany> {
  return apiFetch<ReferralCompany>("/referral-companies", {
    method: "POST",
    body: input,
  });
}

export interface InboundReferralSubmissionInput {
  facilityId?: string;
  companyId?: string;
  companyName?: string;
  referrerName: string;
  phone: string;
  priority: "Routine" | "Urgent" | "Emergency";
  specialty?: string;
  reason: string;
  clinicalNotes?: string;
  patient?: {
    firstName: string;
    lastName: string;
    dateOfBirth: string;
    sex: "Male" | "Female";
    phone?: string;
    email?: string;
    address?: string;
    bloodGroup?: string;
    billingProfile: "Private" | "Insurance";
    insurer?: string;
    policyNumber?: string;
  };
  vitals?: {
    bloodPressure?: string | null;
    pulse?: number | null;
    temperature?: number | null;
    respiratoryRate?: number | null;
    spo2?: number | null;
  };
  diagnosis?: string;
  treatments?: string;
  prescriptions?: string;
}

/** Submit an inbound referral from within the app (staff accepting referral) */
export async function createInboundReferral(
  input: InboundReferralSubmissionInput,
): Promise<Referral> {
  return apiFetch<Referral>("/referrals/inbound", {
    method: "POST",
    body: input,
  });
}

/** Submit public inbound referral (via external partner link) */
export async function submitPublicReferral(
  input: InboundReferralSubmissionInput,
): Promise<Referral> {
  const res = await fetch("/api/public/referrals", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const errorJson = await res.json().catch(() => ({}));
    throw new Error(errorJson.error || "Failed to submit referral");
  }
  return res.json();
}

export interface ParsedReferralClinicalData {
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

/**
 * Extracts structured clinical package from referral reason if present
 */
export function extractClinicalData(reason: string | null | undefined): {
  cleanReason: string;
  clinicalData: ParsedReferralClinicalData | null;
} {
  if (!reason) return { cleanReason: "", clinicalData: null };

  const marker = "<!-- CLINICAL_DATA:";
  const markerIdx = reason.indexOf(marker);
  if (markerIdx === -1) {
    return { cleanReason: reason.trim(), clinicalData: null };
  }

  const cleanReason = reason.substring(0, markerIdx).trim();
  const rest = reason.substring(markerIdx + marker.length);
  const endMarkerIdx = rest.indexOf("-->");
  if (endMarkerIdx === -1) {
    return { cleanReason, clinicalData: null };
  }

  try {
    const jsonStr = rest.substring(0, endMarkerIdx).trim();
    const parsed = JSON.parse(jsonStr) as ParsedReferralClinicalData;
    return { cleanReason, clinicalData: parsed };
  } catch {
    return { cleanReason, clinicalData: null };
  }
}
