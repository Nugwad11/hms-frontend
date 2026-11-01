/**
 * Fees & Core System Payables client library and types.
 *
 * All billable services and charges across the hospital are defined as fee items,
 * and mapped to core system events (e.g. Patient Registration, General Outpatient Consultation,
 * Specialist Clinics, Emergency Triage, Ward Admission, Daily Bed Accommodations).
 */
import { apiFetch } from "./api";
import type { FeeItemWire } from "./dashboard-data";

export const FEE_CATEGORIES = [
  "Lab",
  "Procedure",
  "Radiology",
  "Drug",
  "Consumable",
  "Nursing",
  "Misc",
] as const;

export type FeeCategory = (typeof FEE_CATEGORIES)[number];

export const CORE_SYSTEM_FEE_KEYS = [
  "registrationFee",
  "consultationGopdFee",
  "consultationSpecialistFee",
  "emergencyTriageFee",
  "inpatientAdmissionFee",
  "dailyBedChargeFee",
  "cardRenewalFee",
] as const;

export type CoreSystemFeeKey = (typeof CORE_SYSTEM_FEE_KEYS)[number];

export interface CoreFeeMeta {
  key: CoreSystemFeeKey;
  label: string;
  description: string;
  defaultCategory: FeeCategory;
  defaultGroup: string;
  tag: string;
}

export const CORE_SYSTEM_FEE_METADATA: Record<CoreSystemFeeKey, CoreFeeMeta> = {
  registrationFee: {
    key: "registrationFee",
    label: "Patient Registration Fee",
    description: "Assigned fee automatically billed during new patient registration & HIM folder creation.",
    defaultCategory: "Misc",
    defaultGroup: "Records & HIM",
    tag: "Registration",
  },
  consultationGopdFee: {
    key: "consultationGopdFee",
    label: "General Consultation (GOPD)",
    description: "Standard outpatient clinic consultation fee for general practitioner and primary doctor visits.",
    defaultCategory: "Procedure",
    defaultGroup: "General Outpatient (GOPD)",
    tag: "Consultation (GOPD)",
  },
  consultationSpecialistFee: {
    key: "consultationSpecialistFee",
    label: "Specialist Consultation Fee",
    description: "Tariff for senior medical specialist and consultant reviews (e.g., Surgery, O&G, Paediatrics).",
    defaultCategory: "Procedure",
    defaultGroup: "Specialist Clinics",
    tag: "Specialist Consult",
  },
  emergencyTriageFee: {
    key: "emergencyTriageFee",
    label: "Emergency & Triage Fee",
    description: "Billed on arrival at Accident & Emergency for acute casualty assessment and vital stabilization.",
    defaultCategory: "Procedure",
    defaultGroup: "Emergency (A&E)",
    tag: "Emergency/Triage",
  },
  inpatientAdmissionFee: {
    key: "inpatientAdmissionFee",
    label: "Inpatient Admission Processing Fee",
    description: "One-off administrative and nursing processing fee charged when admitting a patient to a ward.",
    defaultCategory: "Nursing",
    defaultGroup: "Inpatient Care",
    tag: "Admission",
  },
  dailyBedChargeFee: {
    key: "dailyBedChargeFee",
    label: "Daily Bed & Accommodation Fee",
    description: "Base daily inpatient bed charge applied per overnight stay in general ward rooms.",
    defaultCategory: "Nursing",
    defaultGroup: "Wards & Nursing",
    tag: "Daily Bed",
  },
  cardRenewalFee: {
    key: "cardRenewalFee",
    label: "Hospital Card / File Renewal",
    description: "Periodic or annual patient digital hospital card validation and file archiving retrieval fee.",
    defaultCategory: "Misc",
    defaultGroup: "Records & HIM",
    tag: "Card Renewal",
  },
};

export interface FeeAssignmentsWire {
  assignments: Record<CoreSystemFeeKey, string | null>;
  resolvedFees: Record<CoreSystemFeeKey, FeeItemWire | null>;
}

export type UpdateFeeAssignmentsPayload = Partial<
  Record<`${CoreSystemFeeKey}Id`, string | null>
>;

export interface CreateFeeItemInput {
  code: string;
  name: string;
  category: FeeCategory;
  groupName?: string | null;
  unitPrice: number;
  active?: boolean;
  assignedCoreKey?: CoreSystemFeeKey | null;
}

export interface UpdateFeeItemInput {
  code?: string;
  name?: string;
  category?: FeeCategory;
  groupName?: string | null;
  unitPrice?: number;
  active?: boolean;
  assignedCoreKey?: CoreSystemFeeKey | null;
}

/* ----------------------------------------------------------- Client Helpers */

/** Retrieve core system fee assignments from browser client. */
export function apiGetFeeAssignments(): Promise<FeeAssignmentsWire> {
  return apiFetch<FeeAssignmentsWire>("/fees/assignments");
}

/** Update core system fee assignments mapping from browser client. */
export function apiUpdateFeeAssignments(
  payload: UpdateFeeAssignmentsPayload,
): Promise<FeeAssignmentsWire> {
  return apiFetch<FeeAssignmentsWire>("/fees/assignments", {
    method: "PUT",
    body: payload,
  });
}

/** Create a new fee item from browser client. */
export function apiCreateFeeItem(input: CreateFeeItemInput): Promise<FeeItemWire> {
  return apiFetch<FeeItemWire>("/fees", {
    method: "POST",
    body: input,
  });
}

/** Update an existing fee item from browser client. */
export function apiUpdateFeeItem(
  id: string,
  input: UpdateFeeItemInput,
): Promise<FeeItemWire> {
  return apiFetch<FeeItemWire>(`/fees/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: input,
  });
}

/** Delete a fee item from browser client. */
export function apiDeleteFeeItem(id: string): Promise<{ success: boolean; id: string }> {
  return apiFetch<{ success: boolean; id: string }>(
    `/fees/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
    },
  );
}
