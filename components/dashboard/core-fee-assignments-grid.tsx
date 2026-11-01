"use client";

import {
  CORE_SYSTEM_FEE_KEYS,
  CORE_SYSTEM_FEE_METADATA,
  type CoreSystemFeeKey,
  type FeeAssignmentsWire,
} from "@/lib/fees";
import { formatMoney } from "@/lib/format";
import { StatusBadge } from "@/components/ui/badge";

interface CoreFeeAssignmentsGridProps {
  assignments: FeeAssignmentsWire;
  canWrite: boolean;
  onSelectForAssignment: (key: CoreSystemFeeKey) => void;
  onCreateForCore: (key: CoreSystemFeeKey) => void;
}

export function CoreFeeAssignmentsGrid({
  assignments,
  canWrite,
  onSelectForAssignment,
  onCreateForCore,
}: CoreFeeAssignmentsGridProps) {
  const resolved = assignments.resolvedFees ?? {};

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {CORE_SYSTEM_FEE_KEYS.map((key) => {
        const meta = CORE_SYSTEM_FEE_METADATA[key];
        const fee = resolved[key];
        const isAssigned = Boolean(fee);

        return (
          <div
            key={key}
            className={`group relative flex flex-col justify-between rounded-xl border p-4 transition-all duration-150 ${
              isAssigned
                ? "border-line bg-canvas hover:border-brand-400 hover:shadow-sm"
                : "border-dashed border-line-input bg-canvas-alt/40"
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <span className="rounded-md bg-brand-50 px-2 py-0.5 text-[0.6875rem] font-semibold text-brand-700 ring-1 ring-inset ring-brand-200">
                  {meta.tag}
                </span>
                {isAssigned ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-success-50 px-2 py-0.5 text-[0.6875rem] font-medium text-success-700 ring-1 ring-inset ring-success-200">
                    <span className="size-1.5 rounded-full bg-success-500" />
                    Active
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-warn-50 px-2 py-0.5 text-[0.6875rem] font-medium text-warn-700 ring-1 ring-inset ring-warn-200">
                    Not Assigned
                  </span>
                )}
              </div>

              <h3 className="mt-2.5 text-sm font-semibold tracking-tight text-ink line-clamp-1">
                {meta.label}
              </h3>
              <p className="mt-1 text-[0.75rem] leading-normal text-ink-faint line-clamp-2">
                {meta.description}
              </p>

              <div className="mt-3.5 pt-3 border-t border-line">
                {isAssigned && fee ? (
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-ink-soft">
                        {fee.code}
                      </span>
                      <span className="text-base font-bold text-ink tabular-nums">
                        {formatMoney(fee.unitPrice)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-ink line-clamp-1">
                      {fee.name}
                    </p>
                    <div className="mt-1.5 flex items-center gap-1.5 text-[0.6875rem] text-ink-faint">
                      <StatusBadge status={fee.category} />
                      {fee.groupName && (
                        <>
                          <span>•</span>
                          <span className="line-clamp-1">{fee.groupName}</span>
                        </>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="py-2 text-center text-xs text-ink-faint">
                    No tariff assigned to this trigger
                  </div>
                )}
              </div>
            </div>

            {canWrite && (
              <div className="mt-4 flex items-center justify-between gap-2 border-t border-line/60 pt-3 text-xs">
                {isAssigned ? (
                  <button
                    type="button"
                    onClick={() => onSelectForAssignment(key)}
                    className="font-medium text-brand-700 hover:text-brand-900 hover:underline"
                  >
                    Change Assignment
                  </button>
                ) : (
                  <div className="flex w-full items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectForAssignment(key)}
                      className="font-medium text-brand-700 hover:text-brand-900 hover:underline"
                    >
                      Assign from List
                    </button>
                    <button
                      type="button"
                      onClick={() => onCreateForCore(key)}
                      className="rounded bg-canvas-alt px-2 py-1 text-[0.6875rem] font-medium text-ink-soft hover:bg-line/40 hover:text-ink"
                    >
                      + Create New
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
