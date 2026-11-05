import type { Metadata } from "next";
import Link from "next/link";
import { DataError } from "@/components/dashboard/data-error";
import { PageHeader, MetaPair } from "@/components/dashboard/page-header";
import { PatientLink } from "@/components/dashboard/patient-cell";
import { Metric, MetricRow } from "@/components/dashboard/metric";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState, Panel, PanelHeader, Td, Th } from "@/components/ui/panel";
import { PaymentActions } from "@/components/dashboard/payment-actions";
import { Receipt } from "@/components/ui/icons";
import { formatDateTime, formatMoney } from "@/lib/format";
import { getSession } from "@/lib/session";
import { serverApiFetch } from "@/lib/api-server";
import type {
  GatewaySettingsWire,
  InvoiceOption,
  PaymentWire,
} from "@/lib/dashboard-data";

export const metadata: Metadata = { title: "Payments" };

interface InvoiceRecord extends InvoiceOption {
  patientEmrId: string;
  amountPaid: number;
  total: number;
  issuedAt: string;
}

export default async function PaymentsPage() {
  const session = await getSession();
  const permissions = session?.permissions ?? [];
  const canWrite = permissions.includes("billing:write");
  const canManageGateway = permissions.includes("billing:manage_gateway");

  let payments: PaymentWire[];
  let invoices: InvoiceRecord[];
  try {
    [payments, invoices] = await Promise.all([
      serverApiFetch<PaymentWire[]>("/payments?take=100"),
      serverApiFetch<InvoiceRecord[]>("/invoices"),
    ]);
  } catch (error) {
    return <DataError title="Payment data could not be loaded" error={error} />;
  }

  let settings: GatewaySettingsWire | null = null;
  let settingsError: unknown = null;
  if (canManageGateway || canWrite) {
    try {
      settings = await serverApiFetch<GatewaySettingsWire>(
        "/payments/gateway/settings",
      );
    } catch (error) {
      settingsError = error;
    }
  }

  const paidTotal = payments
    .filter((payment) => !payment.reversedAt)
    .reduce((sum, payment) => sum + payment.amount, 0);
  const activeInvoices = invoices.filter(
    (invoice) => !invoice.voidedAt && invoice.balance > 0,
  );

  return (
    <div className="mx-auto max-w-[100rem] space-y-8">
      <PageHeader
        eyebrow="Financial"
        title="Payments"
        description="Review the payment ledger, record an offline payment, and manage the facility’s active Paystack or Moniepoint gateway."
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <MetaPair label="Ledger entries">{payments.length}</MetaPair>
            <MetaPair label="Invoices with balance">
              {activeInvoices.length}
            </MetaPair>
          </div>
        }
      />

      {/* Cross-Module Financial Interconnectivity Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-xl border border-brand/20 bg-brand/5 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-white">
            <Receipt className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-xs font-semibold text-ink-primary">
              Hospital Invoicing & Revenue Clearinghouse
            </h4>
            <p className="text-xs text-ink-soft">
              Manage itemized patient bills, department unbilled queues, running inpatient accounts, and HMO claims.
            </p>
          </div>
        </div>
        <Link
          href="/dashboard/billing"
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-brand px-3 py-1.5 text-xs font-medium text-white shadow-sm hover:opacity-90 transition-opacity"
        >
          Open Billing & Revenue &rarr;
        </Link>
      </div>

      <MetricRow>
        <Metric
          label="Recorded payments"
          value={payments.length}
          meta="Most recent 100 ledger entries"
        />
        <Metric
          label="Collected"
          value={formatMoney(paidTotal)}
          meta="Excludes reversed entries"
          tone="success"
        />
        <Metric
          label="Outstanding invoices"
          value={formatMoney(
            activeInvoices.reduce((sum, invoice) => sum + invoice.balance, 0),
          )}
          meta={`${activeInvoices.length} invoices`}
          tone="warn"
        />
      </MetricRow>

      {(canManageGateway || canWrite) && settingsError !== null && (
        <DataError
          title="Gateway settings could not be loaded"
          error={settingsError}
        />
      )}
      <PaymentActions
        settings={settings}
        invoices={invoices}
        canWrite={canWrite}
        canManageGateway={canManageGateway && settings !== null}
      />

      <Panel>
        <PanelHeader
          title="Payment ledger"
          count={payments.length}
          description="Recorded successful payments for this facility."
        />
        {payments.length === 0 ? (
          <EmptyState
            title="No payments recorded"
            description="Payments recorded against invoices will appear here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[54rem] border-collapse text-left text-[0.8125rem]">
              <thead>
                <tr>
                  <Th>Received</Th>
                  <Th>Patient</Th>
                  <Th>Invoice</Th>
                  <Th>Method</Th>
                  <Th>Reference</Th>
                  <Th>Status</Th>
                  <Th align="right">Amount</Th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-canvas-alt/60">
                    <Td className="whitespace-nowrap text-ink-faint">
                      {formatDateTime(payment.receivedAt)}
                    </Td>
                    <Td>
                      <PatientLink
                        emrId={payment.patientEmrId}
                        name={payment.patientName}
                      />
                    </Td>
                    <Td className="font-mono text-[0.75rem] text-ink-soft">
                      {payment.allocations.length > 0
                        ? payment.allocations
                            .map((allocation) => allocation.invoiceNumber)
                            .join(", ")
                        : (payment.invoiceNumber ?? "Unallocated")}
                    </Td>
                    <Td>{payment.method}</Td>
                    <Td className="font-mono text-[0.75rem] text-ink-faint">
                      {payment.reference ?? "—"}
                    </Td>
                    <Td>
                      <StatusBadge
                        status={payment.reversedAt ? "Reversed" : "Recorded"}
                      />
                    </Td>
                    <Td
                      align="right"
                      className="whitespace-nowrap tabular-nums"
                    >
                      {formatMoney(payment.amount)}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
