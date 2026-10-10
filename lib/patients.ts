import { serverApiFetch } from "./api-server";
import type { Patient } from "./types";

/**
 * A ranked patient search hit — what the shell combobox and the Find and
 * Create page render as one row. This is the demoted shape (§7.4), not the full
 * `PatientWire`: `name` is the denormalised "FirstName LastName", `age` is
 * whole years computed server-side against the facility clock, and the deep
 * profile fields (email, allergens, insurer, last visit) are absent.
 */
export interface PatientRef {
  emrId: string;
  name: string;
  sex: "Male" | "Female";
  age: number;
  phone: string;
  billingProfile: "Private" | "Insurance";
  outstandingBalance: number;
}

/**
 * Ranked patient search.
 *
 * `GET /api/v1/patients/search?q=` runs the §7.4 ranking ladder server-side
 * (EMR id exact → EMR id suffix → phone tail → name prefix → name contains →
 * name token) and returns at most 8 hits. The wire types these hits as
 * `PatientRef` byte-for-byte, with one recorded divergence
 * (`hms-backend/BUILD_STATUS.md`, "The patients module"): `phone` ships as
 * `string | null` because the column is nullable, so a null renders as "—"
 * rather than a blank cell.
 *
 * A failure is not swallowed into an empty list — a registry that renders "no
 * matching patient" because the read failed would let someone register a
 * duplicate. The error propagates to the app-level `error.tsx`, or back out of
 * the `/api/patient-search` route handler for the shell combobox.
 */
export function getPatientSearch(q: string): Promise<PatientRef[]> {
  return serverApiFetch<PatientRef[]>(`/patients/search?q=${encodeURIComponent(q)}`);
}

/**
 * First page of the registry, newest-registered first.
 *
 * `GET /api/v1/patients` returns a cursor-paginated list. The Find and Create
 * page shows the first page when no query is typed; each row is the full
 * `Patient` wire (the same contract the profile and the queue cells consume).
 */
export function getPatients(): Promise<Patient[]> {
  return serverApiFetch<Patient[]>("/patients");
}

export function getPatient(emrId: string): Promise<Patient | undefined> {
  return serverApiFetch<Patient | undefined>(`/patients/${encodeURIComponent(emrId)}`);
}