"use client";

import { type FormEvent, type MouseEvent, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { buttonClasses } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import type { Admission, Bed } from "@/lib/types";
import { PatientEmrSearchInput } from "@/components/dashboard/patient-emr-search-input";

export function AdmitPatientButton({
  beds,
  initialPatientEmrId,
}: {
  beds: Bed[];
  initialPatientEmrId?: string;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(Boolean(initialPatientEmrId));
  const [patientEmrId, setPatientEmrId] = useState(initialPatientEmrId ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = useCallback(() => {
    if (submitting) return;
    setOpen(false);
    setError(null);
    if (initialPatientEmrId) router.replace("/dashboard/inpatients");
  }, [initialPatientEmrId, router, submitting]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleCancel = () => close();
    dialog.addEventListener("cancel", handleCancel);
    return () => dialog.removeEventListener("cancel", handleCancel);
  }, [close]);

  const handleBackdropClick = useCallback(
    (event: MouseEvent<HTMLDialogElement>) => {
      if (event.target === dialogRef.current) close();
    },
    [close],
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setError(null);
    setSubmitting(true);
    try {
      await apiFetch<Admission>("/admissions", {
        method: "POST",
        body: {
          patientEmrId: String(formData.get("patientEmrId") ?? "").trim(),
          bedId: String(formData.get("bedId") ?? ""),
          diagnosis: String(formData.get("diagnosis") ?? "").trim() || undefined,
          referringDoctorName:
            String(formData.get("referringDoctorName") ?? "").trim() || undefined,
        },
      });
      setOpen(false);
      if (initialPatientEmrId) router.replace("/dashboard/inpatients");
      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "The admission could not be saved. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className={buttonClasses("primary", "sm")}
        onClick={() => setOpen(true)}
      >
        Admit patient
      </button>

      <dialog
        ref={dialogRef}
        onClick={handleBackdropClick}
        aria-labelledby="admit-patient-title"
        className="m-auto max-h-[90dvh] w-full max-w-xl overflow-hidden rounded-2xl bg-canvas shadow-xl backdrop:bg-ink/40 backdrop:backdrop-blur-[2px] open:flex open:flex-col"
      >
        <div className="flex shrink-0 items-start justify-between border-b border-line px-6 py-5">
          <div>
            <h2 id="admit-patient-title" className="text-[1.0625rem] font-semibold text-ink">
              Admit patient
            </h2>
            <p className="mt-0.5 text-[0.8125rem] text-ink-soft">
              Choose a patient and an available bed. Bed charges start when the admission is recorded.
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            disabled={submitting}
            aria-label="Close"
            className="ml-4 mt-0.5 rounded-full p-1.5 text-ink-faint transition-colors hover:bg-canvas-alt hover:text-ink disabled:opacity-50"
          >
            <svg viewBox="0 0 20 20" fill="currentColor" className="size-5">
              <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0-1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="min-h-0 flex-1 overflow-y-auto">
          <div className="space-y-4 px-6 py-5">
            <label htmlFor="admission-patient-emr-id" className="block space-y-1.5 text-sm text-ink-soft">
              <span>Patient EMR ID</span>
              <PatientEmrSearchInput
                id="admission-patient-emr-id"
                name="patientEmrId"
                required
                value={patientEmrId}
                onChange={setPatientEmrId}
                placeholder="Search by EMR ID, name or phone"
              />
            </label>
            <label className="block space-y-1.5 text-sm text-ink-soft">
              <span>Available bed</span>
              <select
                name="bedId"
                defaultValue=""
                required
                disabled={beds.length === 0 || submitting}
                className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-ink disabled:bg-canvas-alt"
              >
                <option value="" disabled>
                  {beds.length ? "Select a bed" : "No beds are currently available"}
                </option>
                {beds.map((bed) => (
                  <option key={bed.id} value={bed.id}>
                    {bed.ward} · {bed.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1.5 text-sm text-ink-soft">
              <span>Diagnosis (optional)</span>
              <input
                name="diagnosis"
                maxLength={500}
                className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-ink"
              />
            </label>
            <label className="block space-y-1.5 text-sm text-ink-soft">
              <span>Referring doctor (optional)</span>
              <input
                name="referringDoctorName"
                maxLength={120}
                className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-ink"
              />
            </label>
            {error && (
              <p role="alert" className="rounded-md bg-danger-50 px-3 py-2 text-sm text-danger-700">
                {error}
              </p>
            )}
          </div>
          <div className="flex justify-end gap-2 border-t border-line px-6 py-4">
            <button type="button" onClick={close} disabled={submitting} className={buttonClasses("secondary", "sm")}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || beds.length === 0}
              className={buttonClasses("primary", "sm")}
            >
              {submitting ? "Admitting…" : "Admit"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
