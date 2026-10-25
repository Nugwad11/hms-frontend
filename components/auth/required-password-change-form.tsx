"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { buttonClasses } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/field";
import { ApiError } from "@/lib/api-problem";
import { apiFetch } from "@/lib/api";

export function RequiredPasswordChangeForm() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFieldError(null);

    const form = new FormData(event.currentTarget);
    const currentPassword = String(form.get("currentPassword") ?? "");
    const newPassword = String(form.get("newPassword") ?? "");
    const confirmPassword = String(form.get("confirmPassword") ?? "");
    if (newPassword !== confirmPassword) {
      setFieldError("The new passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch("/auth/change-password", {
        method: "POST",
        body: { currentPassword, newPassword, revokeOtherSessions: true },
      });
      router.replace("/login?passwordChanged=1");
    } catch (cause) {
      const detail =
        cause instanceof ApiError
          ? `${cause.message}${cause.requestId ? ` (request ${cause.requestId})` : ""}`
          : cause instanceof Error
            ? cause.message
            : "Your password could not be changed.";
      setError(detail);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink">Change your password</h1>
        <p className="mt-2 text-[0.9375rem] leading-6 text-ink-soft">
          Your account has a temporary password. Set a new password before continuing.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="currentPassword">Temporary password</Label>
          <Input
            id="currentPassword"
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            required
            disabled={submitting}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="newPassword">New password</Label>
          <Input
            id="newPassword"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            required
            disabled={submitting}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirmPassword">Confirm new password</Label>
          <Input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            disabled={submitting}
          />
          {fieldError && <FieldError id="confirm-password-error">{fieldError}</FieldError>}
        </div>

        {error && (
          <p role="alert" className="rounded-lg border border-danger-200 bg-danger-50 px-3.5 py-2.5 text-[0.8125rem] text-danger-700">
            {error}
          </p>
        )}

        <p className="text-xs leading-5 text-ink-faint">
          Your new password must meet your hospital’s password policy and must not match the temporary password.
        </p>

        <button
          type="submit"
          disabled={submitting}
          className={buttonClasses("primary", "lg", "w-full")}
        >
          {submitting ? "Updating password..." : "Set new password"}
        </button>
      </form>
    </div>
  );
}
