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
  searchParams: Promise<{ tab?: string; state?: string; new?: string }>;
}) {
  const { tab, state, new: showNew } = await searchParams;
  const activeTab = tab ?? "calendar";
  const appointments = await getAppointments();
  const lost = await getLossFollowUps();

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
        <Panel>
          <PanelHeader
            title="New appointment"
            description="Create a booking for a patient and keep the schedule aligned with the clinic day."
          />
          <form action={createAppointmentAction} className="grid gap-4 md:grid-cols-2">
            <label className="space-y-2 text-sm text-ink-soft">
              <span>Patient EMR ID</span>
              <input
                name="patientEmrId"
                defaultValue="EMR/16/05/0002"
                className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-ink"
                required
              />
            </label>
            <label className="space-y-2 text-sm text-ink-soft">
              <span>Department</span>
              <input
                name="department"
                defaultValue="GOPD"
                className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-ink"
              />
            </label>
            <label className="space-y-2 text-sm text-ink-soft">
              <span>Appointment type</span>
              <select
                name="appointmentType"
                defaultValue="Follow up visit"
                className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-ink"
              >
                <option>Regular visit</option>
                <option>Follow up visit</option>
                <option>Investigation review</option>
              </select>
            </label>
            <label className="space-y-2 text-sm text-ink-soft">
              <span>State</span>
              <select
                name="state"
                defaultValue="Confirmed"
                className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-ink"
              >
                <option>Confirmed</option>
                <option>Unconfirmed</option>
                <option>Missed</option>
              </select>
            </label>
            <label className="space-y-2 text-sm text-ink-soft">
              <span>Starts at</span>
              <input
                name="startsAt"
                type="datetime-local"
                defaultValue="2016-05-04T10:00"
                className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-ink"
                required
              />
            </label>
            <label className="space-y-2 text-sm text-ink-soft">
              <span>Duration (minutes)</span>
              <input
                name="durationMinutes"
                type="number"
                min={5}
                max={480}
                defaultValue={20}
                className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-ink"
              />
            </label>
            <label className="flex items-center gap-2 text-sm text-ink-soft md:col-span-2">
              <input name="walkIn" type="checkbox" />
              Walk-in patient
            </label>
            <div className="md:col-span-2 flex justify-end">
              <button type="submit" className={buttonClasses("primary", "sm")}>
                Save appointment
              </button>
            </div>
          </form>
        </Panel>
      )}

      {activeTab === "calendar" && <CalendarView appointments={appointments} />}

      {activeTab === "clinic" && <ClinicView state={state} />}

      {activeTab === "personal" && <PersonalView />}

      {activeTab === "resources" && <ResourcesView />}

      {activeTab === "loss-follow-ups" && <LossFollowUpsView lost={lossFollowUps} />}
    </div>
  );
}

/* ---------------------------------------------------------------- calendar */

function CalendarView({ appointments: all }: { appointments: typeof mockAppointments }) {
  // Seven days from today, matching the fixed placeholder dataset.
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(`${TODAY}T00:00:00Z`);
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
        description="One week from today. Each block shows the patient, start time and clinician; the amber marker flags a non-registered walk-in."
        action={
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
        }
      />
      <WeekCalendar days={days} appointments={all} />
    </Panel>
  );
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

function ResourcesView() {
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
          count={clinics.length}
          description="Clinic, then department, then the clinician to see."
        />
        <ul className="divide-y divide-line">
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
