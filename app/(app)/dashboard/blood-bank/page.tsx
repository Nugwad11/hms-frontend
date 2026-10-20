import type { Metadata } from "next";
import { PageHeader } from "@/components/dashboard/page-header";
import { BloodBankClient } from "./blood-bank-client";

export const metadata: Metadata = {
  title: "Blood Bank & Transfusion Services",
};

export default function BloodBankPage() {
  return (
    <div className="mx-auto max-w-[100rem] space-y-8">
      <PageHeader
        eyebrow="Diagnostics"
        title="Blood Bank"
        description="Monitor blood inventory by group, track transfusion requests, reserve units for cross-matching, and register new donor units."
      />

      <BloodBankClient />
    </div>
  );
}
