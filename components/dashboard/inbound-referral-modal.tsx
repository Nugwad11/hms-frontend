"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { ReferralCompany } from "@/lib/types";
import { createInboundReferral, type InboundReferralSubmissionInput } from "@/lib/referrals";
import { ApiError } from "@/lib/api-problem";
import { buttonClasses } from "@/components/ui/button";

const ctrl =
  "w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10";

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

export function InboundReferralModal({
  open,
  onClose,
  onSuccess,
  companies = [],
}: {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  companies?: ReferralCompany[];
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);

  // 1. Referring Facility & Clinician
  const [selectedCompanyId, setSelectedCompanyId] = useState("");
  const [customCompanyName, setCustomCompanyName] = useState("");
  const [referrerName, setReferrerName] = useState("");
  const [phone, setPhone] = useState("");
  const [priority, setPriority] = useState<"Routine" | "Urgent" | "Emergency">("Routine");
  const [specialty, setSpecialty] = useState("General Medicine");

  // 2. Incoming Patient Bio-Data
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [sex, setSex] = useState<"Male" | "Female">("Male");
  const [patientPhone, setPatientPhone] = useState("");
  const [patientEmail, setPatientEmail] = useState("");
  const [patientAddress, setPatientAddress] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [billingProfile, setBillingProfile] = useState<"Private" | "Insurance">("Private");
  const [insurer, setInsurer] = useState("");
  const [policyNumber, setPolicyNumber] = useState("");

  // 3. Clinical Vitals
  const [bloodPressure, setBloodPressure] = useState("");
  const [pulse, setPulse] = useState("");
  const [temperature, setTemperature] = useState("");
  const [respiratoryRate, setRespiratoryRate] = useState("");
  const [spo2, setSpo2] = useState("");

  // 4. Clinical Details
  const [reason, setReason] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [treatments, setTreatments] = useState("");
  const [prescriptions, setPrescriptions] = useState("");
  const [clinicalNotes, setClinicalNotes] = useState("");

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

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!referrerName.trim() || !phone.trim()) {
      setError("Please provide the referrer name and contact phone.");
      return;
    }
    if (!reason.trim()) {
      setError("Please provide the clinical reason for the referral.");
      return;
    }
    if (!firstName.trim() || !lastName.trim() || !dateOfBirth) {
      setError("Please fill required patient details (First name, Last name, Date of birth).");
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const payload: InboundReferralSubmissionInput = {
        companyId: selectedCompanyId || undefined,
        companyName: selectedCompanyId
          ? companies.find((c) => c.id === selectedCompanyId)?.name
          : customCompanyName.trim() || undefined,
        referrerName: referrerName.trim(),
        phone: phone.trim(),
        priority,
        specialty,
        reason: reason.trim(),
        clinicalNotes: clinicalNotes.trim() || undefined,
        patient: {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          dateOfBirth,
          sex,
          phone: patientPhone.trim() || undefined,
          email: patientEmail.trim() || undefined,
          address: patientAddress.trim() || undefined,
          bloodGroup: bloodGroup.trim() || undefined,
          billingProfile,
          insurer: insurer.trim() || undefined,
          policyNumber: policyNumber.trim() || undefined,
        },
        vitals: {
          bloodPressure: bloodPressure.trim() || null,
          pulse: pulse ? Number(pulse) : null,
          temperature: temperature ? Number(temperature) : null,
          respiratoryRate: respiratoryRate ? Number(respiratoryRate) : null,
          spo2: spo2 ? Number(spo2) : null,
        },
        diagnosis: diagnosis.trim() || undefined,
        treatments: treatments.trim() || undefined,
        prescriptions: prescriptions.trim() || undefined,
      };

      await createInboundReferral(payload);

      setSuccessNotice(`Inbound referral registered and patient enrolled successfully.`);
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
          <h2 className="text-lg font-semibold text-ink">Accept Inbound Referral</h2>
          <p className="text-xs text-ink-faint">
            Enroll a new referred patient with complete bio-data, vital signs, diagnosis, and medical history.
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

        {/* 1. Referring Facility & Clinician */}
        <div className="space-y-3 rounded-xl border border-line bg-canvas-alt/40 p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-faint">
            1. Referring Facility & Clinician
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Referring Facility / Partner" htmlFor="in-comp">
              <select
                id="in-comp"
                value={selectedCompanyId}
                onChange={(e) => setSelectedCompanyId(e.target.value)}
                className={ctrl}
              >
                <option value="">Other / Unregistered Facility</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>

            {!selectedCompanyId && (
              <Field label="Facility Name (if not in directory)" htmlFor="in-comp-custom">
                <input
                  id="in-comp-custom"
                  type="text"
                  placeholder="e.g. Hope Specialist Clinic"
                  value={customCompanyName}
                  onChange={(e) => setCustomCompanyName(e.target.value)}
                  className={ctrl}
                />
              </Field>
            )}

            <Field label="Referring Clinician / Doctor" htmlFor="in-doc" required>
              <input
                id="in-doc"
                type="text"
                placeholder="e.g. Dr. K. Adeleke"
                value={referrerName}
                onChange={(e) => setReferrerName(e.target.value)}
                className={ctrl}
                required
              />
            </Field>

            <Field label="Contact Phone" htmlFor="in-phone" required>
              <input
                id="in-phone"
                type="text"
                placeholder="+234 802 000 0000"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={ctrl}
                required
              />
            </Field>

            <Field label="Clinical Priority" htmlFor="in-priority" required>
              <select
                id="in-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as any)}
                className={ctrl}
              >
                <option value="Routine">Routine</option>
                <option value="Urgent">Urgent</option>
                <option value="Emergency">Emergency</option>
              </select>
            </Field>

            <Field label="Target Specialty / Department" htmlFor="in-spec">
              <select
                id="in-spec"
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                className={ctrl}
              >
                <option value="General Medicine">General Medicine</option>
                <option value="Cardiology">Cardiology</option>
                <option value="Pediatrics">Pediatrics</option>
                <option value="Obstetrics & Gynecology">Obstetrics & Gynecology</option>
                <option value="General Surgery">General Surgery</option>
                <option value="Orthopedics">Orthopedics</option>
                <option value="Ophthalmology">Ophthalmology</option>
                <option value="ENT">ENT</option>
                <option value="Dermatology">Dermatology</option>
                <option value="Neurology">Neurology</option>
                <option value="Physiotherapy">Physiotherapy</option>
                <option value="Oncology">Oncology</option>
              </select>
            </Field>
          </div>
        </div>

        {/* 2. Patient Bio-Data */}
        <div className="space-y-3 rounded-xl border border-line bg-canvas-alt/40 p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-faint">
            2. Patient Bio-Data (New Enrollment)
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="First Name" htmlFor="p-first" required>
              <input
                id="p-first"
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className={ctrl}
                required
              />
            </Field>

            <Field label="Last Name" htmlFor="p-last" required>
              <input
                id="p-last"
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className={ctrl}
                required
              />
            </Field>

            <Field label="Date of Birth" htmlFor="p-dob" required>
              <input
                id="p-dob"
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className={ctrl}
                required
              />
            </Field>

            <Field label="Sex" htmlFor="p-sex" required>
              <select
                id="p-sex"
                value={sex}
                onChange={(e) => setSex(e.target.value as any)}
                className={ctrl}
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </Field>

            <Field label="Phone Number" htmlFor="p-phone">
              <input
                id="p-phone"
                type="text"
                value={patientPhone}
                onChange={(e) => setPatientPhone(e.target.value)}
                className={ctrl}
              />
            </Field>

            <Field label="Blood Group" htmlFor="p-bg">
              <select
                id="p-bg"
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className={ctrl}
              >
                <option value="">Unknown</option>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
              </select>
            </Field>

            <Field label="Billing Profile" htmlFor="p-bill">
              <select
                id="p-bill"
                value={billingProfile}
                onChange={(e) => setBillingProfile(e.target.value as any)}
                className={ctrl}
              >
                <option value="Private">Private / Self-Pay</option>
                <option value="Insurance">Health Insurance / HMO</option>
              </select>
            </Field>

            {billingProfile === "Insurance" && (
              <>
                <Field label="Insurer / HMO Name" htmlFor="p-ins">
                  <input
                    id="p-ins"
                    type="text"
                    value={insurer}
                    onChange={(e) => setInsurer(e.target.value)}
                    className={ctrl}
                  />
                </Field>
                <Field label="Policy / Enrollee Number" htmlFor="p-pol">
                  <input
                    id="p-pol"
                    type="text"
                    value={policyNumber}
                    onChange={(e) => setPolicyNumber(e.target.value)}
                    className={ctrl}
                  />
                </Field>
              </>
            )}
          </div>
        </div>

        {/* 3. Patient Vitals */}
        <div className="space-y-3 rounded-xl border border-line bg-canvas-alt/40 p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-faint">
            3. Incoming Vital Signs
          </h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <Field label="BP (mmHg)" htmlFor="in-bp">
              <input
                id="in-bp"
                type="text"
                placeholder="120/80"
                value={bloodPressure}
                onChange={(e) => setBloodPressure(e.target.value)}
                className={ctrl}
              />
            </Field>

            <Field label="Pulse (bpm)" htmlFor="in-pulse">
              <input
                id="in-pulse"
                type="number"
                placeholder="72"
                value={pulse}
                onChange={(e) => setPulse(e.target.value)}
                className={ctrl}
              />
            </Field>

            <Field label="Temp (°C)" htmlFor="in-temp">
              <input
                id="in-temp"
                type="number"
                step="0.1"
                placeholder="36.8"
                value={temperature}
                onChange={(e) => setTemperature(e.target.value)}
                className={ctrl}
              />
            </Field>

            <Field label="Resp Rate (/m)" htmlFor="in-rr">
              <input
                id="in-rr"
                type="number"
                placeholder="18"
                value={respiratoryRate}
                onChange={(e) => setRespiratoryRate(e.target.value)}
                className={ctrl}
              />
            </Field>

            <Field label="SpO2 (%)" htmlFor="in-spo2">
              <input
                id="in-spo2"
                type="number"
                placeholder="98"
                value={spo2}
                onChange={(e) => setSpo2(e.target.value)}
                className={ctrl}
              />
            </Field>
          </div>
        </div>

        {/* 4. Clinical Details */}
        <div className="space-y-3 rounded-xl border border-line bg-canvas-alt/40 p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-faint">
            4. Clinical Reason & Summary
          </h3>

          <Field label="Reason for Transfer / Consultation" htmlFor="in-reason" required>
            <textarea
              id="in-reason"
              rows={2}
              placeholder="Clinical reason, purpose of referral, presenting symptoms..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className={ctrl}
              required
            />
          </Field>

          <Field label="Working Diagnosis / Key Findings" htmlFor="in-diag">
            <input
              id="in-diag"
              type="text"
              placeholder="Diagnoses or suspected conditions..."
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              className={ctrl}
            />
          </Field>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Current Prescriptions / Medications" htmlFor="in-rx">
              <textarea
                id="in-rx"
                rows={2}
                placeholder="Active drugs, dosages, frequencies..."
                value={prescriptions}
                onChange={(e) => setPrescriptions(e.target.value)}
                className={ctrl}
              />
            </Field>

            <Field label="Treatments Given Prior to Transfer" htmlFor="in-tx">
              <textarea
                id="in-tx"
                rows={2}
                placeholder="Medications administered, procedures done..."
                value={treatments}
                onChange={(e) => setTreatments(e.target.value)}
                className={ctrl}
              />
            </Field>
          </div>

          <Field label="Additional Clinical Notes" htmlFor="in-notes">
            <textarea
              id="in-notes"
              rows={2}
              placeholder="Lab investigations, surgical history, or special care requirements..."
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
            {submitting ? "Processing..." : "Accept & Enroll Patient"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
