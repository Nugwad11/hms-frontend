"use client";

import { Download } from "@/components/ui/icons";
import type { MedicalReport } from "@/lib/types";

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const escaped: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return escaped[character] ?? character;
  });
}

function reportSummaryHtml(report: MedicalReport): string {
  const details: Array<[string, string]> = [
    ["Request", report.id],
    ["Patient", `${report.patientName} (${report.patientEmrId})`],
    ["Medical examination", report.medicalExam],
    ["Business centre", report.businessCentre],
    ["Requested", new Date(report.requestedAt).toLocaleString()],
    ["Status", report.state],
    ["Referred by", report.referredBy ?? "—"],
    ["Referral company", report.referralCompany ?? "—"],
    ["Request note", report.requestNote ?? "—"],
  ];
  const rows = details
    .map(
      ([label, value]) =>
        `<tr><th>${escapeHtml(label)}</th><td>${escapeHtml(value)}</td></tr>`,
    )
    .join("");
  const notes =
    report.notes && report.notes.length > 0
      ? `<ol>${report.notes
          .map(
            (note) =>
              `<li><p>${escapeHtml(note.body)}</p><small>${escapeHtml(
                new Date(note.at).toLocaleString(),
              )}</small></li>`,
          )
          .join("")}</ol>`
      : "<p>No notes recorded.</p>";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Medical report request ${escapeHtml(report.id)}</title>
  <style>
    body{font:15px/1.5 Arial,sans-serif;color:#172326;max-width:800px;margin:40px auto;padding:0 24px}
    h1{font-size:24px;margin-bottom:4px} .muted{color:#657276;margin-top:0}
    table{border-collapse:collapse;width:100%;margin:24px 0}
    th,td{text-align:left;vertical-align:top;border:1px solid #d8e0df;padding:10px}
    th{width:190px;background:#f3f7f6} li{padding:8px 0}
    @media print{body{margin:0 auto}}
  </style>
</head>
<body>
  <h1>Medical report request</h1>
  <p class="muted">Request summary · ${escapeHtml(report.id)}</p>
  <table><tbody>${rows}</tbody></table>
  <h2>Notes</h2>
  ${notes}
</body>
</html>`;
}

export function MedicalReportDownloadButton({ report }: { report: MedicalReport }) {
  function download() {
    const blob = new Blob([reportSummaryHtml(report)], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `medical-report-request-${report.id.replace(/[^a-zA-Z0-9-]/g, "-")}.html`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <button
      type="button"
      onClick={download}
      aria-label={`Download request summary ${report.id}`}
      className="inline-flex items-center gap-1.5 rounded-full border border-line-input bg-canvas px-3 py-1.5 text-xs font-medium text-ink hover:border-ink-faint hover:bg-canvas-alt"
    >
      <Download className="size-3.5" />
      Download
    </button>
  );
}
