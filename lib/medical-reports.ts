import { serverApiFetch } from "./api-server";
import type { MedicalReport } from "./types";

/**
 * Medical reports worklist.
 *
 * `GET /api/v1/medical-reports` returns the whole list, newest first, with the
 * `?patient=` filter optional. The page filters its `?state=` client-side
 * against the full list (there is deliberately no server-side `?state=`), and
 * the request rows carry the business centre, medical examination, referring
 * person or company and life-cycle state — so one read renders every status
 * filter and the meta counts cannot disagree with the rows they describe.
 *
 * The wire type is the contract (`MedicalReport`), and the backend maps its row
 * model onto it byte-for-byte — the note list keeps the row UUID as its `id`
 * (there is no note business-id series) and every optional field is omitted,
 * never `null` (see `hms-backend/BUILD_STATUS.md`, "The medical-reports
 * module").
 *
 * A failure is not swallowed into an empty list: a reports office that renders
 * "no report requests" when the read failed could quietly strand a request.
 * The error propagates to the app-level `error.tsx`.
 */
export function getMedicalReports(patient?: string): Promise<MedicalReport[]> {
  const query = patient ? `?patient=${encodeURIComponent(patient)}` : "";
  return serverApiFetch<MedicalReport[]>(`/medical-reports${query}`);
}