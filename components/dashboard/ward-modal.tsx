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
import { fetchActiveDepartments, type DepartmentOption } from "@/lib/departments";
import {
  createWard,
  updateWard,
  type DetailedWard,
} from "@/lib/wards";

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
    <div className="space-y-1.5">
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

function WardForm({
  ward,
  onClose,
  onSuccess,
}: {
  ward?: DetailedWard | null;
  onClose: () => void;
  onSuccess?: (w: DetailedWard) => void;
}) {
  const router = useRouter();

  const [name, setName] = useState(ward?.name ?? "");
  const [code, setCode] = useState(ward?.code ?? "");
  const [departmentId, setDepartmentId] = useState<string>(
    ward?.departmentId ?? ward?.clinicId ?? "",
  );
  const [dailyCharge, setDailyCharge] = useState<number>(ward?.dailyCharge ?? 0);
  const [active, setActive] = useState(ward?.active ?? true);
  const [sortOrder, setSortOrder] = useState<number>(ward?.sortOrder ?? 0);

  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [loadingDepts, setLoadingDepts] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEditing = Boolean(ward);

  useEffect(() => {
    let activeEffect = true;
    fetchActiveDepartments()
      .then((data) => {
        if (activeEffect) {
          setDepartments(data);
          setLoadingDepts(false);
        }
      })
      .catch(() => {
        if (activeEffect) setLoadingDepts(false);
      });
    return () => {
      activeEffect = false;
    };
  }, []);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const trimmedCode = code.trim().toUpperCase();

    if (!trimmedName) {
      setError("Ward name is required.");
      return;
    }
    if (!trimmedCode) {
      setError("Ward code is required (e.g. MW, SW, ICU).");
      return;
    }

    setSubmitting(true);

    const payload = {
      name: trimmedName,
      code: trimmedCode,
      departmentId: departmentId ? departmentId : null,
      dailyCharge: Number(dailyCharge) || 0,
      active,
      sortOrder: Number(sortOrder) || 0,
    };

    try {
      let savedWard: DetailedWard;
      if (isEditing && ward) {
        savedWard = await updateWard(ward.id, payload);
      } else {
        savedWard = await createWard(payload);
      }

      onClose();
      router.refresh();
      onSuccess?.(savedWard);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="flex shrink-0 items-start justify-between border-b border-line px-6 py-5">
        <div>
          <h2 id="ward-modal-title" className="text-[1.0625rem] font-semibold text-ink">
            {isEditing ? "Edit ward" : "Create new ward"}
          </h2>
          <p className="mt-0.5 text-[0.8125rem] text-ink-soft">
            {isEditing
              ? "Update ward configuration, attached department, and daily rates."
              : "Register an inpatient facility ward and attach it to a clinical department."}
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
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          <Field
            label="Ward name"
            htmlFor="ward-name"
            required
            hint="Full descriptive name (e.g. Male Medical Ward, Labour & Delivery Ward)."
          >
            <input
              id="ward-name"
              required
              maxLength={120}
              placeholder="e.g. Male Medical Ward, Paediatric Ward"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={ctrl}
            />
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label="Ward code"
              htmlFor="ward-code"
              required
              hint="Short identifier used for bed prefixes (e.g. MW, SW, ICU)."
            >
              <input
                id="ward-code"
                required
                maxLength={16}
                placeholder="e.g. MW, SW, ICU, PED"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className={ctrl}
              />
            </Field>

            <Field
              label="Attached department"
              htmlFor="ward-dept"
              hint="Clinical department overseeing this ward."
            >
              <select
                id="ward-dept"
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                disabled={loadingDepts}
                className={ctrl}
              >
                <option value="">(No specific department attached)</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name} {dept.code ? `(${dept.code})` : ""}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label="Default daily bed charge (NGN)"
              htmlFor="ward-charge"
              hint="Base daily rate charged for beds in this ward."
            >
              <input
                id="ward-charge"
                type="number"
                min={0}
                step={500}
                value={dailyCharge}
                onChange={(e) => setDailyCharge(Number(e.target.value))}
                className={ctrl}
              />
            </Field>

            <Field
              label="Sort order"
              htmlFor="ward-sort"
              hint="Display priority on the bed board."
            >
              <input
                id="ward-sort"
                type="number"
                min={0}
                max={100000}
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                className={ctrl}
              />
            </Field>
          </div>

          <div className="pt-1">
            <label className="flex cursor-pointer items-center gap-2.5">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="size-4 rounded border-line-input text-brand-600 focus:ring-brand-500"
              />
              <span className="text-[0.8125rem] font-medium text-ink">Active ward</span>
            </label>
            <p className="mt-1 text-[0.75rem] text-ink-faint">
              Inactive wards are hidden from admission bed selection.
            </p>
          </div>
        </div>

        <div className="shrink-0 border-t border-line px-6 py-4">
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
                "Create ward"
              )}
            </button>
          </div>
        </div>
      </form>
    </>
  );
}

export function WardModal({
  open,
  onClose,
  ward,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  ward?: DetailedWard | null;
  onSuccess?: (w: DetailedWard) => void;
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
      aria-labelledby="ward-modal-title"
      className="m-auto max-h-[90dvh] w-full max-w-lg overflow-hidden rounded-2xl bg-canvas shadow-xl backdrop:bg-ink/40 backdrop:backdrop-blur-[2px] open:flex open:flex-col"
    >
      {open && (
        <WardForm
          key={ward ? ward.id : "new"}
          ward={ward}
          onClose={onClose}
          onSuccess={onSuccess}
        />
      )}
    </dialog>
  );
}

export function AddWardButton({
  label = "Create ward",
  className,
  variant = "primary",
  size = "sm",
  onSuccess,
}: {
  label?: string;
  className?: string;
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md";
  onSuccess?: (w: DetailedWard) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={className ?? buttonClasses(variant, size)}
      >
        <span className="flex items-center gap-1.5">
          <svg viewBox="0 0 20 20" fill="currentColor" className="size-4">
            <path d="M10.75 4.75a.75.75 0 0 0-1.5 0v4.5h-4.5a.75.75 0 0 0 0 1.5h4.5v4.5a.75.75 0 0 0 1.5 0v-4.5h4.5a.75.75 0 0 0 0-1.5h-4.5v-4.5Z" />
          </svg>
          {label}
        </span>
      </button>
      <WardModal
        open={open}
        onClose={() => setOpen(false)}
        onSuccess={onSuccess}
      />
    </>
  );
}

export function EditWardButton({
  ward,
}: {
  ward: DetailedWard;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded px-2.5 py-1 text-xs font-medium text-ink-soft transition-colors hover:bg-canvas-alt hover:text-ink"
      >
        Edit ward
      </button>
      {open && (
        <WardModal
          open={open}
          ward={ward}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
