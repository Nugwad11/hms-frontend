"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { buttonClasses } from "@/components/ui/button";
import { ApiError } from "@/lib/api-problem";
import { apiFetch } from "@/lib/api";
import type { PharmacyDrug } from "@/lib/pharmacy";

const fieldClass =
  "block min-h-9 w-full rounded-md border border-line-input bg-canvas px-3 py-2 text-sm text-ink";

interface ReceiptRow {
  rowNumber: number;
  drugId: string;
  batchNo: string;
  expiry: string;
  quantity: number;
  unitPrice: number;
  supplier: string | null;
  notes: string | null;
  error: string | null;
}

export function PharmacyStockActions({
  drugs,
  canManageStock,
}: {
  drugs: PharmacyDrug[];
  canManageStock: boolean;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"manual" | "upload">("manual");
  const [rows, setRows] = useState<ReceiptRow[]>([]);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [selectedDrugId, setSelectedDrugId] = useState(drugs[0]?.id ?? "");
  const [unitPrice, setUnitPrice] = useState(String(drugs[0]?.unitPrice ?? 0));

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  if (!canManageStock) return null;

  function resetUpload() {
    setRows([]);
    setFileName("");
    setError("");
    if (fileRef.current) fileRef.current.value = "";
  }

  async function submitRows(receipts: Array<Omit<ReceiptRow, "rowNumber" | "error">>) {
    setError("");
    setBusy(true);
    try {
      const result = await apiFetch<{ received: Array<{ batchNo: string; quantity: number }> }>(
        "/drugs/batches/receipts",
        { method: "POST", body: { rows: receipts } },
      );
      const count = result.received.length;
      setNotice(`${count} stock ${count === 1 ? "receipt was" : "receipts were"} recorded.`);
      setOpen(false);
      resetUpload();
      router.refresh();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  function receiveManually(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    void submitRows([{
      drugId: String(values.get("drugId")),
      batchNo: String(values.get("batchNo")).trim(),
      expiry: String(values.get("expiry")),
      quantity: Number(values.get("quantity")),
      unitPrice: Number(values.get("unitPrice")),
      supplier: String(values.get("supplier") || "").trim() || null,
      notes: String(values.get("notes") || "").trim() || null,
    }]);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    setError("");
    setRows([]);
    setFileName(file.name);
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setError("Choose a .csv file. Spreadsheet files should be exported as CSV first.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = parseReceiptCsv(String(reader.result ?? ""), drugs);
        setRows(parsed);
        if (parsed.length === 0) setError("The CSV has a header but no stock receipt rows.");
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "The CSV could not be read.");
      }
    };
    reader.onerror = () => setError("Could not read the selected file.");
    reader.readAsText(file);
  }

  function uploadCsv() {
    if (rows.length === 0) {
      setError("Select a CSV file and review its preview before uploading.");
      return;
    }
    if (rows.some((row) => row.error !== null)) {
      setError("Fix the invalid rows in the CSV, then select the corrected file.");
      return;
    }
    void submitRows(rows.map((row) => ({
      drugId: row.drugId,
      batchNo: row.batchNo,
      expiry: row.expiry,
      quantity: row.quantity,
      unitPrice: row.unitPrice,
      supplier: row.supplier,
      notes: row.notes,
    })));
  }

  const validRows = rows.filter((row) => row.error === null).length;

  return (
    <div className="space-y-3">
      {notice && (
        <p role="status" aria-live="polite" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-900">
          {notice}
        </p>
      )}
      <button
        type="button"
        onClick={() => {
          setNotice("");
          setError("");
          setOpen(true);
        }}
        className={buttonClasses("primary", "sm")}
      >
        Receive stock
      </button>
      <dialog
        ref={dialogRef}
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === dialogRef.current && !busy) setOpen(false);
        }}
        aria-labelledby="pharmacy-stock-dialog-title"
        className="fixed inset-0 m-auto max-h-[92dvh] w-[calc(100%-2rem)] max-w-4xl overflow-hidden rounded-2xl bg-canvas p-0 shadow-2xl backdrop:bg-ink/40 open:flex open:flex-col"
      >
        {open && (
          <>
            <div className="flex items-start justify-between border-b border-line px-6 py-4">
              <div>
                <h2 id="pharmacy-stock-dialog-title" className="text-lg font-semibold text-ink">
                  Receive pharmacy stock
                </h2>
                <p className="mt-1 text-sm text-ink-faint">
                  Record drug, batch, expiry and quantity. Receipts update stock and the stock ledger together.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                disabled={busy}
                aria-label="Close"
                className="rounded-lg p-1.5 text-ink-faint hover:bg-canvas-alt hover:text-ink disabled:opacity-50"
              >
                <span aria-hidden="true">×</span>
              </button>
            </div>

            <div className="flex gap-2 border-b border-line px-6 pt-3">
              <button
                type="button"
                onClick={() => { setMode("manual"); setError(""); }}
                aria-pressed={mode === "manual"}
                className={mode === "manual" ? tabActiveClass : tabClass}
              >
                Manual receipt
              </button>
              <button
                type="button"
                onClick={() => { setMode("upload"); setError(""); }}
                aria-pressed={mode === "upload"}
                className={mode === "upload" ? tabActiveClass : tabClass}
              >
                CSV upload
              </button>
            </div>

            {error && (
              <p role="alert" className="mx-6 mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900">
                {error}
              </p>
            )}

            {mode === "manual" ? (
              drugs.length === 0 ? (
                <p className="p-6 text-sm text-ink-soft">There are no active drugs in the catalogue to receive.</p>
              ) : (
                <form onSubmit={receiveManually} className="min-h-0 overflow-y-auto">
                  <div className="grid gap-4 px-6 py-5 sm:grid-cols-2">
                    <label className="space-y-1 text-xs font-medium text-ink-soft sm:col-span-2">
                      Drug
                      <select
                        name="drugId"
                        value={selectedDrugId}
                        required
                        className={fieldClass}
                        onChange={(event) => {
                          const drugId = event.currentTarget.value;
                          setSelectedDrugId(drugId);
                          setUnitPrice(String(drugs.find((drug) => drug.id === drugId)?.unitPrice ?? 0));
                        }}
                      >
                        {drugs.map((drug) => (
                          <option key={drug.id} value={drug.id}>
                            {drug.generic} · {drug.brand} · {drug.strength} · {drug.id}
                          </option>
                        ))}
                      </select>
                    </label>
                    <InputField label="Batch number" name="batchNo" required maxLength={80} />
                    <InputField label="Expiry date" name="expiry" type="date" required />
                    <InputField label="Quantity received" name="quantity" type="number" min="1" step="1" required />
                    <InputField
                      label="Unit cost (₦)"
                      name="unitPrice"
                      type="number"
                      min="0"
                      step="0.01"
                      value={unitPrice}
                      onChange={(event) => setUnitPrice(event.currentTarget.value)}
                      required
                    />
                    <InputField label="Supplier (optional)" name="supplier" maxLength={160} />
                    <InputField label="Notes (optional)" name="notes" maxLength={500} />
                  </div>
                  <DialogFooter busy={busy} onCancel={() => setOpen(false)} submitLabel="Record receipt" />
                </form>
              )
            ) : (
              <div className="min-h-0 space-y-4 overflow-y-auto px-6 py-5">
                <div className="rounded-lg border border-line bg-canvas-alt/50 p-4 text-sm text-ink-soft">
                  <p className="font-medium text-ink">CSV columns</p>
                  <p className="mt-1">
                    <code>drugId,batchNo,expiry,quantity,unitPrice,supplier,notes</code>
                  </p>
                  <p className="mt-1">
                    Use the drug ID shown in the manual receipt selector. Expiry must be YYYY-MM-DD.
                    Up to 100 rows are accepted; a repeated drug and batch in one file is rejected.
                  </p>
                  <button
                    type="button"
                    onClick={downloadTemplate}
                    className="mt-2 text-sm font-semibold text-brand-700 underline underline-offset-2"
                  >
                    Download CSV template
                  </button>
                </div>

                <label className="block space-y-1 text-xs font-medium text-ink-soft">
                  Select CSV file
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleFileChange}
                    className="block w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-sm text-ink"
                  />
                </label>
                {fileName && <p className="text-xs text-ink-faint">Selected: {fileName}</p>}

                {rows.length > 0 && (
                  <div className="overflow-x-auto rounded-xl border border-line">
                    <table className="w-full min-w-[48rem] border-collapse text-left text-xs">
                      <thead>
                        <tr>
                          <th className={thClass}>Row</th>
                          <th className={thClass}>Drug</th>
                          <th className={thClass}>Batch</th>
                          <th className={thClass}>Expiry</th>
                          <th className={thClass}>Qty</th>
                          <th className={thClass}>Validation</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.slice(0, 50).map((row) => {
                          const drug = drugs.find((candidate) => candidate.id === row.drugId);
                          return (
                            <tr key={row.rowNumber}>
                              <td className={tdClass}>{row.rowNumber}</td>
                              <td className={tdClass}>{drug ? `${drug.generic} · ${drug.brand}` : row.drugId || "—"}</td>
                              <td className={tdClass}>{row.batchNo || "—"}</td>
                              <td className={tdClass}>{row.expiry || "—"}</td>
                              <td className={tdClass}>{row.quantity || "—"}</td>
                              <td className={`${tdClass} ${row.error ? "text-red-700" : "text-green-800"}`}>{row.error ?? "Ready"}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    {rows.length > 50 && (
                      <p className="border-t border-line px-4 py-2 text-xs text-ink-faint">
                        Showing the first 50 of {rows.length} rows.
                      </p>
                    )}
                  </div>
                )}
                {rows.length > 0 && (
                  <p className="text-sm text-ink-soft">
                    {validRows} of {rows.length} rows are valid. Upload is enabled only when every row is valid.
                  </p>
                )}
                <DialogFooter
                  busy={busy}
                  onCancel={() => setOpen(false)}
                  submitLabel={busy ? "Uploading…" : "Upload receipts"}
                  onSubmit={uploadCsv}
                  disableSubmit={rows.length === 0 || rows.some((row) => row.error !== null)}
                />
              </div>
            )}
          </>
        )}
      </dialog>
    </div>
  );
}

