"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { buttonClasses } from "@/components/ui/button";
import { ApiError } from "@/lib/api-problem";
import { apiFetch } from "@/lib/api";
import type { GatewaySettingsWire, InvoiceOption } from "@/lib/dashboard-data";

export function PaymentActions({
  settings,
  invoices,
  canWrite,
  canManageGateway,
}: {
  settings: GatewaySettingsWire | null;
  invoices: InvoiceOption[];
  canWrite: boolean;
  canManageGateway: boolean;
}) {
  const router = useRouter();
  const [paymentError, setPaymentError] = useState("");
  const [gatewayError, setGatewayError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [allocationPatient, setAllocationPatient] = useState(
    invoices.find((invoice) => !invoice.voidedAt && invoice.balance > 0)?.patientEmrId ?? "",
  );

  async function recordPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPaymentError("");
    setNotice("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const allocations = form
      .getAll("invoiceId")
      .map((value) => {
        const invoiceId = String(value);
        const amount = Number(form.get(`allocation.${invoiceId}`));
        return { invoiceId, amount };
      })
      .filter((allocation) => Number.isFinite(allocation.amount) && allocation.amount > 0);
    try {
      if (allocations.length === 0) {
        throw new Error("Select at least one invoice and enter an allocation amount.");
      }
      const amount =
        allocations.reduce((total, allocation) => total + Math.round(allocation.amount * 100), 0) /
        100;
      await apiFetch("/payments", {
        method: "POST",
        body: {
          allocations,
          amount,
          method: String(form.get("method")),
          reference: String(form.get("reference") || "") || null,
        },
      });
      setNotice("Payment recorded.");
      event.currentTarget.reset();
      router.refresh();
    } catch (error) {
      setPaymentError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function saveGatewaySettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setGatewayError("");
    setNotice("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const provider = String(form.get("activeProvider"));
    try {
      await apiFetch<GatewaySettingsWire>("/payments/gateway/settings", {
        method: "PUT",
        body: {
          activeProvider: provider === "disabled" ? null : provider,
        },
      });
      setNotice("Payment gateway settings saved.");
      router.refresh();
    } catch (error) {
      setGatewayError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function initiateOnlinePayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPaymentError("");
    setNotice("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      const result = await apiFetch<{ authorizationUrl: string }>(
        "/payments/gateway/initiate",
        {
          method: "POST",
          body: {
            invoiceId: String(form.get("onlineInvoiceId")),
            email: String(form.get("email")),
          },
        },
      );
      if (!result.authorizationUrl)
        throw new Error("The payment provider did not return a checkout URL.");
      window.location.assign(result.authorizationUrl);
    } catch (error) {
      setPaymentError(errorMessage(error));
      setBusy(false);
    }
  }

  const payableInvoices = invoices.filter(
    (invoice) => !invoice.voidedAt && invoice.balance > 0,
  );
  const allocationInvoices = payableInvoices.filter(
    (invoice) => invoice.patientEmrId === allocationPatient,
  );
  const allocationPatients = [
    ...new Map(
      payableInvoices.map((invoice) => [invoice.patientEmrId, invoice.patientName]),
    ),
  ];

  return (
    <>
      {(notice || paymentError || gatewayError) && (
        <div aria-live="polite" className="space-y-2">
          {notice && (
            <p className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-900">
              {notice}
            </p>
          )}
          {paymentError && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
            >
              {paymentError}
            </p>
          )}
          {gatewayError && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
            >
              {gatewayError}
            </p>
          )}
        </div>
      )}

      {canWrite && (
        <section className="rounded-xl border border-line bg-canvas p-5">
          <h2 className="text-[0.9375rem] font-semibold text-ink">
            Record a payment
          </h2>
          <p className="mt-1 text-sm text-ink-faint">
            Allocate one receipt across one or more outstanding invoices for the same patient.
          </p>
          {payableInvoices.length === 0 ? (
            <p className="mt-4 text-sm text-ink-soft">
              There are no outstanding invoices available to pay.
            </p>
          ) : (
            <form
              onSubmit={recordPayment}
              className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
            >
              <fieldset className="space-y-2 sm:col-span-2 lg:col-span-4">
                <legend className="mb-2 text-xs font-medium text-ink-soft">
                  Invoice allocations
                </legend>
                <label className="mb-2 block max-w-sm space-y-1 text-xs font-medium text-ink-soft">
                  Patient
                  <select
                    value={allocationPatient}
                    onChange={(event) => setAllocationPatient(event.currentTarget.value)}
                    className={fieldClass}
                  >
                    {allocationPatients.map(([patientEmrId, patientName]) => (
                      <option key={patientEmrId} value={patientEmrId}>
                        {patientName} · {patientEmrId}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="max-h-56 space-y-2 overflow-y-auto rounded-md border border-line p-3">
                  {allocationInvoices.map((invoice) => (
                    <div
                      key={invoice.id}
                      className="grid items-center gap-2 sm:grid-cols-[minmax(0,1fr)_12rem]"
                    >
                      <label className="flex items-center gap-2 text-sm text-ink">
                        <input type="checkbox" name="invoiceId" value={invoice.id} />
                        <span>
                          {invoice.id} · {invoice.patientName} · balance{" "}
                          {formatNaira(invoice.balance)}
                        </span>
                      </label>
                      <input
                        aria-label={`Allocation for ${invoice.id}`}
                        name={`allocation.${invoice.id}`}
                        type="number"
                        min="0"
                        max={invoice.balance}
                        step="0.01"
                        placeholder="Amount (₦)"
                        className={fieldClass}
                      />
                    </div>
                  ))}
                </div>
              </fieldset>
              <label className="space-y-1 text-xs font-medium text-ink-soft">
                Method
                <select name="method" required className={fieldClass}>
                  {[
                    "Cash",
                    "Card",
                    "Transfer",
                    "POS",
                    "Insurance settlement",
                  ].map((method) => (
                    <option key={method}>{method}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-xs font-medium text-ink-soft">
                Reference (optional)
                <input name="reference" maxLength={80} className={fieldClass} />
              </label>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={busy}
                  className={buttonClasses("primary", "sm")}
                >
                  {busy ? "Saving…" : "Record payment"}
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      {canWrite &&
        settings?.enabled &&
        settings.activeProvider &&
        payableInvoices.length > 0 && (
          <section className="rounded-xl border border-line bg-canvas p-5">
            <h2 className="text-[0.9375rem] font-semibold text-ink">
              Collect online
            </h2>
            <p className="mt-1 text-sm text-ink-faint">
              Start a hosted checkout through the facility’s active{" "}
              {settings.activeProvider} gateway.
            </p>
            <form
              onSubmit={initiateOnlinePayment}
              className="mt-4 grid gap-3 sm:grid-cols-3"
            >
              <label className="space-y-1 text-xs font-medium text-ink-soft">
                Invoice
                <select name="onlineInvoiceId" required className={fieldClass}>
                  {payableInvoices.map((invoice) => (
                    <option key={invoice.id} value={invoice.id}>
                      {invoice.id} · {invoice.patientName} ·{" "}
                      {formatNaira(invoice.balance)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-xs font-medium text-ink-soft">
                Payer email
                <input
                  name="email"
                  type="email"
                  required
                  maxLength={254}
                  className={fieldClass}
                />
              </label>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={busy}
                  className={buttonClasses("primary", "sm")}
                >
                  {busy ? "Starting checkout…" : "Continue to checkout"}
                </button>
              </div>
            </form>
          </section>
        )}

      {canManageGateway && settings && (
        <section className="rounded-xl border border-line bg-canvas p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-[0.9375rem] font-semibold text-ink">
                Online payment gateway
              </h2>
              <p className="mt-1 text-sm text-ink-faint">
                Choose the facility provider. Provider credentials are managed
                by deployment configuration.
              </p>
            </div>
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-medium ${settings.enabled ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-900"}`}
            >
              {settings.enabled ? "Deployment enabled" : "Deployment disabled"}
            </span>
          </div>
          <form
            onSubmit={saveGatewaySettings}
            className="mt-4 flex flex-wrap items-end gap-3"
          >
            <label className="space-y-1 text-xs font-medium text-ink-soft">
              Active provider
              <select
                name="activeProvider"
                defaultValue={settings.activeProvider ?? "disabled"}
                className={fieldClass}
              >
                <option value="disabled">Disabled</option>
                <option value="Paystack">Paystack</option>
                <option value="Moniepoint">Moniepoint</option>
              </select>
            </label>
            <button
              type="submit"
              disabled={busy}
              className={buttonClasses("secondary", "sm")}
            >
              {busy ? "Saving…" : "Save gateway settings"}
            </button>
          </form>
        </section>
      )}
    </>
  );
}

const fieldClass =
  "block min-h-9 w-full rounded-md border border-line-input bg-canvas px-3 py-2 text-sm text-ink";

function formatNaira(amount: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);
}

function errorMessage(error: unknown): string {
  return error instanceof ApiError
    ? `${error.message}${error.requestId ? ` (request ${error.requestId})` : ""}`
    : error instanceof Error
      ? error.message
      : "The request failed. Please try again.";
}
