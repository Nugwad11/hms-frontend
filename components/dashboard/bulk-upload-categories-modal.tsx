"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { ApiError } from "@/lib/api-problem";
import { Check, Download, FileSpreadsheet, Upload } from "@/components/ui/icons";

interface ParsedCategoryRow {
  index: number;
  name: string;
  key?: string;
  description?: string;
  active: boolean;
  sortOrder?: number;
  isValid: boolean;
  errors: string[];
}

interface BulkCategoryUploadResult {
  total: number;
  createdCount: number;
  failedCount: number;
  results: Array<{
    index: number;
    name: string;
    key?: string | null;
    success: boolean;
    categoryId?: string;
    error?: string;
  }>;
}

function splitCsvRow(row: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < row.length; i++) {
    const char = row[i];
    if (char === '"' || char === "'") {
      inQuotes = !inQuotes;
    } else if (char === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

function parseCategoriesCsv(text: string): ParsedCategoryRow[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) return [];

  // Parse header
  const headerLine = lines[0];
  const headers = splitCsvRow(headerLine).map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ""));

  const colMap: Record<string, number> = {};
  headers.forEach((h, idx) => {
    if (h.includes("categoryname") || h === "name" || h === "category") colMap.name = idx;
    else if (h.includes("key") || h.includes("code") || h.includes("slug")) colMap.key = idx;
    else if (h.includes("desc") || h.includes("description")) colMap.description = idx;
    else if (h.includes("active") || h.includes("status")) colMap.active = idx;
    else if (h.includes("order") || h.includes("sort") || h.includes("sortorder")) colMap.sortOrder = idx;
  });

  const parsed: ParsedCategoryRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const rawRow = splitCsvRow(lines[i]);
    if (rawRow.every((val) => val === "")) continue;

    const name = (colMap.name !== undefined ? rawRow[colMap.name] : rawRow[0]) || "";
    const key = (colMap.key !== undefined ? rawRow[colMap.key] : rawRow[1]) || "";
    const description = (colMap.description !== undefined ? rawRow[colMap.description] : rawRow[2]) || "";
    const rawActive = (colMap.active !== undefined ? rawRow[colMap.active] : rawRow[3]) || "";
    const rawSortOrder = (colMap.sortOrder !== undefined ? rawRow[colMap.sortOrder] : rawRow[4]) || "";

    const rowErrors: string[] = [];
    if (!name.trim()) {
      rowErrors.push("Category name required");
    }

    const cleanKey = key.trim();
    if (cleanKey && !/^[a-z][a-z0-9_]*$/.test(cleanKey)) {
      rowErrors.push("Key must be lowercase letters, digits, and underscores");
    }

    const active = rawActive ? !["false", "no", "inactive", "0"].includes(rawActive.toLowerCase().trim()) : true;
    const sortOrder = parseInt(rawSortOrder) || undefined;

    parsed.push({
      index: i,
      name: name.trim(),
      key: cleanKey || undefined,
      description: description.trim() || undefined,
      active,
      sortOrder,
      isValid: rowErrors.length === 0,
      errors: rowErrors,
    });
  }

  return parsed;
}

