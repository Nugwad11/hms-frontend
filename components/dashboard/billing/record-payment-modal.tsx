"use client";

import { useState, type FormEvent } from "react";
import { formatMoney } from "@/lib/format";
import { Close } from "@/components/ui/icons";
import { recordInvoicePayment, type Invoice, type InvoiceDetail } from "@/lib/billing";

interface RecordPaymentModalProps {
  invoice: Invoice | InvoiceDetail | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const PAYMENT_METHODS = [
  "Cash",
  "Card",
  "POS",
  "Transfer",
  "Insurance settlement",
] as const;

export function RecordPaymentModal({
  invoice,
  isOpen,
  onClose,
  onSuccess,
}: RecordPaymentModalProps) {
  const [method, setMethod] = useState<(typeof PAYMENT_METHODS)[number]>("Cash");
  const [amount, setAmount] = useState<string>("");
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen || !invoice) return null;

  // Initialize amount with invoice balance if empty
  const defaultAmount = invoice.balance > 0 ? String(invoice.balance) : "0";
  const currentAmount = amount === "" ? defaultAmount : amount;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!invoice) return;
    setError("");

    const payAmount = Number(currentAmount);
    if (!Number.isFinite(payAmount) || payAmount <= 0) {
      setError("Please enter a valid payment amount greater than zero.");
      return;
    }

    setBusy(true);
    try {
      await recordInvoicePayment({
        invoiceId: invoice.id,
        amount: payAmount,
        method,
        reference: reference.trim() || undefined,
      });
      onSuccess();
      onClose();
    } catch (err: unknown) {
      console.error("Failed to record payment:", err);
      const message =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err !== null && "detail" in err
            ? String((err as { detail: unknown }).detail)
            : "Failed to record payment. Please try again.";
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
              Collect Invoice Payment
            </h3>
            <p className="text-xs text-ink-soft">
              Allocate receipt directly to Invoice #{invoice.id}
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
            <span>Total Invoiced:</span>
            <span className="font-mono text-ink-primary">{formatMoney(invoice.total)}</span>
          </div>
          <div className="flex justify-between text-ink-soft">
            <span>Outstanding Balance:</span>
            <span className="font-mono font-bold text-amber-600">
              {formatMoney(invoice.balance)}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-ink-soft mb-1">
              Payment Method *
            </label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as typeof method)}
              className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm text-ink-primary focus:border-brand focus:outline-none"
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-soft mb-1">
              Amount to Collect (₦) *
            </label>
            <input
              type="number"
              step="any"
              min="1"
              required
              value={currentAmount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm font-mono text-ink-primary focus:border-brand focus:outline-none"
              placeholder="0.00"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-soft mb-1">
              Reference / Transaction ID / POS Slip (Optional)
            </label>
            <input
              type="text"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm text-ink-primary focus:border-brand focus:outline-none"
              placeholder="e.g. POS-89421 or Bank Txn Ref"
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
              className="rounded-lg bg-brand px-4 py-2 text-xs font-medium text-white shadow-sm hover:opacity-90 disabled:opacity-50"
            >
              {busy ? "Recording Payment..." : "Record Payment & Issue Receipt"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