function InputField({
  label,
  name,
  ...props
}: {
  label: string;
  name: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="space-y-1 text-xs font-medium text-ink-soft">
      {label}
      <input name={name} className={fieldClass} {...props} />
    </label>
  );
}

function DialogFooter({
  busy,
  onCancel,
  submitLabel,
  onSubmit,
  disableSubmit = false,
}: {
  busy: boolean;
  onCancel: () => void;
  submitLabel: string;
  onSubmit?: () => void;
  disableSubmit?: boolean;
}) {
  return (
    <div className="flex justify-end gap-2 border-t border-line px-6 py-4">
      <button type="button" onClick={onCancel} disabled={busy} className={buttonClasses("secondary", "sm")}>
        Cancel
      </button>
      <button
        type={onSubmit ? "button" : "submit"}
        onClick={onSubmit}
        disabled={busy || disableSubmit}
        className={buttonClasses("primary", "sm")}
      >
        {busy ? "Saving…" : submitLabel}
      </button>
    </div>
  );
}

function parseReceiptCsv(text: string, drugs: PharmacyDrug[]): ReceiptRow[] {
  const records = parseCsvRecords(text.replace(/^\uFEFF/, ""));
  const header = records.shift();
  if (!header) throw new Error("The CSV file is empty.");

  const headers = header.map((value) => value.trim().toLowerCase().replace(/[^a-z0-9]/g, ""));
  const requiredHeaders = ["drugid", "batchno", "expiry", "quantity", "unitprice"];
  const indexes = new Map(headers.map((value, index) => [value, index]));
  const missing = requiredHeaders.filter((name) => !indexes.has(name));
  if (missing.length > 0) {
    throw new Error(`Missing required CSV columns: ${missing.join(", ")}.`);
  }

  if (records.length > 100) throw new Error("A CSV upload cannot contain more than 100 rows.");
  const knownDrugs = new Set(drugs.map((drug) => drug.id));
  const seenBatches = new Set<string>();

  return records
    .map((cells, index) => ({ cells, rowNumber: index + 2 }))
    .filter(({ cells }) => cells.some((cell) => cell.trim() !== ""))
    .map(({ cells, rowNumber }) => {
      const value = (name: string) => cells[indexes.get(name) ?? -1]?.trim() ?? "";
      const drugId = value("drugid");
      const batchNo = value("batchno");
      const expiry = value("expiry");
      const quantityText = value("quantity");
      const priceText = value("unitprice");
      const quantity = Number(quantityText);
      const unitPrice = Number(priceText);
      const errors: string[] = [];
      if (!knownDrugs.has(drugId)) errors.push("Unknown active drug ID");
      if (!batchNo || batchNo.length > 80) errors.push("Batch number is required (max 80)");
      const expiryDate = new Date(`${expiry}T00:00:00.000Z`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(expiry) || Number.isNaN(expiryDate.getTime()) || expiryDate.toISOString().slice(0, 10) !== expiry) {
        errors.push("Expiry must be YYYY-MM-DD");
      }
      if (!Number.isInteger(quantity) || quantity <= 0) errors.push("Quantity must be a positive whole number");
      if (priceText === "" || !Number.isFinite(unitPrice) || unitPrice < 0) errors.push("Unit price must be zero or greater");
      const batchKey = `${drugId}:${batchNo.toLocaleLowerCase()}`;
      if (seenBatches.has(batchKey)) errors.push("Duplicate drug and batch in this file");
      seenBatches.add(batchKey);

      return {
        rowNumber,
        drugId,
        batchNo,
        expiry,
        quantity,
        unitPrice,
        supplier: value("supplier") || null,
        notes: value("notes") || null,
        error: errors.length > 0 ? errors.join("; ") : null,
      };
    });
}

function parseCsvRecords(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (char === '"') {
      if (quoted && text[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === "," && !quoted) {
      row.push(cell);
      cell = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && text[index + 1] === "\n") index += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  if (quoted) throw new Error("The CSV contains an unmatched quote.");
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

function downloadTemplate() {
  const csv = "drugId,batchNo,expiry,quantity,unitPrice,supplier,notes\r\n";
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "pharmacy-stock-receipts-template.csv";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function errorMessage(error: unknown): string {
  return error instanceof ApiError
    ? `${error.message}${error.requestId ? ` (request ${error.requestId})` : ""}`
    : error instanceof Error
      ? error.message
      : "The request failed. Please try again.";
}

const thClass = "border-b border-line bg-canvas-alt/50 px-3 py-2 font-semibold text-ink-faint";
const tdClass = "border-t border-line px-3 py-2 align-top";
const tabClass = "border-b-2 border-transparent px-2 py-2 text-sm font-medium text-ink-faint";
const tabActiveClass = "border-b-2 border-brand-600 px-2 py-2 text-sm font-semibold text-ink";
