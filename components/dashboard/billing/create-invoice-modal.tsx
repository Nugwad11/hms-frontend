"use client";

import { useState, type FormEvent } from "react";
import { formatMoney } from "@/lib/format";
import { Close } from "@/components/ui/icons";
import { createInvoice, type BillLine, type BillingProfile } from "@/lib/billing";

interface CreateInvoiceModalProps {
  selectedLines: BillLine[];
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function CreateInvoiceModal({
  selectedLines,
  isOpen,
  onClose,
  onSuccess,
}: CreateInvoiceModalProps) {
  const [billingProfile, setBillingProfile] = useState<BillingProfile>("Private");
  const [insurerName, setInsurerName] = useState("");
  const [policyNumber, setPolicyNumber] = useState("");
  const [paCode, setPaCode] = useState("");
  const [discount, setDiscount] = useState<string>("0");
  const [vat, setVat] = useState<string>("0");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen || selectedLines.length === 0) return null;

  const patientName = selectedLines[0]?.patientName ?? "Patient";
  const patientEmr = selectedLines[0]?.patientEmrId ?? "";
  const subtotal = selectedLines.reduce((acc, line) => acc + line.amount, 0);
  const discountNum = Number(discount) || 0;
  const vatNum = Number(vat) || 0;
  const total = Math.max(0, subtotal - discountNum + vatNum);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (discountNum > subtotal) {
      setError("Discount cannot exceed subtotal.");
      return;
    }

    if (billingProfile === "Insurance" && !insurerName.trim()) {
      setError("Please specify the Insurer / HMO name for an insurance invoice.");
      return;
    }

    setBusy(true);
    try {
      await createInvoice({
        lineIds: selectedLines.map((l) => l.id),
        billingProfile,
        discount: discountNum,
        vat: vatNum,
        insurerName: billingProfile === "Insurance" ? insurerName.trim() : undefined,
        policyNumber: billingProfile === "Insurance" ? policyNumber.trim() : undefined,
        paCode: billingProfile === "Insurance" ? paCode.trim() : undefined,
      });
      onSuccess();
      onClose();
    } catch (err: unknown) {
      console.error("Failed to generate invoice:", err);
      const message =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err !== null && "detail" in err
            ? String((err as { detail: unknown }).detail)
            : "Failed to generate invoice. Please review selected lines.";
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
      <div className="relative w-full max-w-lg rounded-xl border border-border-subtle bg-surface-elevated p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-border-subtle pb-3">
          <div>
            <h3 className="text-base font-semibold text-ink-primary">
              Generate Itemized Invoice
            </h3>
            <p className="text-xs text-ink-soft">
              Consolidate {selectedLines.length} selected charge lines into an official billing invoice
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
            <span className="font-medium text-ink-primary">{patientName}</span>
          </div>
          <div className="flex justify-between text-ink-soft">
            <span>EMR:</span>
            <span className="font-mono text-ink-primary">{patientEmr}</span>
          </div>
          <div className="flex justify-between text-ink-soft">
            <span>Selected Services:</span>
            <span className="font-medium text-ink-primary">{selectedLines.length} charges</span>
          </div>
          <div className="flex justify-between text-ink-soft">
            <span>Queue Subtotal:</span>
            <span className="font-mono text-ink-primary">{formatMoney(subtotal)}</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-ink-soft mb-1">
              Billing Profile *
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label
                className={`flex cursor-pointer items-center justify-center rounded-lg border p-2.5 text-xs font-medium transition-colors ${
                  billingProfile === "Private"
                    ? "border-brand bg-brand/10 text-brand"
                    : "border-border-subtle bg-surface text-ink-soft"
                }`}
              >
                <input
                  type="radio"
                  name="billingProfile"
                  value="Private"
                  checked={billingProfile === "Private"}
                  onChange={() => setBillingProfile("Private")}
                  className="sr-only"
                />
                Private (Self-Pay)
              </label>
              <label
                className={`flex cursor-pointer items-center justify-center rounded-lg border p-2.5 text-xs font-medium transition-colors ${
                  billingProfile === "Insurance"
                    ? "border-brand bg-brand/10 text-brand"
                    : "border-border-subtle bg-surface text-ink-soft"
                }`}
              >
                <input
                  type="radio"
                  name="billingProfile"
                  value="Insurance"
                  checked={billingProfile === "Insurance"}
                  onChange={() => setBillingProfile("Insurance")}
                  className="sr-only"
                />
                Insurance / HMO
              </label>
            </div>
          </div>

          {billingProfile === "Insurance" && (
            <div className="space-y-3 rounded-lg border border-border-subtle bg-surface/40 p-3">
              <div>
                <label className="block text-xs font-medium text-ink-soft mb-1">
                  Insurer / HMO Name *
                </label>
                <input
                  type="text"
                  required
                  value={insurerName}
                  onChange={(e) => setInsurerName(e.target.value)}
                  className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-1.5 text-xs text-ink-primary focus:border-brand focus:outline-none"
                  placeholder="e.g. Hygeia HMO, Reliance, AXA Mansard"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-ink-soft mb-1">
                    Policy Number
                  </label>
                  <input
                    type="text"
                    value={policyNumber}
                    onChange={(e) => setPolicyNumber(e.target.value)}
                    className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-1.5 text-xs text-ink-primary focus:border-brand focus:outline-none"
                    placeholder="Policy / Enrollee #"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink-soft mb-1">
                    Pre-Auth (PA) Code
                  </label>
                  <input
                    type="text"
                    value={paCode}
                    onChange={(e) => setPaCode(e.target.value)}
                    className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-1.5 text-xs font-mono text-ink-primary focus:border-brand focus:outline-none"
                    placeholder="PA-XXXXXX"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-ink-soft mb-1">
                Discount (₦)
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-1.5 text-xs font-mono text-ink-primary focus:border-brand focus:outline-none"
                placeholder="0.00"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-soft mb-1">
                VAT / Tax (₦)
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={vat}
                onChange={(e) => setVat(e.target.value)}
                className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-1.5 text-xs font-mono text-ink-primary focus:border-brand focus:outline-none"
                placeholder="0.00"
              />
            </div>
          </div>

          <div className="rounded-lg bg-surface/80 p-3 text-xs space-y-1">
            <div className="flex justify-between text-ink-soft">
              <span>Subtotal:</span>
              <span className="font-mono text-ink-primary">{formatMoney(subtotal)}</span>
            </div>
            {discountNum > 0 && (
              <div className="flex justify-between text-emerald-600">
                <span>Discount:</span>
                <span className="font-mono">-{formatMoney(discountNum)}</span>
              </div>
            )}
            {vatNum > 0 && (
              <div className="flex justify-between text-ink-soft">
                <span>VAT:</span>
                <span className="font-mono text-ink-primary">+{formatMoney(vatNum)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-border-subtle pt-1 font-bold text-sm text-ink-primary">
              <span>Total Invoice Amount:</span>
              <span className="font-mono text-brand">{formatMoney(total)}</span>
            </div>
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
              {busy ? "Generating Invoice..." : `Create Invoice (${formatMoney(total)})`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
