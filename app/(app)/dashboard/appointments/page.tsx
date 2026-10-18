import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Plus } from "@/components/ui/icons";
import { PageHeader, MetaPair } from "@/components/dashboard/page-header";
import { PatientLink } from "@/components/dashboard/patient-cell";
import { Meter } from "@/components/dashboard/queue";
import { EmptyState, Panel, PanelHeader, Td, Th, Tabs } from "@/components/ui/panel";
import { formatDate, formatDateTime, formatTime } from "@/lib/format";
import { serverApiFetch } from "@/lib/api-server";
import { getAppointments, getLossFollowUps } from "@/lib/appointments";
import { TODAY, appointments as mockAppointments, clinics, getPatient, resources } from "@/lib/mock-data";
import { WeekCalendar } from "./week-calendar";
import { AppointmentModal, type DepartmentOption } from "./appointment-modal";

interface DepartmentRecord extends DepartmentOption {
  active?: boolean;
}

async function createAppointmentAction(formData: FormData) {
  "use server";

  const payload = {
    patientEmrId: String(formData.get("patientEmrId") ?? ""),
    department: String(formData.get("department") ?? ""),
    appointmentType: String(formData.get("appointmentType") ?? "Follow up visit"),
    state: String(formData.get("state") ?? "Confirmed"),
    startsAt: String(formData.get("startsAt") ?? new Date().toISOString()),
    durationMinutes: Number(formData.get("durationMinutes") ?? 20),
    walkIn: String(formData.get("walkIn") ?? "false") === "on",
  };

  await serverApiFetch("/appointments", {
    method: "POST",
    body: payload,
  });

  redirect("/dashboard/appointments?tab=clinic");
}

/**
 * Appointment Scheduling.
 *
 * Tabs follow the views named in the module manual: the appointment clinic
 * calendar, the personal calendar by clinician, the resources calendar, and
 * loss follow-ups for patients who missed a visit.
 */
export const metadata: Metadata = {
  title: "Appointments",
};

export default async function AppointmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; state?: string; new?: string; date?: string }>;
}) {
  const { tab, state, new: showNew, date } = await searchParams;
  const activeTab = tab ?? "calendar";
  const [appointments, lost, departments] = await Promise.all([
    getAppointments(),
    getLossFollowUps(),
    showNew === "1" || activeTab === "resources"
      ? serverApiFetch<DepartmentRecord[]>("/departments").catch(() => [])
      : Promise.resolve([]),
  ]);

  const today = appointments.filter((a) => a.start.startsWith(TODAY));
  const upcoming = appointments
    .filter((a) => a.start >= `${TODAY}T00:00`)
    .sort((a, b) => a.start.localeCompare(b.start));
  const lossFollowUps = lost
    .filter((a) => a.state === "Missed")
    .sort((a, b) => b.start.localeCompare(a.start));

  const tabs = [
    { label: "Calendar", href: "/dashboard/appointments" },
    { label: "Appointment clinic", href: "/dashboard/appointments?tab=clinic", count: upcoming.length },
    { label: "Personal calendar", href: "/dashboard/appointments?tab=personal" },
    { label: "Resources", href: "/dashboard/appointments?tab=resources" },
    {
      label: "Loss follow-ups",
      href: "/dashboard/appointments?tab=loss-follow-ups",
      count: lossFollowUps.length,
    },
  ];

  return (
    <div className="mx-auto max-w-[100rem] space-y-8">
      <PageHeader
        eyebrow="Appointment Scheduling"
        title="Appointments"
        description="Clinic, duration, department, clinician, consulting room and referring company, with appointment state tracked as confirmed, unconfirmed or missed."
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <MetaPair label="Today">{today.length}</MetaPair>
            <MetaPair label="Checked in">
              {today.filter((a) => a.checkedIn).length}
            </MetaPair>
            <MetaPair label="Unconfirmed">
              {today.filter((a) => a.state === "Unconfirmed").length}
            </MetaPair>
            <MetaPair label="Walk-ins">
              {today.filter((a) => a.walkIn).length}
            </MetaPair>
          </div>
        }
        actions={
          <Link href="/dashboard/appointments?new=1" className={buttonClasses("primary", "sm")}>
            <Plus className="size-4" />
            New appointment
          </Link>
        }
      />

      <Tabs items={tabs} active={`/dashboard/appointments${activeTab === "calendar" ? "" : `?tab=${activeTab}`}`} />

      {showNew === "1" && (
        <AppointmentModal
          open
          departments={departments.filter((department) => department.active !== false)}
          defaultStartsAt={new Date().toISOString().slice(0, 16)}
          action={createAppointmentAction}
        />
      )}

      {activeTab === "calendar" && <CalendarView appointments={appointments} startDate={date} />}

      {activeTab === "clinic" && <ClinicView state={state} />}

      {activeTab === "personal" && <PersonalView />}

      {activeTab === "resources" && <ResourcesView liveDepartments={departments} />}

      {activeTab === "loss-follow-ups" && <LossFollowUpsView lost={lossFollowUps} />}
    </div>
  );
}

