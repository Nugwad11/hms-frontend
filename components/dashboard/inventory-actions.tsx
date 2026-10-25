"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { buttonClasses } from "@/components/ui/button";
import { ApiError } from "@/lib/api-problem";
import { apiFetch } from "@/lib/api";
import type {
  InventoryItemWire,
  InventoryStoreWire,
} from "@/lib/dashboard-data";

export type InventoryTab = "items" | "stock" | "movements" | "stores" | "suppliers";
type InventoryForm = "items" | "stores" | "suppliers" | "movements";

export function InventoryActions({
  tab,
  items,
  stores,
  canWrite,
  canManageStock,
}: {
  tab: InventoryTab;
  items: InventoryItemWire[];
  stores: InventoryStoreWire[];
  canWrite: boolean;
  canManageStock: boolean;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [openForm, setOpenForm] = useState<InventoryForm | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const activeItems = items.filter((item) => item.active);
  const activeStores = stores.filter((store) => store.active);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (openForm && !dialog.open) dialog.showModal();
    if (!openForm && dialog.open) dialog.close();
  }, [openForm]);

  const formByTab: Partial<Record<InventoryTab, InventoryForm>> = {
    items: "items",
    stores: "stores",
    suppliers: "suppliers",
    movements: "movements",
  };
  const form = formByTab[tab];
  const canOpen = form === "movements" ? canManageStock : canWrite;
  if (!form || !canOpen) return null;

  const formLabels: Record<InventoryForm, { button: string; title: string; submit: string }> = {
    items: { button: "Add item", title: "Add catalogue item", submit: "Create item" },
    stores: { button: "Add store", title: "Add store", submit: "Create store" },
    suppliers: { button: "Add supplier", title: "Add supplier", submit: "Create supplier" },
    movements: { button: "Record movement", title: "Record stock movement", submit: "Record movement" },
  };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const values = new FormData(event.currentTarget);

    try {
      if (form === "items") {
        const category = String(values.get("category") ?? "").trim();
        await apiFetch("/inventory/items", {
          method: "POST",
          body: {
            code: String(values.get("code")),
            name: String(values.get("name")),
            ...(category ? { category } : {}),
            unit: String(values.get("unit") || "unit"),
            unitCost: Number(values.get("unitCost") || 0),
            reorderLevel: Number(values.get("reorderLevel") || 0),
          },
        });
      } else if (form === "stores") {
        await apiFetch("/inventory/stores", {
          method: "POST",
          body: {
            code: String(values.get("code")),
            name: String(values.get("name")),
            location: String(values.get("location") || "") || null,
          },
        });
      } else if (form === "suppliers") {
        await apiFetch("/inventory/suppliers", {
          method: "POST",
          body: {
            code: String(values.get("code")),
            name: String(values.get("name")),
            phone: String(values.get("phone") || "") || null,
            email: String(values.get("email") || "") || null,
            address: String(values.get("address") || "") || null,
          },
        });
      } else {
        await apiFetch("/inventory/stock/moves", {
          method: "POST",
          body: {
            itemId: String(values.get("itemId")),
            storeId: String(values.get("storeId")),
            reason: String(values.get("reason")),
            quantity: Number(values.get("quantity")),
            notes: String(values.get("notes") || "") || null,
          },
        });
      }

      setOpenForm(null);
      router.refresh();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError("");
          setOpenForm(form);
        }}
        className={buttonClasses("primary", "sm")}
      >
        {formLabels[form].button}
      </button>
      <dialog
        ref={dialogRef}
        onClose={() => setOpenForm(null)}
        onClick={(event) => {
          if (event.target === dialogRef.current && !busy) setOpenForm(null);
        }}
        aria-labelledby="inventory-modal-title"
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl overflow-hidden rounded-2xl bg-canvas p-0 shadow-2xl backdrop:bg-ink/40 open:flex open:flex-col"
      >
        {openForm && (
          <>
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div>
                <h2 id="inventory-modal-title" className="text-lg font-semibold text-ink">
                  {formLabels[openForm].title}
                </h2>
                {openForm === "movements" && (
                  <p className="mt-1 text-xs text-ink-faint">
                    Use a positive quantity for stock in and a negative quantity for stock out.
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setOpenForm(null)}
                disabled={busy}
                aria-label="Close"
                className="rounded-lg p-1.5 text-ink-faint hover:bg-canvas-alt hover:text-ink disabled:opacity-50"
              >
                <span aria-hidden="true">×</span>
              </button>
            </div>
            <form onSubmit={handleSubmit} className="min-h-0 overflow-y-auto">
              <div className="grid gap-4 px-6 py-5 sm:grid-cols-2">
                {error && (
                  <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900 sm:col-span-2">
                    {error}
                  </p>
                )}
                {openForm === "items" && (
                  <>
                    <Field label="Item code" name="code" required maxLength={32} />
                    <Field label="Item name" name="name" required maxLength={160} />
                    <Field label="Category (optional)" name="category" maxLength={80} />
                    <Field label="Unit" name="unit" required maxLength={24} defaultValue="unit" />
                    <Field label="Unit cost (₦)" name="unitCost" type="number" min="0" step="0.01" defaultValue="0" />
                    <Field label="Reorder level" name="reorderLevel" type="number" min="0" step="1" defaultValue="0" />
                  </>
                )}
                {openForm === "stores" && (
                  <>
                    <Field label="Store code" name="code" required maxLength={32} />
                    <Field label="Store name" name="name" required maxLength={120} />
                    <Field label="Location (optional)" name="location" maxLength={160} wide />
                  </>
                )}
                {openForm === "suppliers" && (
                  <>
                    <Field label="Supplier code" name="code" required maxLength={32} />
                    <Field label="Supplier name" name="name" required maxLength={160} />
                    <Field label="Phone" name="phone" maxLength={40} />
                    <Field label="Email" name="email" type="email" maxLength={254} />
                    <Field label="Address" name="address" maxLength={240} wide />
                  </>
                )}
                {openForm === "movements" && (
                  <>
                    {activeItems.length === 0 || activeStores.length === 0 ? (
                      <p className="text-sm text-ink-soft sm:col-span-2">
                        Add an active item and store before recording a stock movement.
                      </p>
                    ) : (
                      <>
                        <label className="space-y-1 text-xs font-medium text-ink-soft">
                          Item
                          <select name="itemId" required className={fieldClass}>
                            {activeItems.map((item) => (
                              <option key={item.id} value={item.id}>{item.code} · {item.name}</option>
                            ))}
                          </select>
                        </label>
                        <label className="space-y-1 text-xs font-medium text-ink-soft">
                          Store
                          <select name="storeId" required className={fieldClass}>
                            {activeStores.map((store) => (
                              <option key={store.id} value={store.id}>{store.code} · {store.name}</option>
                            ))}
                          </select>
                        </label>
                        <Field label="Reason" name="reason" required maxLength={40} placeholder="receipt, issue, adjustment…" />
                        <Field label="Signed quantity" name="quantity" type="number" step="1" required />
                        <Field label="Notes (optional)" name="notes" maxLength={500} wide />
                      </>
                    )}
                  </>
                )}
              </div>
              <div className="flex justify-end gap-2 border-t border-line px-6 py-4">
                <button
                  type="button"
                  onClick={() => setOpenForm(null)}
                  disabled={busy}
                  className={buttonClasses("secondary", "sm")}
                >
                  Cancel
                </button>
                {(openForm !== "movements" || (activeItems.length > 0 && activeStores.length > 0)) && (
                  <button type="submit" disabled={busy} className={buttonClasses("primary", "sm")}>
                    {busy ? "Saving…" : formLabels[openForm].submit}
                  </button>
                )}
              </div>
            </form>
          </>
        )}
      </dialog>
    </>
  );
}

function Field({
  label,
  name,
  wide = false,
  ...inputProps
}: {
  label: string;
  name: string;
  wide?: boolean;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={`space-y-1 text-xs font-medium text-ink-soft ${wide ? "sm:col-span-2" : ""}`}>
      {label}
      <input name={name} className={fieldClass} {...inputProps} />
    </label>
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
