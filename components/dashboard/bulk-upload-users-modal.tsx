"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { ApiError } from "@/lib/api-problem";
import { buttonClasses } from "@/components/ui/button";
import { Download, Upload, Check, FileSpreadsheet } from "@/components/ui/icons";
import type { DepartmentRecord } from "@/lib/departments";

interface RoleOption {
  id: string;
  key: string;
  name: string;
}

interface CategoryOption {
  id: string;
  key: string;
  name: string;
}

interface ParsedUserRow {
  index: number;
  firstName: string;
  lastName: string;
  email: string;
  departmentName: string;
  roleName: string;
  categoryName?: string;
  title?: string;
  speciality?: string;
  staffNumber?: string;
  isValid: boolean;
  errors: string[];
}

interface BulkUploadResult {
  total: number;
  registeredCount: number;
  failedCount: number;
  results: Array<{
    index: number;
    email: string;
    name: string;
    success: boolean;
    userId?: string;
    staffNumber?: string | null;
    error?: string;
  }>;
}

function parseCsv(text: string): ParsedUserRow[] {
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
    if (h.includes("firstname") || h === "first") colMap.firstName = idx;
    else if (h.includes("lastname") || h === "last") colMap.lastName = idx;
    else if (h.includes("email")) colMap.email = idx;
    else if (h.includes("dept") || h.includes("department")) colMap.department = idx;
    else if (h.includes("role")) colMap.role = idx;
    else if (h.includes("cat") || h.includes("category")) colMap.category = idx;
    else if (h.includes("title")) colMap.title = idx;
    else if (h.includes("spec") || h.includes("speciality") || h.includes("specialty")) colMap.speciality = idx;
    else if (h.includes("staff") || h.includes("staffid") || h.includes("staffnum") || h.includes("staffnumber")) colMap.staffNumber = idx;
  });

  const parsed: ParsedUserRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const rawRow = splitCsvRow(lines[i]);
    if (rawRow.every((val) => val === "")) continue;

    const firstName = (colMap.firstName !== undefined ? rawRow[colMap.firstName] : rawRow[0]) || "";
    const lastName = (colMap.lastName !== undefined ? rawRow[colMap.lastName] : rawRow[1]) || "";
    const email = (colMap.email !== undefined ? rawRow[colMap.email] : rawRow[2]) || "";
    const departmentName = (colMap.department !== undefined ? rawRow[colMap.department] : rawRow[3]) || "";
    const roleName = (colMap.role !== undefined ? rawRow[colMap.role] : rawRow[4]) || "";
    const categoryName = colMap.category !== undefined ? rawRow[colMap.category] : rawRow[5] || "";
    const title = colMap.title !== undefined ? rawRow[colMap.title] : rawRow[6] || "";
    const speciality = colMap.speciality !== undefined ? rawRow[colMap.speciality] : rawRow[7] || "";
    const staffNumber = colMap.staffNumber !== undefined ? rawRow[colMap.staffNumber] : rawRow[8] || "";

    const rowErrors: string[] = [];
    if (!firstName.trim()) rowErrors.push("First name required");
    if (!lastName.trim()) rowErrors.push("Last name required");
    if (!email.trim() || !email.includes("@")) rowErrors.push("Valid email required");
    if (!departmentName.trim()) rowErrors.push("Department required");
    if (!roleName.trim()) rowErrors.push("Role required");

    parsed.push({
      index: i,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim().toLowerCase(),
      departmentName: departmentName.trim(),
      roleName: roleName.trim(),
      categoryName: categoryName.trim() || undefined,
      title: title.trim() || undefined,
      speciality: speciality.trim() || undefined,
      staffNumber: staffNumber.trim() || undefined,
      isValid: rowErrors.length === 0,
      errors: rowErrors,
    });
  }

  return parsed;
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

