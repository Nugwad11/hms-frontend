"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { buttonClasses } from "@/components/ui/button";
import { createBed, createWard, type BedStatus, type DetailedWard } from "@/lib/wards";
import type { DepartmentOption } from "@/lib/departments";

type ImportKind = "wards" | "beds";
type CsvRow = { rowNumber: number; values: Record<string, string>; errors: string[] };
type ImportResult = { rowNumber: number; key: string; message: string };

const WARD_HEADERS = ["name", "code", "departmentCode", "dailyCharge", "active", "sortOrder"];
const BED_HEADERS = ["wardCode", "label", "dailyCharge", "status", "notes", "active", "sortOrder"];
const BED_STATUSES: BedStatus[] = ["Available", "Cleaning", "Reserved"];

function parseCsv(text: string): { headers: string[]; rows: string[][] } {
  const records: string[][] = [];
  let record: string[] = [];
  let value = "";
  let quoted = false;
  const source = text.replace(/^\uFEFF/, "");

  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    if (quoted) {
      if (char === '"' && source[i + 1] === '"') {
        value += '"';
        i += 1;
      } else if (char === '"') quoted = false;
      else value += char;
    } else if (char === '"') quoted = true;
    else if (char === ",") {
      record.push(value.trim());
      value = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && source[i + 1] === "\n") i += 1;
      record.push(value.trim());
      if (record.some((cell) => cell !== "")) records.push(record);
      record = [];
      value = "";
    } else value += char;
  }
  record.push(value.trim());
  if (record.some((cell) => cell !== "")) records.push(record);

  const headers = (records.shift() ?? []).map((header) => header.trim());
  return { headers, rows: records };
}

function csvValue(value: string): string {
  return `"${value.replaceAll('"', '""')}"`;
}

