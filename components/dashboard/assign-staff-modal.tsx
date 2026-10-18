"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api-problem";
import { buttonClasses } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  assignStaffToDepartment,
  reassignStaffDepartment,
  fetchAllStaff,
  fetchDepartmentStaff,
  type DepartmentRecord,
  type StaffUserSummary,
} from "@/lib/departments";

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return `${error.message}${error.requestId ? ` (request ${error.requestId})` : ""}`;
  }
  return error instanceof Error ? error.message : "The request failed. Please try again.";
}

function AssignStaffForm({
  department,
  allDepartments = [],
  onClose,
  onAssigned,
}: {
  department: DepartmentRecord;
  allDepartments?: DepartmentRecord[];
  onClose: () => void;
  onAssigned?: (newCount: number) => void;
}) {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<"assigned" | "assign">("assigned");
  const [assignedStaff, setAssignedStaff] = useState<StaffUserSummary[]>([]);
  const [allStaff, setAllStaff] = useState<StaffUserSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [submittingBatch, setSubmittingBatch] = useState(false);

  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Refresh assigned staff and all facility staff
  const reloadData = useCallback(async () => {
    try {
      const [assigned, everyone] = await Promise.all([
        fetchDepartmentStaff(department.id),
        fetchAllStaff(),
      ]);
      setAssignedStaff(assigned);
      setAllStaff(everyone);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [department.id]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [assigned, everyone] = await Promise.all([
          fetchDepartmentStaff(department.id),
          fetchAllStaff(),
        ]);
        if (active) {
          setAssignedStaff(assigned);
          setAllStaff(everyone);
          setLoading(false);
        }
      } catch (err) {
        if (active) {
          setError(errorMessage(err));
          setLoading(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [department.id]);

  // Candidates for assignment: staff not currently in this department
  const assignedIds = new Set(assignedStaff.map((s) => s.id));
  const candidateStaff = allStaff.filter((s) => !assignedIds.has(s.id));

  // Filter candidates by search term
  const query = search.trim().toLowerCase();
  const filteredCandidates = query
    ? candidateStaff.filter((staff) => {
        const text = `${staff.displayName} ${staff.firstName} ${staff.lastName} ${staff.email} ${staff.staffNumber ?? ""} ${staff.speciality ?? ""} ${staff.roles.map((r) => r.name).join(" ")}`.toLowerCase();
        return text.includes(query);
      })
    : candidateStaff;

  // Toggle selection
  const toggleSelectUser = (userId: string) => {
    setSelectedUserIds((current) =>
      current.includes(userId)
        ? current.filter((id) => id !== userId)
        : [...current, userId],
    );
  };

  const selectAllFiltered = () => {
    const ids = filteredCandidates.map((c) => c.id);
    setSelectedUserIds((current) => {
      const allSelected = ids.every((id) => current.includes(id));
      if (allSelected) {
        return current.filter((id) => !ids.includes(id));
      } else {
        return Array.from(new Set([...current, ...ids]));
      }
    });
  };

  // Assign multiple selected staff
  const handleBatchAssign = async () => {
    if (selectedUserIds.length === 0) return;

    setSubmittingBatch(true);
    setError(null);
    setNotice(null);

    try {
      const updatedDept = await assignStaffToDepartment(department.id, selectedUserIds);
      const count = selectedUserIds.length;
      setSelectedUserIds([]);
      setNotice(
        `Successfully assigned ${count} staff ${count === 1 ? "member" : "members"} to ${department.name}.`,
      );
      await reloadData();
      router.refresh();
      onAssigned?.(updatedDept.staffCount);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmittingBatch(false);
    }
  };

  // Assign a single staff member
  const handleAssignSingle = async (userId: string, userName: string) => {
    setBusyUserId(userId);
    setError(null);
    setNotice(null);

    try {
      const updatedDept = await assignStaffToDepartment(department.id, [userId]);
      setNotice(`Assigned ${userName} to ${department.name}.`);
      await reloadData();
      router.refresh();
      onAssigned?.(updatedDept.staffCount);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyUserId(null);
    }
  };

  // Reassign a staff member to another department
  const handleReassign = async (userId: string, targetDeptId: string, targetDeptName: string) => {
    if (!targetDeptId || targetDeptId === department.id) return;

    setBusyUserId(userId);
    setError(null);
    setNotice(null);

    try {
      await reassignStaffDepartment(userId, targetDeptId);
      setNotice(`Reassigned staff member to ${targetDeptName}.`);
      await reloadData();
      router.refresh();
      onAssigned?.(Math.max(0, assignedStaff.length - 1));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyUserId(null);
    }
  };

  const otherDepartments = allDepartments.filter((d) => d.id !== department.id);

  return (
    <>
      {/* Header */}
      <div className="flex shrink-0 items-start justify-between border-b border-line px-6 py-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 id="assign-staff-modal-title" className="text-[1.0625rem] font-semibold text-ink">
              Staff — {department.name}
            </h2>
            {department.code && (
              <span className="rounded bg-canvas-alt px-1.5 py-0.5 text-[0.6875rem] font-semibold text-ink-soft ring-1 ring-inset ring-line">
                {department.code}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-[0.8125rem] text-ink-soft">
            Manage clinicians and staff members assigned to work in this department.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="ml-4 mt-0.5 rounded-full p-1.5 text-ink-faint transition-colors hover:bg-canvas-alt hover:text-ink"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" className="size-5">
            <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
          </svg>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-line bg-canvas px-6 pt-2">
        <button
          type="button"
          onClick={() => {
            setActiveTab("assigned");
            setError(null);
          }}
          className={`border-b-2 px-4 py-2.5 text-xs font-medium transition-colors ${
            activeTab === "assigned"
              ? "border-brand-600 text-brand-700"
              : "border-transparent text-ink-soft hover:text-ink"
          }`}
        >
          Assigned staff ({assignedStaff.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab("assign");
            setError(null);
          }}
          className={`border-b-2 px-4 py-2.5 text-xs font-medium transition-colors ${
            activeTab === "assign"
              ? "border-brand-600 text-brand-700"
              : "border-transparent text-ink-soft hover:text-ink"
          }`}
        >
          + Assign new staff ({candidateStaff.length})
        </button>
      </div>

      {/* Status Notice / Error */}
      <div className="px-6 pt-3">
        {notice && (
          <div className="mb-2 flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-emerald-600 hover:text-emerald-900"
            >
              ✕
            </button>
          </div>
        )}
        {error && (
          <div className="mb-2 flex items-center justify-between rounded-lg bg-danger-50 px-3 py-2 text-xs text-danger-700">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError(null)}
              className="text-danger-600 hover:text-danger-900"
            >
              ✕
            </button>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-6 py-3">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 text-ink-faint">
            <svg className="size-6 animate-spin text-brand-600" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            <span className="mt-2 text-xs">Loading staff records...</span>
          </div>
        ) : activeTab === "assigned" ? (
          /* TAB 1: Assigned Staff */
          assignedStaff.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line p-8 text-center">
              <p className="text-sm font-medium text-ink">No staff assigned yet</p>
              <p className="mt-1 text-xs text-ink-soft">
                Assign clinicians, nurses, or administrative officers to work in {department.name}.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("assign")}
                className={`mt-4 ${buttonClasses("primary", "sm")}`}
              >
                + Assign staff now
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-ink-soft">
                Staff members currently attached to {department.name}:
              </p>
              <div className="divide-y divide-line rounded-lg border border-line">
                {assignedStaff.map((staff) => (
                  <div
                    key={staff.id}
                    className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between hover:bg-canvas-alt/40"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-ink">
                          {staff.displayName || `${staff.firstName} ${staff.lastName}`}
                        </span>
                        {staff.staffNumber && (
                          <span className="text-[0.6875rem] text-ink-faint">#{staff.staffNumber}</span>
                        )}
                        <Badge tone={staff.status === "Active" ? "success" : "neutral"}>
                          {staff.status}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-ink-soft">
                        <span>{staff.email}</span>
                        {staff.speciality && <span>· {staff.speciality}</span>}
                        {staff.category && <span>· {staff.category.name}</span>}
                      </div>
                      <div className="flex flex-wrap gap-1 pt-1">
                        {staff.roles.map((r) => (
                          <span
                            key={r.id}
                            className="rounded bg-canvas-alt px-1.5 py-0.2 text-[0.625rem] text-ink-soft ring-1 ring-inset ring-line"
                          >
                            {r.name}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Reassign dropdown */}
                    {otherDepartments.length > 0 && (
                      <div className="shrink-0 pt-1 sm:pt-0">
                        <select
                          disabled={busyUserId === staff.id}
                          defaultValue=""
                          onChange={(e) => {
                            const targetId = e.target.value;
                            const target = otherDepartments.find((d) => d.id === targetId);
                            if (target) {
                              handleReassign(staff.id, target.id, target.name);
                            }
                            e.target.value = "";
                          }}
                          className="rounded-md border border-line bg-canvas px-2.5 py-1 text-xs text-ink outline-none hover:border-ink-faint"
                        >
                          <option value="" disabled>
                            {busyUserId === staff.id ? "Moving..." : "Move to department..."}
                          </option>
                          {otherDepartments.map((dept) => (
                            <option key={dept.id} value={dept.id}>
                              Move to {dept.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )
        ) : (
          /* TAB 2: Assign Candidates */
          <div className="space-y-3">
            {/* Search and select all bar */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <input
                type="text"
                placeholder="Search staff by name, email, or role..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-md border border-line bg-canvas px-3 py-1.5 text-xs text-ink placeholder:text-ink-faint outline-none sm:max-w-xs"
              />
              {filteredCandidates.length > 0 && (
                <button
                  type="button"
                  onClick={selectAllFiltered}
                  className="self-start text-xs font-medium text-brand-700 hover:underline"
                >
                  {filteredCandidates.every((c) => selectedUserIds.includes(c.id))
                    ? "Deselect all"
                    : `Select all matches (${filteredCandidates.length})`}
                </button>
              )}
            </div>

            {filteredCandidates.length === 0 ? (
              <div className="rounded-xl border border-dashed border-line p-6 text-center text-xs text-ink-soft">
                {candidateStaff.length === 0
                  ? "All active staff members at this facility are already assigned to this department."
                  : `No staff matching “${search}”.`}
              </div>
            ) : (
              <div className="divide-y divide-line rounded-lg border border-line">
                {filteredCandidates.map((staff) => {
                  const isSelected = selectedUserIds.includes(staff.id);
                  const isBusy = busyUserId === staff.id;

                  return (
                    <div
                      key={staff.id}
                      className={`flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between transition-colors ${
                        isSelected ? "bg-brand-50/50" : "hover:bg-canvas-alt/40"
                      }`}
                    >
                      <label className="flex cursor-pointer items-start gap-2.5">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectUser(staff.id)}
                          className="mt-1 size-4 rounded border-line-input text-brand-600 focus:ring-brand-500"
                        />
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-ink">
                              {staff.displayName || `${staff.firstName} ${staff.lastName}`}
                            </span>
                            {staff.staffNumber && (
                              <span className="text-[0.6875rem] text-ink-faint">#{staff.staffNumber}</span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 text-xs text-ink-soft">
                            <span>{staff.email}</span>
                            {staff.speciality && <span>· {staff.speciality}</span>}
                          </div>
                          <div className="flex items-center gap-2 pt-0.5">
                            <span className="text-[0.6875rem] text-ink-faint">
                              Current: {staff.department?.name ? staff.department.name : "Unassigned"}
                            </span>
                            {staff.roles.slice(0, 2).map((r) => (
                              <span
                                key={r.id}
                                className="rounded bg-canvas-alt px-1.5 py-0.2 text-[0.625rem] text-ink-soft ring-1 ring-inset ring-line"
                              >
                                {r.name}
                              </span>
                            ))}
                          </div>
                        </div>
                      </label>

                      {/* Quick Assign Button */}
                      <button
                        type="button"
                        disabled={isBusy || submittingBatch}
                        onClick={() =>
                          handleAssignSingle(
                            staff.id,
                            staff.displayName || `${staff.firstName} ${staff.lastName}`,
                          )
                        }
                        className="self-end sm:self-center inline-flex items-center rounded-md border border-line bg-canvas px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:bg-canvas-alt hover:border-ink-faint disabled:opacity-60"
                      >
                        {isBusy ? "Assigning..." : "+ Assign"}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="shrink-0 border-t border-line px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="text-xs text-ink-soft">
            {activeTab === "assign" && selectedUserIds.length > 0 && (
              <span className="font-medium text-ink">
                {selectedUserIds.length} {selectedUserIds.length === 1 ? "person" : "people"} selected
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 items-center justify-center rounded-full border border-line-input bg-canvas px-4 text-sm font-medium text-ink transition-colors hover:border-ink-faint hover:bg-canvas-alt"
            >
              Close
            </button>
            {activeTab === "assign" && selectedUserIds.length > 0 && (
              <button
                type="button"
                disabled={submittingBatch}
                onClick={handleBatchAssign}
                className="inline-flex h-9 items-center justify-center gap-2 rounded-full bg-ink px-4 text-sm font-medium text-canvas transition-colors hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submittingBatch ? "Assigning..." : `Assign selected (${selectedUserIds.length})`}
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export function AssignStaffModal({
  open,
  department,
  allDepartments = [],
  onClose,
  onAssigned,
}: {
  open: boolean;
  department: DepartmentRecord | null;
  allDepartments?: DepartmentRecord[];
  onClose: () => void;
  onAssigned?: (newCount: number) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open) {
      if (!el.open) el.showModal();
    } else {
      if (el.open) el.close();
    }
  }, [open]);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    const handler = () => onClose();
    el.addEventListener("cancel", handler);
    return () => el.removeEventListener("cancel", handler);
  }, [onClose]);

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent<HTMLDialogElement>) => {
      if (e.target === dialogRef.current) onClose();
    },
    [onClose],
  );

  return (
    <dialog
      ref={dialogRef}
      onClick={handleBackdropClick}
      aria-labelledby="assign-staff-modal-title"
      className="m-auto max-h-[90dvh] w-full max-w-2xl overflow-hidden rounded-2xl bg-canvas shadow-xl backdrop:bg-ink/40 backdrop:backdrop-blur-[2px] open:flex open:flex-col"
    >
      {open && department && (
        <AssignStaffForm
          key={department.id}
          department={department}
          allDepartments={allDepartments}
          onClose={onClose}
          onAssigned={onAssigned}
        />
      )}
    </dialog>
  );
}

export function AssignStaffButton({
  department,
  allDepartments = [],
  className,
  label = "Assign staff",
}: {
  department: DepartmentRecord;
  allDepartments?: DepartmentRecord[];
  className?: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          className ??
          "rounded px-2 py-1 text-xs font-medium text-brand-700 transition-colors hover:bg-brand-50 hover:text-brand-900"
        }
      >
        {label}
      </button>
      {open && (
        <AssignStaffModal
          open={open}
          department={department}
          allDepartments={allDepartments}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
