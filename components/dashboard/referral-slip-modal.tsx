"use client";

import { useEffect, useRef } from "react";
import type { Referral } from "@/lib/types";
import { extractClinicalData } from "@/lib/referrals";
import { formatDate } from "@/lib/format";
import { buttonClasses } from "@/components/ui/button";

export function ReferralSlipModal({
  referral,
  open,
  onClose,
}: {
  referral: Referral | null;
  open: boolean;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  if (!referral) return null;

  const { cleanReason, clinicalData } = extractClinicalData(referral.reason);

  function handlePrint() {
    window.print();
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      className="backdrop:bg-black/40 backdrop:backdrop-blur-sm fixed inset-0 m-auto max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-canvas p-0 shadow-2xl ring-1 ring-black/5"
    >
      <div className="flex items-center justify-between border-b border-line px-6 py-4 print:hidden">
        <div>
          <h2 className="text-base font-semibold text-ink">Clinical Referral Letter</h2>
          <p className="text-xs text-ink-faint">Outbound clinical summary slip</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrint}
            className={buttonClasses("secondary", "sm")}
          >
            🖨️ Print Slip
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-faint hover:bg-canvas-alt hover:text-ink"
          >
            ✕
          </button>
        </div>
      </div>

      <div className="p-8 text-ink print:p-0" id="referral-slip-printable">
        {/* Header */}
        <div className="border-b-2 border-ink pb-4">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-ink uppercase">
                Meridian General Hospital
              </h1>
              <p className="text-xs text-ink-soft">
                Clinical Referral & Consultation Transfer Summary
              </p>
            </div>
            <div className="text-right">
              <span className="font-mono text-xs font-semibold text-brand-700">
                REF-{referral.id.slice(0, 8).toUpperCase()}
              </span>
              <p className="text-xs text-ink-faint">Date: {formatDate(referral.createdAt)}</p>
            </div>
          </div>
        </div>

        {/* Transfer Destination & Origin */}
        <div className="mt-4 grid grid-cols-2 gap-4 rounded-lg bg-canvas-alt/50 p-4 text-xs">
          <div>
            <span className="block font-semibold uppercase text-ink-faint">To (Destination)</span>
            <p className="mt-0.5 text-sm font-medium text-ink">{referral.companyName}</p>
            <p className="text-ink-soft">{referral.phone}</p>
          </div>
          <div>
            <span className="block font-semibold uppercase text-ink-faint">From (Referring Clinician)</span>
            <p className="mt-0.5 text-sm font-medium text-ink">{referral.referrerName}</p>
            <p className="text-ink-soft">Attending Department</p>
          </div>
        </div>

        {/* Patient Bio Data */}
        <div className="mt-6">
          <h3 className="border-b border-line pb-1 text-xs font-bold uppercase tracking-wider text-ink-faint">
            Patient Bio-Data
          </h3>
          <div className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
            <div>
              <span className="text-ink-faint">Name:</span>
              <p className="font-medium text-ink">
                {referral.patient
                  ? `${referral.patient.firstName} ${referral.patient.lastName}`
                  : "Not linked"}
              </p>
            </div>
            <div>
              <span className="text-ink-faint">EMR ID:</span>
              <p className="font-mono font-medium text-ink">
                {referral.patient?.emrId || "N/A"}
              </p>
            </div>
            <div>
              <span className="text-ink-faint">Sex / DOB:</span>
              <p className="font-medium text-ink">
                {referral.patient?.sex || "N/A"} · {referral.patient?.dateOfBirth || "N/A"}
              </p>
            </div>
            <div>
              <span className="text-ink-faint">Phone:</span>
              <p className="font-medium text-ink">{referral.patient?.phone || "N/A"}</p>
            </div>
          </div>
        </div>

        {/* Vitals Snapshot */}
        {clinicalData?.vitals && (
          <div className="mt-6">
            <h3 className="border-b border-line pb-1 text-xs font-bold uppercase tracking-wider text-ink-faint">
              Recorded Vital Signs
            </h3>
            <div className="mt-3 grid grid-cols-5 gap-2 rounded-lg border border-line p-3 text-center text-xs">
              <div>
                <span className="block text-[11px] text-ink-faint">Blood Pressure</span>
                <span className="font-semibold text-ink">
                  {clinicalData.vitals.bloodPressure || "—"}
                </span>
              </div>
              <div>
                <span className="block text-[11px] text-ink-faint">Pulse</span>
                <span className="font-semibold text-ink">
                  {clinicalData.vitals.pulse ? `${clinicalData.vitals.pulse} bpm` : "—"}
                </span>
              </div>
              <div>
                <span className="block text-[11px] text-ink-faint">Temperature</span>
                <span className="font-semibold text-ink">
                  {clinicalData.vitals.temperature ? `${clinicalData.vitals.temperature} °C` : "—"}
                </span>
              </div>
              <div>
                <span className="block text-[11px] text-ink-faint">Resp Rate</span>
                <span className="font-semibold text-ink">
                  {clinicalData.vitals.respiratoryRate
                    ? `${clinicalData.vitals.respiratoryRate}/m`
                    : "—"}
                </span>
              </div>
              <div>
                <span className="block text-[11px] text-ink-faint">SpO2</span>
                <span className="font-semibold text-ink">
                  {clinicalData.vitals.spo2 ? `${clinicalData.vitals.spo2}%` : "—"}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Clinical Presentation / Reason */}
        <div className="mt-6 space-y-4">
          <div>
            <h3 className="border-b border-line pb-1 text-xs font-bold uppercase tracking-wider text-ink-faint">
              Clinical Reason & Indication
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-ink whitespace-pre-wrap">
              {cleanReason || "Routine clinical evaluation"}
            </p>
          </div>

          {clinicalData?.diagnosis && (
            <div>
              <h3 className="border-b border-line pb-1 text-xs font-bold uppercase tracking-wider text-ink-faint">
                Working Diagnosis
              </h3>
              <p className="mt-2 text-xs font-medium text-ink">{clinicalData.diagnosis}</p>
            </div>
          )}

          {clinicalData?.treatments && (
            <div>
              <h3 className="border-b border-line pb-1 text-xs font-bold uppercase tracking-wider text-ink-faint">
                Treatments & Procedures Done
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-ink whitespace-pre-wrap">
                {clinicalData.treatments}
              </p>
            </div>
          )}

          {clinicalData?.prescriptions && (
            <div>
              <h3 className="border-b border-line pb-1 text-xs font-bold uppercase tracking-wider text-ink-faint">
                Current Prescriptions / Medications
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-ink whitespace-pre-wrap">
                {clinicalData.prescriptions}
              </p>
            </div>
          )}
        </div>

        {/* Sign-off */}
        <div className="mt-10 border-t border-line pt-6 text-xs text-ink-soft">
          <div className="flex justify-between items-end">
            <div>
              <p>Generated by Meridian EMR Referral Module</p>
              <p className="text-[11px] text-ink-faint">Valid hospital consultation document</p>
            </div>
            <div className="text-right">
              <div className="w-48 border-b border-ink/40 mb-1"></div>
              <p className="font-medium text-ink">{referral.referrerName}</p>
              <p className="text-[11px] text-ink-faint">Authorised Medical Practitioner</p>
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );
}
