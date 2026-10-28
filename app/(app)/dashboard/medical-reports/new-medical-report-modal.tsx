"use client";

import { type FormEvent, type MouseEvent, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PatientEmrSearchInput } from "@/components/dashboard/patient-emr-search-input";
import { buttonClasses } from "@/components/ui/button";
import { ApiError } from "@/lib/api-problem";
import { apiFetch } from "@/lib/api";
import type { MedicalReport } from "@/lib/types";

const inputClasses =
  "w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10 disabled:bg-canvas-alt";

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return `${error.message}${error.requestId ? ` (request ${error.requestId})` : ""}`;
  }
  return error instanceof Error ? error.message : "The request could not be created.";
}

export function NewMedicalReportModal() {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [patient, setPatient] = useState("");
  const [businessCentre, setBusinessCentre] = useState("");
  const [medicalExam, setMedicalExam] = useState("");
  const [requestNote, setRequestNote] = useState("");
  const [referredBy, setReferredBy] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = useCallback(() => {
    if (submitting) return;
    setOpen(false);
    setError(null);
  }, [submitting]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.addEventListener("cancel", close);
    return () => dialog.removeEventListener("cancel", close);
  }, [close]);

  const onBackdropClick = useCallback(
    (event: MouseEvent<HTMLDialogElement>) => {
      if (event.target === dialogRef.current) close();
    },
    [close],
  );

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await apiFetch<MedicalReport>("/medical-reports", {
        method: "POST",
        body: {
          patient: patient.trim(),
          businessCentre: businessCentre.trim(),
          medicalExam: medicalExam.trim(),
          ...(requestNote.trim() ? { requestNote: requestNote.trim() } : {}),
          ...(referredBy.trim() ? { referredBy: referredBy.trim() } : {}),
        },
      });
      setOpen(false);
      setPatient("");
      setBusinessCentre("");
      setMedicalExam("");
      setRequestNote("");
      setReferredBy("");
      router.refresh();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={buttonClasses("primary", "sm")}
      >
        New medical report
      </button>
      <dialog
        ref={dialogRef}
        onClick={onBackdropClick}
        aria-labelledby="new-medical-report-title"
        className="m-auto max-h-[90dvh] w-full max-w-xl overflow-hidden rounded-2xl bg-canvas shadow-xl backdrop:bg-ink/40 backdrop:backdrop-blur-[2px] open:flex open:flex-col"
      >
        <div className="flex shrink-0 items-start justify-between border-b border-line px-6 py-5">
          <div>
            <h2 id="new-medical-report-title" className="text-[1.0625rem] font-semibold text-ink">
              New medical report request
            </h2>
            <p className="mt-0.5 text-[0.8125rem] text-ink-soft">
              Select a patient and enter the examination details.
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            disabled={submitting}
            aria-label="Close"
            className="ml-4 rounded-full p-1.5 text-ink-faint hover:bg-canvas-alt hover:text-ink disabled:opacity-50"
          >
            <span aria-hidden="true" className="text-xl leading-none">×</span>
          </button>
        </div>

        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
            <div className="space-y-1.5">
              <label htmlFor="new-report-patient" className="block text-[0.8125rem] font-medium text-ink">
                Patient <span className="text-danger-600">*</span>
              </label>
              <PatientEmrSearchInput
                id="new-report-patient"
                value={patient}
                onChange={setPatient}
                required
                disabled={submitting}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="new-report-centre" className="block text-[0.8125rem] font-medium text-ink">
                Business centre <span className="text-danger-600">*</span>
              </label>
              <input
                id="new-report-centre"
                value={businessCentre}
                onChange={(event) => setBusinessCentre(event.target.value)}
                maxLength={200}
                required
                disabled={submitting}
                placeholder="e.g. Occupational Health"
                className={inputClasses}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="new-report-exam" className="block text-[0.8125rem] font-medium text-ink">
                Medical examination <span className="text-danger-600">*</span>
              </label>
              <input
                id="new-report-exam"
                value={medicalExam}
                onChange={(event) => setMedicalExam(event.target.value)}
                maxLength={200}
                required
                disabled={submitting}
                placeholder="e.g. Pre-employment medical examination"
                className={inputClasses}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="new-report-referred-by" className="block text-[0.8125rem] font-medium text-ink">
                Referred by
              </label>
              <input
                id="new-report-referred-by"
                value={referredBy}
                onChange={(event) => setReferredBy(event.target.value)}
                maxLength={200}
                disabled={submitting}
                className={inputClasses}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="new-report-note" className="block text-[0.8125rem] font-medium text-ink">
                Request note
              </label>
              <textarea
                id="new-report-note"
                value={requestNote}
                onChange={(event) => setRequestNote(event.target.value)}
                maxLength={2000}
                rows={3}
                disabled={submitting}
                className={inputClasses}
              />
            </div>
            {error && (
              <p role="alert" className="rounded-lg bg-danger-50 px-3 py-2 text-sm text-danger-700">
                {error}
              </p>
            )}
          </div>
          <div className="flex justify-end gap-2 border-t border-line px-6 py-4">
            <button type="button" onClick={close} disabled={submitting} className={buttonClasses("secondary", "sm")}>
              Cancel
            </button>
            <button type="submit" disabled={submitting} className={buttonClasses("primary", "sm")}>
              {submitting ? "Creating request…" : "Create request"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
