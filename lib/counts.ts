import { serverApiFetch } from "./api-server";
import type { DashboardSummary } from "./types";

/**
 * Dashboard counts — the sidebar badges and the KPI object.
 *
 * Both are projections of one backend read (`computeSummary`), so the sidebar
 * depth for a queue and the dashboard tile for the same queue cannot disagree.
 * The numbers are part of the chrome, so they are fetched on the server and
 * rendered into the first paint rather than filled in by a client round trip.
 *
 * `getNavCounts` returns only the eight routes §8.7 defines a badge for; the
 * other seven module routes are deliberately absent, and the sidebar treats a
 * missing key as "no badge".
 */

/** Sidebar queue depths, keyed by route. */
export type NavCounts = Record<string, number>;

/** `GET /api/v1/dashboard/nav-counts` — the eight sidebar badges. */
export function getNavCounts(): Promise<NavCounts> {
  return serverApiFetch<NavCounts>("/dashboard/nav-counts", {
    next: { revalidate: 15 },
  });
}

/** `GET /api/v1/dashboard/summary` — the 23-key KPI object. */
export function getDashboardSummary(): Promise<DashboardSummary> {
  return serverApiFetch<DashboardSummary>("/dashboard/summary", {
    next: { revalidate: 15 },
  });
}
