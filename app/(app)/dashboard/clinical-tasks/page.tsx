import type { Metadata } from "next";
import { getClinicalTasks, getSpecialEvents } from "@/lib/clinical-tasks";
import { ClinicalTasksClient } from "./clinical-tasks-client";

/**
 * Nursing Services / Clinical Task Board.
 *
 * Observations scheduled by category, interval and task count.
 * Connects directly to PostgreSQL with real-time modal scheduling,
 * quick vital charting, and ward event logging.
 */
export const metadata: Metadata = {
  title: "Clinical tasks",
};

export default async function ClinicalTasksPage() {
  const [clinicalTasks, specialEvents] = await Promise.all([
    getClinicalTasks().catch(() => []),
    getSpecialEvents().catch(() => []),
  ]);

  return (
    <ClinicalTasksClient
      initialTasks={clinicalTasks}
      initialSpecialEvents={specialEvents}
    />
  );
}
