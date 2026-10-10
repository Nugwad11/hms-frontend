import { serverApiFetch } from "./api-server";
import type { Appointment } from "./types";

interface AppointmentPageResponse {
  data: Array<
    Omit<Appointment, "clinic" | "department" | "clinician"> & {
      clinic: string | null;
      department: string | null;
      clinician: string | null;
    }
  >;
  meta: {
    nextCursor: string | null;
    hasMore: boolean;
    limit: number;
  };
}

/**
 * Appointment booking list.
 *
 * `GET /api/v1/appointments` returns a cursor-paginated page; the page calls it
 * with a generous `limit` so the calendar and clinic list can render from a
 * single read without chasing pagination controls.
 */
export async function getAppointments(): Promise<Appointment[]> {
  const page = await serverApiFetch<AppointmentPageResponse>("/appointments?limit=200");
  return page.data as Appointment[];
}

/**
 * Missed appointments list for the loss follow-up queue.
 */
export async function getLossFollowUps(): Promise<Appointment[]> {
  const page = await serverApiFetch<AppointmentPageResponse>("/appointments/loss-follow-ups?limit=200");
  return page.data as Appointment[];
}
