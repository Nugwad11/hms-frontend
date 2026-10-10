import { serverApiFetch } from "./api-server";
import type { PhysiotherapySession } from "./types";

/**
 * Physiotherapy registration list.
 *
 * `GET /api/v1/physiotherapy` returns the full registration list. The page
 * partitions the rows into upcoming and past sessions in the browser so one read
 * can drive every view.
 */
export function getPhysiotherapySessions(): Promise<PhysiotherapySession[]> {
  return serverApiFetch<PhysiotherapySession[]>("/physiotherapy");
}
