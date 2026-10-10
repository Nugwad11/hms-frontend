import type { Metadata } from "next";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Print } from "@/components/ui/icons";
import { PageHeader, MetaPair } from "@/components/dashboard/page-header";
import { PatientLink } from "@/components/dashboard/patient-cell";
import { PipelineStrip } from "@/components/dashboard/queue";
import { EmptyState, Panel, PanelHeader, Tabs, Td, Th } from "@/components/ui/panel";
import { formatDateTime } from "@/lib/format";
import { getLabRequests } from "@/lib/lab";
import type { LabRequest, LabState } from "@/lib/types";

/**
 * Laboratory.
 *
 * The pipeline is New request → take specimen → receive (or reject) → fill
 * result → approve. Specimen taken is compulsory, so a request still sitting at
 * New request is the first thing that needs a hand.
 *
 * The worklist is `GET /api/v1/lab-requests`, live from the backend; the tabs
 * below filter that list client-side, so the tab counts and the pipeline strip
 * cannot disagree with the rows each tab renders.
 */
export const metadata: Metadata = {
  title: "Laboratory",
};

export default async function LabPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const active = tab ?? "pipeline";

  const labRequests = await getLabRequests();
  const byState = (state: LabState) => labRequests.filter((l) => l.state === state);
  const openWork = labRequests.filter((l) =>
    ["Open Request", "Specimen taken", "Received", "Awaiting approval", "Rejected"].includes(
      l.state,
    ),
  );

  const tabs = [
    { label: "Pipeline", href: "/dashboard/lab" },
    { label: "To take specimen", href: "/dashboard/lab?tab=take", count: byState("Open Request").length },
    { label: "To receive", href: "/dashboard/lab?tab=receive", count: byState("Specimen taken").length },
    { label: "To fill result", href: "/dashboard/lab?tab=fill", count: byState("Received").length },
    {
      label: "Awaiting approval",
      href: "/dashboard/lab?tab=approval",
      count: byState("Awaiting approval").length,
    },
    { label: "Approved", href: "/dashboard/lab?tab=approved", count: byState("Approved").length },
  ];

  return (
    <div className="mx-auto max-w-[100rem] space-y-8">
      <PageHeader
        eyebrow="Laboratory"
        title="Laboratory requests"
        description="Requests arrive from the Laboratory module, from Chart/SOAP, or from the patient's profile. Specimen taken is compulsory before a result can be received."
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <MetaPair label="Open work">{openWork.length}</MetaPair>
            <MetaPair label="STAT">
              {labRequests.filter((l) => l.priority === "STAT").length}
            </MetaPair>
            <MetaPair label="Awaiting approval">
              {byState("Awaiting approval").length}
            </MetaPair>
            <MetaPair label="Rejected">{byState("Rejected").length}</MetaPair>
          </div>
        }
        actions={
          <button type="button" className={buttonClasses("primary", "sm")}>
            New lab request
          </button>
        }
      />

      <Tabs
        items={tabs}
        active={`/dashboard/lab${active === "pipeline" ? "" : `?tab=${active}`}`}
      />

      {active === "pipeline" && (
        <div className="space-y-6">
          <Panel>
            <PanelHeader
              title="Request pipeline"
              description="Where each request currently sits."
            />
            <PipelineStrip
              stages={[
                { label: "Open request", count: byState("Open Request").length, href: "/dashboard/lab?tab=take" },
                { label: "Specimen taken", count: byState("Specimen taken").length, href: "/dashboard/lab?tab=receive" },
                { label: "Received", count: byState("Received").length, href: "/dashboard/lab?tab=fill" },
                { label: "Result filled", count: byState("Result filled").length, href: "/dashboard/lab?tab=fill" },
                { label: "Awaiting approval", count: byState("Awaiting approval").length, href: "/dashboard/lab?tab=approval" },
                { label: "Approved", count: byState("Approved").length, href: "/dashboard/lab?tab=approved" },
              ]}
            />
          </Panel>

          <RequestTable
            title="Open work"
            description="Everything not yet approved."
            rows={openWork}
            action="Open"
            showResult={false}
          />
        </div>
      )}

      {active === "take" && (
        <RequestTable
          title="Specimen to take"
          description="New requests with no specimen recorded. Taking a specimen is compulsory before the request can be received."
          rows={byState("Open Request")}
          action="Take specimen"
        />
      )}

      {active === "receive" && (
        <RequestTable
          title="Specimen to receive"
          description="Specimens taken and awaiting receipt. A specimen can also be rejected, which sends it back for recollection."
          rows={byState("Specimen taken")}
          action="Receive specimen"
        />
      )}

      {active === "fill" && (
        <div className="space-y-6">
          <RequestTable
            title="Received — result to fill"
            description="Specimens received and waiting on a result."
            rows={byState("Received")}
            action="Fill result"
          />
          <RequestTable
            title="Result filled — not yet sent for approval"
            description="Results entered and waiting to be sent to the approval list."
            rows={byState("Result filled")}
            action="Send for approval"
          />
        </div>
      )}

      {active === "approval" && (
        <RequestTable
          title="Approval list"
          description="Results awaiting approval before they can be released to the requesting clinician."
          rows={byState("Awaiting approval")}
          action="Approve"
          showResult
        />
      )}

      {active === "approved" && (
        <RequestTable
          title="Approved results"
          description="Released to the requesting clinician. Results can be printed as a group or individually."
          rows={byState("Approved")}
          action="Print"
          showResult
        />
      )}
    </div>
  );
}

