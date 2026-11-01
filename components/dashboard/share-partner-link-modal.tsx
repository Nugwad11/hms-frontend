"use client";

import { useEffect, useRef, useState } from "react";
import type { ReferralCompany } from "@/lib/types";
import { buttonClasses } from "@/components/ui/button";

export function SharePartnerLinkModal({
  open,
  onClose,
  companies = [],
}: {
  open: boolean;
  onClose: () => void;
  companies?: ReferralCompany[];
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [selectedCompanyId, setSelectedCompanyId] = useState("");
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const shareUrl = selectedCompanyId
    ? `${origin}/referral/submit?companyId=${encodeURIComponent(selectedCompanyId)}`
    : `${origin}/referral/submit`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      className="backdrop:bg-black/40 backdrop:backdrop-blur-sm fixed inset-0 m-auto w-full max-w-lg rounded-2xl bg-canvas p-0 shadow-2xl ring-1 ring-black/5"
    >
      <div className="flex items-center justify-between border-b border-line px-6 py-4">
        <div>
          <h2 className="text-base font-semibold text-ink">Forward Inbound Referral Link</h2>
          <p className="text-xs text-ink-faint">
            Share this link with referring clinics, specialists, or corporate partners.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-ink-faint hover:bg-canvas-alt hover:text-ink"
        >
          ✕
        </button>
      </div>

      <div className="space-y-4 p-6">
        <div>
          <label htmlFor="select-partner" className="block text-xs font-medium text-ink mb-1">
            Pre-select Referral Partner (Optional)
          </label>
          <select
            id="select-partner"
            value={selectedCompanyId}
            onChange={(e) => setSelectedCompanyId(e.target.value)}
            className="w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-xs text-ink focus:border-brand-500 focus:outline-none"
          >
            <option value="">General Inbound Referral Link (Any Partner)</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="rounded-xl border border-line bg-canvas-alt/40 p-4 space-y-2">
          <span className="block text-xs font-semibold text-ink-soft">Referral Portal URL</span>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              className="flex-1 rounded-lg border border-line bg-canvas px-3 py-2 font-mono text-xs text-ink select-all focus:outline-none"
            />
            <button
              type="button"
              onClick={handleCopy}
              className={buttonClasses("primary", "sm")}
            >
              {copied ? "✓ Copied!" : "Copy Link"}
            </button>
          </div>
          <p className="text-[11px] text-ink-faint leading-relaxed pt-1">
            External doctors and hospital administrative desks can open this portal directly without
            an internal staff login to submit patient clinical summaries, vitals, and medical records.
          </p>
        </div>

        <div className="flex items-center justify-end border-t border-line pt-4">
          <button
            type="button"
            onClick={onClose}
            className={buttonClasses("secondary", "sm")}
          >
            Close
          </button>
        </div>
      </div>
    </dialog>
  );
}
