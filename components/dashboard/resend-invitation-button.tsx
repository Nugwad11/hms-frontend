"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api-problem";
import { apiFetch } from "@/lib/api";

interface InvitationResponse {
  emailStatus: "accepted" | "not_sent" | "failed";
  temporaryPassword?: string;
}

export function ResendInvitationButton({ userId }: { userId: string }) {
  const router = useRouter();
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [temporaryPassword, setTemporaryPassword] = useState<string | null>(null);

  const resend = async () => {
    setSending(true);
    setMessage(null);
    setFailed(false);
    setTemporaryPassword(null);
    try {
      const result = await apiFetch<InvitationResponse>(
        `/admin/users/${encodeURIComponent(userId)}/invitations`,
        { method: "POST" },
      );
      setMessage(
        result.emailStatus === "accepted"
          ? "SMTP accepted the credentials; inbox delivery is not confirmed."
          : result.emailStatus === "failed"
            ? "Email delivery failed. Use the temporary password below and share it securely."
            : "No email was sent. Check the mail driver configuration.",
      );
      if (!result.temporaryPassword && result.emailStatus !== "accepted") {
        setMessage("No email was sent. Configure SMTP, then retry the activation email.");
      } else if (!result.temporaryPassword && result.emailStatus === "accepted") {
        setMessage("SMTP accepted the invitation; inbox delivery is not confirmed.");
      }
      setTemporaryPassword(result.temporaryPassword ?? null);
      setFailed(result.emailStatus === "failed");
      router.refresh();
    } catch (error) {
      const detail =
        error instanceof ApiError
          ? `${error.message}${error.requestId ? ` (request ${error.requestId})` : ""}`
          : error instanceof Error
            ? error.message
            : "The invitation could not be resent.";
      setMessage(detail);
      setFailed(true);
      router.refresh();
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={resend}
        disabled={sending}
        className="inline-flex h-8 items-center justify-center rounded-full border border-line-input bg-canvas px-3 text-xs font-medium text-ink transition-colors hover:border-ink-faint hover:bg-canvas-alt disabled:cursor-wait disabled:opacity-60"
      >
        {sending ? "Sending..." : "Resend invitation"}
      </button>
      {message && (
        <p role={failed ? "alert" : "status"} className={`max-w-64 text-right text-xs ${failed ? "text-red-700" : "text-ink-soft"}`}>
          {message}
        </p>
      )}
      {temporaryPassword && (
        <div className="max-w-64 rounded-lg border border-warn-300 bg-warn-50 p-2 text-left">
          <p className="text-xs font-medium text-warn-900">One-time temporary password</p>
          <code className="mt-1 block select-all break-all font-mono text-xs text-ink">
            {temporaryPassword}
          </code>
          <p className="mt-1 text-xs text-warn-800">
            Share securely; the user must change it after signing in.
          </p>
        </div>
      )}
    </div>
  );
}
