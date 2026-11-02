import type { Metadata } from "next";
import { AccountingView } from "@/components/dashboard/accounting-view";
import { DataError } from "@/components/dashboard/data-error";
import { serverApiFetch } from "@/lib/api-server";
import { getSession } from "@/lib/session";
import type {
  AccountingDataBundle,
  AccountingPeriod,
  ClaimRecord,
  InvoiceRecord,
} from "@/lib/accounting";
import type { PaymentWire } from "@/lib/dashboard-data";
import type { BillLine } from "@/lib/types";

export const metadata: Metadata = {
  title: "Accounting & Financial Statements",
};

interface AccountingPageProps {
  searchParams?: Promise<{ tab?: string; period?: string }>;
}

export default async function AccountingPage({ searchParams }: AccountingPageProps) {
  const session = await getSession();
  const permissions = session?.permissions ?? [];

  const resolvedSearchParams = searchParams ? await searchParams : {};
  const currentTab =
    (resolvedSearchParams.tab as "profit-loss" | "trial-balance" | "balance-sheet") ||
    "profit-loss";
  const currentPeriod =
    (resolvedSearchParams.period as AccountingPeriod) || "this-month";

  let bundle: AccountingDataBundle | null = null;
  let billLines: BillLine[] = [];
  let invoices: InvoiceRecord[] = [];
  let payments: PaymentWire[] = [];
  let claims: ClaimRecord[] = [];

  try {
    // 1. Fetch the consolidated accounting bundle directly from the backend API
    try {
      bundle = await serverApiFetch<AccountingDataBundle>(
        `/accounting?period=${encodeURIComponent(currentPeriod)}`,
      );
    } catch {
      bundle = null;
    }

    // 2. If the backend bundle is not returned, fetch underlying ledgers as fallback
    if (!bundle) {
      const [fetchedBillLines, fetchedInvoices, fetchedPayments, fetchedClaims] =
        await Promise.all([
          serverApiFetch<BillLine[]>("/billing").catch(() => []),
          serverApiFetch<InvoiceRecord[]>("/invoices").catch(() => []),
          serverApiFetch<PaymentWire[]>("/payments?take=200").catch(() => []),
          serverApiFetch<ClaimRecord[]>("/claims").catch(() => []),
        ]);

      billLines = fetchedBillLines;
      invoices = fetchedInvoices;
      payments = fetchedPayments;
      claims = fetchedClaims;
    }
  } catch (error) {
    return <DataError title="Accounting data could not be loaded" error={error} />;
  }

  return (
    <AccountingView
      initialBundle={bundle}
      billLines={billLines}
      invoices={invoices}
      payments={payments}
      claims={claims}
      initialTab={currentTab}
      initialPeriod={currentPeriod}
    />
  );
}
