"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { buttonClasses } from "@/components/ui/button";
import { ApiError } from "@/lib/api-problem";
import { apiFetch } from "@/lib/api";
import type {
  InventoryItemWire,
  InventoryStoreWire,
} from "@/lib/dashboard-data";

export function InventoryActions({
  items,
  stores,
  canWrite,
  canManageStock,
}: {
  items: InventoryItemWire[];
  stores: InventoryStoreWire[];
  canWrite: boolean;
  canManageStock: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function createItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await submit(event, async (form) => {
      const category = String(form.get("category") ?? "").trim();
      await apiFetch("/inventory/items", {
        method: "POST",
        body: {
          code: String(form.get("code")),
          name: String(form.get("name")),
          ...(category ? { category } : {}),
          unit: String(form.get("unit") || "unit"),
          unitCost: Number(form.get("unitCost") || 0),
          reorderLevel: Number(form.get("reorderLevel") || 0),
        },
      });
      return "Inventory item created.";
    });
  }

  async function createStore(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await submit(event, async (form) => {
      await apiFetch("/inventory/stores", {
        method: "POST",
        body: {
          code: String(form.get("code")),
          name: String(form.get("name")),
          location: String(form.get("location") || "") || null,
        },
      });
      return "Inventory store created.";
    });
  }

  async function createSupplier(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await submit(event, async (form) => {
      await apiFetch("/inventory/suppliers", {
        method: "POST",
        body: {
          code: String(form.get("code")),
          name: String(form.get("name")),
          phone: String(form.get("phone") || "") || null,
          email: String(form.get("email") || "") || null,
          address: String(form.get("address") || "") || null,
        },
      });
      return "Inventory supplier created.";
    });
  }

  async function recordMove(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await submit(event, async (form) => {
      await apiFetch("/inventory/stock/moves", {
        method: "POST",
        body: {
          itemId: String(form.get("itemId")),
          storeId: String(form.get("storeId")),
          reason: String(form.get("reason")),
          quantity: Number(form.get("quantity")),
          notes: String(form.get("notes") || "") || null,
        },
      });
      return "Stock movement recorded.";
    });
  }

  async function submit(
    event: FormEvent<HTMLFormElement>,
    action: (form: FormData) => Promise<string>,
  ) {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const message = await action(new FormData(event.currentTarget));
      event.currentTarget.reset();
      setNotice(message);
      router.refresh();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  const activeItems = items.filter((item) => item.active);
  const activeStores = stores.filter((store) => store.active);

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
      {(canWrite || canManageStock) && (
        <div className="grid gap-4 lg:grid-cols-2">
          {canWrite && (
            <>
              <div className="rounded-xl border border-line bg-canvas p-5">
                <h2 className="text-[0.9375rem] font-semibold text-ink">
                  Add catalogue item
                </h2>
                <form
                  onSubmit={createItem}
                  className="mt-4 grid gap-3 sm:grid-cols-2"
                >
                  <label className="space-y-1 text-xs font-medium text-ink-soft">
                    Item code
                    <input
                      name="code"
                      required
                      maxLength={32}
                      className={fieldClass}
                    />
                  </label>
                  <label className="space-y-1 text-xs font-medium text-ink-soft">
                    Item name
                    <input
                      name="name"
                      required
                      maxLength={160}
                      className={fieldClass}
                    />
                  </label>
                  <label className="space-y-1 text-xs font-medium text-ink-soft">
                    Category (optional)
                    <input
                      name="category"
                      maxLength={80}
                      className={fieldClass}
                    />
                  </label>
                  <label className="space-y-1 text-xs font-medium text-ink-soft">
                    Unit
                    <input
                      name="unit"
                      defaultValue="unit"
                      maxLength={24}
                      required
                      className={fieldClass}
                    />
                  </label>
                  <label className="space-y-1 text-xs font-medium text-ink-soft">
                    Unit cost (₦)
                    <input
                      name="unitCost"
                      type="number"
                      min="0"
                      step="0.01"
                      defaultValue="0"
                      className={fieldClass}
                    />
                  </label>
                  <label className="space-y-1 text-xs font-medium text-ink-soft">
                    Reorder level
                    <input
                      name="reorderLevel"
                      type="number"
                      min="0"
                      step="1"
                      defaultValue="0"
                      className={fieldClass}
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={busy}
                    className={`${buttonClasses("primary", "sm")} sm:col-span-2 sm:justify-self-start`}
                  >
                    {busy ? "Saving…" : "Create item"}
                  </button>
                </form>
              </div>
              <div className="rounded-xl border border-line bg-canvas p-5">
                <h2 className="text-[0.9375rem] font-semibold text-ink">
                  Add store
                </h2>
                <form
                  onSubmit={createStore}
                  className="mt-4 grid gap-3 sm:grid-cols-2"
                >
                  <label className="space-y-1 text-xs font-medium text-ink-soft">
                    Store code
                    <input
                      name="code"
                      required
                      maxLength={32}
                      className={fieldClass}
                    />
                  </label>
                  <label className="space-y-1 text-xs font-medium text-ink-soft">
                    Store name
                    <input
                      name="name"
                      required
                      maxLength={120}
                      className={fieldClass}
                    />
                  </label>
                  <label className="space-y-1 text-xs font-medium text-ink-soft sm:col-span-2">
                    Location (optional)
                    <input
                      name="location"
                      maxLength={160}
                      className={fieldClass}
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={busy}
                    className={`${buttonClasses("primary", "sm")} sm:col-span-2 sm:justify-self-start`}
                  >
                    {busy ? "Saving…" : "Create store"}
                  </button>
                </form>
              </div>
              <div className="rounded-xl border border-line bg-canvas p-5">
                <h2 className="text-[0.9375rem] font-semibold text-ink">
                  Add supplier
                </h2>
                <form
                  onSubmit={createSupplier}
                  className="mt-4 grid gap-3 sm:grid-cols-2"
                >
                  <label className="space-y-1 text-xs font-medium text-ink-soft">
                    Supplier code
                    <input
                      name="code"
                      required
                      maxLength={32}
                      className={fieldClass}
                    />
                  </label>
                  <label className="space-y-1 text-xs font-medium text-ink-soft">
                    Supplier name
                    <input
                      name="name"
                      required
                      maxLength={160}
                      className={fieldClass}
                    />
                  </label>
                  <label className="space-y-1 text-xs font-medium text-ink-soft">
                    Phone
                    <input name="phone" maxLength={40} className={fieldClass} />
                  </label>
                  <label className="space-y-1 text-xs font-medium text-ink-soft">
                    Email
                    <input
                      name="email"
                      type="email"
                      maxLength={254}
                      className={fieldClass}
                    />
                  </label>
                  <label className="space-y-1 text-xs font-medium text-ink-soft sm:col-span-2">
                    Address
                    <input
                      name="address"
                      maxLength={240}
                      className={fieldClass}
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={busy}
                    className={`${buttonClasses("primary", "sm")} sm:col-span-2 sm:justify-self-start`}
                  >
                    {busy ? "Saving…" : "Create supplier"}
                  </button>
                </form>
              </div>
            </>
          )}
          {canManageStock && (
            <div className="rounded-xl border border-line bg-canvas p-5">
              <h2 className="text-[0.9375rem] font-semibold text-ink">
                Record stock movement
              </h2>
              <p className="mt-1 text-sm text-ink-faint">
                Use a positive quantity for stock in and a negative quantity for
                stock out.
              </p>
              {activeItems.length === 0 || activeStores.length === 0 ? (
                <p className="mt-4 text-sm text-ink-soft">
                  An active item and store are required before a movement can be
                  recorded.
                </p>
              ) : (
                <form
                  onSubmit={recordMove}
                  className="mt-4 grid gap-3 sm:grid-cols-2"
                >
                  <label className="space-y-1 text-xs font-medium text-ink-soft">
                    Item
                    <select name="itemId" required className={fieldClass}>
                      {activeItems.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.code} · {item.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1 text-xs font-medium text-ink-soft">
                    Store
                    <select name="storeId" required className={fieldClass}>
                      {activeStores.map((store) => (
                        <option key={store.id} value={store.id}>
                          {store.code} · {store.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1 text-xs font-medium text-ink-soft">
                    Reason
                    <input
                      name="reason"
                      required
                      maxLength={40}
                      placeholder="receipt, issue, adjustment…"
                      className={fieldClass}
                    />
                  </label>
                  <label className="space-y-1 text-xs font-medium text-ink-soft">
                    Signed quantity
                    <input
                      name="quantity"
                      type="number"
                      step="1"
                      required
                      className={fieldClass}
                    />
                  </label>
                  <label className="space-y-1 text-xs font-medium text-ink-soft sm:col-span-2">
                    Notes (optional)
                    <input
                      name="notes"
                      maxLength={500}
                      className={fieldClass}
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={busy}
                    className={`${buttonClasses("primary", "sm")} sm:col-span-2 sm:justify-self-start`}
                  >
                    {busy ? "Saving…" : "Record movement"}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      )}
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
