import { serverApiFetch } from "./api-server";
import type { BillLine, UnbilledTab } from "./types";

/** `GET /api/v1/billing` — optional queue tab filter. */
export function getBillLines(tab?: UnbilledTab): Promise<BillLine[]> {
  const query = tab ? `?tab=${encodeURIComponent(tab)}` : "";
  return serverApiFetch<BillLine[]>(`/billing${query}`);
}

/** Convenience wrapper for the main dashboard queue. */
export function getUnbilledLines(): Promise<BillLine[]> {
  return getBillLines("Unbilled");
}
