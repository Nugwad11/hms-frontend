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
import { admitPatientToBed, type DetailedBed } from "@/lib/wards";
import { PatientEmrSearchInput } from "@/components/dashboard/patient-emr-search-input";

const ctrl =
  "w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-[0.9375rem] text-ink placeholder:text-ink-faint/80 transition-colors focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10 hover:border-ink-faint disabled:bg-canvas-alt disabled:text-ink-faint";

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return `${error.message}${error.requestId ? ` (request ${error.requestId})` : ""}`;
  }
  return error instanceof Error ? error.message : "The admission could not be recorded. Please try again.";
}

function AdmitToBedForm({
  bed,
  availableBeds = [],
  onClose,
  onSuccess,
}: {
  bed?: DetailedBed | null;
  availableBeds?: DetailedBed[];
  onClose: () => void;
  onSuccess?: () => void;
}) {
  const router = useRouter();

  const [patientEmrId, setPatientEmrId] = useState("");
  const [selectedBedId, setSelectedBedId] = useState<string>(
    bed?.id ?? availableBeds[0]?.id ?? "",
  );
  const [diagnosis, setDiagnosis] = useState("");
  const [referringDoctor, setReferringDoctor] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const targetBed = bed ?? availableBeds.find((b) => b.id === selectedBedId);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const targetBedId = bed?.id ?? selectedBedId;
    if (!targetBedId) {
      setError("Please select an available bed.");
      return;
    }

    const trimmedEmr = patientEmrId.trim();
    if (!trimmedEmr) {
      setError("Patient EMR ID is required.");
      return;
    }

    setSubmitting(true);

    try {
      await admitPatientToBed({
        patientEmrId: trimmedEmr,
        bedId: targetBedId,
        diagnosis: diagnosis.trim() ? diagnosis.trim() : undefined,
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
    <>
      <div className="flex shrink-0 items-start justify-between border-b border-line px-6 py-5">
        <div>
          <h2 id="admit-to-bed-title" className="text-[1.0625rem] font-semibold text-ink">
            Admit patient {targetBed ? `to bed ${targetBed.label}` : ""}
          </h2>
          <p className="mt-0.5 text-[0.8125rem] text-ink-soft">
            Connect a patient to this bed. Inpatient charges commence immediately upon admission.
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
          {targetBed ? (
            <div className="rounded-xl border border-line bg-canvas-alt/50 p-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-ink-faint">
                    Assigned Bed
                  </span>
                  <p className="text-sm font-semibold text-ink">
                    {targetBed.wardName} · {targetBed.label}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs text-ink-faint">Daily rate</span>
                  <p className="text-sm font-semibold tabular-nums text-ink">
                    ₦{targetBed.dailyCharge.toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <label htmlFor="bed-select" className="block text-[0.8125rem] font-medium text-ink">
                Select available bed <span className="ml-0.5 text-danger-600">*</span>
              </label>
              <select
                id="bed-select"
                required
                value={selectedBedId}
                onChange={(e) => setSelectedBedId(e.target.value)}
                className={ctrl}
              >
                <option value="" disabled>
                  {availableBeds.length === 0 ? "No available beds" : "Select a bed"}
                </option>
                {availableBeds.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.wardName} · {b.label} (₦{b.dailyCharge.toLocaleString()}/day)
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="patient-emr-id" className="block text-[0.8125rem] font-medium text-ink">
              Patient EMR ID <span className="ml-0.5 text-danger-600">*</span>
            </label>
            <PatientEmrSearchInput
              id="patient-emr-id"
              value={patientEmrId}
              onChange={setPatientEmrId}
              required
              placeholder="Search by EMR ID, name or phone"
              className={ctrl.replace("px-3", "pl-9 pr-3")}
            />
            <p className="text-[0.75rem] text-ink-faint">
              Format must be EMR/YY/MM/NNNN.
            </p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="diagnosis-input" className="block text-[0.8125rem] font-medium text-ink">
              Primary admission diagnosis (optional)
            </label>
            <input
              id="diagnosis-input"
              maxLength={500}
              placeholder="e.g. Acute severe asthma, Post-operative monitoring"
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              className={ctrl}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="doctor-input" className="block text-[0.8125rem] font-medium text-ink">
              Referring clinician / Consultant (optional)
            </label>
            <input
              id="doctor-input"
              maxLength={120}
              placeholder="e.g. Dr. Aminu Okonkwo"
              value={referringDoctor}
              onChange={(e) => setReferringDoctor(e.target.value)}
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
              className="inline-flex h-9 items-center justify-center gap-2 rounded-full bg-ink px-4 text-sm font-medium text-canvas transition-colors hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Admitting patient..." : "Admit to bed"}
            </button>
          </div>
        </div>
      </form>
    </>
  );
}

export function AdmitToBedModal({
  open,
  onClose,
  bed,
  availableBeds = [],
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  bed?: DetailedBed | null;
  availableBeds?: DetailedBed[];
  onSuccess?: () => void;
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
      aria-labelledby="admit-to-bed-title"
      className="m-auto max-h-[90dvh] w-full max-w-lg overflow-hidden rounded-2xl bg-canvas shadow-xl backdrop:bg-ink/40 backdrop:backdrop-blur-[2px] open:flex open:flex-col"
    >
      {open && (
        <AdmitToBedForm
          key={bed ? bed.id : `bed-${availableBeds.length}`}
          bed={bed}
          availableBeds={availableBeds}
          onClose={onClose}
          onSuccess={onSuccess}
        />
      )}
    </dialog>
  );
}
