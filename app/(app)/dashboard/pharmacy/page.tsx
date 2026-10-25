import type { Metadata } from "next";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader, MetaPair } from "@/components/dashboard/page-header";
import { PatientLink } from "@/components/dashboard/patient-cell";
import { PharmacyStockActions } from "@/components/dashboard/pharmacy-stock-actions";
import { EmptyState, Panel, PanelHeader, Tabs, Td, Th } from "@/components/ui/panel";
import { formatDate, formatDateTime, formatMoney } from "@/lib/format";
import { getDrugBatches, getPharmacyDrugs, getPharmacyStock, getPrescriptions } from "@/lib/pharmacy";
import type { Prescription } from "@/lib/types";
import { getSession } from "@/lib/session";

/**
 * Pharmacy.
 *
 * A prescription names a business unit, formulary, generic, brand, frequency,
 * dose and duration in days. Filling requires a batch with valid expiry and
 * stock above zero; completing is blocked while a bill is outstanding unless
 * the patient has a credit facility.
 *
 * Live backend data from `GET /api/v1/prescriptions` and `GET /api/v1/drugs/batches`.
 */
export const metadata: Metadata = {
  title: "Pharmacy",
};

export default async function PharmacyPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const active = tab ?? "open";

  const [prescriptions, drugBatches, pharmacyStock, drugs, session] = await Promise.all([
    getPrescriptions(),
    getDrugBatches(),
    getPharmacyStock(),
    getPharmacyDrugs(),
    getSession(),
  ]);
  const canManageStock = session?.permissions.includes("pharmacy:manage_stock") ?? false;

  const byState = (state: string) => prescriptions.filter((p) => p.state === state);
  const open = byState("Open");
  const filled = byState("Filled");

  const tabs = [
    { label: "Open prescriptions", href: "/dashboard/pharmacy", count: open.length },
    { label: "To fill", href: "/dashboard/pharmacy?tab=fill", count: open.length },
    { label: "Filled", href: "/dashboard/pharmacy?tab=filled", count: filled.length },
    { label: "Completed", href: "/dashboard/pharmacy?tab=completed", count: byState("Completed").length },
    { label: "Stock", href: "/dashboard/pharmacy?tab=stock", count: pharmacyStock.length },
  ];

  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <div className="mx-auto max-w-[100rem] space-y-8">
      <PageHeader
        eyebrow="Pharmacy"
        title="Pharmacy"
        description="Prescriptions are written from Chart/SOAP, the patient's regimen tab, or the Pharmacy module. Allergy alerts are raised at prescribing and again at dispensing."
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <MetaPair label="Open">{open.length}</MetaPair>
            <MetaPair label="Filled">{filled.length}</MetaPair>
            <MetaPair label="Allergy alerts">
              {prescriptions.filter((p) => p.allergyAlert).length}
            </MetaPair>
            <MetaPair label="Awaiting settlement">
              {prescriptions.filter((p) => (p.outstandingBill ?? 0) > 0).length}
            </MetaPair>
          </div>
        }
        actions={
          <button type="button" className={buttonClasses("primary", "sm")}>
            New prescription
          </button>
        }
      />

      <Tabs
        items={tabs}
        active={`/dashboard/pharmacy${active === "open" ? "" : `?tab=${active}`}`}
      />

      {active === "open" && (
        <PrescriptionList
          title="Open prescriptions"
          description="Written and awaiting dispensing."
          rows={open}
          action="Fill"
        />
      )}

      {active === "fill" && (
        <div className="space-y-6">
          <PrescriptionList
            title="To fill"
            description="Fill requires a brand, batch and quantity. Only batches with a valid expiry and stock above zero are listed."
            rows={open}
            action="Fill"
            showFormulary
          />

          <Panel>
            <PanelHeader
              title="Available batches"
              count={drugBatches.length}
              description="Batches are listed only while stock is above zero and the expiry date is still valid."
            />
            {drugBatches.length === 0 ? (
              <EmptyState title="No batches available" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[44rem] border-collapse text-left text-[0.8125rem]">
                  <thead>
                    <tr>
                      <Th>Brand</Th>
                      <Th>Batch</Th>
                      <Th>Expiry</Th>
                      <Th align="right">Stock</Th>
                      <Th>Availability</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {drugBatches.map((batch) => {
                      const expired = batch.expiry < todayStr;
                      return (
                        <tr key={batch.id} className="hover:bg-canvas-alt/60">
                          <Td className="font-medium text-ink">{batch.brand}</Td>
                          <Td className="font-mono text-[0.75rem] text-ink-soft">
                            {batch.batchNo}
                          </Td>
                          <Td className="whitespace-nowrap text-ink-soft">
                            {formatDate(batch.expiry)}
                          </Td>
                          <Td align="right" className="tabular-nums text-ink">
                            {batch.stock} {batch.unit}
                          </Td>
                          <Td>
                            {expired || batch.stock === 0 ? (
                              <StatusBadge status="Rejected">
                                {expired ? "Expired" : "Out of stock"}
                              </StatusBadge>
                            ) : batch.forceAvailable ? (
                              <StatusBadge status="Awaiting approval">
                                Force availability
                              </StatusBadge>
                            ) : (
                              <StatusBadge status="Approved">In stock</StatusBadge>
                            )}
                          </Td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </div>
      )}

      {active === "filled" && (
        <PrescriptionList
          title="Filled prescriptions"
          description="Dispensed and costed. Completion is blocked while a bill is outstanding unless the patient has a credit facility."
          rows={filled}
          action="Complete"
          showFormulary
        />
      )}

      {active === "completed" && (
        <PrescriptionList
          title="Completed prescriptions"
          description="Dispensed and settled."
          rows={byState("Completed")}
          action="Print"
        />
      )}

      {active === "stock" && (
        <div className="space-y-6">
          <Panel>
            <PanelHeader
              title="Pharmacy stock batches"
              count={pharmacyStock.length}
              description="All received batches, including expired and empty batches. New receipts are recorded in the stock ledger."
              action={<PharmacyStockActions drugs={drugs} canManageStock={canManageStock} />}
            />
            {pharmacyStock.length === 0 ? (
              <EmptyState title="No pharmacy stock received" description="Receive a batch manually or upload a CSV to start tracking pharmacy stock." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[64rem] border-collapse text-left text-[0.8125rem]">
                  <thead>
                    <tr>
                      <Th>Drug</Th>
                      <Th>Brand</Th>
                      <Th>Batch</Th>
                      <Th>Expiry</Th>
                      <Th align="right">Stock</Th>
                      <Th align="right">Reserved</Th>
                      <Th align="right">Unit cost</Th>
                      <Th>Supplier</Th>
                      <Th>Status</Th>
                      <Th>Received</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {pharmacyStock.map((batch) => {
                      const expired = batch.expiry < todayStr;
                      return (
                        <tr key={batch.id} className="hover:bg-canvas-alt/60">
                          <Td>
                            <span className="font-medium text-ink">{batch.generic}</span>
                            <span className="ml-2 text-xs text-ink-soft">{batch.strength}</span>
                          </Td>
                          <Td className="font-medium text-ink">{batch.brand}</Td>
                          <Td className="font-mono text-[0.75rem] text-ink-soft">
                            {batch.batchNo}
                          </Td>
                          <Td className="whitespace-nowrap text-ink-soft">
                            {formatDate(batch.expiry)}
                          </Td>
                          <Td align="right" className="tabular-nums text-ink">
                            {batch.stock} {batch.unit}
                          </Td>
                          <Td align="right" className="tabular-nums text-ink">{batch.reserved}</Td>
                          <Td align="right" className="tabular-nums text-ink">{formatMoney(batch.unitPrice)}</Td>
                          <Td>{batch.supplier ?? "—"}</Td>
                          <Td>
                            <StatusBadge
                              status={
                                expired ? "Rejected" : batch.stock === 0 ? "Cancelled" : "Approved"
                              }
                            >
                              {expired ? "Expired" : batch.stock === 0 ? "Out of stock" : "In stock"}
                            </StatusBadge>
                          </Td>
                          <Td className="whitespace-nowrap text-ink-faint">{formatDateTime(batch.receivedAt)}</Td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          <Panel>
            <PanelHeader title="Substitutions" description="Brands replaced and the reason given." />
            {prescriptions.filter((p) => p.substitution).length === 0 ? (
              <EmptyState title="No substitutions recorded" />
            ) : (
              <ul className="divide-y divide-line">
                {prescriptions
                  .filter((p) => p.substitution)
                  .map((prescription) => (
                    <li key={prescription.id} className="px-5 py-3.5">
                      <p className="text-[0.8125rem] text-ink">
                        {prescription.substitution!.from} → {prescription.substitution!.to}
                      </p>
                      <p className="mt-0.5 text-[0.75rem] text-ink-faint">
                        {prescription.substitution!.reason} ·{" "}
                        {formatDateTime(prescription.substitution!.at)} ·{" "}
                        {prescription.patientName}
                      </p>
                    </li>
                  ))}
              </ul>
            )}
          </Panel>
        </div>
      )}
    </div>
  );
}

function PrescriptionList({
  title,
  description,
  rows,
  action,
  showFormulary = false,
}: {
  title: string;
  description: string;
  rows: Prescription[];
  action: string;
  showFormulary?: boolean;
}) {
  if (rows.length === 0) {
    return (
      <Panel>
        <PanelHeader title={title} count={0} description={description} />
        <EmptyState title="Nothing in this queue" />
      </Panel>
    );
  }

  return (
    <Panel>
      <PanelHeader title={title} count={rows.length} description={description} />
      <ul className="divide-y divide-line">
        {rows.map((prescription) => {
          const blocked = (prescription.outstandingBill ?? 0) > 0;

          return (
            <li key={prescription.id} className="px-5 py-4">
              <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <PatientLink
                      emrId={prescription.patientEmrId}
                      name={prescription.patientName}
                    />
                    <StatusBadge status={prescription.state} />
                    <StatusBadge status={prescription.origin} />
                  </div>

                  <p className="mt-1.5 text-[0.75rem] text-ink-faint">
                    <span className="font-mono">{prescription.id}</span> ·{" "}
                    {prescription.businessUnit} · written{" "}
                    {formatDateTime(prescription.writtenAt)} via {prescription.writtenVia}
                    {prescription.formulary && ` · ${prescription.formulary}`}
                  </p>

                  {prescription.allergyAlert && (
                    <p className="mt-2 inline-block rounded-lg bg-danger-50 px-2.5 py-1.5 text-[0.8125rem] text-danger-700 ring-1 ring-inset ring-danger-200">
                      Allergy alert — {prescription.allergyAlert}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  className={buttonClasses("secondary", "sm")}
                  disabled={blocked && action === "Complete"}
                  title={
                    blocked && action === "Complete"
                      ? "Blocked by an outstanding bill unless the patient has a credit facility"
                      : undefined
                  }
                >
                  {action}
                </button>
              </div>

              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[36rem] border-collapse text-left text-[0.8125rem]">
                  <thead>
                    <tr>
                      <Th>Generic</Th>
                      <Th>Brand</Th>
                      <Th>Strength</Th>
                      <Th>Frequency</Th>
                      <Th>Dose</Th>
                      <Th align="right">Days</Th>
                      <Th>Refill</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {prescription.lines.map((line) => (
                      <tr key={line.id}>
                        <Td className="font-medium text-ink">{line.generic}</Td>
                        <Td className="text-ink-soft">{line.brand}</Td>
                        <Td className="whitespace-nowrap text-ink-soft">{line.strength}</Td>
                        <Td className="whitespace-nowrap text-ink-soft">{line.frequency}</Td>
                        <Td className="text-ink">{line.dose ?? "—"}</Td>
                        <Td align="right" className="tabular-nums text-ink-soft">
                          {line.durationDays}
                        </Td>
                        <Td className="text-ink-faint">{line.refillable ? "Yes" : "No"}</Td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {(showFormulary || prescription.cost !== undefined || prescription.substitution) && (
                <p className="mt-2.5 text-[0.75rem] text-ink-faint">
                  {prescription.cost !== undefined && <>Cost {formatMoney(prescription.cost)}. </>}
                  {prescription.substitution &&
                    `Substituted ${prescription.substitution.from} with ${prescription.substitution.to} — ${prescription.substitution.reason}. `}
                  {blocked && (
                    <span className="text-danger-700">
                      Outstanding {formatMoney(prescription.outstandingBill ?? 0)} blocks
                      completion.
                    </span>
                  )}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
