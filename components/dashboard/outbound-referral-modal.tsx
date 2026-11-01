"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { PatientEmrSearchInput } from "@/components/dashboard/patient-emr-search-input";
import { referPatient, type CreateReferralInput } from "@/lib/patient-actions";
import { ApiError } from "@/lib/api-problem";
import { buttonClasses } from "@/components/ui/button";

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return `${error.message}${error.requestId ? ` (request ${error.requestId})` : ""}`;
  }
  return error instanceof Error ? error.message : "An unexpected error occurred.";
}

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
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <label htmlFor={htmlFor} className="block text-xs font-medium text-ink">
          {label}
          {required && <span className="ml-0.5 text-danger-500">*</span>}
        </label>
        {hint && <span className="text-[11px] text-ink-faint">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

const ctrl =
  "w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10";

export function OutboundReferralModal({
  open,
  onClose,
  onSuccess,
  defaultEmrId,
}: {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  defaultEmrId?: string;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [patientSearch, setPatientSearch] = useState(defaultEmrId || "");
  const [selectedPatient, setSelectedPatient] = useState<{
    id?: string;
    emrId: string;
    firstName: string;
    lastName: string;
    dateOfBirth?: string;
    sex?: string;
    phone?: string | null;
    bloodGroup?: string | null;
  } | null>(null);

  const [loadingPatient, setLoadingPatient] = useState(false);

  // Referral details
  const [referralType, setReferralType] = useState<"External" | "Internal">("External");
  const [priority, setPriority] = useState<"Routine" | "Urgent" | "Emergency">("Routine");
  const [targetFacility, setTargetFacility] = useState("");
  const [targetSpecialty, setTargetSpecialty] = useState("General Medicine");
  const [reason, setReason] = useState("");
  const [clinicalNotes, setClinicalNotes] = useState("");

  // Clinical snapshot (Bio-data, Vitals, Diagnosis, Treatments, Prescriptions)
  const [bloodPressure, setBloodPressure] = useState("");
  const [pulse, setPulse] = useState<string>("");
  const [temperature, setTemperature] = useState<string>("");
  const [respiratoryRate, setRespiratoryRate] = useState<string>("");
  const [spo2, setSpo2] = useState<string>("");

  const [diagnosis, setDiagnosis] = useState("");
  const [treatments, setTreatments] = useState("");
  const [prescriptions, setPrescriptions] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    if (defaultEmrId && open) {
      setPatientSearch(defaultEmrId);
      loadPatientClinicalSummary(defaultEmrId);
    }
  }, [defaultEmrId, open]);

  async function loadPatientClinicalSummary(emrId: string) {
    if (!emrId) return;
    setLoadingPatient(true);
    setError(null);
    try {
      const res = await fetch(`/api/patients/${encodeURIComponent(emrId)}/clinical-summary`);
      if (!res.ok) {
        throw new Error("Could not load clinical history for this patient.");
      }
      const data = await res.json();
      if (data.patient) {
        setSelectedPatient(data.patient);
      }
      if (data.latestVitals) {
        if (data.latestVitals.bloodPressure) setBloodPressure(data.latestVitals.bloodPressure);
        if (data.latestVitals.pulse !== null && data.latestVitals.pulse !== undefined) {
          setPulse(String(data.latestVitals.pulse));
        }
        if (data.latestVitals.temperature !== null && data.latestVitals.temperature !== undefined) {
          setTemperature(String(data.latestVitals.temperature));
        }
        if (
          data.latestVitals.respiratoryRate !== null &&
          data.latestVitals.respiratoryRate !== undefined
        ) {
          setRespiratoryRate(String(data.latestVitals.respiratoryRate));
        }
        if (data.latestVitals.spo2 !== null && data.latestVitals.spo2 !== undefined) {
          setSpo2(String(data.latestVitals.spo2));
        }
      }
      if (data.latestDiagnosis) {
        setDiagnosis(data.latestDiagnosis);
      }
      if (data.activePrescriptions) {
        setPrescriptions(data.activePrescriptions);
      }
    } catch (err) {
      console.error(err);
      // Non-fatal: user can still fill details manually
    } finally {
      setLoadingPatient(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selectedPatient) {
      setError("Please search and select a patient.");
      return;
    }
    if (!reason.trim()) {
      setError("Please provide a referral reason.");
      return;
    }
    if (referralType === "External" && !targetFacility.trim()) {
      setError("Please specify the destination hospital/facility.");
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const payload: CreateReferralInput = {
        emrId: selectedPatient.emrId,
        type: referralType,
        priority,
        targetSpecialty: targetSpecialty.trim() || null,
        targetFacility: targetFacility.trim() || null,
        referralReason: reason.trim(),
        clinicalNotes: clinicalNotes.trim() || null,
        vitals: {
          bloodPressure: bloodPressure.trim() || null,
          pulse: pulse ? Number(pulse) : null,
          temperature: temperature ? Number(temperature) : null,
          respiratoryRate: respiratoryRate ? Number(respiratoryRate) : null,
          spo2: spo2 ? Number(spo2) : null,
        },
        diagnosis: diagnosis.trim() || null,
        treatments: treatments.trim() || null,
        prescriptions: prescriptions.trim() || null,
      };

      await referPatient(payload);

      setSuccessNotice(`Outbound referral initiated for ${selectedPatient.firstName} ${selectedPatient.lastName}`);
      setTimeout(() => {
        setSuccessNotice(null);
        dialogRef.current?.close();
        onClose();
        if (onSuccess) onSuccess();
        router.refresh();
      }, 1200);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      className="backdrop:bg-black/40 backdrop:backdrop-blur-sm fixed inset-0 m-auto max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-canvas p-0 shadow-2xl ring-1 ring-black/5"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-canvas/95 px-6 py-4 backdrop-blur-sm">
        <div>
          <h2 className="text-lg font-semibold text-ink">New Outbound Patient Referral</h2>
          <p className="text-xs text-ink-faint">
            Provide patient clinical summary, vitals, diagnosis, and prescription details.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-ink-faint hover:bg-canvas-alt hover:text-ink"
        >
          ✕
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 p-6">
        {error && (
          <div className="rounded-lg border border-danger-200 bg-danger-50 p-3 text-xs text-danger-700">
            {error}
          </div>
        )}
        {successNotice && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
            {successNotice}
          </div>
        )}

        {/* 1. Patient Selection & Bio Data */}
        <div className="space-y-3 rounded-xl border border-line bg-canvas-alt/40 p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-faint">
            1. Patient & Bio Data
          </h3>
          <div className="space-y-2">
            <Field label="Search Patient (EMR ID or Name)" htmlFor="patient-search-in" required>
              <PatientEmrSearchInput
                id="patient-search-in"
                value={patientSearch}
                onChange={(val) => setPatientSearch(val)}
                onSelect={(pat) => {
                  setPatientSearch(`${pat.name} (${pat.emrId})`);
                  setSelectedPatient({
                    emrId: pat.emrId,
                    firstName: pat.name,
                    lastName: "",
                    phone: pat.phone,
                  });
                  loadPatientClinicalSummary(pat.emrId);
                }}
              />
            </Field>

            {loadingPatient && (
              <p className="text-xs text-brand-600 animate-pulse">
                Fetching patient records and latest vitals...
              </p>
            )}

            {selectedPatient && (
              <div className="mt-2 grid grid-cols-2 gap-3 rounded-lg border border-line bg-canvas p-3 text-xs sm:grid-cols-4">
                <div>
                  <span className="block text-ink-faint">Full Name</span>
                  <span className="font-medium text-ink">
                    {selectedPatient.firstName} {selectedPatient.lastName}
                  </span>
                </div>
                <div>
                  <span className="block text-ink-faint">EMR ID</span>
                  <span className="font-mono font-medium text-ink">{selectedPatient.emrId}</span>
                </div>
                <div>
                  <span className="block text-ink-faint">Sex / Age</span>
                  <span className="font-medium text-ink">
                    {selectedPatient.sex || "N/A"}
                    {selectedPatient.dateOfBirth ? ` · ${selectedPatient.dateOfBirth}` : ""}
                  </span>
                </div>
                <div>
                  <span className="block text-ink-faint">Phone</span>
                  <span className="font-medium text-ink">{selectedPatient.phone || "N/A"}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 2. Referral Destination & Routing */}
        <div className="space-y-3 rounded-xl border border-line bg-canvas-alt/40 p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-faint">
            2. Destination & Priority
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Referral Scope" htmlFor="ref-type" required>
              <select
                id="ref-type"
                value={referralType}
                onChange={(e) => setReferralType(e.target.value as any)}
                className={ctrl}
              >
                <option value="External">External (Outside Facility/Specialist Center)</option>
                <option value="Internal">Internal (Hospital Specialist Clinic)</option>
              </select>
            </Field>

            <Field label="Clinical Priority" htmlFor="ref-priority" required>
              <select
                id="ref-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as any)}
                className={ctrl}
              >
                <option value="Routine">Routine</option>
                <option value="Urgent">Urgent</option>
                <option value="Emergency">Emergency</option>
              </select>
            </Field>

            <Field label="Target Specialty" htmlFor="ref-specialty" required>
              <select
                id="ref-specialty"
                value={targetSpecialty}
                onChange={(e) => setTargetSpecialty(e.target.value)}
                className={ctrl}
              >
                <option value="General Medicine">General Medicine</option>
                <option value="Cardiology">Cardiology</option>
                <option value="Pediatrics">Pediatrics</option>
                <option value="Obstetrics & Gynecology">Obstetrics & Gynecology</option>
                <option value="General Surgery">General Surgery</option>
                <option value="Orthopedics">Orthopedics</option>
                <option value="Ophthalmology">Ophthalmology</option>
                <option value="ENT">ENT (Ear, Nose, Throat)</option>
                <option value="Dermatology">Dermatology</option>
                <option value="Neurology">Neurology</option>
                <option value="Physiotherapy">Physiotherapy</option>
                <option value="Oncology">Oncology</option>
                <option value="Nephrology">Nephrology</option>
                <option value="Psychiatry">Psychiatry</option>
              </select>
            </Field>

            <Field
              label={referralType === "External" ? "Destination Facility / Hospital" : "Destination Unit"}
              htmlFor="ref-facility"
              required={referralType === "External"}
            >
              <input
                id="ref-facility"
                type="text"
                placeholder={
                  referralType === "External"
                    ? "e.g. Lagos University Teaching Hospital (LUTH)"
                    : "e.g. Consultant Clinic 3 / Ward 2"
                }
                value={targetFacility}
                onChange={(e) => setTargetFacility(e.target.value)}
                className={ctrl}
                required={referralType === "External"}
              />
            </Field>
          </div>
        </div>

        {/* 3. Patient Vitals */}
        <div className="space-y-3 rounded-xl border border-line bg-canvas-alt/40 p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-faint">
              3. Vital Signs Snapshot
            </h3>
            <span className="text-[11px] text-ink-faint">Auto-populated or editable</span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <Field label="BP (mmHg)" htmlFor="bp">
              <input
                id="bp"
                type="text"
                placeholder="120/80"
                value={bloodPressure}
                onChange={(e) => setBloodPressure(e.target.value)}
                className={ctrl}
              />
            </Field>

            <Field label="Pulse (bpm)" htmlFor="pulse">
              <input
                id="pulse"
                type="number"
                placeholder="72"
                value={pulse}
                onChange={(e) => setPulse(e.target.value)}
                className={ctrl}
              />
            </Field>

            <Field label="Temp (°C)" htmlFor="temp">
              <input
                id="temp"
                type="number"
                step="0.1"
                placeholder="36.8"
                value={temperature}
                onChange={(e) => setTemperature(e.target.value)}
                className={ctrl}
              />
            </Field>

            <Field label="Resp Rate (/m)" htmlFor="rr">
              <input
                id="rr"
                type="number"
                placeholder="18"
                value={respiratoryRate}
                onChange={(e) => setRespiratoryRate(e.target.value)}
                className={ctrl}
              />
            </Field>

            <Field label="SpO2 (%)" htmlFor="spo2">
              <input
                id="spo2"
                type="number"
                placeholder="98"
                value={spo2}
                onChange={(e) => setSpo2(e.target.value)}
                className={ctrl}
              />
            </Field>
          </div>
        </div>

        {/* 4. Clinical Details (Reason, Diagnosis, Treatments, Prescriptions) */}
        <div className="space-y-3 rounded-xl border border-line bg-canvas-alt/40 p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-faint">
            4. Clinical Summary & Reason
          </h3>

          <Field label="Referral Reason / Clinical Indication" htmlFor="ref-reason" required>
            <textarea
              id="ref-reason"
              rows={2}
              placeholder="e.g. For tertiary cardiology evaluation of persistent chest pain and ischemic ECG changes"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className={ctrl}
              required
            />
          </Field>

          <Field label="Working Diagnosis / Key Findings" htmlFor="ref-diag">
            <input
              id="ref-diag"
              type="text"
              placeholder="e.g. Unstable Angina, Essential Hypertension"
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              className={ctrl}
            />
          </Field>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Current Prescriptions / Medications" htmlFor="ref-rx">
              <textarea
                id="ref-rx"
                rows={2}
                placeholder="e.g. Amlodipine 10mg OD, Aspirin 75mg OD, Atorvastatin 20mg Nocte"
                value={prescriptions}
                onChange={(e) => setPrescriptions(e.target.value)}
                className={ctrl}
              />
            </Field>

            <Field label="Treatments Given / Procedures Done" htmlFor="ref-tx">
              <textarea
                id="ref-tx"
                rows={2}
                placeholder="e.g. IV access established, 300mg loading dose Aspirin given, initial ECG performed"
                value={treatments}
                onChange={(e) => setTreatments(e.target.value)}
                className={ctrl}
              />
            </Field>
          </div>

          <Field label="Additional Clinical Notes / Investigations" htmlFor="ref-notes">
            <textarea
              id="ref-notes"
              rows={2}
              placeholder="Any other pertinent clinical history, lab values, or specific instructions for receiving facility"
              value={clinicalNotes}
              onChange={(e) => setClinicalNotes(e.target.value)}
              className={ctrl}
            />
          </Field>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-line pt-4">
          <button
            type="button"
            onClick={onClose}
            className={buttonClasses("secondary", "sm")}
            disabled={submitting}
          >
            Cancel
          </button>
          <button
            type="submit"
            className={buttonClasses("primary", "sm")}
            disabled={submitting}
          >
            {submitting ? "Initiating Referral..." : "Submit Outbound Referral"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
