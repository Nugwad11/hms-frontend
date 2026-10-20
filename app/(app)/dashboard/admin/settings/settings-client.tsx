"use client";

import { useId, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { ApiError } from "@/lib/api-problem";
import { buttonClasses } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { Check, Settings, ShieldCheck } from "@/components/ui/icons";

export interface StaffIdFormat {
  enabled: boolean;
  prefix: string;
  separator: "-" | "/" | "." | "none";
  includeYear: boolean;
  yearFormat: "YYYY" | "YY";
  padding: number;
  nextNumber: number;
}

export interface FacilityDetails {
  id: string;
  name: string;
  slug: string;
  phone: string | null;
  email: string | null;
  timezone: string;
  currency: string;
}

export interface SettingsClientProps {
  facility: FacilityDetails;
  initialFormat: StaffIdFormat;
}

function computePreview(format: StaffIdFormat, sequence: number): string {
  const sep = format.separator === "none" ? "" : format.separator;
  const now = new Date();
  const yearStr = format.includeYear
    ? format.yearFormat === "YY"
      ? now.getFullYear().toString().slice(-2)
      : now.getFullYear().toString()
    : "";
  const paddedNum = String(Math.max(1, sequence || 1)).padStart(format.padding || 4, "0");

  if (yearStr) {
    return `${format.prefix || "STF"}${sep}${yearStr}${sep}${paddedNum}`;
  }
  return `${format.prefix || "STF"}${sep}${paddedNum}`;
}

export function SettingsClient({ facility, initialFormat }: SettingsClientProps) {
  const router = useRouter();
  const formId = useId();

  const [enabled, setEnabled] = useState(initialFormat.enabled);
  const [prefix, setPrefix] = useState(initialFormat.prefix || "STF");
  const [separator, setSeparator] = useState<StaffIdFormat["separator"]>(initialFormat.separator || "-");
  const [includeYear, setIncludeYear] = useState(initialFormat.includeYear);
  const [yearFormat, setYearFormat] = useState<"YYYY" | "YY">(initialFormat.yearFormat || "YYYY");
  const [padding, setPadding] = useState<number>(initialFormat.padding || 4);
  const [nextNumber, setNextNumber] = useState<number>(initialFormat.nextNumber || 1);

  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const preview = useMemo(() => {
    return computePreview(
      {
        enabled,
        prefix: prefix.trim().toUpperCase() || "STF",
        separator,
        includeYear,
        yearFormat,
        padding,
        nextNumber,
      },
      nextNumber,
    );
  }, [enabled, prefix, separator, includeYear, yearFormat, padding, nextNumber]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedSuccess(false);

    try {
      await apiFetch("/admin/settings", {
        method: "PATCH",
        body: {
          staffIdFormat: {
            enabled,
            prefix: prefix.trim().toUpperCase() || "STF",
            separator,
            includeYear,
            yearFormat,
            padding: Number(padding),
            nextNumber: Number(nextNumber) > 0 ? Number(nextNumber) : 1,
          },
        },
      });

      setSavedSuccess(true);
      router.refresh();
      setTimeout(() => setSavedSuccess(false), 4000);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to save settings. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Live Preview Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-brand-200 bg-gradient-to-br from-brand-50/70 via-canvas to-brand-50/30 p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-800">
              <span className="inline-block size-2 rounded-full bg-emerald-500 animate-pulse" />
              Live ID Format Preview
            </span>
            <p className="text-sm text-ink-soft">
              This preview reflects how new staff members will be assigned identifiers upon registration:
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center rounded-xl border border-brand-300 bg-canvas px-4 py-2.5 shadow-sm">
              <span className="font-mono text-xl font-bold tracking-tight text-brand-900 sm:text-2xl">
                {enabled ? preview : "Disabled (Manual entry only)"}
              </span>
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-8">
        {/* Staff ID Allocation Panel */}
        <Panel>
          <PanelHeader
            title="Automated Staff ID Allocation"
            description="Control the numbering sequence and pattern automatically assigned to clinicians and staff."
          />

          <div className="space-y-6 p-6">
            {/* Toggle Enablement */}
            <div className="flex items-start justify-between rounded-xl border border-line bg-canvas-alt/50 p-4">
              <div className="space-y-0.5">
                <label htmlFor={`${formId}-enabled`} className="text-sm font-semibold text-ink cursor-pointer">
                  Enable Automated Staff ID Generation
                </label>
                <p className="text-xs text-ink-soft">
                  When enabled, any staff registered without an explicit Staff ID will receive the next generated number.
                </p>
              </div>
              <div className="relative inline-flex items-center">
                <input
                  id={`${formId}-enabled`}
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                  className="size-5 rounded border-line-input text-brand-600 focus:ring-brand-500"
                />
              </div>
            </div>

            {enabled && (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {/* Prefix */}
                <div className="space-y-1.5">
                  <label htmlFor={`${formId}-prefix`} className="block text-xs font-semibold text-ink">
                    Prefix code <span className="text-danger-600">*</span>
                  </label>
                  <input
                    id={`${formId}-prefix`}
                    type="text"
                    required
                    maxLength={10}
                    value={prefix}
                    onChange={(e) => setPrefix(e.target.value.toUpperCase())}
                    placeholder="e.g. STF, EMP, MED"
                    className="w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-sm font-medium uppercase text-ink placeholder:text-ink-faint focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
                  />
                  <p className="text-[0.75rem] text-ink-faint">
                    Hospital identifier tag (e.g. <span className="font-mono">STF</span>,{" "}
                    <span className="font-mono">MH</span>, <span className="font-mono">MED</span>).
                  </p>
                </div>

                {/* Separator */}
                <div className="space-y-1.5">
                  <label htmlFor={`${formId}-separator`} className="block text-xs font-semibold text-ink">
                    Separator character
                  </label>
                  <select
                    id={`${formId}-separator`}
                    value={separator}
                    onChange={(e) => setSeparator(e.target.value as StaffIdFormat["separator"])}
                    className="w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
                  >
                    <option value="-">Hyphen (-)</option>
                    <option value="/">Forward slash (/)</option>
                    <option value=".">Dot (.)</option>
                    <option value="none">None (compact, e.g. STF0001)</option>
                  </select>
                  <p className="text-[0.75rem] text-ink-faint">Character between prefix, year, and sequence.</p>
                </div>

                {/* Padding */}
                <div className="space-y-1.5">
                  <label htmlFor={`${formId}-padding`} className="block text-xs font-semibold text-ink">
                    Zero-padding (Digits)
                  </label>
                  <select
                    id={`${formId}-padding`}
                    value={padding}
                    onChange={(e) => setPadding(Number(e.target.value))}
                    className="w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
                  >
                    <option value={3}>3 digits (e.g. 001)</option>
                    <option value={4}>4 digits (e.g. 0001)</option>
                    <option value={5}>5 digits (e.g. 00001)</option>
                    <option value={6}>6 digits (e.g. 000001)</option>
                  </select>
                  <p className="text-[0.75rem] text-ink-faint">Minimum number of numeric digits displayed.</p>
                </div>

                {/* Include Year */}
                <div className="space-y-1.5">
                  <label htmlFor={`${formId}-include-year`} className="block text-xs font-semibold text-ink">
                    Include Year
                  </label>
                  <div className="flex h-10 items-center gap-3">
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
                      <input
                        id={`${formId}-include-year`}
                        type="checkbox"
                        checked={includeYear}
                        onChange={(e) => setIncludeYear(e.target.checked)}
                        className="size-4 rounded border-line-input text-brand-600 focus:ring-brand-500"
                      />
                      <span>Include calendar year</span>
                    </label>
                  </div>
                  <p className="text-[0.75rem] text-ink-faint">Appends the current calendar year to the code.</p>
                </div>

                {/* Year Format */}
                {includeYear && (
                  <div className="space-y-1.5">
                    <label htmlFor={`${formId}-year-format`} className="block text-xs font-semibold text-ink">
                      Year Format
                    </label>
                    <select
                      id={`${formId}-year-format`}
                      value={yearFormat}
                      onChange={(e) => setYearFormat(e.target.value as "YYYY" | "YY")}
                      className="w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
                    >
                      <option value="YYYY">4-digit year (e.g. {new Date().getFullYear()})</option>
                      <option value="YY">
                        2-digit year (e.g. {new Date().getFullYear().toString().slice(-2)})
                      </option>
                    </select>
                    <p className="text-[0.75rem] text-ink-faint">How the year should appear in the ID.</p>
                  </div>
                )}

                {/* Next Number */}
                <div className="space-y-1.5">
                  <label htmlFor={`${formId}-next-number`} className="block text-xs font-semibold text-ink">
                    Next Counter Sequence
                  </label>
                  <input
                    id={`${formId}-next-number`}
                    type="number"
                    min={1}
                    value={nextNumber}
                    onChange={(e) => setNextNumber(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-sm font-mono text-ink focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
                  />
                  <p className="text-[0.75rem] text-ink-faint">
                    Next number to hand out. Auto-increments with each registration.
                  </p>
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-lg bg-danger-50 p-3 text-sm text-danger-700">
                {error}
              </div>
            )}

            {savedSuccess && (
              <div className="flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-sm font-medium text-emerald-800">
                <Check className="size-4 shrink-0 text-emerald-600" />
                Hospital settings saved successfully.
              </div>
            )}

            <div className="flex items-center justify-end gap-3 border-t border-line pt-4">
              <button
                type="submit"
                disabled={saving}
                className={buttonClasses("primary", "md")}
              >
                {saving ? "Saving changes..." : "Save Settings"}
              </button>
            </div>
          </div>
        </Panel>

        {/* Facility Information Overview */}
        <Panel>
          <PanelHeader
            title="Facility Information"
            description="Operational details and timezone defaults for this hospital tenant."
          />
          <div className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-xl border border-line bg-canvas-alt/40 p-4">
              <span className="text-xs text-ink-soft">Hospital Name</span>
              <p className="mt-1 text-sm font-semibold text-ink">{facility.name}</p>
            </div>
            <div className="rounded-xl border border-line bg-canvas-alt/40 p-4">
              <span className="text-xs text-ink-soft">Facility Handle (Slug)</span>
              <p className="mt-1 font-mono text-sm font-semibold text-ink">{facility.slug}</p>
            </div>
            <div className="rounded-xl border border-line bg-canvas-alt/40 p-4">
              <span className="text-xs text-ink-soft">Contact Email</span>
              <p className="mt-1 text-sm text-ink">{facility.email ?? "—"}</p>
            </div>
            <div className="rounded-xl border border-line bg-canvas-alt/40 p-4">
              <span className="text-xs text-ink-soft">Contact Phone</span>
              <p className="mt-1 text-sm text-ink">{facility.phone ?? "—"}</p>
            </div>
            <div className="rounded-xl border border-line bg-canvas-alt/40 p-4">
              <span className="text-xs text-ink-soft">Operational Timezone</span>
              <p className="mt-1 text-sm font-medium text-ink">{facility.timezone}</p>
            </div>
            <div className="rounded-xl border border-line bg-canvas-alt/40 p-4">
              <span className="text-xs text-ink-soft">Default Currency</span>
              <p className="mt-1 font-mono text-sm font-semibold text-ink">{facility.currency}</p>
            </div>
          </div>
        </Panel>
      </form>
    </div>
  );
}
