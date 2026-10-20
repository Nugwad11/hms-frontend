import type { Metadata } from "next";
import { PageHeader } from "@/components/dashboard/page-header";
import { serverApiFetch } from "@/lib/api-server";
import {
  SettingsClient,
  type FacilityDetails,
  type StaffIdFormat,
} from "./settings-client";

interface SettingsResponse {
  facility: FacilityDetails;
  staffIdFormat: StaffIdFormat;
  sampleStaffId: string;
}

export const metadata: Metadata = {
  title: "Hospital Settings",
};

export default async function AdminSettingsPage() {
  const data = await serverApiFetch<SettingsResponse>("/admin/settings").catch(() => ({
    facility: {
      id: "unknown",
      name: "Hospital Workspace",
      slug: "hospital",
      phone: null,
      email: null,
      timezone: "Africa/Lagos",
      currency: "NGN",
    },
    staffIdFormat: {
      enabled: true,
      prefix: "STF",
      separator: "-" as const,
      includeYear: false,
      yearFormat: "YYYY" as const,
      padding: 4,
      nextNumber: 1,
    },
    sampleStaffId: "STF-0001",
  }));

  return (
    <div className="mx-auto max-w-[100rem] space-y-8">
      <PageHeader
        eyebrow="Administration"
        title="Hospital Settings"
        description="Configure automated Staff ID allocation formats, prefix codes, and facility-wide operational settings."
      />

      <SettingsClient
        facility={data.facility}
        initialFormat={data.staffIdFormat}
      />
    </div>
  );
}
