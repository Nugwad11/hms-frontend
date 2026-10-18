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
  createBed,
  updateBed,
  type BedStatus,
  type DetailedBed,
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

/** Suggest next sequential label like MW-01, MW-02, etc. */
function suggestNextBedLabel(wardCode: string, existingBeds: Array<{ label: string }>): string {
  const prefix = wardCode.toUpperCase();
  const pattern = new RegExp(`^${prefix}[-_ ]?(\\d+)$`, "i");

  let maxNum = 0;
  for (const b of existingBeds) {
    const match = b.label.match(pattern);
    if (match && match[1]) {
      const num = parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  }

  const nextNum = maxNum + 1;
  const padded = nextNum < 10 ? `0${nextNum}` : `${nextNum}`;
  return `${prefix}-${padded}`;
}

function BedForm({
  wardId,
  wardCode,
  wardDailyCharge,
  existingBeds = [],
  bed,
  onClose,
  onSuccess,
}: {
  wardId: string;
  wardCode: string;
  wardDailyCharge?: number;
  existingBeds?: Array<{ label: string }>;
  bed?: DetailedBed | null;
  onClose: () => void;
  onSuccess?: (b: DetailedBed) => void;
}) {
  const router = useRouter();

  const isEditing = Boolean(bed);

  const initialLabel = bed
    ? bed.label
    : suggestNextBedLabel(wardCode, existingBeds);

  const [label, setLabel] = useState(initialLabel);
  const [dailyCharge, setDailyCharge] = useState<number>(
    bed ? bed.dailyCharge : wardDailyCharge ?? 0,
  );
  const [status, setStatus] = useState<BedStatus>(
    bed?.status ?? "Available",
  );
  const [notes, setNotes] = useState(bed?.notes ?? "");
  const [active, setActive] = useState(bed?.active ?? true);
  const [sortOrder, setSortOrder] = useState<number>(bed?.sortOrder ?? 0);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isOccupied = bed?.status === "Occupied";

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const trimmedLabel = label.trim();
    if (!trimmedLabel) {
      setError("Bed label is required.");
      return;
    }

    setSubmitting(true);

    try {
      let savedBed: DetailedBed;
      if (isEditing && bed) {
        savedBed = await updateBed(bed.id, {
          label: trimmedLabel,
          dailyCharge: Number(dailyCharge) || 0,
          status: isOccupied ? undefined : status,
          notes: notes.trim() ? notes.trim() : null,
          active,
          sortOrder: Number(sortOrder) || 0,
        });
      } else {
        savedBed = await createBed(wardId, {
          label: trimmedLabel,
          dailyCharge: Number(dailyCharge) || 0,
          status,
          notes: notes.trim() ? notes.trim() : null,
          active,
          sortOrder: Number(sortOrder) || 0,
        });
      }

      onClose();
      router.refresh();
      onSuccess?.(savedBed);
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
          <h2 id="bed-modal-title" className="text-[1.0625rem] font-semibold text-ink">
            {isEditing ? `Edit bed ${bed?.label}` : `Add bed to ${wardCode}`}
          </h2>
          <p className="mt-0.5 text-[0.8125rem] text-ink-soft">
            {isEditing
              ? "Update bed label, custom daily charge, status or notes."
              : `Configure a new bed in this ward. Suggested label based on ${wardCode} prefix.`}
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label="Bed label / code"
              htmlFor="bed-label"
              required
              hint="Unique label within facility (e.g. MW-01, ICU-04)."
            >
              <input
                id="bed-label"
                required
                maxLength={32}
                placeholder={`e.g. ${wardCode}-01`}
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className={ctrl}
              />
            </Field>

            <Field
              label="Initial status"
              htmlFor="bed-status"
              hint={isOccupied ? "Occupied by active admission" : "Current operational readiness."}
            >
              {isOccupied ? (
                <div className="flex h-10 items-center rounded-lg border border-purple-200 bg-purple-50 px-3 text-[0.875rem] font-medium text-purple-700">
                  Occupied (Patient Admitted)
                </div>
              ) : (
                <select
                  id="bed-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as BedStatus)}
                  className={ctrl}
                >
                  <option value="Available">Available (Ready for patient)</option>
                  <option value="Cleaning">Cleaning / Sanitisation in progress</option>
                  <option value="Reserved">Reserved</option>
                </select>
              )}
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label="Daily charge (NGN)"
              htmlFor="bed-charge"
              hint={`Inherits ward rate (₦${wardDailyCharge ?? 0}) if matching.`}
            >
              <input
                id="bed-charge"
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
              htmlFor="bed-sort"
              hint="Determines display position on ward board."
            >
              <input
                id="bed-sort"
                type="number"
                min={0}
                max={100000}
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                className={ctrl}
              />
            </Field>
          </div>

          <Field
            label="Location / Equipment notes"
            htmlFor="bed-notes"
            hint="Optional equipment details (e.g. Next to nurses station, Wall oxygen, Cardiac monitor)."
          >
            <textarea
              id="bed-notes"
              rows={2}
              maxLength={500}
              placeholder="e.g. Window side, wall oxygen unit #4, emergency call bell."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={ctrl}
            />
          </Field>

          <div className="pt-1">
            <label className="flex cursor-pointer items-center gap-2.5">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="size-4 rounded border-line-input text-brand-600 focus:ring-brand-500"
              />
              <span className="text-[0.8125rem] font-medium text-ink">Active bed</span>
            </label>
            <p className="mt-1 text-[0.75rem] text-ink-faint">
              Deactivated beds are marked out-of-order and cannot receive patient admissions.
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
                "Save bed"
              ) : (
                "Add bed"
              )}
            </button>
          </div>
        </div>
      </form>
    </>
  );
}

