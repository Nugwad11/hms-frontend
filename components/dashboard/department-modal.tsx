"use client";

import {
  type FormEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api-problem";
import { buttonClasses } from "@/components/ui/button";
import {
  createDepartment,
  updateDepartment,
  type DepartmentRecord,
} from "@/lib/departments";

const ctrl =
  "w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-[0.9375rem] text-ink placeholder:text-ink-faint/80 transition-colors focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10 hover:border-ink-faint disabled:bg-canvas-alt disabled:text-ink-faint";

function Field({
  label,
  htmlFor,
  required,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={htmlFor} className="block text-[0.8125rem] font-medium text-ink">
        {label}
        {required && <span className="ml-0.5 text-danger-600">*</span>}
      </label>
      {children}
      {hint && <p className="text-[0.75rem] text-ink-faint">{hint}</p>}
    </div>
  );
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return `${error.message}${error.requestId ? ` (request ${error.requestId})` : ""}`;
  }
  return error instanceof Error ? error.message : "The request failed. Please try again.";
}

function DepartmentForm({
  department,
  onClose,
  onSuccess,
}: {
  department?: DepartmentRecord | null;
  onClose: () => void;
  onSuccess?: (dept: DepartmentRecord) => void;
}) {
  const router = useRouter();

  const [name, setName] = useState(department?.name ?? "");
  const [code, setCode] = useState(department?.code ?? "");
  const [description, setDescription] = useState(department?.description ?? "");
  const [active, setActive] = useState(department?.active ?? true);
  const [sortOrder, setSortOrder] = useState<number>(department?.sortOrder ?? 0);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEditing = Boolean(department);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Department name is required.");
      return;
    }

    setSubmitting(true);

    const payload = {
      name: trimmedName,
      code: code.trim() ? code.trim().toUpperCase() : null,
      description: description.trim() ? description.trim() : null,
      active,
      sortOrder: Number(sortOrder) || 0,
    };

    try {
      let savedDepartment: DepartmentRecord;
      if (isEditing && department) {
        savedDepartment = await updateDepartment(department.id, payload);
      } else {
        savedDepartment = await createDepartment(payload);
      }

      onClose();
      router.refresh();
      onSuccess?.(savedDepartment);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="flex shrink-0 items-start justify-between border-b border-line px-5 py-4 sm:px-6 sm:py-5">
        <div className="min-w-0 flex-1">
          <h2 id="department-modal-title" className="text-[1.0625rem] font-semibold text-ink">
            {isEditing ? "Edit department" : "Add department"}
          </h2>
          <p className="mt-0.5 text-[0.8125rem] text-ink-soft">
            {isEditing
              ? "Update department details, status, or display order."
              : "Register a clinical or administrative department for this facility."}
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

      <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5 text-left sm:px-6">
          <Field
            label="Department name"
            htmlFor="dept-name"
            required
            hint="The official title shown across scheduling and staff assignment."
          >
            <input
              id="dept-name"
              required
              maxLength={120}
              placeholder="e.g. Cardiology, Paediatrics, Internal Medicine"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={ctrl}
            />
          </Field>

          <Field
            label="Department code"
            htmlFor="dept-code"
            hint="Optional short code shown in badges, tables and filters (max 16 chars)."
          >
            <input
              id="dept-code"
              maxLength={16}
              placeholder="e.g. CARD, PAED, GOPD"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className={ctrl}
            />
          </Field>

          <Field
            label="Description"
            htmlFor="dept-desc"
            hint="Optional brief summary of clinical scope or departmental functions."
          >
            <textarea
              id="dept-desc"
              rows={3}
              maxLength={500}
              placeholder="e.g. General outpatient consultations, walk-in triage and referrals."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={ctrl}
            />
          </Field>

          <div className="grid min-w-0 grid-cols-1 gap-5">
            <Field
              label="Sort order"
              htmlFor="dept-sort"
              hint="Controls order in selection dropdowns."
            >
              <input
                id="dept-sort"
                type="number"
                min={0}
                max={100000}
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                className={ctrl}
              />
            </Field>

            <div className="min-w-0">
              <label className="flex cursor-pointer items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="size-4 rounded border-line-input text-brand-600 focus:ring-brand-500"
                />
                <span className="text-[0.8125rem] font-medium text-ink">Active department</span>
              </label>
              <p className="mt-1 pl-[1.625rem] text-[0.75rem] leading-relaxed text-ink-faint">
                Active departments are selectable for appointments and staff.
              </p>
            </div>
          </div>
        </div>

        <div className="shrink-0 border-t border-line px-5 py-4 sm:px-6">
          {error && (
            <p className="mb-3 rounded-lg bg-danger-50 px-3 py-2 text-[0.8125rem] text-danger-700">
              {error}
            </p>
          )}
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="inline-flex h-9 items-center justify-center rounded-full border border-line-input bg-canvas px-4 text-sm font-medium text-ink transition-colors hover:border-ink-faint hover:bg-canvas-alt disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-full bg-ink px-4 text-sm font-medium text-canvas transition-colors hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <svg className="size-4 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  <span>Saving...</span>
                </>
              ) : isEditing ? (
                "Save changes"
              ) : (
                "Add department"
              )}
            </button>
          </div>
        </div>
      </form>
    </>
  );
}

export function DepartmentModal({
  open,
  onClose,
  department,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  department?: DepartmentRecord | null;
  onSuccess?: (dept: DepartmentRecord) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Dialog open/close sync
  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open) {
      if (!el.open) el.showModal();
    } else {
      if (el.open) el.close();
    }
  }, [open]);

  // Escape to close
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
      aria-labelledby="department-modal-title"
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-hidden rounded-2xl bg-canvas shadow-xl backdrop:bg-ink/40 backdrop:backdrop-blur-[2px] open:flex open:flex-col"
    >
      {open && (
        <DepartmentForm
          key={department ? department.id : "new"}
          department={department}
          onClose={onClose}
          onSuccess={onSuccess}
        />
      )}
    </dialog>
  );
}

/**
 * Convenience button that triggers the Add Department modal.
 */
export function AddDepartmentButton({
  label = "Add department",
  className,
  variant = "primary",
  size = "sm",
}: {
  label?: string;
  className?: string;
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md";
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={className ?? buttonClasses(variant, size)}
      >
        {label}
      </button>
      <DepartmentModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/**
 * Edit button for department row in admin table.
 */
export function EditDepartmentButton({
  department,
}: {
  department: DepartmentRecord;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded px-2 py-1 text-xs font-medium text-ink-soft transition-colors hover:bg-canvas-alt hover:text-ink"
      >
        Edit
      </button>
      {open && (
        <DepartmentModal
          open={open}
          department={department}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
