import { serverApiFetch } from "./api-server";
import type { ConsumableRequest } from "./types";

/**
 * Non-drug consumables worklist.
 *
 * `GET /api/v1/consumable-requests` returns the whole list, newest first, with
 * the `?patient=` filter optional. The page filters its tabs client-side (there
 * is deliberately no `?state=`), and the request rows carry the full lifecycle —
 * request, fill (quantity + batch) and cancellation — so one read renders every
 * tab and the per-state counts cannot disagree with the rows they describe.
 *
 * The wire type is the contract (`ConsumableRequest`), and the backend maps its
 * row model onto it byte-for-byte — every optional field is omitted, never
 * `null` (see `hms-backend/BUILD_STATUS.md`, "The consumables module").
 *
 * A failure is not swallowed into an empty list: a ward consumable that renders
 * "nothing in this queue" when the read failed could leave a request unfilled.
 * The error propagates to the app-level `error.tsx`.
 */
export function getConsumableRequests(): Promise<ConsumableRequest[]> {
  return serverApiFetch<ConsumableRequest[]>("/consumable-requests");
}