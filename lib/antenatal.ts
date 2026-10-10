import { serverApiFetch } from "./api-server";
import type { AntenatalEnrollment } from "./types";

/**
 * Antenatal enrollment list.
 *
 * `GET /api/v1/antenatal` returns the facility worklist, newest booking first.
 * The dashboard applies the local search and reason filter in the page so the
 * list stays resilient to additional wire fields.
 */
export function getAntenatalEnrollments(): Promise<AntenatalEnrollment[]> {
  return serverApiFetch<AntenatalEnrollment[]>("/antenatal");
}
