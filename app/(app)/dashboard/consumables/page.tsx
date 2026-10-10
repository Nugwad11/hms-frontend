import type { Metadata } from "next";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader, MetaPair } from "@/components/dashboard/page-header";
import { PatientLink } from "@/components/dashboard/patient-cell";
import { EmptyState, Panel, PanelHeader, Tabs, Td, Th } from "@/components/ui/panel";
import { formatDateTime } from "@/lib/format";
import { getConsumableRequests } from "@/lib/consumables";

/**
 * Non-Drug Consumables.
 *
 * A request names the item, whether it is being requested on a combo, and the
 * business unit raising it. Filling records quantity and batch.
 */
export const metadata: Metadata = {
  title: "Consumables",
};

export default async function ConsumablesPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const active = tab ?? "open";

  const consumableRequests = await getConsumableRequests();

  const byState = (state: string) => consumableRequests.filter((c) => c.state === state);
  const states = ["Open", "Filled", "Completed", "Cancelled"] as const;

  const tabs = [
    { label: "Open requests", href: "/dashboard/consumables", count: byState("Open").length },
    { label: "Filled", href: "/dashboard/consumables?tab=filled", count: byState("Filled").length },
    { label: "Completed", href: "/dashboard/consumables?tab=completed", count: byState("Completed").length },
    { label: "Cancelled", href: "/dashboard/consumables?tab=cancelled", count: byState("Cancelled").length },
  ];

  const rows = (active === "open" ? consumableRequests : byState(active)) ?? [];

  return (
    <div className="mx-auto max-w-[100rem] space-y-8">
      <PageHeader
        eyebrow="Non-Drug Consumables"
        title="Consumable requests"
        description="Requests record the item, whether it is on a combo, and the business unit raising it. Filling allocates quantity against a batch."
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <MetaPair label="Requests">{consumableRequests.length}</MetaPair>
            <MetaPair label="Open">{byState("Open").length}</MetaPair>
            <MetaPair label="On combo">
              {consumableRequests.filter((c) => c.onCombo).length}
            </MetaPair>
          </div>
        }
        actions={
          <button type="button" className={buttonClasses("primary", "sm")}>
            New consumable request
          </button>
        }
      />

      <Tabs
        items={tabs}
        active={`/dashboard/consumables${active === "open" ? "" : `?tab=${active}`}`}
      />

      <Panel>
        <PanelHeader
          title={active === "open" ? "All requests" : states.find((s) => s.toLowerCase() === active) ?? "Requests"}
          count={rows.length}
          description="Consumables ordered against a patient's episode."
        />
        {rows.length === 0 ? (
          <EmptyState title="Nothing in this queue" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[52rem] border-collapse text-left text-[0.8125rem]">
              <thead>
                <tr>
                  <Th>Request</Th>
                  <Th>Patient</Th>
                  <Th>Item</Th>
                  <Th>Business unit</Th>
                  <Th>Requested</Th>
                  <Th align="right">Quantity</Th>
                  <Th>Batch</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {rows.map((request) => (
                  <tr key={request.id} className="hover:bg-canvas-alt/60">
                    <Td className="whitespace-nowrap font-mono text-[0.75rem] text-ink-soft">
                      {request.id}
                    </Td>
                    <Td>
                      <PatientLink
                        emrId={request.patientEmrId}
                        name={request.patientName}
                      />
                    </Td>
                    <Td className="max-w-[16rem]">
                      <span className="block font-medium text-ink">{request.item}</span>
                      {request.onCombo && (
                        <span className="mt-0.5 block text-[0.75rem] text-ink-faint">
                          On combo
                        </span>
                      )}
                    </Td>
                    <Td className="whitespace-nowrap text-ink-soft">{request.businessUnit}</Td>
                    <Td className="whitespace-nowrap text-ink-faint">
                      {formatDateTime(request.requestedAt)}
                    </Td>
                    <Td align="right" className="tabular-nums text-ink-soft">
                      {request.quantity ?? "—"}
                    </Td>
                    <Td className="whitespace-nowrap font-mono text-[0.75rem] text-ink-faint">
                      {request.batch ?? "—"}
                    </Td>
                    <Td>
                      <StatusBadge status={request.state} />
                      {request.cancelReason && (
                        <span className="mt-1 block text-[0.6875rem] text-ink-faint">
                          {request.cancelReason}
                        </span>
                      )}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
