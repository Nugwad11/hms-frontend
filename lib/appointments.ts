import { serverApiFetch } from "./api-server";
import type { Appointment, Clinic, Resource } from "./types";

/**
 * Wire shape of one appointment row.
 *
 * The API flattens the relations, so `clinic`, `department` and `clinician`
 * arrive as display names (or `null`) rather than nested objects.
 */
type AppointmentRow = Omit<Appointment, "clinic" | "department" | "clinician"> & {
  clinic: string | null;
  department: string | null;
  clinician: string | null;
};

/**
 * Appointment booking list.
 *
 * `GET /api/v1/appointments` returns a cursor-paginated page (`{ data, meta }`),
 * but `serverApiFetch` already unwraps the success envelope, so the resolved
 * value is the rows array itself. The page calls it with a generous `limit` so
 * the calendar and clinic list render from a single read without chasing
 * pagination controls.
 */
export async function getAppointments(): Promise<Appointment[]> {
  const rows = await serverApiFetch<AppointmentRow[]>("/appointments?limit=200");
  return rows as Appointment[];
}

/**
 * Missed appointments list for the loss follow-up queue.
 */
export async function getLossFollowUps(): Promise<Appointment[]> {
  const rows = await serverApiFetch<AppointmentRow[]>("/appointments/loss-follow-ups?limit=200");
  return rows as Appointment[];
}

/**
 * Locations and devices with their bookings today.
 */
export async function getResources(): Promise<Resource[]> {
  return serverApiFetch<Resource[]>("/resources");
}

/**
 * Active clinics and their associated departments.
 */
export async function getClinics(): Promise<Clinic[]> {
  return serverApiFetch<Clinic[]>("/clinics");
}

