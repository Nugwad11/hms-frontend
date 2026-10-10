import type { ReactNode } from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell/app-shell";
import { getAlerts } from "@/lib/alerts";
import { getNavCounts } from "@/lib/counts";
import { ageFrom, formatDateLong } from "@/lib/format";
import { TODAY, patients } from "@/lib/mock-data";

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
 */
export default function DashboardLayout({ children }: { children: ReactNode }) {
  const counts = getNavCounts();
  const alerts = getAlerts();

  // Only the fields the lookup needs cross into the client bundle.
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
      counts={counts}
      patients={refs}
      alerts={alerts}
      facilityDate={formatDateLong(TODAY)}
    >
      {children}
    </AppShell>
  );
}
