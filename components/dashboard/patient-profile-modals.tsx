"use client";

import {
  type FormEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api-problem";
import { buttonClasses } from "@/components/ui/button";
import type { Patient } from "@/lib/types";
import {
  createPatientClinicalTask,
  createPatientDocument,
  createPatientEncounter,
  createPatientImagingRequest,
  createPatientLabRequest,
  createPatientMarEntry,
  createPatientMedicalHistory,
  createPatientPhysiotherapy,
  createPatientPrescription,
  createPatientSpecialEvent,
  upsertPatientAntenatal,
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

function ModalDialog({
  open,
  onClose,
  title,
  description,
  children,
  maxWidth = "max-w-xl",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  maxWidth?: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open) {
      if (!el.open) el.showModal();
    } else if (el.open) {
      el.close();
    }
  }, [open]);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    const handleCancel = (e: Event) => {
      e.preventDefault();
      onClose();
    };
    el.addEventListener("cancel", handleCancel);
    return () => el.removeEventListener("cancel", handleCancel);
  }, [onClose]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      className={`fixed inset-0 z-50 m-auto w-full ${maxWidth} rounded-2xl border border-line bg-canvas p-0 shadow-2xl backdrop:bg-ink/50 backdrop:backdrop-blur-sm`}
    >
      <div className="flex items-center justify-between border-b border-line px-6 py-4">
        <div>
          <h2 className="text-lg font-semibold text-ink">{title}</h2>
          {description && <p className="text-[0.8125rem] text-ink-faint">{description}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-ink-faint hover:bg-canvas-alt hover:text-ink transition-colors"
          aria-label="Close dialog"
        >
          ✕
        </button>
      </div>
      <div className="max-h-[80vh] overflow-y-auto px-6 py-5">{children}</div>
    </dialog>
  );
}

