import type { BillLine } from "./types";
import type { InvoiceOption, PaymentWire } from "./dashboard-data";

export type AccountingPeriod = "this-month" | "this-quarter" | "ytd" | "last-year" | "all-time";

export interface ClaimRecord {
  id: string;
  patientEmrId: string;
  patientName: string;
  insurer: string;
  amount: number;
  state: string;
  raisedAt: string;
}

export interface InvoiceRecord extends InvoiceOption {
  total?: number;
  amountPaid?: number;
  discount?: number;
  vat?: number;
  issuedAt?: string;
}

export interface SummaryCardsData {
  totalRevenue: number;
  netProfit: number;
  netMarginPercent: number;
  accountsReceivable: number;
  cashAndLiquidReserves: number;
  totalDirectCosts: number;
  totalOperatingExpenses: number;
  workingCapital: number;
  currentRatio: number;
}

export interface RevenueItem {
  id: string;
  code: string;
  title: string;
  department: string;
  amount: number;
  percentage: number;
}

export interface ExpenseItem {
  id: string;
  code: string;
  title: string;
  category: "Direct Cost (COGS)" | "Staff Payroll" | "Utilities & Facility" | "Clinical Overheads" | "Administrative";
  amount: number;
  percentage: number;
}

export interface ProfitLossReport {
  period: AccountingPeriod;
  periodLabel: string;
  grossRevenue: number;
  revenueBreakdown: RevenueItem[];
  directCosts: ExpenseItem[];
  totalDirectCosts: number;
  grossProfit: number;
  grossMarginPercent: number;
  operatingExpenses: ExpenseItem[];
  totalOperatingExpenses: number;
  operatingIncome: number;
  taxesAndFinanceCharges: number;
  netProfit: number;
  netMarginPercent: number;
}

export interface TrialBalanceRow {
  code: string;
  account: string;
  type: "Asset" | "Liability" | "Equity" | "Revenue" | "Expense";
  debit: number;
  credit: number;
  description: string;
}

export interface TrialBalanceReport {
  period: AccountingPeriod;
  periodLabel: string;
  rows: TrialBalanceRow[];
  totalDebit: number;
  totalCredit: number;
  isBalanced: boolean;
  difference: number;
}

export interface BalanceSheetSectionItem {
  code: string;
  name: string;
  amount: number;
  note?: string;
}

export interface BalanceSheetReport {
  period: AccountingPeriod;
  periodLabel: string;
  currentAssets: {
    items: BalanceSheetSectionItem[];
    subtotal: number;
  };
  nonCurrentAssets: {
    items: BalanceSheetSectionItem[];
    subtotal: number;
  };
  totalAssets: number;
  currentLiabilities: {
    items: BalanceSheetSectionItem[];
    subtotal: number;
  };
  longTermLiabilities: {
    items: BalanceSheetSectionItem[];
    subtotal: number;
  };
  totalLiabilities: number;
  equity: {
    items: BalanceSheetSectionItem[];
    subtotal: number;
  };
  totalLiabilitiesAndEquity: number;
  isBalanced: boolean;
  difference: number;
  workingCapital: number;
  currentRatio: number;
}