function RequestTable({
  title,
  description,
  rows,
  action,
  showResult = false,
}: {
  title: string;
  description: string;
  rows: LabRequest[];
  action: string;
  showResult?: boolean;
}) {
  const hasWork = rows.some((r) => r.result && r.result.length > 0);

  if (rows.length === 0) {
    return (
      <Panel>
        <PanelHeader title={title} count={0} description={description} />
        <EmptyState title="Nothing in this queue" />
      </Panel>
    );
  }

  return (
    <Panel>
      <PanelHeader
        title={title}
        count={rows.length}
        description={description}
        action={
          showResult ? (
            <button type="button" className={buttonClasses("secondary", "sm")}>
              <Print className="size-4" />
              Print group
            </button>
          ) : undefined
        }
      />
      <ul className="divide-y divide-line">
        {rows.map((request) => {
          const abnormal = request.result?.filter((r) => r.flag?.startsWith("Abnormal")) ?? [];

          return (
            <li key={request.id} className="px-5 py-4">
              <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <PatientLink
                      emrId={request.patientEmrId}
                      name={request.patientName}
                    />
                    <StatusBadge status={request.priority} />
                    <StatusBadge status={request.state} />
                  </div>

                  <p className="mt-1.5 text-[0.875rem] font-medium text-ink">
                    {request.testName}
                    {request.panel && (
                      <span className="font-normal text-ink-faint"> · {request.panel}</span>
                    )}
                  </p>

                  <p className="mt-1 text-[0.75rem] text-ink-faint">
                    <span className="font-mono">{request.id}</span> · {request.businessUnit} ·
                    ordered {formatDateTime(request.requestedAt)} via {request.orderedVia}
                    {request.specimen &&
                      ` · specimen taken ${formatDateTime(request.specimen.takenAt)} by ${request.specimen.takenBy}`}
                    {request.receivedAt && ` · received ${formatDateTime(request.receivedAt)}`}
                    {request.approvedAt && ` · approved ${formatDateTime(request.approvedAt)}`}
                  </p>

                  {request.rejectedReason && (
                    <p className="mt-2 inline-block rounded-lg bg-danger-50 px-2.5 py-1.5 text-[0.8125rem] text-danger-700 ring-1 ring-inset ring-danger-200">
                      Rejected — {request.rejectedReason}
                    </p>
                  )}
                </div>

                {action === "Open" ? (
                  <Link
                    href={`/dashboard/patients/${encodeURIComponent(request.patientEmrId)}?tab=lab`}
                    className={buttonClasses("secondary", "sm")}
                  >
                    View
                  </Link>
                ) : (
                  <button type="button" className={buttonClasses("secondary", "sm")}>
                    {action}
                  </button>
                )}
              </div>

              {(showResult || hasWork) && request.result && request.result.length > 0 && (
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full min-w-[28rem] border-collapse text-left text-[0.8125rem]">
                    <thead>
                      <tr>
                        <Th>Test</Th>
                        <Th align="right">Result</Th>
                        <Th>Unit</Th>
                        <Th>Reference range</Th>
                        <Th>Flag</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {request.result.map((line) => (
                        <tr key={line.test}>
                          <Td className="text-ink">{line.test}</Td>
                          <Td align="right" className="font-medium tabular-nums text-ink">
                            {line.value}
                          </Td>
                          <Td className="text-ink-soft">{line.unit || "—"}</Td>
                          <Td className="text-ink-faint">{line.referenceRange}</Td>
                          <Td>
                            <StatusBadge status={line.flag ?? "Normal"} />
                          </Td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {abnormal.length > 0 && (
                <p className="mt-2 text-[0.75rem] text-danger-700">
                  {abnormal.length} abnormal result{abnormal.length === 1 ? "" : "s"} flagged.
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