/* ─────────────────────────────────────────────────── 1. START ENCOUNTER */
export function StartPatientEncounterModal({
  open,
  onClose,
  patient,
}: {
  open: boolean;
  onClose: () => void;
  patient: Patient;
}) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [clinic, setClinic] = useState("General Outpatient Clinic");
  const [encounterType, setEncounterType] = useState<
    "Regular visit" | "Follow up visit" | "Investigation review"
  >("Regular visit");
  const [scheduledAt, setScheduledAt] = useState(() =>
    new Date().toISOString().slice(0, 16),
  );

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await createPatientEncounter({
        patient: patient.emrId,
        clinic: clinic.trim() || undefined,
        encounterType,
        scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : undefined,
      });
      onClose();
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Start Encounter"
      description={`Open a new medical consultation for ${patient.firstName} ${patient.lastName}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg bg-danger-50 p-3 text-[0.8125rem] text-danger-700">
            {error}
          </div>
        )}

        <div className="rounded-lg bg-canvas-alt p-3 text-[0.8125rem] text-ink-soft">
          <p className="font-medium text-ink">
            {patient.firstName} {patient.lastName} ({patient.emrId})
          </p>
          <p className="text-[0.75rem] text-ink-faint">
            Sex: {patient.sex} · Blood Group: {patient.bloodGroup} · Scheme: {patient.billingProfile}
          </p>
        </div>

        <Field label="Clinic" htmlFor="enc-clinic" required>
          <select
            id="enc-clinic"
            value={clinic}
            onChange={(e) => setClinic(e.target.value)}
            className={ctrl}
            required
          >
            <option value="General Outpatient Clinic">General Outpatient Clinic (GOPD)</option>
            <option value="Internal Medicine Clinic">Internal Medicine Clinic</option>
            <option value="Cardiology Clinic">Cardiology Clinic</option>
            <option value="Antenatal Clinic">Antenatal Clinic</option>
            <option value="Pediatric Clinic">Pediatric Clinic</option>
            <option value="Accident & Emergency">Accident &amp; Emergency (A&amp;E)</option>
            <option value="Surgical Clinic">Surgical Clinic</option>
            <option value="Dental Clinic">Dental Clinic</option>
            <option value="Eye Clinic">Eye Clinic</option>
          </select>
        </Field>

        <Field label="Encounter Type" htmlFor="enc-type" required>
          <select
            id="enc-type"
            value={encounterType}
            onChange={(e) => setEncounterType(e.target.value as any)}
            className={ctrl}
            required
          >
            <option value="Regular visit">Regular visit</option>
            <option value="Follow up visit">Follow up visit</option>
            <option value="Investigation review">Investigation review</option>
          </select>
        </Field>

        <Field label="Date & Time" htmlFor="enc-date" required>
          <input
            id="enc-date"
            type="datetime-local"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
            className={ctrl}
            required
          />
        </Field>

        <div className="mt-6 flex justify-end gap-3 border-t border-line pt-4">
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
            {submitting ? "Opening..." : "Start Encounter"}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}

/* ────────────────────────────────────────────── 2. SCHEDULE CLINICAL TASK */
export function ScheduleClinicalTaskModal({
  open,
  onClose,
  patient,
}: {
  open: boolean;
  onClose: () => void;
  patient: Patient;
}) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [category, setCategory] = useState<
    | "Temperature"
    | "Blood pressure"
    | "Pulse"
    | "Respiratory rate"
    | "Oxygen saturation"
    | "Weight"
    | "Fluid balance"
    | "Medication"
  >("Temperature");
  const [taskCount, setTaskCount] = useState(4);
  const [interval, setInterval] = useState("4 hourly");
  const [startsAt, setStartsAt] = useState(() => new Date().toISOString().slice(0, 16));

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const minutes = interval.includes("2 hourly")
        ? 120
        : interval.includes("4 hourly")
        ? 240
        : interval.includes("6 hourly")
        ? 360
        : interval.includes("8 hourly")
        ? 480
        : interval.includes("12 hourly")
        ? 720
        : 1440;

      await createPatientClinicalTask({
        patient: patient.emrId,
        category,
        taskCount: Number(taskCount),
        interval,
        intervalMinutes: minutes,
        startsAt: startsAt ? new Date(startsAt).toISOString() : undefined,
      });
      onClose();
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Schedule Clinical Task"
      description={`Set an observation or medication round for ${patient.firstName} ${patient.lastName}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg bg-danger-50 p-3 text-[0.8125rem] text-danger-700">
            {error}
          </div>
        )}

        <Field label="Category" htmlFor="task-cat" required>
          <select
            id="task-cat"
            value={category}
            onChange={(e) => setCategory(e.target.value as any)}
            className={ctrl}
            required
          >
            <option value="Temperature">Temperature</option>
            <option value="Blood pressure">Blood pressure</option>
            <option value="Pulse">Pulse</option>
            <option value="Respiratory rate">Respiratory rate</option>
            <option value="Oxygen saturation">Oxygen saturation</option>
            <option value="Weight">Weight</option>
            <option value="Fluid balance">Fluid balance</option>
            <option value="Medication">Medication</option>
          </select>
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Task Count" htmlFor="task-count" required>
            <input
              id="task-count"
              type="number"
              min={1}
              max={50}
              value={taskCount}
              onChange={(e) => setTaskCount(Number(e.target.value))}
              className={ctrl}
              required
            />
          </Field>

          <Field label="Interval" htmlFor="task-interval" required>
            <select
              id="task-interval"
              value={interval}
              onChange={(e) => setInterval(e.target.value)}
              className={ctrl}
              required
            >
              <option value="2 hourly">2 hourly</option>
              <option value="4 hourly">4 hourly</option>
              <option value="6 hourly">6 hourly</option>
              <option value="8 hourly">8 hourly</option>
              <option value="12 hourly">12 hourly</option>
              <option value="Daily">Daily</option>
            </select>
          </Field>
        </div>

        <Field label="Start Time" htmlFor="task-start" required>
          <input
            id="task-start"
            type="datetime-local"
            value={startsAt}
            onChange={(e) => setStartsAt(e.target.value)}
            className={ctrl}
            required
          />
        </Field>

        <div className="mt-6 flex justify-end gap-3 border-t border-line pt-4">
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
            {submitting ? "Scheduling..." : "Schedule Task"}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}

