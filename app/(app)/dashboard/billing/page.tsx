import type { Metadata } from "next";
import { getSession } from "@/lib/session";
import { getBillLines, getInvoices, getClaims } from "@/lib/billing-server";
import { getFeeItems } from "@/lib/fees-server";
import { getPatients, type PatientRef } from "@/lib/patients";
import { serverApiFetch } from "@/lib/api-server";
import { DataError } from "@/components/dashboard/data-error";
import { BillingView, type BillingMenuTab } from "@/components/dashboard/billing/billing-view";
import type { PaymentWire } from "@/lib/dashboard-data";

export const metadata: Metadata = {
  title: "Billing & Revenue Management — Meridian HMS",
};

interface BillingPageProps {
  searchParams: Promise<{
    tab?: string;
    patient?: string;
  }>;
}

export default async function BillingPage({ searchParams }: BillingPageProps) {
  const params = await searchParams;
  const session = await getSession();
  const permissions = session?.permissions ?? [];

  const canWrite =
    permissions.includes("billing:write") ||
    permissions.includes("billing:*") ||
    permissions.includes("admin:*");
  const canWriteOff =
    permissions.includes("billing:write_off") ||
    permissions.includes("billing:*") ||
    permissions.includes("admin:*");
  const canApproveClaim =
    permissions.includes("billing:approve_claim") ||
    permissions.includes("billing:*") ||
    permissions.includes("admin:*");

  try {
    const [billLines, invoices, claims, payments, feeItems, rawPatients] =
      await Promise.all([
        getBillLines(),
        getInvoices(),
        getClaims(),
        serverApiFetch<PaymentWire[]>("/payments?take=200").catch(() => []),
        getFeeItems().catch(() => []),
        getPatients().catch(() => []),
      ]);

    const patients: PatientRef[] = rawPatients.map((p) => {
      const birthYear = p.dateOfBirth ? new Date(p.dateOfBirth).getFullYear() : 1990;
      const currentYear = new Date().getFullYear();
      return {
        emrId: p.emrId,
        name: `${p.firstName} ${p.lastName}`,
        sex: p.sex === "Female" ? "Female" : "Male",
        age: Math.max(0, currentYear - birthYear),
        phone: p.phone ?? "",
        billingProfile: (p.billingProfile ?? (p.insurer ? "Insurance" : "Private")) as "Private" | "Insurance",
        outstandingBalance: 0,
      };
    });

    let defaultTab: BillingMenuTab = "overview";
    if (params.tab === "unbilled" || params.tab === "queues") {
      defaultTab = "unbilled";
    } else if (params.tab === "invoices") {
      defaultTab = "invoices";
    } else if (params.tab === "claims") {
      defaultTab = "claims";
    } else if (params.tab === "patient_accounts" || params.tab === "running") {
      defaultTab = "patient_accounts";
    } else if (params.tab === "adjustments") {
      defaultTab = "adjustments";
    } else if (params.tab === "reports") {
      defaultTab = "reports";
    }

    return (
      <BillingView
        initialBillLines={billLines}
        initialInvoices={invoices}
        initialClaims={claims}
        payments={payments}
        feeItems={feeItems}
        patients={patients}
        canWrite={canWrite}
        canWriteOff={canWriteOff}
        canApproveClaim={canApproveClaim}
        defaultTab={defaultTab}
      />
    );
  } catch (error) {
    return (
      <DataError
        title="Failed to load Billing & Revenue module"
        error={error}
      />
    );
  }
}
