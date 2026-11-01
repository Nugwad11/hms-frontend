"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Close } from "@/components/ui/icons";
import {
  CORE_SYSTEM_FEE_KEYS,
  CORE_SYSTEM_FEE_METADATA,
  FEE_CATEGORIES,
  type CoreSystemFeeKey,
  type FeeCategory,
  apiCreateFeeItem,
  apiUpdateFeeItem,
} from "@/lib/fees";
import type { FeeItemWire } from "@/lib/dashboard-data";
import { ApiError } from "@/lib/api-problem";

interface FeeItemModalProps {
  open: boolean;
  item: FeeItemWire | null; // null for Create mode, object for Edit mode
  defaultCoreKey?: CoreSystemFeeKey | null;
  onClose: () => void;
  onSuccess: (saved: FeeItemWire) => void;
}

const COMMON_DEPARTMENTS = [
  "Records & HIM",
  "General Outpatient (GOPD)",
  "Specialist Clinics",
  "Accident & Emergency",
  "Inpatient Care",
  "Wards & Nursing",
  "Pathology & Laboratory",
  "Radiology & Imaging",
  "Pharmacy",
  "Surgical Services",
  "Maternity & Antenatal",
  "Physiotherapy",
];

export function FeeItemModal({
  open,
  item,
  defaultCoreKey = null,
  onClose,
  onSuccess,
}: FeeItemModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const isEdit = Boolean(item);

  // Form states
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState<FeeCategory>("Misc");
  const [groupName, setGroupName] = useState("");
  const [unitPrice, setUnitPrice] = useState<string>("");
  const [active, setActive] = useState(true);
  const [assignedCoreKey, setAssignedCoreKey] = useState<string>(
    defaultCoreKey ?? "",
  );

  useEffect(() => {
    if (open) {
      if (item) {
        setCode(item.code);
        setName(item.name);
        setCategory(item.category);
        setGroupName(item.groupName ?? "");
        setUnitPrice(String(item.unitPrice));
        setActive(item.active);
        setAssignedCoreKey(item.assignedTo?.[0] ?? "");
      } else {
        setCode("");
        setName("");
        setCategory(defaultCoreKey ? CORE_SYSTEM_FEE_METADATA[defaultCoreKey].defaultCategory : "Misc");
        setGroupName(defaultCoreKey ? CORE_SYSTEM_FEE_METADATA[defaultCoreKey].defaultGroup : "");
        setUnitPrice("");
        setActive(true);
        setAssignedCoreKey(defaultCoreKey ?? "");
      }
      setError("");
      dialogRef.current?.showModal();
    } else {
      dialogRef.current?.close();
    }
  }, [open, item, defaultCoreKey]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);

    const priceNum = parseFloat(unitPrice);
    if (Number.isNaN(priceNum) || priceNum < 0) {
      setError("Please enter a valid unit price.");
      setBusy(false);
      return;
    }

    try {
      if (isEdit && item) {
        const updated = await apiUpdateFeeItem(item.id, {
          code: code.trim(),
          name: name.trim(),
          category,
          groupName: groupName.trim() || null,
          unitPrice: priceNum,
          active,
          assignedCoreKey: (assignedCoreKey as CoreSystemFeeKey) || null,
        });
        onSuccess(updated);
      } else {
        const created = await apiCreateFeeItem({
          code: code.trim(),
          name: name.trim(),
          category,
          groupName: groupName.trim() || null,
          unitPrice: priceNum,
          active,
          assignedCoreKey: (assignedCoreKey as CoreSystemFeeKey) || null,
        });
        onSuccess(created);
      }
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("An error occurred while saving fee item.");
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
      className="fixed inset-0 m-auto max-h-[92dvh] w-[calc(100%-2rem)] max-w-xl overflow-hidden rounded-2xl bg-canvas p-0 shadow-2xl ring-1 ring-line backdrop:bg-ink/40 open:flex open:flex-col"
    >
      <div className="flex items-center justify-between border-b border-line px-6 py-4">
        <div>
          <h2 className="text-lg font-semibold text-ink">
            {isEdit ? "Edit Payable Item" : "Add New Payable Item"}
          </h2>
          <p className="mt-0.5 text-xs text-ink-faint">
            {isEdit
              ? "Update payable details, department pricing, and core system assignment."
              : "Register a new payable service or tariff item in the hospital catalogue."}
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

      <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-y-auto p-6 space-y-4">
        {error && (
          <div className="rounded-lg border border-danger-200 bg-danger-50 px-4 py-3 text-xs text-danger-800">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1 text-xs font-medium text-ink-soft">
            Payable Code *
            <input
              type="text"
              required
              maxLength={32}
              placeholder="e.g. REG-001, GOPD-01"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className={fieldClass}
            />
          </label>

          <label className="space-y-1 text-xs font-medium text-ink-soft">
            Service Category *
            <select
              required
              value={category}
              onChange={(e) => setCategory(e.target.value as FeeCategory)}
              className={fieldClass}
            >
              {FEE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="space-y-1 text-xs font-medium text-ink-soft">
          Payable / Service Name *
          <input
            type="text"
            required
            maxLength={160}
            placeholder="e.g. Standard Patient Registration & File Creation"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={fieldClass}
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1 text-xs font-medium text-ink-soft">
            Clinic / Department Group
            <input
              type="text"
              list="dept-suggestions"
              maxLength={80}
              placeholder="e.g. Records & HIM, GOPD"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              className={fieldClass}
            />
            <datalist id="dept-suggestions">
              {COMMON_DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept} />
              ))}
            </datalist>
          </label>

          <label className="space-y-1 text-xs font-medium text-ink-soft">
            Unit Price (₦) *
            <input
              type="number"
              min="0"
              max="1000000000"
              step="0.01"
              required
              placeholder="0.00"
              value={unitPrice}
              onChange={(e) => setUnitPrice(e.target.value)}
              className={fieldClass}
            />
          </label>
        </div>

        <div className="rounded-xl border border-line-input bg-canvas-alt/50 p-4 space-y-2">
          <label className="block text-xs font-semibold text-ink">
            Core System Assignment (Optional)
          </label>
          <p className="text-[0.75rem] text-ink-faint">
            Assigning this payable to a core system trigger allows the hospital system to
            automatically raise this charge during patient registration, consultation appointments,
            ward admissions, or emergency arrivals.
          </p>
          <select
            value={assignedCoreKey}
            onChange={(e) => setAssignedCoreKey(e.target.value)}
            className={fieldClass}
          >
            <option value="">(None — general payable item)</option>
            {CORE_SYSTEM_FEE_KEYS.map((key) => {
              const meta = CORE_SYSTEM_FEE_METADATA[key];
              return (
                <option key={key} value={key}>
                  {meta.label} — {meta.tag}
                </option>
              );
            })}
          </select>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <input
            id="fee-active-toggle"
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            className="size-4 rounded border-line-input text-brand-600 focus:ring-brand-500"
          />
          <label htmlFor="fee-active-toggle" className="text-xs font-medium text-ink">
            Active for billing across departments
          </label>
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
            {busy ? "Saving…" : isEdit ? "Save Changes" : "Create Payable"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

const fieldClass =
  "block min-h-9 w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500";