/* ─────────────────────────────────────────────── 3. SPECIAL EVENT */
export function RecordSpecialEventModal({
  open,
  onClose,
  patient,
}: {
  open: boolean;
  onClose: () => void;
  patient: Patient;
}) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [at, setAt] = useState(() => new Date().toISOString().slice(0, 16));

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || !details.trim()) {
      setError("Please provide both an event title and details.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await createPatientSpecialEvent({
        patient: patient.emrId,
        title: title.trim(),
        details: details.trim(),
        at: at ? new Date(at).toISOString() : undefined,
      });
      onClose();
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Record Special Event"
      description={`Record an unscheduled clinical observation or incident for ${patient.firstName} ${patient.lastName}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg bg-danger-50 p-3 text-[0.8125rem] text-danger-700">
            {error}
          </div>
        )}

        <Field label="Event Title" htmlFor="event-title" required>
          <input
            id="event-title"
            type="text"
            placeholder="e.g. Patient experienced sudden vertigo after ambulation"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={ctrl}
            required
          />
        </Field>

        <Field label="Details" htmlFor="event-details" required>
          <textarea
            id="event-details"
            rows={4}
            placeholder="Describe the clinical presentation, immediate actions taken and patient outcome..."
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            className={ctrl}
            required
          />
        </Field>

        <Field label="Observed At" htmlFor="event-at" required>
          <input
            id="event-at"
            type="datetime-local"
            value={at}
            onChange={(e) => setAt(e.target.value)}
            className={ctrl}
            required
          />
        </Field>

        <div className="mt-6 flex justify-end gap-3 border-t border-line pt-4">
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
            {submitting ? "Saving..." : "Record Event"}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}

/* ──────────────────────────────────────────────────────── 4. ADD MAR */
export function AddMarModal({
  open,
  onClose,
  patient,
}: {
  open: boolean;
  onClose: () => void;
  patient: Patient;
}) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [drug, setDrug] = useState("");
  const [strength, setStrength] = useState("500mg");
  const [frequency, setFrequency] = useState("TDS");
  const [route, setRoute] = useState("Oral");
  const [dueAt, setDueAt] = useState(() => new Date().toISOString().slice(0, 16));
  const [status, setStatus] = useState<"Due" | "Administered" | "Not administered">("Due");
  const [doseGiven, setDoseGiven] = useState("");
  const [comment, setComment] = useState("");
  const [prn, setPrn] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!drug.trim()) {
      setError("Please specify the drug name.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await createPatientMarEntry({
        patient: patient.emrId,
        drug: drug.trim(),
        strength: strength.trim() || undefined,
        frequency,
        route,
        dueAt: dueAt ? new Date(dueAt).toISOString() : undefined,
        status,
        doseGiven: doseGiven.trim() || undefined,
        comment: comment.trim() || undefined,
        prn,
        timesGiven: status === "Administered" ? 1 : 0,
      });
      onClose();
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Add MAR Entry"
      description={`Record medication administration for ${patient.firstName} ${patient.lastName}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg bg-danger-50 p-3 text-[0.8125rem] text-danger-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <Field label="Drug" htmlFor="mar-drug" required>
            <input
              id="mar-drug"
              type="text"
              placeholder="e.g. Paracetamol, Ceftriaxone"
              value={drug}
              onChange={(e) => setDrug(e.target.value)}
              className={ctrl}
              required
            />
          </Field>

          <Field label="Strength" htmlFor="mar-strength">
            <input
              id="mar-strength"
              type="text"
              placeholder="e.g. 500mg, 1g"
              value={strength}
              onChange={(e) => setStrength(e.target.value)}
              className={ctrl}
            />
          </Field>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <Field label="Route" htmlFor="mar-route" required>
            <select
              id="mar-route"
              value={route}
              onChange={(e) => setRoute(e.target.value)}
              className={ctrl}
              required
            >
              <option value="Oral">Oral</option>
              <option value="IV">IV</option>
              <option value="IM">IM</option>
              <option value="Subcutaneous">Subcutaneous</option>
              <option value="Topical">Topical</option>
              <option value="Inhalation">Inhalation</option>
              <option value="Rectal">Rectal</option>
            </select>
          </Field>

          <Field label="Frequency" htmlFor="mar-freq" required>
            <select
              id="mar-freq"
              value={frequency}
              onChange={(e) => setFrequency(e.target.value)}
              className={ctrl}
              required
            >
              <option value="OD">OD (Once daily)</option>
              <option value="BD">BD (Twice daily)</option>
              <option value="TDS">TDS (3x daily)</option>
              <option value="QDS">QDS (4x daily)</option>
              <option value="PRN">PRN (As needed)</option>
              <option value="STAT">STAT (Immediately)</option>
            </select>
          </Field>

          <Field label="Due At" htmlFor="mar-due" required>
            <input
              id="mar-due"
              type="datetime-local"
              value={dueAt}
              onChange={(e) => setDueAt(e.target.value)}
              className={ctrl}
              required
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Status" htmlFor="mar-status" required>
            <select
              id="mar-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as any)}
              className={ctrl}
              required
            >
              <option value="Due">Due</option>
              <option value="Administered">Administered</option>
              <option value="Not administered">Not administered</option>
            </select>
          </Field>

          <Field label="Dose Given" htmlFor="mar-dose">
            <input
              id="mar-dose"
              type="text"
              placeholder="e.g. 1000mg (2 tabs)"
              value={doseGiven}
              onChange={(e) => setDoseGiven(e.target.value)}
              className={ctrl}
            />
          </Field>
        </div>

        <Field label="Clinical Comment" htmlFor="mar-comment">
          <input
            id="mar-comment"
            type="text"
            placeholder="e.g. Given with water after food"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className={ctrl}
          />
        </Field>

        <label className="flex items-center gap-2 text-[0.8125rem] text-ink cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={prn}
            onChange={(e) => setPrn(e.target.checked)}
            className="size-4 rounded border-line-input text-brand-600 focus:ring-brand-500/20"
          />
          <span>PRN (Prescribed as needed)</span>
        </label>

        <div className="mt-6 flex justify-end gap-3 border-t border-line pt-4">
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
            {submitting ? "Saving..." : "Add MAR"}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}

