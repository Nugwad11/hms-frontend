import Link from "next/link";
import { StatusBadge } from "@/components/ui/badge";
import type { Appointment } from "@/lib/types";
import { formatTime } from "@/lib/format";

/**
 * Day view of the appointment clinic calendar.
 *
 * Appointments are laid out on a time grid so overlapping slots stay legible.
 * The grid is server-rendered from the fixed placeholder dataset.
 */

const START_HOUR = 7;
const END_HOUR = 19;
const HOUR_HEIGHT = 64; // px per hour
const GUTTER = 3.5; // rem, matches the time rail

export function WeekCalendar({
  days,
  appointments,
}: {
  days: Array<{ iso: string; label: string; weekday: string; day: string }>;
  appointments: Appointment[];
}) {
  const hours = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i);

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[52rem]">
        {/* header row */}
        <div className="grid border-b border-line" style={{ gridTemplateColumns: `${GUTTER}rem repeat(${days.length}, minmax(0,1fr))` }}>
          <div />
          {days.map((day) => {
            const count = appointments.filter((a) => a.start.startsWith(day.iso)).length;
            return (
              <div key={day.iso} className="border-l border-line px-2 py-2.5 text-center">
                <p className="text-[0.625rem] font-semibold uppercase tracking-[0.1em] text-ink-faint">
                  {day.weekday}
                </p>
                <p className="mt-0.5 text-[0.875rem] font-semibold tabular-nums text-ink">
                  {day.day}
                </p>
                <p className="mt-0.5 text-[0.6875rem] tabular-nums text-ink-faint">
                  {count} booked
                </p>
              </div>
            );
          })}
        </div>

        {/* grid */}
        <div
          className="relative grid"
          style={{ gridTemplateColumns: `${GUTTER}rem repeat(${days.length}, minmax(0,1fr))` }}
        >
          {/* hour rail */}
          <div className="relative" style={{ height: hours.length * HOUR_HEIGHT }}>
            {hours.map((hour, index) => (
              <div
                key={hour}
                className="absolute right-2 -translate-y-1/2 text-[0.6875rem] tabular-nums text-ink-faint"
                style={{ top: index * HOUR_HEIGHT }}
              >
                {String(hour).padStart(2, "0")}:00
              </div>
            ))}
          </div>

          {days.map((day) => {
            const dayAppointments = appointments
              .filter((a) => a.start.startsWith(day.iso))
              .sort((a, b) => a.start.localeCompare(b.start));

            return (
              <div
                key={day.iso}
                className="relative border-l border-line"
                style={{ height: hours.length * HOUR_HEIGHT }}
              >
                {/* hour rules */}
                {hours.map((hour, index) => (
                  <div
                    key={hour}
                    aria-hidden="true"
                    className="absolute inset-x-0 border-t border-line"
                    style={{ top: index * HOUR_HEIGHT }}
                  />
                ))}

                {dayAppointments.map((appointment) => {
                  const startMinutes = timeToMinutes(appointment.start);
                  const top =
                    ((startMinutes - START_HOUR * 60) / 60) * HOUR_HEIGHT;
                  const height = Math.max(
                    26,
                    (appointment.durationMinutes / 60) * HOUR_HEIGHT - 4,
                  );

                  return (
                    <Link
                      key={appointment.id}
                      href={`/dashboard/patients/${encodeURIComponent(appointment.patientEmrId)}`}
                      style={{ top: `${top}px`, height: `${height}px` }}
                      className="absolute inset-x-1 overflow-hidden rounded-md border border-line bg-canvas-alt px-2 py-1.5 text-left transition-colors hover:border-brand-400 hover:bg-brand-50"
                    >
                      <span className="flex items-center gap-1.5">
                        <span className="truncate text-[0.75rem] font-medium leading-tight text-ink">
                          {appointment.patientName}
                        </span>
                        {appointment.walkIn && (
                          <span
                            title="Non-registered walk-in"
                            className="size-1.5 shrink-0 rounded-full bg-warn-600"
                          />
                        )}
                      </span>
                      <span className="mt-0.5 block truncate text-[0.6875rem] leading-tight text-ink-faint">
                        {formatTime(appointment.start)} · {appointment.clinician}
                      </span>
                      {height >= 52 && (
                        <span className="mt-1 block truncate text-[0.625rem] leading-tight text-ink-faint">
                          {appointment.department}
                          {appointment.room ? ` · ${appointment.room}` : ""}
                        </span>
                      )}
                      {height >= 68 && (
                        <span className="mt-1 block">
                          <StatusBadge status={appointment.state} />
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function timeToMinutes(iso: string): number {
  const time = iso.slice(iso.indexOf("T") + 1, iso.indexOf("T") + 6);
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}
