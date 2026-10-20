import type { Metadata } from "next";
import { getPhysiotherapySessions } from "@/lib/physiotherapy";
import { PhysiotherapyClient } from "./physiotherapy-client";

/**
 * Physiotherapy & Rehabilitation.
 *
 * Registrations track the rehabilitation sessions remaining on each patient's plan.
 * Full actions: register new sessions modal, record attendance, top-up quota, and discharge.
 */
export const metadata: Metadata = {
  title: "Physiotherapy",
};

export default async function PhysiotherapyPage() {
  const sessions = await getPhysiotherapySessions().catch(() => []);

  return <PhysiotherapyClient initialSessions={sessions} />;
}
