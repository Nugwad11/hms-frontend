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
