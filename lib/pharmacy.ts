import { serverApiFetch } from "./api-server";
import type { DrugBatch, Prescription } from "./types";

/**
 * Pharmacy worklist and drug inventory.
 *
 * `GET /api/v1/prescriptions` returns prescriptions (newest first), with an
 * optional `?patient=` filter. The page filters its tabs client-side (there is
 * deliberately no `?state=`), so one read renders every tab and the per-state
 * counts cannot disagree with the rows they describe.
 *
 * `GET /api/v1/drugs/batches` returns the active drug batches with valid stock
 * and expiry status.
 *
 * The wire types are the contracts (`Prescription`, `DrugBatch`), and the backend
 * maps its row models onto them byte-for-byte — every optional field is omitted,
 * never `null` (see `hms-backend/BUILD_STATUS.md`, "The pharmacy module").
 *
 * A failure is not swallowed into an empty list: a pharmacy dispensing queue that
 * renders "nothing in this queue" when the read failed would leave open orders
 * unfulfilled. The error propagates to the app-level `error.tsx`.
 */
export function getPrescriptions(patient?: string): Promise<Prescription[]> {
  const query = patient ? `?patient=${encodeURIComponent(patient)}` : "";
  return serverApiFetch<Prescription[]>(`/prescriptions${query}`);
}

export function getDrugBatches(): Promise<DrugBatch[]> {
  return serverApiFetch<DrugBatch[]>("/drugs/batches");
}
