import { serverApiFetch } from "./api-server";
import type { LabRequest } from "./types";

/**
 * Laboratory worklist.
 *
 * `GET /api/v1/lab-requests` returns the whole list, newest first, with the
 * `?patient=` filter optional. The page filters its tabs client-side (there is
 * deliberately no `?state=`), and the request rows carry the full pipeline —
 * specimen, receipt, results and approval — so one read renders every tab and
 * the per-stage counts cannot disagree with the rows they describe.
 *
 * The wire type is the contract (`LabRequest`), and the backend maps its row
 * model onto it byte-for-byte — every optional field is omitted, never `null`
 * (see `hms-backend/BUILD_STATUS.md`, "The laboratory module").
 *
 * A failure is not swallowed into an empty list: the dashboard's lab pipeline
 * depends on the same rows the lab page does, and a page that renders "no open
 * work" when the read failed would send a lab bench home. The error propagates
 * to the app-level `error.tsx`.
 */
export function getLabRequests(): Promise<LabRequest[]> {
  return serverApiFetch<LabRequest[]>("/lab-requests");
}