/* ──────────────────────────────────────────────────────── 5. LAB REQUEST */
export function NewLabRequestModal({
  open,
  onClose,
  patient,
}: {
  open: boolean;
  onClose: () => void;
  patient: Patient;
}) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [testName, setTestName] = useState("Full Blood Count (FBC)");
  const [panel, setPanel] = useState("Hematology Panel");
  const [priority, setPriority] = useState<"Routine" | "Urgent" | "STAT">("Routine");
  const [clinicalNotes, setClinicalNotes] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!testName.trim()) {
      setError("Please select or enter the test name.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await createPatientLabRequest({
        patient: patient.emrId,
        testName: testName.trim(),
        panel: panel.trim() || undefined,
        priority,
        clinicalNotes: clinicalNotes.trim() || undefined,
      });
      onClose();
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="New Laboratory Request"
      description={`Order a lab investigation for ${patient.firstName} ${patient.lastName}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg bg-danger-50 p-3 text-[0.8125rem] text-danger-700">
            {error}
          </div>
        )}

        <Field label="Investigation / Test" htmlFor="lab-test" required>
          <select
            id="lab-test"
            value={testName}
            onChange={(e) => {
              const val = e.target.value;
              setTestName(val);
              if (val.includes("Blood Count")) setPanel("Hematology Panel");
              else if (val.includes("Electrolytes") || val.includes("Liver"))
                setPanel("Clinical Chemistry");
              else if (val.includes("Malaria") || val.includes("Urinalysis"))
                setPanel("Microbiology");
              else setPanel("General Laboratory");
            }}
            className={ctrl}
            required
          >
            <option value="Full Blood Count (FBC)">Full Blood Count (FBC)</option>
            <option value="Liver Function Tests (LFT)">Liver Function Tests (LFT)</option>
            <option value="Electrolytes, Urea & Creatinine (E/U/Cr)">
              Electrolytes, Urea &amp; Creatinine (E/U/Cr)
            </option>
            <option value="Lipid Profile">Lipid Profile</option>
            <option value="Fasting Blood Glucose">Fasting Blood Glucose</option>
            <option value="Urinalysis (Microscopy & Culture)">
              Urinalysis (Microscopy &amp; Culture)
            </option>
            <option value="Malaria Parasite (RDT / Film)">
              Malaria Parasite (RDT / Film)
            </option>
            <option value="Widal Agglutination Test">Widal Agglutination Test</option>
            <option value="Stool Microscopy, Culture & Sensitivity">
              Stool Microscopy, Culture &amp; Sensitivity
            </option>
            <option value="Serum HCG (Pregnancy Test)">Serum HCG (Pregnancy Test)</option>
          </select>
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Panel" htmlFor="lab-panel">
            <input
              id="lab-panel"
              type="text"
              value={panel}
              onChange={(e) => setPanel(e.target.value)}
              className={ctrl}
            />
          </Field>

          <Field label="Priority" htmlFor="lab-priority" required>
            <select
              id="lab-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as any)}
              className={ctrl}
              required
            >
              <option value="Routine">Routine</option>
              <option value="Urgent">Urgent</option>
              <option value="STAT">STAT (Emergency)</option>
            </select>
          </Field>
        </div>

        <Field label="Clinical Notes / Indication" htmlFor="lab-notes">
          <textarea
            id="lab-notes"
            rows={3}
            placeholder="Relevant symptoms, suspected diagnosis or clinical question..."
            value={clinicalNotes}
            onChange={(e) => setClinicalNotes(e.target.value)}
            className={ctrl}
          />
        </Field>

        <div className="mt-6 flex justify-end gap-3 border-t border-line pt-4">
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
            {submitting ? "Submitting..." : "Submit Request"}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}

/* ──────────────────────────────────────────────────── 6. IMAGING REQUEST */
export function NewImagingRequestModal({
  open,
  onClose,
  patient,
}: {
  open: boolean;
  onClose: () => void;
  patient: Patient;
}) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [investigation, setInvestigation] = useState("Chest X-Ray (PA View)");
  const [clinicalNotes, setClinicalNotes] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!investigation.trim()) {
      setError("Please select or enter the radiological investigation.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await createPatientImagingRequest({
        patient: patient.emrId,
        investigation: investigation.trim(),
        clinicalNotes: clinicalNotes.trim() || undefined,
      });
      onClose();
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="New Imaging Request"
      description={`Order a radiological scan or X-ray for ${patient.firstName} ${patient.lastName}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg bg-danger-50 p-3 text-[0.8125rem] text-danger-700">
            {error}
          </div>
        )}

        <Field label="Investigation" htmlFor="img-test" required>
          <select
            id="img-test"
            value={investigation}
            onChange={(e) => setInvestigation(e.target.value)}
            className={ctrl}
            required
          >
            <option value="Chest X-Ray (PA View)">Chest X-Ray (PA View)</option>
            <option value="Abdominal Ultrasound">Abdominal Ultrasound</option>
            <option value="Pelvic Ultrasound">Pelvic Ultrasound</option>
            <option value="Obstetric Ultrasound (Fetal Wellbeing)">
              Obstetric Ultrasound (Fetal Wellbeing)
            </option>
            <option value="Lumbosacral Spine X-Ray (AP & Lateral)">
              Lumbosacral Spine X-Ray (AP &amp; Lateral)
            </option>
            <option value="Echocardiography (2D Echo)">Echocardiography (2D Echo)</option>
            <option value="Brain CT Scan (Non-contrast)">Brain CT Scan (Non-contrast)</option>
            <option value="MRI Brain">MRI Brain</option>
            <option value="Knee Joint X-Ray (AP & Lateral)">
              Knee Joint X-Ray (AP &amp; Lateral)
            </option>
          </select>
        </Field>

        <Field label="Clinical Notes / Symptoms" htmlFor="img-notes">
          <textarea
            id="img-notes"
            rows={3}
            placeholder="Indication, anatomical focus or clinical history..."
            value={clinicalNotes}
            onChange={(e) => setClinicalNotes(e.target.value)}
            className={ctrl}
          />
        </Field>

        <div className="mt-6 flex justify-end gap-3 border-t border-line pt-4">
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
            {submitting ? "Submitting..." : "Submit Request"}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}