export function downloadStaffCsvTemplate(
  departments?: DepartmentRecord[],
  roles?: RoleOption[],
  categories?: CategoryOption[],
) {
  const sampleDept = departments?.find((d) => d.active)?.name || "Emergency";
  const sampleRole = roles?.[0]?.name || "Doctor";
  const sampleCat = categories?.[0]?.name || "Clinical";

  const headers = "First Name,Last Name,Email,Department,Role,Category,Title,Speciality,Staff Number";
  const row1 = `Amina,Bello,amina.bello@example.com,${sampleDept},${sampleRole},${sampleCat},Dr.,Cardiology,`;
  const row2 = `Chidi,Okonkwo,chidi.o@example.com,${sampleDept},${roles?.[1]?.name || "Pharmacist"},,Pharm.,Clinical Pharmacy,`;
  const row3 = `Fatima,Aliyu,fatima.a@example.com,${departments?.[1]?.name || sampleDept},${roles?.[2]?.name || "Nurse"},${sampleCat},RN,Pediatrics,STF-9901`;

  const csvContent = [headers, row1, row2, row3].join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "staff_bulk_upload_template.csv";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function BulkUploadUsersModal({
  open,
  onClose,
  departments,
  roles,
  categories,
}: {
  open: boolean;
  onClose: () => void;
  departments?: DepartmentRecord[];
  roles?: RoleOption[];
  categories?: CategoryOption[];
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fileName, setFileName] = useState<string | null>(null);
  const [rows, setRows] = useState<ParsedUserRow[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadResult, setUploadResult] = useState<BulkUploadResult | null>(null);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open) {
      if (!el.open) el.showModal();
    } else {
      if (el.open) el.close();
      // Reset state when closing
      setFileName(null);
      setRows([]);
      setError(null);
      setUploadResult(null);
    }
  }, [open]);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    const handler = () => onClose();
    el.addEventListener("cancel", handler);
    return () => el.removeEventListener("cancel", handler);
  }, [onClose]);

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent<HTMLDialogElement>) => {
      if (e.target === dialogRef.current) onClose();
    },
    [onClose],
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setError(null);
    setUploadResult(null);

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = String(evt.target?.result ?? "");
      const parsed = parseCsv(text);
      if (parsed.length === 0) {
        setError("The selected file is empty or does not contain valid data rows.");
        setRows([]);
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
      users: validRows.map((r) => ({
        firstName: r.firstName,
        lastName: r.lastName,
        email: r.email,
        departmentName: r.departmentName,
        roleNames: [r.roleName],
        categoryName: r.categoryName,
        title: r.title,
        speciality: r.speciality,
        staffNumber: r.staffNumber,
      })),
    };

    try {
      const res = await apiFetch<BulkUploadResult>("/admin/users/bulk", {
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
        setError("Failed to upload staff. Please check the network and try again.");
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
      aria-labelledby="bulk-upload-modal-title"
      className="m-auto max-h-[92dvh] w-full max-w-4xl overflow-hidden rounded-2xl bg-canvas shadow-2xl backdrop:bg-ink/40 backdrop:backdrop-blur-[2px] open:flex open:flex-col"
    >
      {/* Header */}
      <div className="flex shrink-0 items-start justify-between border-b border-line px-6 py-5">
        <div>
          <h2 id="bulk-upload-modal-title" className="text-lg font-semibold text-ink">
            Bulk register staff
          </h2>
          <p className="mt-0.5 text-xs text-ink-soft">
            Upload multiple clinicians and staff via CSV. Staff IDs will be auto-allocated, and registration emails sent.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="rounded-full p-1.5 text-ink-faint hover:bg-canvas-alt hover:text-ink"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" className="size-5">
            <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
          </svg>
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
        {uploadResult ? (
          /* Results view */
          <div className="space-y-6">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-5">
              <div className="flex items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-800">
                  <Check className="size-6" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-emerald-950">
                    Bulk registration completed
                  </h3>
                  <p className="text-xs text-emerald-800">
                    {uploadResult.registeredCount} staff members were registered successfully. Activation emails have been dispatched.
                    {uploadResult.failedCount > 0 && ` (${uploadResult.failedCount} rows failed)`}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-line bg-canvas">
              <div className="border-b border-line px-4 py-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
                  Registration Breakdown
                </h4>
              </div>
              <div className="max-h-72 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-canvas-alt text-ink-soft sticky top-0">
                    <tr>
                      <th className="px-4 py-2 font-medium">Name & Email</th>
                      <th className="px-4 py-2 font-medium">Allocated Staff ID</th>
                      <th className="px-4 py-2 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {uploadResult.results.map((res, idx) => (
                      <tr key={idx} className={res.success ? "hover:bg-canvas-alt/40" : "bg-danger-50/30"}>
                        <td className="px-4 py-2.5">
                          <span className="font-medium text-ink">{res.name || "—"}</span>
                          <span className="block text-[0.6875rem] text-ink-soft">{res.email}</span>
                        </td>
                        <td className="px-4 py-2.5 font-mono text-ink">
                          {res.staffNumber ? `#${res.staffNumber}` : "—"}
                        </td>
                        <td className="px-4 py-2.5">
                          {res.success ? (
                            <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[0.6875rem] font-medium text-emerald-800">
                              Registered
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-danger-100 px-2 py-0.5 text-[0.6875rem] font-medium text-danger-800">
                              {res.error || "Failed"}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          /* Normal upload view */
          <div className="space-y-6">
            {/* Template Download Card */}
            <div className="flex flex-col gap-3 rounded-xl border border-line bg-canvas-alt/40 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                  <FileSpreadsheet className="size-5" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-ink">Download CSV Template</h4>
                  <p className="text-xs text-ink-soft">
                    Get a pre-formatted template with hospital departments and roles to fill out.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => downloadStaffCsvTemplate(departments, roles, categories)}
                className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-line-input bg-canvas px-3 py-1.5 text-xs font-medium text-ink hover:bg-canvas-alt"
              >
                <Download className="size-4 text-brand-600" />
                Download Format (.csv)
              </button>
            </div>

            {/* Dropzone */}
            <div
              onClick={() => fileInputRef.current?.click()}
              className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-line-input bg-canvas p-8 text-center transition-colors hover:border-brand-500 hover:bg-brand-50/20"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="flex size-12 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                <Upload className="size-6" />
              </div>
              <p className="mt-3 text-sm font-semibold text-ink">
                {fileName ? fileName : "Click to select a CSV file"}
              </p>
              <p className="mt-1 text-xs text-ink-soft">
                Upload a UTF-8 encoded .csv spreadsheet containing staff records.
              </p>
            </div>

            {error && (
              <div className="rounded-lg bg-danger-50 p-3 text-xs text-danger-700">
                {error}
              </div>
            )}

            {/* Preview Table */}
            {rows.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-soft">
                    Preview ({rows.length} rows detected)
                  </h4>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-emerald-700 font-medium">{validCount} valid</span>
                    {invalidCount > 0 && (
                      <span className="text-danger-700 font-medium"> • {invalidCount} errors</span>
                    )}
                  </div>
                </div>

                <div className="max-h-64 overflow-x-auto rounded-xl border border-line">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-canvas-alt text-ink-soft sticky top-0">
                      <tr>
                        <th className="px-3 py-2 font-medium">#</th>
                        <th className="px-3 py-2 font-medium">Name</th>
                        <th className="px-3 py-2 font-medium">Email</th>
                        <th className="px-3 py-2 font-medium">Department</th>
                        <th className="px-3 py-2 font-medium">Role</th>
                        <th className="px-3 py-2 font-medium">Staff ID</th>
                        <th className="px-3 py-2 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {rows.map((row) => (
                        <tr key={row.index} className={row.isValid ? "hover:bg-canvas-alt/40" : "bg-danger-50/40"}>
                          <td className="px-3 py-2 text-ink-faint">{row.index}</td>
                          <td className="px-3 py-2 font-medium text-ink">
                            {row.title ? `${row.title} ` : ""}{row.firstName} {row.lastName}
                          </td>
                          <td className="px-3 py-2 text-ink-soft">{row.email}</td>
                          <td className="px-3 py-2 text-ink-soft">{row.departmentName}</td>
                          <td className="px-3 py-2 text-ink-soft">{row.roleName}</td>
                          <td className="px-3 py-2 font-mono text-ink">
                            {row.staffNumber ? row.staffNumber : (
                              <span className="italic text-ink-faint">(Auto-allocate)</span>
                            )}
                          </td>
                          <td className="px-3 py-2">
                            {row.isValid ? (
                              <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[0.6875rem] font-medium text-emerald-800">
                                Ready
                              </span>
                            ) : (
                              <span className="rounded bg-danger-100 px-1.5 py-0.5 text-[0.6875rem] font-medium text-danger-800">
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
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex shrink-0 items-center justify-end gap-2 border-t border-line px-6 py-4">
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
            {submitting ? "Registering staff..." : `Register ${validCount} staff`}
          </button>
        )}
      </div>
    </dialog>
  );
}

export function BulkUploadUsersButton({
  departments,
  roles,
  categories,
}: {
  departments?: DepartmentRecord[];
  roles?: RoleOption[];
  categories?: CategoryOption[];
}) {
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

      <BulkUploadUsersModal
        open={open}
        onClose={() => setOpen(false)}
        departments={departments}
        roles={roles}
        categories={categories}
      />
    </>
  );
}
