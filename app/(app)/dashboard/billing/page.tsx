import type { Metadata } from "next";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader, MetaPair } from "@/components/dashboard/page-header";
import { PatientLink } from "@/components/dashboard/patient-cell";
import { Metric, MetricRow } from "@/components/dashboard/metric";
import { EmptyState, Panel, PanelHeader, Tabs, Td, Th } from "@/components/ui/panel";
import { formatDate, formatDateTime, formatMoney } from "@/lib/format";
import { BILLING_TABS, claims, getPatient, unbilledLines } from "@/lib/mock-data";

/**
 * Patients' Billing.
 *
 * Claim status runs Draft → Open → Paid. Unbilled services are laboratory,
 * procedure and radiology work that has been ordered but not yet billed, and
 * a patient with a credit facility can have work completed against it.
 */
export const metadata: Metadata = {
  title: "Billing",
};

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const active = tab ?? "Unbilled";

  const unbilledTotal = unbilledLines.reduce((sum, line) => sum + line.amount, 0);
  const openClaims = claims.filter((c) => c.state === "Open");
  const draftClaims = claims.filter((c) => c.state === "Draft");
  const outstanding = claims
    .filter((c) => c.state !== "Paid")
    .reduce((sum, c) => sum + c.amount, 0);

  return (
    <div className="mx-auto max-w-[100rem] space-y-8">
      <PageHeader
        eyebrow="Patients' Billing"
        title="Billing"
        description="Unbilled services, claim lifecycle and patient accounts. Credit limit and holding account decide whether work can be completed before settlement."
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <MetaPair label="Unbilled">{unbilledLines.length}</MetaPair>
            <MetaPair label="Open claims">{openClaims.length}</MetaPair>
            <MetaPair label="Draft claims">{draftClaims.length}</MetaPair>
          </div>
        }
        actions={
          <button type="button" className={buttonClasses("primary", "sm")}>
            Raise invoice
          </button>
        }
      />

      <MetricRow>
        <Metric
          label="Unbilled value"
          value={formatMoney(unbilledTotal)}
          tone={unbilledLines.length > 0 ? "warn" : "neutral"}
          meta={`${unbilledLines.length} services awaiting billing`}
        />
        <Metric
          label="Claims outstanding"
          value={formatMoney(outstanding)}
          meta={`${openClaims.length + draftClaims.length} claims not yet paid`}
        />
        <Metric
          label="Paid this period"
          value={formatMoney(
            claims.filter((c) => c.state === "Paid").reduce((sum, c) => sum + c.amount, 0),
          )}
          tone="success"
          meta={`${claims.filter((c) => c.state === "Paid").length} claims settled`}
        />
        <Metric
          label="Insurance schemes"
          value={claims.length ? new Set(claims.map((c) => c.insurer)).size : 0}
          meta="Distinct insurers on open work"
        />
      </MetricRow>

      <Tabs
        items={BILLING_TABS.map((name) => ({
          label: name,
          href: `/dashboard/billing?tab=${encodeURIComponent(name)}`,
          count: countFor(name),
        }))}
        active={`/dashboard/billing?tab=${encodeURIComponent(active)}`}
      />

      {active === "Unbilled" && (
        <Panel>
          <PanelHeader
            title="Unbilled services"
            count={unbilledLines.length}
            description="Laboratory, procedure and radiology work ordered but not yet billed. Billing a service clears it from this list."
            action={
              <button type="button" className={buttonClasses("secondary", "sm")}>
                Bill selected
              </button>
            }
          />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[52rem] border-collapse text-left text-[0.8125rem]">
              <thead>
                <tr>
                  <Th>Service</Th>
                  <Th>Patient</Th>
                  <Th>Category</Th>
                  <Th>Service centre</Th>
                  <Th>Ordered</Th>
                  <Th align="right">Amount</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {unbilledLines.map((line) => {
                  const patient = getPatient(line.patientEmrId);
                  // Work can only complete before settlement while credit remains.
                  const overLimit =
                    patient !== undefined &&
                    patient.creditLimit > 0 &&
                    patient.outstandingBalance >= patient.creditLimit;

                  return (
                    <tr key={line.id} className="hover:bg-canvas-alt/60">
                      <Td className="font-medium text-ink">{line.description}</Td>
                      <Td>
                        <PatientLink emrId={line.patientEmrId} name={line.patientName} />
                      </Td>
                      <Td>
                        <StatusBadge status={line.category} className="capitalize" />
                      </Td>
                      <Td className="text-ink-soft">{line.serviceCentre}</Td>
                      <Td className="whitespace-nowrap text-ink-faint">
                        {formatDateTime(line.orderedAt)}
                      </Td>
                      <Td align="right" className="whitespace-nowrap tabular-nums text-ink">
                        {formatMoney(line.amount)}
                      </Td>
                      <Td align="right">
                        <span className="flex items-center justify-end gap-2">
                          {overLimit && (
                            <StatusBadge status="Overdue">Credit limit reached</StatusBadge>
                          )}
                          <button type="button" className={buttonClasses("secondary", "sm")}>
                            Bill
                          </button>
                        </span>
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t border-line-strong">
                  <Td className="font-medium text-ink">Total</Td>
                  <Td />
                  <Td />
                  <Td />
                  <Td />
                  <Td
                    align="right"
                    className="whitespace-nowrap font-semibold tabular-nums text-ink"
                  >
                    {formatMoney(unbilledTotal)}
                  </Td>
                  <Td />
                </tr>
              </tfoot>
            </table>
          </div>
        </Panel>
      )}

      {active === "Invoice/Claims" && (
        <Panel>
          <PanelHeader
            title="Invoice / claims"
            count={claims.length}
            description="Claim status runs Draft → Open → Paid. A payment authorisation code is carried once the claim is submitted."
          />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[52rem] border-collapse text-left text-[0.8125rem]">
              <thead>
                <tr>
                  <Th>Claim</Th>
                  <Th>Patient</Th>
                  <Th>Insurer</Th>
                  <Th>Raised</Th>
                  <Th>PA code</Th>
                  <Th align="right">Lines</Th>
                  <Th align="right">Amount</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {claims.map((claim) => (
                  <tr key={claim.id} className="hover:bg-canvas-alt/60">
                    <Td className="whitespace-nowrap font-mono text-[0.75rem] text-ink-soft">
                      {claim.id}
                    </Td>
                    <Td>
                      <PatientLink emrId={claim.patientEmrId} name={claim.patientName} />
                    </Td>
                    <Td className="text-ink-soft">{claim.insurer}</Td>
                    <Td className="whitespace-nowrap text-ink-soft">
                      {formatDate(claim.raisedAt)}
                      {claim.paidAt && (
                        <span className="block text-[0.75rem] text-success-700">
                          Paid {formatDate(claim.paidAt)}
                        </span>
                      )}
                    </Td>
                    <Td className="whitespace-nowrap font-mono text-[0.75rem] text-ink-faint">
                      {claim.paCode ?? "—"}
                    </Td>
                    <Td align="right" className="tabular-nums text-ink-soft">
                      {claim.lines}
                    </Td>
                    <Td align="right" className="whitespace-nowrap tabular-nums text-ink">
                      {formatMoney(claim.amount)}
                    </Td>
                    <Td>
                      <StatusBadge status={claim.state} />
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {active !== "Unbilled" && active !== "Invoice/Claims" && (
        <Panel>
          <PanelHeader
            title={active}
            description={placeholderDescription(active)}
          />
          <EmptyState
            title={`No ${active.toLowerCase()} for this period`}
            description="This ledger is populated once entries are raised against it."
          />
        </Panel>
      )}
    </div>
  );
}

function countFor(name: string): number | undefined {
  switch (name) {
    case "Unbilled":
      return unbilledLines.length;
    case "Invoice/Claims":
      return claims.length;
    default:
      return undefined;
  }
}

function placeholderDescription(name: string): string {
  switch (name) {
    case "To be reviewed":
      return "Services awaiting review before an invoice is raised.";
    case "Insurance Bills":
      return "Bills routed to an insurer rather than the patient directly.";
    case "Holding Account":
      return "Payments held on a patient account pending allocation.";
    case "PA Codes":
      return "Payment authorisation codes issued by the insurer.";
    case "Quotation":
      return "Quotations issued before treatment is confirmed.";
    case "Packages":
      return "Package plans a patient is enrolled on.";
    default:
      return "Entries recorded against this ledger.";
  }
}
