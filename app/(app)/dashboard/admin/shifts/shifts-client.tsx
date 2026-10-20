"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Panel, PanelHeader, Td, Th } from "@/components/ui/panel";
import { CalendarClock, Check, Users, Clock } from "@/components/ui/icons";
import type { DepartmentRecord } from "@/lib/departments";
import { apiFetch } from "@/lib/api";

export interface StaffOption {
  id: string;
  name: string;
  email: string;
  staffNumber?: string | null;
  departmentId?: string | null;
}

export type ShiftType = "morning" | "afternoon" | "night" | "oncall";

export interface ShiftRecord {
  id: string;
  staffId: string;
  staffName: string;
  staffNumber?: string | null;
  departmentId: string;
  departmentName: string;
  shiftType: ShiftType;
  date: string; // YYYY-MM-DD
  startTime: string;
  endTime: string;
  station: string;
  status: "scheduled" | "on_duty" | "completed" | "swapped";
  notes?: string;
}

const SHIFT_CONFIG: Record<
  ShiftType,
  { label: string; time: string; badgeClass: string; dotClass: string }
> = {
  morning: {
    label: "Morning Shift",
    time: "07:00 – 15:00",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    dotClass: "bg-amber-500",
  },
  afternoon: {
    label: "Afternoon Shift",
    time: "15:00 – 23:00",
    badgeClass: "bg-blue-50 text-blue-800 border-blue-200",
    dotClass: "bg-blue-500",
  },
  night: {
    label: "Night Shift",
    time: "23:00 – 07:00",
    badgeClass: "bg-purple-50 text-purple-800 border-purple-200",
    dotClass: "bg-purple-500",
  },
  oncall: {
    label: "24h On-Call",
    time: "08:00 – 08:00 (+1)",
    badgeClass: "bg-rose-50 text-rose-800 border-rose-200",
    dotClass: "bg-rose-500",
  },
};

