"use client";

import {
  type FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api-problem";
import { formatDateTime } from "@/lib/format";
import { dischargePatient, type DetailedBed } from "@/lib/wards";

const ctrl =
  "w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-[0.9375rem] text-ink placeholder:text-ink-faint/80 transition-colors focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10 hover:border-ink-faint disabled:bg-canvas-alt disabled:text-ink-faint";

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return `${error.message}${error.requestId ? ` (request ${error.requestId})` : ""}`;
  }
  return error instanceof Error ? error.message : "Discharge failed. Please try again.";
}

export function DischargePatientModal({
  open,
  onClose,
  bed,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  bed: DetailedBed;
  onSuccess?: () => void;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [dischargeType, setDischargeType] = useState<
    "Normal discharge" | "Refer to another facility" | "Deceased"
  >("Normal discharge");
  const [destinationFacility, setDestinationFacility] = useState("");
  const [nextBedStatus, setNextBedStatus] = useState<"Cleaning" | "Available">("Cleaning");
  const [dischargeSummary, setDischargeSummary] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!bed.admissionId) {
      setError("No active admission was found for this bed.");
      return;
    }

    setSubmitting(true);

    try {
      await dischargePatient({
        admissionId: bed.admissionId,
        dischargeType,
        dischargeSummary: dischargeSummary.trim() ? dischargeSummary.trim() : null,
        dischargedToFacilityName:
          dischargeType === "Refer to another facility" && destinationFacility.trim()
            ? destinationFacility.trim()
            : null,
        nextBedStatus,
      });

      onClose();
      router.refresh();
      onSuccess?.();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onClick={handleBackdropClick}
      aria-labelledby="discharge-modal-title"
      className="m-auto max-h-[90dvh] w-full max-w-lg overflow-hidden rounded-2xl bg-canvas shadow-xl backdrop:bg-ink/40 backdrop:backdrop-blur-[2px] open:flex open:flex-col"
    >
      {open && (
        <>
          <div className="flex shrink-0 items-start justify-between border-b border-line px-6 py-5">
            <div>
              <h2 id="discharge-modal-title" className="text-[1.0625rem] font-semibold text-ink">
                Discharge patient from bed {bed.label}
              </h2>
              <p className="mt-0.5 text-[0.8125rem] text-ink-soft">
                Conclude the patient admission, finalize the stay record, and free the bed.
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
              <div className="rounded-xl border border-line bg-canvas-alt/50 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-ink-faint">
                      Patient
                    </span>
                    <p className="text-[0.9375rem] font-semibold text-ink">
                      {bed.patientName ?? "Unknown patient"}
                    </p>
                    <p className="font-mono text-xs text-ink-soft">
                      {bed.patientEmrId}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-ink-faint">Admitted</span>
                    <p className="text-xs font-medium text-ink">
                      {bed.admittedAt ? formatDateTime(bed.admittedAt) : "—"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="discharge-type" className="block text-[0.8125rem] font-medium text-ink">
                  Discharge outcome <span className="ml-0.5 text-danger-600">*</span>
                </label>
                <select
                  id="discharge-type"
                  value={dischargeType}
                  onChange={(e) =>
                    setDischargeType(
                      e.target.value as "Normal discharge" | "Refer to another facility" | "Deceased",
                    )
                  }
                  className={ctrl}
                >
                  <option value="Normal discharge">Normal discharge (Recovered / Stable)</option>
                  <option value="Refer to another facility">Refer to another facility</option>
                  <option value="Deceased">Deceased</option>
                </select>
              </div>

              {dischargeType === "Refer to another facility" && (
                <div className="space-y-1.5">
                  <label htmlFor="dest-facility" className="block text-[0.8125rem] font-medium text-ink">
                    Receiving facility name <span className="ml-0.5 text-danger-600">*</span>
                  </label>
                  <input
                    id="dest-facility"
                    required
                    maxLength={120}
                    placeholder="e.g. National Hospital, Teaching Hospital"
                    value={destinationFacility}
                    onChange={(e) => setDestinationFacility(e.target.value)}
                    className={ctrl}
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="next-status" className="block text-[0.8125rem] font-medium text-ink">
                  Next bed status after discharge <span className="ml-0.5 text-danger-600">*</span>
                </label>
                <select
                  id="next-status"
                  value={nextBedStatus}
                  onChange={(e) => setNextBedStatus(e.target.value as "Cleaning" | "Available")}
                  className={ctrl}
                >
                  <option value="Cleaning">Cleaning (Requires housekeeping sanitisation)</option>
                  <option value="Available">Available immediately (Sanitised and ready)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="discharge-summary" className="block text-[0.8125rem] font-medium text-ink">
                  Clinical discharge summary / Instructions (optional)
                </label>
                <textarea
                  id="discharge-summary"
                  rows={3}
                  maxLength={1500}
                  placeholder="e.g. Patient afebrile for 48h, oral medications prescribed for 5 days, outpatient follow-up scheduled."
                  value={dischargeSummary}
                  onChange={(e) => setDischargeSummary(e.target.value)}
                  className={ctrl}
                />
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
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-full bg-danger-600 px-4 text-sm font-medium text-white transition-colors hover:bg-danger-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? "Discharging..." : "Confirm discharge"}
                </button>
              </div>
            </div>
          </form>
        </>
      )}
    </dialog>
  );
}
