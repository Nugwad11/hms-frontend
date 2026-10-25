import type { Metadata } from "next";
import { InventoryActions, type InventoryTab } from "@/components/dashboard/inventory-actions";
import { DataError } from "@/components/dashboard/data-error";
import { PageHeader, MetaPair } from "@/components/dashboard/page-header";
import { Metric, MetricRow } from "@/components/dashboard/metric";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { EmptyState, Panel, PanelHeader, Tabs, Td, Th } from "@/components/ui/panel";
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

const inventoryTabs: Array<{ id: InventoryTab; label: string }> = [
  { id: "items", label: "Items" },
  { id: "stock", label: "Current stock" },
  { id: "movements", label: "Movements" },
  { id: "stores", label: "Stores" },
  { id: "suppliers", label: "Suppliers" },
];

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab: requestedTab } = await searchParams;
  const tab = inventoryTabs.some((item) => item.id === requestedTab)
    ? (requestedTab as InventoryTab)
    : "items";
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
  const tabItems = inventoryTabs.map((item) => ({
    label: item.label,
    href: item.id === "items" ? "/dashboard/inventory" : `/dashboard/inventory?tab=${item.id}`,
    count: {
      items: items.length,
      stock: stock.length,
      movements: moves.length,
      stores: stores.length,
      suppliers: suppliers.length,
    }[item.id],
  }));
  const activeHref =
    tab === "items" ? "/dashboard/inventory" : `/dashboard/inventory?tab=${tab}`;

  return (
    <div className="mx-auto max-w-[100rem] space-y-8">
      <PageHeader
        eyebrow="Supplies"
        title="Inventory"
        description="Manage catalogue items, stock across stores, suppliers and stock movements."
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

      <Tabs items={tabItems} active={activeHref} />

      {tab === "items" && (
        <Panel>
          <PanelHeader
            title="Item catalogue"
            count={items.length}
            description="Configured items, costs and reorder levels."
            action={
              <InventoryActions
                tab={tab}
                items={items}
                stores={stores}
                canWrite={permissions.includes("inventory:write")}
                canManageStock={permissions.includes("inventory:manage_stock")}
              />
            }
          />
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
      )}

      {tab === "stock" && (
        <Panel>
          <PanelHeader
            title="Current stock"
            count={stock.length}
            description="On-hand quantities per item and store; low-stock levels are flagged by the service."
          />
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
      )}

      {tab === "movements" && (
        <Panel>
          <PanelHeader
            title="Stock movements"
            count={moves.length}
            description="Append-only stock ledger (latest 100 entries)."
            action={
              <InventoryActions
                tab={tab}
                items={items}
                stores={stores}
                canWrite={permissions.includes("inventory:write")}
                canManageStock={permissions.includes("inventory:manage_stock")}
              />
            }
          />
          {moves.length === 0 ? (
            <EmptyState title="No stock movements" description="Record a receipt, issue or adjustment to start the ledger." />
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
      )}

      {tab === "stores" && (
        <Panel>
          <PanelHeader
            title="Stores"
            count={stores.length}
            description="Physical stores and stockrooms."
            action={
              <InventoryActions
                tab={tab}
                items={items}
                stores={stores}
                canWrite={permissions.includes("inventory:write")}
                canManageStock={permissions.includes("inventory:manage_stock")}
              />
            }
          />
          {stores.length === 0 ? (
            <EmptyState title="No stores configured" description="Add a store before recording stock movements." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[36rem] border-collapse text-left text-[0.8125rem]">
                <thead><tr><Th>Store</Th><Th>Location</Th><Th>Status</Th></tr></thead>
                <tbody>
                  {stores.map((store) => (
                    <tr key={store.id} className="hover:bg-canvas-alt/60">
                      <Td><span className="font-medium text-ink">{store.name}</span><span className="ml-2 font-mono text-xs text-ink-faint">{store.code}</span></Td>
                      <Td>{store.location ?? "—"}</Td>
                      <Td><StatusBadge status={store.active ? "Active" : "Inactive"} /></Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      )}

      {tab === "suppliers" && (
        <Panel>
          <PanelHeader
            title="Suppliers"
            count={suppliers.length}
            description="Supplier directory for inventory purchasing."
            action={
              <InventoryActions
                tab={tab}
                items={items}
                stores={stores}
                canWrite={permissions.includes("inventory:write")}
                canManageStock={permissions.includes("inventory:manage_stock")}
              />
            }
          />
          {suppliers.length === 0 ? (
            <EmptyState title="No suppliers configured" description="Add suppliers to keep the inventory directory up to date." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[36rem] border-collapse text-left text-[0.8125rem]">
                <thead><tr><Th>Supplier</Th><Th>Phone</Th><Th>Email</Th><Th>Status</Th></tr></thead>
                <tbody>
                  {suppliers.map((supplier) => (
                    <tr key={supplier.id} className="hover:bg-canvas-alt/60">
                      <Td><span className="font-medium text-ink">{supplier.name}</span><span className="ml-2 font-mono text-xs text-ink-faint">{supplier.code}</span></Td>
                      <Td>{supplier.phone ?? "—"}</Td>
                      <Td>{supplier.email ?? "—"}</Td>
                      <Td><StatusBadge status={supplier.active ? "Active" : "Inactive"} /></Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      )}
    </div>
  );
}