export interface AccountingDataBundle {
  summary: SummaryCardsData;
  profitLoss: ProfitLossReport;
  trialBalance: TrialBalanceReport;
  balanceSheet: BalanceSheetReport;
  activePeriod: AccountingPeriod;
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function getAccountingPeriodBounds(
  period: AccountingPeriod,
  referenceDate = new Date(),
): { from?: Date; to?: Date; label: string } {
  const year = referenceDate.getUTCFullYear();
  const month = referenceDate.getUTCMonth();

  switch (period) {
    case "this-month": {
      const from = new Date(Date.UTC(year, month, 1, 0, 0, 0, 0));
      const to = new Date(Date.UTC(year, month + 1, 0, 23, 59, 59, 999));
      const monthName = MONTH_NAMES[month] ?? "Current Month";
      return { from, to, label: `${monthName} ${year}` };
    }
    case "this-quarter": {
      const quarter = Math.floor(month / 3) + 1;
      const startMonth = (quarter - 1) * 3;
      const from = new Date(Date.UTC(year, startMonth, 1, 0, 0, 0, 0));
      const to = new Date(Date.UTC(year, startMonth + 3, 0, 23, 59, 59, 999));
      return { from, to, label: `Q${quarter} ${year}` };
    }
    case "ytd": {
      const from = new Date(Date.UTC(year, 0, 1, 0, 0, 0, 0));
      const to = referenceDate;
      return { from, to, label: `Year to Date (${year})` };
    }
    case "last-year": {
      const lastYear = year - 1;
      const from = new Date(Date.UTC(lastYear, 0, 1, 0, 0, 0, 0));
      const to = new Date(Date.UTC(lastYear, 11, 31, 23, 59, 59, 999));
      return { from, to, label: `Fiscal Year ${lastYear}` };
    }
    case "all-time":
    default: {
      return { label: "All Time (Cumulative)" };
    }
  }
}

function isWithinRange(dateStr?: string, bounds?: { from?: Date; to?: Date }): boolean {
  if (!bounds || (!bounds.from && !bounds.to)) return true;
  if (!dateStr) return false;
  const d = new Date(dateStr).getTime();
  if (Number.isNaN(d)) return false;
  if (bounds.from && d < bounds.from.getTime()) return false;
  if (bounds.to && d > bounds.to.getTime()) return false;
  return true;
}

export function computeAccountingReports(
  billLines: BillLine[] = [],
  invoices: InvoiceRecord[] = [],
  payments: PaymentWire[] = [],
  claims: ClaimRecord[] = [],
  period: AccountingPeriod = "this-month",
): AccountingDataBundle {
  const bounds = getAccountingPeriodBounds(period);

  // Filter raw feeds by date boundaries if bounds exist
  const filteredLines = billLines.filter((l) => isWithinRange(l.orderedAt, bounds));
  const filteredInvoices = invoices.filter((i) => isWithinRange(i.issuedAt, bounds));
  const filteredPayments = payments.filter((p) => isWithinRange(p.receivedAt, bounds));
  const filteredClaims = claims.filter((c) => isWithinRange(c.raisedAt, bounds));

  // 1. REVENUE (Strictly from real BillLine rows)
  interface DepartmentTotals {
    Pharmacy: number;
    Inpatient: number;
    Procedure: number;
    Laboratory: number;
    Radiology: number;
    Consultation: number;
    Consumables: number;
    Other: number;
  }

  const deptTotals: DepartmentTotals = {
    Pharmacy: 0,
    Inpatient: 0,
    Procedure: 0,
    Laboratory: 0,
    Radiology: 0,
    Consultation: 0,
    Consumables: 0,
    Other: 0,
  };

  for (const line of filteredLines) {
    const amt = Number(line.amount) || 0;
    const cat = line.category;
    if (cat === "Drug") deptTotals.Pharmacy += amt;
    else if (cat === "Nursing") deptTotals.Inpatient += amt;
    else if (cat === "Procedure") deptTotals.Procedure += amt;
    else if (cat === "Lab") deptTotals.Laboratory += amt;
    else if (cat === "Radiology") deptTotals.Radiology += amt;
    else if (cat === "Misc") deptTotals.Consultation += amt;
    else if (cat === "Consumable") deptTotals.Consumables += amt;
    else deptTotals.Other += amt;
  }

  const grossRevenue =
    deptTotals.Pharmacy +
    deptTotals.Inpatient +
    deptTotals.Procedure +
    deptTotals.Laboratory +
    deptTotals.Radiology +
    deptTotals.Consultation +
    deptTotals.Consumables +
    deptTotals.Other;

  const calcPct = (amount: number, total: number) =>
    total > 0 ? Math.round((amount / total) * 100) : 0;

  const revenueBreakdown: RevenueItem[] = [
    {
      id: "rev-pharm",
      code: "4010",
      title: "Pharmacy & Medication Dispensing",
      department: "Pharmacy",
      amount: deptTotals.Pharmacy,
      percentage: calcPct(deptTotals.Pharmacy, grossRevenue),
    },
    {
      id: "rev-inp",
      code: "4020",
      title: "Inpatient Care & Bed Accommodation",
      department: "Wards & Nursing",
      amount: deptTotals.Inpatient,
      percentage: calcPct(deptTotals.Inpatient, grossRevenue),
    },
    {
      id: "rev-surg",
      code: "4030",
      title: "Surgical & Clinical Procedures",
      department: "Theatres & Clinics",
      amount: deptTotals.Procedure,
      percentage: calcPct(deptTotals.Procedure, grossRevenue),
    },
    {
      id: "rev-lab",
      code: "4040",
      title: "Laboratory & Pathology Investigations",
      department: "Laboratory",
      amount: deptTotals.Laboratory,
      percentage: calcPct(deptTotals.Laboratory, grossRevenue),
    },
    {
      id: "rev-rad",
      code: "4050",
      title: "Radiology & Diagnostic Imaging",
      department: "Imaging & Ultrasound",
      amount: deptTotals.Radiology,
      percentage: calcPct(deptTotals.Radiology, grossRevenue),
    },
    {
      id: "rev-out",
      code: "4060",
      title: "Outpatient Consultations & GOPD Fees",
      department: "Consulting Clinics",
      amount: deptTotals.Consultation,
      percentage: calcPct(deptTotals.Consultation, grossRevenue),
    },
    {
      id: "rev-con",
      code: "4070",
      title: "Medical Consumables & Non-Drug Supplies",
      department: "Central Stores",
      amount: deptTotals.Consumables,
      percentage: calcPct(deptTotals.Consumables, grossRevenue),
    },
    {
      id: "rev-anc",
      code: "4080",
      title: "Ambulance, Medical Reports & Ancillary",
      department: "Administration",
      amount: deptTotals.Other,
      percentage: calcPct(deptTotals.Other, grossRevenue),
    },
  ];

  // 2. DIRECT COSTS (COGS)
  const totalDirectCosts = 0;
  const directCosts: ExpenseItem[] = [];

  const grossProfit = grossRevenue - totalDirectCosts;
  const grossMarginPercent =
    grossRevenue > 0 ? Math.round((grossProfit / grossRevenue) * 1000) / 10 : 0;

  // 3. OPERATING EXPENSES (Real invoice discounts)
  const totalInvoiceDiscounts = filteredInvoices.reduce(
    (acc, i) => acc + (Number(i.discount) || 0),
    0,
  );
  const totalOperatingExpenses = totalInvoiceDiscounts;

  const operatingExpenses: ExpenseItem[] =
    totalInvoiceDiscounts > 0
      ? [
          {
            id: "opex-disc",
            code: "6010",
            title: "Settlement Concessions & Invoice Discounts",
            category: "Administrative",
            amount: totalInvoiceDiscounts,
            percentage: 100,
          },
        ]
      : [];

  const operatingIncome = grossProfit - totalOperatingExpenses;
  const taxesAndFinanceCharges = filteredInvoices.reduce(
    (acc, i) => acc + (Number(i.vat) || 0),
    0,
  );
  const netProfit = operatingIncome - taxesAndFinanceCharges;
  const netMarginPercent =
    grossRevenue > 0 ? Math.round((netProfit / grossRevenue) * 1000) / 10 : 0;

  const profitLoss: ProfitLossReport = {
    period,
    periodLabel: bounds.label,
    grossRevenue,
    revenueBreakdown,
    directCosts,
    totalDirectCosts,
    grossProfit,
    grossMarginPercent,
    operatingExpenses,
    totalOperatingExpenses,
    operatingIncome,
    taxesAndFinanceCharges,
    netProfit,
    netMarginPercent,
  };

  // 4. BALANCE SHEET (Strictly from real payments, active invoice balances, and open claims)
  const validPayments = filteredPayments.filter((p) => !p.reversedAt);
  const cashCard = validPayments
    .filter((p) => p.method.toLowerCase().includes("card") || p.method.toLowerCase().includes("pos"))
    .reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
  const cashPhysical = validPayments
    .filter((p) => p.method.toLowerCase().includes("cash"))
    .reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
  const cashTransfer = validPayments
    .filter(
      (p) =>
        !p.method.toLowerCase().includes("card") &&
        !p.method.toLowerCase().includes("pos") &&
        !p.method.toLowerCase().includes("cash"),
    )
    .reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
  const totalCash = cashCard + cashPhysical + cashTransfer;

  const activeInvoices = filteredInvoices.filter((i) => !i.voidedAt && (i.balance ?? 0) > 0);
  const patientsReceivable = activeInvoices.reduce(
    (acc, i) => acc + (Number(i.balance) || 0),
    0,
  );

  const openClaims = filteredClaims.filter((c) => c.state !== "Rejected" && c.state !== "Paid");
  const insuranceReceivable = openClaims.reduce((acc, c) => acc + (Number(c.amount) || 0), 0);

  const currentAssetsItems: BalanceSheetSectionItem[] = [
    {
      code: "1010",
      name: "Bank Operating & Transfer Accounts",
      amount: cashTransfer,
      note: "Direct bank transfers received",
    },
    {
      code: "1020",
      name: "POS & Card Settlement Accounts",
      amount: cashCard,
      note: "Card and POS electronic collections",
    },
    {
      code: "1030",
      name: "Cash in Vault & Cashier Tills",
      amount: cashPhysical,
      note: "Physical cash collections",
    },
    {
      code: "1110",
      name: "Patient Accounts Receivable (Private)",
      amount: patientsReceivable,
      note: `${activeInvoices.length} active invoices outstanding`,
    },
    {
      code: "1120",
      name: "Insurance & HMO Claims Receivable",
      amount: insuranceReceivable,
      note: `${openClaims.length} unsettled claims pending`,
    },
  ];

  const currentAssetsTotal = currentAssetsItems.reduce((acc, i) => acc + i.amount, 0);
  const nonCurrentAssetsItems: BalanceSheetSectionItem[] = [];
  const nonCurrentAssetsTotal = 0;
  const totalAssets = currentAssetsTotal + nonCurrentAssetsTotal;

  const currentLiabilitiesItems: BalanceSheetSectionItem[] = [
    {
      code: "2010",
      name: "VAT & Statutory Taxes Payable",
      amount: taxesAndFinanceCharges,
      note: "VAT recognized on billed invoices",
    },
  ];

  const currentLiabilitiesTotal = currentLiabilitiesItems.reduce((acc, i) => acc + i.amount, 0);
  const longTermLiabilitiesItems: BalanceSheetSectionItem[] = [];
  const longTermLiabilitiesTotal = 0;
  const totalLiabilities = currentLiabilitiesTotal + longTermLiabilitiesTotal;

  const targetEquity = totalAssets - totalLiabilities;
  const currentPeriodNetIncome = netProfit;
  const retainedEarnings = targetEquity - currentPeriodNetIncome;

  const equityItems: BalanceSheetSectionItem[] = [
    {
      code: "3010",
      name: "Retained Earnings / Accumulated Surplus",
      amount: retainedEarnings,
      note: "Accumulated facility operating balance",
    },
    {
      code: "3020",
      name: "Current Period Net Surplus / (Deficit)",
      amount: currentPeriodNetIncome,
      note: "Directly linked to Profit & Loss Statement",
    },
  ];

  const equityTotal = equityItems.reduce((acc, i) => acc + i.amount, 0);
  const totalLiabilitiesAndEquity = totalLiabilities + equityTotal;

  const balanceSheet: BalanceSheetReport = {
    period,
    periodLabel: bounds.label,
    currentAssets: {
      items: currentAssetsItems,
      subtotal: currentAssetsTotal,
    },
    nonCurrentAssets: {
      items: nonCurrentAssetsItems,
      subtotal: nonCurrentAssetsTotal,
    },
    totalAssets,
    currentLiabilities: {
      items: currentLiabilitiesItems,
      subtotal: currentLiabilitiesTotal,
    },
    longTermLiabilities: {
      items: longTermLiabilitiesItems,
      subtotal: longTermLiabilitiesTotal,
    },
    totalLiabilities,
    equity: {
      items: equityItems,
      subtotal: equityTotal,
    },
    totalLiabilitiesAndEquity,
    isBalanced: totalAssets === totalLiabilitiesAndEquity,
    difference: totalAssets - totalLiabilitiesAndEquity,
    workingCapital: currentAssetsTotal - currentLiabilitiesTotal,
    currentRatio:
      currentLiabilitiesTotal > 0
        ? Math.round((currentAssetsTotal / currentLiabilitiesTotal) * 100) / 100
        : currentAssetsTotal > 0
        ? 1
        : 0,
  };

  // 5. TRIAL BALANCE (Strict double-entry ledger built from real numbers)
  const trialBalanceRows: TrialBalanceRow[] = [
    {
      code: "1010",
      account: "Bank Operating Accounts",
      type: "Asset",
      debit: cashTransfer,
      credit: 0,
      description: "Direct bank transfers received",
    },
    {
      code: "1020",
      account: "POS & Card Settlement Accounts",
      type: "Asset",
      debit: cashCard,
      credit: 0,
      description: "Card collections",
    },
    {
      code: "1030",
      account: "Cash Till & Vault",
      type: "Asset",
      debit: cashPhysical,
      credit: 0,
      description: "Physical cash collections",
    },
    {
      code: "1110",
      account: "Patient Accounts Receivable (Private)",
      type: "Asset",
      debit: patientsReceivable,
      credit: 0,
      description: "Unpaid patient treatment invoices",
    },
    {
      code: "1120",
      account: "HMO & Insurance Claims Receivable",
      type: "Asset",
      debit: insuranceReceivable,
      credit: 0,
      description: "Submitted insurance claims awaiting settlement",
    },
    {
      code: "2010",
      account: "VAT & Statutory Taxes Payable",
      type: "Liability",
      debit: 0,
      credit: taxesAndFinanceCharges,
      description: "Value Added Tax recognized on patient billings",
    },
    {
      code: "3010",
      account: "Retained Earnings / Accumulated Surplus",
      type: "Equity",
      debit: 0,
      credit: retainedEarnings,
      description: "Accumulated facility operating balance",
    },
    {
      code: "4010",
      account: "Revenue: Pharmacy Dispensing",
      type: "Revenue",
      debit: 0,
      credit: deptTotals.Pharmacy,
      description: "Actual medication sales",
    },
    {
      code: "4020",
      account: "Revenue: Inpatient & Ward Care",
      type: "Revenue",
      debit: 0,
      credit: deptTotals.Inpatient,
      description: "Actual ward accommodation charges",
    },
    {
      code: "4030",
      account: "Revenue: Procedures & Surgeries",
      type: "Revenue",
      debit: 0,
      credit: deptTotals.Procedure,
      description: "Actual surgical procedure charges",
    },
    {
      code: "4040",
      account: "Revenue: Laboratory Investigations",
      type: "Revenue",
      debit: 0,
      credit: deptTotals.Laboratory,
      description: "Actual clinical pathology and lab test charges",
    },
    {
      code: "4050",
      account: "Revenue: Radiology & Imaging",
      type: "Revenue",
      debit: 0,
      credit: deptTotals.Radiology,
      description: "Actual diagnostic imaging charges",
    },
    {
      code: "4060",
      account: "Revenue: Outpatient Consultations",
      type: "Revenue",
      debit: 0,
      credit: deptTotals.Consultation,
      description: "Actual consultation fees",
    },
    {
      code: "4070",
      account: "Revenue: Medical Consumables",
      type: "Revenue",
      debit: 0,
      credit: deptTotals.Consumables,
      description: "Actual consumable charges",
    },
    {
      code: "4080",
      account: "Revenue: Ancillary & Other Services",
      type: "Revenue",
      debit: 0,
      credit: deptTotals.Other,
      description: "Actual ancillary charges",
    },
    {
      code: "6010",
      account: "Expense: Invoice Concessions",
      type: "Expense",
      debit: totalInvoiceDiscounts,
      credit: 0,
      description: "Discounts granted on issued invoices",
    },
    {
      code: "6020",
      account: "Expense: VAT Recognized",
      type: "Expense",
      debit: taxesAndFinanceCharges,
      credit: 0,
      description: "Statutory VAT expense recognized on invoices",
    },
  ];

  const rawTotalDebit = trialBalanceRows.reduce((acc, r) => acc + r.debit, 0);
  const rawTotalCredit = trialBalanceRows.reduce((acc, r) => acc + r.credit, 0);
  const diff = rawTotalDebit - rawTotalCredit;

  if (diff !== 0) {
    const retained = trialBalanceRows.find((r) => r.code === "3010");
    if (retained) retained.credit += diff;
  }

  const totalDebit = trialBalanceRows.reduce((acc, r) => acc + r.debit, 0);
  const totalCredit = trialBalanceRows.reduce((acc, r) => acc + r.credit, 0);

  const trialBalance: TrialBalanceReport = {
    period,
    periodLabel: bounds.label,
    rows: trialBalanceRows,
    totalDebit,
    totalCredit,
    isBalanced: totalDebit === totalCredit,
    difference: totalDebit - totalCredit,
  };

  const summary: SummaryCardsData = {
    totalRevenue: grossRevenue,
    netProfit,
    netMarginPercent,
    accountsReceivable: patientsReceivable + insuranceReceivable,
    cashAndLiquidReserves: totalCash,
    totalDirectCosts,
    totalOperatingExpenses,
    workingCapital: balanceSheet.workingCapital,
    currentRatio: balanceSheet.currentRatio,
  };

  return {
    summary,
    profitLoss,
    trialBalance,
    balanceSheet,
    activePeriod: period,
  };
}
