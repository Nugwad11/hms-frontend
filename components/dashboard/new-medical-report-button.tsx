"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { buttonClasses } from "@/components/ui/button";
import { ApiError } from "@/lib/api-problem";
import { apiFetch } from "@/lib/api";

const inputClass = "w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10";

export function NewMedicalReportButton() {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaving(true);
    const form = new FormData(event.currentTarget);
    try {
      await apiFetch("/medical-reports", {
        method: "POST",
        body: {
          patientEmrId: String(form.get("patientEmrId") ?? "").trim(),
          businessCentre: String(form.get("businessCentre") ?? "").trim(),
          medicalExam: String(form.get("medicalExam") ?? "").trim(),
          referredBy: String(form.get("referredBy") ?? "").trim() || undefined,
          referralCompany: String(form.get("referralCompany") ?? "").trim() || undefined,
          requestNote: String(form.get("requestNote") ?? "").trim() || undefined,
        },
      });
      dialogRef.current?.close();
      router.refresh();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : cause instanceof Error ? cause.message : "Could not create the medical report request.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button type="button" onClick={() => dialogRef.current?.showModal()} className={buttonClasses("primary", "sm")}>
        New medical report
      </button>
      <dialog ref={dialogRef} aria-labelledby="new-medical-report-title" className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-2xl bg-canvas p-0 shadow-xl backdrop:bg-ink/40">
        <form onSubmit={submit} className="space-y-5 p-6">
          <div>
            <h2 id="new-medical-report-title" className="text-lg font-semibold text-ink">New medical report</h2>
            <p className="mt-1 text-sm text-ink-soft">Create a report request for a patient.</p>
          </div>
          <label className="block text-xs font-medium text-ink"><span className="mb-2 block">Patient EMR ID</span>
            <input name="patientEmrId" required className={inputClass} placeholder="e.g. EMR/26/01/0001" />
          </label>
          <label className="block text-xs font-medium text-ink"><span className="mb-2 block">Business centre</span>
            <input name="businessCentre" required className={inputClass} />
          </label>
          <label className="block text-xs font-medium text-ink"><span className="mb-2 block">Medical examination</span>
            <input name="medicalExam" required className={inputClass} />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-xs font-medium text-ink"><span className="mb-2 block">Referred by (optional)</span>
              <input name="referredBy" className={inputClass} />
            </label>
            <label className="block text-xs font-medium text-ink"><span className="mb-2 block">Referral company (optional)</span>
              <input name="referralCompany" className={inputClass} />
            </label>
          </div>
          <label className="block text-xs font-medium text-ink"><span className="mb-2 block">Request note (optional)</span>
            <textarea name="requestNote" rows={3} className={inputClass} />
          </label>
          {error && <p role="alert" className="rounded-lg bg-danger-50 px-3 py-2 text-sm text-danger-700">{error}</p>}
          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <button type="button" onClick={() => dialogRef.current?.close()} className={buttonClasses("secondary", "sm")}>Cancel</button>
            <button type="submit" disabled={saving} className={buttonClasses("primary", "sm")}>{saving ? "Saving…" : "Create request"}</button>
          </div>
        </form>
      </dialog>
    </>
  );
}
