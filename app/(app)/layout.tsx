import type { ReactNode } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell/app-shell";
import { ShellFallback } from "@/components/app-shell/shell-fallback";
import { getAlerts, type AppAlert } from "@/lib/alerts";
import { getNavCounts } from "@/lib/counts";
import { ageFrom, formatDateLong } from "@/lib/format";
import { TODAY, patients } from "@/lib/mock-data";
import { getSession } from "@/lib/session";
import type { SessionProfile } from "@/lib/session-types";

export const metadata: Metadata = {
  title: {
    default: "Workspace",
    template: "%s · Meridian",
  },
  description: "Clinical and administrative workspace for Meridian General Hospital.",
  // An authenticated workspace should not be indexed; the marketing site is.
  robots: { index: false, follow: false },
};

/**
 * Dashboard shell. Kept out of the marketing root layout so `/dashboard` gets
 * application chrome instead of the site nav and footer.
 *
 * The session is read here, on the server, so the chrome shows the real user
 * without a client round trip. `proxy.ts` has already turned away visitors with
 * no session cookies; this is the authoritative check that the access cookie is
 * still valid, and it is what catches an expired one.
 *
 * The queue badges and the alert feed are live (`/dashboard/nav-counts`,
 * `/alerts`). The patient lookup still reads the placeholder dataset: the ranked
 * combobox must query `GET /patients/search?q=` server-side rather than filter a
 * bundle shipped to the browser, and that endpoint is the Contract-drift §C.2
 * backend change still outstanding.
 *
 * ## Failure behaviour
 *
 * All of the shell's server fetch happens here, and none of it may throw: a
 * layout error is not routed through `error.tsx` or `global-error.tsx` (a
 * segment layout fails a layer above those boundaries), so an uncaught throw
 * would surface as Next's built-in error document. The fetches are therefore
 * caught and rendered as a full-page fallback (`ShellFallback`) instead. The
 * `redirect()` below must stay outside the `try` — it works by throwing a
 * NEXT_REDIRECT sentinel that the catch would otherwise swallow.
 *
 * One error is deliberately not swallowed: during static generation Next's
 * `cookies()` throws a `DYNAMIC_SERVER_USAGE` sentinel to signal that a route
 * is request-time rendered. Catching it would let the routes look static.
 */

/** Next's static-generation signal, thrown by `cookies()`/`headers()`. */
const DYNAMIC_SERVER_USAGE = "DYNAMIC_SERVER_USAGE";

/** True when an error is Next telling us the route cannot render statically. */
function isDynamicServerUsage(error: unknown): boolean {
  return (error as { digest?: string } | null)?.digest === DYNAMIC_SERVER_USAGE;
}

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  // The facility date must be evaluated per request rather than frozen during
  // prerendering. Use local calendar fields to reflect the hospital's timezone.
  await connection();
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  let session: SessionProfile | null = null;
  let counts: Record<string, number> = {};
  let alerts: AppAlert[] = [];

  try {
    // Parallelize all layout server fetches to avoid sequential waterfalls
    const [sessionRes, countsRes, alertsRes] = await Promise.all([
      getSession(),
      getNavCounts().catch((err) => {
        if (isDynamicServerUsage(err)) throw err;
        console.error("Shell counts load failed:", err);
        return {} as Record<string, number>;
      }),
      getAlerts().catch((err) => {
        if (isDynamicServerUsage(err)) throw err;
        console.error("Shell alerts load failed:", err);
        return [] as AppAlert[];
      }),
    ]);
    session = sessionRes;
    counts = countsRes;
    alerts = alertsRes;
  } catch (error) {
    if (isDynamicServerUsage(error)) throw error;
    console.error("Shell session load failed:", error);
    return <ShellFallback />;
  }

  // `getSession` resolves `null` for 401/403 ("not signed in").
  if (!session) redirect("/login");
  if (session.user.mustChangePassword) redirect("/change-password");

  // Only the fields the lookup needs cross into the client bundle. Still the
  // placeholder dataset until `GET /patients/search` exists (see the header).
  const refs = patients.map((patient) => ({
    emrId: patient.emrId,
    name: `${patient.firstName} ${patient.lastName}`,
    sex: patient.sex,
    age: ageFrom(patient.dateOfBirth, TODAY),
    phone: patient.phone,
    billingProfile: patient.billingProfile,
    outstandingBalance: patient.outstandingBalance,
  }));

  return (
    <AppShell
      session={session}
      counts={counts}
      patients={refs}
      alerts={alerts}
      facilityDate={formatDateLong(today)}
    >
      {children}
    </AppShell>
  );
}
