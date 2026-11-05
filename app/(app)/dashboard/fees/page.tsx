import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { DataError } from "@/components/dashboard/data-error";
import { PageHeader, MetaPair } from "@/components/dashboard/page-header";
import { Metric, MetricRow } from "@/components/dashboard/metric";
import { FeeCatalogActions } from "@/components/dashboard/fee-catalog-actions";
import { formatMoney, formatNumber } from "@/lib/format";
import { serverApiFetch } from "@/lib/api-server";
import { getSession } from "@/lib/session";
import type { FeeItemWire } from "@/lib/dashboard-data";
import { CORE_SYSTEM_FEE_KEYS, type FeeAssignmentsWire } from "@/lib/fees";
import { getFeeAssignments } from "@/lib/fees-server";
import { Receipt } from "@/components/ui/icons";

export const metadata: Metadata = {
  title: "Fees & Master Tariff Schedule — Meridian HMS",
};

interface FeesPageProps {
  searchParams?: Promise<{ tab?: string }>;
}

export default async function FeesPage({ searchParams }: FeesPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  if (resolvedSearchParams.tab === "queues") {
    redirect("/dashboard/billing?tab=unbilled");
  }

  const session = await getSession();
  const canWrite = session?.permissions.includes("billing:write") ?? false;

  let feeItems: FeeItemWire[] = [];
  let feeAssignments: FeeAssignmentsWire;

  try {
    const [fetchedFeeItems, fetchedAssignments] = await Promise.all([
      serverApiFetch<FeeItemWire[]>("/fees"),
      getFeeAssignments(),
    ]);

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

  return (
    <div className="mx-auto max-w-[100rem] space-y-6">
      <PageHeader
        eyebrow="Financial Management"
        title="Master Tariff Schedule & Core Fees"
        description="Maintain the hospital price catalogue, configure core workflow charges (Registration, Consultations, Admission, Bed stay), and manage billing tariffs."
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <MetaPair label="Total payables">{feeItems.length}</MetaPair>
            <MetaPair label="Core triggers configured">
              {assignedCoreKeysCount} of {CORE_SYSTEM_FEE_KEYS.length}
            </MetaPair>
            <MetaPair label="Active tariffs">{activeItems.length}</MetaPair>
          </div>
        }
      />

      {/* Cross-Module Integration Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-xl border border-brand/20 bg-brand/5 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-white">
            <Receipt className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-xs font-semibold text-ink-primary">
              Hospital Billing & Revenue Clearinghouse
            </h4>
            <p className="text-xs text-ink-soft">
              Generate patient invoices, review department queues (Lab, Pharmacy, Inpatient, Procedures), and manage HMO claims.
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

      {/* Master Fee Schedule Metrics */}
      <MetricRow>
        <Metric
          label="Active payables"
          value={formatNumber(activeItems.length)}
          meta={`${feeItems.length} catalogue entries`}
          tone="brand"
        />
        <Metric
          label="Core system triggers"
          value={`${assignedCoreKeysCount} / ${CORE_SYSTEM_FEE_KEYS.length}`}
          tone={assignedCoreKeysCount === CORE_SYSTEM_FEE_KEYS.length ? "brand" : "warn"}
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
    </div>
  );
}
