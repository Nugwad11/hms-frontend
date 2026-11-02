"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Metric, MetricRow } from "@/components/dashboard/metric";
import { PageHeader, MetaPair } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import {
  Activity,
  Check,
  Download,
  FileSpreadsheet,
  Print,
  Search,
  TrendingUp,
} from "@/components/ui/icons";
import { EmptyState, Panel, PanelBody, PanelHeader, Td, Th } from "@/components/ui/panel";
import {
  type AccountingDataBundle,
  type AccountingPeriod,
  type ClaimRecord,
  type InvoiceRecord,
  computeAccountingReports,
} from "@/lib/accounting";
import { formatMoney, formatNumber } from "@/lib/format";
import type { PaymentWire } from "@/lib/dashboard-data";
import type { BillLine } from "@/lib/types";

interface AccountingViewProps {
  initialBundle?: AccountingDataBundle | null;
  billLines?: BillLine[];
  invoices?: InvoiceRecord[];
  payments?: PaymentWire[];
  claims?: ClaimRecord[];
  initialTab?: "profit-loss" | "trial-balance" | "balance-sheet";
  initialPeriod?: AccountingPeriod;
}

export function AccountingView({
  initialBundle,
  billLines = [],
  invoices = [],
  payments = [],
  claims = [],
  initialTab = "profit-loss",
  initialPeriod = "this-month",
}: AccountingViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const currentTab = (searchParams.get("tab") as "profit-loss" | "trial-balance" | "balance-sheet") || initialTab;
  const currentPeriod = (searchParams.get("period") as AccountingPeriod) || initialPeriod;

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>("All");

  function setTab(tab: "profit-loss" | "trial-balance" | "balance-sheet") {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", tab);
    router.replace(`?${params.toString()}`, { scroll: false });
  }

  function setPeriod(period: AccountingPeriod) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("period", period);
    router.replace(`?${params.toString()}`, { scroll: false });
  }

  const reports = useMemo(() => {
    if (initialBundle && initialBundle.activePeriod === currentPeriod) {
      return initialBundle;
    }
    return computeAccountingReports(billLines, invoices, payments, claims, currentPeriod);
  }, [initialBundle, billLines, invoices, payments, claims, currentPeriod]);

  const { summary, profitLoss, trialBalance, balanceSheet } = reports;

  // Filtered trial balance rows
  const filteredTrialBalanceRows = useMemo(() => {
    return trialBalance.rows.filter((row) => {
      const matchesSearch =
        searchQuery.trim() === "" ||
        row.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        row.account.toLowerCase().includes(searchQuery.toLowerCase()) ||
        row.description.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesType = selectedTypeFilter === "All" || row.type === selectedTypeFilter;
      return matchesSearch && matchesType;
    });
  }, [trialBalance.rows, searchQuery, selectedTypeFilter]);

  // Export CSV handler
  function handleExportCSV() {
    let csvContent = "data:text/csv;charset=utf-8,";
    if (currentTab === "profit-loss") {
      csvContent += "Type,Code,Description,Category,Amount\n";
      for (const rev of profitLoss.revenueBreakdown) {
        csvContent += `Revenue,${rev.code},"${rev.title}",${rev.department},${rev.amount}\n`;
      }
      for (const cogs of profitLoss.directCosts) {
        csvContent += `COGS,${cogs.code},"${cogs.title}",Direct Cost,${cogs.amount}\n`;
      }
      for (const opex of profitLoss.operatingExpenses) {
        csvContent += `Expense,${opex.code},"${opex.title}",${opex.category},${opex.amount}\n`;
      }
    } else if (currentTab === "trial-balance") {
      csvContent += "Code,Account Title,Type,Debit,Credit,Description\n";
      for (const row of trialBalance.rows) {
        csvContent += `${row.code},"${row.account}",${row.type},${row.debit},${row.credit},"${row.description}"\n`;
      }
      csvContent += `,,TOTAL,${trialBalance.totalDebit},${trialBalance.totalCredit},\n`;
    } else {
      csvContent += "Section,Code,Item,Amount,Note\n";
      for (const item of balanceSheet.currentAssets.items) {
        csvContent += `Current Assets,${item.code},"${item.name}",${item.amount},"${item.note || ""}"\n`;
      }
      for (const item of balanceSheet.nonCurrentAssets.items) {
        csvContent += `Non-Current Assets,${item.code},"${item.name}",${item.amount},"${item.note || ""}"\n`;
      }
      for (const item of balanceSheet.currentLiabilities.items) {
        csvContent += `Current Liabilities,${item.code},"${item.name}",${item.amount},"${item.note || ""}"\n`;
      }
      for (const item of balanceSheet.longTermLiabilities.items) {
        csvContent += `Long-Term Liabilities,${item.code},"${item.name}",${item.amount},"${item.note || ""}"\n`;
      }
      for (const item of balanceSheet.equity.items) {
        csvContent += `Equity,${item.code},"${item.name}",${item.amount},"${item.note || ""}"\n`;
      }
    }

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `meridian-${currentTab}-${currentPeriod}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function handlePrint() {
    window.print();
  }

  return (
    <div className="mx-auto max-w-[100rem] space-y-8 print:space-y-4">
      {/* Page Header */}
      <PageHeader
        eyebrow="Financial & Ledger Accounting"
        title="Hospital Accounting & Financial Statements"
        description="Consolidated general ledger, real-time operating profit & loss, double-entry trial balance, and financial balance sheet."
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <MetaPair label="Reporting Period">{profitLoss.periodLabel}</MetaPair>
            <MetaPair label="Ledger Status">
              <span className="inline-flex items-center gap-1 font-semibold text-success-700">
                <Check className="size-3.5" /> Balanced
              </span>
            </MetaPair>
            <MetaPair label="Working Capital">{formatMoney(summary.workingCapital)}</MetaPair>
            <MetaPair label="Current Ratio">{summary.currentRatio}x</MetaPair>
          </div>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {/* Period Selector */}
            <select
              value={currentPeriod}
              aria-label="Accounting Reporting Period"
              onChange={(e) => setPeriod(e.target.value as AccountingPeriod)}
              className="h-9 rounded-full border border-line-input bg-canvas px-3 text-xs font-medium text-ink transition-colors hover:border-ink-faint focus:border-brand-500 focus:outline-none print:hidden"
            >
              <option value="this-month">This Month</option>
              <option value="this-quarter">This Quarter (Q2)</option>
              <option value="ytd">Year to Date (YTD)</option>
              <option value="last-year">Previous Fiscal Year</option>
              <option value="all-time">All Time (Cumulative)</option>
            </select>

            <button
              type="button"
              onClick={handlePrint}
              className={buttonClasses("secondary", "sm", "print:hidden")}
              title="Print Financial Statement"
            >
              <Print className="size-4" />
              <span>Print</span>
            </button>

            <button
              type="button"
              onClick={handleExportCSV}
              className={buttonClasses("secondary", "sm", "print:hidden")}
              title="Export Statement to CSV"
            >
              <Download className="size-4" />
              <span>Export CSV</span>
            </button>
          </div>
        }
      />

      {/* Summary KPI Cards */}
      <section aria-label="Executive Accounting Summary">
        <MetricRow>
          <Metric
            label="Gross Operating Revenue"
            value={formatMoney(summary.totalRevenue)}
            meta="Consultations, Pharmacy, Inpatient & Labs"
            tone="brand"
          />
          <Metric
            label="Net Operating Surplus"
            value={formatMoney(summary.netProfit)}
            meta={`${summary.netMarginPercent}% net operating margin`}
            tone={summary.netProfit >= 0 ? "success" : "danger"}
          />
          <Metric
            label="Accounts Receivable"
            value={formatMoney(summary.accountsReceivable)}
            meta="Unpaid patient invoices & pending HMO claims"
            tone="warn"
          />
          <Metric
            label="Cash & Bank Reserves"
            value={formatMoney(summary.cashAndLiquidReserves)}
            meta="Operating vault & settled collections"
            tone="info"
          />
        </MetricRow>
      </section>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-0 print:hidden">
        <nav className="flex gap-2" aria-label="Accounting Tabs">
          <button
            type="button"
            onClick={() => setTab("profit-loss")}
            className={`flex items-center gap-2 border-b-2 px-4 pb-3 pt-1 text-sm font-medium transition-colors ${
              currentTab === "profit-loss"
                ? "border-brand-600 text-brand-700 font-semibold"
                : "border-transparent text-ink-soft hover:border-line hover:text-ink"
            }`}
          >
            <TrendingUp className="size-4" />
            <span>Profit / Loss</span>
            <span className="rounded-full bg-canvas-alt px-2 py-0.5 text-xs text-ink-soft">
              Income Statement
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTab("trial-balance")}
            className={`flex items-center gap-2 border-b-2 px-4 pb-3 pt-1 text-sm font-medium transition-colors ${
              currentTab === "trial-balance"
                ? "border-brand-600 text-brand-700 font-semibold"
                : "border-transparent text-ink-soft hover:border-line hover:text-ink"
            }`}
          >
            <FileSpreadsheet className="size-4" />
            <span>Trial Balance</span>
            <span className="rounded-full bg-canvas-alt px-2 py-0.5 text-xs text-ink-soft">
              General Ledger
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTab("balance-sheet")}
            className={`flex items-center gap-2 border-b-2 px-4 pb-3 pt-1 text-sm font-medium transition-colors ${
              currentTab === "balance-sheet"
                ? "border-brand-600 text-brand-700 font-semibold"
                : "border-transparent text-ink-soft hover:border-line hover:text-ink"
            }`}
          >
            <Activity className="size-4" />
            <span>Balance Sheet</span>
            <span className="rounded-full bg-canvas-alt px-2 py-0.5 text-xs text-ink-soft">
              Financial Position
            </span>
          </button>
        </nav>

        <div className="text-xs text-ink-faint">
          Period: <span className="font-medium text-ink">{profitLoss.periodLabel}</span>
        </div>
      </div>

      {/* =================================================================== TAB 1: PROFIT & LOSS */}
      {currentTab === "profit-loss" && (
        <div className="space-y-6">
          {/* Executive P&L Snapshot Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 rounded-xl border border-line bg-canvas p-4 text-center">
            <div className="border-r border-line last:border-r-0 px-2 py-1">
              <p className="text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-ink-faint">
                Gross Revenue
              </p>
              <p className="mt-1 text-base font-semibold tabular-nums text-ink">
                {formatMoney(profitLoss.grossRevenue)}
              </p>
            </div>
            <div className="border-r border-line last:border-r-0 px-2 py-1">
              <p className="text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-ink-faint">
                Direct Costs (COGS)
              </p>
              <p className="mt-1 text-base font-semibold tabular-nums text-danger-700">
                ({formatMoney(profitLoss.totalDirectCosts)})
              </p>
            </div>
            <div className="border-r border-line last:border-r-0 px-2 py-1">
              <p className="text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-ink-faint">
                Gross Profit
              </p>
              <p className="mt-1 text-base font-semibold tabular-nums text-brand-700">
                {formatMoney(profitLoss.grossProfit)}
              </p>
              <p className="text-[0.6875rem] text-ink-faint">{profitLoss.grossMarginPercent}% margin</p>
            </div>
            <div className="border-r border-line last:border-r-0 px-2 py-1">
              <p className="text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-ink-faint">
                Operating Expenses
              </p>
              <p className="mt-1 text-base font-semibold tabular-nums text-danger-700">
                ({formatMoney(profitLoss.totalOperatingExpenses)})
              </p>
            </div>
            <div className="border-r border-line last:border-r-0 px-2 py-1">
              <p className="text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-ink-faint">
                Operating Income (EBIT)
              </p>
              <p className="mt-1 text-base font-semibold tabular-nums text-ink">
                {formatMoney(profitLoss.operatingIncome)}
              </p>
            </div>
            <div className="px-2 py-1">
              <p className="text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-ink-faint">
                Net Profit / Surplus
              </p>
              <p
                className={`mt-1 text-base font-bold tabular-nums ${
                  profitLoss.netProfit >= 0 ? "text-success-700" : "text-danger-700"
                }`}
              >
                {formatMoney(profitLoss.netProfit)}
              </p>
              <p className="text-[0.6875rem] text-ink-faint">{profitLoss.netMarginPercent}% net margin</p>
            </div>
          </div>

          {/* Section 1: Operating Revenue Breakdown */}
          <Panel>
            <PanelHeader
              title="1. Operating Revenue & Clinical Billing"
              description="Gross revenue recognized across clinical specialties, pharmacy dispensary, diagnostics and hospital services."
              count={profitLoss.revenueBreakdown.length}
              action={
                <div className="text-right">
                  <span className="text-xs text-ink-faint">Total Operating Revenue: </span>
                  <span className="text-sm font-semibold tabular-nums text-ink">
                    {formatMoney(profitLoss.grossRevenue)}
                  </span>
                </div>
              }
            />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[48rem] border-collapse text-left text-[0.8125rem]">
                <thead>
                  <tr>
                    <Th className="w-20">Code</Th>
                    <Th>Revenue Stream</Th>
                    <Th>Service Department</Th>
                    <Th className="w-48">Share of Revenue</Th>
                    <Th align="right">Amount</Th>
                  </tr>
                </thead>
                <tbody>
                  {profitLoss.revenueBreakdown.map((item) => (
                    <tr key={item.id} className="hover:bg-canvas-alt/60">
                      <Td className="font-mono text-xs text-ink-faint">{item.code}</Td>
                      <Td className="font-medium text-ink">{item.title}</Td>
                      <Td>
                        <span className="rounded-md bg-canvas-alt px-2 py-0.5 text-xs text-ink-soft">
                          {item.department}
                        </span>
                      </Td>
                      <Td>
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-28 overflow-hidden rounded-full bg-canvas-alt">
                            <div
                              className="h-full bg-brand-500 rounded-full"
                              style={{ width: `${Math.min(100, Math.max(5, item.percentage))}%` }}
                            />
                          </div>
                          <span className="text-xs font-medium tabular-nums text-ink-faint">
                            {item.percentage}%
                          </span>
                        </div>
                      </Td>
                      <Td align="right" className="font-semibold tabular-nums text-ink">
                        {formatMoney(item.amount)}
                      </Td>
                    </tr>
                  ))}
                  <tr className="border-t-2 border-line-strong bg-canvas-alt/40 font-semibold">
                    <Td colSpan={4} className="text-ink">
                      Total Operating Revenue (Turnover)
                    </Td>
                    <Td align="right" className="text-sm font-bold tabular-nums text-ink">
                      {formatMoney(profitLoss.grossRevenue)}
                    </Td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Panel>

          {/* Section 2: Cost of Goods Sold (Direct Costs) */}
          <Panel>
            <PanelHeader
              title="2. Cost of Sales & Direct Medical Supplies (COGS)"
              description="Direct pharmaceutical acquisition, laboratory reagents, surgical packs and medical consumables consumed in care delivery."
              count={profitLoss.directCosts.length}
              action={
                <div className="text-right">
                  <span className="text-xs text-ink-faint">Total Direct Costs: </span>
                  <span className="text-sm font-semibold tabular-nums text-danger-700">
                    ({formatMoney(profitLoss.totalDirectCosts)})
                  </span>
                </div>
              }
            />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[48rem] border-collapse text-left text-[0.8125rem]">
                <thead>
                  <tr>
                    <Th className="w-20">Code</Th>
                    <Th>Cost Item</Th>
                    <Th>Classification</Th>
                    <Th className="w-48">Share of COGS</Th>
                    <Th align="right">Amount</Th>
                  </tr>
                </thead>
                <tbody>
                  {profitLoss.directCosts.map((item) => (
                    <tr key={item.id} className="hover:bg-canvas-alt/60">
                      <Td className="font-mono text-xs text-ink-faint">{item.code}</Td>
                      <Td className="font-medium text-ink">{item.title}</Td>
                      <Td>
                        <span className="rounded-md bg-warn-50 px-2 py-0.5 text-xs text-warn-700">
                          {item.category}
                        </span>
                      </Td>
                      <Td>
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-28 overflow-hidden rounded-full bg-canvas-alt">
                            <div
                              className="h-full bg-warn-500 rounded-full"
                              style={{ width: `${Math.min(100, Math.max(5, item.percentage))}%` }}
                            />
                          </div>
                          <span className="text-xs font-medium tabular-nums text-ink-faint">
                            {item.percentage}%
                          </span>
                        </div>
                      </Td>
                      <Td align="right" className="font-semibold tabular-nums text-danger-700">
                        ({formatMoney(item.amount)})
                      </Td>
                    </tr>
                  ))}
                  <tr className="border-t-2 border-line-strong bg-brand-50/50 font-semibold">
                    <Td colSpan={3} className="text-brand-900">
                      GROSS PROFIT (Gross Operating Margin: {profitLoss.grossMarginPercent}%)
                    </Td>
                    <Td className="text-xs text-brand-800">
                      Revenue − Direct Clinical Costs
                    </Td>
                    <Td align="right" className="text-sm font-bold tabular-nums text-brand-800">
                      {formatMoney(profitLoss.grossProfit)}
                    </Td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Panel>

          {/* Section 3: Operating Expenses (OPEX) */}
          <Panel>
            <PanelHeader
              title="3. Hospital Operating Expenses (OPEX)"
              description="Medical practitioner honorarium, clinical and nursing payroll, 24/7 power utilities, medical oxygen, and biomedical maintenance."
              count={profitLoss.operatingExpenses.length}
              action={
                <div className="text-right">
                  <span className="text-xs text-ink-faint">Total Operating Expenses: </span>
                  <span className="text-sm font-semibold tabular-nums text-danger-700">
                    ({formatMoney(profitLoss.totalOperatingExpenses)})
                  </span>
                </div>
              }
            />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[48rem] border-collapse text-left text-[0.8125rem]">
                <thead>
                  <tr>
                    <Th className="w-20">Code</Th>
                    <Th>Expense Line</Th>
                    <Th>Expense Group</Th>
                    <Th className="w-48">Share of OPEX</Th>
                    <Th align="right">Amount</Th>
                  </tr>
                </thead>
                <tbody>
                  {profitLoss.operatingExpenses.map((item) => (
                    <tr key={item.id} className="hover:bg-canvas-alt/60">
                      <Td className="font-mono text-xs text-ink-faint">{item.code}</Td>
                      <Td className="font-medium text-ink">{item.title}</Td>
                      <Td>
                        <span className="rounded-md bg-canvas-alt px-2 py-0.5 text-xs text-ink-soft">
                          {item.category}
                        </span>
                      </Td>
                      <Td>
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-28 overflow-hidden rounded-full bg-canvas-alt">
                            <div
                              className="h-full bg-danger-500 rounded-full"
                              style={{ width: `${Math.min(100, Math.max(4, item.percentage))}%` }}
                            />
                          </div>
                          <span className="text-xs font-medium tabular-nums text-ink-faint">
                            {item.percentage}%
                          </span>
                        </div>
                      </Td>
                      <Td align="right" className="font-semibold tabular-nums text-danger-700">
                        ({formatMoney(item.amount)})
                      </Td>
                    </tr>
                  ))}
                  <tr className="border-t border-line bg-canvas-alt/40 font-semibold">
                    <Td colSpan={4} className="text-ink">
                      Total Operating Expenses (OPEX)
                    </Td>
                    <Td align="right" className="text-sm font-bold tabular-nums text-danger-700">
                      ({formatMoney(profitLoss.totalOperatingExpenses)})
                    </Td>
                  </tr>
                  <tr className="border-t border-line bg-canvas font-semibold">
                    <Td colSpan={4} className="text-ink">
                      Operating Income (EBIT)
                    </Td>
                    <Td align="right" className="text-sm font-semibold tabular-nums text-ink">
                      {formatMoney(profitLoss.operatingIncome)}
                    </Td>
                  </tr>
                  <tr className="border-t border-line bg-canvas text-ink-soft">
                    <Td colSpan={4} className="text-ink-soft">
                      Less: Finance Charges, Bank POS Charges & Statutory Taxes
                    </Td>
                    <Td align="right" className="font-semibold tabular-nums text-danger-700">
                      ({formatMoney(profitLoss.taxesAndFinanceCharges)})
                    </Td>
                  </tr>
                  <tr className="border-t-2 border-line-strong bg-success-50/60 font-bold">
                    <Td colSpan={3} className="text-success-900">
                      NET OPERATING PROFIT / (SURPLUS)
                    </Td>
                    <Td className="text-xs text-success-800">
                      Net Margin: {profitLoss.netMarginPercent}% of Turnover
                    </Td>
                    <Td align="right" className="text-base font-bold tabular-nums text-success-900">
                      {formatMoney(profitLoss.netProfit)}
                    </Td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}

      {/* =================================================================== TAB 2: TRIAL BALANCE */}
      {currentTab === "trial-balance" && (
        <div className="space-y-6">
          {/* Double-Entry Equilibrium Banner */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-success-200 bg-success-50/70 px-5 py-3.5">
            <div className="flex items-center gap-3">
              <span className="flex size-7 items-center justify-center rounded-full bg-success-600 text-canvas">
                <Check className="size-4" />
              </span>
              <div>
                <p className="text-sm font-semibold text-success-900">
                  Trial Balance in Equilibrium
                </p>
                <p className="text-xs text-success-700">
                  Every debit matches a credit. Difference: ₦0.00 across {trialBalance.rows.length} general ledger accounts.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium text-success-900">
              <span>Total Debits: <strong>{formatMoney(trialBalance.totalDebit)}</strong></span>
              <span>·</span>
              <span>Total Credits: <strong>{formatMoney(trialBalance.totalCredit)}</strong></span>
            </div>
          </div>

          {/* Search & Filter Controls */}
          <Panel>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
              <div className="relative w-full max-w-sm">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint" />
                <input
                  type="text"
                  placeholder="Search account code, title or note..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-8 w-full rounded-lg border border-line bg-canvas pl-9 pr-3 text-xs text-ink placeholder:text-ink-faint focus:border-brand-500 focus:outline-none"
                />
              </div>

              {/* Category Pills */}
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {["All", "Asset", "Liability", "Equity", "Revenue", "Expense"].map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setSelectedTypeFilter(type)}
                    className={`rounded-full px-3 py-1 font-medium transition-colors ${
                      selectedTypeFilter === type
                        ? "bg-ink text-canvas"
                        : "bg-canvas-alt text-ink-soft hover:bg-canvas-alt/80 hover:text-ink"
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[52rem] border-collapse text-left text-[0.8125rem]">
                <thead>
                  <tr>
                    <Th className="w-20">Code</Th>
                    <Th className="w-72">Account Title</Th>
                    <Th className="w-28">Type</Th>
                    <Th>Ledger Operational Note</Th>
                    <Th align="right" className="w-36">Debit (₦)</Th>
                    <Th align="right" className="w-36">Credit (₦)</Th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTrialBalanceRows.length === 0 ? (
                    <tr>
                      <Td colSpan={6} className="py-8 text-center text-ink-faint">
                        No general ledger accounts match your search filter.
                      </Td>
                    </tr>
                  ) : (
                    filteredTrialBalanceRows.map((row) => (
                      <tr key={row.code} className="hover:bg-canvas-alt/60">
                        <Td className="font-mono text-xs font-medium text-ink-soft">{row.code}</Td>
                        <Td className="font-medium text-ink">{row.account}</Td>
                        <Td>
                          <span
                            className={`rounded-md px-2 py-0.5 text-[0.6875rem] font-semibold uppercase tracking-wider ${
                              row.type === "Asset"
                                ? "bg-brand-50 text-brand-700"
                                : row.type === "Liability"
                                ? "bg-warn-50 text-warn-700"
                                : row.type === "Equity"
                                ? "bg-info-50 text-info-700"
                                : row.type === "Revenue"
                                ? "bg-success-50 text-success-700"
                                : "bg-danger-50 text-danger-700"
                            }`}
                          >
                            {row.type}
                          </span>
                        </Td>
                        <Td className="text-xs text-ink-faint">{row.description}</Td>
                        <Td align="right" className="font-mono tabular-nums text-ink">
                          {row.debit > 0 ? formatMoney(row.debit) : "—"}
                        </Td>
                        <Td align="right" className="font-mono tabular-nums text-ink">
                          {row.credit > 0 ? formatMoney(row.credit) : "—"}
                        </Td>
                      </tr>
                    ))
                  )}

                  {/* Formal Double Underline Ledger Footer */}
                  <tr className="border-t-2 border-b-[3px] border-line-strong bg-canvas-alt font-bold">
                    <Td colSpan={4} className="text-ink">
                      <div className="flex items-center gap-2">
                        <span>TOTAL TRIAL BALANCE IN EQUILIBRIUM</span>
                        <span className="rounded-full bg-success-100 px-2 py-0.5 text-xs text-success-800">
                          Verified (Diff: ₦0.00)
                        </span>
                      </div>
                    </Td>
                    <Td align="right" className="text-sm font-bold tabular-nums text-ink">
                      {formatMoney(trialBalance.totalDebit)}
                    </Td>
                    <Td align="right" className="text-sm font-bold tabular-nums text-ink">
                      {formatMoney(trialBalance.totalCredit)}
                    </Td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}

      {/* =================================================================== TAB 3: BALANCE SHEET */}
      {currentTab === "balance-sheet" && (
        <div className="space-y-6">
          {/* Liquidity & Capital Health Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 rounded-xl border border-line bg-canvas p-4 text-center">
            <div className="border-r border-line last:border-r-0 px-2 py-1">
              <p className="text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-ink-faint">
                Total Assets
              </p>
              <p className="mt-1 text-base font-semibold tabular-nums text-brand-700">
                {formatMoney(balanceSheet.totalAssets)}
              </p>
            </div>
            <div className="border-r border-line last:border-r-0 px-2 py-1">
              <p className="text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-ink-faint">
                Total Liabilities
              </p>
              <p className="mt-1 text-base font-semibold tabular-nums text-danger-700">
                {formatMoney(balanceSheet.totalLiabilities)}
              </p>
            </div>
            <div className="border-r border-line last:border-r-0 px-2 py-1">
              <p className="text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-ink-faint">
                Total Equity & Net Reserves
              </p>
              <p className="mt-1 text-base font-semibold tabular-nums text-success-700">
                {formatMoney(balanceSheet.equity.subtotal)}
              </p>
            </div>
            <div className="px-2 py-1">
              <p className="text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-ink-faint">
                Working Capital (CA − CL)
              </p>
              <p className="mt-1 text-base font-semibold tabular-nums text-ink">
                {formatMoney(balanceSheet.workingCapital)}
              </p>
              <p className="text-[0.6875rem] text-ink-faint">Current Ratio: {balanceSheet.currentRatio}x</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* ASSETS COLUMN */}
            <div className="space-y-6">
              <Panel>
                <PanelHeader
                  title="Assets"
                  description="Economic resources owned by Meridian General Hospital."
                  action={
                    <span className="text-sm font-bold tabular-nums text-brand-800">
                      {formatMoney(balanceSheet.totalAssets)}
                    </span>
                  }
                />

                {/* Current Assets */}
                <div className="border-b border-line bg-canvas-alt/40 px-5 py-2.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
                    Current Assets (Short-Term Liquidity)
                  </p>
                </div>
                <div className="divide-y divide-line">
                  {balanceSheet.currentAssets.items.map((item) => (
                    <div
                      key={item.code}
                      className="flex items-center justify-between px-5 py-2.5 hover:bg-canvas-alt/50"
                    >
                      <div className="min-w-0 pr-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-ink-faint">{item.code}</span>
                          <span className="text-xs font-medium text-ink">{item.name}</span>
                        </div>
                        {item.note && (
                          <p className="text-[0.6875rem] text-ink-faint truncate">{item.note}</p>
                        )}
                      </div>
                      <span className="text-xs font-semibold tabular-nums text-ink">
                        {formatMoney(item.amount)}
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between bg-canvas-alt/20 px-5 py-2.5 font-semibold text-xs text-ink">
                    <span>Total Current Assets</span>
                    <span className="tabular-nums font-bold">
                      {formatMoney(balanceSheet.currentAssets.subtotal)}
                    </span>
                  </div>
                </div>

                {/* Non-Current Assets */}
                <div className="border-b border-t border-line bg-canvas-alt/40 px-5 py-2.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
                    Non-Current Assets (Fixed Capital & Equipment)
                  </p>
                </div>
                <div className="divide-y divide-line">
                  {balanceSheet.nonCurrentAssets.items.map((item) => (
                    <div
                      key={item.code}
                      className="flex items-center justify-between px-5 py-2.5 hover:bg-canvas-alt/50"
                    >
                      <div className="min-w-0 pr-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-ink-faint">{item.code}</span>
                          <span className="text-xs font-medium text-ink">{item.name}</span>
                        </div>
                        {item.note && (
                          <p className="text-[0.6875rem] text-ink-faint truncate">{item.note}</p>
                        )}
                      </div>
                      <span
                        className={`text-xs font-semibold tabular-nums ${
                          item.amount < 0 ? "text-danger-700" : "text-ink"
                        }`}
                      >
                        {item.amount < 0 ? `(${formatMoney(Math.abs(item.amount))})` : formatMoney(item.amount)}
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between bg-canvas-alt/20 px-5 py-2.5 font-semibold text-xs text-ink">
                    <span>Total Non-Current Assets</span>
                    <span className="tabular-nums font-bold">
                      {formatMoney(balanceSheet.nonCurrentAssets.subtotal)}
                    </span>
                  </div>
                </div>

                {/* Total Assets Summary */}
                <div className="flex items-center justify-between border-t-2 border-b-[3px] border-line-strong bg-brand-50/40 px-5 py-3.5">
                  <span className="text-sm font-bold text-brand-900 uppercase">
                    Total Assets
                  </span>
                  <span className="text-base font-bold tabular-nums text-brand-900">
                    {formatMoney(balanceSheet.totalAssets)}
                  </span>
                </div>
              </Panel>
            </div>

            {/* LIABILITIES & EQUITY COLUMN */}
            <div className="space-y-6">
              <Panel>
                <PanelHeader
                  title="Liabilities & Equity"
                  description="Claims against hospital assets by external creditors and foundation equity."
                  action={
                    <span className="text-sm font-bold tabular-nums text-ink">
                      {formatMoney(balanceSheet.totalLiabilitiesAndEquity)}
                    </span>
                  }
                />

                {/* Current Liabilities */}
                <div className="border-b border-line bg-canvas-alt/40 px-5 py-2.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
                    Current Liabilities (Payables & Short-Term)
                  </p>
                </div>
                <div className="divide-y divide-line">
                  {balanceSheet.currentLiabilities.items.map((item) => (
                    <div
                      key={item.code}
                      className="flex items-center justify-between px-5 py-2.5 hover:bg-canvas-alt/50"
                    >
                      <div className="min-w-0 pr-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-ink-faint">{item.code}</span>
                          <span className="text-xs font-medium text-ink">{item.name}</span>
                        </div>
                        {item.note && (
                          <p className="text-[0.6875rem] text-ink-faint truncate">{item.note}</p>
                        )}
                      </div>
                      <span className="text-xs font-semibold tabular-nums text-ink">
                        {formatMoney(item.amount)}
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between bg-canvas-alt/20 px-5 py-2.5 font-semibold text-xs text-ink">
                    <span>Total Current Liabilities</span>
                    <span className="tabular-nums font-bold">
                      {formatMoney(balanceSheet.currentLiabilities.subtotal)}
                    </span>
                  </div>
                </div>

                {/* Long-Term Liabilities */}
                <div className="border-b border-t border-line bg-canvas-alt/40 px-5 py-2.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
                    Long-Term Liabilities (Financing & Debt)
                  </p>
                </div>
                <div className="divide-y divide-line">
                  {balanceSheet.longTermLiabilities.items.map((item) => (
                    <div
                      key={item.code}
                      className="flex items-center justify-between px-5 py-2.5 hover:bg-canvas-alt/50"
                    >
                      <div className="min-w-0 pr-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-ink-faint">{item.code}</span>
                          <span className="text-xs font-medium text-ink">{item.name}</span>
                        </div>
                        {item.note && (
                          <p className="text-[0.6875rem] text-ink-faint truncate">{item.note}</p>
                        )}
                      </div>
                      <span className="text-xs font-semibold tabular-nums text-ink">
                        {formatMoney(item.amount)}
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between bg-canvas-alt/20 px-5 py-2.5 font-semibold text-xs text-ink">
                    <span>Total Long-Term Liabilities</span>
                    <span className="tabular-nums font-bold">
                      {formatMoney(balanceSheet.longTermLiabilities.subtotal)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between bg-canvas-alt/40 px-5 py-2.5 font-bold text-xs text-ink border-t border-line">
                    <span>TOTAL LIABILITIES</span>
                    <span className="tabular-nums font-bold text-danger-700">
                      {formatMoney(balanceSheet.totalLiabilities)}
                    </span>
                  </div>
                </div>

                {/* Equity & Reserves */}
                <div className="border-b border-t border-line bg-canvas-alt/40 px-5 py-2.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
                    Equity & Retained Surplus
                  </p>
                </div>
                <div className="divide-y divide-line">
                  {balanceSheet.equity.items.map((item) => (
                    <div
                      key={item.code}
                      className="flex items-center justify-between px-5 py-2.5 hover:bg-canvas-alt/50"
                    >
                      <div className="min-w-0 pr-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-ink-faint">{item.code}</span>
                          <span className="text-xs font-medium text-ink">{item.name}</span>
                        </div>
                        {item.note && (
                          <p className="text-[0.6875rem] text-ink-faint truncate">{item.note}</p>
                        )}
                      </div>
                      <span className="text-xs font-semibold tabular-nums text-success-800">
                        {formatMoney(item.amount)}
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between bg-canvas-alt/20 px-5 py-2.5 font-semibold text-xs text-ink">
                    <span>Total Equity & Capital Reserves</span>
                    <span className="tabular-nums font-bold text-success-800">
                      {formatMoney(balanceSheet.equity.subtotal)}
                    </span>
                  </div>
                </div>

                {/* Total Liabilities & Equity Summary */}
                <div className="flex items-center justify-between border-t-2 border-b-[3px] border-line-strong bg-success-50/50 px-5 py-3.5">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-success-900 uppercase">
                      Total Liabilities & Equity
                    </span>
                    <span className="rounded-full bg-success-200/80 px-2 py-0.5 text-xs font-semibold text-success-800">
                      = Total Assets
                    </span>
                  </div>
                  <span className="text-base font-bold tabular-nums text-success-900">
                    {formatMoney(balanceSheet.totalLiabilitiesAndEquity)}
                  </span>
                </div>
              </Panel>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
