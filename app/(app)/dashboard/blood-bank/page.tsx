import type { Metadata } from "next";
import { PageHeader } from "@/components/dashboard/page-header";
import { serverApiFetch } from "@/lib/api-server";
import {
  BloodBankClient,
  type BloodInventorySummaryWire,
  type TransfusionRequest,
} from "./blood-bank-client";

export const metadata: Metadata = {
  title: "Blood Bank & Transfusion Services",
};

export default async function BloodBankPage() {
  const [inventory, requests] = await Promise.all([
    serverApiFetch<BloodInventorySummaryWire>("/blood-bank/units").catch(() => null),
    serverApiFetch<TransfusionRequest[]>("/blood-bank/requests").catch(() => []),
  ]);

  return (
    <div className="mx-auto max-w-[100rem] space-y-8">
      <PageHeader
        eyebrow="Diagnostics"
        title="Blood Bank"
        description="Monitor blood inventory by group, track transfusion requests, reserve units for cross-matching, and register new donor units."
      />

      <BloodBankClient
        initialInventory={inventory}
        initialRequests={requests}
      />
    </div>
  );
}
