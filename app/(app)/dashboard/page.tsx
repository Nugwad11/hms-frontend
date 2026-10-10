import type { Metadata } from "next";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Plus, UserSearch } from "@/components/ui/icons";
import { Panel, PanelHeader, Td, Th } from "@/components/ui/panel";
import { Metric, MetricRow } from "@/components/dashboard/metric";
import { PageHeader, MetaPair } from "@/components/dashboard/page-header";
import { PatientLink } from "@/components/dashboard/patient-cell";
import { Meter, PipelineStrip, QueueList } from "@/components/dashboard/queue";
import { getAppointments } from "@/lib/appointments";
import { getBillLines } from "@/lib/billing";
import { getDashboardSummary } from "@/lib/counts";
import { formatMoney, formatTime, formatNumber } from "@/lib/format";
import { getImagingRequests } from "@/lib/imaging";
import { getLabRequests } from "@/lib/lab";
import { getWards } from "@/lib/inpatients";

export const metadata: Metadata = {
  title: "Dashboard",
};

/**
 * The dashboard reads the live read models for the summary, appointment list,
 * ward occupancy, lab pipeline, imaging queue and Unbilled billing lines.
 * The summary remains the canonical source for KPI counts while the per-module
 * lists render the current rows from the API so the page reflects the facility
 * state rather than the design mock.
 */
function isSameCalendarDay(value: string, reference = new Date()): boolean {
  const date = new Date(value);
  return (
    date.getFullYear() === reference.getFullYear() &&
    date.getMonth() === reference.getMonth() &&
    date.getDate() === reference.getDate()
  );
}