export function BedModal({
  open,
  onClose,
  wardId,
  wardCode,
  wardDailyCharge,
  existingBeds = [],
  bed,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  wardId: string;
  wardCode: string;
  wardDailyCharge?: number;
  existingBeds?: Array<{ label: string }>;
  bed?: DetailedBed | null;
  onSuccess?: (b: DetailedBed) => void;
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
      aria-labelledby="bed-modal-title"
      className="m-auto max-h-[90dvh] w-full max-w-lg overflow-hidden rounded-2xl bg-canvas shadow-xl backdrop:bg-ink/40 backdrop:backdrop-blur-[2px] open:flex open:flex-col"
    >
      {open && (
        <BedForm
          key={bed ? bed.id : `new-${existingBeds.length}`}
          wardId={wardId}
          wardCode={wardCode}
          wardDailyCharge={wardDailyCharge}
          existingBeds={existingBeds}
          bed={bed}
          onClose={onClose}
          onSuccess={onSuccess}
        />
      )}
    </dialog>
  );
}

export function AddBedButton({
  wardId,
  wardCode,
  wardDailyCharge,
  existingBeds = [],
  label = "Add bed",
  className,
  variant = "primary",
  size = "sm",
}: {
  wardId: string;
  wardCode: string;
  wardDailyCharge?: number;
  existingBeds?: Array<{ label: string }>;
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
        <span className="flex items-center gap-1.5">
          <svg viewBox="0 0 20 20" fill="currentColor" className="size-4">
            <path d="M10.75 4.75a.75.75 0 0 0-1.5 0v4.5h-4.5a.75.75 0 0 0 0 1.5h4.5v4.5a.75.75 0 0 0 1.5 0v-4.5h4.5a.75.75 0 0 0 0-1.5h-4.5v-4.5Z" />
          </svg>
          {label}
        </span>
      </button>
      <BedModal
        open={open}
        onClose={() => setOpen(false)}
        wardId={wardId}
        wardCode={wardCode}
        wardDailyCharge={wardDailyCharge}
        existingBeds={existingBeds}
      />
    </>
  );
}
