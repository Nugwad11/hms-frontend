import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader, MetaPair } from "@/components/dashboard/page-header";
import { buttonClasses } from "@/components/ui/button";
import { WardDetailView } from "@/components/dashboard/ward-detail-view";
import { getWardDetails } from "@/lib/wards-server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const ward = await getWardDetails(id);
  return {
    title: ward ? `${ward.name} (${ward.code})` : "Ward Details",
  };
}

export default async function WardDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ward = await getWardDetails(id);

  if (!ward) {
    notFound();
  }

  const occupancyPct =
    ward.bedCount > 0 ? Math.round((ward.occupiedCount / ward.bedCount) * 100) : 0;

  return (
    <div className="mx-auto max-w-[100rem] space-y-8">
      <PageHeader
        eyebrow={`Ward · ${ward.code}`}
        title={ward.name}
        description={
          ward.departmentName
            ? `Attached to the ${ward.departmentName} department. Beds in this ward charge ₦${ward.dailyCharge.toLocaleString()} per 24 hours.`
            : `Facility ward charging ₦${ward.dailyCharge.toLocaleString()} per 24 hours.`
        }
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <MetaPair label="Attached department">
              {ward.departmentName ?? "None"}
            </MetaPair>
            <MetaPair label="Bed capacity">{ward.bedCount}</MetaPair>
            <MetaPair label="Occupancy">
              {ward.occupiedCount}/{ward.bedCount} ({occupancyPct}%)
            </MetaPair>
            <MetaPair label="Available beds">{ward.availableCount}</MetaPair>
          </div>
        }
        actions={
          <Link href="/dashboard/wards" className={buttonClasses("secondary", "sm")}>
            ← Back to all wards
          </Link>
        }
      />

      <WardDetailView initialWard={ward} />
    </div>
  );
}
