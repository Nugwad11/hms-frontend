"use client";

import { useState, useEffect } from "react";
import { formatDateTime, formatMoney } from "@/lib/format";
import { StatusBadge } from "@/components/ui/badge";
import { Print, Close } from "@/components/ui/icons";
import { apiFetch } from "@/lib/api";
import type { Invoice, InvoiceDetail } from "@/lib/billing";

interface InvoiceModalProps {
  invoice: Invoice | InvoiceDetail | null;
  onClose: () => void;
  onCollectPayment?: (invoice: Invoice | InvoiceDetail) => void;
  onSubmitClaim?: (invoice: Invoice | InvoiceDetail) => void;
  onRequestWriteOff?: (invoice: Invoice | InvoiceDetail) => void;
}

export function InvoiceModal({
  invoice,
  onClose,
  onCollectPayment,
  onSubmitClaim,
  onRequestWriteOff,
}: InvoiceModalProps) {
  const [detail, setDetail] = useState<InvoiceDetail | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!invoice) {
      setDetail(null);
      return;
    }

    // If detail already contains lines and payments, use it directly
    if ("lines" in invoice && Array.isArray((invoice as InvoiceDetail).lines)) {
      setDetail(invoice as InvoiceDetail);
      return;
    }

    // Otherwise fetch the detailed invoice
    let active = true;
    setLoading(true);
    apiFetch<InvoiceDetail>(`/invoices/${encodeURIComponent(invoice.id)}`)
      .then((res) => {
        if (active) setDetail(res);
      })
      .catch((err) => {
        console.error("Failed to fetch full invoice details:", err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [invoice]);

  if (!invoice) return null;

  const current = detail ?? (invoice as unknown as InvoiceDetail);
  const isPaid = current.balance <= 0 && !current.voidedAt;
  const isPartial = current.amountPaid > 0 && current.balance > 0 && !current.voidedAt;
  const isUnpaid = current.amountPaid === 0 && current.balance > 0 && !current.voidedAt;
  const isVoided = Boolean(current.voidedAt);

  const statusLabel = isVoided ? "Voided" : isPaid ? "Paid" : isPartial ? "Partial" : "Unpaid";

  function handlePrint() {
    window.print();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 print:p-0 print:bg-white"
    >
      <div className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-border-subtle bg-surface-elevated p-6 shadow-2xl print:max-h-none print:w-full print:border-none print:shadow-none print:p-8">
        {/* Top Action Bar (hidden in print) */}
        <div className="mb-6 flex items-center justify-between border-b border-border-subtle pb-4 print:hidden">
          <div className="flex items-center gap-2">
            <span className="font-mono text-sm font-semibold text-ink-primary">
              Invoice #{current.id}
            </span>
            <StatusBadge status={statusLabel} />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-ink-primary hover:bg-surface-elevated"
            >
              <Print className="h-4 w-4" />
              Print / PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-ink-soft hover:bg-surface hover:text-ink-primary"
            >
              <Close className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Printable Hospital Invoice Document */}
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between border-b border-border-subtle pb-6">
            <div>
              <div className="text-xl font-bold tracking-tight text-ink-primary">
                MERIDIAN HEALTH SYSTEM
              </div>
              <p className="text-xs text-ink-soft">
                Hospital Billing & Revenue Management
              </p>
              <p className="text-xs text-ink-soft">
                Clinical Services, Inpatient Care & Diagnostic Centre
              </p>
            </div>
            <div className="text-right">
              <div className="font-mono text-lg font-bold text-ink-primary">
                {current.id}
              </div>
              <div className="text-xs text-ink-soft">
                Date: {formatDateTime(current.issuedAt)}
              </div>
              <div className="mt-1">
                <span className="inline-block rounded px-2 py-0.5 text-xs font-semibold uppercase tracking-wider bg-surface text-ink-primary">
                  {current.billingProfile} Billing
                </span>
              </div>
            </div>
          </div>

          {/* Patient & Billing Info */}
          <div className="grid grid-cols-2 gap-4 rounded-lg bg-surface/50 p-4 text-xs">
            <div>
              <span className="font-semibold text-ink-soft uppercase tracking-wider block mb-1">
                Billed To Patient:
              </span>
              <div className="font-medium text-ink-primary text-sm">{current.patientName}</div>
              <div className="font-mono text-ink-soft">EMR: {current.patientEmrId}</div>
              {current.patient?.phone && (
                <div className="text-ink-soft">Phone: {current.patient.phone}</div>
              )}
            </div>

            <div>
              <span className="font-semibold text-ink-soft uppercase tracking-wider block mb-1">
                Account Details:
              </span>
              {current.billingProfile === "Insurance" ? (
                <>
                  <div className="font-medium text-ink-primary">
                    HMO: {current.insurerName || "—"}
                  </div>
                  <div className="text-ink-soft">Policy: {current.policyNumber || "—"}</div>
                  <div className="font-mono text-ink-soft">PA Code: {current.paCode || "—"}</div>
                </>
              ) : (
                <div className="text-ink-soft">
                  Self-Paying / Private Out-Of-Pocket Patient Account
                </div>
              )}
              {current.voidedAt && (
                <div className="mt-2 text-red-600 font-medium">
                  Voided on {formatDateTime(current.voidedAt)}: {current.voidReason || "No reason given"}
                </div>
              )}
            </div>
          </div>

          {/* Itemized Bill Lines */}
          <div>
            <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-soft">
              Itemized Hospital Charges
            </div>
            <div className="overflow-hidden rounded-lg border border-border-subtle">
              <table className="min-w-full divide-y divide-border-subtle text-left text-xs">
                <thead className="bg-surface font-medium text-ink-soft">
                  <tr>
                    <th className="px-3 py-2">Service / Description</th>
                    <th className="px-3 py-2">Department</th>
                    <th className="px-3 py-2">Category</th>
                    <th className="px-3 py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle bg-surface-elevated">
                  {loading && !detail?.lines ? (
                    <tr>
                      <td colSpan={4} className="py-4 text-center text-ink-soft">
                        Loading itemized lines...
                      </td>
                    </tr>
                  ) : detail?.lines && detail.lines.length > 0 ? (
                    detail.lines.map((line) => (
                      <tr key={line.id}>
                        <td className="px-3 py-2 font-medium text-ink-primary">
                          {line.description}
                        </td>
                        <td className="px-3 py-2 text-ink-soft">{line.serviceCentre}</td>
                        <td className="px-3 py-2 text-ink-soft">{line.category}</td>
                        <td className="px-3 py-2 text-right font-mono text-ink-primary">
                          {formatMoney(line.amount)}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="py-4 text-center text-ink-soft">
                        Standard hospital charge aggregation ({formatMoney(current.subtotal)})
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Financial Totals */}
          <div className="flex justify-end">
            <div className="w-64 space-y-1.5 text-xs">
              <div className="flex justify-between text-ink-soft">
                <span>Subtotal:</span>
                <span className="font-mono text-ink-primary">{formatMoney(current.subtotal)}</span>
              </div>
              {current.discount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Discount:</span>
                  <span className="font-mono">-{formatMoney(current.discount)}</span>
                </div>
              )}
              {current.vat > 0 && (
                <div className="flex justify-between text-ink-soft">
                  <span>VAT:</span>
                  <span className="font-mono text-ink-primary">+{formatMoney(current.vat)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-border-subtle pt-1.5 font-semibold text-ink-primary">
                <span>Invoice Total:</span>
                <span className="font-mono">{formatMoney(current.total)}</span>
              </div>
              <div className="flex justify-between text-emerald-600">
                <span>Amount Paid:</span>
                <span className="font-mono">{formatMoney(current.amountPaid)}</span>
              </div>
              <div className="flex justify-between border-t border-border-subtle pt-1.5 font-bold text-sm text-ink-primary">
                <span>Balance Due:</span>
                <span className={`font-mono ${current.balance > 0 ? "text-amber-600" : "text-emerald-600"}`}>
                  {formatMoney(current.balance)}
                </span>
              </div>
            </div>
          </div>

          {/* Payments Ledger Section */}
          {detail?.payments && detail.payments.length > 0 && (
            <div className="border-t border-border-subtle pt-4">
              <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-soft">
                Payment Receipts Received
              </div>
              <div className="space-y-1">
                {detail.payments.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded bg-surface/50 px-3 py-1.5 text-xs"
                  >
                    <div>
                      <span className="font-medium text-ink-primary">{p.method}</span>
                      {p.reference && (
                        <span className="ml-2 font-mono text-ink-soft">Ref: {p.reference}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-ink-soft">{formatDateTime(p.receivedAt)}</span>
                      <span className="font-mono font-medium text-emerald-600">
                        {formatMoney(p.amount)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Footer note */}
          <div className="border-t border-border-subtle pt-4 text-center text-[10px] text-ink-soft">
            Thank you for choosing Meridian Health System. This is a computer-generated billing document.
          </div>
        </div>

        {/* Modal Action Buttons (hidden in print) */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4 print:hidden">
          <div className="flex items-center gap-2">
            {current.balance > 0 && !current.voidedAt && onCollectPayment && (
              <button
                type="button"
                onClick={() => onCollectPayment(current)}
                className="rounded-lg bg-brand px-3 py-1.5 text-xs font-medium text-white shadow-sm hover:opacity-90"
              >
                Collect Payment
              </button>
            )}
            {current.billingProfile === "Insurance" && !current.voidedAt && onSubmitClaim && (
              <button
                type="button"
                onClick={() => onSubmitClaim(current)}
                className="rounded-lg border border-border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-ink-primary hover:bg-surface-elevated"
              >
                Submit HMO Claim
              </button>
            )}
            {current.balance > 0 && !current.voidedAt && onRequestWriteOff && (
              <button
                type="button"
                onClick={() => onRequestWriteOff(current)}
                className="rounded-lg border border-border-subtle px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20"
              >
                Request Write-Off
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-border-subtle bg-surface px-4 py-1.5 text-xs font-medium text-ink-primary hover:bg-surface-elevated"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
