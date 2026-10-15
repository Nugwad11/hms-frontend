"use client";

/**
 * CreatePatientModal — full hospital patient registration form.
 *
 * Renders a native <dialog> so the browser handles the backdrop click, focus
 * trap, and Escape-to-close for free. Submits via apiFetch (the browser-side
 * client with auto-refresh) and redirects on success.
 */
import {
  type FormEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import type { Patient } from "@/lib/types";

/* ─── types ─────────────────────────────────────────────────────────────── */

type Tab = "identity" | "contact" | "clinical" | "billing" | "notes";

const TABS: { id: Tab; label: string }[] = [
  { id: "identity", label: "Identity" },
  { id: "contact", label: "Contact" },
  { id: "clinical", label: "Clinical" },
  { id: "billing", label: "Billing" },
  { id: "notes", label: "Notes" },
];

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const MARITAL_STATUSES = ["Single", "Married", "Divorced", "Widowed", "Separated", "Other"];
const RELIGIONS = ["Christianity", "Islam", "Traditional", "Other"];

const NIGERIAN_STATES = [
  "Abia","Adamawa","Akwa Ibom","Anambra","Bauchi","Bayelsa","Benue","Borno",
  "Cross River","Delta","Ebonyi","Edo","Ekiti","Enugu","FCT","Gombe","Imo",
  "Jigawa","Kaduna","Kano","Katsina","Kebbi","Kogi","Kwara","Lagos",
  "Nasarawa","Niger","Ogun","Ondo","Osun","Oyo","Plateau","Rivers","Sokoto",
  "Taraba","Yobe","Zamfara",
];

/* ─── helpers ────────────────────────────────────────────────────────────── */

const ctrl =
  "w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-[0.9375rem] text-ink placeholder:text-ink-faint/80 transition-colors focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10 hover:border-ink-faint disabled:bg-canvas-alt disabled:text-ink-faint";

function Field({
  label,
  htmlFor,
  required,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`space-y-1.5 ${className ?? ""}`}>
      <label
        htmlFor={htmlFor}
        className="block text-[0.8125rem] font-medium text-ink"
      >
        {label}
        {required && <span className="ml-0.5 text-danger-600">*</span>}
      </label>
      {children}
    </div>
  );
}

/* ─── main component ─────────────────────────────────────────────────────── */

