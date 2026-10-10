import { serverApiFetch } from "./api-server";
import type { ImagingRequest } from "./types";

/**
 * Imaging worklist.
 *
 * `GET /api/v1/imaging-requests` returns the whole list, newest first, with the
 * `?patient=` filter optional. The page filters its tabs client-side (there is
 * deliberately no `?state=`), and the request rows carry the full pipeline —
 * capture, report and approval — so one read renders every tab and the
 * per-stage counts cannot disagree with the rows they describe.
 *
 * The wire type is the contract (`ImagingRequest`), and the backend maps its row
 * model onto it byte-for-byte — every optional field is omitted, never `null`
 * (see `hms-backend/BUILD_STATUS.md`, "The imaging module").
 *
 * A failure is not swallowed into an empty list: an imaging department that
 * renders "nothing in this queue" when the read failed could leave a study
 * unreported. The error propagates to the app-level `error.tsx`.
 */
export function getImagingRequests(): Promise<ImagingRequest[]> {
  return serverApiFetch<ImagingRequest[]>("/imaging-requests");
}