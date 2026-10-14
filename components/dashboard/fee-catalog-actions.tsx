"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { buttonClasses } from "@/components/ui/button";
import { ApiError } from "@/lib/api-problem";
import { apiFetch } from "@/lib/api";
import type { FeeItemWire } from "@/lib/dashboard-data";

const categories: FeeItemWire["category"][] = [
  "Lab",
  "Procedure",
  "Radiology",
  "Drug",
  "Consumable",
  "Nursing",
  "Misc",
];

export function FeeCatalogActions({
  items,
  canWrite,
}: {
  items: FeeItemWire[];
  canWrite: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  async function createItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusyId("create");
    setError("");
    setNotice("");
    try {
      await apiFetch("/fees", {
        method: "POST",
        body: {
          code: String(form.get("code")),
          name: String(form.get("name")),
          category: String(form.get("category")),
          groupName: String(form.get("groupName") || "") || null,
          unitPrice: Number(form.get("unitPrice")),
        },
      });
      event.currentTarget.reset();
      setNotice("Fee item added to the facility price list.");
      router.refresh();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusyId(null);
    }
  }

  async function updateItem(
    event: FormEvent<HTMLFormElement>,
    item: FeeItemWire,
  ) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusyId(item.id);
    setError("");
    setNotice("");
    try {
      await apiFetch(`/fees/${item.id}`, {
        method: "PATCH",
        body: {
          code: String(form.get("code")),
          name: String(form.get("name")),
          category: String(form.get("category")),
          groupName: String(form.get("groupName") || "") || null,
          unitPrice: Number(form.get("unitPrice")),
          active: form.get("active") === "on",
        },
      });
      setNotice("Fee item updated.");
      router.refresh();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="space-y-4">
      {(notice || error) && (
        <div aria-live="polite">
          {notice && (
            <p className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-900">
              {notice}
            </p>
          )}
          {error && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
            >
              {error}
            </p>
          )}
        </div>
      )}

      {canWrite && (
        <div className="rounded-xl border border-line bg-canvas p-5">
          <h2 className="text-[0.9375rem] font-semibold text-ink">
            Add fee item
          </h2>
          <form
            onSubmit={createItem}
            className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6"
          >
            <label className="space-y-1 text-xs font-medium text-ink-soft">
              Code
              <input
                name="code"
                required
                maxLength={32}
                className={fieldClass}
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-ink-soft">
              Service
              <input
                name="name"
                required
                maxLength={160}
                className={fieldClass}
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-ink-soft">
              Category
              <select name="category" required className={fieldClass}>
                {categories.map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs font-medium text-ink-soft">
              Clinic / group
              <input name="groupName" maxLength={80} className={fieldClass} />
            </label>
            <label className="space-y-1 text-xs font-medium text-ink-soft">
              Unit fee (₦)
              <input
                name="unitPrice"
                type="number"
                min="0"
                max="1000000000"
                step="0.01"
                required
                className={fieldClass}
              />
            </label>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={busyId !== null}
                className={buttonClasses("primary", "sm")}
              >
                {busyId === "create" ? "Saving…" : "Add fee"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[60rem] border-collapse text-left text-[0.8125rem]">
          <thead>
            <tr>
              <Th>Code</Th>
              <Th>Service</Th>
              <Th>Category</Th>
              <Th>Clinic / group</Th>
              <Th align="right">Unit fee</Th>
              {canWrite && <Th>Status / edit</Th>}
            </tr>
          </thead>
          <tbody>
            {items.map((item) =>
              canWrite ? (
                <tr key={item.id} className="border-t border-line align-middle">
                  <Td colSpan={6}>
                    <form
                      onSubmit={(event) => updateItem(event, item)}
                      className="grid gap-2 sm:grid-cols-6"
                    >
                      <input
                        aria-label="Fee code"
                        name="code"
                        required
                        maxLength={32}
                        defaultValue={item.code}
                        className={fieldClass}
                      />
                      <input
                        aria-label="Service name"
                        name="name"
                        required
                        maxLength={160}
                        defaultValue={item.name}
                        className={fieldClass}
                      />
                      <select
                        aria-label="Category"
                        name="category"
                        defaultValue={item.category}
                        className={fieldClass}
                      >
                        {categories.map((category) => (
                          <option key={category}>{category}</option>
                        ))}
                      </select>
                      <input
                        aria-label="Clinic or group"
                        name="groupName"
                        maxLength={80}
                        defaultValue={item.groupName ?? ""}
                        className={fieldClass}
                      />
                      <input
                        aria-label="Unit fee"
                        name="unitPrice"
                        type="number"
                        min="0"
                        step="0.01"
                        required
                        defaultValue={item.unitPrice}
                        className={fieldClass}
                      />
                      <div className="flex items-center gap-2">
                        <label className="flex items-center gap-1 text-xs text-ink-soft">
                          <input
                            name="active"
                            type="checkbox"
                            defaultChecked={item.active}
                          />{" "}
                          Active
                        </label>
                        <button
                          type="submit"
                          disabled={busyId !== null}
                          className={buttonClasses("secondary", "sm")}
                        >
                          {busyId === item.id ? "Saving…" : "Save"}
                        </button>
                      </div>
                    </form>
                  </Td>
                </tr>
              ) : (
                <tr
                  key={item.id}
                  className="border-t border-line hover:bg-canvas-alt/60"
                >
                  <Td className="font-mono text-xs text-ink-faint">
                    {item.code}
                  </Td>
                  <Td className="font-medium text-ink">{item.name}</Td>
                  <Td>{item.category}</Td>
                  <Td>{item.groupName ?? "—"}</Td>
                  <Td align="right" className="tabular-nums">
                    {formatMoney(item.unitPrice)}
                  </Td>
                </tr>
              ),
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const fieldClass =
  "block min-h-9 w-full rounded-md border border-line-input bg-canvas px-3 py-2 text-sm text-ink";

function errorMessage(error: unknown): string {
  return error instanceof ApiError
    ? `${error.message}${error.requestId ? ` (request ${error.requestId})` : ""}`
    : error instanceof Error
      ? error.message
      : "The request failed. Please try again.";
}

function Th({
  children,
  align,
}: {
  children: React.ReactNode;
  align?: "right";
}) {
  return (
    <th
      className={`px-3 py-2 font-semibold text-ink-soft ${align === "right" ? "text-right" : "text-left"}`}
    >
      {children}
    </th>
  );
}

function Td({
  children,
  align,
  colSpan,
  className = "",
}: {
  children: React.ReactNode;
  align?: "right";
  colSpan?: number;
  className?: string;
}) {
  return (
    <td
      colSpan={colSpan}
      className={`px-3 py-2.5 ${align === "right" ? "text-right" : ""} ${className}`}
    >
      {children}
    </td>
  );
}

function formatMoney(amount: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 2,
  }).format(amount);
}
