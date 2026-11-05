"use client";

import { useState, type FormEvent } from "react";
import { formatMoney } from "@/lib/format";
import { Close } from "@/components/ui/icons";
import { createClaim, type Invoice, type InvoiceDetail } from "@/lib/billing";

interface CreateClaimModalProps {
  invoice: Invoice | InvoiceDetail | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function CreateClaimModal({
  invoice,
  isOpen,
  onClose,
  onSuccess,
}: CreateClaimModalProps) {
  const [insurerName, setInsurerName] = useState(invoice?.insurerName ?? "");
  const [insurerCode, setInsurerCode] = useState("");
  const [policyNumber, setPolicyNumber] = useState(invoice?.policyNumber ?? "");
  const [paCode, setPaCode] = useState(invoice?.paCode ?? "");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen || !invoice) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!invoice) return;
    setError("");

    if (!insurerName.trim()) {
      setError("Please provide the insurer name.");
      return;
    }

    setBusy(true);
    try {
      await createClaim({
        invoiceId: invoice.id,
        insurerName: insurerName.trim(),
        insurerCode: insurerCode.trim() || undefined,
        policyNumber: policyNumber.trim() || undefined,
        paCode: paCode.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      onSuccess();
      onClose();
    } catch (err: unknown) {
      console.error("Failed to submit claim:", err);
      const message =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err !== null && "detail" in err
            ? String((err as { detail: unknown }).detail)
            : "Failed to create claim. Please try again.";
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
              Raise HMO / Insurance Claim
            </h3>
            <p className="text-xs text-ink-soft">
              Generate primary claim for Invoice #{invoice.id}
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
            <span>Invoice Total:</span>
            <span className="font-mono text-ink-primary">{formatMoney(invoice.total)}</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-ink-soft mb-1">
              Insurer / HMO Name *
            </label>
            <input
              type="text"
              required
              value={insurerName}
              onChange={(e) => setInsurerName(e.target.value)}
              className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm text-ink-primary focus:border-brand focus:outline-none"
              placeholder="e.g. AXA Mansard, Hygeia, Reliance HMO"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-ink-soft mb-1">
                Insurer Code
              </label>
              <input
                type="text"
                value={insurerCode}
                onChange={(e) => setInsurerCode(e.target.value)}
                className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm font-mono text-ink-primary focus:border-brand focus:outline-none"
                placeholder="HMO-01"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-soft mb-1">
                Policy Number
              </label>
              <input
                type="text"
                value={policyNumber}
                onChange={(e) => setPolicyNumber(e.target.value)}
                className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm text-ink-primary focus:border-brand focus:outline-none"
                placeholder="POL-XXXXX"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-soft mb-1">
              Pre-Authorization (PA) Code
            </label>
            <input
              type="text"
              value={paCode}
              onChange={(e) => setPaCode(e.target.value)}
              className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm font-mono text-ink-primary focus:border-brand focus:outline-none"
              placeholder="PA-XXXXXX"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-soft mb-1">
              Claim Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm text-ink-primary focus:border-brand focus:outline-none"
              placeholder="Clinical justifications, diagnosis notes..."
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
              {busy ? "Submitting..." : "Generate & Queue Claim"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
