"use client";

import {
  type FormEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api-problem";
import { buttonClasses } from "@/components/ui/button";
import { formatMoney } from "@/lib/format";
import type { Allergen, Patient } from "@/lib/types";
import {
  addPatientAllergen,
  collectPatientVitals,
  deletePatient,
  payPatientOutstanding,
  referPatient,
  updatePatient,
  type VitalsResult,
} from "@/lib/patient-actions";

const ctrl =
  "w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-[0.875rem] text-ink placeholder:text-ink-faint/80 transition-colors focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10 hover:border-ink-faint disabled:bg-canvas-alt disabled:text-ink-faint";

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
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-[0.8125rem] font-medium text-ink">
        {label}
        {required && <span className="ml-0.5 text-danger-600">*</span>}
      </label>
      {children}
      {hint && <p className="text-[0.75rem] text-ink-faint">{hint}</p>}
    </div>
  );
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return `${error.message}${error.requestId ? ` (request ${error.requestId})` : ""}`;
  }
  return error instanceof Error ? error.message : "The request failed. Please try again.";
}

/* ───────────────────────────────────────────────────────── 1. COLLECT VITALS */

function calculateBmi(weightKg: number | null, heightCm: number | null): { bmi: number; label: string } | null {
  if (!weightKg || !heightCm || weightKg <= 0 || heightCm <= 0) return null;
  const heightM = heightCm / 100;
  const bmi = Number((weightKg / (heightM * heightM)).toFixed(1));
  let label = "Normal";
  if (bmi < 18.5) label = "Underweight";
  else if (bmi >= 25 && bmi < 30) label = "Overweight";
  else if (bmi >= 30) label = "Obese";
  return { bmi, label };
}

function calculateLiveEws(
  rr: number | null,
  spo2: number | null,
  temp: number | null,
  sbp: number | null,
  pulse: number | null,
  avpu: string | null,
): { score: number; band: "Low" | "Medium" | "High"; color: string } | null {
  if (rr === null && spo2 === null && temp === null && sbp === null && pulse === null) return null;

  let score = 0;
  // RR
  if (rr != null) {
    if (rr <= 8 || rr >= 25) score += 3;
    else if (rr >= 21 && rr <= 24) score += 2;
    else if (rr >= 9 && rr <= 11) score += 1;
  }
  // SpO2
  if (spo2 != null) {
    if (spo2 <= 91) score += 3;
    else if (spo2 <= 93) score += 2;
    else if (spo2 <= 95) score += 1;
  }
  // Temp
  if (temp != null) {
    if (temp <= 35.0) score += 3;
    else if (temp >= 39.1) score += 2;
    else if ((temp >= 35.1 && temp <= 36.0) || (temp >= 38.1 && temp <= 39.0)) score += 1;
  }
  // SBP
  if (sbp != null) {
    if (sbp <= 90 || sbp >= 220) score += 3;
    else if (sbp <= 100) score += 2;
    else if (sbp <= 110) score += 1;
  }
  // Pulse
  if (pulse != null) {
    if (pulse <= 40 || pulse >= 131) score += 3;
    else if (pulse >= 111 && pulse <= 130) score += 2;
    else if ((pulse >= 41 && pulse <= 50) || (pulse >= 91 && pulse <= 110)) score += 1;
  }
  // AVPU
  if (avpu != null && avpu !== "Alert") {
    score += 3;
  }

  let band: "Low" | "Medium" | "High" = "Low";
  let color = "text-emerald-700 bg-emerald-50 border-emerald-200";
  if (score >= 7) {
    band = "High";
    color = "text-danger-700 bg-danger-50 border-danger-200";
  } else if (score >= 5) {
    band = "Medium";
    color = "text-amber-700 bg-amber-50 border-amber-200";
  }

  return { score, band, color };
}

