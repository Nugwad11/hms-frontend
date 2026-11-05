/**
 * Billing & Revenue Management — server-side data loaders.
 */
import { serverApiFetch } from "./api-server";
import type { BillLine, Claim, Invoice, InvoiceDetail } from "./billing";

export interface BillingFilterQuery {
  patient?: string;
  tab?: string;
}

export type BillingQuery = string | BillingFilterQuery;

export interface InvoicesQuery {
  patient?: string;
  billingProfile?: "Private" | "Insurance";
}

/** Server-side fetch for bill lines (unbilled & department queues). */
export async function getBillLines(query?: BillingQuery): Promise<BillLine[]> {
  const params = new URLSearchParams();
  if (typeof query === "string") {
    params.set("tab", query);
  } else if (query) {
    if (query.tab) params.set("tab", query.tab);
    if (query.patient) params.set("patient", query.patient);
  }
  const qs = params.toString() ? `?${params.toString()}` : "";
  try {
    return await serverApiFetch<BillLine[]>(`/billing${qs}`);
  } catch (error) {
    console.error("Failed to fetch bill lines:", error);
    return [];
  }
}

/** Convenience wrapper for the main dashboard queue. */
export function getUnbilledLines(): Promise<BillLine[]> {
  return getBillLines("Unbilled");
}

/** Server-side fetch for invoices ledger. */
export async function getInvoices(query?: InvoicesQuery): Promise<Invoice[]> {
  const params = new URLSearchParams();
  if (query?.billingProfile) params.set("billingProfile", query.billingProfile);
  if (query?.patient) params.set("patient", query.patient);
  const qs = params.toString() ? `?${params.toString()}` : "";
  try {
    return await serverApiFetch<Invoice[]>(`/invoices${qs}`);
  } catch (error) {
    console.error("Failed to fetch invoices:", error);
    return [];
  }
}

/** Server-side fetch for single invoice with details. */
export async function getInvoiceById(idOrNumber: string): Promise<InvoiceDetail | null> {
  try {
    return await serverApiFetch<InvoiceDetail>(`/invoices/${encodeURIComponent(idOrNumber)}`);
  } catch (error) {
    console.error("Failed to fetch invoice details:", error);
    return null;
  }
}

/** Server-side fetch for insurance claims ledger. */
export async function getClaims(patient?: string): Promise<Claim[]> {
  const params = new URLSearchParams();
  if (patient) params.set("patient", patient);
  const qs = params.toString() ? `?${params.toString()}` : "";
  try {
    return await serverApiFetch<Claim[]>(`/claims${qs}`);
  } catch (error) {
    console.error("Failed to fetch claims:", error);
    return [];
  }
}
