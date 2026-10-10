import type { Tone } from "@/components/ui/badge";
import { ewsFrom } from "./ews";
import {
  clinicalTasks,
  inboundPatients,
  labRequests,
  patientName,
  vitalReadings,
} from "./mock-data";

export interface AppAlert {
  id: string;
  tone: Tone;
  title: string;
  detail: string;
  href: string;
}

/**
 * Alerts for the topbar.
 *
 * Only conditions the specification treats as needing prompt attention are
 * raised: a high aggregate early warning score, an overdue observation task, a
 * rejected specimen and patients admitted without a bed.
 */
export function getAlerts(): AppAlert[] {
  const alerts: AppAlert[] = [];

  // Latest reading per admitted patient drives the EWS alert.
  for (const [emrId, readings] of Object.entries(vitalReadings)) {
    const latest = [...readings].sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))[0];
    if (!latest) continue;

    const band = ewsFrom(latest);
    if (band.score >= 5) {
      alerts.push({
        id: `ews-${emrId}`,
        tone: band.score >= 7 ? "danger" : "warn",
        title: `${patientName(emrId)} — EWS ${band.score}`,
        detail: `${band.label}. RR ${latest.respiratoryRate}, SpO₂ ${latest.oxygenSaturation}%, T ${latest.temperature} °C, BP ${latest.systolic}/${latest.diastolic}, pulse ${latest.pulse}.`,
        href: `/dashboard/patients/${encodeURIComponent(emrId)}?tab=vitals`,
      });
    }
  }

  for (const task of clinicalTasks) {
    if (task.status !== "Overdue") continue;
    alerts.push({
      id: task.id,
      tone: "warn",
      title: `${task.category} overdue — ${patientName(task.patientEmrId)}`,
      detail: `${task.interval}, ${task.completedCount} of ${task.taskCount} recorded.`,
      href: "/dashboard/clinical-tasks",
    });
  }

  for (const request of labRequests) {
    if (request.state !== "Rejected") continue;
    alerts.push({
      id: request.id,
      tone: "danger",
      title: `${request.id} rejected — ${request.patientName}`,
      detail: request.rejectedReason ?? "Specimen rejected by the laboratory.",
      href: "/dashboard/lab",
    });
  }

  if (inboundPatients.length > 0) {
    alerts.push({
      id: "inbound-beds",
      tone: "info",
      title: `${inboundPatients.length} patient${inboundPatients.length === 1 ? "" : "s"} awaiting a bed`,
      detail: inboundPatients.map((a) => a.patientName).join(", "),
      href: "/dashboard/inpatients",
    });
  }

  return alerts;
}
