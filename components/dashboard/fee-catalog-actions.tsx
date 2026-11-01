"use client";

import { useRouter } from "next/navigation";
import { useState, useMemo } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Plus, Search } from "@/components/ui/icons";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/panel";
import type { FeeItemWire } from "@/lib/dashboard-data";
import {
  CORE_SYSTEM_FEE_METADATA,
  FEE_CATEGORIES,
  type CoreSystemFeeKey,
  type FeeAssignmentsWire,
  type FeeCategory,
  apiDeleteFeeItem,
  apiUpdateFeeItem,
} from "@/lib/fees";
import { formatMoney } from "@/lib/format";
import { FeeItemModal } from "./fee-item-modal";
import { AssignCoreFeesModal } from "./assign-core-fees-modal";
import { CoreFeeAssignmentsGrid } from "./core-fee-assignments-grid";
import { ApiError } from "@/lib/api-problem";

export function FeeCatalogActions({
  items,
  assignments = {
    assignments: {
      registrationFee: null,
      consultationGopdFee: null,
      consultationSpecialistFee: null,
      emergencyTriageFee: null,
      inpatientAdmissionFee: null,
      dailyBedChargeFee: null,
      cardRenewalFee: null,
    },
    resolvedFees: {
      registrationFee: null,
      consultationGopdFee: null,
      consultationSpecialistFee: null,
      emergencyTriageFee: null,
      inpatientAdmissionFee: null,
      dailyBedChargeFee: null,
      cardRenewalFee: null,
    },
  },
  canWrite,
}: {
  items: FeeItemWire[];
  assignments?: FeeAssignmentsWire;
  canWrite: boolean;
}) {
  const router = useRouter();

  // Notifications
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [onlyActive, setOnlyActive] = useState(false);
  const [onlyCoreAssigned, setOnlyCoreAssigned] = useState(false);

  // Modals state
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<FeeItemWire | null>(null);
  const [defaultCoreKeyForCreate, setDefaultCoreKeyForCreate] = useState<CoreSystemFeeKey | null>(null);

  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [targetCoreKeyForAssign, setTargetCoreKeyForAssign] = useState<CoreSystemFeeKey | null>(null);

  // Filtered Fee Items
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      // Category filter
      if (selectedCategory !== "All" && item.category !== selectedCategory) {
        return false;
      }
      // Active filter
      if (onlyActive && !item.active) {
        return false;
      }
      // Core Assigned filter
      if (onlyCoreAssigned && (!item.assignedTo || item.assignedTo.length === 0)) {
        return false;
      }
      // Search filter (code, name, groupName)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesCode = item.code.toLowerCase().includes(q);
        const matchesName = item.name.toLowerCase().includes(q);
        const matchesGroup = item.groupName ? item.groupName.toLowerCase().includes(q) : false;
        if (!matchesCode && !matchesName && !matchesGroup) {
          return false;
        }
      }
      return true;
    });
  }, [items, selectedCategory, onlyActive, onlyCoreAssigned, searchQuery]);

  // Quick toggle active status
  async function toggleActive(item: FeeItemWire) {
    if (!canWrite) return;
    setBusyId(item.id);
    setError("");
    setNotice("");
    try {
      await apiUpdateFeeItem(item.id, { active: !item.active });
      setNotice(`Fee item "${item.name}" ${!item.active ? "activated" : "deactivated"}.`);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to update fee status.");
    } finally {
      setBusyId(null);
    }
  }

  // Delete fee item
  async function handleDelete(item: FeeItemWire) {
    if (!canWrite) return;
    if (!confirm(`Are you sure you want to remove payable "${item.name}" (${item.code})?`)) {
      return;
    }
    setBusyId(item.id);
    setError("");
    setNotice("");
    try {
      await apiDeleteFeeItem(item.id);
      setNotice(`Fee item "${item.name}" removed from catalogue.`);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to remove fee item.");
    } finally {
      setBusyId(null);
    }
  }

  // Active items for assignment modal
  const activeItems = useMemo(() => items.filter((i) => i.active), [items]);

  return (
    <div className="space-y-8">
      {/* Alerts */}
      {(notice || error) && (
        <div aria-live="polite" className="space-y-2">
          {notice && (
            <div className="flex items-center justify-between rounded-xl border border-success-200 bg-success-50 px-4 py-3 text-sm text-success-800">
              <p>{notice}</p>
              <button
                type="button"
                onClick={() => setNotice("")}
                className="text-success-700 hover:text-success-900 font-bold ml-4"
              >
                ✕
              </button>
            </div>
          )}
          {error && (
            <div
              role="alert"
              className="flex items-center justify-between rounded-xl border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-800"
            >
              <p>{error}</p>
              <button
                type="button"
                onClick={() => setError("")}
                className="text-danger-700 hover:text-danger-900 font-bold ml-4"
              >
                ✕
              </button>
            </div>
          )}
        </div>
      )}

      {/* SECTION 1: Core System Fee Triggers */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-ink">
              Core System Fee Assignments
            </h2>
            <p className="mt-0.5 text-xs text-ink-faint">
              Payables assigned here are automatically raised into patient bill lines during core hospital events.
            </p>
          </div>
          {canWrite && (
            <button
              type="button"
              onClick={() => {
                setTargetCoreKeyForAssign(null);
                setAssignModalOpen(true);
              }}
              className={buttonClasses("secondary", "sm")}
            >
              Configure Core Mappings
            </button>
          )}
        </div>

        <CoreFeeAssignmentsGrid
          assignments={assignments}
          canWrite={canWrite}
          onSelectForAssignment={(key) => {
            setTargetCoreKeyForAssign(key);
            setAssignModalOpen(true);
          }}
          onCreateForCore={(key) => {
            setDefaultCoreKeyForCreate(key);
            setEditingItem(null);
            setItemModalOpen(true);
          }}
        />
      </section>

      {/* SECTION 2: Master Fee Catalogue (All Payables) */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-ink">
              Hospital Master Tariff & Payables
            </h2>
            <p className="mt-0.5 text-xs text-ink-faint">
              Complete list of all billable services, clinical procedures, consultations, and department charges.
            </p>
          </div>
          {canWrite && (
            <button
              type="button"
              onClick={() => {
                setEditingItem(null);
                setDefaultCoreKeyForCreate(null);
                setItemModalOpen(true);
              }}
              className={buttonClasses("primary", "sm")}
            >
              <Plus className="size-4" />
              Add Payable Item
            </button>
          )}
        </div>

        {/* Toolbar: Search & Filters */}
        <div className="flex flex-col gap-3 rounded-xl border border-line bg-canvas p-4 sm:flex-row sm:items-center sm:justify-between">
          {/* Search Box */}
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint" />
            <input
              type="search"
              placeholder="Search code, name, department…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-line-input bg-canvas py-2 pl-9 pr-3 text-xs text-ink placeholder:text-ink-faint focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setOnlyCoreAssigned(!onlyCoreAssigned)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                onlyCoreAssigned
                  ? "bg-brand-600 text-canvas"
                  : "bg-canvas-alt text-ink-soft hover:bg-line/40 hover:text-ink"
              }`}
            >
              ★ Core Assigned Only
            </button>
            <button
              type="button"
              onClick={() => setOnlyActive(!onlyActive)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                onlyActive
                  ? "bg-brand-600 text-canvas"
                  : "bg-canvas-alt text-ink-soft hover:bg-line/40 hover:text-ink"
              }`}
            >
              Active Only
            </button>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex overflow-x-auto border-b border-line gap-2 pb-1 text-xs scrollbar-none">
          <button
            type="button"
            onClick={() => setSelectedCategory("All")}
            className={`whitespace-nowrap rounded-lg px-3 py-1.5 font-medium transition-colors ${
              selectedCategory === "All"
                ? "bg-brand-50 text-brand-800 ring-1 ring-inset ring-brand-300"
                : "text-ink-soft hover:bg-canvas-alt hover:text-ink"
            }`}
          >
            All Categories ({items.length})
          </button>
          {FEE_CATEGORIES.map((cat) => {
            const count = items.filter((i) => i.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 font-medium transition-colors ${
                  selectedCategory === cat
                    ? "bg-brand-50 text-brand-800 ring-1 ring-inset ring-brand-300"
                    : "text-ink-soft hover:bg-canvas-alt hover:text-ink"
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>

        {/* Payables Data Table */}
        <div className="overflow-hidden rounded-xl border border-line bg-canvas">
          {filteredItems.length === 0 ? (
            <EmptyState
              title="No payable items found"
              description={
                searchQuery || selectedCategory !== "All" || onlyActive || onlyCoreAssigned
                  ? "Try adjusting your search criteria or category filter."
                  : "Add payable items to create your shared facility tariff price list."
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[56rem] border-collapse text-left text-[0.8125rem]">
                <thead>
                  <tr className="border-b border-line bg-canvas-alt/50">
                    <th className="px-4 py-3 font-semibold text-ink-soft">Code</th>
                    <th className="px-4 py-3 font-semibold text-ink-soft">Service / Payable Name</th>
                    <th className="px-4 py-3 font-semibold text-ink-soft">Category</th>
                    <th className="px-4 py-3 font-semibold text-ink-soft">Department / Group</th>
                    <th className="px-4 py-3 font-semibold text-ink-soft">Core Role</th>
                    <th className="px-4 py-3 font-semibold text-ink-soft text-right">Unit Price</th>
                    <th className="px-4 py-3 font-semibold text-ink-soft text-center">Status</th>
                    {canWrite && <th className="px-4 py-3 font-semibold text-ink-soft text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filteredItems.map((item) => {
                    const assignedKeys = item.assignedTo ?? [];
                    const isBusy = busyId === item.id;

                    return (
                      <tr key={item.id} className="hover:bg-canvas-alt/50 transition-colors">
                        <td className="px-4 py-3 font-mono text-xs font-semibold text-ink-soft">
                          {item.code}
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-semibold text-ink">{item.name}</span>
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={item.category} />
                        </td>
                        <td className="px-4 py-3 text-ink-soft">
                          {item.groupName ?? "—"}
                        </td>
                        <td className="px-4 py-3">
                          {assignedKeys.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {assignedKeys.map((k) => (
                                <span
                                  key={k}
                                  className="inline-flex items-center gap-1 rounded bg-brand-50 px-2 py-0.5 text-[0.6875rem] font-medium text-brand-700 ring-1 ring-inset ring-brand-200"
                                >
                                  ★ {CORE_SYSTEM_FEE_METADATA[k as CoreSystemFeeKey]?.tag ?? k}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs text-ink-faint">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-bold tabular-nums text-ink">
                          {formatMoney(item.unitPrice)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {item.active ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-success-50 px-2 py-0.5 text-[0.6875rem] font-medium text-success-700 ring-1 ring-inset ring-success-200">
                              <span className="size-1.5 rounded-full bg-success-500" />
                              Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-canvas-alt px-2 py-0.5 text-[0.6875rem] font-medium text-ink-soft ring-1 ring-inset ring-line">
                              Inactive
                            </span>
                          )}
                        </td>
                        {canWrite && (
                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  setEditingItem(item);
                                  setDefaultCoreKeyForCreate(null);
                                  setItemModalOpen(true);
                                }}
                                className="rounded-lg px-2.5 py-1 text-xs font-medium text-brand-700 hover:bg-brand-50 hover:text-brand-900 transition-colors"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => toggleActive(item)}
                                className="rounded-lg px-2.5 py-1 text-xs font-medium text-ink-soft hover:bg-canvas-alt hover:text-ink transition-colors"
                              >
                                {item.active ? "Deactivate" : "Activate"}
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleDelete(item)}
                                className="rounded-lg px-2 py-1 text-xs font-medium text-danger-700 hover:bg-danger-50 transition-colors"
                                title="Delete fee item"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Modals */}
      <FeeItemModal
        open={itemModalOpen}
        item={editingItem}
        defaultCoreKey={defaultCoreKeyForCreate}
        onClose={() => {
          setItemModalOpen(false);
          setEditingItem(null);
          setDefaultCoreKeyForCreate(null);
        }}
        onSuccess={(saved) => {
          setNotice(`Payable "${saved.name}" (${saved.code}) saved successfully.`);
          router.refresh();
        }}
      />

      <AssignCoreFeesModal
        open={assignModalOpen}
        activeItems={activeItems}
        assignments={assignments}
        initialTargetKey={targetCoreKeyForAssign}
        onClose={() => {
          setAssignModalOpen(false);
          setTargetCoreKeyForAssign(null);
        }}
        onSuccess={() => {
          setNotice("Core system fee assignments updated successfully.");
          router.refresh();
        }}
      />
    </div>
  );
}
