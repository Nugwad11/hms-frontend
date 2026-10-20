"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { ApiError } from "@/lib/api-problem";
import { buttonClasses } from "@/components/ui/button";
import { FieldError, Label } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import { Check, ShieldCheck } from "@/components/ui/icons";

interface InvitationPreview {
  email: string;
  firstName: string;
  lastName: string;
  facilityName: string;
  roles: string[];
  departmentName: string | null;
  categoryName: string | null;
  expiresAt: string;
}

function AcceptInvitationContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState<InvitationPreview | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!token) {
      setLoadError("No registration token was provided. Please use the activation link sent to your email.");
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function fetchPreview() {
      try {
        const data = await apiFetch<InvitationPreview>(`/invitations/${encodeURIComponent(token!)}`, {
          auth: false,
        });
        if (!cancelled) {
          setPreview(data);
        }
      } catch (err) {
        if (!cancelled) {
          if (err instanceof ApiError && err.status === 404) {
            setLoadError("This registration link is invalid or has already been used.");
          } else if (err instanceof ApiError) {
            setLoadError(err.message);
          } else {
            setLoadError("Failed to load registration details. Please verify your connection.");
          }
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchPreview();

    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);

    if (password.length < 8) {
      setSubmitError("Password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setSubmitError("Passwords do not match.");
      return;
    }

    setSubmitting(true);

    try {
      await apiFetch(`/invitations/${encodeURIComponent(token!)}/accept`, {
        method: "POST",
        body: { password },
        auth: false,
      });

      setSuccess(true);
    } catch (err) {
      if (err instanceof ApiError) {
        setSubmitError(err.message);
      } else if (err instanceof Error) {
        setSubmitError(err.message);
      } else {
        setSubmitError("Failed to activate account. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center space-y-3 py-12 text-center">
        <div className="size-8 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
        <p className="text-sm text-ink-soft">Verifying registration details...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="space-y-6 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-danger-50 text-danger-600">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} className="size-6">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        </div>
        <div className="space-y-2">
          <h1 className="text-xl font-semibold text-ink">Activation Link Expired or Invalid</h1>
          <p className="text-sm text-ink-soft">{loadError}</p>
        </div>
        <div className="pt-2">
          <Link href="/login" className={buttonClasses("secondary", "md")}>
            Return to Login
          </Link>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="space-y-6 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <Check className="size-6" />
        </div>
        <div className="space-y-2">
          <h1 className="text-xl font-semibold text-ink">Account Activated!</h1>
          <p className="text-sm text-ink-soft">
            Your password has been set successfully. You can now log in with your work email:
          </p>
          <p className="font-mono text-sm font-semibold text-ink">{preview?.email}</p>
        </div>
        <div className="pt-2">
          <Link
            href={`/login?email=${encodeURIComponent(preview?.email ?? "")}`}
            className={buttonClasses("primary", "md")}
          >
            Proceed to Login
          </Link>
        </div>
      </div>
    );
  }

  const hasLength = password.length >= 8;
  const hasUpperLower = /[a-z]/.test(password) && /[A-Z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSymbol = /[^a-zA-Z0-9]/.test(password);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          Set up your password
        </h1>
        <p className="text-sm text-ink-soft">
          Welcome to <strong className="text-ink">{preview?.facilityName}</strong>, {preview?.firstName}! Complete your registration by creating a secure password.
        </p>
      </div>

      {/* Profile info badge */}
      <div className="rounded-xl border border-line bg-canvas-alt/50 p-3.5 text-xs text-ink-soft">
        <div className="flex justify-between py-0.5">
          <span className="text-ink-faint">Account email:</span>
          <span className="font-medium text-ink">{preview?.email}</span>
        </div>
        {preview?.departmentName && (
          <div className="flex justify-between py-0.5">
            <span className="text-ink-faint">Department:</span>
            <span className="font-medium text-ink">{preview.departmentName}</span>
          </div>
        )}
        {preview?.roles && preview.roles.length > 0 && (
          <div className="flex justify-between py-0.5">
            <span className="text-ink-faint">Assigned role:</span>
            <span className="font-medium text-ink">{preview.roles.join(", ")}</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="new-password">Password</Label>
          <PasswordInput
            id="new-password"
            name="password"
            autoComplete="new-password"
            placeholder="Create a strong password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirm-password">Confirm Password</Label>
          <PasswordInput
            id="confirm-password"
            name="confirmPassword"
            autoComplete="new-password"
            placeholder="Confirm your password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </div>

        {/* Policy check */}
        <div className="rounded-lg border border-line bg-canvas-alt/30 p-3 text-xs space-y-1.5 text-ink-soft">
          <span className="block font-medium text-ink">Password must contain:</span>
          <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
            <span className={`flex items-center gap-1.5 ${hasLength ? "text-emerald-700 font-medium" : "text-ink-faint"}`}>
              <Check className="size-3.5" /> At least 8 characters
            </span>
            <span className={`flex items-center gap-1.5 ${hasUpperLower ? "text-emerald-700 font-medium" : "text-ink-faint"}`}>
              <Check className="size-3.5" /> Upper &amp; lowercase letters
            </span>
            <span className={`flex items-center gap-1.5 ${hasNumber ? "text-emerald-700 font-medium" : "text-ink-faint"}`}>
              <Check className="size-3.5" /> At least one number
            </span>
            <span className={`flex items-center gap-1.5 ${hasSymbol ? "text-emerald-700 font-medium" : "text-ink-faint"}`}>
              <Check className="size-3.5" /> At least one symbol
            </span>
          </div>
        </div>

        {submitError && (
          <div className="rounded-lg bg-danger-50 p-3 text-xs text-danger-700">
            {submitError}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || !hasLength || !confirmPassword}
          className="w-full inline-flex h-10 items-center justify-center gap-2 rounded-full bg-ink px-4 text-sm font-medium text-canvas transition-colors hover:bg-brand-800 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {submitting ? "Activating account..." : "Set password & activate account"}
        </button>
      </form>
    </div>
  );
}

export default function AcceptInvitationPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center py-12">
          <div className="size-8 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
        </div>
      }
    >
      <AcceptInvitationContent />
    </Suspense>
  );
}
