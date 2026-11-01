"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Close } from "@/components/ui/icons";
import {
  CORE_SYSTEM_FEE_KEYS,
  CORE_SYSTEM_FEE_METADATA,
  type CoreSystemFeeKey,
  type FeeAssignmentsWire,
  type UpdateFeeAssignmentsPayload,
  apiUpdateFeeAssignments,
} from "@/lib/fees";
import type { FeeItemWire } from "@/lib/dashboard-data";
import { formatMoney } from "@/lib/format";
import { ApiError } from "@/lib/api-problem";

interface AssignCoreFeesModalProps {
  open: boolean;
  activeItems: FeeItemWire[];
  assignments: FeeAssignmentsWire;
  initialTargetKey?: CoreSystemFeeKey | null;
  onClose: () => void;
  onSuccess: (updated: FeeAssignmentsWire) => void;
}

export function AssignCoreFeesModal({
  open,
  activeItems,
  assignments,
  initialTargetKey = null,
  onClose,
  onSuccess,
}: AssignCoreFeesModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Map of coreKey -> selected feeItemId (or null)
  const [selectedMap, setSelectedMap] = useState<Record<CoreSystemFeeKey, string | null>>({
    registrationFee: null,
    consultationGopdFee: null,
    consultationSpecialistFee: null,
    emergencyTriageFee: null,
    inpatientAdmissionFee: null,
    dailyBedChargeFee: null,
    cardRenewalFee: null,
  });

  useEffect(() => {
    if (open) {
      setSelectedMap({
        registrationFee: assignments.assignments.registrationFee ?? null,
        consultationGopdFee: assignments.assignments.consultationGopdFee ?? null,
        consultationSpecialistFee: assignments.assignments.consultationSpecialistFee ?? null,
        emergencyTriageFee: assignments.assignments.emergencyTriageFee ?? null,
        inpatientAdmissionFee: assignments.assignments.inpatientAdmissionFee ?? null,
        dailyBedChargeFee: assignments.assignments.dailyBedChargeFee ?? null,
        cardRenewalFee: assignments.assignments.cardRenewalFee ?? null,
      });
      setError("");
      dialogRef.current?.showModal();
    } else {
      dialogRef.current?.close();
    }
  }, [open, assignments]);

  function handleChange(key: CoreSystemFeeKey, value: string) {
    setSelectedMap((prev) => ({
      ...prev,
      [key]: value === "" ? null : value,
    }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      const payload: UpdateFeeAssignmentsPayload = {
        registrationFeeId: selectedMap.registrationFee,
        consultationGopdFeeId: selectedMap.consultationGopdFee,
        consultationSpecialistFeeId: selectedMap.consultationSpecialistFee,
        emergencyTriageFeeId: selectedMap.emergencyTriageFee,
        inpatientAdmissionFeeId: selectedMap.inpatientAdmissionFee,
        dailyBedChargeFeeId: selectedMap.dailyBedChargeFee,
        cardRenewalFeeId: selectedMap.cardRenewalFee,
      };

      const updated = await apiUpdateFeeAssignments(payload);
      onSuccess(updated);
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to update core fee assignments.");
      }
    } finally {
      setBusy(false);
    }
  }

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current && !busy) onClose();
      }}
      className="fixed inset-0 m-auto max-h-[92dvh] w-[calc(100%-2rem)] max-w-3xl overflow-hidden rounded-2xl bg-canvas p-0 shadow-2xl ring-1 ring-line backdrop:bg-ink/40 open:flex open:flex-col"
    >
      <div className="flex items-center justify-between border-b border-line px-6 py-4">
        <div>
          <h2 className="text-lg font-semibold text-ink">
            Configure Core System Fee Assignments
          </h2>
          <p className="mt-0.5 text-xs text-ink-faint">
            Map specific billable catalogue items to automatic hospital workflow triggers.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          className="rounded-lg p-1.5 text-ink-faint hover:bg-canvas-alt hover:text-ink disabled:opacity-50"
          aria-label="Close dialog"
        >
          <Close className="size-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-y-auto p-6 space-y-5">
        {error && (
          <div className="rounded-lg border border-danger-200 bg-danger-50 px-4 py-3 text-xs text-danger-800">
            {error}
          </div>
        )}

        <div className="space-y-4 divide-y divide-line">
          {CORE_SYSTEM_FEE_KEYS.map((key) => {
            const meta = CORE_SYSTEM_FEE_METADATA[key];
            const currentFeeId = selectedMap[key];
            const selectedItem = activeItems.find((item) => item.id === currentFeeId);
            const isHighlight = initialTargetKey === key;

            return (
              <div
                key={key}
                className={`pt-4 first:pt-0 rounded-xl transition-colors ${
                  isHighlight ? "bg-brand-50/50 p-3 ring-1 ring-brand-300" : ""
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="sm:max-w-xs md:max-w-sm">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-ink">
                        {meta.label}
                      </span>
                      <span className="rounded bg-canvas-alt px-1.5 py-0.5 text-[0.6875rem] font-medium text-ink-soft">
                        {meta.tag}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-ink-faint leading-relaxed">
                      {meta.description}
                    </p>
                  </div>

                  <div className="flex-1 max-w-md">
                    <select
                      value={currentFeeId ?? ""}
                      onChange={(e) => handleChange(key, e.target.value)}
                      className={fieldClass}
                    >
                      <option value="">(Not Configured / No Auto-Charge)</option>
                      {activeItems.map((item) => (
                        <option key={item.id} value={item.id}>
                          [{item.code}] {item.name} — {formatMoney(item.unitPrice)} ({item.category})
                        </option>
                      ))}
                    </select>

                    {selectedItem ? (
                      <div className="mt-1.5 flex items-center justify-between text-[0.75rem] text-ink-soft">
                        <span>
                          Category: <strong className="font-medium text-ink">{selectedItem.category}</strong>
                          {selectedItem.groupName ? ` • ${selectedItem.groupName}` : ""}
                        </span>
                        <span className="font-semibold text-brand-700">
                          {formatMoney(selectedItem.unitPrice)}
                        </span>
                      </div>
                    ) : (
                      <p className="mt-1 text-[0.75rem] text-warn-700">
                        No payable assigned. System operations will proceed without auto-raising a bill line.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex items-center justify-end gap-3 border-t border-line pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className={buttonClasses("secondary", "sm")}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className={buttonClasses("primary", "sm")}
          >
            {busy ? "Saving Assignments…" : "Save Core Fee Assignments"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

const fieldClass =
  "block min-h-9 w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-xs text-ink placeholder:text-ink-faint focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500";
