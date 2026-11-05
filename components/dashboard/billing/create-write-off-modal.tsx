"use client";

import { useState, type FormEvent } from "react";
import { formatMoney } from "@/lib/format";
import { Close } from "@/components/ui/icons";
import { createWriteOff, type Invoice, type InvoiceDetail } from "@/lib/billing";

interface CreateWriteOffModalProps {
  invoice: Invoice | InvoiceDetail | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const WRITE_OFF_REASONS = [
  "Indigent Patient / Social Welfare Subsidy",
  "Deceased Patient / Uncollectible Estate",
  "Disputed Clinical Charges Reversal",
  "Administrative Goodwill Discount",
  "Unreconciled HMO Contractual Deduction",
  "Statute-Barred Bad Debt",
] as const;

export function CreateWriteOffModal({
  invoice,
  isOpen,
  onClose,
  onSuccess,
}: CreateWriteOffModalProps) {
  const [amount, setAmount] = useState<string>(invoice ? String(invoice.balance) : "0");
  const [reasonCategory, setReasonCategory] = useState<string>(WRITE_OFF_REASONS[0]);
  const [additionalNotes, setAdditionalNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen || !invoice) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!invoice) return;
    setError("");

    const writeOffAmount = Number(amount);
    if (!Number.isFinite(writeOffAmount) || writeOffAmount <= 0) {
      setError("Please specify a valid write-off amount.");
      return;
    }

    if (writeOffAmount > invoice.balance) {
      setError(`Write-off amount cannot exceed outstanding balance (${formatMoney(invoice.balance)}).`);
      return;
    }

    const fullReason = additionalNotes.trim()
      ? `${reasonCategory}: ${additionalNotes.trim()}`
      : reasonCategory;

    setBusy(true);
    try {
      await createWriteOff({
        invoiceId: invoice.id,
        amount: writeOffAmount,
        reason: fullReason,
      });
      onSuccess();
      onClose();
    } catch (err: unknown) {
      console.error("Failed to submit write-off:", err);
      const message =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err !== null && "detail" in err
            ? String((err as { detail: unknown }).detail)
            : "Failed to request write-off.";
      setError(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
    >
      <div className="relative w-full max-w-md rounded-xl border border-border-subtle bg-surface-elevated p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-border-subtle pb-3">
          <div>
            <h3 className="text-base font-semibold text-ink-primary">
              Request Bad Debt / Write-Off
            </h3>
            <p className="text-xs text-ink-soft">
              Submit write-off justification for Invoice #{invoice.id}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-soft hover:bg-surface hover:text-ink-primary"
          >
            <Close className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 p-3 text-xs text-red-700 dark:bg-red-950/30 dark:text-red-400">
            {error}
          </div>
        )}

        <div className="mb-4 rounded-lg bg-surface/60 p-3 text-xs space-y-1">
          <div className="flex justify-between text-ink-soft">
            <span>Patient:</span>
            <span className="font-medium text-ink-primary">{invoice.patientName}</span>
          </div>
          <div className="flex justify-between text-ink-soft">
            <span>EMR Number:</span>
            <span className="font-mono text-ink-primary">{invoice.patientEmrId}</span>
          </div>
          <div className="flex justify-between text-ink-soft">
            <span>Current Outstanding Balance:</span>
            <span className="font-mono font-bold text-amber-600">
              {formatMoney(invoice.balance)}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-ink-soft mb-1">
              Write-Off Amount (₦) *
            </label>
            <input
              type="number"
              step="any"
              min="1"
              max={invoice.balance}
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm font-mono text-ink-primary focus:border-brand focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-soft mb-1">
              Primary Justification / Category *
            </label>
            <select
              value={reasonCategory}
              onChange={(e) => setReasonCategory(e.target.value)}
              className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-xs text-ink-primary focus:border-brand focus:outline-none"
            >
              {WRITE_OFF_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-soft mb-1">
              Additional Audit Notes & Authorizer Reference
            </label>
            <textarea
              rows={2}
              value={additionalNotes}
              onChange={(e) => setAdditionalNotes(e.target.value)}
              className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-xs text-ink-primary focus:border-brand focus:outline-none"
              placeholder="e.g. Approved by Medical Director memo MD/2026/04..."
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-border-subtle pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="rounded-lg border border-border-subtle bg-surface px-4 py-2 text-xs font-medium text-ink-primary hover:bg-surface-elevated disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-rose-700 disabled:opacity-50"
            >
              {busy ? "Submitting..." : "Submit Write-Off Request"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
