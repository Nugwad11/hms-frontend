"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatDateTime, formatMoney } from "@/lib/format";
import { StatusBadge } from "@/components/ui/badge";
import { Panel, PanelHeader, Td, Th, EmptyState } from "@/components/ui/panel";
import { Metric, MetricRow } from "@/components/dashboard/metric";
import {
  Receipt,
  Activity,
  Layers,
  FileSpreadsheet,
  Plus,
  Search,
  Check,
  Print,
  Clock,
  TrendingUp,
  User,
} from "@/components/ui/icons";
import { InvoiceModal } from "./invoice-modal";
import { RecordPaymentModal } from "./record-payment-modal";
import { CreateChargeModal } from "./create-charge-modal";
import { CreateInvoiceModal } from "./create-invoice-modal";
import { CreateClaimModal } from "./create-claim-modal";
import { CreateWriteOffModal } from "./create-write-off-modal";
import { submitClaim, payClaim, type BillLine, type Claim, type Invoice, type InvoiceDetail } from "@/lib/billing";
import type { FeeItemWire, PaymentWire } from "@/lib/dashboard-data";
import type { PatientRef } from "@/lib/patients";

export type BillingMenuTab =
  | "overview"
  | "invoices"
  | "unbilled"
  | "patient_accounts"
  | "claims"
  | "adjustments"
  | "reports";

interface BillingViewProps {
  initialBillLines: BillLine[];
  initialInvoices: Invoice[];
  initialClaims: Claim[];
  payments: PaymentWire[];
  feeItems: FeeItemWire[];
  patients: PatientRef[];
  canWrite: boolean;
  canWriteOff: boolean;
  canApproveClaim: boolean;
  defaultTab?: BillingMenuTab;
}

