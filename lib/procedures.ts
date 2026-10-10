import { serverApiFetch } from "./api-server";
import type { ProcedureRequest } from "./types";

/**
 * Procedure worklist.
 *
 * `GET /api/v1/procedures` returns the full list, newest-first within each
 * status group, and optional `?patient=` filtering. The dashboard page filters
 * the list client-side by status pills so one read can drive every view.
 */
export function getProcedures(): Promise<ProcedureRequest[]> {
  return serverApiFetch<ProcedureRequest[]>("/procedures");
}