export function ShiftsClient({
  departments,
  staffList,
  initialShifts,
}: {
  departments: DepartmentRecord[];
  staffList: StaffOption[];
  initialShifts?: ShiftRecord[];
}) {
  const [shifts, setShifts] = useState<ShiftRecord[]>(() => initialShifts ?? []);
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [allDates, setAllDates] = useState(false);
  const [filterDepartment, setFilterDepartment] = useState("");
  const [filterShiftType, setFilterShiftType] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [formStaffId, setFormStaffId] = useState("");
  const [formDeptId, setFormDeptId] = useState("");
  const [formShiftType, setFormShiftType] = useState<ShiftType>("morning");
  const [formDate, setFormDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [formStation, setFormStation] = useState("");
  const [formNotes, setFormNotes] = useState("");

  const formId = useId();

  // Load live shifts from the backend database whenever filters or dates change
  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (!allDates && selectedDate) params.set("date", selectedDate);
    if (filterDepartment) params.set("departmentId", filterDepartment);

    setLoading(true);
    apiFetch<ShiftRecord[]>(`/admin/shifts?${params.toString()}`)
      .then((data) => {
        if (!cancelled && Array.isArray(data)) {
          setShifts(data);
        }
      })
      .catch((err) => {
        console.error("Failed to load shifts from backend:", err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedDate, filterDepartment, allDates]);

  const filteredShifts = useMemo(() => {
    return shifts.filter((sh) => {
      if (filterDepartment && sh.departmentId !== filterDepartment) return false;
      if (filterShiftType && sh.shiftType !== filterShiftType) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchName = sh.staffName.toLowerCase().includes(q);
        const matchNum = sh.staffNumber?.toLowerCase().includes(q);
        const matchStation = sh.station.toLowerCase().includes(q);
        if (!matchName && !matchNum && !matchStation) return false;
      }
      return true;
    });
  }, [shifts, filterDepartment, filterShiftType, searchQuery]);

  const onDutyCount = shifts.filter((s) => s.status === "on_duty").length;
  const morningCount = shifts.filter((s) => s.shiftType === "morning").length;
  const afternoonCount = shifts.filter((s) => s.shiftType === "afternoon").length;
  const nightCount = shifts.filter((s) => s.shiftType === "night").length;

  const handleAddShift = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetStaffId = formStaffId || staffList[0]?.id;
    const targetDeptId = formDeptId || departments[0]?.id;

    if (!targetStaffId || !targetDeptId) {
      alert("Please select both a staff member and department.");
      return;
    }

    const staff = staffList.find((s) => s.id === targetStaffId);
    const dept = departments.find((d) => d.id === targetDeptId);

    const config = SHIFT_CONFIG[formShiftType];
    const [start, end] = config.time.split(" – ");

    try {
      setIsSubmitting(true);
      const created = await apiFetch<ShiftRecord>("/admin/shifts", {
        method: "POST",
        body: {
          userId: targetStaffId,
          departmentId: targetDeptId,
          shiftType: formShiftType,
          date: formDate,
          startTime: start ?? "07:00",
          endTime: end ?? "15:00",
          station: formStation.trim() || "General Ward",
          status: "scheduled",
          notes: formNotes.trim() || undefined,
        },
      });

      setShifts((prev) => [created, ...prev]);
      setModalOpen(false);
      setFormNotes("");
      setFormStation("");
    } catch (err) {
      console.error("Error creating shift in database:", err);
      // Fallback local update if network issue
      const newShift: ShiftRecord = {
        id: `sh-${Date.now()}`,
        staffId: targetStaffId,
        staffName: staff ? staff.name : "Staff Member",
        staffNumber: staff?.staffNumber || null,
        departmentId: targetDeptId,
        departmentName: dept ? dept.name : "Clinical Services",
        shiftType: formShiftType,
        date: formDate,
        startTime: start ?? "07:00",
        endTime: end ?? "15:00",
        station: formStation.trim() || "General Ward",
        status: "scheduled",
        notes: formNotes.trim() || undefined,
      };

      setShifts((prev) => [newShift, ...prev]);
      setModalOpen(false);
      setFormNotes("");
      setFormStation("");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleDuty = (id: string) => {
    const current = shifts.find((s) => s.id === id);
    if (!current) return;
    const nextStatus =
      current.status === "scheduled"
        ? "on_duty"
        : current.status === "on_duty"
        ? "completed"
        : "scheduled";

    setShifts((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status: nextStatus } : s)),
    );

    apiFetch(`/admin/shifts/${id}`, {
      method: "PATCH",
      body: { status: nextStatus },
    }).catch((err) => {
      console.error("Error toggling duty status in database:", err);
    });
  };

  const handleDeleteShift = (id: string) => {
    setShifts((prev) => prev.filter((s) => s.id !== id));
    apiFetch(`/admin/shifts/${id}`, { method: "DELETE" }).catch((err) => {
      console.error("Error deleting shift from database:", err);
    });
  };

  return (
    <div className="space-y-8">
      {/* KPI Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-line bg-canvas p-5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-700">
            <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
            Active On Duty
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {onDutyCount}
          </div>
          <p className="mt-1 text-xs text-ink-soft">Clinicians &amp; nurses active now</p>
        </div>

        <div className="rounded-2xl border border-line bg-canvas p-5 shadow-xs">
          <div className="text-xs font-semibold uppercase tracking-wider text-amber-700">
            Morning (07:00-15:00)
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {morningCount}
          </div>
          <p className="mt-1 text-xs text-ink-soft">Scheduled morning personnel</p>
        </div>

        <div className="rounded-2xl border border-line bg-canvas p-5 shadow-xs">
          <div className="text-xs font-semibold uppercase tracking-wider text-blue-700">
            Afternoon (15:00-23:00)
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {afternoonCount}
          </div>
          <p className="mt-1 text-xs text-ink-soft">Evening changeover shift</p>
        </div>

        <div className="rounded-2xl border border-line bg-canvas p-5 shadow-xs">
          <div className="text-xs font-semibold uppercase tracking-wider text-purple-700">
            Night (23:00-07:00)
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {nightCount}
          </div>
          <p className="mt-1 text-xs text-ink-soft">Overnight clinical coverage</p>
        </div>
      </div>

      {/* Main Roster Panel */}
      <Panel>
        <PanelHeader
          title="Hospital Duty Roster"
          count={filteredShifts.length}
          description="Filter shift assignments by date, station, timing, or responsible hospital department."
        />

        {/* Filter Controls */}
        <div className="flex flex-col gap-3 border-b border-line px-4 pb-4 pt-2 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={allDates ? "" : selectedDate}
                disabled={allDates}
                onChange={(e) => {
                  setAllDates(false);
                  setSelectedDate(e.target.value);
                }}
                aria-label="Filter by roster date"
                className="rounded-md border border-line bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none disabled:opacity-40"
              />
              <button
                type="button"
                onClick={() => setAllDates((prev) => !prev)}
                className={buttonClasses(allDates ? "secondary" : "ghost", "sm")}
              >
                {allDates ? "All Dates" : "Today / Date"}
              </button>
            </div>

            <input
              type="text"
              placeholder="Search staff, ID or station..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-48 rounded-md border border-line bg-canvas px-3 py-1.5 text-xs text-ink outline-none ring-0 placeholder:text-ink-faint"
            />

            <select
              value={filterDepartment}
              onChange={(e) => setFilterDepartment(e.target.value)}
              aria-label="Filter by department"
              className="rounded-md border border-line bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none"
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} {d.code ? `(${d.code})` : ""}
                </option>
              ))}
            </select>

            <select
              value={filterShiftType}
              onChange={(e) => setFilterShiftType(e.target.value)}
              aria-label="Filter by shift timing"
              className="rounded-md border border-line bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none"
            >
              <option value="">All Shift Timings</option>
              <option value="morning">Morning (07:00 - 15:00)</option>
              <option value="afternoon">Afternoon (15:00 - 23:00)</option>
              <option value="night">Night (23:00 - 07:00)</option>
              <option value="oncall">24h On-Call (Standby)</option>
            </select>

            {(filterDepartment || filterShiftType || searchQuery || allDates) && (
              <button
                type="button"
                onClick={() => {
                  setFilterDepartment("");
                  setFilterShiftType("");
                  setSearchQuery("");
                  setAllDates(false);
                  setSelectedDate(new Date().toISOString().slice(0, 10));
                }}
                className={buttonClasses("ghost", "sm")}
              >
                Reset
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (staffList.length > 0 && !formStaffId) {
                  setFormStaffId(staffList[0]?.id ?? "");
                  if (staffList[0]?.departmentId) {
                    setFormDeptId(staffList[0].departmentId);
                  }
                }
                if (departments.length > 0 && !formDeptId) {
                  setFormDeptId(departments[0]?.id ?? "");
                }
                setModalOpen(true);
              }}
              className={buttonClasses("primary", "sm")}
            >
              <Clock className="size-4" />
              Assign shift
            </button>
          </div>
        </div>

        {/* Shift Table */}
        {loading && shifts.length === 0 ? (
          <div className="py-12 text-center text-sm text-ink-soft">
            Loading duty roster from hospital database...
          </div>
        ) : filteredShifts.length === 0 ? (
          <div className="py-12 text-center text-sm text-ink-soft">
            No shift records found for this date or department in the database. Click &ldquo;Assign shift&rdquo; above to schedule a duty roster.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[64rem] border-collapse text-left text-[0.8125rem]">
              <thead>
                <tr>
                  <Th>Date</Th>
                  <Th>Staff Member</Th>
                  <Th>Department</Th>
                  <Th>Shift &amp; Hours</Th>
                  <Th>Station / Location</Th>
                  <Th>Status</Th>
                  <Th>Notes</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {filteredShifts.map((shift) => {
                  const conf = SHIFT_CONFIG[shift.shiftType] || SHIFT_CONFIG.morning;
                  return (
                    <tr key={shift.id} className="hover:bg-canvas-alt/50 transition-colors">
                      <Td className="font-mono text-xs text-ink-soft whitespace-nowrap">
                        {shift.date}
                      </Td>
                      <Td>
                        <div className="space-y-0.5">
                          <span className="font-semibold text-ink">{shift.staffName}</span>
                          {shift.staffNumber && (
                            <span className="block font-mono text-[0.6875rem] text-ink-faint">
                              #{shift.staffNumber}
                            </span>
                          )}
                        </div>
                      </Td>
                      <Td className="text-ink-soft">
                        <span className="font-medium text-ink">{shift.departmentName}</span>
                      </Td>
                      <Td>
                        <div className="space-y-0.5">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[0.6875rem] font-medium ${conf.badgeClass}`}
                          >
                            <span className={`size-1.5 rounded-full ${conf.dotClass}`} />
                            {conf.label}
                          </span>
                          <span className="block text-xs font-mono text-ink-soft">{shift.startTime} – {shift.endTime}</span>
                        </div>
                      </Td>
                      <Td className="font-medium text-ink">{shift.station}</Td>
                      <Td>
                        {shift.status === "on_duty" && (
                          <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                            <span className="size-1.5 rounded-full bg-emerald-600 animate-pulse" />
                            On Duty
                          </span>
                        )}
                        {shift.status === "scheduled" && (
                          <span className="inline-flex items-center rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                            Scheduled
                          </span>
                        )}
                        {shift.status === "completed" && (
                          <span className="inline-flex items-center rounded bg-canvas-alt px-2 py-0.5 text-xs text-ink-faint line-through">
                            Completed
                          </span>
                        )}
                        {shift.status === "swapped" && (
                          <span className="inline-flex items-center rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                            Swapped
                          </span>
                        )}
                      </Td>
                      <Td className="text-xs text-ink-soft max-w-xs truncate">
                        {shift.notes ?? "—"}
                      </Td>
                      <Td className="text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleToggleDuty(shift.id)}
                            className="rounded-md border border-line px-2 py-1 text-xs font-medium text-ink hover:bg-canvas-alt"
                          >
                            {shift.status === "on_duty" ? "End shift" : "Mark On Duty"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteShift(shift.id)}
                            className="rounded-md p-1 text-ink-faint hover:text-danger-600"
                            aria-label="Remove shift"
                          >
                            <svg viewBox="0 0 20 20" fill="currentColor" className="size-4">
                              <path
                                fillRule="evenodd"
                                d="M8.75 1A2.75 2.75 0 0 0 6 3.75v.443c-.795.077-1.584.176-2.365.298a.75.75 0 1 0 .23 1.482l.149-.022.841 10.518A2.75 2.75 0 0 0 7.596 19h4.807a2.75 2.75 0 0 0 2.742-2.53l.841-10.52.149.023a.75.75 0 0 0 .23-1.482A41.03 41.03 0 0 0 14 4.193V3.75A2.75 2.75 0 0 0 11.25 1h-2.5ZM10 4c.84 0 1.673.025 2.5.075V3.75c0-.69-.56-1.25-1.25-1.25h-2.5c-.69 0-1.25.56-1.25 1.25v.325C8.327 4.025 9.16 4 10 4ZM8.58 7.72a.75.75 0 0 1 .746.754l-.25 7a.75.75 0 1 1-1.498-.054l.25-7a.75.75 0 0 1 .802-.7ZM11.42 7.72a.75.75 0 0 1 .802.7l.25 7a.75.75 0 1 1-1.498.054l-.25-7a.75.75 0 0 1 .746-.754Z"
                                clipRule="evenodd"
                              />
                            </svg>
                          </button>
                        </div>
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {/* Assign Shift Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-lg rounded-2xl border border-line bg-canvas p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-line pb-4">
              <div>
                <h3 className="text-base font-semibold text-ink">Assign Staff Shift</h3>
                <p className="text-xs text-ink-soft">
                  Schedule duty hours and specific station coverage for a staff member.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full p-1 text-ink-faint hover:text-ink"
              >
                <svg viewBox="0 0 20 20" fill="currentColor" className="size-5">
                  <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleAddShift} className="mt-4 space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-ink">Staff Member</label>
                <select
                  required
                  value={formStaffId}
                  onChange={(e) => {
                    setFormStaffId(e.target.value);
                    const selected = staffList.find((s) => s.id === e.target.value);
                    if (selected?.departmentId) {
                      setFormDeptId(selected.departmentId);
                    }
                  }}
                  className="w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none"
                >
                  <option value="" disabled>Select staff member</option>
                  {staffList.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} {s.staffNumber ? `(#${s.staffNumber})` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-ink">Department</label>
                  <select
                    required
                    value={formDeptId}
                    onChange={(e) => setFormDeptId(e.target.value)}
                    className="w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none"
                  >
                    <option value="" disabled>Select department</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} {d.code ? `(${d.code})` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-ink">Shift Type</label>
                  <select
                    value={formShiftType}
                    onChange={(e) => setFormShiftType(e.target.value as ShiftType)}
                    className="w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none"
                  >
                    <option value="morning">Morning (07:00 – 15:00)</option>
                    <option value="afternoon">Afternoon (15:00 – 23:00)</option>
                    <option value="night">Night (23:00 – 07:00)</option>
                    <option value="oncall">24h On-Call (Standby)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-ink">Roster Date</label>
                  <input
                    type="date"
                    required
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-ink">Duty Station / Location</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Trauma Bay 1, ICU Pod A, Ward 3"
                    value={formStation}
                    onChange={(e) => setFormStation(e.target.value)}
                    className="w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none placeholder:text-ink-faint"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-ink">Notes / Handover Instructions</label>
                <textarea
                  rows={2}
                  placeholder="e.g. In charge of triage desk, surgical standby..."
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none placeholder:text-ink-faint"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-line">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className={buttonClasses("ghost", "md")}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={buttonClasses("primary", "md")}
                >
                  {isSubmitting ? "Scheduling..." : "Save shift assignment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
