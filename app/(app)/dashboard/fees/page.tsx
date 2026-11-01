import type { Metadata } from "next";
import Link from "next/link";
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
import {
  CORE_SYSTEM_FEE_KEYS,
  type FeeAssignmentsWire,
} from "@/lib/fees";
import { getFeeAssignments } from "@/lib/fees-server";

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

export const metadata: Metadata = {
  title: "Fees & Tariff Schedule",
};

interface FeesPageProps {
  searchParams?: Promise<{ tab?: string }>;
}

export default async function FeesPage({ searchParams }: FeesPageProps) {
  const session = await getSession();
  const canWrite = session?.permissions.includes("billing:write") ?? false;
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const currentTab = resolvedSearchParams.tab === "queues" ? "queues" : "schedule";

  let billLines: BillLine[] = [];
  let invoices: Invoice[] = [];
  let claims: Claim[] = [];
  let feeItems: FeeItemWire[] = [];
  let feeAssignments: FeeAssignmentsWire;

  try {
    const [fetchedBillLines, fetchedInvoices, fetchedClaims, fetchedFeeItems, fetchedAssignments] =
      await Promise.all([
        serverApiFetch<BillLine[]>("/billing").catch(() => []),
        serverApiFetch<Invoice[]>("/invoices").catch(() => []),
        serverApiFetch<Claim[]>("/claims").catch(() => []),
        serverApiFetch<FeeItemWire[]>("/fees"),
        getFeeAssignments(),
      ]);

    billLines = fetchedBillLines;
    invoices = fetchedInvoices;
    claims = fetchedClaims;
    feeItems = fetchedFeeItems;
    feeAssignments = fetchedAssignments;
  } catch (error) {
    return <DataError title="Fees data could not be loaded" error={error} />;
  }

  // Fee catalogue metrics
  const activeItems = feeItems.filter((item) => item.active);
  const assignedCoreKeysCount = CORE_SYSTEM_FEE_KEYS.filter(
    (k) => Boolean(feeAssignments.assignments[k]),
  ).length;

  const uniqueDepartments = new Set(
    feeItems.map((i) => i.groupName).filter(Boolean),
  );

  const averagePrice =
    activeItems.length > 0
      ? activeItems.reduce((acc, curr) => acc + curr.unitPrice, 0) / activeItems.length
      : 0;

  // Billing queue metrics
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

  // Clinic breakdown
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
        eyebrow="Financial Management"
        title="Hospital Fees & Core Payables"
        description="Maintain the master payable price list, configure core system fee triggers (Registration, Consultations, Admission, Bed stay), and monitor billing queues."
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <MetaPair label="Total payables">{feeItems.length}</MetaPair>
            <MetaPair label="Core triggers configured">
              {assignedCoreKeysCount} of {CORE_SYSTEM_FEE_KEYS.length}
            </MetaPair>
            <MetaPair label="Unbilled queue">{unbilled.length}</MetaPair>
          </div>
        }
      />

      {/* Navigation Tabs */}
      <div className="flex border-b border-line gap-4 text-sm font-medium">
        <Link
          href="/dashboard/fees?tab=schedule"
          className={`flex items-center gap-2 pb-3 transition-colors ${
            currentTab === "schedule"
              ? "border-b-2 border-ink font-semibold text-ink"
              : "text-ink-soft hover:text-ink"
          }`}
        >
          <span>🏷️ Master Fee Schedule & Core Assignments</span>
          <span className="rounded-full bg-canvas-alt px-2 py-0.5 text-xs text-ink-soft">
            {feeItems.length}
          </span>
        </Link>
        <Link
          href="/dashboard/fees?tab=queues"
          className={`flex items-center gap-2 pb-3 transition-colors ${
            currentTab === "queues"
              ? "border-b-2 border-ink font-semibold text-ink"
              : "text-ink-soft hover:text-ink"
          }`}
        >
          <span>📋 Live Billing Queues & Invoices</span>
          {unbilled.length > 0 && (
            <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">
              {unbilled.length} unbilled
            </span>
          )}
        </Link>
      </div>

      {currentTab === "schedule" ? (
        <>
          {/* Master Fee Schedule Metrics */}
          <MetricRow>
            <Metric
              label="Active payables"
              value={formatNumber(activeItems.length)}
              meta={`${feeItems.length} catalogue entries`}
            />
            <Metric
              label="Core system triggers"
              value={`${assignedCoreKeysCount} / ${CORE_SYSTEM_FEE_KEYS.length}`}
              tone={assignedCoreKeysCount === CORE_SYSTEM_FEE_KEYS.length ? "success" : "warn"}
              meta="Auto-billed workflow charges"
            />
            <Metric
              label="Department groups"
              value={formatNumber(uniqueDepartments.size)}
              meta="Clinical & admin services"
            />
            <Metric
              label="Average tariff"
              value={formatMoney(averagePrice)}
              meta="Across active catalogue"
            />
          </MetricRow>

          {/* Master Fee Catalogue & Core Assignments Interactive Actions */}
          <FeeCatalogActions
            items={feeItems}
            assignments={feeAssignments}
            canWrite={canWrite}
          />
        </>
      ) : (
        <>
          {/* Billing Queue Metrics */}
          <MetricRow>
            <Metric
              label="Unbilled value"
              value={formatMoney(unbilledValue)}
              meta={`${unbilled.length} queued services`}
              tone={unbilledValue > 0 ? "warn" : "neutral"}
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
            <Metric
              label="Clinic service centres"
              value={clinicRows.length}
              meta="Recorded bill line groups"
            />
          </MetricRow>

          {/* Clinic Breakdown Table */}
          <Panel>
            <PanelHeader
              title="Clinic Fee Breakdown"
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
                      <Th>Clinic / Service Centre</Th>
                      <Th>Category</Th>
                      <Th align="right">Charges</Th>
                      <Th align="right">Total Fees</Th>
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
                        <Td align="right" className="tabular-nums font-semibold">
                          {formatMoney(row.amount)}
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          {/* Unbilled Services Queue */}
          <Panel>
            <PanelHeader
              title="Unbilled Services Queue"
              count={unbilled.length}
              description="Live charge queue ready to be finalized into patient invoices."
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
                        <Td align="right" className="tabular-nums font-medium">
                          {formatMoney(line.amount)}
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          {/* Outstanding Invoices */}
          <Panel>
            <PanelHeader
              title="Invoices with Outstanding Balance"
              count={outstanding.length}
              description="Open patient invoices with remaining balances awaiting settlement."
            />
            {outstanding.length === 0 ? (
              <EmptyState
                title="No outstanding invoices"
                description="All issued invoices are settled in full or no balances remain."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[54rem] border-collapse text-left text-[0.8125rem]">
                  <thead>
                    <tr>
                      <Th>Patient</Th>
                      <Th>Profile</Th>
                      <Th>Issued</Th>
                      <Th align="right">Total</Th>
                      <Th align="right">Paid</Th>
                      <Th align="right">Balance</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {outstanding.map((invoice) => (
                      <tr key={invoice.id} className="hover:bg-canvas-alt/60">
                        <Td>
                          <PatientLink
                            emrId={invoice.patientEmrId}
                            name={invoice.patientName}
                          />
                        </Td>
                        <Td>
                          <StatusBadge status={invoice.billingProfile} />
                          {invoice.insurerName ? (
                            <span className="ml-2 text-xs text-ink-soft">
                              {invoice.insurerName}
                            </span>
                          ) : null}
                        </Td>
                        <Td className="whitespace-nowrap text-ink-faint">
                          {formatDate(invoice.issuedAt)}
                        </Td>
                        <Td align="right" className="tabular-nums">
                          {formatMoney(invoice.total)}
                        </Td>
                        <Td align="right" className="tabular-nums text-success-700">
                          {formatMoney(invoice.amountPaid)}
                        </Td>
                        <Td align="right" className="tabular-nums font-bold text-warn-800">
                          {formatMoney(invoice.balance)}
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          {/* Insurance Claims */}
          <Panel>
            <PanelHeader
              title="Insurance Claims"
              count={claims.length}
              description="Corporate and HMO third-party billing claims."
            />
            {claims.length === 0 ? (
              <EmptyState
                title="No claims"
                description="No insurance claims recorded for this facility."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[48rem] border-collapse text-left text-[0.8125rem]">
                  <thead>
                    <tr>
                      <Th>Patient</Th>
                      <Th>Insurer</Th>
                      <Th>Status</Th>
                      <Th align="right">Lines</Th>
                      <Th>Raised</Th>
                      <Th align="right">Amount</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {claims.map((claim) => (
                      <tr key={claim.id} className="hover:bg-canvas-alt/60">
                        <Td>
                          <PatientLink
                            emrId={claim.patientEmrId}
                            name={claim.patientName}
                          />
                        </Td>
                        <Td className="font-medium text-ink">{claim.insurer}</Td>
                        <Td>
                          <StatusBadge status={claim.state} />
                        </Td>
                        <Td align="right" className="tabular-nums">
                          {formatNumber(claim.lines)}
                        </Td>
                        <Td className="whitespace-nowrap text-ink-faint">
                          {formatDate(claim.raisedAt)}
                        </Td>
                        <Td align="right" className="tabular-nums font-semibold">
                          {formatMoney(claim.amount)}
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </>
      )}
    </div>
  );
}
