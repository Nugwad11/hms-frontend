import type { Metadata } from "next";
import { getAntenatalEnrollments } from "@/lib/antenatal";
import { AntenatalClient } from "./antenatal-client";

/**
 * Antenatal Services / Maternity Care.
 *
 * Booking records the clinical reason (routine or complication), the obstetrician,
 * the last menstrual period (LMP) and its source, expected delivery date (EDD),
 * and automatically logs all ANC visit appointments until delivery.
 */
export const metadata: Metadata = {
  title: "Antenatal",
};

export default async function AntenatalPage() {
  const antenatalEnrollments = await getAntenatalEnrollments().catch(() => []);

  return <AntenatalClient initialEnrollments={antenatalEnrollments} />;
}
