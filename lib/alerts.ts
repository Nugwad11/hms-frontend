import type { Tone } from "@/components/ui/badge";
import { serverApiFetch } from "./api-server";

export interface AppAlert {
  id: string;
  tone: Tone;
  title: string;
  detail: string;
  href: string;
}

/**
 * Topbar alerts.
 *
 * The feed is built on the backend (`GET /api/v1/alerts`) rather than here: the
 * EWS branch scores the latest vitals with the same rules as `lib/ews.ts`, and
 * the overdue-task, rejected-specimen and inbound-without-a-bed branches share
 * the dashboard's definitions. Keeping the derivation server-side means the
 * dashboard, the patient profile and any future notification channel agree.
 *
 * A failure is deliberately *not* swallowed into an empty feed: "Nothing
 * outstanding" for a hospital's alert bar must mean the check ran and found
 * nothing, not that the check could not run. The error propagates; the app-level
 * `error.tsx` (Appendix C step 7) is where it will surface.
 */
export function getAlerts(): Promise<AppAlert[]> {
  return serverApiFetch<AppAlert[]>("/alerts", {
    next: { revalidate: 15 },
  });
}