/* ──────────────────────────────────────────────────── 7. NEW PRESCRIPTION */
export function NewPrescriptionModal({
  open,
  onClose,
  patient,
}: {
  open: boolean;
  onClose: () => void;
  patient: Patient;
}) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [generic, setGeneric] = useState("Amoxicillin/Clavulanate");
  const [brand, setBrand] = useState("Augmentin");
  const [strength, setStrength] = useState("625mg");
  const [frequency, setFrequency] = useState("BD");
  const [dose, setDose] = useState("1 tab");
  const [durationDays, setDurationDays] = useState(7);
  const [refillable, setRefillable] = useState(false);
  const [note, setNote] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!generic.trim()) {
      setError("Please specify the generic drug name.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await createPatientPrescription({
        patient: patient.emrId,
        businessUnit: "Main Pharmacy",
        writtenVia: "Patient regimen tab",
        lines: [
          {
            generic: generic.trim(),
            brand: brand.trim() || "Generic",
            strength: strength.trim() || "500mg",
            frequency,
            dose: dose.trim() || undefined,
            durationDays: Number(durationDays) || 5,
            refillable,
            note: note.trim() || undefined,
          },
        ],
      });
      onClose();
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="New Prescription"
      description={`Prescribe medications for ${patient.firstName} ${patient.lastName}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg bg-danger-50 p-3 text-[0.8125rem] text-danger-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <Field label="Generic Name" htmlFor="rx-generic" required>
            <input
              id="rx-generic"
              type="text"
              placeholder="e.g. Paracetamol, Metformin"
              value={generic}
              onChange={(e) => setGeneric(e.target.value)}
              className={ctrl}
              required
            />
          </Field>

          <Field label="Brand Name" htmlFor="rx-brand">
            <input
              id="rx-brand"
              type="text"
              placeholder="e.g. Panadol, Glucophage"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              className={ctrl}
            />
          </Field>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <Field label="Strength" htmlFor="rx-strength" required>
            <input
              id="rx-strength"
              type="text"
              placeholder="e.g. 500mg"
              value={strength}
              onChange={(e) => setStrength(e.target.value)}
              className={ctrl}
              required
            />
          </Field>

          <Field label="Frequency" htmlFor="rx-freq" required>
            <select
              id="rx-freq"
              value={frequency}
              onChange={(e) => setFrequency(e.target.value)}
              className={ctrl}
              required
            >
              <option value="OD">OD (Once daily)</option>
              <option value="BD">BD (Twice daily)</option>
              <option value="TDS">TDS (3x daily)</option>
              <option value="QDS">QDS (4x daily)</option>
              <option value="PRN">PRN (As needed)</option>
            </select>
          </Field>

          <Field label="Dose" htmlFor="rx-dose" required>
            <input
              id="rx-dose"
              type="text"
              placeholder="e.g. 1 tab, 10ml"
              value={dose}
              onChange={(e) => setDose(e.target.value)}
              className={ctrl}
              required
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Duration (Days)" htmlFor="rx-days" required>
            <input
              id="rx-days"
              type="number"
              min={1}
              max={180}
              value={durationDays}
              onChange={(e) => setDurationDays(Number(e.target.value))}
              className={ctrl}
              required
            />
          </Field>

          <div className="flex items-center pt-6">
            <label className="flex items-center gap-2 text-[0.8125rem] text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={refillable}
                onChange={(e) => setRefillable(e.target.checked)}
                className="size-4 rounded border-line-input text-brand-600 focus:ring-brand-500/20"
              />
              <span>Refillable prescription</span>
            </label>
          </div>
        </div>

        <Field label="Instructions / Note" htmlFor="rx-note">
          <input
            id="rx-note"
            type="text"
            placeholder="e.g. Take after meals with plenty of water"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className={ctrl}
          />
        </Field>

        <div className="mt-6 flex justify-end gap-3 border-t border-line pt-4">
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
            {submitting ? "Writing..." : "Write Prescription"}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}

/* ──────────────────────────────────────────────── 8. MEDICAL HISTORY */
export function AddMedicalHistoryModal({
  open,
  onClose,
  patient,
}: {
  open: boolean;
  onClose: () => void;
  patient: Patient;
}) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [condition, setCondition] = useState("");
  const [since, setSince] = useState(() => new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<"Active" | "Chronic" | "Resolved">("Active");
  const [notes, setNotes] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!condition.trim()) {
      setError("Please specify the medical condition.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await createPatientMedicalHistory({
        patient: patient.emrId,
        condition: condition.trim(),
        since,
        status,
        notes: notes.trim() || undefined,
      });
      onClose();
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Add Medical Condition"
      description={`Record past or chronic medical condition for ${patient.firstName} ${patient.lastName}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg bg-danger-50 p-3 text-[0.8125rem] text-danger-700">
            {error}
          </div>
        )}

        <Field label="Condition" htmlFor="mh-cond" required>
          <input
            id="mh-cond"
            type="text"
            placeholder="e.g. Essential Hypertension, Type 2 Diabetes Mellitus"
            value={condition}
            onChange={(e) => setCondition(e.target.value)}
            className={ctrl}
            required
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Onset Date (Since)" htmlFor="mh-since" required>
            <input
              id="mh-since"
              type="date"
              value={since}
              onChange={(e) => setSince(e.target.value)}
              className={ctrl}
              required
            />
          </Field>

          <Field label="Status" htmlFor="mh-status" required>
            <select
              id="mh-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as any)}
              className={ctrl}
              required
            >
              <option value="Active">Active</option>
              <option value="Chronic">Chronic</option>
              <option value="Resolved">Resolved</option>
            </select>
          </Field>
        </div>

        <Field label="Clinical Notes" htmlFor="mh-notes">
          <textarea
            id="mh-notes"
            rows={3}
            placeholder="Management details, current medications or surgical history..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className={ctrl}
          />
        </Field>

        <div className="mt-6 flex justify-end gap-3 border-t border-line pt-4">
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
            {submitting ? "Saving..." : "Add Condition"}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}