/* ---------------------------------------------------------------- calendar */

function CalendarView({
  appointments: all,
  startDate,
}: {
  appointments: typeof mockAppointments;
  startDate?: string;
}) {
  const weekStart = isDateKey(startDate) ? startDate : TODAY;
  const previousWeek = shiftDateKey(weekStart, -7);
  const nextWeek = shiftDateKey(weekStart, 7);
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(`${weekStart}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + index);
    const iso = date.toISOString().slice(0, 10);
    return {
      iso,
      weekday: formatDate(iso).split(" ")[0],
      day: formatDate(iso).split(" ")[1],
      label: formatDate(iso),
    };
  });

  return (
    <Panel>
      <PanelHeader
        title="Appointment clinic calendar"
        description={`Week of ${formatDate(weekStart)}. Each block shows the patient, start time and clinician; the amber marker flags a non-registered walk-in.`}
        action={
          <div className="flex flex-col items-end gap-2">
            <div className="flex flex-wrap gap-1.5">
              <Link href={`/dashboard/appointments?date=${previousWeek}`} className={buttonClasses("secondary", "sm")}>
                Previous week
              </Link>
              <Link href="/dashboard/appointments" className={buttonClasses("ghost", "sm")}>
                Today
              </Link>
              <Link href={`/dashboard/appointments?date=${nextWeek}`} className={buttonClasses("secondary", "sm")}>
                Next week
              </Link>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[0.75rem] text-ink-faint">
              <span className="flex items-center gap-1.5">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-warn-600" />
                Walk-in
              </span>
              <span className="flex items-center gap-1.5">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-brand-500" />
                Checked in
              </span>
            </div>
          </div>
        }
      />
      <WeekCalendar days={days} appointments={all} />
    </Panel>
  );
}

function isDateKey(value?: string): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function shiftDateKey(value: string, days: number): string {
  const date = new Date(`${value}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/* ------------------------------------------------------------------ clinic */

function ClinicView({ state }: { state?: string }) {
  const rows = mockAppointments
    .filter((a) => a.start.startsWith(TODAY))
    .filter((a) => (state ? a.state === state : true))
    .sort((a, b) => a.start.localeCompare(b.start));

  const states = ["Confirmed", "Unconfirmed", "Missed"] as const;

  return (
    <Panel>
      <PanelHeader
        title="Appointment clinic"
        count={rows.length}
        description="Today’s list, filterable by appointment state."
        action={
          <div className="flex flex-wrap items-center gap-1.5">
            <Link
              href="/dashboard/appointments?tab=clinic"
              className={`rounded-full px-2.5 py-1 text-[0.75rem] font-medium ${
                !state ? "bg-ink text-canvas" : "bg-canvas-alt text-ink-soft hover:bg-line"
              }`}
            >
              All
            </Link>
            {states.map((option) => (
              <Link
                key={option}
                href={`/dashboard/appointments?tab=clinic&state=${encodeURIComponent(option)}`}
                className={`rounded-full px-2.5 py-1 text-[0.75rem] font-medium ${
                  state === option
                    ? "bg-ink text-canvas"
                    : "bg-canvas-alt text-ink-soft hover:bg-line"
                }`}
              >
                {option}
              </Link>
            ))}
          </div>
        }
      />

      {rows.length === 0 ? (
        <EmptyState title="No appointments match this filter" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[56rem] border-collapse text-left text-[0.8125rem]">
            <thead>
              <tr>
                <Th>Time</Th>
                <Th>Patient</Th>
                <Th>Clinic</Th>
                <Th>Department</Th>
                <Th>Clinician</Th>
                <Th>Room</Th>
                <Th>Type</Th>
                <Th>Referred by</Th>
                <Th>State</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((appointment) => (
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
                  <Td className="whitespace-nowrap text-ink-soft">{appointment.clinic}</Td>
                  <Td className="whitespace-nowrap text-ink-soft">{appointment.department}</Td>
                  <Td className="whitespace-nowrap text-ink-soft">{appointment.clinician}</Td>
                  <Td className="whitespace-nowrap text-ink-faint">
                    {appointment.room ?? "—"}
                  </Td>
                  <Td className="whitespace-nowrap text-ink-faint">{appointment.type}</Td>
                  <Td className="text-ink-faint">
                    {appointment.referredBy ?? "—"}
                    {appointment.referralCompany && (
                      <span className="block text-[0.75rem]">
                        {appointment.referralCompany}
                      </span>
                    )}
                  </Td>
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
      )}
    </Panel>
  );
}

/* ---------------------------------------------------------------- personal */

function PersonalView() {
  const clinicians = Array.from(
    new Set(mockAppointments.map((a) => a.clinician)),
  ).sort();

  return (
    <div className="space-y-6">
      {clinicians.map((clinician) => {
        const rows = mockAppointments
          .filter((a) => a.clinician === clinician)
          .sort((a, b) => a.start.localeCompare(b.start));
        const next = rows.find((a) => a.start >= `${TODAY}T00:00`);

        return (
          <Panel key={clinician}>
            <PanelHeader
              title={clinician}
              count={rows.length}
              description={
                next
                  ? `Next appointment ${formatTime(next.start)} · ${next.patientName}`
                  : "No upcoming appointments"
              }
              action={
                <Link
                  href={`/dashboard/appointments?tab=clinic`}
                  className="text-[0.8125rem] font-medium text-brand-700 underline-offset-2 hover:underline"
                >
                  Clinic list
                </Link>
              }
            />
            <ul className="divide-y divide-line">
              {rows.map((appointment) => (
                <li
                  key={appointment.id}
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3"
                >
                  <span className="w-28 shrink-0 font-mono text-[0.75rem] tabular-nums text-ink-faint">
                    {formatDate(appointment.start)}, {formatTime(appointment.start)}
                  </span>
                  <PatientLink
                    emrId={appointment.patientEmrId}
                    name={appointment.patientName}
                  />
                  <span className="text-[0.8125rem] text-ink-soft">
                    {appointment.clinic} · {appointment.department}
                  </span>
                  <span className="ml-auto flex items-center gap-2">
                    <span className="text-[0.75rem] text-ink-faint">
                      {appointment.durationMinutes} min
                    </span>
                    <StatusBadge status={appointment.state} />
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        );
      })}
    </div>
  );
}

/* --------------------------------------------------------------- resources */

function ResourcesView({ liveDepartments = [] }: { liveDepartments?: DepartmentRecord[] }) {
  const maxBooked = Math.max(...resources.map((r) => r.bookedToday));

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Panel>
        <PanelHeader
          title="Resources"
          count={resources.length}
          description="Locations and devices bookable on the resources calendar."
        />
        <ul className="divide-y divide-line">
          {resources.map((resource) => (
            <li key={resource.id} className="px-5 py-3.5">
              <div className="flex items-baseline justify-between gap-4">
                <p className="text-[0.8125rem] font-medium text-ink">{resource.name}</p>
                <p className="text-[0.75rem] text-ink-faint">
                  {resource.bookedToday} booked today
                </p>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <div className="flex-1">
                  <Meter
                    value={resource.bookedToday}
                    max={maxBooked}
                    tone={resource.bookedToday === maxBooked ? "warn" : "brand"}
                  />
                </div>
                <StatusBadge status={resource.kind} className="capitalize" />
              </div>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel>
        <PanelHeader
          title="Clinics and departments"
          count={clinics.length + (liveDepartments.length > 0 ? 1 : 0)}
          description="Clinic, then department, then the clinician to see."
        />
        <ul className="divide-y divide-line">
          {liveDepartments.length > 0 && (
            <li className="bg-canvas-alt/40 px-5 py-3.5">
              <div className="flex items-center justify-between">
                <p className="text-[0.8125rem] font-semibold text-ink">Active Facility Departments</p>
                <span className="text-[0.6875rem] text-ink-faint">{liveDepartments.length} registered</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {liveDepartments.map((dept) => (
                  <span
                    key={dept.id}
                    className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[0.6875rem] font-medium text-brand-700 ring-1 ring-inset ring-brand-200"
                  >
                    {dept.name}
                  </span>
                ))}
              </div>
            </li>
          )}
          {clinics.map((clinic) => (
            <li key={clinic.name} className="px-5 py-3.5">
              <p className="text-[0.8125rem] font-medium text-ink">{clinic.name}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {clinic.departments.map((department) => (
                  <span
                    key={department}
                    className="rounded-full bg-canvas-alt px-2 py-0.5 text-[0.6875rem] text-ink-soft ring-1 ring-inset ring-line"
                  >
                    {department}
                  </span>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

/* -------------------------------------------------------- loss follow-ups */

function LossFollowUpsView({ lost }: { lost: typeof mockAppointments }) {
  if (lost.length === 0) {
    return (
      <Panel>
        <EmptyState title="No loss follow-ups" description="No appointments have been missed." />
      </Panel>
    );
  }

  return (
    <Panel>
      <PanelHeader
        title="Loss follow-ups"
        count={lost.length}
        description="Patients who did not attend. Contact details are carried through from the registry."
      />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[52rem] border-collapse text-left text-[0.8125rem]">
          <thead>
            <tr>
              <Th>Missed appointment</Th>
              <Th>Patient</Th>
              <Th>Contact</Th>
              <Th>Clinic</Th>
              <Th>Clinician</Th>
              <Th>Referred by</Th>
              <Th />
            </tr>
          </thead>
          <tbody>
            {lost.map((appointment) => {
              const patient = getPatient(appointment.patientEmrId);
              return (
                <tr key={appointment.id} className="hover:bg-canvas-alt/60">
                  <Td className="whitespace-nowrap text-ink-soft">
                    {formatDateTime(appointment.start)}
                  </Td>
                  <Td>
                    <PatientLink
                      emrId={appointment.patientEmrId}
                      name={appointment.patientName}
                    />
                  </Td>
                  <Td className="whitespace-nowrap text-ink-soft">
                    {patient?.phone ?? "—"}
                  </Td>
                  <Td className="text-ink-soft">
                    <span className="block">{appointment.clinic}</span>
                    <span className="block text-[0.75rem] text-ink-faint">
                      {appointment.department}
                    </span>
                  </Td>
                  <Td className="whitespace-nowrap text-ink-soft">
                    {appointment.clinician}
                  </Td>
                  <Td className="text-ink-faint">{appointment.referredBy ?? "—"}</Td>
                  <Td align="right">
                    <button type="button" className={buttonClasses("secondary", "sm")}>
                      Rebook
                    </button>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
