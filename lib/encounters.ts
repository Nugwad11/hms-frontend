import { serverApiFetch } from "./api-server";
import type { Encounter } from "./types";

/**
 * Medical encounters worklist.
 *
 * `GET /api/v1/encounters` returns the whole list, newest first, with the
 * `?patient=` filter optional. The page filters its `?state=` client-side
 * against the full list (there is deliberately no server-side `?state=`), and
 * the rows carry everything the eleven-step clerking chart needs, so one read
 * renders the list, the filter pills and the meta counts from the same rows.
 *
 * The wire type is the contract (`Encounter`). One recorded divergence
 * (`hms-backend/BUILD_STATUS.md`, "The encounters module"): the source
 * `clinicId` / `clinicianId` columns are nullable, so `clinic` and `clinician`
 * ship as `string | null` even though the contract types them non-null — a row
 * can predate staff/clinic assignment. The page renders a missing value as
 * "—" rather than a blank cell.
 *
 * A failure is not swallowed into an empty list: a clinic that renders "no
 * encounters match this filter" when the read failed could leave a patient
 * uncharted. The error propagates to the app-level `error.tsx`.
 */
export function getEncounters(): Promise<Encounter[]> {
  return serverApiFetch<Encounter[]>("/encounters");
}