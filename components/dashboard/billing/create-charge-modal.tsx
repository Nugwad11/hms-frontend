"use client";

import { useState, type FormEvent } from "react";
import { formatMoney } from "@/lib/format";
import { Close } from "@/components/ui/icons";
import { createCharge } from "@/lib/billing";
import type { FeeItemWire } from "@/lib/dashboard-data";
import type { PatientRef } from "@/lib/patients";

interface CreateChargeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  feeItems: FeeItemWire[];
  patients?: PatientRef[];
}

const SERVICE_CENTRES = [
  "Consultation",
  "Laboratory",
  "Radiology / Imaging",
  "Pharmacy",
  "Nursing & Ward Care",
  "Inpatient Accommodation",
  "Surgical & Minor Procedures",
  "Physiotherapy",
  "Medical Records / HIM",
  "Emergency Triage",
] as const;

export function CreateChargeModal({
  isOpen,
  onClose,
  onSuccess,
  feeItems,
  patients = [],
}: CreateChargeModalProps) {
  const [selectedPatientId, setSelectedPatientId] = useState<string>("");
  const [selectedFeeId, setSelectedFeeId] = useState<string>("");
  const [quantity, setQuantity] = useState<number>(1);
  const [serviceCentre, setServiceCentre] = useState<string>(SERVICE_CENTRES[0]);
  const [discount, setDiscount] = useState<string>("0");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const activeFeeItems = feeItems.filter((item) => item.active);
  const selectedFee = activeFeeItems.find((f) => f.id === selectedFeeId);
  const unitPrice = selectedFee?.unitPrice ?? 0;
  const subtotal = unitPrice * (quantity || 1);
  const discountNum = Number(discount) || 0;
  const total = Math.max(0, subtotal - discountNum);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (!selectedPatientId) {
      setError("Please select a patient.");
      return;
    }

    if (!selectedFeeId) {
      setError("Please select a fee item from the master tariff schedule.");
      return;
    }

    setBusy(true);
    try {
      // Generate a client source ID for auditing
      const sourceId = crypto.randomUUID();
      await createCharge({
        patientId: selectedPatientId,
        feeItemId: selectedFeeId,
        quantity: quantity || 1,
        discount: discountNum,
        serviceCentre,
        sourceType: "manual_charge",
        sourceId,
        tab: "Unbilled",
      });
      onSuccess();
      onClose();
    } catch (err: unknown) {
      console.error("Failed to raise charge:", err);
      const message =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err !== null && "detail" in err
            ? String((err as { detail: unknown }).detail)
            : "Failed to raise charge. Please verify inputs.";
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
              Raise Hospital Charge
            </h3>
            <p className="text-xs text-ink-soft">
              Capture department service charge using the master tariff catalogue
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-ink-soft mb-1">
              Patient *
            </label>
            {patients.length > 0 ? (
              <select
                required
                value={selectedPatientId}
                onChange={(e) => setSelectedPatientId(e.target.value)}
                className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm text-ink-primary focus:border-brand focus:outline-none"
              >
                <option value="">Select patient account...</option>
                {patients.map((p) => (
                  <option key={p.emrId} value={p.emrId}>
                    {p.name} ({p.emrId}) — {p.billingProfile}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                required
                placeholder="Enter Patient UUID or EMR ID (e.g. EMR/16/05/0001)"
                value={selectedPatientId}
                onChange={(e) => setSelectedPatientId(e.target.value)}
                className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm text-ink-primary focus:border-brand focus:outline-none"
              />
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-soft mb-1">
              Fee Item (Master Tariff Schedule) *
            </label>
            <select
              required
              value={selectedFeeId}
              onChange={(e) => setSelectedFeeId(e.target.value)}
              className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm text-ink-primary focus:border-brand focus:outline-none"
            >
              <option value="">Select tariff item...</option>
              {activeFeeItems.map((fee) => (
                <option key={fee.id} value={fee.id}>
                  [{fee.category}] {fee.name} — {formatMoney(fee.unitPrice)}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-ink-soft mb-1">
                Department / Service Centre *
              </label>
              <select
                value={serviceCentre}
                onChange={(e) => setServiceCentre(e.target.value)}
                className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm text-ink-primary focus:border-brand focus:outline-none"
              >
                {SERVICE_CENTRES.map((sc) => (
                  <option key={sc} value={sc}>
                    {sc}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-soft mb-1">
                Quantity *
              </label>
              <input
                type="number"
                min="1"
                max="1000"
                required
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm text-ink-primary focus:border-brand focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-soft mb-1">
              Discount Amount (₦)
            </label>
            <input
              type="number"
              step="any"
              min="0"
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm font-mono text-ink-primary focus:border-brand focus:outline-none"
              placeholder="0.00"
            />
          </div>

          {/* Pricing Preview */}
          {selectedFee && (
            <div className="rounded-lg bg-surface/80 p-3 text-xs space-y-1">
              <div className="flex justify-between text-ink-soft">
                <span>Unit Price:</span>
                <span className="font-mono text-ink-primary">{formatMoney(unitPrice)}</span>
              </div>
              <div className="flex justify-between text-ink-soft">
                <span>Quantity:</span>
                <span className="font-mono text-ink-primary">{quantity}</span>
              </div>
              {discountNum > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Discount:</span>
                  <span className="font-mono">-{formatMoney(discountNum)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-border-subtle pt-1 font-bold text-ink-primary">
                <span>Net Total:</span>
                <span className="font-mono text-sm text-brand">{formatMoney(total)}</span>
              </div>
            </div>
          )}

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
              {busy ? "Adding Charge..." : "Raise Charge to Unbilled Queue"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
