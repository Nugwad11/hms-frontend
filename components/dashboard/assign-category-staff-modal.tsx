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
  assignStaffToCategory,
  reassignStaffCategory,
  fetchCategoryStaff,
  type UserCategoryRecord,
} from "@/lib/user-categories";
import { fetchAllStaff, type StaffUserSummary } from "@/lib/departments";

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return `${error.message}${error.requestId ? ` (request ${error.requestId})` : ""}`;
  }
  return error instanceof Error ? error.message : "The request failed. Please try again.";
}

function AssignCategoryStaffForm({
  category,
  allCategories = [],
  onClose,
  onAssigned,
}: {
  category: UserCategoryRecord;
  allCategories?: UserCategoryRecord[];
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
        fetchCategoryStaff(category.id),
        fetchAllStaff(),
      ]);
      setAssignedStaff(assigned);
      setAllStaff(everyone);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [category.id]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [assigned, everyone] = await Promise.all([
          fetchCategoryStaff(category.id),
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
  }, [category.id]);

  // Candidates for assignment: staff not currently in this category
  const assignedIds = new Set(assignedStaff.map((s) => s.id));
  const candidateStaff = allStaff.filter((s) => !assignedIds.has(s.id));

  // Filter candidates by search term
  const query = search.trim().toLowerCase();
  const filteredCandidates = query
    ? candidateStaff.filter((staff) => {
        const text = `${staff.displayName} ${staff.firstName} ${staff.lastName} ${staff.email} ${staff.staffNumber ?? ""} ${staff.speciality ?? ""} ${staff.department?.name ?? ""} ${staff.roles.map((r) => r.name).join(" ")}`.toLowerCase();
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
      const updatedCat = await assignStaffToCategory(category.id, selectedUserIds);
      const count = selectedUserIds.length;
      setSelectedUserIds([]);
      setNotice(
        `Successfully assigned ${count} staff ${count === 1 ? "member" : "members"} to ${category.name}.`,
      );
      await reloadData();
      router.refresh();
      onAssigned?.(updatedCat.staffCount);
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
      const updatedCat = await assignStaffToCategory(category.id, [userId]);
      setNotice(`Assigned ${userName} to ${category.name}.`);
      await reloadData();
      router.refresh();
      onAssigned?.(updatedCat.staffCount);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyUserId(null);
    }
  };

  // Reassign a staff member to another category or remove category
  const handleReassign = async (userId: string, targetCatId: string, targetCatName: string) => {
    if (targetCatId === category.id) return;

    setBusyUserId(userId);
    setError(null);
    setNotice(null);

    try {
      await reassignStaffCategory(userId, targetCatId ? targetCatId : null);
      setNotice(
        targetCatId
          ? `Reassigned staff member to ${targetCatName}.`
          : "Removed staff member from category.",
      );
      await reloadData();
      router.refresh();
      onAssigned?.(Math.max(0, assignedStaff.length - 1));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyUserId(null);
    }
  };

  const otherCategories = allCategories.filter((c) => c.id !== category.id);

  return (
    <>
      {/* Header */}
      <div className="flex shrink-0 items-start justify-between border-b border-line px-6 py-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 id="assign-cat-staff-modal-title" className="text-[1.0625rem] font-semibold text-ink">
              Staff — {category.name}
            </h2>
            {category.key && (
              <span className="rounded bg-canvas-alt px-1.5 py-0.5 font-mono text-[0.6875rem] font-semibold text-ink-soft ring-1 ring-inset ring-line">
                {category.key}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-[0.8125rem] text-ink-soft">
            Manage staff members and clinicians categorized under this practice group.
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
              : "border-transparent text-ink-soft hover:border-line hover:text-ink"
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
              : "border-transparent text-ink-soft hover:border-line hover:text-ink"
          }`}
        >
          Assign new staff ({candidateStaff.length} available)
        </button>
      </div>

      {/* Notices */}
      {notice && (
        <div className="border-b border-success-200 bg-success-50 px-6 py-2.5 text-xs font-medium text-success-800">
          {notice}
        </div>
      )}
      {error && (
        <div className="border-b border-danger-200 bg-danger-50 px-6 py-2.5 text-xs text-danger-700">
          {error}
        </div>
      )}

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto px-6 py-4">
        {loading ? (
          <div className="py-12 text-center text-xs text-ink-faint">
            Loading staff directory...
          </div>
        ) : activeTab === "assigned" ? (
          <div>
            {assignedStaff.length === 0 ? (
              <div className="rounded-xl border border-dashed border-line p-8 text-center">
                <p className="text-sm font-medium text-ink">No staff members in this category yet</p>
                <p className="mt-1 text-xs text-ink-soft">
                  Assign practitioners or staff members from the &ldquo;Assign new staff&rdquo; tab.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab("assign")}
                  className={`mt-4 ${buttonClasses("secondary", "sm")}`}
                >
                  Find staff to assign
                </button>
              </div>
            ) : (
              <div className="divide-y divide-line rounded-lg border border-line bg-canvas">
                {assignedStaff.map((staff) => (
                  <div
                    key={staff.id}
                    className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-ink">
                          {staff.displayName || `${staff.firstName} ${staff.lastName}`}
                        </span>
                        {staff.staffNumber && (
                          <span className="rounded bg-canvas-alt px-1.5 py-0.2 text-[0.6875rem] font-mono text-ink-soft">
                            #{staff.staffNumber}
                          </span>
                        )}
                        <Badge tone={staff.status === "Active" ? "success" : "neutral"}>
                          {staff.status}
                        </Badge>
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[0.75rem] text-ink-soft">
                        <span>{staff.email}</span>
                        {staff.department && (
                          <span>Dept: {staff.department.name}</span>
                        )}
                        {staff.speciality && (
                          <span>Speciality: {staff.speciality}</span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        aria-label="Reassign category"
                        disabled={busyUserId === staff.id}
                        defaultValue={category.id}
                        onChange={(e) => {
                          const val = e.target.value;
                          const target = otherCategories.find((c) => c.id === val);
                          handleReassign(staff.id, val, target?.name ?? "");
                        }}
                        className="rounded-md border border-line bg-canvas px-2 py-1 text-xs text-ink outline-none transition-colors hover:border-ink-faint focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                      >
                        <option value={category.id}>In {category.name}</option>
                        {otherCategories.map((c) => (
                          <option key={c.id} value={c.id}>
                            Move to {c.name}
                          </option>
                        ))}
                        <option value="">Remove from category</option>
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {/* Search and Batch Actions Bar */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <input
                type="text"
                placeholder="Search staff by name, email, department..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full max-w-sm rounded-lg border border-line bg-canvas px-3 py-1.5 text-xs text-ink placeholder:text-ink-faint focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/10"
              />

              <div className="flex items-center gap-2">
                {filteredCandidates.length > 0 && (
                  <button
                    type="button"
                    onClick={selectAllFiltered}
                    className="text-xs text-brand-700 hover:text-brand-900"
                  >
                    {filteredCandidates.every((c) => selectedUserIds.includes(c.id))
                      ? "Deselect all"
                      : "Select all"}
                  </button>
                )}
                {selectedUserIds.length > 0 && (
                  <button
                    type="button"
                    onClick={handleBatchAssign}
                    disabled={submittingBatch}
                    className={buttonClasses("primary", "sm")}
                  >
                    {submittingBatch
                      ? "Assigning..."
                      : `Assign selected (${selectedUserIds.length})`}
                  </button>
                )}
              </div>
            </div>

            {filteredCandidates.length === 0 ? (
              <div className="rounded-xl border border-dashed border-line p-8 text-center text-xs text-ink-soft">
                {search.trim()
                  ? `No available staff match "${search.trim()}".`
                  : "All facility staff are already in this category."}
              </div>
            ) : (
              <div className="max-h-[50dvh] divide-y divide-line overflow-y-auto rounded-lg border border-line bg-canvas">
                {filteredCandidates.map((staff) => {
                  const isSelected = selectedUserIds.includes(staff.id);
                  const isBusy = busyUserId === staff.id;

                  return (
                    <div
                      key={staff.id}
                      className={`flex flex-col gap-2 p-3 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                        isSelected ? "bg-brand-50/40" : "hover:bg-canvas-alt/50"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectUser(staff.id)}
                          aria-label={`Select ${staff.displayName}`}
                          className="mt-0.5 size-4 rounded border-line text-brand-600 focus:ring-brand-500/20"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-ink">
                              {staff.displayName || `${staff.firstName} ${staff.lastName}`}
                            </span>
                            {staff.staffNumber && (
                              <span className="rounded bg-canvas-alt px-1.5 py-0.2 text-[0.6875rem] font-mono text-ink-soft">
                                #{staff.staffNumber}
                              </span>
                            )}
                            <Badge tone={staff.status === "Active" ? "success" : "neutral"}>
                              {staff.status}
                            </Badge>
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[0.75rem] text-ink-soft">
                            <span>{staff.email}</span>
                            {staff.department && <span>Dept: {staff.department.name}</span>}
                            {staff.category && (
                              <span className="rounded bg-canvas-alt px-1 text-[0.6875rem] text-ink-faint">
                                Current: {staff.category.name}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={isBusy || submittingBatch}
                        onClick={() =>
                          handleAssignSingle(
                            staff.id,
                            staff.displayName || `${staff.firstName} ${staff.lastName}`,
                          )
                        }
                        className={buttonClasses("secondary", "sm")}
                      >
                        {isBusy ? "Assigning..." : "Assign"}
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
      <div className="flex shrink-0 items-center justify-between border-t border-line bg-canvas-alt/40 px-6 py-4">
        <div className="text-xs text-ink-soft">
          {assignedStaff.length} staff {assignedStaff.length === 1 ? "member" : "members"} in{" "}
          {category.name}
        </div>
        <button
          type="button"
          onClick={onClose}
          className={buttonClasses("primary", "sm")}
        >
          Done
        </button>
      </div>
    </>
  );
}

export function AssignCategoryStaffModal({
  open,
  category,
  allCategories = [],
  onClose,
  onAssigned,
}: {
  open: boolean;
  category: UserCategoryRecord | null;
  allCategories?: UserCategoryRecord[];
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
      aria-labelledby="assign-cat-staff-modal-title"
      className="m-auto max-h-[90dvh] w-full max-w-2xl overflow-hidden rounded-2xl bg-canvas shadow-xl backdrop:bg-ink/40 backdrop:backdrop-blur-[2px] open:flex open:flex-col"
    >
      {open && category && (
        <AssignCategoryStaffForm
          key={category.id}
          category={category}
          allCategories={allCategories}
          onClose={onClose}
          onAssigned={onAssigned}
        />
      )}
    </dialog>
  );
}

export function AssignCategoryStaffButton({
  category,
  allCategories = [],
  className,
  label = "Assign staff",
}: {
  category: UserCategoryRecord;
  allCategories?: UserCategoryRecord[];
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
        <AssignCategoryStaffModal
          open={open}
          category={category}
          allCategories={allCategories}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
