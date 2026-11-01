"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { createReferralCompany } from "@/lib/referrals";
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

export function AddReferralCompanyModal({
  open,
  onClose,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [name, setName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");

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

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !contactPerson.trim() || !phone.trim() || !email.trim()) {
      setError("Please fill all required partner details.");
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      await createReferralCompany({
        name: name.trim(),
        contactPerson: contactPerson.trim(),
        phone: phone.trim(),
        email: email.trim(),
        address: address.trim() || undefined,
      });

      setName("");
      setContactPerson("");
      setPhone("");
      setEmail("");
      setAddress("");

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
      className="backdrop:bg-black/40 backdrop:backdrop-blur-sm fixed inset-0 m-auto w-full max-w-lg rounded-2xl bg-canvas p-0 shadow-2xl ring-1 ring-black/5"
    >
      <div className="flex items-center justify-between border-b border-line px-6 py-4">
        <div>
          <h2 className="text-lg font-semibold text-ink">Add Referral Partner / Company</h2>
          <p className="text-xs text-ink-faint">
            Register a partner facility, specialist center, or corporate health provider.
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

      <form onSubmit={handleSubmit} className="space-y-4 p-6">
        {error && (
          <div className="rounded-lg border border-danger-200 bg-danger-50 p-3 text-xs text-danger-700">
            {error}
          </div>
        )}

        <Field label="Company / Hospital Name" htmlFor="rc-name" required>
          <input
            id="rc-name"
            type="text"
            placeholder="e.g. Cedarcrest Orthopaedic Hospital"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={ctrl}
            required
          />
        </Field>

        <Field label="Primary Contact Person" htmlFor="rc-contact" required>
          <input
            id="rc-contact"
            type="text"
            placeholder="e.g. Dr. Ngozi Eze / Referral Desk"
            value={contactPerson}
            onChange={(e) => setContactPerson(e.target.value)}
            className={ctrl}
            required
          />
        </Field>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Phone Number" htmlFor="rc-phone" required>
            <input
              id="rc-phone"
              type="text"
              placeholder="+234 803 000 0000"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={ctrl}
              required
            />
          </Field>

          <Field label="Email Address" htmlFor="rc-email" required>
            <input
              id="rc-email"
              type="email"
              placeholder="referrals@partner.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={ctrl}
              required
            />
          </Field>
        </div>

        <Field label="Physical Address / Location" htmlFor="rc-addr">
          <input
            id="rc-addr"
            type="text"
            placeholder="e.g. 14 Medical Crescent, Victoria Island, Lagos"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className={ctrl}
          />
        </Field>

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
            {submitting ? "Saving..." : "Add Partner"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
