import { apiFetch } from "./api";

export type BedStatus = "Occupied" | "Available" | "Cleaning" | "Reserved";

export interface DetailedWard {
  id: string;
  name: string;
  code: string;
  clinicId: string | null;
  departmentId: string | null;
  departmentName: string | null;
  consultantId: string | null;
  consultantName: string | null;
  dailyCharge: number;
  active: boolean;
  sortOrder: number;
  bedCount: number;
  occupiedCount: number;
  availableCount: number;
  cleaningCount: number;
  reservedCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface DetailedBed {
  id: string;
  wardId: string;
  wardName: string;
  wardCode: string;
  label: string;
  status: BedStatus;
  dailyCharge: number;
  notes?: string | null;
  active: boolean;
  sortOrder: number;
  patientEmrId?: string;
  patientName?: string;
  admissionId?: string;
  diagnosis?: string;
  admittedAt?: string;
  consultant?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WardDetails extends DetailedWard {
  beds: DetailedBed[];
}

export interface CreateWardInput {
  name: string;
  code: string;
  departmentId?: string | null;
  clinicId?: string | null;
  consultantId?: string | null;
  dailyCharge?: number;
  active?: boolean;
  sortOrder?: number;
}

export interface UpdateWardInput {
  name?: string;
  code?: string;
  departmentId?: string | null;
  clinicId?: string | null;
  consultantId?: string | null;
  dailyCharge?: number;
  active?: boolean;
  sortOrder?: number;
}

export interface CreateBedInput {
  wardId: string;
  label: string;
  dailyCharge?: number;
  status?: BedStatus;
  notes?: string | null;
  active?: boolean;
  sortOrder?: number;
}

export interface UpdateBedInput {
  label?: string;
  dailyCharge?: number;
  status?: BedStatus;
  notes?: string | null;
  active?: boolean;
  sortOrder?: number;
}

export interface AdmitPatientInput {
  patientEmrId: string;
  bedId: string;
  diagnosis?: string;
  consultantId?: string;
}

export interface DischargeInput {
  admissionId: string;
  dischargeType: "Normal discharge" | "Refer to another facility" | "Deceased";
  dischargeSummary?: string | null;
  dischargedToFacilityName?: string | null;
  nextBedStatus?: "Available" | "Cleaning";
}

/* ---------------------------------------------------- client API methods */

/** Fetch all wards with occupancy counts and attached department names */
export async function fetchDetailedWards(): Promise<DetailedWard[]> {
  return apiFetch<DetailedWard[]>("/wards?detailed=true");
}

/** Fetch a single ward with its complete list of beds and occupant info */
export async function fetchWardDetails(id: string): Promise<WardDetails> {
  return apiFetch<WardDetails>(`/wards/${encodeURIComponent(id)}`);
}

/** Create a new ward attached to a department */
export async function createWard(input: CreateWardInput): Promise<DetailedWard> {
  return apiFetch<DetailedWard>("/wards", {
    method: "POST",
    body: input,
  });
}

/** Update an existing ward */
export async function updateWard(id: string, input: UpdateWardInput): Promise<DetailedWard> {
  return apiFetch<DetailedWard>(`/wards/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: input,
  });
}

/** Delete a ward (must have 0 configured beds) */
export async function deleteWard(id: string): Promise<void> {
  return apiFetch<void>(`/wards/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

/** Add a bed to a ward */
export async function createBed(wardId: string, input: Omit<CreateBedInput, "wardId">): Promise<DetailedBed> {
  return apiFetch<DetailedBed>(`/wards/${encodeURIComponent(wardId)}/beds`, {
    method: "POST",
    body: input,
  });
}

/** Update bed details or bed status */
export async function updateBed(bedId: string, input: UpdateBedInput): Promise<DetailedBed> {
  return apiFetch<DetailedBed>(`/wards/beds/${encodeURIComponent(bedId)}`, {
    method: "PATCH",
    body: input,
  });
}

/** Delete a bed (must not be occupied) */
export async function deleteBed(bedId: string): Promise<void> {
  return apiFetch<void>(`/wards/beds/${encodeURIComponent(bedId)}`, {
    method: "DELETE",
  });
}

/** Admit a patient into a specific bed */
export async function admitPatientToBed(input: AdmitPatientInput): Promise<{ id: string; admitted: boolean }> {
  return apiFetch<{ id: string; admitted: boolean }>("/admissions", {
    method: "POST",
    body: input,
  });
}

/** Discharge a patient from their bed and update the bed status */
export async function dischargePatient(input: DischargeInput): Promise<unknown> {
  return apiFetch<unknown>("/admissions/discharge", {
    method: "POST",
    body: input,
  });
}
