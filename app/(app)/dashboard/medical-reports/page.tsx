import type { Metadata } from "next";
import {
  dateTimeCell,
  idCell,
  ModuleList,
  patientCell,
  primaryCell,
  statusCell,
  textCell,
} from "../module-list";
import { getMedicalReports } from "@/lib/medical-reports";
import { NewMedicalReportButton } from "@/components/dashboard/new-medical-report-button";
import type { MedicalReport } from "@/lib/types";
import { MedicalReportDownloadButton } from "@/components/dashboard/medical-report-download-button";
import { MedicalReportsPatientFilter } from "./patient-filter";
import { NewMedicalReportModal } from "./new-medical-report-modal";

/**
 * Medical Report module.
 *
 * A report request names the business centre, the medical examination and the
 * referring person or referral company. Notes are added against the request
 * before it is approved.
 */
export const metadata: Metadata = {
  title: "Medical reports",
};

export default async function MedicalReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string; patient?: string | string[] }>;
}) {
  const { state, patient: rawPatient } = (await searchParams) ?? {};
  const patient = typeof rawPatient === "string" ? rawPatient : "";
  let medicalReports: MedicalReport[] = [];

  try {
    medicalReports = await getMedicalReports(patient || undefined);
  } catch (err) {
    console.error("Failed to load medical reports:", err);
  }

  const rows = (state ? medicalReports.filter((r) => r.state === state) : medicalReports) as unknown as Array<
    Record<string, unknown>
  >;
  const reportsById = new Map(medicalReports.map((report) => [report.id, report]));

  return (
    <div className="mx-auto max-w-[100rem] space-y-5">
      <MedicalReportsPatientFilter patient={patient} state={state} />
      <ModuleList
        config={{
        eyebrow: "Medical Report",
        title: "Medical reports",
        description:
          "Report requests record the business centre, the medical examination, and the referring person or referral company. Notes are added before a report is approved.",
        actionLabel: "New medical report",
        actionElement: <NewMedicalReportButton />,
        meta: [
          { label: "Requests", value: medicalReports.length },
          { label: "Open", value: medicalReports.filter((r) => r.state === "Open").length },
          { label: "Approved", value: medicalReports.filter((r) => r.state === "Approved").length },
        ],
        idKey: "id",
        columns: [
          { key: "id", header: "Request", render: idCell },
          { key: "patientName", header: "Patient", render: patientCell() },
          { key: "medicalExam", header: "Medical examination", render: primaryCell("medicalExam") },
          { key: "businessCentre", header: "Business centre", render: textCell("businessCentre") },
          { key: "referredBy", header: "Referred by", render: textCell("referredBy") },
          { key: "referralCompany", header: "Referral company", render: textCell("referralCompany") },
          { key: "requestedAt", header: "Requested", render: dateTimeCell("requestedAt") },
          { key: "state", header: "Status", render: statusCell("state") },
        ],
        rows,
        action: (row) => {
          const report = reportsById.get(String(row.id));
          return report ? <MedicalReportDownloadButton report={report} /> : null;
        },
        }}
        emptyTitle="No medical report requests"
        emptyDescription="Report requests raised against a business centre appear here."
      />
    </div>
  );
}