function downloadTemplate(kind: ImportKind) {
  const headers = kind === "wards" ? WARD_HEADERS : BED_HEADERS;
  const example = kind === "wards"
    ? ["Male Medical Ward", "MMW", "MED", "3500", "true", "10"]
    : ["MMW", "MMW-01", "3500", "Available", "Near nurses station", "true", "1"];
  const blob = new Blob([[headers, example].map((row) => row.map(csvValue).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${kind}-template.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}

function validateRows(kind: ImportKind, headers: string[], records: string[][], wards: DetailedWard[], departments: DepartmentOption[]): CsvRow[] {
  const expected = kind === "wards" ? WARD_HEADERS : BED_HEADERS;
  const normalizedHeaders = headers.map((header) => expected.find((candidate) => candidate.toLowerCase() === header.toLowerCase()) ?? header);
  const headerIndex = new Map(normalizedHeaders.map((header, index) => [header.toLowerCase(), index]));
  const missing = expected.filter((header) => !headerIndex.has(header.toLowerCase()));
  const deptCodes = new Set(departments.map((department) => (department.code ?? "").toUpperCase()).filter(Boolean));
  const wardCodes = new Set(wards.map((ward) => ward.code.toUpperCase()));
  const seen = new Set<string>();

  return records.map((cells, index) => {
    const values = Object.fromEntries(normalizedHeaders.map((header, column) => [header, cells[column] ?? ""]));
    const errors = missing.length ? [`Missing required columns: ${missing.join(", ")}.`] : [];
    const value = (key: string) => values[key] ?? "";
    const numberValue = (key: string, { integer = false } = {}) => {
      const raw = value(key);
      if (!raw) return;
      const parsed = Number(raw);
      if (!Number.isFinite(parsed) || parsed < 0 || (integer && !Number.isInteger(parsed))) errors.push(`${key} must be a non-negative ${integer ? "whole number" : "number"}.`);
    };
    const boolValue = (key: string) => {
      const raw = value(key).toLowerCase();
      if (raw && !["true", "false", "yes", "no", "1", "0"].includes(raw)) errors.push(`${key} must be true or false.`);
    };

    if (kind === "wards") {
      if (!value("name")) errors.push("Ward name is required.");
      if (!value("code")) errors.push("Ward code is required.");
      if (value("departmentCode") && !deptCodes.has(value("departmentCode").toUpperCase())) errors.push(`Unknown department code: ${value("departmentCode")}.`);
      numberValue("dailyCharge");
      numberValue("sortOrder", { integer: true });
      boolValue("active");
      const code = value("code").toUpperCase();
      if (code && wardCodes.has(code)) errors.push(`Ward code ${code} already exists.`);
      if (code && seen.has(code)) errors.push(`Ward code ${code} is repeated in this CSV.`);
      if (code) seen.add(code);
    } else {
      if (!value("wardCode")) errors.push("Ward code is required.");
      if (!value("label")) errors.push("Bed label is required.");
      const wardCode = value("wardCode").toUpperCase();
      if (wardCode && !wardCodes.has(wardCode)) errors.push(`Unknown ward code: ${value("wardCode")}.`);
      numberValue("dailyCharge");
      numberValue("sortOrder", { integer: true });
      boolValue("active");
      const status = value("status");
      if (status && !BED_STATUSES.includes(status as BedStatus)) errors.push(`Status must be one of: ${BED_STATUSES.join(", ")}.`);
      const bedKey = `${wardCode}:${value("label").toUpperCase()}`;
      if (value("label") && seen.has(bedKey)) errors.push(`Bed label ${value("label")} is repeated for ward ${value("wardCode")} in this CSV.`);
      if (value("label")) seen.add(bedKey);
    }
    return { rowNumber: index + 2, values, errors };
  });
}

function truthy(value: string | undefined, fallback = true): boolean {
  if (!value) return fallback;
  return ["true", "yes", "1"].includes(value.toLowerCase());
}

export function WardBedBulkUpload({ wards, departments }: { wards: DetailedWard[]; departments: DepartmentOption[] }) {
  const router = useRouter();
  const [kind, setKind] = useState<ImportKind>("wards");
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState<CsvRow[]>([]);
  const [results, setResults] = useState<ImportResult[]>([]);
  const [parseError, setParseError] = useState("");
  const [importing, setImporting] = useState(false);

  const validCount = useMemo(() => rows.filter((row) => row.errors.length === 0).length, [rows]);
  const invalidCount = rows.length - validCount;
  const headers = kind === "wards" ? WARD_HEADERS : BED_HEADERS;

  async function selectFile(file?: File) {
    setRows([]);
    setResults([]);
    setParseError("");
    setFileName(file?.name ?? "");
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setParseError("Choose a .csv file.");
      return;
    }
    try {
      const parsed = parseCsv(await file.text());
      if (!parsed.headers.length || !parsed.rows.length) {
        setParseError("The CSV needs a header row and at least one data row.");
        return;
      }
      setRows(validateRows(kind, parsed.headers, parsed.rows, wards, departments));
    } catch {
      setParseError("Could not read this CSV file.");
    }
  }

  async function importRows() {
    setImporting(true);
    const nextResults: ImportResult[] = rows.filter((row) => row.errors.length > 0).map((row) => ({
      rowNumber: row.rowNumber,
      key: row.values.code || row.values.label || "—",
      message: row.errors.join(" "),
    }));
    const deptByCode = new Map(departments.map((department) => [(department.code ?? "").toUpperCase(), department.id]));
    const wardByCode = new Map(wards.map((ward) => [ward.code.toUpperCase(), ward]));
    let imported = 0;

    for (const row of rows.filter((item) => item.errors.length === 0)) {
      const v = row.values;
      const key = kind === "wards" ? v.code : v.label;
      try {
        if (kind === "wards") {
          const departmentId = v.departmentCode ? deptByCode.get(v.departmentCode.toUpperCase()) : undefined;
          const created = await createWard({
            name: v.name,
            code: v.code.toUpperCase(),
            departmentId: departmentId ?? null,
            dailyCharge: v.dailyCharge ? Number(v.dailyCharge) : 0,
            active: truthy(v.active),
            sortOrder: v.sortOrder ? Number(v.sortOrder) : 0,
          });
          wardByCode.set(created.code.toUpperCase(), created);
        } else {
          const ward = wardByCode.get(v.wardCode.toUpperCase());
          if (!ward) throw new Error(`Ward ${v.wardCode} is not available.`);
          await createBed(ward.id, {
            label: v.label,
            dailyCharge: v.dailyCharge ? Number(v.dailyCharge) : ward.dailyCharge,
            status: (v.status || "Available") as BedStatus,
            notes: v.notes || null,
            active: truthy(v.active),
            sortOrder: v.sortOrder ? Number(v.sortOrder) : 0,
          });
        }
        imported += 1;
      } catch (cause) {
        nextResults.push({ rowNumber: row.rowNumber, key, message: cause instanceof Error ? cause.message : "Import failed." });
      }
    }

    setResults(nextResults);
    setImporting(false);
    if (imported > 0) router.refresh();
  }

  const displayResults = results.length > 0;

  return (
    <section className="rounded-2xl border border-line bg-canvas p-5 shadow-sm sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-ink">Bulk upload wards and beds</h2>
          <p className="mt-1 max-w-3xl text-sm text-ink-soft">Upload one CSV at a time. Valid rows are saved individually; failed rows are skipped and listed below.</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button type="button" onClick={() => downloadTemplate("wards")} className={buttonClasses("secondary", "sm")}>Wards template</button>
          <button type="button" onClick={() => downloadTemplate("beds")} className={buttonClasses("secondary", "sm")}>Beds template</button>
        </div>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-[12rem_minmax(0,1fr)]">
        <label className="block space-y-1.5 text-sm font-medium text-ink">CSV type
          <select value={kind} onChange={(event) => { setKind(event.target.value as ImportKind); setRows([]); setResults([]); setFileName(""); setParseError(""); }} className="w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-sm">
            <option value="wards">Wards</option>
            <option value="beds">Beds</option>
          </select>
        </label>
        <label className="block space-y-1.5 text-sm font-medium text-ink">Choose CSV file
          <input key={kind} type="file" accept=".csv,text/csv" onChange={(event) => void selectFile(event.target.files?.[0])} className="block w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-sm text-ink file:mr-3 file:rounded-md file:border-0 file:bg-canvas-alt file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-ink" />
        </label>
      </div>

      <p className="mt-3 text-xs text-ink-faint">Required headers: {headers.join(", ")}. {kind === "beds" ? "Bed rows must reference an existing ward code. Occupied beds cannot be created by CSV." : "Department code can be left blank."}</p>
      {fileName && <p className="mt-2 text-sm text-ink-soft">Selected: <span className="font-medium text-ink">{fileName}</span></p>}
      {parseError && <p role="alert" className="mt-3 rounded-lg bg-danger-50 px-3 py-2 text-sm text-danger-700">{parseError}</p>}

      {rows.length > 0 && !displayResults && (
        <div className="mt-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-ink-soft">Preview: <strong className="text-ink">{validCount} valid</strong>, <strong className={invalidCount ? "text-danger-700" : "text-ink"}>{invalidCount} with errors</strong>.</p>
            <button type="button" disabled={validCount === 0 || importing} onClick={() => void importRows()} className={buttonClasses("primary", "sm")}>
              {importing ? "Importing…" : `Import ${validCount} valid row${validCount === 1 ? "" : "s"}`}
            </button>
          </div>
          <div className="max-h-72 overflow-auto rounded-xl border border-line">
            <table className="w-full min-w-[38rem] text-left text-xs">
              <thead className="sticky top-0 bg-canvas-alt text-ink-soft"><tr><th className="px-3 py-2">Row</th><th className="px-3 py-2">Record</th><th className="px-3 py-2">Validation</th></tr></thead>
              <tbody>{rows.map((row) => <tr key={row.rowNumber} className="border-t border-line"><td className="px-3 py-2">{row.rowNumber}</td><td className="px-3 py-2 font-medium">{row.values.name || row.values.label || row.values.code || "—"}</td><td className={`px-3 py-2 ${row.errors.length ? "text-danger-700" : "text-emerald-700"}`}>{row.errors.join(" ") || "Ready to import"}</td></tr>)}</tbody>
            </table>
          </div>
        </div>
      )}

      {displayResults && (
        <div className="mt-5 rounded-xl border border-line p-4">
          <h3 className="font-semibold text-ink">Import complete</h3>
          <p className="mt-1 text-sm text-ink-soft">{rows.length - results.length} row(s) imported; {results.length} row(s) skipped.</p>
          {results.length > 0 && <div className="mt-3 max-h-64 overflow-auto"><table className="w-full text-left text-xs"><thead className="text-ink-soft"><tr><th className="py-2 pr-3">Row</th><th className="py-2 pr-3">Record</th><th className="py-2">Reason skipped</th></tr></thead><tbody>{results.map((result) => <tr key={`${result.rowNumber}-${result.key}`} className="border-t border-line"><td className="py-2 pr-3">{result.rowNumber}</td><td className="py-2 pr-3 font-medium">{result.key}</td><td className="py-2 text-danger-700">{result.message}</td></tr>)}</tbody></table></div>}
          <button type="button" onClick={() => { setRows([]); setResults([]); setFileName(""); }} className={`${buttonClasses("secondary", "sm")} mt-4`}>Upload another CSV</button>
        </div>
      )}
    </section>
  );
}
