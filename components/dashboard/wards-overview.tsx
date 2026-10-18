"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState, Panel, PanelHeader } from "@/components/ui/panel";
import { AddWardButton, WardModal } from "@/components/dashboard/ward-modal";
import { deleteWard, type DetailedWard } from "@/lib/wards";

export function WardsOverview({ initialWards }: { initialWards: DetailedWard[] }) {
  const router = useRouter();
  const [wards, setWards] = useState<DetailedWard[]>(initialWards);
  const [search, setSearch] = useState("");
  const [selectedDept, setSelectedDept] = useState<string>("all");

  const [editingWard, setEditingWard] = useState<DetailedWard | null>(null);
  const [isDeletingId, setIsDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Derive unique departments attached to wards
  const departments = Array.from(
    new Set(
      initialWards
        .map((w) => w.departmentName)
        .filter((d): d is string => Boolean(d)),
    ),
  );

  const filteredWards = wards.filter((w) => {
    const matchesSearch =
      w.name.toLowerCase().includes(search.toLowerCase()) ||
      w.code.toLowerCase().includes(search.toLowerCase()) ||
      (w.departmentName && w.departmentName.toLowerCase().includes(search.toLowerCase()));

    const matchesDept =
      selectedDept === "all" ||
      (selectedDept === "none" ? !w.departmentName : w.departmentName === selectedDept);

    return matchesSearch && matchesDept;
  });

  const handleDeleteWard = async (ward: DetailedWard) => {
    if (ward.bedCount > 0) {
      alert(`Cannot delete ward "${ward.name}" because it still has ${ward.bedCount} bed(s) configured. Please remove the beds first.`);
      return;
    }

    if (!confirm(`Are you sure you want to delete ward "${ward.name}" (${ward.code})?`)) {
      return;
    }

    setIsDeletingId(ward.id);
    setDeleteError(null);

    try {
      await deleteWard(ward.id);
      setWards((prev) => prev.filter((w) => w.id !== ward.id));
      router.refresh();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Failed to delete ward.");
    } finally {
      setIsDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search and Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-[14rem] max-w-sm flex-1">
            <input
              type="text"
              placeholder="Search wards by name, code or department..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-line-input bg-canvas px-3.5 py-2 pl-9 text-[0.875rem] text-ink placeholder:text-ink-faint focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
            />
            <svg
              className="pointer-events-none absolute left-3 top-2.5 size-4 text-ink-faint"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM2 9a7 7 0 1 1 12.452 4.391l3.328 3.329a.75.75 0 1 1-1.06 1.06l-3.329-3.328A7 7 0 0 1 2 9Z"
                clipRule="evenodd"
              />
            </svg>
          </div>

          {departments.length > 0 && (
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="rounded-lg border border-line-input bg-canvas px-3 py-2 text-[0.875rem] text-ink focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
            >
              <option value="all">All departments</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
              <option value="none">Unassigned department</option>
            </select>
          )}
        </div>

        <div className="flex items-center gap-2">
          <AddWardButton
            onSuccess={(newWard: DetailedWard) => {
              setWards((prev) => [newWard, ...prev]);
            }}
          />
        </div>
      </div>

      {deleteError && (
        <div className="rounded-xl border border-danger-200 bg-danger-50 p-4 text-[0.875rem] text-danger-700">
          {deleteError}
        </div>
      )}

      {/* Ward Cards Grid */}
      {filteredWards.length === 0 ? (
        <Panel>
          <PanelHeader title="Facility Wards" />
          <EmptyState
            title="No wards found"
            description={
              search || selectedDept !== "all"
                ? "No facility wards matched your search filter criteria."
                : "No wards have been created yet. Create a ward to start configuring beds and managing admissions."
            }
            action={
              <AddWardButton
                onSuccess={(newWard: DetailedWard) => {
                  setWards((prev) => [newWard, ...prev]);
                }}
              />
            }
          />
        </Panel>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredWards.map((ward) => {
            const occupancyPct =
              ward.bedCount > 0 ? Math.round((ward.occupiedCount / ward.bedCount) * 100) : 0;

            return (
              <div
                key={ward.id}
                className="group relative flex flex-col justify-between rounded-2xl border border-line bg-canvas p-5 shadow-sm transition-all duration-200 hover:border-brand-300 hover:shadow-md"
              >
                <div>
                  {/* Badges Bar */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-brand-50 px-2 py-0.5 font-mono text-[0.75rem] font-semibold text-brand-700">
                        {ward.code}
                      </span>
                      {ward.departmentName ? (
                        <span className="rounded-md bg-canvas-alt px-2 py-0.5 text-[0.75rem] font-medium text-ink-soft">
                          {ward.departmentName}
                        </span>
                      ) : (
                        <span className="rounded-md bg-canvas-alt/60 px-2 py-0.5 text-[0.75rem] text-ink-faint">
                          No dept
                        </span>
                      )}
                    </div>

                    <Badge tone={ward.active ? "success" : "neutral"}>
                      {ward.active ? "Active" : "Inactive"}
                    </Badge>
                  </div>

                  {/* Title & Link */}
                  <div className="mt-3.5">
                    <Link
                      href={`/dashboard/wards/${ward.id}`}
                      className="group-hover:text-brand-600 block text-[1.0625rem] font-semibold text-ink transition-colors"
                    >
                      {ward.name}
                    </Link>
                    <p className="mt-0.5 text-[0.8125rem] text-ink-soft">
                      Rate: <span className="font-medium text-ink">₦{ward.dailyCharge.toLocaleString()}</span> / day
                    </p>
                  </div>

                  {/* Bed Stats Pills */}
                  <div className="mt-4 grid grid-cols-4 gap-1.5 text-center">
                    <div className="rounded-lg bg-canvas-alt/70 p-2">
                      <div className="text-[1rem] font-semibold tabular-nums text-ink">
                        {ward.bedCount}
                      </div>
                      <div className="text-[0.6875rem] uppercase tracking-wider text-ink-faint">
                        Beds
                      </div>
                    </div>
                    <div className="rounded-lg bg-emerald-50 p-2 text-emerald-800">
                      <div className="text-[1rem] font-semibold tabular-nums">
                        {ward.availableCount}
                      </div>
                      <div className="text-[0.6875rem] uppercase tracking-wider text-emerald-600">
                        Free
                      </div>
                    </div>
                    <div className="rounded-lg bg-purple-50 p-2 text-purple-800">
                      <div className="text-[1rem] font-semibold tabular-nums">
                        {ward.occupiedCount}
                      </div>
                      <div className="text-[0.6875rem] uppercase tracking-wider text-purple-600">
                        Taken
                      </div>
                    </div>
                    <div className="rounded-lg bg-amber-50 p-2 text-amber-800">
                      <div className="text-[1rem] font-semibold tabular-nums">
                        {ward.cleaningCount}
                      </div>
                      <div className="text-[0.6875rem] uppercase tracking-wider text-amber-600">
                        Clean
                      </div>
                    </div>
                  </div>

                  {/* Occupancy Progress Bar */}
                  <div className="mt-4 space-y-1.5">
                    <div className="flex items-center justify-between text-[0.75rem]">
                      <span className="text-ink-soft">Occupancy</span>
                      <span className="font-medium tabular-nums text-ink">
                        {occupancyPct}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-canvas-alt">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          occupancyPct >= 90
                            ? "bg-danger-500"
                            : occupancyPct >= 70
                            ? "bg-amber-500"
                            : "bg-brand-500"
                        }`}
                        style={{ width: `${occupancyPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Actions Footer */}
                <div className="mt-5 flex items-center justify-between border-t border-line/70 pt-3.5">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingWard(ward)}
                      className="rounded-md px-2 py-1 text-[0.75rem] font-medium text-ink-soft transition-colors hover:bg-canvas-alt hover:text-ink"
                    >
                      Edit
                    </button>
                    {ward.bedCount === 0 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteWard(ward)}
                        disabled={isDeletingId === ward.id}
                        className="rounded-md px-2 py-1 text-[0.75rem] font-medium text-danger-600 transition-colors hover:bg-danger-50 disabled:opacity-50"
                      >
                        {isDeletingId === ward.id ? "Deleting..." : "Delete"}
                      </button>
                    )}
                  </div>

                  <Link
                    href={`/dashboard/wards/${ward.id}`}
                    className={buttonClasses("secondary", "sm")}
                  >
                    View beds ({ward.bedCount}) →
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Ward Modal */}
      {editingWard && (
        <WardModal
          open={Boolean(editingWard)}
          ward={editingWard}
          onClose={() => setEditingWard(null)}
          onSuccess={(updatedWard) => {
            setWards((prev) =>
              prev.map((w) => (w.id === updatedWard.id ? updatedWard : w)),
            );
          }}
        />
      )}
    </div>
  );
}