/* ──────────────────────────────────────────────── 9. ANTENATAL ENROLLMENT */
export function AntenatalEnrollmentModal({
  open,
  onClose,
  patient,
}: {
  open: boolean;
  onClose: () => void;
  patient: Patient;
}) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [reason, setReason] = useState<"Routine" | "Complication">("Routine");
  const [complicationNote, setComplicationNote] = useState("");
  const [obstetrician, setObstetrician] = useState("Dr. Consultant");
  const [lmp, setLmp] = useState("");
  const [lmpSource, setLmpSource] = useState<"Patient" | "Scan" | "Unknown">("Patient");
  const [edd, setEdd] = useState("");
  const [fatherName, setFatherName] = useState("");
  const [fatherPhone, setFatherPhone] = useState("");
  const [fatherBloodGroup, setFatherBloodGroup] = useState("O+");
  const [gravida, setGravida] = useState(1);
  const [para, setPara] = useState(0);
  const [miscarriages, setMiscarriages] = useState(0);
  const [packagePlan, setPackagePlan] = useState("Standard Antenatal Care");

  // Automatically compute EDD when LMP is provided (Naegele's rule: +1 year, -3 months, +7 days = +280 days)
  function handleLmpChange(val: string) {
    setLmp(val);
    if (val) {
      const d = new Date(val);
      if (!isNaN(d.getTime())) {
        d.setDate(d.getDate() + 280);
        setEdd(d.toISOString().slice(0, 10));
      }
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!edd) {
      setError("Expected Delivery Date (EDD) is required.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await upsertPatientAntenatal({
        patient: patient.emrId,
        reason,
        complicationNote: complicationNote.trim() || undefined,
        obstetrician: obstetrician.trim() || "Dr. Consultant",
        lmp: lmp || undefined,
        lmpSource,
        edd,
        fatherName: fatherName.trim() || "Not specified",
        fatherPhone: fatherPhone.trim() || "—",
        fatherBloodGroup: fatherBloodGroup || undefined,
        gravida: Number(gravida),
        para: Number(para),
        miscarriages: Number(miscarriages),
        packagePlan: packagePlan.trim() || undefined,
      });
      onClose();
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Antenatal Enrollment"
      description={`Enroll or update antenatal care record for ${patient.firstName} ${patient.lastName}`}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg bg-danger-50 p-3 text-[0.8125rem] text-danger-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <Field label="Booking Type" htmlFor="anc-reason" required>
            <select
              id="anc-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value as any)}
              className={ctrl}
              required
            >
              <option value="Routine">Routine (Low Risk)</option>
              <option value="Complication">Complication (High Risk)</option>
            </select>
          </Field>

          <Field label="Obstetrician" htmlFor="anc-ob" required>
            <input
              id="anc-ob"
              type="text"
              value={obstetrician}
              onChange={(e) => setObstetrician(e.target.value)}
              className={ctrl}
              required
            />
          </Field>
        </div>

        {reason === "Complication" && (
          <Field label="Complication Note" htmlFor="anc-comp">
            <input
              id="anc-comp"
              type="text"
              placeholder="e.g. Gestational diabetes, PIH, Placenta previa"
              value={complicationNote}
              onChange={(e) => setComplicationNote(e.target.value)}
              className={ctrl}
            />
          </Field>
        )}

        <div className="grid grid-cols-3 gap-4">
          <Field label="LMP (Last Menstrual Period)" htmlFor="anc-lmp">
            <input
              id="anc-lmp"
              type="date"
              value={lmp}
              onChange={(e) => handleLmpChange(e.target.value)}
              className={ctrl}
            />
          </Field>

          <Field label="LMP Source" htmlFor="anc-src" required>
            <select
              id="anc-src"
              value={lmpSource}
              onChange={(e) => setLmpSource(e.target.value as any)}
              className={ctrl}
              required
            >
              <option value="Patient">Patient Recall</option>
              <option value="Scan">Dating Scan</option>
              <option value="Unknown">Unknown</option>
            </select>
          </Field>

          <Field label="EDD (Expected Delivery Date)" htmlFor="anc-edd" required>
            <input
              id="anc-edd"
              type="date"
              value={edd}
              onChange={(e) => setEdd(e.target.value)}
              className={ctrl}
              required
            />
          </Field>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <Field label="Gravida" htmlFor="anc-grav">
            <input
              id="anc-grav"
              type="number"
              min={0}
              value={gravida}
              onChange={(e) => setGravida(Number(e.target.value))}
              className={ctrl}
            />
          </Field>

          <Field label="Para" htmlFor="anc-para">
            <input
              id="anc-para"
              type="number"
              min={0}
              value={para}
              onChange={(e) => setPara(Number(e.target.value))}
              className={ctrl}
            />
          </Field>

          <Field label="Miscarriages" htmlFor="anc-misc">
            <input
              id="anc-misc"
              type="number"
              min={0}
              value={miscarriages}
              onChange={(e) => setMiscarriages(Number(e.target.value))}
              className={ctrl}
            />
          </Field>
        </div>

        <div className="border-t border-line pt-3">
          <h3 className="mb-3 text-[0.875rem] font-semibold text-ink">
            Baby&apos;s Father &amp; Package
          </h3>
          <div className="grid grid-cols-3 gap-4">
            <Field label="Father's Name" htmlFor="anc-fname">
              <input
                id="anc-fname"
                type="text"
                placeholder="Full name"
                value={fatherName}
                onChange={(e) => setFatherName(e.target.value)}
                className={ctrl}
              />
            </Field>

            <Field label="Father's Phone" htmlFor="anc-fphone">
              <input
                id="anc-fphone"
                type="tel"
                placeholder="Phone number"
                value={fatherPhone}
                onChange={(e) => setFatherPhone(e.target.value)}
                className={ctrl}
              />
            </Field>

            <Field label="Father's Blood Group" htmlFor="anc-fblood">
              <select
                id="anc-fblood"
                value={fatherBloodGroup}
                onChange={(e) => setFatherBloodGroup(e.target.value)}
                className={ctrl}
              >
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
        </div>

        <Field label="Antenatal Package Plan" htmlFor="anc-pkg">
          <input
            id="anc-pkg"
            type="text"
            placeholder="e.g. Standard Comprehensive Antenatal"
            value={packagePlan}
            onChange={(e) => setPackagePlan(e.target.value)}
            className={ctrl}
          />
        </Field>

        <div className="mt-6 flex justify-end gap-3 border-t border-line pt-4">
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
            {submitting ? "Saving..." : "Save Antenatal Record"}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}