export function CreatePatientModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [activeTab, setActiveTab] = useState<Tab>("identity");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [billingProfile, setBillingProfile] = useState<"Private" | "Insurance">("Private");

  /* Open / close the native dialog in sync with `open` prop. */
  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open) {
      if (!el.open) el.showModal();
    } else {
      if (el.open) el.close();
    }
  }, [open]);

  /* Let Escape close the dialog naturally and propagate to parent. */
  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    const handler = () => onClose();
    el.addEventListener("cancel", handler);
    return () => el.removeEventListener("cancel", handler);
  }, [onClose]);

  /* Clicking the translucent backdrop area closes the modal. */
  const handleBackdropClick = useCallback(
    (e: React.MouseEvent<HTMLDialogElement>) => {
      if (e.target === dialogRef.current) onClose();
    },
    [onClose],
  );

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const f = new FormData(e.currentTarget);
    const str = (key: string) => (f.get(key) as string | null)?.trim() || null;

    const payload = {
      firstName: str("firstName")!,
      lastName: str("lastName")!,
      middleName: str("middleName"),
      dateOfBirth: str("dateOfBirth")!,
      sex: str("sex") as "Male" | "Female",
      phone: str("phone"),
      email: str("email"),
      bloodGroup: str("bloodGroup"),
      address: str("address"),
      city: str("city"),
      state: str("state"),
      country: "NG",
      maritalStatus: str("maritalStatus"),
      occupation: str("occupation"),
      nationality: str("nationality"),
      religion: str("religion"),
      nextOfKinName: str("nextOfKinName"),
      nextOfKinPhone: str("nextOfKinPhone"),
      nextOfKinRelationship: str("nextOfKinRelationship"),
      billingProfile: (str("billingProfile") ?? "Private") as "Private" | "Insurance",
      insurer: str("insurer"),
      policyNumber: str("policyNumber"),
      creditLimit: Number(f.get("creditLimit") ?? 0),
      notes: str("notes"),
    };

    try {
      const patient = await apiFetch<Patient>("/patients", {
        method: "POST",
        body: payload,
      });
      onClose();
      router.push(`/dashboard/patients/${encodeURIComponent(patient.emrId)}`);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "An unexpected error occurred.";
      setError(msg);
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onClick={handleBackdropClick}
      className="m-auto max-h-[90dvh] w-full max-w-2xl overflow-hidden rounded-2xl bg-canvas shadow-xl backdrop:bg-ink/40 backdrop:backdrop-blur-[2px] open:flex open:flex-col"
    >
      {/* Header */}
      <div className="flex shrink-0 items-start justify-between border-b border-line px-6 py-5">
        <div>
          <h2 className="text-[1.0625rem] font-semibold text-ink">Register new patient</h2>
          <p className="mt-0.5 text-[0.8125rem] text-ink-soft">
            All fields marked <span className="text-danger-600">*</span> are required.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="ml-4 mt-0.5 rounded-full p-1.5 text-ink-faint transition-colors hover:bg-canvas-alt hover:text-ink"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" className="size-5">
            <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
          </svg>
        </button>
      </div>

      {/* Tabs */}
      <div className="shrink-0 border-b border-line px-6">
        <nav className="-mb-px flex gap-1" aria-label="Registration sections">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`border-b-2 px-3 pb-3 pt-3 text-[0.8125rem] font-medium transition-colors ${
                activeTab === tab.id
                  ? "border-brand-600 text-brand-600"
                  : "border-transparent text-ink-soft hover:border-ink-faint hover:text-ink"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Form body */}
      <form
        id="create-patient-form"
        onSubmit={handleSubmit}
        className="flex min-h-0 flex-1 flex-col"
      >
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {/* ── Identity ─────────────────────────────────────────────────── */}
          <section hidden={activeTab !== "identity"} className="grid gap-4 sm:grid-cols-2">
            <Field label="First name" htmlFor="firstName" required>
              <input
                id="firstName"
                name="firstName"
                required
                autoComplete="given-name"
                placeholder="e.g. Chukwuemeka"
                className={ctrl}
              />
            </Field>
            <Field label="Last name (surname)" htmlFor="lastName" required>
              <input
                id="lastName"
                name="lastName"
                required
                autoComplete="family-name"
                placeholder="e.g. Okonkwo"
                className={ctrl}
              />
            </Field>
            <Field label="Middle name" htmlFor="middleName">
              <input
                id="middleName"
                name="middleName"
                autoComplete="additional-name"
                placeholder="Optional"
                className={ctrl}
              />
            </Field>
            <Field label="Date of birth" htmlFor="dateOfBirth" required>
              <input
                id="dateOfBirth"
                name="dateOfBirth"
                type="date"
                required
                max={new Date().toISOString().slice(0, 10)}
                className={ctrl}
              />
            </Field>
            <Field label="Sex" htmlFor="sex" required>
              <select id="sex" name="sex" required className={ctrl}>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </Field>
            <Field label="Marital status" htmlFor="maritalStatus">
              <select id="maritalStatus" name="maritalStatus" className={ctrl}>
                <option value="">— Select —</option>
                {MARITAL_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </Field>
            <Field label="Nationality" htmlFor="nationality">
              <input
                id="nationality"
                name="nationality"
                placeholder="e.g. Nigerian"
                className={ctrl}
              />
            </Field>
            <Field label="Occupation" htmlFor="occupation">
              <input
                id="occupation"
                name="occupation"
                placeholder="e.g. Teacher"
                className={ctrl}
              />
            </Field>
            <Field label="Religion" htmlFor="religion">
              <select id="religion" name="religion" className={ctrl}>
                <option value="">— Select —</option>
                {RELIGIONS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </Field>
          </section>

          {/* ── Contact ──────────────────────────────────────────────────── */}
          <section hidden={activeTab !== "contact"} className="grid gap-4 sm:grid-cols-2">
            <Field label="Phone number" htmlFor="phone">
              <input
                id="phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                placeholder="e.g. +234 801 234 5678"
                className={ctrl}
              />
            </Field>
            <Field label="Email address" htmlFor="email">
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="e.g. patient@email.com"
                className={ctrl}
              />
            </Field>
            <Field label="Home address" htmlFor="address" className="sm:col-span-2">
              <input
                id="address"
                name="address"
                autoComplete="street-address"
                placeholder="Street address"
                className={ctrl}
              />
            </Field>
            <Field label="City / town" htmlFor="city">
              <input
                id="city"
                name="city"
                autoComplete="address-level2"
                placeholder="e.g. Lagos"
                className={ctrl}
              />
            </Field>
            <Field label="State" htmlFor="state">
              <select id="state" name="state" className={ctrl}>
                <option value="">— Select —</option>
                {NIGERIAN_STATES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </Field>

            <div className="sm:col-span-2">
              <h3 className="mb-3 mt-2 text-[0.8125rem] font-semibold uppercase tracking-[0.06em] text-ink-faint">
                Next of kin
              </h3>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Full name" htmlFor="nextOfKinName">
                  <input
                    id="nextOfKinName"
                    name="nextOfKinName"
                    placeholder="e.g. Ada Okonkwo"
                    className={ctrl}
                  />
                </Field>
                <Field label="Phone" htmlFor="nextOfKinPhone">
                  <input
                    id="nextOfKinPhone"
                    name="nextOfKinPhone"
                    type="tel"
                    placeholder="e.g. +234 802 345 6789"
                    className={ctrl}
                  />
                </Field>
                <Field label="Relationship" htmlFor="nextOfKinRelationship">
                  <input
                    id="nextOfKinRelationship"
                    name="nextOfKinRelationship"
                    placeholder="e.g. Spouse"
                    className={ctrl}
                  />
                </Field>
              </div>
            </div>
          </section>

          {/* ── Clinical ─────────────────────────────────────────────────── */}
          <section hidden={activeTab !== "clinical"} className="grid gap-4 sm:grid-cols-2">
            <Field label="Blood group" htmlFor="bloodGroup">
              <select id="bloodGroup" name="bloodGroup" className={ctrl}>
                <option value="">— Unknown —</option>
                {BLOOD_GROUPS.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </Field>
          </section>

          {/* ── Billing ──────────────────────────────────────────────────── */}
          <section hidden={activeTab !== "billing"} className="grid gap-4 sm:grid-cols-2">
            <Field label="Billing profile" htmlFor="billingProfile" required>
              <select
                id="billingProfile"
                name="billingProfile"
                value={billingProfile}
                onChange={(e) =>
                  setBillingProfile(e.target.value as "Private" | "Insurance")
                }
                className={ctrl}
              >
                <option value="Private">Private (self-pay)</option>
                <option value="Insurance">Insurance</option>
              </select>
            </Field>
            <Field label="Credit limit (₦)" htmlFor="creditLimit">
              <input
                id="creditLimit"
                name="creditLimit"
                type="number"
                min={0}
                step={0.01}
                defaultValue={0}
                className={ctrl}
              />
            </Field>
            {billingProfile === "Insurance" && (
              <>
                <Field label="Insurer / HMO name" htmlFor="insurer">
                  <input
                    id="insurer"
                    name="insurer"
                    placeholder="e.g. Hygeia HMO"
                    className={ctrl}
                  />
                </Field>
                <Field label="Policy / member number" htmlFor="policyNumber">
                  <input
                    id="policyNumber"
                    name="policyNumber"
                    placeholder="e.g. HYG-00123456"
                    className={ctrl}
                  />
                </Field>
              </>
            )}
          </section>

          {/* ── Notes ────────────────────────────────────────────────────── */}
          <section hidden={activeTab !== "notes"} className="grid gap-4">
            <Field label="Registration notes" htmlFor="notes">
              <textarea
                id="notes"
                name="notes"
                rows={6}
                placeholder="Any additional notes about this patient…"
                className={`${ctrl} resize-y`}
              />
            </Field>
          </section>
        </div>

        {/* Footer */}
        <div className="shrink-0 border-t border-line px-6 py-4">
          {error && (
            <p className="mb-3 rounded-lg bg-danger-50 px-3 py-2 text-[0.8125rem] text-danger-700">
              {error}
            </p>
          )}
          <div className="flex items-center justify-between gap-3">
            <div className="flex gap-1">
              {TABS.map((tab, i) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  aria-label={tab.label}
                  className={`size-2 rounded-full transition-colors ${
                    activeTab === tab.id ? "bg-brand-600" : "bg-line hover:bg-ink-faint"
                  }`}
                  style={{ marginTop: 0 }}
                />
              ))}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-9 items-center justify-center rounded-full border border-line-input bg-canvas px-4 text-sm font-medium text-ink transition-colors hover:border-ink-faint hover:bg-canvas-alt"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-9 items-center justify-center gap-2 rounded-full bg-ink px-4 text-sm font-medium text-canvas transition-colors hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <svg className="size-4 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                    </svg>
                    Saving…
                  </>
                ) : (
                  "Save patient"
                )}
              </button>
            </div>
          </div>
        </div>
      </form>
    </dialog>
  );
}
