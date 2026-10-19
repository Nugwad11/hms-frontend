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
import { ApiError } from "@/lib/api-problem";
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

interface PatientFormData {
  firstName: string;
  lastName: string;
  middleName: string;
  dateOfBirth: string;
  sex: "Male" | "Female";
  maritalStatus: string;
  nationality: string;
  occupation: string;
  religion: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  nextOfKinName: string;
  nextOfKinPhone: string;
  nextOfKinRelationship: string;
  bloodGroup: string;
  billingProfile: "Private" | "Insurance";
  creditLimit: number;
  insurer: string;
  policyNumber: string;
  notes: string;
}

const INITIAL_FORM_DATA: PatientFormData = {
  firstName: "",
  lastName: "",
  middleName: "",
  dateOfBirth: "",
  sex: "Male",
  maritalStatus: "",
  nationality: "",
  occupation: "",
  religion: "",
  phone: "",
  email: "",
  address: "",
  city: "",
  state: "",
  nextOfKinName: "",
  nextOfKinPhone: "",
  nextOfKinRelationship: "",
  bloodGroup: "",
  billingProfile: "Private",
  creditLimit: 0,
  insurer: "",
  policyNumber: "",
  notes: "",
};

const FIELD_TABS: Record<keyof PatientFormData, Tab> = {
  firstName: "identity",
  lastName: "identity",
  middleName: "identity",
  dateOfBirth: "identity",
  sex: "identity",
  maritalStatus: "identity",
  nationality: "identity",
  occupation: "identity",
  religion: "identity",
  phone: "contact",
  email: "contact",
  address: "contact",
  city: "contact",
  state: "contact",
  nextOfKinName: "contact",
  nextOfKinPhone: "contact",
  nextOfKinRelationship: "contact",
  bloodGroup: "clinical",
  billingProfile: "billing",
  creditLimit: "billing",
  insurer: "billing",
  policyNumber: "billing",
  notes: "notes",
};

/* ─── validation helper ─────────────────────────────────────────────────── */

function validatePatientForm(data: PatientFormData): Record<string, string> {
  const errors: Record<string, string> = {};

  // 1. Identity tab validation (important required fields)
  const firstName = data.firstName.trim();
  if (!firstName) {
    errors.firstName = "First name is required.";
  } else if (firstName.length > 100) {
    errors.firstName = "First name must be 100 characters or fewer.";
  }

  const lastName = data.lastName.trim();
  if (!lastName) {
    errors.lastName = "Last name (surname) is required.";
  } else if (lastName.length > 100) {
    errors.lastName = "Last name must be 100 characters or fewer.";
  }

  if (!data.dateOfBirth) {
    errors.dateOfBirth = "Date of birth is required.";
  } else {
    const dob = new Date(data.dateOfBirth);
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    if (isNaN(dob.getTime())) {
      errors.dateOfBirth = "Please enter a valid date of birth.";
    } else if (dob > today) {
      errors.dateOfBirth = "Date of birth cannot be in the future.";
    } else if (dob.getFullYear() < 1900) {
      errors.dateOfBirth = "Please enter a valid year of birth (after 1900).";
    }
  }

  if (!data.sex) {
    errors.sex = "Please select sex.";
  }

  // 2. Contact tab validation (important patient communication fields)
  const phone = data.phone.trim();
  if (!phone) {
    errors.phone = "Phone number is required.";
  } else {
    const digitsOnly = phone.replace(/\D/g, "");
    if (digitsOnly.length < 7) {
      errors.phone = "Please enter a valid phone number (at least 7 digits).";
    }
  }

  const email = data.email.trim();
  if (email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      errors.email = "Please enter a valid email address.";
    }
  }

  // Next of kin consistency checks
  const kinName = data.nextOfKinName.trim();
  const kinPhone = data.nextOfKinPhone.trim();
  if (kinPhone && !kinName) {
    errors.nextOfKinName = "Next of kin name is required when phone is provided.";
  }
  if (kinName && !kinPhone) {
    errors.nextOfKinPhone = "Next of kin phone is required when name is provided.";
  }

  // 3. Billing tab validation
  if (data.billingProfile === "Insurance") {
    if (!data.insurer.trim()) {
      errors.insurer = "Insurer / HMO name is required for insurance billing.";
    }
    if (!data.policyNumber.trim()) {
      errors.policyNumber = "Policy / member number is required for insurance billing.";
    }
  }

  return errors;
}

/* ─── helpers ────────────────────────────────────────────────────────────── */

