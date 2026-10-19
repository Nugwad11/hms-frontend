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
import {
  getAppointments,
  getClinics,
  getLossFollowUps,
  getResources,
} from "@/lib/appointments";
import type { Appointment, Clinic, Resource } from "@/lib/types";
import { WeekCalendar } from "./week-calendar";
import { AppointmentModal, type DepartmentOption } from "./appointment-modal";
import {
  AppointmentCheckInButton,
  AppointmentRowActions,
  AppointmentStatusSelect,
  RebookAppointmentButton,
} from "@/components/dashboard/appointment-actions";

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
 * Connected live to backend and PostgreSQL database.
 * Tabs: Calendar view, Appointment clinic list, Personal clinician calendar,
 * Live facility resources & clinics, and Missed loss follow-ups queue.
 */
export const metadata: Metadata = {
  title: "Appointments",
};

export default async function AppointmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; state?: string; filter?: string; new?: string; date?: string }>;
}) {
  const { tab, state, filter, new: showNew, date } = await searchParams;
  const activeTab = tab ?? "calendar";

  const [appointments, lost, departments, resources, clinics] = await Promise.all([
    getAppointments().catch(() => []),
    getLossFollowUps().catch(() => []),
    serverApiFetch<DepartmentRecord[]>("/departments").catch(() => []),
    getResources().catch(() => []),
    getClinics().catch(() => []),
  ]);

  const todayKey = new Date().toISOString().slice(0, 10);
  const today = appointments.filter((a) => a.start.startsWith(todayKey));
  const upcoming = appointments
    .filter((a) => a.start >= `${todayKey}T00:00`)
    .sort((a, b) => a.start.localeCompare(b.start));
  const lossFollowUps = lost
    .filter((a) => a.state === "Missed")
    .sort((a, b) => b.start.localeCompare(a.start));

  const tabs = [
    { label: "Calendar", href: "/dashboard/appointments" },
    {
      label: "Appointment clinic",
      href: "/dashboard/appointments?tab=clinic",
      count: upcoming.length > 0 ? upcoming.length : appointments.length,
    },
    { label: "Personal calendar", href: "/dashboard/appointments?tab=personal" },
    { label: "Resources", href: "/dashboard/appointments?tab=resources", count: resources.length },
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
            <MetaPair label="Total">{appointments.length}</MetaPair>
            <MetaPair label="Today">{today.length}</MetaPair>
            <MetaPair label="Checked in">
              {appointments.filter((a) => a.checkedIn).length}
            </MetaPair>
            <MetaPair label="Unconfirmed">
              {appointments.filter((a) => a.state === "Unconfirmed").length}
            </MetaPair>
            <MetaPair label="Walk-ins">
              {appointments.filter((a) => a.walkIn).length}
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

      {activeTab === "clinic" && (
        <ClinicView appointments={appointments} state={state} filterScope={filter} />
      )}

      {activeTab === "personal" && <PersonalView appointments={appointments} />}

      {activeTab === "resources" && (
        <ResourcesView resources={resources} clinics={clinics} liveDepartments={departments} />
      )}

      {activeTab === "loss-follow-ups" && <LossFollowUpsView lost={lossFollowUps} />}
    </div>
  );
}

/* ---------------------------------------------------------------- calendar */

