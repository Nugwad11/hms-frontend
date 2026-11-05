/**
 * Billing & Revenue Management module client library and types.
 *
 * Implements the Hospital Billing & Revenue Management Functional Specification:
 * - Patient Account Management & Running Inpatient Bills
 * - Unbilled Department Charge Queues (Consultation, Lab, Imaging, Pharmacy, Inpatient, Procedures)
 * - Invoice Generation, Voiding, and Itemized Billing
 * - Insurance Claims & Pre-Authorization (PA) Tracking
 * - Adjustments, Discounts & Bad Debt Write-offs
 * - Financial Interconnectivity: connects with Fees (tariffs), Payments (cashier), and Accounting (ledger).
 */
import { apiFetch } from "./api";

export type BillingCategory =
  | "Lab"
  | "Procedure"
  | "Radiology"
  | "Drug"
  | "Consumable"
  | "Nursing"
  | "Misc";

export type BillingProfile = "Private" | "Insurance";
export type InvoiceStatus = "unpaid" | "partial" | "paid" | "voided";
export type ClaimStatus = "Draft" | "Open" | "Paid" | "Rejected";

export interface BillLine {
  id: string;
  patientEmrId: string;
  patientName: string;
  description: string;
  category: BillingCategory | string;
  serviceCentre: string;
  amount: number;
  orderedAt: string;
  billed: boolean;
}

export interface Invoice {
  id: string;
  patientEmrId: string;
  patientName: string;
  billingProfile: BillingProfile;
  insurerName: string | null;
  policyNumber: string | null;
  paCode: string | null;
  subtotal: number;
  discount: number;
  vat: number;
  total: number;
  amountPaid: number;
  balance: number;
  issuedAt: string;
  voidedAt: string | null;
  voidReason: string | null;
}

export interface InvoiceDetailPatient {
  id: string;
  emrId: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  dateOfBirth: string;
  sex: string;
}

export interface InvoiceDetailLine {
  id: string;
  description: string;
  category: string;
  serviceCentre: string;
  amount: number;
  orderedAt: string;
  billed: boolean;
}

export interface InvoiceDetailPayment {
  id: string;
  amount: number;
  method: string;
  receivedAt: string;
  receivedById: string | null;
  reference: string | null;
}

export interface InvoiceDetailClaim {
  id: string;
  claimId: string;
  insurerName: string;
  amount: number;
  state: string;
  raisedAt: string;
  paCode: string | null;
}

export interface InvoiceDetail extends Invoice {
  patient: InvoiceDetailPatient;
  lines: InvoiceDetailLine[];
  payments: InvoiceDetailPayment[];
  claims: InvoiceDetailClaim[];
}

export interface Claim {
  id: string;
  patientEmrId: string;
  patientName: string;
  insurer: string;
  amount: number;
  state: ClaimStatus;
  lines: number;
  raisedAt: string;
  paidAt?: string;
  paCode?: string;
}

export interface CreateChargeInput {
  patientId: string;
  feeItemId: string;
  quantity?: number;
  discount?: number;
  serviceCentre: string;
  sourceType: string;
  sourceId: string;
  encounterId?: string;
  admissionId?: string;
  clinicId?: string;
  tab?: string;
}

export interface CreateInvoiceInput {
  lineIds: string[];
  billingProfile?: BillingProfile;
  discount?: number;
  vat?: number;
  insurerName?: string;
  policyNumber?: string;
  paCode?: string;
}

export interface CreateClaimInput {
  invoiceId: string;
  insurerName: string;
  lineIds?: string[];
  insurerCode?: string;
  policyNumber?: string;
  paCode?: string;
  notes?: string;
}

export interface CreateWriteOffInput {
  invoiceId: string;
  amount: number;
  reason: string;
}

export interface RecordPaymentInput {
  invoiceId: string;
  amount: number;
  method: "Cash" | "Card" | "Transfer" | "POS" | "Insurance settlement";
  reference?: string;
}

/* ------------------------------------------------------------- Client API calls */

/** Create a charge (bill line) for a patient. */
export function createCharge(input: CreateChargeInput): Promise<BillLine> {
  return apiFetch<BillLine>("/billing/charge", {
    method: "POST",
    body: input,
  });
}

/** Generate an invoice from selected bill lines. */
export function createInvoice(input: CreateInvoiceInput): Promise<Invoice> {
  return apiFetch<Invoice>("/invoices", {
    method: "POST",
    body: input,
  });
}

/** Record a payment against an invoice using the Payments module. */
export function recordInvoicePayment(input: RecordPaymentInput): Promise<unknown> {
  return apiFetch("/payments", {
    method: "POST",
    body: {
      allocations: [{ invoiceId: input.invoiceId, amount: input.amount }],
      amount: input.amount,
      method: input.method,
      reference: input.reference || null,
    },
  });
}

/** Create an HMO claim for an insurance invoice. */
export function createClaim(input: CreateClaimInput): Promise<Claim> {
  return apiFetch<Claim>("/claims", {
    method: "POST",
    body: input,
  });
}

/** Submit a claim to the HMO/insurer. */
export function submitClaim(claimId: string): Promise<Claim> {
  return apiFetch<Claim>(`/claims/${encodeURIComponent(claimId)}/submit`, {
    method: "POST",
  });
}

/** Record insurer payment / settlement of an HMO claim. */
export function payClaim(claimId: string, reference?: string): Promise<Claim> {
  return apiFetch<Claim>(`/claims/${encodeURIComponent(claimId)}/pay`, {
    method: "POST",
    body: { reference },
  });
}

/** Request an invoice bad debt or adjustment write-off. */
export function createWriteOff(input: CreateWriteOffInput): Promise<unknown> {
  return apiFetch("/write-offs", {
    method: "POST",
    body: input,
  });
}

/** Re-export server fetchers for compatibility */
export { getBillLines, getUnbilledLines, getInvoices, getInvoiceById, getClaims } from "./billing-server";

