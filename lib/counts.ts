import {
  appointments,
  clinicalTasks,
  dashboardCounts,
  imagingRequests,
  labRequests,
  prescriptions,
} from "./mock-data";

/**
 * Queue depths for the sidebar, keyed by route.
 *
 * Computed on the server so the numbers reflect the data rather than a
 * hardcoded figure that drifts out of date.
 */
export function getNavCounts(): Record<string, number> {
  const c = dashboardCounts();
  return {
    "/dashboard/appointments": appointments.filter((a) => a.start.startsWith("2016-05-04")).length,
    "/dashboard/encounters": c.awaitingCharting,
    "/dashboard/inpatients": c.inbound,
    "/dashboard/clinical-tasks": c.tasksOverdue,
    "/dashboard/lab":
      labRequests.filter(
        (l) => l.state === "Open Request" || l.state === "Awaiting approval" || l.state === "Rejected",
      ).length,
    "/dashboard/imaging":
      imagingRequests.filter((i) => i.state === "Open request" || i.state === "Awaiting").length,
    "/dashboard/pharmacy": prescriptions.filter((p) => p.state === "Open").length,
    "/dashboard/billing": c.unbilledCount + c.claimsDraft,
  };
}

export type NavCounts = Record<string, number>;

/** Convenience re-export so server components import from one place. */
export { dashboardCounts, clinicalTasks };
