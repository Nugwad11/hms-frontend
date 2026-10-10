import { serverApiFetch } from "./api-server";
import type { ClinicalTask, SpecialEvent } from "./types";

/**
 * Clinical task board.
 *
 * `GET /api/v1/clinical-tasks` returns the task board, sorted server-side by
 * status and newest start first. We keep the local status pill logic in the
 * page, using the same filter semantics as the mock dashboard.
 */
export function getClinicalTasks(): Promise<ClinicalTask[]> {
  return serverApiFetch<ClinicalTask[]>("/clinical-tasks");
}

/**
 * Special events and ward observations.
 */
export function getSpecialEvents(): Promise<SpecialEvent[]> {
  return serverApiFetch<SpecialEvent[]>("/special-events");
}