function CalendarView({
  appointments: all,
  startDate,
}: {
  appointments: Appointment[];
  startDate?: string;
}) {
  const todayKey = new Date().toISOString().slice(0, 10);
  const weekStart = isDateKey(startDate) ? startDate : todayKey;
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
        description={`Week of ${formatDate(weekStart)}. Each block shows the patient, start time and clinician; click on any booking to view details.`}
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

function ClinicView({
  appointments,
  state,
  filterScope,
}: {
  appointments: Appointment[];
  state?: string;
  filterScope?: string;
}) {
  const todayKey = new Date().toISOString().slice(0, 10);
  const scope = filterScope ?? "all";

  const rows = appointments
    .filter((a) => (scope === "today" ? a.start.startsWith(todayKey) : true))
    .filter((a) => (state ? a.state === state : true))
    .sort((a, b) => a.start.localeCompare(b.start));

  const states = ["Confirmed", "Unconfirmed", "Missed"] as const;

  return (
    <Panel>
      <PanelHeader
        title="Appointment clinic"
        count={rows.length}
        description={
          scope === "today"
            ? "Today’s live bookings, filterable by state. Update state or check in patients directly."
            : "All scheduled bookings from the database, filterable by state."
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            {/* Scope toggle */}
            <div className="flex items-center rounded-lg border border-line bg-canvas p-0.5 text-[0.75rem]">
              <Link
                href={`/dashboard/appointments?tab=clinic&filter=all${state ? `&state=${encodeURIComponent(state)}` : ""}`}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                  scope === "all" ? "bg-ink text-canvas shadow-xs" : "text-ink-soft hover:text-ink"
                }`}
              >
                All Bookings
              </Link>
              <Link
                href={`/dashboard/appointments?tab=clinic&filter=today${state ? `&state=${encodeURIComponent(state)}` : ""}`}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                  scope === "today" ? "bg-ink text-canvas shadow-xs" : "text-ink-soft hover:text-ink"
                }`}
              >
                Today Only
              </Link>
            </div>

            {/* State filters */}
            <div className="flex flex-wrap items-center gap-1.5 border-l border-line pl-2">
              <Link
                href={`/dashboard/appointments?tab=clinic&filter=${scope}`}
                className={`rounded-full px-2.5 py-1 text-[0.75rem] font-medium transition-colors ${
                  !state ? "bg-ink text-canvas" : "bg-canvas-alt text-ink-soft hover:bg-line"
                }`}
              >
                All States
              </Link>
              {states.map((option) => (
                <Link
                  key={option}
                  href={`/dashboard/appointments?tab=clinic&filter=${scope}&state=${encodeURIComponent(option)}`}
                  className={`rounded-full px-2.5 py-1 text-[0.75rem] font-medium transition-colors ${
                    state === option
                      ? "bg-ink text-canvas"
                      : "bg-canvas-alt text-ink-soft hover:bg-line"
                  }`}
                >
                  {option}
                </Link>
              ))}
            </div>
          </div>
        }
      />

      {rows.length === 0 ? (
        <EmptyState
          title="No appointments match this filter"
          description={
            appointments.length === 0
              ? "No appointments booked in the database yet. Click 'New appointment' to schedule one."
              : "Try switching filters between 'All Bookings' and 'Today Only', or selecting 'All States'."
          }
          action={
            <Link href="/dashboard/appointments?new=1" className={buttonClasses("primary", "sm")}>
              <Plus className="size-4" />
              New appointment
            </Link>
          }
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[62rem] border-collapse text-left text-[0.8125rem]">
            <thead>
              <tr>
                <Th>Date & Time</Th>
                <Th>Patient</Th>
                <Th>Clinic</Th>
                <Th>Department</Th>
                <Th>Clinician</Th>
                <Th>Room</Th>
                <Th>Type</Th>
                <Th>Referred by</Th>
                <Th>Status</Th>
                <Th align="right">Actions / Check in</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((appointment) => (
                <tr key={appointment.id} className="hover:bg-canvas-alt/60">
                  <Td className="whitespace-nowrap font-mono text-[0.75rem] tabular-nums text-ink-soft">
                    <span className="block font-semibold text-ink">{formatDate(appointment.start)}</span>
                    <span className="text-[0.6875rem] text-ink-faint">{formatTime(appointment.start)} ({appointment.durationMinutes}m)</span>
                  </Td>
                  <Td>
                    <PatientLink
                      emrId={appointment.patientEmrId}
                      name={appointment.patientName}
                      sub={appointment.walkIn ? "Non-registered walk-in" : undefined}
                    />
                  </Td>
                  <Td className="whitespace-nowrap text-ink-soft">{appointment.clinic ?? "General"}</Td>
                  <Td className="whitespace-nowrap text-ink-soft">{appointment.department ?? "—"}</Td>
                  <Td className="whitespace-nowrap text-ink-soft">{appointment.clinician ?? "Unassigned"}</Td>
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
                        <span className="text-[0.6875rem] font-medium text-brand-700">Checked in</span>
                      )}
                    </span>
                  </Td>
                  <Td align="right">
                    <AppointmentRowActions appointment={appointment} />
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

function PersonalView({ appointments }: { appointments: Appointment[] }) {
  const todayKey = new Date().toISOString().slice(0, 10);
  const clinicians = Array.from(
    new Set(appointments.map((a) => a.clinician || "Unassigned")),
  ).sort();

  if (clinicians.length === 0) {
    return (
      <Panel>
        <EmptyState
          title="No clinician appointments scheduled"
          description="Appointments scheduled in the database will be automatically grouped here by attending clinician."
          action={
            <Link href="/dashboard/appointments?new=1" className={buttonClasses("primary", "sm")}>
              <Plus className="size-4" />
              New appointment
            </Link>
          }
        />
      </Panel>
    );
  }

  return (
    <div className="space-y-6">
      {clinicians.map((clinician) => {
        const rows = appointments
          .filter((a) => (a.clinician || "Unassigned") === clinician)
          .sort((a, b) => a.start.localeCompare(b.start));
        const next = rows.find((a) => a.start >= `${todayKey}T00:00`);

        return (
          <Panel key={clinician}>
            <PanelHeader
              title={clinician}
              count={rows.length}
              description={
                next
                  ? `Next appointment: ${formatDate(next.start)} at ${formatTime(next.start)} · ${next.patientName}`
                  : "No upcoming appointments"
              }
              action={
                <Link
                  href="/dashboard/appointments?tab=clinic"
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
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5 hover:bg-canvas-alt/40 transition-colors"
                >
                  <span className="w-36 shrink-0 font-mono text-[0.75rem] tabular-nums text-ink-soft">
                    <span className="font-semibold text-ink">{formatDate(appointment.start)}</span>, {formatTime(appointment.start)}
                  </span>
                  <PatientLink
                    emrId={appointment.patientEmrId}
                    name={appointment.patientName}
                  />
                  <span className="text-[0.8125rem] text-ink-soft">
                    {appointment.clinic ?? "Clinic"} · {appointment.department ?? "General"}
                  </span>
                  <span className="ml-auto flex items-center gap-3">
                    <span className="text-[0.75rem] text-ink-faint">
                      {appointment.durationMinutes} min
                    </span>
                    <AppointmentStatusSelect appointment={appointment} compact />
                    <AppointmentCheckInButton appointment={appointment} />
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

function ResourcesView({
  resources = [],
  clinics = [],
  liveDepartments = [],
}: {
  resources?: Resource[];
  clinics?: Clinic[];
  liveDepartments?: DepartmentRecord[];
}) {
  const maxBooked = resources.length > 0 ? Math.max(...resources.map((r) => r.bookedToday)) : 1;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Panel>
        <PanelHeader
          title="Facility Resources"
          count={resources.length}
          description="Locations and devices configured in the database, bookable on the resources calendar."
        />
        {resources.length === 0 ? (
          <EmptyState
            title="No resources configured"
            description="Resource locations and devices are managed in the facility directory."
          />
        ) : (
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
                      max={maxBooked || 1}
                      tone={resource.bookedToday === maxBooked && maxBooked > 0 ? "warn" : "brand"}
                    />
                  </div>
                  <StatusBadge status={resource.kind} className="capitalize" />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel>
        <PanelHeader
          title="Clinics and departments"
          count={clinics.length + (liveDepartments.length > 0 ? 1 : 0)}
          description="Live clinics and active hospital departments from the database."
        />
        <ul className="divide-y divide-line">
          {liveDepartments.length > 0 && (
            <li className="bg-canvas-alt/40 px-5 py-3.5">
              <div className="flex items-center justify-between">
                <p className="text-[0.8125rem] font-semibold text-ink">Active Facility Departments</p>
                <span className="text-[0.6875rem] font-medium text-brand-700">{liveDepartments.length} registered</span>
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
                {clinic.departments.length === 0 ? (
                  <span className="text-[0.6875rem] text-ink-faint">No departments assigned</span>
                ) : (
                  clinic.departments.map((department) => (
                    <span
                      key={department}
                      className="rounded-full bg-canvas-alt px-2 py-0.5 text-[0.6875rem] text-ink-soft ring-1 ring-inset ring-line"
                    >
                      {department}
                    </span>
                  ))
                )}
              </div>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

/* -------------------------------------------------------- loss follow-ups */

function LossFollowUpsView({ lost }: { lost: Appointment[] }) {
  if (lost.length === 0) {
    return (
      <Panel>
        <EmptyState
          title="No loss follow-ups"
          description="No appointments in the database are currently marked as missed."
        />
      </Panel>
    );
  }

  return (
    <Panel>
      <PanelHeader
        title="Loss follow-ups"
        count={lost.length}
        description="Patients who did not attend. Contact details are carried through directly from the database registry."
      />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[56rem] border-collapse text-left text-[0.8125rem]">
          <thead>
            <tr>
              <Th>Missed appointment</Th>
              <Th>Patient</Th>
              <Th>Contact phone</Th>
              <Th>Clinic</Th>
              <Th>Clinician</Th>
              <Th>Referred by</Th>
              <Th align="right">Actions</Th>
            </tr>
          </thead>
          <tbody>
            {lost.map((appointment) => (
              <tr key={appointment.id} className="hover:bg-canvas-alt/60">
                <Td className="whitespace-nowrap text-ink-soft">
                  <span className="block font-semibold text-ink">{formatDateTime(appointment.start)}</span>
                  <span className="text-[0.6875rem] text-danger-700">Missed</span>
                </Td>
                <Td>
                  <PatientLink
                    emrId={appointment.patientEmrId}
                    name={appointment.patientName}
                  />
                </Td>
                <Td className="whitespace-nowrap font-mono text-[0.8125rem] text-ink-soft">
                  {appointment.patientPhone ?? "—"}
                </Td>
                <Td className="text-ink-soft">
                  <span className="block">{appointment.clinic ?? "General"}</span>
                  <span className="block text-[0.75rem] text-ink-faint">
                    {appointment.department ?? "—"}
                  </span>
                </Td>
                <Td className="whitespace-nowrap text-ink-soft">
                  {appointment.clinician ?? "Unassigned"}
                </Td>
                <Td className="text-ink-faint">{appointment.referredBy ?? "—"}</Td>
                <Td align="right">
                  <RebookAppointmentButton appointment={appointment} />
                </Td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
