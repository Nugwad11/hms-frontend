import type { Metadata } from "next";
import { DataError } from "@/components/dashboard/data-error";
import { PageHeader, MetaPair } from "@/components/dashboard/page-header";
import { PatientLink } from "@/components/dashboard/patient-cell";
import { Metric, MetricRow } from "@/components/dashboard/metric";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState, Panel, PanelHeader, Td, Th } from "@/components/ui/panel";
import { FeeCatalogActions } from "@/components/dashboard/fee-catalog-actions";
import {
  formatDate,
  formatDateTime,
  formatMoney,
  formatNumber,
} from "@/lib/format";
import { serverApiFetch } from "@/lib/api-server";
import { getSession } from "@/lib/session";
import type { FeeItemWire } from "@/lib/dashboard-data";

interface BillLine {
  id: string;
  patientEmrId: string;
  patientName: string;
  description: string;
  category: string;
  serviceCentre: string;
  amount: number;
  orderedAt: string;
  billed: boolean;
}

interface Invoice {
  id: string;
  patientEmrId: string;
  patientName: string;
  billingProfile: string;
  insurerName: string | null;
  total: number;
  amountPaid: number;
  balance: number;
  issuedAt: string;
  voidedAt: string | null;
}

interface Claim {
  id: string;
  patientEmrId: string;
  patientName: string;
  insurer: string;
  amount: number;
  state: string;
  lines: number;
  raisedAt: string;
}

export const metadata: Metadata = { title: "Fees" };

