import { serverApiFetch } from "./api-server";
import type {
  Admission,
  AntenatalEnrollment,
  Bed,
  BillLine,
  Claim,
  ClinicalTask,
  Encounter,
  ImagingRequest,
  LabRequest,
  MarEntry,
  MedicalHistoryEntry,
  Patient,
  PatientDocument,
  PhysiotherapySession,
  Prescription,
  ProcedureRequest,
  SpecialEvent,
  VitalReading,
} from "./types";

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

async function safeFetch<T>(path: string, fallback: T): Promise<T> {
  try {
    return await serverApiFetch<T>(path);
  } catch (err) {
    console.warn(`Failed to fetch ${path}:`, err);
    return fallback;
  }
}

export function getPatientEncounters(emrId: string): Promise<Encounter[]> {
  return safeFetch<Encounter[]>(`/encounters?patient=${encodeURIComponent(emrId)}`, []);
}

export function getPatientVitals(emrId: string): Promise<VitalReading[]> {
  return safeFetch<VitalReading[]>(`/vital-readings?patient=${encodeURIComponent(emrId)}`, []);
}

export function getPatientClinicalTasks(emrId: string): Promise<ClinicalTask[]> {
  return safeFetch<ClinicalTask[]>(`/clinical-tasks?patient=${encodeURIComponent(emrId)}`, []);
}

export function getPatientSpecialEvents(emrId: string): Promise<SpecialEvent[]> {
  return safeFetch<SpecialEvent[]>(`/special-events?patient=${encodeURIComponent(emrId)}`, []);
}

export function getPatientMar(emrId: string): Promise<MarEntry[]> {
  return safeFetch<MarEntry[]>(`/mar?patient=${encodeURIComponent(emrId)}`, []);
}

export function getPatientLabs(emrId: string): Promise<LabRequest[]> {
  return safeFetch<LabRequest[]>(`/lab-requests?patient=${encodeURIComponent(emrId)}`, []);
}

export function getPatientImaging(emrId: string): Promise<ImagingRequest[]> {
  return safeFetch<ImagingRequest[]>(`/imaging-requests?patient=${encodeURIComponent(emrId)}`, []);
}

export function getPatientPrescriptions(emrId: string): Promise<Prescription[]> {
  return safeFetch<Prescription[]>(`/prescriptions?patient=${encodeURIComponent(emrId)}`, []);
}

export function getPatientBillLines(emrId: string): Promise<BillLine[]> {
  return safeFetch<BillLine[]>(`/billing?patient=${encodeURIComponent(emrId)}&tab=Unbilled`, []);
}

export function getPatientClaims(emrId: string): Promise<Claim[]> {
  return safeFetch<Claim[]>(`/claims?patient=${encodeURIComponent(emrId)}`, []);
}

export function getPatientMedicalHistory(emrId: string): Promise<MedicalHistoryEntry[]> {
  return safeFetch<MedicalHistoryEntry[]>(`/medical-history?patient=${encodeURIComponent(emrId)}`, []);
}

export async function getPatientAntenatal(emrId: string): Promise<AntenatalEnrollment | null> {
  const list = await safeFetch<AntenatalEnrollment[]>(`/antenatal?patient=${encodeURIComponent(emrId)}`, []);
  return list[0] ?? null;
}

export function getPatientPhysiotherapy(emrId: string): Promise<PhysiotherapySession[]> {
  return safeFetch<PhysiotherapySession[]>(`/physiotherapy?patient=${encodeURIComponent(emrId)}`, []);
}

export function getPatientDocuments(emrId: string): Promise<PatientDocument[]> {
  return safeFetch<PatientDocument[]>(`/attachments?patient=${encodeURIComponent(emrId)}`, []);
}

export function getPatientBeds(emrId: string): Promise<Bed[]> {
  return safeFetch<Bed[]>(`/beds?patient=${encodeURIComponent(emrId)}`, []);
}

export function getPatientAdmissions(emrId: string): Promise<Admission[]> {
  return safeFetch<Admission[]>(`/admissions?patient=${encodeURIComponent(emrId)}`, []);
}

export function getPatientProcedures(emrId: string): Promise<ProcedureRequest[]> {
  return safeFetch<ProcedureRequest[]>(`/procedures?patient=${encodeURIComponent(emrId)}`, []);
}