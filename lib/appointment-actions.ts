import { apiFetch } from "./api";
import type { Appointment, AppointmentState } from "./types";

export interface UpdateAppointmentInput {
  state?: AppointmentState;
  checkedIn?: boolean;
  cancelled?: boolean;
  cancelReason?: string | null;
  startsAt?: string;
  durationMinutes?: number;
  department?: string | null;
  clinicId?: string | null;
  clinicianId?: string | null;
  roomResourceId?: string | null;
  notes?: string | null;
}

export interface CreateAppointmentInput {
  patientEmrId: string;
  department?: string;
  clinicId?: string;
  clinicianId?: string;
  roomResourceId?: string;
  appointmentType: "Regular visit" | "Follow up visit" | "Investigation review";
  state?: AppointmentState;
  startsAt: string;
  durationMinutes?: number;
  walkIn?: boolean;
  referredBy?: string;
  referralCompanyId?: string;
}

/** Update an appointment status (Confirmed, Unconfirmed, Missed) */
export async function updateAppointmentStatus(
  id: string,
  state: AppointmentState,
): Promise<Appointment> {
  return apiFetch<Appointment>(`/appointments/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: { state },
  });
}

/** Check-in an appointment */
export async function checkInAppointment(id: string): Promise<Appointment> {
  return apiFetch<Appointment>(`/appointments/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: { checkedIn: true, state: "Confirmed" },
  });
}

/** Cancel an appointment */
export async function cancelAppointment(
  id: string,
  cancelReason?: string,
): Promise<Appointment> {
  return apiFetch<Appointment>(`/appointments/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: { cancelled: true, cancelReason: cancelReason || "Cancelled by staff" },
  });
}

/** General update for an appointment (status, reschedule, check-in, etc.) */
export async function updateAppointment(
  id: string,
  input: UpdateAppointmentInput,
): Promise<Appointment> {
  return apiFetch<Appointment>(`/appointments/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: input,
  });
}
