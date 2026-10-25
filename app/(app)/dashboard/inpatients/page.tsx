import type { Metadata } from "next";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { BedBoard, HighestRiskBeds } from "@/components/dashboard/bed-board";
import { PageHeader, MetaPair } from "@/components/dashboard/page-header";
import { PatientLink } from "@/components/dashboard/patient-cell";
import { EmptyState, Panel, PanelHeader, Tabs, Td, Th } from "@/components/ui/panel";
import { formatDateTime } from "@/lib/format";
import { getAdmissions, getVitalReadings, getWards } from "@/lib/inpatients";
import { AdmitPatientButton } from "./admit-patient-button";

/**
 * Inpatient Care.
 *
 * Inbound patients are those admitted without a bed assigned; the bed board
 * lists only free beds for assignment because the bed charge starts at the
 * moment a bed is assigned.
 */
export const metadata: Metadata = {
  title: "Inpatients",
};

export default async function InpatientsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; patient?: string }>;
}) {
  const { tab, patient } = await searchParams;
  const active = tab ?? "board";
  const [wards, admissions, vitalReadings] = await Promise.all([
    getWards(),
    getAdmissions(),
    getVitalReadings(),
  ]);

  const allBeds = wards.flatMap((ward) => ward.beds);
  const occupied = allBeds.filter((bed) => bed.status === "Occupied").length;
  const available = allBeds.filter((bed) => bed.status === "Available").length;
  const cleaning = allBeds.filter((bed) => bed.status === "Cleaning").length;
  const reserved = allBeds.filter((bed) => bed.status === "Reserved").length;
  const stats = {
    total: allBeds.length,
    occupied,
    available,
    cleaning,
    reserved,
    percentOccupied: allBeds.length === 0 ? 0 : Math.round((occupied / allBeds.length) * 100),
  };

  const inboundPatients = admissions.filter((admission) => admission.inbound);
  const overdueTasks = 0;

  const tabs = [
    { label: "Bed board", href: "/dashboard/inpatients" },
    {
      label: "Inbound patients",
      href: "/dashboard/inpatients?tab=inbound",
      count: inboundPatients.length,
    },
    {
      label: "Observation risk",
      href: "/dashboard/inpatients?tab=risk",
    },
  ];

  return (
    <div className="mx-auto max-w-[100rem] space-y-8">
      <PageHeader
        eyebrow="Inpatient Care"
        title="Inpatients"
        description="Admission requests from the encounter, inbound patients awaiting a bed, the ward bed board and the early warning score for each occupied bed."
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <MetaPair label="Occupancy">
              {stats.occupied}/{stats.total} ({stats.percentOccupied}%)
            </MetaPair>
            <MetaPair label="Awaiting a bed">{inboundPatients.length}</MetaPair>
            <MetaPair label="Overdue tasks">{overdueTasks}</MetaPair>
          </div>
        }
        actions={
          <AdmitPatientButton
            beds={allBeds.filter((bed) => bed.status === "Available")}
            initialPatientEmrId={patient}
          />
        }
      />

      <Tabs
        items={tabs}
        active={`/dashboard/inpatients${active === "board" ? "" : `?tab=${active}`}`}
      />

      {active === "board" && (
        <div className="space-y-6">
          <Panel>
            <PanelHeader
              title="Bed board"
              description="Bed charge starts on assignment. Only free beds are listed when assigning."
              action={
                <span className="text-[0.8125rem] tabular-nums text-ink-faint">
                  {stats.percentOccupied}% occupied
                </span>
              }
            />
            <BedBoard wards={wards} vitalReadings={vitalReadings} />
          </Panel>
        </div>
      )}

      {active === "inbound" && (
        <Panel>
          <PanelHeader
            title="Inbound patients"
            count={inboundPatients.length}
            description="Admitted and awaiting a bed assignment."
            action={
              <Link href="/dashboard/inpatients" className={buttonClasses("secondary", "sm")}>
                Assign from board
              </Link>
            }
          />
          {inboundPatients.length === 0 ? (
            <EmptyState
              title="No patients awaiting a bed"
              description="Every admitted patient has a bed assigned."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[52rem] border-collapse text-left text-[0.8125rem]">
                <thead>
                  <tr>
                    <Th>Admission</Th>
                    <Th>Patient</Th>
                    <Th>Requested</Th>
                    <Th>Consultant</Th>
                    <Th align="right">Free beds</Th>
                    <Th />
                  </tr>
                </thead>
                <tbody>
                  {inboundPatients.map((admission) => (
                    <tr key={admission.id} className="hover:bg-canvas-alt/60">
                      <Td className="whitespace-nowrap font-mono text-[0.75rem] text-ink-soft">
                        {admission.id}
                      </Td>
                      <Td>
                        <PatientLink
                          emrId={admission.patientEmrId}
                          name={admission.patientName}
                        />
                      </Td>
                      <Td className="whitespace-nowrap text-ink-soft">
                        {formatDateTime(admission.requestedAt)}
                      </Td>
                      <Td className="whitespace-nowrap text-ink-soft">
                        {admission.consultant ?? "—"}
                      </Td>
                      <Td align="right" className="tabular-nums text-ink-soft">
                        {stats.available}
                      </Td>
                      <Td align="right">
                        <button type="button" className={buttonClasses("primary", "sm")}>
                          Assign bed
                        </button>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      )}

      {active === "risk" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel>
            <PanelHeader
              title="Highest observation risk"
              description="Occupied beds ranked by early warning score from the latest vitals."
            />
            <HighestRiskBeds wards={wards} vitalReadings={vitalReadings} limit={6} />
          </Panel>

          <Panel>
            <PanelHeader
              title="Ward load"
              count={wards.length}
              description="Occupied beds against total capacity per ward."
            />
            <ul className="divide-y divide-line">
              {wards.map((ward) => {
                const occupied = ward.beds.filter((b) => b.status === "Occupied").length;
                return (
                  <li
                    key={ward.name}
                    className="flex items-center justify-between gap-4 px-5 py-3"
                  >
                    <span className="text-[0.8125rem] font-medium text-ink">
                      {ward.name}
                    </span>
                    <span className="flex items-center gap-3">
                      <span className="text-[0.75rem] text-ink-faint">
                        {ward.beds.filter((b) => b.status === "Available").length} free
                      </span>
                      <span className="w-14 text-right text-[0.8125rem] tabular-nums text-ink">
                        {occupied}/{ward.beds.length}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className="border-t border-line px-5 py-3 text-[0.75rem] text-ink-faint">
              Discharge options are normal discharge, refer to another facility, or deceased.
            </p>
          </Panel>
        </div>
      )}
    </div>
  );
}