/* ──────────────────────────────────────────────── 10. BOOK PHYSIOTHERAPY */
export function BookPhysiotherapyModal({
  open,
  onClose,
  patient,
}: {
  open: boolean;
  onClose: () => void;
  patient: Patient;
}) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [sessionsAvailable, setSessionsAvailable] = useState(5);
  const [bookedAt, setBookedAt] = useState(() => new Date().toISOString().slice(0, 16));
  const [notes, setNotes] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await createPatientPhysiotherapy({
        patient: patient.emrId,
        sessionsAvailable: Number(sessionsAvailable) || 1,
        bookedAt: bookedAt ? new Date(bookedAt).toISOString() : undefined,
        notes: notes.trim() || undefined,
      });
      onClose();
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Book Physiotherapy Session"
      description={`Register physiotherapy care for ${patient.firstName} ${patient.lastName}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg bg-danger-50 p-3 text-[0.8125rem] text-danger-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <Field label="Sessions Count" htmlFor="pt-count" required>
            <input
              id="pt-count"
              type="number"
              min={1}
              max={50}
              value={sessionsAvailable}
              onChange={(e) => setSessionsAvailable(Number(e.target.value))}
              className={ctrl}
              required
            />
          </Field>

          <Field label="Booking Date" htmlFor="pt-date" required>
            <input
              id="pt-date"
              type="datetime-local"
              value={bookedAt}
              onChange={(e) => setBookedAt(e.target.value)}
              className={ctrl}
              required
            />
          </Field>
        </div>

        <Field label="Clinical Notes / Goals" htmlFor="pt-notes">
          <textarea
            id="pt-notes"
            rows={3}
            placeholder="Rehabilitation focus, mobility assessments or post-op instructions..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className={ctrl}
          />
        </Field>

        <div className="mt-6 flex justify-end gap-3 border-t border-line pt-4">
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
            {submitting ? "Booking..." : "Book Session"}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}

/* ──────────────────────────────────────────────── 11. UPLOAD DOCUMENT */
export function UploadDocumentModal({
  open,
  onClose,
  patient,
}: {
  open: boolean;
  onClose: () => void;
  patient: Patient;
}) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Discharge Summary");
  const [fileName, setFileName] = useState("");
  const [sizeKb, setSizeKb] = useState(150);
  const [notes, setNotes] = useState("");

  function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      setFileName(file.name);
      setSizeKb(Math.max(1, Math.round(file.size / 1024)));
      if (!title) {
        setTitle(file.name.replace(/\.[^/.]+$/, ""));
      }
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError("Please provide a document title.");
      return;
    }
    const finalFileName = fileName.trim() || `${title.trim().toLowerCase().replace(/\s+/g, "-")}.pdf`;
    setSubmitting(true);
    setError(null);
    try {
      await createPatientDocument({
        patient: patient.emrId,
        title: title.trim(),
        category,
        fileName: finalFileName,
        sizeKb: Number(sizeKb) || 120,
        notes: notes.trim() || undefined,
      });
      onClose();
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Upload Document"
      description={`Attach medical reports or documents for ${patient.firstName} ${patient.lastName}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg bg-danger-50 p-3 text-[0.8125rem] text-danger-700">
            {error}
          </div>
        )}

        <Field label="Document Title" htmlFor="doc-title" required>
          <input
            id="doc-title"
            type="text"
            placeholder="e.g. External Histology Report, Transfer Summary"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={ctrl}
            required
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Category" htmlFor="doc-cat" required>
            <select
              id="doc-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={ctrl}
              required
            >
              <option value="Discharge Summary">Discharge Summary</option>
              <option value="Referral Letter">Referral Letter</option>
              <option value="Lab Report">Lab Report</option>
              <option value="Radiology Scan">Radiology Scan</option>
              <option value="Clinical Note">Clinical Note</option>
              <option value="Insurance Form">Insurance Form</option>
              <option value="Consent Form">Consent Form</option>
              <option value="Identity Document">Identity Document</option>
              <option value="Other">Other</option>
            </select>
          </Field>

          <Field label="File Attachment" htmlFor="doc-file">
            <input
              id="doc-file"
              type="file"
              onChange={handleFileSelected}
              className="text-[0.8125rem] text-ink file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:text-[0.8125rem] file:font-medium file:text-brand-700 hover:file:bg-brand-100 cursor-pointer"
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="File Name" htmlFor="doc-filename">
            <input
              id="doc-filename"
              type="text"
              placeholder="e.g. lab-report-march.pdf"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              className={ctrl}
            />
          </Field>

          <Field label="Size (KB)" htmlFor="doc-size">
            <input
              id="doc-size"
              type="number"
              value={sizeKb}
              onChange={(e) => setSizeKb(Number(e.target.value))}
              className={ctrl}
            />
          </Field>
        </div>

        <Field label="Document Notes" htmlFor="doc-notes">
          <textarea
            id="doc-notes"
            rows={3}
            placeholder="Any context or remarks regarding this document..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className={ctrl}
          />
        </Field>

        <div className="mt-6 flex justify-end gap-3 border-t border-line pt-4">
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
            {submitting ? "Uploading..." : "Save Attachment"}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
