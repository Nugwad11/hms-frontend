import type { Metadata } from "next";
import { InventoryActions } from "@/components/dashboard/inventory-actions";
import { DataError } from "@/components/dashboard/data-error";
import { PageHeader, MetaPair } from "@/components/dashboard/page-header";
import { Metric, MetricRow } from "@/components/dashboard/metric";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { EmptyState, Panel, PanelHeader, Td, Th } from "@/components/ui/panel";
import { formatDateTime, formatMoney, formatNumber } from "@/lib/format";
import { getSession } from "@/lib/session";
import { serverApiFetch } from "@/lib/api-server";
import type {
  InventoryItemWire,
  InventoryStoreWire,
  InventorySupplierWire,
  StockLevelWire,
  StockMoveWire,
} from "@/lib/dashboard-data";

export const metadata: Metadata = { title: "Inventory" };

export default async function InventoryPage() {
  const session = await getSession();
  const permissions = session?.permissions ?? [];
  let items: InventoryItemWire[];
  let stores: InventoryStoreWire[];
  let suppliers: InventorySupplierWire[];
  let stock: StockLevelWire[];
  let moves: StockMoveWire[];
  try {
    [items, stores, suppliers, stock, moves] = await Promise.all([
      serverApiFetch<InventoryItemWire[]>("/inventory/items"),
      serverApiFetch<InventoryStoreWire[]>("/inventory/stores"),
      serverApiFetch<InventorySupplierWire[]>("/inventory/suppliers"),
      serverApiFetch<StockLevelWire[]>("/inventory/stock"),
      serverApiFetch<StockMoveWire[]>("/inventory/moves?take=100"),
    ]);
  } catch (error) {
    return <DataError title="Inventory data could not be loaded" error={error} />;
  }

  const lowStock = stock.filter((level) => level.low);
  const activeItems = items.filter((item) => item.active);
  const activeStores = stores.filter((store) => store.active);

  return (
    <div className="mx-auto max-w-[100rem] space-y-8">
      <PageHeader
        eyebrow="Supplies"
        title="Inventory"
        description="Monitor catalogue items, on-hand stock across stores, suppliers and the append-only movement ledger."
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <MetaPair label="Items">{items.length}</MetaPair>
            <MetaPair label="Stores">{stores.length}</MetaPair>
            <MetaPair label="Suppliers">{suppliers.length}</MetaPair>
            <MetaPair label="Low stock">{lowStock.length}</MetaPair>
          </div>
        }
      />

      <MetricRow>
        <Metric label="Active items" value={formatNumber(activeItems.length)} meta={`${items.length} catalogue items`} />
        <Metric label="Stock positions" value={formatNumber(stock.length)} meta={`Across ${activeStores.length} active stores`} />
        <Metric label="Low stock" value={formatNumber(lowStock.length)} tone={lowStock.length ? "warn" : "success"} meta="At or below reorder level" />
        <Metric label="Recent movements" value={formatNumber(moves.length)} meta="Latest ledger entries" />
      </MetricRow>

      <InventoryActions
        items={items}
        stores={stores}
        canWrite={permissions.includes("inventory:write")}
        canManageStock={permissions.includes("inventory:manage_stock")}
      />

      <Panel>
        <PanelHeader title="Current stock" count={stock.length} description="On-hand quantities per item and store; low-stock levels are flagged by the service." />
        {stock.length === 0 ? (
          <EmptyState title="No stock positions" description="Record a stock movement to create a position for an item in a store." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[48rem] border-collapse text-left text-[0.8125rem]">
              <thead><tr><Th>Item</Th><Th>Store</Th><Th align="right">On hand</Th><Th align="right">Reorder level</Th><Th>Status</Th><Th>Updated</Th></tr></thead>
              <tbody>
                {stock.map((level) => (
                  <tr key={`${level.itemId}:${level.storeId}`} className="hover:bg-canvas-alt/60">
                    <Td><span className="font-medium text-ink">{level.item.name}</span><span className="ml-2 font-mono text-xs text-ink-faint">{level.item.code}</span></Td>
                    <Td>{level.store.name} <span className="text-xs text-ink-faint">({level.store.code})</span></Td>
                    <Td align="right" className="tabular-nums">{formatNumber(level.quantity)} {level.item.unit}</Td>
                    <Td align="right" className="tabular-nums">{level.reorderLevel > 0 ? formatNumber(level.reorderLevel) : "—"}</Td>
                    <Td><Badge tone={level.low ? "warn" : "success"}>{level.low ? "Low" : "In stock"}</Badge></Td>
                    <Td className="whitespace-nowrap text-ink-faint">{formatDateTime(level.updatedAt)}</Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel>
        <PanelHeader title="Item catalogue" count={items.length} description="Configured items, cost and reorder levels." />
        {items.length === 0 ? (
          <EmptyState title="No catalogue items" description="Create an item to start tracking stock." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[48rem] border-collapse text-left text-[0.8125rem]">
              <thead><tr><Th>Item</Th><Th>Category</Th><Th>Unit</Th><Th align="right">Unit cost</Th><Th align="right">Reorder level</Th><Th>Status</Th></tr></thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-canvas-alt/60">
                    <Td><span className="font-medium text-ink">{item.name}</span><span className="ml-2 font-mono text-xs text-ink-faint">{item.code}</span></Td>
                    <Td>{item.category ?? "—"}</Td>
                    <Td>{item.unit}</Td>
                    <Td align="right" className="tabular-nums">{formatMoney(item.unitCost)}</Td>
                    <Td align="right" className="tabular-nums">{formatNumber(item.reorderLevel)}</Td>
                    <Td><StatusBadge status={item.active ? "Active" : "Inactive"} /></Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel>
        <PanelHeader title="Recent stock movements" count={moves.length} description="Append-only stock ledger (latest 100 entries)." />
        {moves.length === 0 ? (
          <EmptyState title="No stock movements" description="Recorded receipts, issues and adjustments will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[54rem] border-collapse text-left text-[0.8125rem]">
              <thead><tr><Th>Occurred</Th><Th>Item</Th><Th>Store</Th><Th>Reason</Th><Th align="right">Quantity</Th><Th align="right">Balance after</Th><Th>Notes</Th></tr></thead>
              <tbody>
                {moves.map((move) => (
                  <tr key={move.id} className="hover:bg-canvas-alt/60">
                    <Td className="whitespace-nowrap text-ink-faint">{formatDateTime(move.occurredAt)}</Td>
                    <Td>{move.item.name} <span className="font-mono text-xs text-ink-faint">{move.item.code}</span></Td>
                    <Td>{move.store.name}</Td>
                    <Td><StatusBadge status={move.reason} /></Td>
                    <Td align="right" className={`tabular-nums ${move.quantity < 0 ? "text-red-700" : "text-green-800"}`}>{move.quantity > 0 ? "+" : ""}{formatNumber(move.quantity)}</Td>
                    <Td align="right" className="tabular-nums">{move.balanceAfter === null ? "—" : formatNumber(move.balanceAfter)}</Td>
                    <Td className="max-w-[16rem] truncate text-ink-soft">{move.notes ?? "—"}</Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <PanelHeader title="Stores" count={stores.length} />
          {stores.length === 0 ? <EmptyState title="No stores configured" /> : (
            <ul className="divide-y divide-line">
              {stores.map((store) => <li key={store.id} className="flex items-center justify-between gap-4 px-5 py-3 text-sm"><span className="font-medium text-ink">{store.name}<span className="ml-2 font-mono text-xs text-ink-faint">{store.code}</span>{store.location && <span className="ml-2 text-xs text-ink-soft">{store.location}</span>}</span><StatusBadge status={store.active ? "Active" : "Inactive"} /></li>)}
            </ul>
          )}
        </Panel>
        <Panel>
          <PanelHeader title="Suppliers" count={suppliers.length} />
          {suppliers.length === 0 ? <EmptyState title="No suppliers configured" /> : (
            <ul className="divide-y divide-line">
              {suppliers.map((supplier) => <li key={supplier.id} className="flex items-center justify-between gap-4 px-5 py-3 text-sm"><span className="min-w-0"><span className="font-medium text-ink">{supplier.name}</span><span className="ml-2 font-mono text-xs text-ink-faint">{supplier.code}</span><span className="block truncate text-xs text-ink-soft">{supplier.phone ?? supplier.email ?? "No contact details"}</span></span><StatusBadge status={supplier.active ? "Active" : "Inactive"} /></li>)}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