export function BillingView({
  initialBillLines,
  initialInvoices,
  initialClaims,
  payments,
  feeItems,
  patients,
  canWrite,
  canWriteOff,
  canApproveClaim,
  defaultTab = "overview",
}: BillingViewProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<BillingMenuTab>(defaultTab);

  // Modals state
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | InvoiceDetail | null>(null);
  const [paymentInvoice, setPaymentInvoice] = useState<Invoice | InvoiceDetail | null>(null);
  const [claimInvoice, setClaimInvoice] = useState<Invoice | InvoiceDetail | null>(null);
  const [writeOffInvoice, setWriteOffInvoice] = useState<Invoice | null>(null);
  const [isChargeModalOpen, setIsChargeModalOpen] = useState(false);
  const [isCreateInvoiceOpen, setIsCreateInvoiceOpen] = useState(false);

  // Filtering states
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState<string>("all");
  const [invoiceProfileFilter, setInvoiceProfileFilter] = useState<string>("all");
  const [invoiceSearch, setInvoiceSearch] = useState<string>("");

  const [unbilledDeptFilter, setUnbilledDeptFilter] = useState<string>("all");
  const [unbilledSearch, setUnbilledSearch] = useState<string>("");
  const [selectedLineIds, setSelectedLineIds] = useState<Set<string>>(new Set());

  const [claimStatusFilter, setClaimStatusFilter] = useState<string>("all");
  const [patientAccountSearch, setPatientAccountSearch] = useState<string>("");
  const [selectedPatientAccount, setSelectedPatientAccount] = useState<PatientRef | null>(
    patients[0] ?? null,
  );

  const [actionNotice, setActionNotice] = useState<string>("");

  function notify(msg: string) {
    setActionNotice(msg);
    setTimeout(() => setActionNotice(""), 4000);
  }

  function handleDataChanged() {
    router.refresh();
  }

  // --- Calculations for Overview ---
  const totalRevenueCollected = useMemo(() => {
    return payments
      .filter((p) => !p.reversedAt)
      .reduce((sum, p) => sum + p.amount, 0);
  }, [payments]);

  const unbilledLines = useMemo(() => {
    return initialBillLines.filter((l) => !l.billed);
  }, [initialBillLines]);

  const totalUnbilledValue = useMemo(() => {
    return unbilledLines.reduce((sum, l) => sum + l.amount, 0);
  }, [unbilledLines]);

  const totalOutstandingReceivable = useMemo(() => {
    return initialInvoices
      .filter((i) => !i.voidedAt)
      .reduce((sum, i) => sum + i.balance, 0);
  }, [initialInvoices]);

  const openClaimsTotal = useMemo(() => {
    return initialClaims
      .filter((c) => c.state === "Open" || c.state === "Draft")
      .reduce((sum, c) => sum + c.amount, 0);
  }, [initialClaims]);

  // Department revenue distribution from bill lines
  const departmentRevenue = useMemo(() => {
    const map: Record<string, number> = {};
    for (const line of initialBillLines) {
      const dept = line.serviceCentre || "General Services";
      map[dept] = (map[dept] || 0) + line.amount;
    }
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [initialBillLines]);

  // Payment methods distribution
  const paymentMethodsTotal = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of payments) {
      if (p.reversedAt) continue;
      map[p.method] = (map[p.method] || 0) + p.amount;
    }
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [payments]);

  // Filtered Invoices
  const filteredInvoices = useMemo(() => {
    return initialInvoices.filter((inv) => {
      if (invoiceProfileFilter !== "all" && inv.billingProfile !== invoiceProfileFilter) {
        return false;
      }
      if (invoiceStatusFilter === "unpaid" && (inv.amountPaid > 0 || inv.balance <= 0 || inv.voidedAt)) {
        return false;
      }
      if (invoiceStatusFilter === "partial" && (inv.amountPaid === 0 || inv.balance <= 0 || inv.voidedAt)) {
        return false;
      }
      if (invoiceStatusFilter === "paid" && (inv.balance > 0 || inv.voidedAt)) {
        return false;
      }
      if (invoiceStatusFilter === "voided" && !inv.voidedAt) {
        return false;
      }
      if (invoiceSearch) {
        const q = invoiceSearch.toLowerCase();
        const matchesId = inv.id.toLowerCase().includes(q);
        const matchesName = inv.patientName.toLowerCase().includes(q);
        const matchesEmr = inv.patientEmrId.toLowerCase().includes(q);
        if (!matchesId && !matchesName && !matchesEmr) return false;
      }
      return true;
    });
  }, [initialInvoices, invoiceProfileFilter, invoiceStatusFilter, invoiceSearch]);

  // Filtered Unbilled Lines
  const filteredUnbilledLines = useMemo(() => {
    return unbilledLines.filter((line) => {
      if (unbilledDeptFilter !== "all" && line.serviceCentre !== unbilledDeptFilter) {
        return false;
      }
      if (unbilledSearch) {
        const q = unbilledSearch.toLowerCase();
        const matchesName = line.patientName.toLowerCase().includes(q);
        const matchesEmr = line.patientEmrId.toLowerCase().includes(q);
        const matchesDesc = line.description.toLowerCase().includes(q);
        if (!matchesName && !matchesEmr && !matchesDesc) return false;
      }
      return true;
    });
  }, [unbilledLines, unbilledDeptFilter, unbilledSearch]);

  // Filtered Claims
  const filteredClaims = useMemo(() => {
    return initialClaims.filter((claim) => {
      if (claimStatusFilter !== "all" && claim.state !== claimStatusFilter) {
        return false;
      }
      return true;
    });
  }, [initialClaims, claimStatusFilter]);

  // Distinct service centres for unbilled tabs
  const distinctServiceCentres = useMemo(() => {
    const set = new Set<string>();
    unbilledLines.forEach((l) => {
      if (l.serviceCentre) set.add(l.serviceCentre);
    });
    return Array.from(set).sort();
  }, [unbilledLines]);

  // Lines currently selected for batch invoicing
  const selectedLinesArray = useMemo(() => {
    return unbilledLines.filter((l) => selectedLineIds.has(l.id));
  }, [unbilledLines, selectedLineIds]);

  function toggleLineSelection(id: string) {
    setSelectedLineIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAllFilteredLines() {
    if (selectedLineIds.size === filteredUnbilledLines.length) {
      setSelectedLineIds(new Set());
    } else {
      setSelectedLineIds(new Set(filteredUnbilledLines.map((l) => l.id)));
    }
  }

  async function handleSubmitClaim(claimId: string) {
    try {
      await submitClaim(claimId);
      notify("Claim submitted to HMO successfully.");
      handleDataChanged();
    } catch (err) {
      console.error(err);
      notify("Failed to submit claim.");
    }
  }

  async function handlePayClaim(claimId: string) {
    try {
      await payClaim(claimId, "HMO-EFT-SETTLED");
      notify("Claim settlement recorded.");
      handleDataChanged();
    } catch (err) {
      console.error(err);
      notify("Failed to record claim settlement.");
    }
  }

  // Running Inpatient Bill & Account details for the selected patient
  const selectedPatientUnbilled = useMemo(() => {
    if (!selectedPatientAccount) return [];
    return unbilledLines.filter(
      (l) => l.patientEmrId === selectedPatientAccount.emrId,
    );
  }, [unbilledLines, selectedPatientAccount]);

  const selectedPatientInvoices = useMemo(() => {
    if (!selectedPatientAccount) return [];
    return initialInvoices.filter(
      (i) => i.patientEmrId === selectedPatientAccount.emrId,
    );
  }, [initialInvoices, selectedPatientAccount]);

  const selectedPatientPayments = useMemo(() => {
    if (!selectedPatientAccount) return [];
    return payments.filter(
      (p) => p.patientEmrId === selectedPatientAccount.emrId,
    );
  }, [payments, selectedPatientAccount]);

  return (
    <div className="space-y-6">
      {/* Action Notification Toast */}
      {actionNotice && (
        <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 p-3 text-xs font-medium text-emerald-600 dark:text-emerald-400">
          {actionNotice}
        </div>
      )}

      {/* Top Header & Cross-Module Quick Links */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink-primary">
            Billing & Revenue Management
          </h1>
          <p className="text-xs text-ink-soft">
            Centralized Hospital Financial Clearinghouse: Invoicing, Department Queues, Running Bills, HMO Claims & Revenue Settlement
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canWrite && (
            <button
              type="button"
              onClick={() => setIsChargeModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-xs font-medium text-white shadow-sm hover:opacity-90"
            >
              <Plus className="h-4 w-4" />
              Raise Charge
            </button>
          )}

          <Link
            href="/dashboard/payments"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-ink-primary hover:bg-surface-elevated"
            title="Cashier payment entries & gateway settings"
          >
            <Activity className="h-4 w-4 text-emerald-600" />
            Payments Module
          </Link>

          <Link
            href="/dashboard/fees"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-ink-primary hover:bg-surface-elevated"
            title="Master tariff price catalogue & core system payables"
          >
            <Layers className="h-4 w-4 text-brand" />
            Tariff Catalogue
          </Link>

          <Link
            href="/dashboard/accounting"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-ink-primary hover:bg-surface-elevated"
            title="General ledger, trial balance, and profit & loss"
          >
            <FileSpreadsheet className="h-4 w-4 text-indigo-500" />
            P&L / Ledger
          </Link>
        </div>
      </div>

      {/* 7-Tab Dedicated Billing Navigation Menu */}
      <div className="border-b border-border-subtle">
        <nav className="flex space-x-2 overflow-x-auto pb-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => setActiveTab("overview")}
            className={`whitespace-nowrap px-3 py-2 rounded-t-lg transition-colors border-b-2 ${
              activeTab === "overview"
                ? "border-brand text-brand font-semibold bg-surface-elevated"
                : "border-transparent text-ink-soft hover:text-ink-primary"
            }`}
          >
            1. Overview & KPIs
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("invoices")}
            className={`whitespace-nowrap px-3 py-2 rounded-t-lg transition-colors border-b-2 ${
              activeTab === "invoices"
                ? "border-brand text-brand font-semibold bg-surface-elevated"
                : "border-transparent text-ink-soft hover:text-ink-primary"
            }`}
          >
            2. Invoices Ledger ({initialInvoices.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("unbilled")}
            className={`whitespace-nowrap px-3 py-2 rounded-t-lg transition-colors border-b-2 ${
              activeTab === "unbilled"
                ? "border-brand text-brand font-semibold bg-surface-elevated"
                : "border-transparent text-ink-soft hover:text-ink-primary"
            }`}
          >
            3. Unbilled Department Queues ({unbilledLines.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("patient_accounts")}
            className={`whitespace-nowrap px-3 py-2 rounded-t-lg transition-colors border-b-2 ${
              activeTab === "patient_accounts"
                ? "border-brand text-brand font-semibold bg-surface-elevated"
                : "border-transparent text-ink-soft hover:text-ink-primary"
            }`}
          >
            4. Patient Accounts & Running Inpatient Bills
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("claims")}
            className={`whitespace-nowrap px-3 py-2 rounded-t-lg transition-colors border-b-2 ${
              activeTab === "claims"
                ? "border-brand text-brand font-semibold bg-surface-elevated"
                : "border-transparent text-ink-soft hover:text-ink-primary"
            }`}
          >
            5. HMO Claims & Pre-Auth ({initialClaims.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("adjustments")}
            className={`whitespace-nowrap px-3 py-2 rounded-t-lg transition-colors border-b-2 ${
              activeTab === "adjustments"
                ? "border-brand text-brand font-semibold bg-surface-elevated"
                : "border-transparent text-ink-soft hover:text-ink-primary"
            }`}
          >
            6. Adjustments & Bad Debt
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("reports")}
            className={`whitespace-nowrap px-3 py-2 rounded-t-lg transition-colors border-b-2 ${
              activeTab === "reports"
                ? "border-brand text-brand font-semibold bg-surface-elevated"
                : "border-transparent text-ink-soft hover:text-ink-primary"
            }`}
          >
            7. Financial Reports & Links
          </button>
        </nav>
      </div>

      {/* TAB 1: OVERVIEW & KPIS */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <MetricRow>
            <Metric
              label="Revenue Collected"
              value={formatMoney(totalRevenueCollected)}
              meta="Total cashier & gateway collections"
              tone="brand"
            />
            <Metric
              label="Unbilled Queue Value"
              value={formatMoney(totalUnbilledValue)}
              meta={`${unbilledLines.length} department charges pending`}
              tone="warn"
            />
            <Metric
              label="Accounts Receivable"
              value={formatMoney(totalOutstandingReceivable)}
              meta="Uncollected invoice balances"
              tone="warn"
            />
            <Metric
              label="Outstanding Claims"
              value={formatMoney(openClaimsTotal)}
              meta={`${initialClaims.filter((c) => c.state !== "Paid").length} HMO claims pending`}
            />
          </MetricRow>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Revenue by Department */}
            <Panel>
              <PanelHeader
                title="Service Centre Charge Distribution"
                description="Captured charges across clinical & diagnostic departments"
              />
              <div className="divide-y divide-border-subtle text-xs">
                {departmentRevenue.length > 0 ? (
                  departmentRevenue.slice(0, 6).map(([dept, amount]) => (
                    <div key={dept} className="flex items-center justify-between p-3">
                      <span className="font-medium text-ink-primary">{dept}</span>
                      <span className="font-mono text-ink-primary">{formatMoney(amount)}</span>
                    </div>
                  ))
                ) : (
                  <EmptyState title="No department charges recorded yet." />
                )}
              </div>
            </Panel>

            {/* Cashier Payment Collections by Method */}
            <Panel>
              <PanelHeader
                title="Collections by Tender Method"
                description="Realized receipts from cashier & payment gateways"
              />
              <div className="divide-y divide-border-subtle text-xs">
                {paymentMethodsTotal.length > 0 ? (
                  paymentMethodsTotal.map(([method, amount]) => (
                    <div key={method} className="flex items-center justify-between p-3">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-ink-primary">{method}</span>
                      </div>
                      <span className="font-mono font-medium text-emerald-600">
                        {formatMoney(amount)}
                      </span>
                    </div>
                  ))
                ) : (
                  <EmptyState title="No payments collected yet." />
                )}
              </div>
            </Panel>
          </div>

          {/* Recent Invoices summary */}
          <Panel>
            <PanelHeader
              title="Recent Hospital Invoices"
              description="Latest generated billing invoices"
              action={
                <button
                  type="button"
                  onClick={() => setActiveTab("invoices")}
                  className="text-xs text-brand hover:underline"
                >
                  View all invoices &rarr;
                </button>
              }
            />
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-border-subtle text-left text-xs">
                <thead className="bg-surface font-medium text-ink-soft">
                  <tr>
                    <Th>Invoice #</Th>
                    <Th>Date</Th>
                    <Th>Patient</Th>
                    <Th>Profile</Th>
                    <Th>Total</Th>
                    <Th>Paid</Th>
                    <Th>Balance</Th>
                    <Th>Status</Th>
                    <Th>Actions</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {initialInvoices.slice(0, 5).map((inv) => (
                    <tr key={inv.id} className="hover:bg-surface/50">
                      <Td className="font-mono font-semibold text-ink-primary">{inv.id}</Td>
                      <Td className="text-ink-soft">{formatDateTime(inv.issuedAt)}</Td>
                      <Td>
                        <div className="font-medium text-ink-primary">{inv.patientName}</div>
                        <div className="font-mono text-[10px] text-ink-soft">{inv.patientEmrId}</div>
                      </Td>
                      <Td>
                        <span className="rounded bg-surface px-2 py-0.5 text-[10px] font-medium text-ink-primary">
                          {inv.billingProfile}
                        </span>
                      </Td>
                      <Td className="font-mono text-ink-primary">{formatMoney(inv.total)}</Td>
                      <Td className="font-mono text-emerald-600">{formatMoney(inv.amountPaid)}</Td>
                      <Td className="font-mono font-medium text-amber-600">{formatMoney(inv.balance)}</Td>
                      <Td>
                        <StatusBadge
                          status={
                            inv.voidedAt
                              ? "Voided"
                              : inv.balance <= 0
                                ? "Paid"
                                : inv.amountPaid > 0
                                  ? "Partial"
                                  : "Unpaid"
                          }
                        />
                      </Td>
                      <Td>
                        <button
                          type="button"
                          onClick={() => setSelectedInvoice(inv)}
                          className="font-medium text-brand hover:underline"
                        >
                          View
                        </button>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}

      {/* TAB 2: INVOICES LEDGER */}
      {activeTab === "invoices" && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between rounded-lg border border-border-subtle bg-surface p-3">
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-ink-soft" />
                <input
                  type="text"
                  placeholder="Search invoice #, patient, EMR..."
                  value={invoiceSearch}
                  onChange={(e) => setInvoiceSearch(e.target.value)}
                  className="w-full rounded-md border border-border-subtle bg-surface-elevated py-1.5 pl-8 pr-3 text-xs text-ink-primary focus:border-brand focus:outline-none"
                />
              </div>

              <select
                value={invoiceStatusFilter}
                onChange={(e) => setInvoiceStatusFilter(e.target.value)}
                className="rounded-md border border-border-subtle bg-surface-elevated px-2.5 py-1.5 text-xs text-ink-primary focus:border-brand focus:outline-none"
              >
                <option value="all">All Settlement Statuses</option>
                <option value="unpaid">Unpaid Only</option>
                <option value="partial">Partially Paid</option>
                <option value="paid">Fully Settled</option>
                <option value="voided">Voided Invoices</option>
              </select>

              <select
                value={invoiceProfileFilter}
                onChange={(e) => setInvoiceProfileFilter(e.target.value)}
                className="rounded-md border border-border-subtle bg-surface-elevated px-2.5 py-1.5 text-xs text-ink-primary focus:border-brand focus:outline-none"
              >
                <option value="all">All Profiles</option>
                <option value="Private">Private / Cash</option>
                <option value="Insurance">Insurance / HMO</option>
              </select>
            </div>

            <div className="text-xs text-ink-soft">
              Showing {filteredInvoices.length} of {initialInvoices.length} invoices
            </div>
          </div>

          {/* Invoices Table */}
          <Panel>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-border-subtle text-left text-xs">
                <thead className="bg-surface font-medium text-ink-soft">
                  <tr>
                    <Th>Invoice #</Th>
                    <Th>Issue Date</Th>
                    <Th>Patient Account</Th>
                    <Th>Profile & HMO</Th>
                    <Th>Subtotal</Th>
                    <Th>Discount</Th>
                    <Th>Total</Th>
                    <Th>Paid</Th>
                    <Th>Balance</Th>
                    <Th>Status</Th>
                    <Th>Actions</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {filteredInvoices.length > 0 ? (
                    filteredInvoices.map((inv) => (
                      <tr key={inv.id} className="hover:bg-surface/50">
                        <Td className="font-mono font-bold text-ink-primary">{inv.id}</Td>
                        <Td className="text-ink-soft">{formatDateTime(inv.issuedAt)}</Td>
                        <Td>
                          <div className="font-medium text-ink-primary">{inv.patientName}</div>
                          <div className="font-mono text-[10px] text-ink-soft">{inv.patientEmrId}</div>
                        </Td>
                        <Td>
                          <div>
                            <span className="font-medium text-ink-primary">{inv.billingProfile}</span>
                            {inv.insurerName && (
                              <div className="text-[10px] text-ink-soft">{inv.insurerName}</div>
                            )}
                          </div>
                        </Td>
                        <Td className="font-mono text-ink-soft">{formatMoney(inv.subtotal)}</Td>
                        <Td className="font-mono text-emerald-600">
                          {inv.discount > 0 ? `-${formatMoney(inv.discount)}` : "—"}
                        </Td>
                        <Td className="font-mono font-medium text-ink-primary">{formatMoney(inv.total)}</Td>
                        <Td className="font-mono text-emerald-600">{formatMoney(inv.amountPaid)}</Td>
                        <Td className="font-mono font-bold text-amber-600">{formatMoney(inv.balance)}</Td>
                        <Td>
                          <StatusBadge
                            status={
                              inv.voidedAt
                                ? "Voided"
                                : inv.balance <= 0
                                  ? "Paid"
                                  : inv.amountPaid > 0
                                    ? "Partial"
                                    : "Unpaid"
                            }
                          />
                        </Td>
                        <Td>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedInvoice(inv)}
                              className="font-medium text-brand hover:underline"
                            >
                              View
                            </button>

                            {inv.balance > 0 && !inv.voidedAt && canWrite && (
                              <button
                                type="button"
                                onClick={() => setPaymentInvoice(inv)}
                                className="rounded bg-brand/10 px-2 py-0.5 text-[10px] font-semibold text-brand hover:bg-brand hover:text-white transition-colors"
                              >
                                Pay
                              </button>
                            )}

                            {inv.billingProfile === "Insurance" && !inv.voidedAt && canWrite && (
                              <button
                                type="button"
                                onClick={() => setClaimInvoice(inv)}
                                className="text-[10px] text-ink-soft hover:text-ink-primary"
                              >
                                Claim
                              </button>
                            )}
                          </div>
                        </Td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={11} className="py-8 text-center text-ink-soft">
                        No invoices match the selected criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}

      {/* TAB 3: UNBILLED DEPARTMENT QUEUES */}
      {activeTab === "unbilled" && (
        <div className="space-y-4">
          {/* Top selection bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-lg border border-border-subtle bg-surface p-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={selectAllFilteredLines}
                className="text-xs text-brand hover:underline font-medium"
              >
                {selectedLineIds.size === filteredUnbilledLines.length && filteredUnbilledLines.length > 0
                  ? "Deselect All"
                  : "Select All Filtered"}
              </button>
              <span className="text-xs text-ink-soft">
                {selectedLineIds.size} charges selected
                {selectedLinesArray.length > 0 && (
                  <span className="ml-1 font-mono font-medium text-ink-primary">
                    ({formatMoney(selectedLinesArray.reduce((acc, l) => acc + l.amount, 0))})
                  </span>
                )}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {canWrite && selectedLinesArray.length > 0 && (
                <button
                  type="button"
                  onClick={() => setIsCreateInvoiceOpen(true)}
                  className="rounded-lg bg-brand px-3 py-1.5 text-xs font-medium text-white shadow-sm hover:opacity-90"
                >
                  Generate Invoice for Selected ({selectedLinesArray.length})
                </button>
              )}

              {canWrite && (
                <button
                  type="button"
                  onClick={() => setIsChargeModalOpen(true)}
                  className="rounded-lg border border-border-subtle bg-surface-elevated px-3 py-1.5 text-xs font-medium text-ink-primary hover:bg-surface"
                >
                  <Plus className="inline h-3.5 w-3.5 mr-1" />
                  Add Service Charge
                </button>
              )}
            </div>
          </div>

          {/* Department Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            <button
              type="button"
              onClick={() => setUnbilledDeptFilter("all")}
              className={`rounded-full px-3 py-1 transition-colors ${
                unbilledDeptFilter === "all"
                  ? "bg-brand text-white font-medium"
                  : "bg-surface text-ink-soft hover:bg-surface-elevated hover:text-ink-primary"
              }`}
            >
              All Departments ({unbilledLines.length})
            </button>
            {distinctServiceCentres.map((centre) => {
              const count = unbilledLines.filter((l) => l.serviceCentre === centre).length;
              return (
                <button
                  key={centre}
                  type="button"
                  onClick={() => setUnbilledDeptFilter(centre)}
                  className={`rounded-full px-3 py-1 transition-colors ${
                    unbilledDeptFilter === centre
                      ? "bg-brand text-white font-medium"
                      : "bg-surface text-ink-soft hover:bg-surface-elevated hover:text-ink-primary"
                  }`}
                >
                  {centre} ({count})
                </button>
              );
            })}
          </div>

          {/* Search */}
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-ink-soft" />
            <input
              type="text"
              placeholder="Search patient, item description..."
              value={unbilledSearch}
              onChange={(e) => setUnbilledSearch(e.target.value)}
              className="w-full rounded-md border border-border-subtle bg-surface py-1.5 pl-8 pr-3 text-xs text-ink-primary focus:border-brand focus:outline-none"
            />
          </div>

          {/* Unbilled Queue Table */}
          <Panel>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-border-subtle text-left text-xs">
                <thead className="bg-surface font-medium text-ink-soft">
                  <tr>
                    <Th className="w-10">
                      <input
                        type="checkbox"
                        checked={
                          selectedLineIds.size === filteredUnbilledLines.length &&
                          filteredUnbilledLines.length > 0
                        }
                        onChange={selectAllFilteredLines}
                        className="rounded border-border-subtle text-brand"
                      />
                    </Th>
                    <Th>Service / Ordered At</Th>
                    <Th>Patient Name & EMR</Th>
                    <Th>Department</Th>
                    <Th>Category</Th>
                    <Th>Service Description</Th>
                    <Th className="text-right">Charge Amount</Th>
                    <Th>Action</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {filteredUnbilledLines.length > 0 ? (
                    filteredUnbilledLines.map((line) => {
                      const isSelected = selectedLineIds.has(line.id);
                      return (
                        <tr
                          key={line.id}
                          className={`hover:bg-surface/50 ${isSelected ? "bg-brand/5" : ""}`}
                        >
                          <Td>
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleLineSelection(line.id)}
                              className="rounded border-border-subtle text-brand"
                            />
                          </Td>
                          <Td className="text-ink-soft">{formatDateTime(line.orderedAt)}</Td>
                          <Td>
                            <div className="font-medium text-ink-primary">{line.patientName}</div>
                            <div className="font-mono text-[10px] text-ink-soft">{line.patientEmrId}</div>
                          </Td>
                          <Td className="text-ink-primary font-medium">{line.serviceCentre}</Td>
                          <Td className="text-ink-soft">{line.category}</Td>
                          <Td className="font-medium text-ink-primary">{line.description}</Td>
                          <Td className="text-right font-mono font-bold text-ink-primary">
                            {formatMoney(line.amount)}
                          </Td>
                          <Td>
                            {canWrite && (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedLineIds(new Set([line.id]));
                                  setIsCreateInvoiceOpen(true);
                                }}
                                className="text-brand hover:underline font-medium"
                              >
                                Invoice Now
                              </button>
                            )}
                          </Td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-ink-soft">
                        No pending unbilled charges in this department queue.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}

      {/* TAB 4: PATIENT ACCOUNTS & RUNNING INPATIENT BILLS */}
      {activeTab === "patient_accounts" && (
        <div className="space-y-6">
          {/* Patient Account Selector */}
          <div className="rounded-lg border border-border-subtle bg-surface p-4">
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink-soft mb-2">
              Select Patient Account to Inspect Running Bill & Financial History
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-ink-soft" />
                <input
                  type="text"
                  placeholder="Filter patient accounts by name, EMR, phone..."
                  value={patientAccountSearch}
                  onChange={(e) => setPatientAccountSearch(e.target.value)}
                  className="w-full rounded-md border border-border-subtle bg-surface-elevated py-1.5 pl-8 pr-3 text-xs text-ink-primary focus:border-brand focus:outline-none"
                />
              </div>

              <select
                value={selectedPatientAccount?.emrId ?? ""}
                onChange={(e) => {
                  const p = patients.find((pt) => pt.emrId === e.target.value);
                  if (p) setSelectedPatientAccount(p);
                }}
                className="rounded-md border border-border-subtle bg-surface-elevated px-3 py-1.5 text-xs text-ink-primary focus:border-brand focus:outline-none"
              >
                {patients
                  .filter((p) => {
                    if (!patientAccountSearch) return true;
                    const q = patientAccountSearch.toLowerCase();
                    return (
                      p.name.toLowerCase().includes(q) ||
                      p.emrId.toLowerCase().includes(q) ||
                      p.phone.includes(q)
                    );
                  })
                  .map((p) => (
                    <option key={p.emrId} value={p.emrId}>
                      {p.name} ({p.emrId}) — {p.billingProfile}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          {selectedPatientAccount && (
            <div className="space-y-6">
              {/* Patient Banner */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between rounded-xl border border-border-subtle bg-surface-elevated p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand/10 text-brand">
                    <User className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-base font-bold text-ink-primary">
                      {selectedPatientAccount.name}
                    </div>
                    <div className="text-xs text-ink-soft">
                      EMR: <span className="font-mono text-ink-primary">{selectedPatientAccount.emrId}</span> |
                      Profile: <span className="font-semibold text-brand">{selectedPatientAccount.billingProfile}</span> |
                      Phone: {selectedPatientAccount.phone || "—"}
                    </div>
                  </div>
                </div>

                <div className="mt-3 sm:mt-0 text-right">
                  <div className="text-[10px] uppercase font-bold text-ink-soft">
                    Running Unbilled Services
                  </div>
                  <div className="font-mono text-lg font-bold text-amber-600">
                    {formatMoney(
                      selectedPatientUnbilled.reduce((acc, l) => acc + l.amount, 0),
                    )}
                  </div>
                </div>
              </div>

              {/* Running Inpatient Bill / Unbilled Items */}
              <Panel>
                <PanelHeader
                  title="Active Running Bill (Unbilled Service Lines)"
                  description="Aggregated clinical investigations, bed accommodation, pharmacy drugs, and procedures"
                  action={
                    canWrite && selectedPatientUnbilled.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedLineIds(new Set(selectedPatientUnbilled.map((l) => l.id)));
                          setIsCreateInvoiceOpen(true);
                        }}
                        className="rounded-lg bg-brand px-3 py-1.5 text-xs font-medium text-white hover:opacity-90"
                      >
                        Generate Discharge / Consolidated Invoice
                      </button>
                    ) : null
                  }
                />
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-border-subtle text-left text-xs">
                    <thead className="bg-surface font-medium text-ink-soft">
                      <tr>
                        <Th>Date & Time</Th>
                        <Th>Department</Th>
                        <Th>Category</Th>
                        <Th>Item Description</Th>
                        <Th className="text-right">Amount</Th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {selectedPatientUnbilled.length > 0 ? (
                        selectedPatientUnbilled.map((l) => (
                          <tr key={l.id}>
                            <Td className="text-ink-soft">{formatDateTime(l.orderedAt)}</Td>
                            <Td className="font-medium text-ink-primary">{l.serviceCentre}</Td>
                            <Td className="text-ink-soft">{l.category}</Td>
                            <Td className="font-medium text-ink-primary">{l.description}</Td>
                            <Td className="text-right font-mono font-bold text-ink-primary">
                              {formatMoney(l.amount)}
                            </Td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={5} className="py-6 text-center text-ink-soft">
                            No unbilled charges pending for this patient account.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </Panel>

              {/* Patient Invoice History */}
              <Panel>
                <PanelHeader
                  title="Historical Invoices"
                  description="Past bills generated for this patient"
                />
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-border-subtle text-left text-xs">
                    <thead className="bg-surface font-medium text-ink-soft">
                      <tr>
                        <Th>Invoice #</Th>
                        <Th>Date</Th>
                        <Th>Profile</Th>
                        <Th>Total</Th>
                        <Th>Paid</Th>
                        <Th>Balance</Th>
                        <Th>Status</Th>
                        <Th>Action</Th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {selectedPatientInvoices.length > 0 ? (
                        selectedPatientInvoices.map((inv) => (
                          <tr key={inv.id}>
                            <Td className="font-mono font-bold text-ink-primary">{inv.id}</Td>
                            <Td className="text-ink-soft">{formatDateTime(inv.issuedAt)}</Td>
                            <Td>{inv.billingProfile}</Td>
                            <Td className="font-mono text-ink-primary">{formatMoney(inv.total)}</Td>
                            <Td className="font-mono text-emerald-600">{formatMoney(inv.amountPaid)}</Td>
                            <Td className="font-mono font-bold text-amber-600">{formatMoney(inv.balance)}</Td>
                            <Td>
                              <StatusBadge
                                status={
                                  inv.voidedAt
                                    ? "Voided"
                                    : inv.balance <= 0
                                      ? "Paid"
                                      : inv.amountPaid > 0
                                        ? "Partial"
                                        : "Unpaid"
                                }
                              />
                            </Td>
                            <Td>
                              <button
                                type="button"
                                onClick={() => setSelectedInvoice(inv)}
                                className="font-medium text-brand hover:underline"
                              >
                                View
                              </button>
                            </Td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={8} className="py-6 text-center text-ink-soft">
                            No invoices generated for this patient.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </Panel>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: HMO CLAIMS & PRE-AUTH */}
      {activeTab === "claims" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-lg border border-border-subtle bg-surface p-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-ink-soft">Filter Claims:</span>
              <select
                value={claimStatusFilter}
                onChange={(e) => setClaimStatusFilter(e.target.value)}
                className="rounded-md border border-border-subtle bg-surface-elevated px-2.5 py-1 text-xs text-ink-primary focus:border-brand focus:outline-none"
              >
                <option value="all">All Claim States</option>
                <option value="Draft">Draft</option>
                <option value="Open">Open / Submitted</option>
                <option value="Paid">Paid / Settled</option>
              </select>
            </div>

            <div className="text-xs text-ink-soft">
              {filteredClaims.length} HMO claims
            </div>
          </div>

          <Panel>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-border-subtle text-left text-xs">
                <thead className="bg-surface font-medium text-ink-soft">
                  <tr>
                    <Th>Claim ID</Th>
                    <Th>Date Raised</Th>
                    <Th>Patient & EMR</Th>
                    <Th>Insurer / HMO</Th>
                    <Th>PA Code</Th>
                    <Th>Lines</Th>
                    <Th className="text-right">Claim Amount</Th>
                    <Th>State</Th>
                    <Th>Actions</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {filteredClaims.length > 0 ? (
                    filteredClaims.map((claim) => (
                      <tr key={claim.id} className="hover:bg-surface/50">
                        <Td className="font-mono font-bold text-ink-primary">{claim.id}</Td>
                        <Td className="text-ink-soft">{formatDateTime(claim.raisedAt)}</Td>
                        <Td>
                          <div className="font-medium text-ink-primary">{claim.patientName}</div>
                          <div className="font-mono text-[10px] text-ink-soft">{claim.patientEmrId}</div>
                        </Td>
                        <Td className="font-medium text-ink-primary">{claim.insurer}</Td>
                        <Td className="font-mono text-ink-soft">{claim.paCode || "—"}</Td>
                        <Td className="text-ink-soft">{claim.lines} items</Td>
                        <Td className="text-right font-mono font-bold text-ink-primary">
                          {formatMoney(claim.amount)}
                        </Td>
                        <Td>
                          <StatusBadge status={claim.state} />
                        </Td>
                        <Td>
                          <div className="flex items-center gap-2">
                            {claim.state === "Draft" && canWrite && (
                              <button
                                type="button"
                                onClick={() => handleSubmitClaim(claim.id)}
                                className="rounded bg-brand px-2 py-0.5 text-[10px] font-semibold text-white hover:opacity-90"
                              >
                                Submit to HMO
                              </button>
                            )}

                            {claim.state === "Open" && canApproveClaim && (
                              <button
                                type="button"
                                onClick={() => handlePayClaim(claim.id)}
                                className="rounded bg-emerald-600 px-2 py-0.5 text-[10px] font-semibold text-white hover:opacity-90"
                              >
                                Record Settlement
                              </button>
                            )}
                          </div>
                        </Td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-ink-soft">
                        No HMO claims recorded matching the selected filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}

      {/* TAB 6: ADJUSTMENTS & BAD DEBT */}
      {activeTab === "adjustments" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-border-subtle bg-surface-elevated p-4">
              <h3 className="text-sm font-semibold text-ink-primary mb-1">
                Discounts & Goodwill Subsidies
              </h3>
              <p className="text-xs text-ink-soft mb-3">
                Commercial discounts and social welfare fee adjustments granted directly on invoices
              </p>
              <div className="text-2xl font-bold font-mono text-emerald-600">
                {formatMoney(
                  initialInvoices.reduce((acc, inv) => acc + (inv.discount || 0), 0),
                )}
              </div>
              <div className="text-[10px] text-ink-soft mt-1">
                Cumulative discount across {initialInvoices.filter((i) => i.discount > 0).length} invoices
              </div>
            </div>

            <div className="rounded-xl border border-border-subtle bg-surface-elevated p-4">
              <h3 className="text-sm font-semibold text-ink-primary mb-1">
                Accounts Eligible for Bad Debt Review
              </h3>
              <p className="text-xs text-ink-soft mb-3">
                Invoices with outstanding balances subject to indigent subsidy or write-off
              </p>
              <div className="text-2xl font-bold font-mono text-amber-600">
                {formatMoney(totalOutstandingReceivable)}
              </div>
              <div className="text-[10px] text-ink-soft mt-1">
                Across {initialInvoices.filter((i) => !i.voidedAt && i.balance > 0).length} active unpaid accounts
              </div>
            </div>
          </div>

          <Panel>
            <PanelHeader
              title="Unsettled Invoices Pending Debt Resolution"
              description="Select an invoice to apply for administrative write-off or indigent subsidy"
            />
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-border-subtle text-left text-xs">
                <thead className="bg-surface font-medium text-ink-soft">
                  <tr>
                    <Th>Invoice #</Th>
                    <Th>Date</Th>
                    <Th>Patient & EMR</Th>
                    <Th>Total Invoiced</Th>
                    <Th>Amount Paid</Th>
                    <Th>Balance Outstanding</Th>
                    <Th>Action</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {initialInvoices
                    .filter((inv) => !inv.voidedAt && inv.balance > 0)
                    .map((inv) => (
                      <tr key={inv.id}>
                        <Td className="font-mono font-bold text-ink-primary">{inv.id}</Td>
                        <Td className="text-ink-soft">{formatDateTime(inv.issuedAt)}</Td>
                        <Td>
                          <div className="font-medium text-ink-primary">{inv.patientName}</div>
                          <div className="font-mono text-[10px] text-ink-soft">{inv.patientEmrId}</div>
                        </Td>
                        <Td className="font-mono text-ink-primary">{formatMoney(inv.total)}</Td>
                        <Td className="font-mono text-emerald-600">{formatMoney(inv.amountPaid)}</Td>
                        <Td className="font-mono font-bold text-rose-600">{formatMoney(inv.balance)}</Td>
                        <Td>
                          {canWriteOff && (
                            <button
                              type="button"
                              onClick={() => setWriteOffInvoice(inv)}
                              className="rounded border border-rose-300 px-2 py-0.5 text-[10px] font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-800 dark:hover:bg-rose-950/20"
                            >
                              Request Write-Off
                            </button>
                          )}
                        </Td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}

      {/* TAB 7: FINANCIAL REPORTS & CROSS-MODULE RECONCILIATION */}
      {activeTab === "reports" && (
        <div className="space-y-6">
          <div className="rounded-xl border border-border-subtle bg-surface-elevated p-6">
            <h3 className="text-base font-bold text-ink-primary mb-2">
              Cross-Module Financial Architecture
            </h3>
            <p className="text-xs text-ink-soft max-w-2xl mb-6">
              In accordance with hospital architectural standards, all financial functions are unified without duplicate code. Tariff masters, cashier receipts, billing queues, and accounting books form an integrated double-entry flow.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-lg border border-border-subtle bg-surface p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 font-semibold text-sm text-ink-primary mb-1">
                    <Layers className="h-4 w-4 text-brand" />
                    Tariff & Fees Schedule
                  </div>
                  <p className="text-xs text-ink-soft">
                    Master price catalogue for all billable clinical services, investigation tests, and automatic core system fee assignments.
                  </p>
                </div>
                <div className="mt-4">
                  <Link
                    href="/dashboard/fees"
                    className="inline-block rounded-md bg-brand/10 px-3 py-1.5 text-xs font-semibold text-brand hover:bg-brand hover:text-white transition-colors"
                  >
                    Open Tariff Schedule &rarr;
                  </Link>
                </div>
              </div>

              <div className="rounded-lg border border-border-subtle bg-surface p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 font-semibold text-sm text-ink-primary mb-1">
                    <Activity className="h-4 w-4 text-emerald-600" />
                    Payments & Cashier Collections
                  </div>
                  <p className="text-xs text-ink-soft">
                    Cashier collection point, official receipts, payment reversal audits, and Paystack / Moniepoint online payment gateway integration.
                  </p>
                </div>
                <div className="mt-4">
                  <Link
                    href="/dashboard/payments"
                    className="inline-block rounded-md bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-600 hover:bg-emerald-600 hover:text-white transition-colors"
                  >
                    Open Payments Ledger &rarr;
                  </Link>
                </div>
              </div>

              <div className="rounded-lg border border-border-subtle bg-surface p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 font-semibold text-sm text-ink-primary mb-1">
                    <FileSpreadsheet className="h-4 w-4 text-indigo-500" />
                    General Ledger & Accounting
                  </div>
                  <p className="text-xs text-ink-soft">
                    Automated double-entry accounting records, Trial Balance, Balance Sheet, and hospital Profit & Loss statements.
                  </p>
                </div>
                <div className="mt-4">
                  <Link
                    href="/dashboard/accounting"
                    className="inline-block rounded-md bg-indigo-500/10 px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-600 hover:text-white transition-colors"
                  >
                    Open Accounting Books &rarr;
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODALS */}
      <InvoiceModal
        invoice={selectedInvoice}
        onClose={() => setSelectedInvoice(null)}
        onCollectPayment={(inv) => {
          setSelectedInvoice(null);
          setPaymentInvoice(inv);
        }}
        onSubmitClaim={(inv) => {
          setSelectedInvoice(null);
          setClaimInvoice(inv);
        }}
        onRequestWriteOff={(inv) => {
          setSelectedInvoice(null);
          setWriteOffInvoice(inv as Invoice);
        }}
      />

      <RecordPaymentModal
        invoice={paymentInvoice}
        isOpen={Boolean(paymentInvoice)}
        onClose={() => setPaymentInvoice(null)}
        onSuccess={() => {
          notify("Payment recorded successfully.");
          handleDataChanged();
        }}
      />

      <CreateChargeModal
        isOpen={isChargeModalOpen}
        onClose={() => setIsChargeModalOpen(false)}
        onSuccess={() => {
          notify("Charge created and queued.");
          handleDataChanged();
        }}
        feeItems={feeItems}
        patients={patients}
      />

      <CreateInvoiceModal
        isOpen={isCreateInvoiceOpen}
        selectedLines={selectedLinesArray}
        onClose={() => {
          setIsCreateInvoiceOpen(false);
          setSelectedLineIds(new Set());
        }}
        onSuccess={() => {
          notify("Invoice generated successfully.");
          handleDataChanged();
        }}
      />

      <CreateClaimModal
        invoice={claimInvoice}
        isOpen={Boolean(claimInvoice)}
        onClose={() => setClaimInvoice(null)}
        onSuccess={() => {
          notify("Claim submitted.");
          handleDataChanged();
        }}
      />

      <CreateWriteOffModal
        invoice={writeOffInvoice}
        isOpen={Boolean(writeOffInvoice)}
        onClose={() => setWriteOffInvoice(null)}
        onSuccess={() => {
          notify("Write-off requested.");
          handleDataChanged();
        }}
      />
    </div>
  );
}