export default async function FeesPage() {
  const session = await getSession();
  const canWrite = session?.permissions.includes("billing:write") ?? false;
  let billLines: BillLine[];
  let invoices: Invoice[];
  let claims: Claim[];
  let feeItems: FeeItemWire[];
  try {
    [billLines, invoices, claims, feeItems] = await Promise.all([
      serverApiFetch<BillLine[]>("/billing"),
      serverApiFetch<Invoice[]>("/invoices"),
      serverApiFetch<Claim[]>("/claims"),
      serverApiFetch<FeeItemWire[]>("/fees"),
    ]);
  } catch (error) {
    return <DataError title="Fees data could not be loaded" error={error} />;
  }

  const unbilled = billLines.filter((line) => !line.billed);
  const outstanding = invoices.filter(
    (invoice) => !invoice.voidedAt && invoice.balance > 0,
  );
  const unbilledValue = unbilled.reduce((sum, line) => sum + line.amount, 0);
  const balanceValue = outstanding.reduce(
    (sum, invoice) => sum + invoice.balance,
    0,
  );
  const openClaims = claims.filter((claim) => claim.state === "Open");
  const clinicBreakdown = new Map<
    string,
    { serviceCentre: string; category: string; count: number; amount: number }
  >();
  for (const line of billLines) {
    const key = `${line.serviceCentre}\u0000${line.category}`;
    const current = clinicBreakdown.get(key) ?? {
      serviceCentre: line.serviceCentre,
      category: line.category,
      count: 0,
      amount: 0,
    };
    current.count += 1;
    current.amount += line.amount;
    clinicBreakdown.set(key, current);
  }
  const clinicRows = [...clinicBreakdown.values()].sort(
    (a, b) =>
      a.serviceCentre.localeCompare(b.serviceCentre) ||
      a.category.localeCompare(b.category),
  );

  return (
    <div className="mx-auto max-w-[100rem] space-y-8">
      <PageHeader
        eyebrow="Financial"
        title="Fees"
        description="Maintain the facility price list, review clinic charge totals, and follow invoices and insurance claims."
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <MetaPair label="Unbilled services">{unbilled.length}</MetaPair>
            <MetaPair label="Outstanding invoices">
              {outstanding.length}
            </MetaPair>
            <MetaPair label="Open claims">{openClaims.length}</MetaPair>
          </div>
        }
      />

      <MetricRow>
        <Metric
          label="Active fee items"
          value={formatNumber(feeItems.filter((item) => item.active).length)}
          meta={`${feeItems.length} catalogue entries`}
        />
        <Metric
          label="Unbilled value"
          value={formatMoney(unbilledValue)}
          meta={`${unbilled.length} services`}
        />
        <Metric
          label="Invoice balance"
          value={formatMoney(balanceValue)}
          tone={balanceValue > 0 ? "warn" : "neutral"}
          meta={`${outstanding.length} outstanding invoices`}
        />
        <Metric
          label="Claims in progress"
          value={openClaims.length}
          meta={`${claims.length} claims recorded`}
        />
      </MetricRow>

      <Panel>
        <PanelHeader
          title="Facility fee catalogue"
          count={feeItems.length}
          description="Active prices are copied to new bill lines; existing charges keep their original price."
        />
        {feeItems.length === 0 ? (
          <EmptyState
            title="No fee items"
            description="Add fee items to create a shared clinic price list for billing."
          />
        ) : null}
        <FeeCatalogActions items={feeItems} canWrite={canWrite} />
      </Panel>

      <Panel>
        <PanelHeader
          title="Clinic fee breakdown"
          count={clinicRows.length}
          description="Recorded bill-line totals grouped by service centre and charge category."
        />
        {clinicRows.length === 0 ? (
          <EmptyState
            title="No clinic charges"
            description="Bill lines will be grouped here as clinic services are recorded."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] border-collapse text-left text-[0.8125rem]">
              <thead>
                <tr>
                  <Th>Clinic / service centre</Th>
                  <Th>Category</Th>
                  <Th align="right">Charges</Th>
                  <Th align="right">Total fees</Th>
                </tr>
              </thead>
              <tbody>
                {clinicRows.map((row) => (
                  <tr
                    key={`${row.serviceCentre}:${row.category}`}
                    className="hover:bg-canvas-alt/60"
                  >
                    <Td className="font-medium text-ink">
                      {row.serviceCentre}
                    </Td>
                    <Td>
                      <StatusBadge status={row.category} />
                    </Td>
                    <Td align="right" className="tabular-nums">
                      {formatNumber(row.count)}
                    </Td>
                    <Td align="right" className="tabular-nums">
                      {formatMoney(row.amount)}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel>
        <PanelHeader
          title="Unbilled services"
          count={unbilled.length}
          description="Live charge queue from the billing service."
        />
        {unbilled.length === 0 ? (
          <EmptyState
            title="No unbilled services"
            description="All current charge lines are billed or the queue is empty."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[54rem] border-collapse text-left text-[0.8125rem]">
              <thead>
                <tr>
                  <Th>Service</Th>
                  <Th>Patient</Th>
                  <Th>Category</Th>
                  <Th>Centre</Th>
                  <Th>Ordered</Th>
                  <Th align="right">Amount</Th>
                </tr>
              </thead>
              <tbody>
                {unbilled.map((line) => (
                  <tr key={line.id} className="hover:bg-canvas-alt/60">
                    <Td className="font-medium text-ink">{line.description}</Td>
                    <Td>
                      <PatientLink
                        emrId={line.patientEmrId}
                        name={line.patientName}
                      />
                    </Td>
                    <Td>
                      <StatusBadge status={line.category} />
                    </Td>
                    <Td className="text-ink-soft">{line.serviceCentre}</Td>
                    <Td className="whitespace-nowrap text-ink-faint">
                      {formatDateTime(line.orderedAt)}
                    </Td>
                    <Td
                      align="right"
                      className="whitespace-nowrap tabular-nums"
                    >
                      {formatMoney(line.amount)}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel>
        <PanelHeader
          title="Invoices"
          count={invoices.length}
          description="Issued patient invoices and remaining balances."
        />
        {invoices.length === 0 ? (
          <EmptyState
            title="No invoices"
            description="Invoices returned by the billing service will appear here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[56rem] border-collapse text-left text-[0.8125rem]">
              <thead>
                <tr>
                  <Th>Invoice</Th>
                  <Th>Patient</Th>
                  <Th>Profile</Th>
                  <Th>Insurer</Th>
                  <Th>Issued</Th>
                  <Th align="right">Total</Th>
                  <Th align="right">Paid</Th>
                  <Th align="right">Balance</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((invoice) => (
                  <tr key={invoice.id} className="hover:bg-canvas-alt/60">
                    <Td className="font-mono text-[0.75rem] text-ink-soft">
                      {invoice.id}
                    </Td>
                    <Td>
                      <PatientLink
                        emrId={invoice.patientEmrId}
                        name={invoice.patientName}
                      />
                    </Td>
                    <Td>{invoice.billingProfile}</Td>
                    <Td>{invoice.insurerName ?? "—"}</Td>
                    <Td className="whitespace-nowrap text-ink-faint">
                      {formatDate(invoice.issuedAt)}
                    </Td>
                    <Td align="right" className="tabular-nums">
                      {formatMoney(invoice.total)}
                    </Td>
                    <Td align="right" className="tabular-nums">
                      {formatMoney(invoice.amountPaid)}
                    </Td>
                    <Td align="right" className="tabular-nums">
                      {formatMoney(invoice.balance)}
                    </Td>
                    <Td>
                      <StatusBadge
                        status={
                          invoice.voidedAt
                            ? "Voided"
                            : invoice.balance <= 0
                              ? "Paid"
                              : "Outstanding"
                        }
                      />
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel>
        <PanelHeader
          title="Insurance claims"
          count={claims.length}
          description="Claim status and submitted amounts."
        />
        {claims.length === 0 ? (
          <EmptyState
            title="No claims"
            description="Claims returned by the billing service will appear here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[48rem] border-collapse text-left text-[0.8125rem]">
              <thead>
                <tr>
                  <Th>Claim</Th>
                  <Th>Patient</Th>
                  <Th>Insurer</Th>
                  <Th align="right">Lines</Th>
                  <Th align="right">Amount</Th>
                  <Th>Raised</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {claims.map((claim) => (
                  <tr key={claim.id} className="hover:bg-canvas-alt/60">
                    <Td className="font-mono text-[0.75rem] text-ink-soft">
                      {claim.id}
                    </Td>
                    <Td>
                      <PatientLink
                        emrId={claim.patientEmrId}
                        name={claim.patientName}
                      />
                    </Td>
                    <Td>{claim.insurer}</Td>
                    <Td align="right" className="tabular-nums">
                      {claim.lines}
                    </Td>
                    <Td align="right" className="tabular-nums">
                      {formatMoney(claim.amount)}
                    </Td>
                    <Td className="whitespace-nowrap text-ink-faint">
                      {formatDate(claim.raisedAt)}
                    </Td>
                    <Td>
                      <StatusBadge status={claim.state} />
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