export default async function DashboardPage() {
  const [c, appointments, labRequests, imagingRequests, wards, billLines] = await Promise.all([
    getDashboardSummary(),
    getAppointments(),
    getLabRequests(),
    getImagingRequests(),
    getWards(),
    getBillLines("Unbilled"),
  ]);

  const today = appointments
    .filter((appointment) => isSameCalendarDay(appointment.start))
    .sort((a, b) => a.start.localeCompare(b.start));
  const unbilledLines = billLines.filter((line) => !line.billed).slice(0, 5);

  return (
    <div className="mx-auto max-w-[100rem] space-y-8">
      <PageHeader
        eyebrow="Overview"
        title="Today on the floor"
        description="Everything waiting on a decision, ordered by the module that owns it."
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <MetaPair label="Facility">Meridian General Hospital</MetaPair>
            <MetaPair label="Branch">Main campus</MetaPair>
          </div>
        }
        actions={
          <>
            <Link href="/dashboard/patients" className={buttonClasses("secondary", "sm")}>
              <UserSearch className="size-4" />
              Find or create patient
            </Link>
            <Link href="/dashboard/appointments?new=1" className={buttonClasses("primary", "sm")}>
              <Plus className="size-4" />
              New appointment
            </Link>
          </>
        }
      />

      {/* ---------------------------------------------------------- numbers */}
      <section aria-label="Key figures">
        <MetricRow>
          <Metric
            label="Appointments today"
            value={c.appointmentsToday}
            meta={`${c.checkedIn} checked in`}
            href="/dashboard/appointments"
          />
          <Metric
            label="Awaiting charting"
            value={c.awaitingCharting}
            unit="patients"
            tone={c.awaitingCharting > 0 ? "warn" : "neutral"}
            meta={`${c.encountersInProgress} in progress`}
            href="/dashboard/encounters"
          />
          <Metric
            label="Awaiting a bed"
            value={c.inbound}
            unit="patients"
            tone={c.inbound > 0 ? "warn" : "neutral"}
            meta={`${c.beds.available} beds free`}
            href="/dashboard/inpatients"
          />
          <Metric
            label="Bed occupancy"
            value={`${c.beds.percentOccupied}%`}
            tone={c.beds.percentOccupied >= 90 ? "danger" : "brand"}
            meta={`${c.beds.occupied} of ${c.beds.total} beds occupied`}
            href="/dashboard/inpatients"
          />
        </MetricRow>

        <div className="mt-3">
          <MetricRow>
            <Metric
              label="Open lab requests"
              value={c.labOpen}
              unit="requests"
              tone={c.labOpen > 0 ? "info" : "neutral"}
              meta={`${c.labAwaitingApproval} awaiting approval · ${c.labRejected} rejected`}
              href="/dashboard/lab"
            />
            <Metric
              label="Prescriptions to fill"
              value={c.prescriptionsOpen}
              unit="prescriptions"
              tone={c.prescriptionsOpen > 0 ? "info" : "neutral"}
              meta={`${c.allergyAlerts} carry an allergy alert`}
              href="/dashboard/pharmacy"
            />
            <Metric
              label="Unbilled services"
              value={formatMoney(c.unbilledTotal)}
              tone={c.unbilledCount > 0 ? "warn" : "neutral"}
              meta={`${c.unbilledCount} services not yet billed`}
              href="/dashboard/billing?tab=Unbilled"
            />
            <Metric
              label="Claims outstanding"
              value={formatMoney(c.claimsOutstanding)}
              meta={`${c.claimsOpen} open · ${c.claimsDraft} draft`}
              href="/dashboard/billing?tab=Invoice%2FClaims"
            />
          </MetricRow>
        </div>
      </section>

      {/* ------------------------------------------------- clinic + queue */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Panel className="xl:col-span-2">
          <PanelHeader
            title="Today’s clinic"
            count={today.length}
            description="Appointment clinic list, ordered by start time."
            action={
              <Link
                href="/dashboard/appointments"
                className="text-[0.8125rem] font-medium text-brand-700 underline-offset-2 hover:underline"
              >
                Open calendar
              </Link>
            }
          />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[44rem] border-collapse text-left text-[0.8125rem]">
              <thead>
                <tr>
                  <Th className="w-20">Time</Th>
                  <Th>Patient</Th>
                  <Th>Clinic</Th>
                  <Th>Clinician</Th>
                  <Th>Type</Th>
                  <Th>State</Th>
                </tr>
              </thead>
              <tbody>
                {today.map((appointment) => (
                  <tr key={appointment.id} className="hover:bg-canvas-alt/60">
                    <Td className="whitespace-nowrap font-mono text-[0.75rem] tabular-nums text-ink-soft">
                      {formatTime(appointment.start)}
                    </Td>
                    <Td>
                      <PatientLink
                        emrId={appointment.patientEmrId}
                        name={appointment.patientName}
                        sub={appointment.walkIn ? "Non-registered walk-in" : undefined}
                      />
                    </Td>
                    <Td className="text-ink-soft">
                      <span className="block">{appointment.clinic}</span>
                      <span className="block text-[0.75rem] text-ink-faint">
                        {appointment.department}
                        {appointment.room ? ` · ${appointment.room}` : ""}
                      </span>
                    </Td>
                    <Td className="whitespace-nowrap text-ink-soft">{appointment.clinician}</Td>
                    <Td className="whitespace-nowrap text-ink-faint">{appointment.type}</Td>
                    <Td>
                      <span className="flex items-center gap-1.5">
                        <StatusBadge status={appointment.state} />
                        {appointment.checkedIn && (
                          <span className="text-[0.6875rem] text-ink-faint">Checked in</span>
                        )}
                      </span>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel>
          <PanelHeader
            title="Waiting for action"
            description="Open items by owning module."
          />
          <QueueList
            items={[
              {
                label: "Inbound patients without a bed",
                count: c.inbound,
                href: "/dashboard/inpatients",
              },
              {
                label: "Patients checked in, not yet charted",
                count: c.awaitingCharting,
                href: "/dashboard/encounters",
              },
              {
                label: "Clinical tasks overdue",
                count: c.tasksOverdue,
                href: "/dashboard/clinical-tasks",
              },
              {
                label: "Lab results awaiting approval",
                count: c.labAwaitingApproval,
                href: "/dashboard/lab",
              },
              {
                label: "Specimens to take or receive",
                count: c.labOpen,
                href: "/dashboard/lab",
              },
              {
                label: "Imaging reports awaiting approval",
                count: c.imagingAwaiting,
                href: "/dashboard/imaging",
              },
              {
                label: "Prescriptions to fill",
                count: c.prescriptionsOpen,
                href: "/dashboard/pharmacy",
              },
              {
                label: "Procedures started, not concluded",
                count: c.proceduresStarted,
                href: "/dashboard/procedures",
              },
              {
                label: "Unbilled services",
                count: c.unbilledCount,
                href: "/dashboard/billing?tab=Unbilled",
              },
              {
                label: "Claims in draft",
                count: c.claimsDraft,
                href: "/dashboard/billing?tab=Invoice%2FClaims",
              },
              {
                label: "Loss follow-ups (missed visits)",
                count: appointments.filter((a) => a.state === "Missed").length,
                href: "/dashboard/appointments?tab=loss-follow-ups",
              },
            ]}
          />
        </Panel>
      </section>

      {/* ------------------------------------------- occupancy + pipeline */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel>
          <PanelHeader
            title="Bed occupancy by ward"
            description={`${c.beds.occupied} occupied · ${c.beds.available} available · ${c.beds.cleaning} cleaning · ${c.beds.reserved} reserved`}
            action={
              <Link
                href="/dashboard/inpatients"
                className="text-[0.8125rem] font-medium text-brand-700 underline-offset-2 hover:underline"
              >
                Bed board
              </Link>
            }
          />
          <ul className="divide-y divide-line">
            {wards.map((ward) => {
              const occupied = ward.beds.filter((b) => b.status === "Occupied").length;
              return (
                <li key={ward.name} className="px-5 py-3.5">
                  <div className="flex items-baseline justify-between gap-4">
                    <p className="text-[0.8125rem] font-medium text-ink">{ward.name}</p>
                    <p className="text-[0.8125rem] tabular-nums text-ink-faint">
                      {occupied}/{ward.beds.length}
                    </p>
                  </div>
                  <div className="mt-2">
                    <Meter
                      value={occupied}
                      max={ward.beds.length}
                      tone={occupied === ward.beds.length ? "danger" : "brand"}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>

        <div className="space-y-6">
          <Panel>
            <PanelHeader
              title="Laboratory pipeline"
              description="New request → specimen taken → received → result filled → approved."
            />
            <PipelineStrip
              stages={[
                { label: "Open request", count: c.labOpen, href: "/dashboard/lab" },
                {
                  label: "Specimen taken",
                  count: labRequests.filter((l) => l.state === "Specimen taken").length,
                  href: "/dashboard/lab",
                },
                {
                  label: "Received",
                  count: labRequests.filter((l) => l.state === "Received").length,
                  href: "/dashboard/lab",
                },
                {
                  label: "Result filled",
                  count: labRequests.filter((l) => l.state === "Result filled").length,
                  href: "/dashboard/lab",
                },
                {
                  label: "Awaiting approval",
                  count: c.labAwaitingApproval,
                  href: "/dashboard/lab",
                },
                {
                  label: "Approved",
                  count: labRequests.filter((l) => l.state === "Approved").length,
                  href: "/dashboard/lab?tab=Approved",
                },
              ]}
            />
          </Panel>

          <Panel>
            <PanelHeader
              title="Imaging pipeline"
              description="Open request → captured → reported → approved."
            />
            <PipelineStrip
              stages={[
                {
                  label: "Open request",
                  count: imagingRequests.filter((i) => i.state === "Open request").length,
                  href: "/dashboard/imaging",
                },
                {
                  label: "Captured",
                  count: imagingRequests.filter((i) => i.state === "Captured").length,
                  href: "/dashboard/imaging",
                },
                {
                  label: "Awaiting",
                  count: c.imagingAwaiting,
                  href: "/dashboard/imaging",
                },
                {
                  label: "Approved",
                  count: imagingRequests.filter((i) => i.state === "Approved").length,
                  href: "/dashboard/imaging?tab=Approved",
                },
              ]}
            />
          </Panel>
        </div>
      </section>

      {/* ------------------------------------------------ financial summary */}
      <Panel>
        <PanelHeader
          title="Unbilled services"
          description="Lab, procedure and radiology work that has been ordered but not yet billed."
          action={
            <Link
              href="/dashboard/billing?tab=Unbilled"
              className="text-[0.8125rem] font-medium text-brand-700 underline-offset-2 hover:underline"
            >
              Review all {formatNumber(c.unbilledCount)}
            </Link>
          }
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[44rem] border-collapse text-left text-[0.8125rem]">
            <thead>
              <tr>
                <Th>Service</Th>
                <Th>Patient</Th>
                <Th>Service centre</Th>
                <Th>Ordered</Th>
                <Th align="right">Amount</Th>
              </tr>
            </thead>
            <tbody>
              {unbilledLines.map((line) => (
                <tr key={line.id} className="hover:bg-canvas-alt/60">
                  <Td className="text-ink">{line.description}</Td>
                  <Td>
                    <PatientLink emrId={line.patientEmrId} name={line.patientName} />
                  </Td>
                  <Td className="text-ink-soft">{line.serviceCentre}</Td>
                  <Td className="whitespace-nowrap text-ink-faint">{formatTime(line.orderedAt)}</Td>
                  <Td align="right" className="whitespace-nowrap tabular-nums text-ink">
                    {formatMoney(line.amount)}
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
