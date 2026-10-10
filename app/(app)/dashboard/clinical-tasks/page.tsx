import type { Metadata } from "next";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader, MetaPair } from "@/components/dashboard/page-header";
import { PatientLink } from "@/components/dashboard/patient-cell";
import { Meter } from "@/components/dashboard/queue";
import { EmptyState, Panel, PanelHeader, Td, Th } from "@/components/ui/panel";
import { formatDateTime } from "@/lib/format";
import { getClinicalTasks, getSpecialEvents } from "@/lib/clinical-tasks";

/**
 * Nursing Services / Clinical Task.
 *
 * A task carries a category, an interval, a task count and a start time. The
 * medication sub-type is charted on the MAR, which lives on the patient
 * profile under Clinical Tasks.
 */
export const metadata: Metadata = {
  title: "Clinical tasks",
};

export default async function ClinicalTasksPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const { q, status } = await searchParams;
  const query = (q ?? "").trim().toLowerCase();
  const activeStatus = status === "Overdue" || status === "Due" || status === "Completed" ? status : "All";

  const [clinicalTasks, specialEvents] = await Promise.all([
    getClinicalTasks(),
    getSpecialEvents(),
  ]);

  const filtered = clinicalTasks.filter((task) => {
    const matchesStatus = activeStatus === "All" || task.status === activeStatus;
    const haystack = [task.patientEmrId, task.patientName ?? "", task.category, task.interval, task.status]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    const matchesQuery = !query || haystack.includes(query);
    return matchesStatus && matchesQuery;
  });

  const rows = filtered.sort((a, b) => {
    const rank = (s: string) => (s === "Overdue" ? 0 : s === "Due" ? 1 : 2);
    const diff = rank(a.status) - rank(b.status);
    return diff !== 0 ? diff : b.startTime.localeCompare(a.startTime);
  });

  const statuses = ["Overdue", "Due", "Completed"] as const;
  const overdue = clinicalTasks.filter((t) => t.status === "Overdue").length;

  return (
    <div className="mx-auto max-w-[100rem] space-y-8">
      <PageHeader
        eyebrow="Nursing Services · Clinical Task"
        title="Clinical tasks"
        description="Observations scheduled by category, interval and task count. The medication sub-type is charted on the medication administration record."
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <MetaPair label="Scheduled">{clinicalTasks.length}</MetaPair>
            <MetaPair label="Overdue">{overdue}</MetaPair>
            <MetaPair label="Due">{clinicalTasks.filter((t) => t.status === "Due").length}</MetaPair>
          </div>
        }
        actions={
          <button type="button" className={buttonClasses("primary", "sm")}>
            Schedule task
          </button>
        }
      />

      <Panel>
        <PanelHeader
          title="Task list"
          count={rows.length}
          description="Overdue tasks sort first."
          action={
            <div className="flex flex-wrap items-center gap-1.5">
              <FilterPill label="All" href="/dashboard/clinical-tasks" active={activeStatus === "All"} />
              {statuses.map((option) => (
                <FilterPill
                  key={option}
                  label={option}
                  href={`/dashboard/clinical-tasks?status=${option}`}
                  active={activeStatus === option}
                />
              ))}
            </div>
          }
        />

        <div className="flex flex-col gap-3 border-b border-line px-4 pb-4 pt-2 md:flex-row md:items-center md:justify-between">
          <form method="get" className="flex w-full max-w-md gap-2">
            <input
              name="q"
              defaultValue={query}
              placeholder="Search tasks"
              className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm text-ink outline-none ring-0"
            />
            {activeStatus !== "All" && <input type="hidden" name="status" value={activeStatus} />}
            <button type="submit" className={buttonClasses("secondary", "sm")}>
              Search
            </button>
          </form>

          {(query || activeStatus !== "All") && (
            <Link href="/dashboard/clinical-tasks" className={buttonClasses("ghost", "sm")}>
              Clear
            </Link>
          )}
        </div>

        {rows.length === 0 ? (
          <EmptyState
            title="No tasks match this filter"
            description={
              query || activeStatus !== "All"
                ? "Try another search term or clear the current filter."
                : "No clinical tasks are scheduled for this facility yet."
            }
            action={
              <Link href="/dashboard/clinical-tasks" className={buttonClasses("primary", "sm")}>
                Reset view
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[56rem] border-collapse text-left text-[0.8125rem]">
              <thead>
                <tr>
                  <Th>Category</Th>
                  <Th>Patient</Th>
                  <Th>Interval</Th>
                  <Th align="right">Progress</Th>
                  <Th>Last reading</Th>
                  <Th>Start</Th>
                  <Th>Status</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {rows.map((task) => (
                  <tr key={task.id} className="hover:bg-canvas-alt/60">
                    <Td className="font-medium text-ink">{task.category}</Td>
                    <Td>
                      <PatientLink
                        emrId={task.patientEmrId}
                        name={task.patientName}
                      />
                    </Td>
                    <Td className="whitespace-nowrap text-ink-soft">{task.interval}</Td>
                    <Td className="min-w-[9rem]">
                      <p className="mb-1.5 text-[0.75rem] tabular-nums text-ink-soft">
                        {task.completedCount} of {task.taskCount} recorded
                      </p>
                      <Meter
                        value={task.completedCount}
                        max={task.taskCount}
                        tone={task.status === "Overdue" ? "danger" : "brand"}
                      />
                    </Td>
                    <Td className="whitespace-nowrap text-ink-soft">
                      {task.lastReading ?? "—"}
                    </Td>
                    <Td className="whitespace-nowrap text-ink-faint">
                      {formatDateTime(task.startTime)}
                    </Td>
                    <Td>
                      <StatusBadge status={task.status} />
                    </Td>
                    <Td align="right">
                      <div className="flex justify-end gap-1.5">
                        <Link
                          href={`/dashboard/patients/${encodeURIComponent(task.patientEmrId)}?tab=vitals`}
                          className={buttonClasses("secondary", "sm")}
                        >
                          Record
                        </Link>
                        <Link
                          href={`/dashboard/patients/${encodeURIComponent(task.patientEmrId)}?tab=mar`}
                          className={buttonClasses("secondary", "sm")}
                        >
                          MAR
                        </Link>
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel>
        <PanelHeader
          title="Nursing observations and special events"
          count={specialEvents.length}
          description="Recorded across the wards, outside the scheduled task list."
        />
        <ul className="divide-y divide-line">
          {specialEvents.map((event) => (
            <li key={event.id} className="px-5 py-3.5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <p className="text-[0.8125rem] font-medium text-ink">{event.title}</p>
                <p className="text-[0.75rem] text-ink-faint">
                  {formatDateTime(event.at)} · {event.recordedBy}
                </p>
              </div>
              <p className="mt-1 text-[0.8125rem] leading-5 text-ink-soft">{event.details}</p>
              {event.patientEmrId && (
                <p className="mt-1.5 text-[0.75rem] text-ink-faint">
                  Bed event · <PatientLink emrId={event.patientEmrId} name={event.patientName ?? event.patientEmrId} />
                </p>
              )}
            </li>
          ))}
        </ul>
        <p className="border-t border-line px-5 py-3 text-[0.75rem] text-ink-faint">
          The fluid chart records input and output by fluid route and volume, and nurses
          observation records against a template.
        </p>
      </Panel>
    </div>
  );
}

function FilterPill({
  label,
  href,
  active,
}: {
  label: string;
  href: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={`rounded-full px-2.5 py-1 text-[0.75rem] font-medium transition-colors ${
        active ? "bg-ink text-canvas" : "bg-canvas-alt text-ink-soft hover:bg-line"
      }`}
    >
      {label}
    </Link>
  );
}
