"use client";

import { useEffect, useRef } from "react";
import type { Referral } from "@/lib/types";
import { extractClinicalData } from "@/lib/referrals";
import { formatDate } from "@/lib/format";
import { buttonClasses } from "@/components/ui/button";

export function ReferralDetailModal({
  referral,
  open,
  onClose,
  onPrint,
}: {
  referral: Referral | null;
  open: boolean;
  onClose: () => void;
  onPrint?: () => void;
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
  const isInbound = !referral.patient && !cleanReason.includes("Internal") && !cleanReason.includes("External");

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      className="backdrop:bg-black/40 backdrop:backdrop-blur-sm fixed inset-0 m-0 h-screen w-screen max-h-none max-w-none overflow-y-auto bg-canvas p-0 shadow-2xl ring-0"
    >
      {/* Top sticky bar */}
      <div className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-canvas/90 px-6 py-4 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-line bg-canvas-alt px-3 py-1.5 text-xs font-medium text-ink hover:bg-canvas-alt/80"
          >
            ← Back
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-ink">
                Referral Case Details
              </h2>
              <span className="font-mono text-xs font-semibold text-brand-700 bg-brand-50 px-2 py-0.5 rounded-full">
                REF-{referral.id.slice(0, 8).toUpperCase()}
              </span>
            </div>
            <p className="text-xs text-ink-faint">
              Created {formatDate(referral.createdAt)} · {referral.companyName}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onPrint && (
            <button
              type="button"
              onClick={onPrint}
              className={buttonClasses("secondary", "sm")}
            >
              🖨️ Print Slip / Export
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-ink-faint hover:bg-canvas-alt hover:text-ink"
            aria-label="Close"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Full-screen content */}
      <div className="mx-auto max-w-5xl space-y-6 p-6 sm:p-10">
        {/* Header Summary Banner */}
        <div className="grid grid-cols-1 gap-4 rounded-2xl border border-line bg-canvas-alt/40 p-6 md:grid-cols-3">
          <div>
            <span className="block text-xs font-semibold uppercase tracking-wider text-ink-faint">
              Partner Facility / Company
            </span>
            <p className="mt-1 text-base font-bold text-ink">{referral.companyName}</p>
            <p className="text-xs text-ink-soft">Phone: {referral.phone}</p>
          </div>

          <div>
            <span className="block text-xs font-semibold uppercase tracking-wider text-ink-faint">
              Referring Clinician
            </span>
            <p className="mt-1 text-base font-bold text-ink">{referral.referrerName}</p>
            <p className="text-xs text-ink-soft">Attending Practitioner</p>
          </div>

          <div>
            <span className="block text-xs font-semibold uppercase tracking-wider text-ink-faint">
              Transfer Timing
            </span>
            <p className="mt-1 text-sm font-medium text-ink">
              Recorded: {formatDate(referral.createdAt)}
            </p>
            {referral.responseDueAt && (
              <p className="text-xs text-ink-soft">
                Response Target: {formatDate(referral.responseDueAt)}
              </p>
            )}
          </div>
        </div>

        {/* Patient Profile Card (if attached) */}
        <div className="rounded-2xl border border-line bg-canvas p-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-ink">
              Patient Bio-Data & Demographics
            </h3>
            {referral.patient && (
              <a
                href={`/dashboard/patients/${encodeURIComponent(referral.patient.emrId)}`}
                className="text-xs font-medium text-brand-700 hover:underline"
              >
                Open Full Patient Chart →
              </a>
            )}
          </div>

          {referral.patient ? (
            <div className="mt-4 grid grid-cols-2 gap-4 text-xs sm:grid-cols-4">
              <div>
                <span className="text-ink-faint">Full Name</span>
                <p className="mt-0.5 text-sm font-semibold text-ink">
                  {referral.patient.firstName} {referral.patient.lastName}
                </p>
              </div>
              <div>
                <span className="text-ink-faint">EMR Identifier</span>
                <p className="mt-0.5 font-mono text-sm font-semibold text-brand-700">
                  {referral.patient.emrId}
                </p>
              </div>
              <div>
                <span className="text-ink-faint">Date of Birth & Sex</span>
                <p className="mt-0.5 text-sm font-medium text-ink">
                  {referral.patient.dateOfBirth} ({referral.patient.sex})
                </p>
              </div>
              <div>
                <span className="text-ink-faint">Contact Phone</span>
                <p className="mt-0.5 text-sm font-medium text-ink">
                  {referral.patient.phone || "N/A"}
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-4 text-xs text-ink-faint italic">
              No local patient profile linked to this inbound lead yet.
            </div>
          )}
        </div>

        {/* Vital Signs Grid */}
        <div className="rounded-2xl border border-line bg-canvas p-6 shadow-sm">
          <h3 className="border-b border-line pb-3 text-sm font-semibold uppercase tracking-wider text-ink">
            Clinical Vital Signs Snapshot
          </h3>
          {clinicalData?.vitals ? (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5 text-center">
              <div className="rounded-xl border border-line bg-canvas-alt/30 p-3">
                <span className="text-[11px] text-ink-faint">Blood Pressure</span>
                <p className="mt-1 text-base font-bold text-ink">
                  {clinicalData.vitals.bloodPressure || "—"}
                </p>
                <span className="text-[10px] text-ink-faint">mmHg</span>
              </div>
              <div className="rounded-xl border border-line bg-canvas-alt/30 p-3">
                <span className="text-[11px] text-ink-faint">Pulse Rate</span>
                <p className="mt-1 text-base font-bold text-ink">
                  {clinicalData.vitals.pulse ? `${clinicalData.vitals.pulse}` : "—"}
                </p>
                <span className="text-[10px] text-ink-faint">bpm</span>
              </div>
              <div className="rounded-xl border border-line bg-canvas-alt/30 p-3">
                <span className="text-[11px] text-ink-faint">Temperature</span>
                <p className="mt-1 text-base font-bold text-ink">
                  {clinicalData.vitals.temperature ? `${clinicalData.vitals.temperature}` : "—"}
                </p>
                <span className="text-[10px] text-ink-faint">°C</span>
              </div>
              <div className="rounded-xl border border-line bg-canvas-alt/30 p-3">
                <span className="text-[11px] text-ink-faint">Respiratory Rate</span>
                <p className="mt-1 text-base font-bold text-ink">
                  {clinicalData.vitals.respiratoryRate ? `${clinicalData.vitals.respiratoryRate}` : "—"}
                </p>
                <span className="text-[10px] text-ink-faint">breaths/min</span>
              </div>
              <div className="rounded-xl border border-line bg-canvas-alt/30 p-3">
                <span className="text-[11px] text-ink-faint">Oxygen Saturation</span>
                <p className="mt-1 text-base font-bold text-ink">
                  {clinicalData.vitals.spo2 ? `${clinicalData.vitals.spo2}%` : "—"}
                </p>
                <span className="text-[10px] text-ink-faint">SpO2</span>
              </div>
            </div>
          ) : (
            <div className="mt-4 text-xs text-ink-faint italic">
              No vital signs were recorded for this transfer.
            </div>
          )}
        </div>

        {/* Clinical Summary & Reasoning */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-line bg-canvas p-6 shadow-sm">
            <h3 className="border-b border-line pb-3 text-sm font-semibold uppercase tracking-wider text-ink">
              Indication & Reason for Transfer
            </h3>
            <p className="mt-3 text-xs leading-relaxed text-ink whitespace-pre-wrap">
              {cleanReason || "Clinical review requested"}
            </p>
          </div>

          <div className="rounded-2xl border border-line bg-canvas p-6 shadow-sm">
            <h3 className="border-b border-line pb-3 text-sm font-semibold uppercase tracking-wider text-ink">
              Working Diagnosis & Key Findings
            </h3>
            <p className="mt-3 text-xs leading-relaxed text-ink whitespace-pre-wrap">
              {clinicalData?.diagnosis || "No specific diagnosis noted on transfer sheet."}
            </p>
          </div>

          <div className="rounded-2xl border border-line bg-canvas p-6 shadow-sm">
            <h3 className="border-b border-line pb-3 text-sm font-semibold uppercase tracking-wider text-ink">
              Current Medications & Prescriptions
            </h3>
            <p className="mt-3 text-xs leading-relaxed text-ink whitespace-pre-wrap">
              {clinicalData?.prescriptions || "None documented."}
            </p>
          </div>

          <div className="rounded-2xl border border-line bg-canvas p-6 shadow-sm">
            <h3 className="border-b border-line pb-3 text-sm font-semibold uppercase tracking-wider text-ink">
              Treatments Given Prior to Transfer
            </h3>
            <p className="mt-3 text-xs leading-relaxed text-ink whitespace-pre-wrap">
              {clinicalData?.treatments || "None documented."}
            </p>
          </div>
        </div>
      </div>
    </dialog>
  );
}
