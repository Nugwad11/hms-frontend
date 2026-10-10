import type { Metadata } from "next";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader, MetaPair } from "@/components/dashboard/page-header";
import { PatientLink } from "@/components/dashboard/patient-cell";
import { PipelineStrip } from "@/components/dashboard/queue";
import { EmptyState, Panel, PanelHeader, Tabs } from "@/components/ui/panel";
import { formatDateTime } from "@/lib/format";
import { getImagingRequests } from "@/lib/imaging";
import type { ImagingRequest, ImagingState } from "@/lib/types";

/**
 * Imaging.
 *
 * Open request → captured → schedule (optional) → report notes and attachments
 * → approval. A captured study can no longer be cancelled; a rejected report
 * returns the request to the open list for repetition.
 */
export const metadata: Metadata = {
  title: "Imaging",
};

export default async function ImagingPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const active = tab ?? "open";

  const imagingRequests = await getImagingRequests();

  const byState = (state: ImagingState) => imagingRequests.filter((i) => i.state === state);

  const tabs = [
    { label: "Open requests", href: "/dashboard/imaging", count: byState("Open request").length },
    { label: "Captured", href: "/dashboard/imaging?tab=captured", count: byState("Captured").length },
    { label: "Awaiting approval", href: "/dashboard/imaging?tab=awaiting", count: byState("Awaiting").length },
    { label: "Approved", href: "/dashboard/imaging?tab=approved", count: byState("Approved").length },
    { label: "Rejected", href: "/dashboard/imaging?tab=rejected", count: byState("Rejected").length },
  ];

  return (
    <div className="mx-auto max-w-[100rem] space-y-8">
      <PageHeader
        eyebrow="Imaging"
        title="Imaging requests"
        description="Requests are raised from the Imaging module, from Chart/SOAP, or from the patient's imaging tab. A captured study cannot be cancelled."
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <MetaPair label="Open">{byState("Open request").length}</MetaPair>
            <MetaPair label="Awaiting approval">{byState("Awaiting").length}</MetaPair>
            <MetaPair label="Rejected">{byState("Rejected").length}</MetaPair>
          </div>
        }
        actions={
          <button type="button" className={buttonClasses("primary", "sm")}>
            New imaging request
          </button>
        }
      />

      <Tabs
        items={tabs}
        active={`/dashboard/imaging${active === "open" ? "" : `?tab=${active}`}`}
      />

      {active === "open" && (
        <div className="space-y-6">
          <Panel>
            <PanelHeader
              title="Request pipeline"
              description="Where each study currently sits."
            />
            <PipelineStrip
              stages={[
                { label: "Open request", count: byState("Open request").length, href: "/dashboard/imaging" },
                { label: "Captured", count: byState("Captured").length, href: "/dashboard/imaging?tab=captured" },
                { label: "Awaiting", count: byState("Awaiting").length, href: "/dashboard/imaging?tab=awaiting" },
                { label: "Approved", count: byState("Approved").length, href: "/dashboard/imaging?tab=approved" },
              ]}
            />
          </Panel>

          <RequestList
            title="Open requests"
            description="Studies not yet captured. These can be scheduled and then captured."
            rows={byState("Open request")}
            action="Schedule"
          />
        </div>
      )}

      {active === "captured" && (
        <RequestList
          title="Captured — report to write"
          description="Images captured. A captured request can no longer be cancelled."
          rows={byState("Captured")}
          action="Add report"
        />
      )}

      {active === "awaiting" && (
        <RequestList
          title="Approval list"
          description="Reports submitted and awaiting approval."
          rows={byState("Awaiting")}
          action="Approve"
          showReport
        />
      )}

      {active === "approved" && (
        <RequestList
          title="Approved reports"
          description="Released to the requesting clinician."
          rows={byState("Approved")}
          action="Print"
          showReport
        />
      )}

      {active === "rejected" && (
        <RequestList
          title="Rejected reports"
          description="A rejected report returns the request to the open list for repetition."
          rows={byState("Rejected")}
          action="Return to open"
          showReport
        />
      )}
    </div>
  );
}

function RequestList({
  title,
  description,
  rows,
  action,
  showReport = false,
}: {
  title: string;
  description: string;
  rows: ImagingRequest[];
  action: string;
  showReport?: boolean;
}) {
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
      <PanelHeader title={title} count={rows.length} description={description} />
      <ul className="divide-y divide-line">
        {rows.map((request) => (
          <li key={request.id} className="px-5 py-4">
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <PatientLink emrId={request.patientEmrId} name={request.patientName} />
                  <StatusBadge status={request.state} />
                </div>

                <p className="mt-1.5 text-[0.875rem] font-medium text-ink">
                  {request.investigation}
                </p>

                <p className="mt-1 text-[0.75rem] text-ink-faint">
                  <span className="font-mono">{request.id}</span> · {request.businessUnit} ·
                  ordered {formatDateTime(request.requestedAt)} via {request.orderedVia}
                  {request.capturedAt && ` · captured ${formatDateTime(request.capturedAt)}`}
                  {request.approvedAt && ` · approved ${formatDateTime(request.approvedAt)}`}
                </p>

                {request.rejectedReason && (
                  <p className="mt-2 inline-block rounded-lg bg-danger-50 px-2.5 py-1.5 text-[0.8125rem] text-danger-700 ring-1 ring-inset ring-danger-200">
                    Rejected — {request.rejectedReason}
                  </p>
                )}
              </div>

              <button type="button" className={buttonClasses("secondary", "sm")}>
                {action}
              </button>
            </div>

            {showReport && request.reportNotes && (
              <div className="mt-3 rounded-lg bg-canvas-alt px-3.5 py-3">
                <p className="text-[0.6875rem] font-medium uppercase tracking-[0.09em] text-ink-faint">
                  Report notes
                </p>
                <p className="mt-1 text-[0.875rem] leading-6 text-ink">{request.reportNotes}</p>
              </div>
            )}

            {request.attachments && request.attachments.length > 0 && (
              <p className="mt-2 text-[0.75rem] text-ink-faint">
                {request.attachments.length} attachment
                {request.attachments.length === 1 ? "" : "s"}:{" "}
                {request.attachments.join(", ")}
              </p>
            )}
          </li>
        ))}
      </ul>
    </Panel>
  );
}