export function downloadCategoryCsvTemplate() {
  const headers = "Category Name,Key,Description,Active,Sort Order";
  const row1 = "Doctor,doctor,Consultant and resident physicians,true,1";
  const row2 = "Nurse,nurse,Nursing and inpatient care staff,true,2";
  const row3 = "Pharmacist,pharmacist,Dispensary and clinical pharmacy team,true,3";
  const row4 = "Laboratory Technician,lab_technician,Diagnostic and pathology testing staff,true,4";
  const row5 = "Administrative Staff,admin_staff,Front desk and records management,true,5";

  const csvContent = [headers, row1, row2, row3, row4, row5].join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "user_categories_bulk_upload_template.csv";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function BulkUploadCategoriesModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fileName, setFileName] = useState<string | null>(null);
  const [rows, setRows] = useState<ParsedCategoryRow[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadResult, setUploadResult] = useState<BulkCategoryUploadResult | null>(null);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open) {
      if (!el.open) el.showModal();
    } else {
      if (el.open) el.close();
      setFileName(null);
      setRows([]);
      setError(null);
      setUploadResult(null);
    }
  }, [open]);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    const handleCancel = (e: Event) => {
      e.preventDefault();
      onClose();
    };
    el.addEventListener("cancel", handleCancel);
    return () => el.removeEventListener("cancel", handleCancel);
  }, [onClose]);

  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === dialogRef.current) {
      onClose();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith(".csv")) {
      setError("Please select a valid .csv file.");
      return;
    }

    setFileName(file.name);
    setError(null);
    setUploadResult(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (!text) {
        setError("File appears to be empty.");
        return;
      }
      const parsed = parseCategoriesCsv(text);
      if (parsed.length === 0) {
        setError("No category records found in the CSV. Ensure the first line contains headers.");
      } else {
        setRows(parsed);
      }
    };
    reader.onerror = () => {
      setError("Failed to read the file. Please try again.");
    };
    reader.readAsText(file);
  };

  const handleUpload = async () => {
    const validRows = rows.filter((r) => r.isValid);
    if (validRows.length === 0) {
      setError("There are no valid rows to upload. Please fix any errors in your file.");
      return;
    }

    setSubmitting(true);
    setError(null);

    const payload = {
      categories: validRows.map((r) => ({
        name: r.name,
        key: r.key,
        description: r.description,
        active: r.active,
        sortOrder: r.sortOrder,
      })),
    };

    try {
      const res = await apiFetch<BulkCategoryUploadResult>("/admin/user-categories/bulk", {
        method: "POST",
        body: payload,
      });

      setUploadResult(res);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to upload user categories. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const validCount = rows.filter((r) => r.isValid).length;
  const invalidCount = rows.filter((r) => !r.isValid).length;

  return (
    <dialog
      ref={dialogRef}
      onClick={handleBackdropClick}
      aria-labelledby="bulk-upload-categories-title"
      className="m-auto max-h-[92dvh] w-full max-w-4xl overflow-hidden rounded-2xl bg-canvas shadow-2xl backdrop:bg-ink/40 backdrop:backdrop-blur-[2px] open:flex open:flex-col"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-line px-6 py-4">
        <div>
          <h2 id="bulk-upload-categories-title" className="text-base font-semibold text-ink">
            Bulk Upload User Categories
          </h2>
          <p className="text-xs text-ink-soft">
            Add multiple staff categories using a CSV spreadsheet.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 text-ink-soft hover:bg-canvas-alt hover:text-ink"
        >
          <span className="sr-only">Close</span>
          <svg className="size-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            {error}
          </div>
        )}

        {/* Upload Result View */}
        {uploadResult ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-line bg-canvas-alt/50 p-4">
              <h3 className="font-medium text-ink">Upload Completed</h3>
              <div className="mt-2 flex gap-4 text-sm">
                <div className="flex items-center gap-1.5 text-emerald-600 font-medium">
                  <Check className="size-4" />
                  <span>{uploadResult.createdCount} categories created</span>
                </div>
                {uploadResult.failedCount > 0 && (
                  <div className="text-rose-600 font-medium">
                    {uploadResult.failedCount} categories failed
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-line overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-canvas-alt border-b border-line text-ink-soft">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">Row</th>
                    <th className="py-2.5 px-4 font-medium">Name</th>
                    <th className="py-2.5 px-4 font-medium">Key</th>
                    <th className="py-2.5 px-4 font-medium">Status</th>
                    <th className="py-2.5 px-4 font-medium">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {uploadResult.results.map((res, i) => (
                    <tr key={i} className={res.success ? "bg-canvas" : "bg-rose-50/50"}>
                      <td className="py-2 px-4 text-ink-soft">{res.index + 1}</td>
                      <td className="py-2 px-4 font-medium text-ink">{res.name}</td>
                      <td className="py-2 px-4 font-mono text-ink-soft">{res.key || "—"}</td>
                      <td className="py-2 px-4">
                        {res.success ? (
                          <span className="inline-flex items-center gap-1 text-emerald-600 font-medium">
                            <Check className="size-3.5" /> Created
                          </span>
                        ) : (
                          <span className="text-rose-600 font-medium">Failed</span>
                        )}
                      </td>
                      <td className="py-2 px-4 text-ink-soft">
                        {res.error || "Successfully created"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <>
            {/* Template & Picker */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-line p-4 space-y-3 bg-canvas-alt/30">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="size-5 text-brand-600" />
                  <h3 className="text-sm font-medium text-ink">1. Download Template</h3>
                </div>
                <p className="text-xs text-ink-soft leading-relaxed">
                  Use our standardized CSV format. Keep columns for <code>Category Name</code>, <code>Key</code> (optional), <code>Description</code>, <code>Active</code>, and <code>Sort Order</code>.
                </p>
                <button
                  type="button"
                  onClick={downloadCategoryCsvTemplate}
                  className="inline-flex items-center gap-2 text-xs font-medium text-brand-600 hover:text-brand-800"
                >
                  <Download className="size-4" />
                  Download sample CSV template
                </button>
              </div>

              <div className="rounded-xl border border-line p-4 space-y-3 bg-canvas-alt/30 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <Upload className="size-5 text-brand-600" />
                    <h3 className="text-sm font-medium text-ink">2. Choose CSV File</h3>
                  </div>
                  <p className="text-xs text-ink-soft leading-relaxed mt-1">
                    Select the completed spreadsheet from your computer to inspect before creating.
                  </p>
                </div>
                <div>
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept=".csv"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex h-8 items-center gap-2 rounded-lg border border-line bg-canvas px-3 text-xs font-medium text-ink shadow-sm hover:bg-canvas-alt"
                  >
                    <Upload className="size-3.5 text-ink-soft" />
                    {fileName ? "Choose different file" : "Browse CSV file"}
                  </button>
                  {fileName && (
                    <span className="ml-3 text-xs text-ink-soft truncate inline-block max-w-[12rem] align-middle">
                      {fileName}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Preview table */}
            {rows.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
                    Data Preview ({rows.length} rows detected)
                  </h3>
                  <div className="flex gap-3 text-xs">
                    <span className="text-emerald-600 font-medium">{validCount} valid</span>
                    {invalidCount > 0 && (
                      <span className="text-rose-600 font-medium">{invalidCount} invalid</span>
                    )}
                  </div>
                </div>

                <div className="max-h-60 overflow-y-auto rounded-xl border border-line">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-canvas-alt border-b border-line text-ink-soft sticky top-0">
                      <tr>
                        <th className="py-2.5 px-4 font-medium">#</th>
                        <th className="py-2.5 px-4 font-medium">Category Name</th>
                        <th className="py-2.5 px-4 font-medium">Key</th>
                        <th className="py-2.5 px-4 font-medium">Description</th>
                        <th className="py-2.5 px-4 font-medium">Status</th>
                        <th className="py-2.5 px-4 font-medium">Validation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {rows.map((row) => (
                        <tr key={row.index} className={row.isValid ? "bg-canvas" : "bg-rose-50/40"}>
                          <td className="py-2 px-4 text-ink-soft">{row.index}</td>
                          <td className="py-2 px-4 font-medium text-ink">{row.name || "—"}</td>
                          <td className="py-2 px-4 font-mono text-ink-soft">{row.key || "—"}</td>
                          <td className="py-2 px-4 text-ink-soft truncate max-w-xs">{row.description || "—"}</td>
                          <td className="py-2 px-4">
                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 text-[0.6875rem] font-medium ${
                                row.active ? "bg-emerald-50 text-emerald-700" : "bg-neutral-100 text-neutral-600"
                              }`}
                            >
                              {row.active ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td className="py-2 px-4">
                            {row.isValid ? (
                              <span className="inline-flex items-center gap-1 text-emerald-600 font-medium">
                                <Check className="size-3.5" /> Ready
                              </span>
                            ) : (
                              <span className="text-rose-600 font-medium">
                                {row.errors.join(", ")}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-end gap-3 border-t border-line bg-canvas-alt/30 px-6 py-3">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-9 items-center justify-center rounded-full border border-line-input bg-canvas px-4 text-sm font-medium text-ink hover:bg-canvas-alt"
        >
          {uploadResult ? "Close" : "Cancel"}
        </button>

        {!uploadResult && (
          <button
            type="button"
            disabled={submitting || validCount === 0}
            onClick={handleUpload}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-full bg-ink px-4 text-sm font-medium text-canvas hover:bg-brand-800 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? "Creating categories..." : `Create ${validCount} categories`}
          </button>
        )}
      </div>
    </dialog>
  );
}

export function BulkUploadCategoriesButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-9 items-center justify-center gap-2 rounded-full border border-line-input bg-canvas px-4 text-sm font-medium text-ink hover:bg-canvas-alt"
      >
        <Upload className="size-4 text-ink-soft" />
        Bulk upload
      </button>

      <BulkUploadCategoriesModal
        open={open}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