export function CollectVitalsModal({
  patient,
  open,
  onClose,
  onSuccess,
}: {
  patient: Patient;
  open: boolean;
  onClose: () => void;
  onSuccess?: (res: VitalsResult) => void;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [temp, setTemp] = useState<string>("36.7");
  const [pulse, setPulse] = useState<string>("75");
  const [systolic, setSystolic] = useState<string>("120");
  const [diastolic, setDiastolic] = useState<string>("80");
  const [rr, setRr] = useState<string>("16");
  const [spo2, setSpo2] = useState<string>("98");
  const [avpu, setAvpu] = useState<"Alert" | "Voice" | "Pain" | "Unresponsive">("Alert");
  const [weight, setWeight] = useState<string>("");
  const [height, setHeight] = useState<string>("");
  const [pain, setPain] = useState<number>(0);
  const [notes, setNotes] = useState<string>("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultNotice, setResultNotice] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const bmiData = calculateBmi(
    weight ? Number(weight) : null,
    height ? Number(height) : null,
  );

  const liveEws = calculateLiveEws(
    rr ? Number(rr) : null,
    spo2 ? Number(spo2) : null,
    temp ? Number(temp) : null,
    systolic ? Number(systolic) : null,
    pulse ? Number(pulse) : null,
    avpu,
  );

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await collectPatientVitals({
        emrId: patient.emrId,
        temperature: temp ? parseFloat(temp) : null,
        pulse: pulse ? parseInt(pulse, 10) : null,
        systolicBp: systolic ? parseInt(systolic, 10) : null,
        diastolicBp: diastolic ? parseInt(diastolic, 10) : null,
        respiratoryRate: rr ? parseInt(rr, 10) : null,
        spo2: spo2 ? parseInt(spo2, 10) : null,
        avpu,
        weightKg: weight ? parseFloat(weight) : null,
        heightCm: height ? parseFloat(height) : null,
        painScore: pain,
        notes: notes.trim() || null,
      });

      setResultNotice(`Vitals recorded successfully. Live EWS: ${res.ews?.score ?? (liveEws?.score ?? 0)} (${res.ews?.label ?? liveEws?.band})`);
      setTimeout(() => {
        setResultNotice(null);
        dialogRef.current?.close();
        onClose();
        if (onSuccess) onSuccess(res);
        router.refresh();
      }, 1000);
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
      className="backdrop:bg-black/40 backdrop:backdrop-blur-sm fixed inset-0 m-auto w-full max-w-2xl rounded-2xl bg-canvas p-0 shadow-2xl ring-1 ring-black/5"
    >
      <div className="flex items-center justify-between border-b border-line px-6 py-4">
        <div>
          <h2 className="text-lg font-semibold text-ink">Collect Patient Vitals</h2>
          <p className="text-xs text-ink-faint">
            {patient.firstName} {patient.lastName} · <span className="font-mono">{patient.emrId}</span>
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

      <form onSubmit={handleSubmit} className="space-y-5 p-6">
        {error && (
          <div className="rounded-lg border border-danger-200 bg-danger-50 p-3 text-xs text-danger-700">
            {error}
          </div>
        )}
        {resultNotice && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 font-medium">
            {resultNotice}
          </div>
        )}

        {/* Live Clinical Summary Bar */}
        <div className="grid grid-cols-2 gap-3 rounded-xl border border-line bg-canvas-alt/50 p-3.5">
          <div className="flex items-center justify-between border-r border-line pr-3">
            <div>
              <span className="block text-[0.6875rem] font-semibold uppercase tracking-wider text-ink-faint">
                Early Warning Score (EWS)
              </span>
              <span className="text-xl font-bold text-ink">
                {liveEws ? liveEws.score : "0"}{" "}
                <span className="text-xs font-normal text-ink-soft">
                  points ({liveEws ? liveEws.band : "Low"})
                </span>
              </span>
            </div>
            {liveEws && (
              <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${liveEws.color}`}>
                {liveEws.band} Risk
              </span>
            )}
          </div>
          <div className="pl-2">
            <span className="block text-[0.6875rem] font-semibold uppercase tracking-wider text-ink-faint">
              Calculated BMI
            </span>
            <span className="text-xl font-bold text-ink">
              {bmiData ? `${bmiData.bmi}` : "—"}{" "}
              <span className="text-xs font-normal text-ink-soft">
                {bmiData ? `kg/m² (${bmiData.label})` : "Enter weight & height"}
              </span>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Field label="Temp (°C)" htmlFor="v-temp" required>
            <input
              id="v-temp"
              type="number"
              step="0.1"
              value={temp}
              onChange={(e) => setTemp(e.target.value)}
              className={ctrl}
              required
            />
          </Field>
          <Field label="Pulse (bpm)" htmlFor="v-pulse" required>
            <input
              id="v-pulse"
              type="number"
              value={pulse}
              onChange={(e) => setPulse(e.target.value)}
              className={ctrl}
              required
            />
          </Field>
          <Field label="SpO2 (%)" htmlFor="v-spo2" required>
            <input
              id="v-spo2"
              type="number"
              min="50"
              max="100"
              value={spo2}
              onChange={(e) => setSpo2(e.target.value)}
              className={ctrl}
              required
            />
          </Field>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Field label="Systolic BP (mmHg)" htmlFor="v-sbp" required>
            <input
              id="v-sbp"
              type="number"
              value={systolic}
              onChange={(e) => setSystolic(e.target.value)}
              className={ctrl}
              required
            />
          </Field>
          <Field label="Diastolic BP (mmHg)" htmlFor="v-dbp" required>
            <input
              id="v-dbp"
              type="number"
              value={diastolic}
              onChange={(e) => setDiastolic(e.target.value)}
              className={ctrl}
              required
            />
          </Field>
          <Field label="Resp Rate (bpm)" htmlFor="v-rr" required>
            <input
              id="v-rr"
              type="number"
              value={rr}
              onChange={(e) => setRr(e.target.value)}
              className={ctrl}
              required
            />
          </Field>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Field label="AVPU Consciousness" htmlFor="v-avpu" required>
            <select
              id="v-avpu"
              value={avpu}
              onChange={(e) => setAvpu(e.target.value as any)}
              className={ctrl}
            >
              <option value="Alert">Alert (A)</option>
              <option value="Voice">Voice (V)</option>
              <option value="Pain">Pain (P)</option>
              <option value="Unresponsive">Unresponsive (U)</option>
            </select>
          </Field>
          <Field label="Weight (kg)" htmlFor="v-weight">
            <input
              id="v-weight"
              type="number"
              step="0.5"
              placeholder="e.g. 70"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              className={ctrl}
            />
          </Field>
          <Field label="Height (cm)" htmlFor="v-height">
            <input
              id="v-height"
              type="number"
              step="1"
              placeholder="e.g. 175"
              value={height}
              onChange={(e) => setHeight(e.target.value)}
              className={ctrl}
            />
          </Field>
        </div>

        <div>
          <label className="mb-1.5 flex items-center justify-between text-[0.8125rem] font-medium text-ink">
            <span>Pain Score (0 - 10)</span>
            <span className="font-semibold text-brand-700">{pain} / 10</span>
          </label>
          <input
            type="range"
            min="0"
            max="10"
            value={pain}
            onChange={(e) => setPain(parseInt(e.target.value, 10))}
            className="w-full accent-brand-600 cursor-pointer"
          />
          <div className="flex justify-between text-[0.6875rem] text-ink-faint">
            <span>0 (No Pain)</span>
            <span>5 (Moderate)</span>
            <span>10 (Worst Possible)</span>
          </div>
        </div>

        <Field label="Clinical Notes / Observations" htmlFor="v-notes">
          <textarea
            id="v-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Additional observations, oxygen therapy status, or patient complaints..."
            className={ctrl}
          />
        </Field>

        <div className="flex items-center justify-end gap-3 border-t border-line pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className={buttonClasses("secondary")}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className={buttonClasses("primary")}
          >
            {submitting ? "Saving Vitals..." : "Record Vitals"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

/* ───────────────────────────────────────────────────────── 2. ALLERGIES */

export function AllergyModal({
  patient,
  open,
  onClose,
}: {
  patient: Patient;
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [category, setCategory] = useState<"Drug" | "Food" | "Environmental" | "Other">("Drug");
  const [allergenName, setAllergenName] = useState("");
  const [severity, setSeverity] = useState<"Mild" | "Moderate" | "Severe">("Moderate");
  const [reaction, setReaction] = useState("");

  const [allergensList, setAllergensList] = useState<Allergen[]>(patient.allergens || []);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setAllergensList(patient.allergens || []);
  }, [patient]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  async function handleAddAllergy(e: FormEvent) {
    e.preventDefault();
    if (!allergenName.trim()) return;
    setError(null);
    setSubmitting(true);

    try {
      const added = await addPatientAllergen({
        emrId: patient.emrId,
        category,
        allergen: allergenName.trim(),
        severity,
        reaction: reaction.trim() || null,
      });

      setAllergensList((prev) => [
        ...prev,
        {
          id: added.id,
          category: added.category,
          allergen: added.allergen,
          severity: added.severity,
          reaction: added.reaction ?? "",
          recordedAt: added.recordedAt,
        },
      ]);
      setAllergenName("");
      setReaction("");
      router.refresh();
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
      className="backdrop:bg-black/40 backdrop:backdrop-blur-sm fixed inset-0 m-auto w-full max-w-xl rounded-2xl bg-canvas p-0 shadow-2xl ring-1 ring-black/5"
    >
      <div className="flex items-center justify-between border-b border-line px-6 py-4">
        <div>
          <h2 className="text-lg font-semibold text-ink">Patient Allergens</h2>
          <p className="text-xs text-ink-faint">
            {patient.firstName} {patient.lastName} · <span className="font-mono">{patient.emrId}</span>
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

      <div className="space-y-6 p-6">
        {/* Existing Allergies List */}
        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-faint">
            Active Recorded Allergies ({allergensList.length})
          </h3>
          {allergensList.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line p-4 text-center text-xs text-ink-faint">
              No allergies recorded for this patient.
            </div>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {allergensList.map((alg) => {
                const sevColor =
                  alg.severity === "Severe"
                    ? "bg-danger-50 text-danger-700 border-danger-200"
                    : alg.severity === "Moderate"
                      ? "bg-amber-50 text-amber-700 border-amber-200"
                      : "bg-canvas-alt text-ink-soft border-line";

                return (
                  <div
                    key={alg.id || alg.allergen}
                    className="flex items-start justify-between rounded-xl border border-line bg-canvas-alt/30 p-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm text-ink">{alg.allergen}</span>
                        <span className="text-[0.6875rem] font-medium text-ink-faint rounded bg-canvas-alt px-1.5 py-0.5 border border-line">
                          {alg.category}
                        </span>
                      </div>
                      {alg.reaction && (
                        <p className="mt-1 text-xs text-ink-soft">Reaction: {alg.reaction}</p>
                      )}
                    </div>
                    <span className={`rounded-full border px-2 py-0.5 text-[0.6875rem] font-medium ${sevColor}`}>
                      {alg.severity}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Add Allergy Form */}
        <form onSubmit={handleAddAllergy} className="rounded-xl border border-line bg-canvas-alt/40 p-4 space-y-3.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
            Add New Allergen
          </h3>

          {error && (
            <div className="rounded-lg border border-danger-200 bg-danger-50 p-2 text-xs text-danger-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Field label="Category" htmlFor="alg-cat" required>
              <select
                id="alg-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className={ctrl}
              >
                <option value="Drug">Drug</option>
                <option value="Food">Food</option>
                <option value="Environmental">Environmental</option>
                <option value="Other">Other</option>
              </select>
            </Field>

            <Field label="Severity" htmlFor="alg-sev" required>
              <select
                id="alg-sev"
                value={severity}
                onChange={(e) => setSeverity(e.target.value as any)}
                className={ctrl}
              >
                <option value="Mild">Mild</option>
                <option value="Moderate">Moderate</option>
                <option value="Severe">Severe (Anaphylaxis risk)</option>
              </select>
            </Field>
          </div>

          <Field label="Allergen Name" htmlFor="alg-name" required>
            <input
              id="alg-name"
              type="text"
              placeholder="e.g. Penicillin, Peanuts, Latex..."
              value={allergenName}
              onChange={(e) => setAllergenName(e.target.value)}
              className={ctrl}
              required
            />
          </Field>

          <Field label="Known Reaction" htmlFor="alg-reaction">
            <input
              id="alg-reaction"
              type="text"
              placeholder="e.g. Urticaria, swelling, wheezing, vomiting..."
              value={reaction}
              onChange={(e) => setReaction(e.target.value)}
              className={ctrl}
            />
          </Field>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={submitting || !allergenName.trim()}
              className={buttonClasses("primary", "sm")}
            >
              {submitting ? "Adding..." : "+ Add Allergy"}
            </button>
          </div>
        </form>

        <div className="flex justify-end border-t border-line pt-4">
          <button type="button" onClick={onClose} className={buttonClasses("secondary")}>
            Close
          </button>
        </div>
      </div>
    </dialog>
  );
}

/* ───────────────────────────────────────────────────────── 3. PAY OUTSTANDING */

export function PayOutstandingModal({
  patient,
  open,
  onClose,
  onSuccess,
}: {
  patient: Patient;
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [amount, setAmount] = useState<number>(patient.outstandingBalance || 0);
  const [method, setMethod] = useState("Cash");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successReceipt, setSuccessReceipt] = useState<string | null>(null);

  useEffect(() => {
    setAmount(patient.outstandingBalance || 0);
  }, [patient]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  async function handlePayment(e: FormEvent) {
    e.preventDefault();
    if (amount <= 0) {
      setError("Please specify an amount greater than 0");
      return;
    }
    setError(null);
    setSubmitting(true);

    try {
      const res = await payPatientOutstanding({
        emrId: patient.emrId,
        amount,
        method,
        reference: reference.trim() || null,
        notes: notes.trim() || null,
      });

      setSuccessReceipt(`Payment of ${formatMoney(amount)} recorded! Ref: ${res.reference}. New Balance: ${formatMoney(res.outstandingBalance)}`);
      setTimeout(() => {
        setSuccessReceipt(null);
        dialogRef.current?.close();
        onClose();
        if (onSuccess) onSuccess();
        router.refresh();
      }, 1500);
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
      className="backdrop:bg-black/40 backdrop:backdrop-blur-sm fixed inset-0 m-auto w-full max-w-lg rounded-2xl bg-canvas p-0 shadow-2xl ring-1 ring-black/5"
    >
      <div className="flex items-center justify-between border-b border-line px-6 py-4">
        <div>
          <h2 className="text-lg font-semibold text-ink">Record Patient Payment</h2>
          <p className="text-xs text-ink-faint">
            {patient.firstName} {patient.lastName} · <span className="font-mono">{patient.emrId}</span>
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

      <form onSubmit={handlePayment} className="space-y-4 p-6">
        {error && (
          <div className="rounded-lg border border-danger-200 bg-danger-50 p-3 text-xs text-danger-700">
            {error}
          </div>
        )}
        {successReceipt && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
            {successReceipt}
          </div>
        )}

        {/* Balance Display */}
        <div className="rounded-xl border border-line bg-canvas-alt/60 p-4 text-center">
          <span className="block text-xs uppercase tracking-wider text-ink-faint">
            Current Outstanding Balance
          </span>
          <span className="mt-1 block text-2xl font-bold tabular-nums text-ink">
            {formatMoney(patient.outstandingBalance)}
          </span>
        </div>

        <Field label="Payment Amount (₦)" htmlFor="pay-amt" required>
          <input
            id="pay-amt"
            type="number"
            min="1"
            step="100"
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
            className={ctrl}
            required
          />
        </Field>

        {/* Quick Amount Pills */}
        {patient.outstandingBalance > 0 && (
          <div className="flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              onClick={() => setAmount(patient.outstandingBalance)}
              className="rounded-lg border border-line px-2.5 py-1 text-ink hover:bg-canvas-alt"
            >
              Full: {formatMoney(patient.outstandingBalance)}
            </button>
            <button
              type="button"
              onClick={() => setAmount(Math.round(patient.outstandingBalance / 2))}
              className="rounded-lg border border-line px-2.5 py-1 text-ink hover:bg-canvas-alt"
            >
              50%: {formatMoney(Math.round(patient.outstandingBalance / 2))}
            </button>
            <button
              type="button"
              onClick={() => setAmount(5000)}
              className="rounded-lg border border-line px-2.5 py-1 text-ink hover:bg-canvas-alt"
            >
              ₦5,000
            </button>
            <button
              type="button"
              onClick={() => setAmount(10000)}
              className="rounded-lg border border-line px-2.5 py-1 text-ink hover:bg-canvas-alt"
            >
              ₦10,000
            </button>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Field label="Payment Method" htmlFor="pay-method" required>
            <select
              id="pay-method"
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className={ctrl}
            >
              <option value="Cash">Cash</option>
              <option value="POS / Card">POS / Card</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cheque">Cheque</option>
              <option value="Insurance Co-pay">Insurance Co-pay</option>
            </select>
          </Field>

          <Field label="Reference / POS Slip No" htmlFor="pay-ref">
            <input
              id="pay-ref"
              type="text"
              placeholder="e.g. POS-98218 / TRF-441"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              className={ctrl}
            />
          </Field>
        </div>

        <Field label="Notes / Comments" htmlFor="pay-notes">
          <input
            id="pay-notes"
            type="text"
            placeholder="e.g. Cleared bill for admission or deposit..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className={ctrl}
          />
        </Field>

        <div className="flex items-center justify-end gap-3 border-t border-line pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className={buttonClasses("secondary")}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || amount <= 0}
            className={buttonClasses("primary")}
          >
            {submitting ? "Processing..." : `Receive ${formatMoney(amount)}`}
          </button>
        </div>
      </form>
    </dialog>
  );
}

/* ───────────────────────────────────────────────────────── 4. REFER PATIENT */

export function ReferPatientModal({
  patient,
  open,
  onClose,
  onSuccess,
}: {
  patient: Patient;
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [referralType, setReferralType] = useState<"Internal" | "External">("Internal");
  const [priority, setPriority] = useState<"Routine" | "Urgent" | "Emergency">("Routine");
  const [targetSpecialty, setTargetSpecialty] = useState("General Medicine");
  const [targetFacility, setTargetFacility] = useState("");
  const [reason, setReason] = useState("");
  const [clinicalNotes, setClinicalNotes] = useState("");

  // Extended clinical package for outbound referrals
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
      // Fetch latest patient clinical summary
      fetch(`/api/patients/${encodeURIComponent(patient.emrId)}/clinical-summary`)
        .then((r) => r.json())
        .then((data) => {
          if (data.latestVitals) {
            if (data.latestVitals.bloodPressure) setBloodPressure(data.latestVitals.bloodPressure);
            if (data.latestVitals.pulse) setPulse(String(data.latestVitals.pulse));
            if (data.latestVitals.temperature) setTemperature(String(data.latestVitals.temperature));
            if (data.latestVitals.respiratoryRate) setRespiratoryRate(String(data.latestVitals.respiratoryRate));
            if (data.latestVitals.spo2) setSpo2(String(data.latestVitals.spo2));
          }
          if (data.latestDiagnosis) setDiagnosis(data.latestDiagnosis);
          if (data.activePrescriptions) setPrescriptions(data.activePrescriptions);
        })
        .catch(() => {});
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, patient.emrId]);

  async function handleReferral(e: FormEvent) {
    e.preventDefault();
    if (!reason.trim()) {
      setError("Please provide a clinical reason for the referral.");
      return;
    }
    setError(null);
    setSubmitting(true);

    try {
      await referPatient({
        emrId: patient.emrId,
        type: referralType,
        priority,
        targetSpecialty: targetSpecialty.trim() || null,
        targetFacility: referralType === "External" ? targetFacility.trim() || null : null,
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
      });

      setSuccessNotice(`Referral successfully initiated for ${patient.firstName} ${patient.lastName}`);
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
      className="backdrop:bg-black/40 backdrop:backdrop-blur-sm fixed inset-0 m-auto w-full max-w-xl rounded-2xl bg-canvas p-0 shadow-2xl ring-1 ring-black/5"
    >
      <div className="flex items-center justify-between border-b border-line px-6 py-4">
        <div>
          <h2 className="text-lg font-semibold text-ink">Clinical Referral</h2>
          <p className="text-xs text-ink-faint">
            {patient.firstName} {patient.lastName} · <span className="font-mono">{patient.emrId}</span>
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

      <form onSubmit={handleReferral} className="space-y-4 p-6">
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

        <div className="grid grid-cols-2 gap-3">
          <Field label="Referral Destination" htmlFor="ref-type" required>
            <select
              id="ref-type"
              value={referralType}
              onChange={(e) => setReferralType(e.target.value as any)}
              className={ctrl}
            >
              <option value="Internal">Internal (Hospital Specialty/Clinic)</option>
              <option value="External">External (Outside Facility)</option>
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
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Specialty / Clinic" htmlFor="ref-spec" required>
            <select
              id="ref-spec"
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
            </select>
          </Field>

          {referralType === "External" ? (
            <Field label="External Hospital / Facility" htmlFor="ref-fac" required>
              <input
                id="ref-fac"
                type="text"
                placeholder="e.g. LUTH, National Hospital..."
                value={targetFacility}
                onChange={(e) => setTargetFacility(e.target.value)}
                className={ctrl}
                required
              />
            </Field>
          ) : (
            <Field label="Target Department / Unit" htmlFor="ref-dept">
              <input
                id="ref-dept"
                type="text"
                placeholder="e.g. Ward A / Consultant Clinic 2"
                value={targetFacility}
                onChange={(e) => setTargetFacility(e.target.value)}
                className={ctrl}
              />
            </Field>
          )}
        </div>

        {/* Vitals Snapshot */}
        <div className="rounded-xl border border-line bg-canvas-alt/40 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint">
              Latest Vitals
            </span>
            <span className="text-[10px] text-ink-faint">Auto-loaded or editable</span>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 text-xs">
            <Field label="BP" htmlFor="pat-bp">
              <input
                id="pat-bp"
                type="text"
                placeholder="120/80"
                value={bloodPressure}
                onChange={(e) => setBloodPressure(e.target.value)}
                className={ctrl}
              />
            </Field>
            <Field label="Pulse" htmlFor="pat-pulse">
              <input
                id="pat-pulse"
                type="number"
                placeholder="72"
                value={pulse}
                onChange={(e) => setPulse(e.target.value)}
                className={ctrl}
              />
            </Field>
            <Field label="Temp (°C)" htmlFor="pat-temp">
              <input
                id="pat-temp"
                type="number"
                step="0.1"
                placeholder="36.8"
                value={temperature}
                onChange={(e) => setTemperature(e.target.value)}
                className={ctrl}
              />
            </Field>
            <Field label="Resp (/m)" htmlFor="pat-rr">
              <input
                id="pat-rr"
                type="number"
                placeholder="18"
                value={respiratoryRate}
                onChange={(e) => setRespiratoryRate(e.target.value)}
                className={ctrl}
              />
            </Field>
            <Field label="SpO2 (%)" htmlFor="pat-spo2">
              <input
                id="pat-spo2"
                type="number"
                placeholder="98"
                value={spo2}
                onChange={(e) => setSpo2(e.target.value)}
                className={ctrl}
              />
            </Field>
          </div>
        </div>

        {/* Diagnosis & Prescriptions snapshot */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Diagnosis / Key Findings" htmlFor="pat-diag">
            <input
              id="pat-diag"
              type="text"
              placeholder="Primary diagnosis..."
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              className={ctrl}
            />
          </Field>
          <Field label="Active Prescriptions" htmlFor="pat-rx">
            <input
              id="pat-rx"
              type="text"
              placeholder="Current medications..."
              value={prescriptions}
              onChange={(e) => setPrescriptions(e.target.value)}
              className={ctrl}
            />
          </Field>
        </div>

        <Field label="Reason for Referral" htmlFor="ref-reason" required>
          <textarea
            id="ref-reason"
            rows={2}
            placeholder="Clinical indication, diagnostic query, or treatment objective..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className={ctrl}
            required
          />
        </Field>

        <Field label="Treatments Given / Clinical Procedures" htmlFor="ref-tx">
          <input
            id="ref-tx"
            type="text"
            placeholder="Interventions performed prior to transfer..."
            value={treatments}
            onChange={(e) => setTreatments(e.target.value)}
            className={ctrl}
          />
        </Field>

        <Field label="Clinical History / Findings Summary" htmlFor="ref-notes">
          <textarea
            id="ref-notes"
            rows={2}
            placeholder="Key exam findings, current medication, and lab investigation highlights..."
            value={clinicalNotes}
            onChange={(e) => setClinicalNotes(e.target.value)}
            className={ctrl}
          />
        </Field>

        <div className="flex items-center justify-end gap-3 border-t border-line pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className={buttonClasses("secondary")}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || !reason.trim()}
            className={buttonClasses("primary")}
          >
            {submitting ? "Submitting Referral..." : "Send Referral"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

/* ───────────────────────────────────────────────────────── 5. EDIT PATIENT */

export function EditPatientModal({
  patient,
  open,
  onClose,
  onSuccess,
}: {
  patient: Patient;
  open: boolean;
  onClose: () => void;
  onSuccess?: (p: Patient) => void;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [firstName, setFirstName] = useState(patient.firstName);
  const [lastName, setLastName] = useState(patient.lastName);
  const [dateOfBirth, setDateOfBirth] = useState(patient.dateOfBirth.slice(0, 10));
  const [sex, setSex] = useState<"Male" | "Female">(patient.sex);
  const [phone, setPhone] = useState(patient.phone || "");
  const [email, setEmail] = useState(patient.email || "");
  const [bloodGroup, setBloodGroup] = useState(patient.bloodGroup || "");
  const [billingProfile, setBillingProfile] = useState<"Private" | "Insurance">(
    patient.billingProfile || "Private",
  );
  const [insurer, setInsurer] = useState(patient.insurer || "");
  const [policyNumber, setPolicyNumber] = useState(patient.policyNumber || "");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setFirstName(patient.firstName);
    setLastName(patient.lastName);
    setDateOfBirth(patient.dateOfBirth.slice(0, 10));
    setSex(patient.sex);
    setPhone(patient.phone || "");
    setEmail(patient.email || "");
    setBloodGroup(patient.bloodGroup || "");
    setBillingProfile(patient.billingProfile || "Private");
    setInsurer(patient.insurer || "");
    setPolicyNumber(patient.policyNumber || "");
  }, [patient]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  async function handleUpdate(e: FormEvent) {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim() || !dateOfBirth) {
      setError("First Name, Last Name, and Date of Birth are mandatory.");
      return;
    }
    setError(null);
    setSubmitting(true);

    try {
      const updated = await updatePatient(patient.emrId, {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        dateOfBirth,
        sex,
        phone: phone.trim() || null,
        email: email.trim() || null,
        bloodGroup: bloodGroup.trim() || null,
        billingProfile,
        insurer: billingProfile === "Insurance" ? insurer.trim() || null : null,
        policyNumber: billingProfile === "Insurance" ? policyNumber.trim() || null : null,
      });

      dialogRef.current?.close();
      onClose();
      if (onSuccess) onSuccess(updated);
      router.refresh();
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
      className="backdrop:bg-black/40 backdrop:backdrop-blur-sm fixed inset-0 m-auto w-full max-w-xl rounded-2xl bg-canvas p-0 shadow-2xl ring-1 ring-black/5"
    >
      <div className="flex items-center justify-between border-b border-line px-6 py-4">
        <div>
          <h2 className="text-lg font-semibold text-ink">Edit Patient Demographics</h2>
          <p className="text-xs text-ink-faint">
            EMR ID: <span className="font-mono">{patient.emrId}</span>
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

      <form onSubmit={handleUpdate} className="space-y-4 p-6">
        {error && (
          <div className="rounded-lg border border-danger-200 bg-danger-50 p-3 text-xs text-danger-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Field label="First Name" htmlFor="e-fname" required>
            <input
              id="e-fname"
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className={ctrl}
              required
            />
          </Field>
          <Field label="Last Name" htmlFor="e-lname" required>
            <input
              id="e-lname"
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className={ctrl}
              required
            />
          </Field>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Field label="Date of Birth" htmlFor="e-dob" required>
            <input
              id="e-dob"
              type="date"
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              className={ctrl}
              required
            />
          </Field>
          <Field label="Sex" htmlFor="e-sex" required>
            <select
              id="e-sex"
              value={sex}
              onChange={(e) => setSex(e.target.value as any)}
              className={ctrl}
            >
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
          </Field>
          <Field label="Blood Group" htmlFor="e-bg">
            <select
              id="e-bg"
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
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Phone Number" htmlFor="e-phone">
            <input
              id="e-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={ctrl}
            />
          </Field>
          <Field label="Email Address" htmlFor="e-email">
            <input
              id="e-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={ctrl}
            />
          </Field>
        </div>

        <div className="grid grid-cols-3 gap-3 border-t border-line pt-3">
          <Field label="Billing Scheme" htmlFor="e-bill" required>
            <select
              id="e-bill"
              value={billingProfile}
              onChange={(e) => setBillingProfile(e.target.value as any)}
              className={ctrl}
            >
              <option value="Private">Private</option>
              <option value="Insurance">Insurance</option>
            </select>
          </Field>
          {billingProfile === "Insurance" && (
            <>
              <Field label="HMO / Insurer" htmlFor="e-ins">
                <input
                  id="e-ins"
                  type="text"
                  placeholder="e.g. Hygeia, Reliance"
                  value={insurer}
                  onChange={(e) => setInsurer(e.target.value)}
                  className={ctrl}
                />
              </Field>
              <Field label="Policy / Enrollee #" htmlFor="e-pol">
                <input
                  id="e-pol"
                  type="text"
                  placeholder="e.g. HYG-10291"
                  value={policyNumber}
                  onChange={(e) => setPolicyNumber(e.target.value)}
                  className={ctrl}
                />
              </Field>
            </>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-line pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className={buttonClasses("secondary")}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className={buttonClasses("primary")}
          >
            {submitting ? "Saving Changes..." : "Save Demographics"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

/* ───────────────────────────────────────────────────────── 6. DELETE PATIENT */

export function DeletePatientModal({
  patient,
  open,
  onClose,
  onSuccess,
}: {
  patient: Patient;
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  async function handleDelete() {
    setError(null);
    setSubmitting(true);

    try {
      await deletePatient(patient.emrId);
      dialogRef.current?.close();
      onClose();
      if (onSuccess) onSuccess();
      router.refresh();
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
      className="backdrop:bg-black/40 backdrop:backdrop-blur-sm fixed inset-0 m-auto w-full max-w-md rounded-2xl bg-canvas p-0 shadow-2xl ring-1 ring-black/5"
    >
      <div className="flex items-center justify-between border-b border-line px-6 py-4">
        <div>
          <h2 className="text-lg font-semibold text-danger-700">Deactivate Patient Record</h2>
          <p className="text-xs text-ink-faint">
            EMR ID: <span className="font-mono">{patient.emrId}</span>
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

      <div className="space-y-4 p-6">
        {error && (
          <div className="rounded-lg border border-danger-200 bg-danger-50 p-3 text-xs text-danger-700">
            {error}
          </div>
        )}

        <div className="rounded-xl border border-line bg-canvas-alt/40 p-3 text-xs text-ink-soft">
          Are you sure you want to delete / deactivate the patient record for:
          <p className="mt-1 text-sm font-semibold text-ink">
            {patient.firstName} {patient.lastName} ({patient.emrId})
          </p>
        </div>

        {patient.outstandingBalance > 0 && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900">
            <span className="font-bold">Outstanding Balance Warning:</span> This patient still owes{" "}
            <span className="font-semibold text-amber-950 underline">{formatMoney(patient.outstandingBalance)}</span>.
            Archiving this record will prevent active queue bookings, though previous ledgers remain traceable in audit logs.
          </div>
        )}

        <p className="text-xs text-ink-faint">
          This record will be safely soft-deleted and removed from the active patient registry and appointment scheduling.
        </p>

        <div className="flex items-center justify-end gap-3 border-t border-line pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className={buttonClasses("secondary")}
          >
            Keep Record
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={submitting}
            className="rounded-lg bg-danger-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-danger-700 disabled:opacity-50"
          >
            {submitting ? "Deleting..." : "Confirm Deactivation"}
          </button>
        </div>
      </div>
    </dialog>
  );
}

/* ───────────────────────────────────────────────────────── ROW ACTIONS COMPONENT */

export function PatientRowActions({
  patient,
}: {
  patient: Patient;
}) {
  const [activeModal, setActiveModal] = useState<
    "vitals" | "allergies" | "pay" | "refer" | "edit" | "delete" | null
  >(null);

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [menuOpen]);

  return (
    <>
      <div className="flex items-center justify-end gap-1.5" ref={menuRef}>
        {/* Quick Vitals Button */}
        <button
          type="button"
          onClick={() => setActiveModal("vitals")}
          className="inline-flex items-center gap-1 rounded-md border border-line bg-canvas px-2 py-1 text-[0.75rem] font-medium text-ink hover:border-brand-500 hover:text-brand-600 transition-colors"
          title="Collect vitals & EWS"
        >
          <span className="text-brand-600">🫀</span> Vitals
        </button>

        {/* Quick Pay Button if patient has an outstanding balance */}
        {patient.outstandingBalance > 0 && (
          <button
            type="button"
            onClick={() => setActiveModal("pay")}
            className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 py-1 text-[0.75rem] font-semibold text-amber-800 hover:bg-amber-100 transition-colors"
            title="Pay outstanding balance"
          >
            <span>₦</span> Pay
          </button>
        )}

        {/* Dropdown Menu Trigger */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-line bg-canvas text-ink-soft hover:bg-canvas-alt hover:text-ink transition-colors"
            aria-label="Patient actions"
          >
            •••
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-full z-50 mt-1 w-44 rounded-xl border border-line bg-canvas py-1 shadow-xl ring-1 ring-black/5 text-[0.8125rem]">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setActiveModal("vitals");
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-ink hover:bg-canvas-alt"
              >
                <span>🫀</span> Collect Vitals
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setActiveModal("allergies");
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-ink hover:bg-canvas-alt"
              >
                <span>⚠️</span> Allergies ({patient.allergens.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setActiveModal("pay");
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-ink hover:bg-canvas-alt"
              >
                <span>💳</span> Pay Outstanding
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setActiveModal("refer");
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-ink hover:bg-canvas-alt"
              >
                <span>↗️</span> Refer Patient
              </button>
              <div className="my-1 border-t border-line" />
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setActiveModal("edit");
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-ink hover:bg-canvas-alt"
              >
                <span>✏️</span> Edit Demographics
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setActiveModal("delete");
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-danger-600 hover:bg-danger-50"
              >
                <span>🗑️</span> Delete Patient
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Render Appropriate Modal */}
      {activeModal === "vitals" && (
        <CollectVitalsModal
          patient={patient}
          open={true}
          onClose={() => setActiveModal(null)}
        />
      )}
      {activeModal === "allergies" && (
        <AllergyModal
          patient={patient}
          open={true}
          onClose={() => setActiveModal(null)}
        />
      )}
      {activeModal === "pay" && (
        <PayOutstandingModal
          patient={patient}
          open={true}
          onClose={() => setActiveModal(null)}
        />
      )}
      {activeModal === "refer" && (
        <ReferPatientModal
          patient={patient}
          open={true}
          onClose={() => setActiveModal(null)}
        />
      )}
      {activeModal === "edit" && (
        <EditPatientModal
          patient={patient}
          open={true}
          onClose={() => setActiveModal(null)}
        />
      )}
      {activeModal === "delete" && (
        <DeletePatientModal
          patient={patient}
          open={true}
          onClose={() => setActiveModal(null)}
        />
      )}
    </>
  );
}
