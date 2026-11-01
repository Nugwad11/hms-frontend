"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { submitPublicReferral, type InboundReferralSubmissionInput } from "@/lib/referrals";
import { buttonClasses } from "@/components/ui/button";

const ctrl =
  "w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10";

function PublicReferralSubmissionContent() {
  const searchParams = useSearchParams();
  const companyIdParam = searchParams.get("companyId") || "";

  // 1. Referring Facility & Clinician
  const [companyName, setCompanyName] = useState("");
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
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!referrerName.trim() || !phone.trim()) {
      setError("Please provide your name and contact phone number.");
      return;
    }
    if (!reason.trim()) {
      setError("Please specify the clinical reason for the referral.");
      return;
    }
    if (!firstName.trim() || !lastName.trim() || !dateOfBirth) {
      setError("Please fill all required patient details (First name, Last name, Date of birth).");
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const payload: InboundReferralSubmissionInput = {
        companyId: companyIdParam || undefined,
        companyName: companyName.trim() || undefined,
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

      await submitPublicReferral(payload);
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit referral. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <main className="min-h-screen bg-canvas-alt/40 px-4 py-16 flex items-center justify-center">
        <div className="w-full max-w-lg rounded-2xl border border-line bg-canvas p-8 text-center shadow-xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 text-2xl">
            ✓
          </div>
          <h1 className="mt-4 text-xl font-bold text-ink">Referral Submitted Successfully</h1>
          <p className="mt-2 text-sm text-ink-soft leading-relaxed">
            Thank you, Dr. <span className="font-semibold text-ink">{referrerName}</span>. Your clinical referral for{" "}
            <span className="font-semibold text-ink">{firstName} {lastName}</span> has been received by Meridian General Hospital.
          </p>
          <p className="mt-3 text-xs text-ink-faint">
            Our medical admissions desk has been notified and patient records have been queued for intake.
          </p>
          <div className="mt-6 border-t border-line pt-4">
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setReason("");
                setFirstName("");
                setLastName("");
              }}
              className={buttonClasses("primary", "sm")}
            >
              Submit Another Referral
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-canvas-alt/30 px-4 py-10">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="rounded-2xl border border-line bg-canvas p-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-line pb-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-brand-700">
                Meridian General Hospital
              </span>
              <h1 className="text-xl font-bold text-ink">Inbound Patient Referral Portal</h1>
              <p className="mt-1 text-xs text-ink-soft">
                For referring physicians, medical directors, and healthcare partner institutions.
              </p>
            </div>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              Online Intake
            </span>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-6">
            {error && (
              <div className="rounded-lg border border-danger-200 bg-danger-50 p-3 text-xs text-danger-700">
                {error}
              </div>
            )}

            {/* 1. Referring Doctor & Institution */}
            <div className="space-y-3 rounded-xl border border-line bg-canvas-alt/40 p-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-faint">
                1. Referring Practitioner & Hospital
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="pub-comp" className="block text-xs font-medium text-ink mb-1">
                    Referring Hospital / Institution <span className="text-danger-500">*</span>
                  </label>
                  <input
                    id="pub-comp"
                    type="text"
                    placeholder="e.g. Hope Medical Centre"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className={ctrl}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="pub-ref" className="block text-xs font-medium text-ink mb-1">
                    Referring Clinician Name <span className="text-danger-500">*</span>
                  </label>
                  <input
                    id="pub-ref"
                    type="text"
                    placeholder="e.g. Dr. O. Bello"
                    value={referrerName}
                    onChange={(e) => setReferrerName(e.target.value)}
                    className={ctrl}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="pub-phone" className="block text-xs font-medium text-ink mb-1">
                    Direct Phone Number <span className="text-danger-500">*</span>
                  </label>
                  <input
                    id="pub-phone"
                    type="text"
                    placeholder="+234 803 000 0000"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className={ctrl}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="pub-priority" className="block text-xs font-medium text-ink mb-1">
                    Clinical Priority <span className="text-danger-500">*</span>
                  </label>
                  <select
                    id="pub-priority"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as any)}
                    className={ctrl}
                  >
                    <option value="Routine">Routine</option>
                    <option value="Urgent">Urgent</option>
                    <option value="Emergency">Emergency</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="pub-spec" className="block text-xs font-medium text-ink mb-1">
                    Target Specialty Requested
                  </label>
                  <select
                    id="pub-spec"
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
                </div>
              </div>
            </div>

            {/* 2. Patient Demographics */}
            <div className="space-y-3 rounded-xl border border-line bg-canvas-alt/40 p-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-faint">
                2. Patient Demographics & Contact
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="pub-first" className="block text-xs font-medium text-ink mb-1">
                    Patient First Name <span className="text-danger-500">*</span>
                  </label>
                  <input
                    id="pub-first"
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className={ctrl}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="pub-last" className="block text-xs font-medium text-ink mb-1">
                    Patient Last Name <span className="text-danger-500">*</span>
                  </label>
                  <input
                    id="pub-last"
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className={ctrl}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="pub-dob" className="block text-xs font-medium text-ink mb-1">
                    Date of Birth <span className="text-danger-500">*</span>
                  </label>
                  <input
                    id="pub-dob"
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    className={ctrl}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="pub-sex" className="block text-xs font-medium text-ink mb-1">
                    Sex <span className="text-danger-500">*</span>
                  </label>
                  <select
                    id="pub-sex"
                    value={sex}
                    onChange={(e) => setSex(e.target.value as any)}
                    className={ctrl}
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="pub-patphone" className="block text-xs font-medium text-ink mb-1">
                    Patient Phone
                  </label>
                  <input
                    id="pub-patphone"
                    type="text"
                    value={patientPhone}
                    onChange={(e) => setPatientPhone(e.target.value)}
                    className={ctrl}
                  />
                </div>

                <div>
                  <label htmlFor="pub-bg" className="block text-xs font-medium text-ink mb-1">
                    Blood Group
                  </label>
                  <select
                    id="pub-bg"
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
                </div>
              </div>
            </div>

            {/* 3. Patient Vitals */}
            <div className="space-y-3 rounded-xl border border-line bg-canvas-alt/40 p-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-faint">
                3. Latest Vital Signs
              </h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                <div>
                  <label htmlFor="pub-bp" className="block text-xs font-medium text-ink mb-1">
                    BP (mmHg)
                  </label>
                  <input
                    id="pub-bp"
                    type="text"
                    placeholder="120/80"
                    value={bloodPressure}
                    onChange={(e) => setBloodPressure(e.target.value)}
                    className={ctrl}
                  />
                </div>

                <div>
                  <label htmlFor="pub-pulse" className="block text-xs font-medium text-ink mb-1">
                    Pulse (bpm)
                  </label>
                  <input
                    id="pub-pulse"
                    type="number"
                    placeholder="72"
                    value={pulse}
                    onChange={(e) => setPulse(e.target.value)}
                    className={ctrl}
                  />
                </div>

                <div>
                  <label htmlFor="pub-temp" className="block text-xs font-medium text-ink mb-1">
                    Temp (°C)
                  </label>
                  <input
                    id="pub-temp"
                    type="number"
                    step="0.1"
                    placeholder="36.8"
                    value={temperature}
                    onChange={(e) => setTemperature(e.target.value)}
                    className={ctrl}
                  />
                </div>

                <div>
                  <label htmlFor="pub-rr" className="block text-xs font-medium text-ink mb-1">
                    Resp Rate (/m)
                  </label>
                  <input
                    id="pub-rr"
                    type="number"
                    placeholder="18"
                    value={respiratoryRate}
                    onChange={(e) => setRespiratoryRate(e.target.value)}
                    className={ctrl}
                  />
                </div>

                <div>
                  <label htmlFor="pub-spo2" className="block text-xs font-medium text-ink mb-1">
                    SpO2 (%)
                  </label>
                  <input
                    id="pub-spo2"
                    type="number"
                    placeholder="98"
                    value={spo2}
                    onChange={(e) => setSpo2(e.target.value)}
                    className={ctrl}
                  />
                </div>
              </div>
            </div>

            {/* 4. Clinical Reason & Summary */}
            <div className="space-y-3 rounded-xl border border-line bg-canvas-alt/40 p-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-faint">
                4. Clinical Indication & Management Summary
              </h2>

              <div>
                <label htmlFor="pub-reason" className="block text-xs font-medium text-ink mb-1">
                  Reason for Referral / Transfer <span className="text-danger-500">*</span>
                </label>
                <textarea
                  id="pub-reason"
                  rows={2}
                  placeholder="Primary clinical reason, presenting complaint, purpose of referral..."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className={ctrl}
                  required
                />
              </div>

              <div>
                <label htmlFor="pub-diag" className="block text-xs font-medium text-ink mb-1">
                  Working Diagnosis / Key Findings
                </label>
                <input
                  id="pub-diag"
                  type="text"
                  placeholder="Clinical diagnoses or suspected conditions..."
                  value={diagnosis}
                  onChange={(e) => setDiagnosis(e.target.value)}
                  className={ctrl}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="pub-rx" className="block text-xs font-medium text-ink mb-1">
                    Current Medications / Prescriptions
                  </label>
                  <textarea
                    id="pub-rx"
                    rows={2}
                    placeholder="Medications currently administered..."
                    value={prescriptions}
                    onChange={(e) => setPrescriptions(e.target.value)}
                    className={ctrl}
                  />
                </div>

                <div>
                  <label htmlFor="pub-tx" className="block text-xs font-medium text-ink mb-1">
                    Treatments Given Prior to Transfer
                  </label>
                  <textarea
                    id="pub-tx"
                    rows={2}
                    placeholder="Procedures done, emergency treatments given..."
                    value={treatments}
                    onChange={(e) => setTreatments(e.target.value)}
                    className={ctrl}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="pub-notes" className="block text-xs font-medium text-ink mb-1">
                  Additional Notes / Instructions
                </label>
                <textarea
                  id="pub-notes"
                  rows={2}
                  placeholder="Any pertinent lab results, imaging notes, or special handling instructions..."
                  value={clinicalNotes}
                  onChange={(e) => setClinicalNotes(e.target.value)}
                  className={ctrl}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-line pt-4">
              <button
                type="submit"
                disabled={submitting}
                className={buttonClasses("primary", "md")}
              >
                {submitting ? "Submitting Referral..." : "Submit Referral Case"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}

export default function PublicReferralSubmissionPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-canvas-alt/30 px-4 py-10">
          <div className="mx-auto max-w-3xl animate-pulse rounded-2xl border border-line bg-canvas p-6 shadow-sm">
            <div className="h-6 w-64 rounded bg-canvas-alt" />
            <div className="mt-4 h-4 w-full rounded bg-canvas-alt" />
          </div>
        </main>
      }
    >
      <PublicReferralSubmissionContent />
    </Suspense>
  );
}