function getCtrlClass(hasError?: boolean) {
  return `w-full rounded-lg border ${
    hasError
      ? "border-danger-500 focus:border-danger-500 focus:ring-danger-500/10"
      : "border-line-input focus:border-brand-500 focus:ring-brand-500/10 hover:border-ink-faint"
  } bg-canvas px-3 py-2 text-[0.9375rem] text-ink placeholder:text-ink-faint/80 transition-colors focus:outline-none focus:ring-4 disabled:bg-canvas-alt disabled:text-ink-faint`;
}

function Field({
  label,
  htmlFor,
  required,
  error,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  error?: string;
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
      {error && (
        <p className="flex items-center gap-1 text-[0.75rem] text-danger-600">
          <svg viewBox="0 0 16 16" fill="currentColor" className="size-3.5 shrink-0">
            <path
              fillRule="evenodd"
              d="M8 15A7 7 0 1 0 8 1a7 7 0 0 0 0 14Zm.75-10.25a.75.75 0 0 0-1.5 0v4.5a.75.75 0 0 0 1.5 0v-4.5Zm-.75 8a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Z"
              clipRule="evenodd"
            />
          </svg>
          <span>{error}</span>
        </p>
      )}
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
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState<PatientFormData>(INITIAL_FORM_DATA);

  const maxDateOfBirth = new Date().toISOString().slice(0, 10);

  /* Open / close the native dialog in sync with `open` prop. */
  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open) {
      setFormData(INITIAL_FORM_DATA);
      setErrors({});
      setError(null);
      setActiveTab("identity");
      setSubmitting(false);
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

  const updateField = <K extends keyof PatientFormData>(key: K, value: PatientFormData[K]) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    // Validate all important required fields
    const validationErrors = validatePatientForm(formData);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setError("Please fill in all required fields before saving.");

      // Switch to the tab containing the first invalid field
      const firstInvalidField = Object.keys(validationErrors)[0] as keyof PatientFormData;
      const targetTab = FIELD_TABS[firstInvalidField] || "identity";
      setActiveTab(targetTab);

      // Focus that field
      setTimeout(() => {
        const input = document.getElementById(firstInvalidField);
        input?.focus();
      }, 50);

      return;
    }

    setSubmitting(true);
    setErrors({});

    const payload = {
      firstName: formData.firstName.trim(),
      lastName: formData.lastName.trim(),
      middleName: formData.middleName.trim() || null,
      dateOfBirth: formData.dateOfBirth,
      sex: formData.sex,
      phone: formData.phone.trim() || null,
      email: formData.email.trim() || null,
      bloodGroup: formData.bloodGroup || null,
      address: formData.address.trim() || null,
      city: formData.city.trim() || null,
      state: formData.state || null,
      country: "NG",
      maritalStatus: formData.maritalStatus || null,
      occupation: formData.occupation.trim() || null,
      nationality: formData.nationality.trim() || null,
      religion: formData.religion || null,
      nextOfKinName: formData.nextOfKinName.trim() || null,
      nextOfKinPhone: formData.nextOfKinPhone.trim() || null,
      nextOfKinRelationship: formData.nextOfKinRelationship.trim() || null,
      billingProfile: formData.billingProfile,
      insurer: formData.billingProfile === "Insurance" ? (formData.insurer.trim() || null) : null,
      policyNumber: formData.billingProfile === "Insurance" ? (formData.policyNumber.trim() || null) : null,
      creditLimit: Number(formData.creditLimit) || 0,
      notes: formData.notes.trim() || null,
    };

    try {
      const patient = await apiFetch<Patient>("/patients", {
        method: "POST",
        body: payload,
      });
      onClose();
      router.push(`/dashboard/patients/${encodeURIComponent(patient.emrId)}`);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setError(`${err.message}${err.requestId ? ` (request ${err.requestId})` : ""}`);
      } else {
        const msg = err instanceof Error ? err.message : "An unexpected error occurred.";
        setError(msg);
      }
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
          {TABS.map((tab) => {
            const hasErrors = Object.keys(errors).some(
              (key) => FIELD_TABS[key as keyof PatientFormData] === tab.id,
            );

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative border-b-2 px-3 pb-3 pt-3 text-[0.8125rem] font-medium transition-colors ${
                  activeTab === tab.id
                    ? "border-brand-600 text-brand-600"
                    : "border-transparent text-ink-soft hover:border-ink-faint hover:text-ink"
                }`}
              >
                <span className="flex items-center gap-1.5">
                  {tab.label}
                  {hasErrors && (
                    <span
                      aria-label="Has errors"
                      className="size-1.5 rounded-full bg-danger-600"
                    />
                  )}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Form body */}
      <form
        id="create-patient-form"
        noValidate
        onSubmit={handleSubmit}
        className="flex min-h-0 flex-1 flex-col"
      >
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {/* ── Identity ─────────────────────────────────────────────────── */}
          <section hidden={activeTab !== "identity"} className="grid gap-4 sm:grid-cols-2">
            <Field label="First name" htmlFor="firstName" required error={errors.firstName}>
              <input
                id="firstName"
                name="firstName"
                value={formData.firstName}
                onChange={(e) => updateField("firstName", e.target.value)}
                autoComplete="given-name"
                placeholder="e.g. Chukwuemeka"
                className={getCtrlClass(Boolean(errors.firstName))}
              />
            </Field>
            <Field label="Last name (surname)" htmlFor="lastName" required error={errors.lastName}>
              <input
                id="lastName"
                name="lastName"
                value={formData.lastName}
                onChange={(e) => updateField("lastName", e.target.value)}
                autoComplete="family-name"
                placeholder="e.g. Okonkwo"
                className={getCtrlClass(Boolean(errors.lastName))}
              />
            </Field>
            <Field label="Middle name" htmlFor="middleName">
              <input
                id="middleName"
                name="middleName"
                value={formData.middleName}
                onChange={(e) => updateField("middleName", e.target.value)}
                autoComplete="additional-name"
                placeholder="Optional"
                className={getCtrlClass()}
              />
            </Field>
            <Field label="Date of birth" htmlFor="dateOfBirth" required error={errors.dateOfBirth}>
              <input
                id="dateOfBirth"
                name="dateOfBirth"
                type="date"
                max={maxDateOfBirth}
                value={formData.dateOfBirth}
                onChange={(e) => updateField("dateOfBirth", e.target.value)}
                className={getCtrlClass(Boolean(errors.dateOfBirth))}
              />
            </Field>
            <Field label="Sex" htmlFor="sex" required error={errors.sex}>
              <select
                id="sex"
                name="sex"
                value={formData.sex}
                onChange={(e) => updateField("sex", e.target.value as "Male" | "Female")}
                className={getCtrlClass(Boolean(errors.sex))}
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </Field>
            <Field label="Marital status" htmlFor="maritalStatus">
              <select
                id="maritalStatus"
                name="maritalStatus"
                value={formData.maritalStatus}
                onChange={(e) => updateField("maritalStatus", e.target.value)}
                className={getCtrlClass()}
              >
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
                value={formData.nationality}
                onChange={(e) => updateField("nationality", e.target.value)}
                placeholder="e.g. Nigerian"
                className={getCtrlClass()}
              />
            </Field>
            <Field label="Occupation" htmlFor="occupation">
              <input
                id="occupation"
                name="occupation"
                value={formData.occupation}
                onChange={(e) => updateField("occupation", e.target.value)}
                placeholder="e.g. Teacher"
                className={getCtrlClass()}
              />
            </Field>
            <Field label="Religion" htmlFor="religion">
              <select
                id="religion"
                name="religion"
                value={formData.religion}
                onChange={(e) => updateField("religion", e.target.value)}
                className={getCtrlClass()}
              >
                <option value="">— Select —</option>
                {RELIGIONS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </Field>
          </section>

          {/* ── Contact ──────────────────────────────────────────────────── */}
          <section hidden={activeTab !== "contact"} className="grid gap-4 sm:grid-cols-2">
            <Field label="Phone number" htmlFor="phone" required error={errors.phone}>
              <input
                id="phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                value={formData.phone}
                onChange={(e) => updateField("phone", e.target.value)}
                placeholder="e.g. +234 801 234 5678"
                className={getCtrlClass(Boolean(errors.phone))}
              />
            </Field>
            <Field label="Email address" htmlFor="email" error={errors.email}>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={formData.email}
                onChange={(e) => updateField("email", e.target.value)}
                placeholder="e.g. patient@email.com"
                className={getCtrlClass(Boolean(errors.email))}
              />
            </Field>
            <Field label="Home address" htmlFor="address" className="sm:col-span-2">
              <input
                id="address"
                name="address"
                autoComplete="street-address"
                value={formData.address}
                onChange={(e) => updateField("address", e.target.value)}
                placeholder="Street address"
                className={getCtrlClass()}
              />
            </Field>
            <Field label="City / town" htmlFor="city">
              <input
                id="city"
                name="city"
                autoComplete="address-level2"
                value={formData.city}
                onChange={(e) => updateField("city", e.target.value)}
                placeholder="e.g. Lagos"
                className={getCtrlClass()}
              />
            </Field>
            <Field label="State" htmlFor="state">
              <select
                id="state"
                name="state"
                value={formData.state}
                onChange={(e) => updateField("state", e.target.value)}
                className={getCtrlClass()}
              >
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
                <Field label="Full name" htmlFor="nextOfKinName" error={errors.nextOfKinName}>
                  <input
                    id="nextOfKinName"
                    name="nextOfKinName"
                    value={formData.nextOfKinName}
                    onChange={(e) => updateField("nextOfKinName", e.target.value)}
                    placeholder="e.g. Ada Okonkwo"
                    className={getCtrlClass(Boolean(errors.nextOfKinName))}
                  />
                </Field>
                <Field label="Phone" htmlFor="nextOfKinPhone" error={errors.nextOfKinPhone}>
                  <input
                    id="nextOfKinPhone"
                    name="nextOfKinPhone"
                    type="tel"
                    value={formData.nextOfKinPhone}
                    onChange={(e) => updateField("nextOfKinPhone", e.target.value)}
                    placeholder="e.g. +234 802 345 6789"
                    className={getCtrlClass(Boolean(errors.nextOfKinPhone))}
                  />
                </Field>
                <Field label="Relationship" htmlFor="nextOfKinRelationship">
                  <input
                    id="nextOfKinRelationship"
                    name="nextOfKinRelationship"
                    value={formData.nextOfKinRelationship}
                    onChange={(e) => updateField("nextOfKinRelationship", e.target.value)}
                    placeholder="e.g. Spouse"
                    className={getCtrlClass()}
                  />
                </Field>
              </div>
            </div>
          </section>

          {/* ── Clinical ─────────────────────────────────────────────────── */}
          <section hidden={activeTab !== "clinical"} className="grid gap-4 sm:grid-cols-2">
            <Field label="Blood group" htmlFor="bloodGroup">
              <select
                id="bloodGroup"
                name="bloodGroup"
                value={formData.bloodGroup}
                onChange={(e) => updateField("bloodGroup", e.target.value)}
                className={getCtrlClass()}
              >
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
                value={formData.billingProfile}
                onChange={(e) =>
                  updateField("billingProfile", e.target.value as "Private" | "Insurance")
                }
                className={getCtrlClass()}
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
                value={formData.creditLimit}
                onChange={(e) => updateField("creditLimit", Number(e.target.value) || 0)}
                className={getCtrlClass()}
              />
            </Field>
            {formData.billingProfile === "Insurance" && (
              <>
                <Field
                  label="Insurer / HMO name"
                  htmlFor="insurer"
                  required
                  error={errors.insurer}
                >
                  <input
                    id="insurer"
                    name="insurer"
                    value={formData.insurer}
                    onChange={(e) => updateField("insurer", e.target.value)}
                    placeholder="e.g. Hygeia HMO"
                    className={getCtrlClass(Boolean(errors.insurer))}
                  />
                </Field>
                <Field
                  label="Policy / member number"
                  htmlFor="policyNumber"
                  required
                  error={errors.policyNumber}
                >
                  <input
                    id="policyNumber"
                    name="policyNumber"
                    value={formData.policyNumber}
                    onChange={(e) => updateField("policyNumber", e.target.value)}
                    placeholder="e.g. HYG-00123456"
                    className={getCtrlClass(Boolean(errors.policyNumber))}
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
                value={formData.notes}
                onChange={(e) => updateField("notes", e.target.value)}
                placeholder="Any additional notes about this patient…"
                className={`${getCtrlClass()} resize-y`}
              />
            </Field>
          </section>
        </div>

        {/* Footer */}
        <div className="shrink-0 border-t border-line px-6 py-4">
          {error && (
            <div
              role="alert"
              className="mb-3 flex items-start gap-2.5 rounded-lg border border-danger-200 bg-danger-50 px-3.5 py-2.5 text-[0.8125rem] text-danger-700"
            >
              <svg
                viewBox="0 0 20 20"
                fill="currentColor"
                className="mt-0.5 size-4 shrink-0 text-danger-600"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM8.28 7.22a.75.75 0 0 0-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 1 0 1.06 1.06L10 11.06l1.72 1.72a.75.75 0 1 0 1.06-1.06L11.06 10l1.72-1.72a.75.75 0 0 0-1.06-1.06L10 8.94 8.28 7.22Z"
                  clipRule="evenodd"
                />
              </svg>
              <div className="flex-1">
                <p className="font-medium">{error}</p>
                {Object.keys(errors).length > 0 && (
                  <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-danger-600">
                    {Object.entries(errors)
                      .slice(0, 4)
                      .map(([field, err]) => (
                        <li key={field}>{err}</li>
                      ))}
                    {Object.keys(errors).length > 4 && (
                      <li>...and {Object.keys(errors).length - 4} more field(s)</li>
                    )}
                  </ul>
                )}
              </div>
            </div>
          )}
          <div className="flex items-center justify-between gap-3">
            <div className="flex gap-1">
              {TABS.map((tab) => (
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
