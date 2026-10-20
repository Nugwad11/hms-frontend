import type { Metadata } from "next";
import { PageHeader, MetaPair } from "@/components/dashboard/page-header";
import { AddWardButton } from "@/components/dashboard/ward-modal";
import { WardsOverview } from "@/components/dashboard/wards-overview";
import { WardBedBulkUpload } from "@/components/dashboard/ward-bed-bulk-upload";
import { getDetailedWards } from "@/lib/wards-server";
import { serverApiFetch } from "@/lib/api-server";
import type { DepartmentOption } from "@/lib/departments";

export const metadata: Metadata = {
  title: "Wards & Bed Capacity",
};

export default async function WardsPage() {
  const [wards, departments] = await Promise.all([
    getDetailedWards(),
    serverApiFetch<DepartmentOption[]>("/departments").catch(() => []),
  ]);

  const totalBeds = wards.reduce((sum, w) => sum + w.bedCount, 0);
  const totalOccupied = wards.reduce((sum, w) => sum + w.occupiedCount, 0);
  const totalAvailable = wards.reduce((sum, w) => sum + w.availableCount, 0);
  const totalCleaning = wards.reduce((sum, w) => sum + w.cleaningCount, 0);
  const overallOccupancyPct =
    totalBeds > 0 ? Math.round((totalOccupied / totalBeds) * 100) : 0;

  return (
    <div className="mx-auto max-w-[100rem] space-y-8">
      <PageHeader
        eyebrow="Inpatient Care"
        title="Wards & Bed Capacity"
        description="Facility wards attached to clinical departments, bed configurations, and inpatient occupancy monitoring."
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <MetaPair label="Wards">{wards.length}</MetaPair>
            <MetaPair label="Total beds">{totalBeds}</MetaPair>
            <MetaPair label="Occupancy">
              {totalOccupied}/{totalBeds} ({overallOccupancyPct}%)
            </MetaPair>
            <MetaPair label="Available beds">{totalAvailable}</MetaPair>
            {totalCleaning > 0 && (
              <MetaPair label="Cleaning">{totalCleaning}</MetaPair>
            )}
          </div>
        }
        actions={<AddWardButton />}
      />

      <WardBedBulkUpload wards={wards} departments={departments} />
      <WardsOverview initialWards={wards} />
    </div>
  );
}
