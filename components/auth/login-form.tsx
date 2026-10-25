"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Checkbox, Divider, FieldError, Input, Label } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import { login } from "@/lib/api";
import { ApiError } from "@/lib/api-problem";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Errors = { email?: string; password?: string };

/** Only in-app paths are honoured, so `?next=` cannot be an open redirect. */
function safeNext(next: string | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return "/dashboard";
  return next;
}

/** A message that is safe to render for whatever the login call threw. */
function signInMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return "The email address or password is incorrect.";
    if (error.status === 429) return "Too many attempts. Wait a moment and try again.";
    return error.message || "We could not sign you in. Try again.";
  }
  return "We could not reach the server. Check your connection and try again.";
}

export function LoginForm({
  next,
  passwordChanged = false,
}: {
  next?: string;
  passwordChanged?: boolean;
}) {
  const router = useRouter();
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  function validate(email: string, password: string): Errors {
    const next: Errors = {};
    if (!email.trim()) next.email = "Enter your work email.";
    else if (!EMAIL_RE.test(email.trim())) next.email = "That email address looks incomplete.";
    if (!password) next.password = "Enter your password.";
    return next;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(null);

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");
    const remember = form.get("remember") !== null;

    const found = validate(email, password);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      const session = await login({ email: email.trim(), password, remember });
      // Full navigation so the server layout re-reads the fresh session cookie.
      router.replace(session.mustChangePassword ? "/change-password" : safeNext(next));
      router.refresh();
    } catch (error) {
      // Field-level problems (if any) bind to the inputs; the summary always shows.
      const fields = error instanceof ApiError ? error.fieldErrors : undefined;
      if (fields) {
        const nextErrors: Errors = {};
        if (typeof fields.email === "string") nextErrors.email = fields.email;
        if (typeof fields.password === "string") nextErrors.password = fields.password;
        if (Object.keys(nextErrors).length > 0) setErrors(nextErrors);
      }
      setNotice(signInMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink">Welcome back</h1>
        <p className="mt-2 text-[0.9375rem] leading-6 text-ink-soft">
          Sign in to your hospital workspace.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {passwordChanged && (
          <p
            role="status"
            className="rounded-lg border border-success-200 bg-success-50 px-3.5 py-2.5 text-[0.8125rem] text-success-800"
          >
            Password updated. Sign in with your new password to continue.
          </p>
        )}
        <div className="space-y-2">
          <Label htmlFor="email">Work email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@hospital.org"
            invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "email-error" : undefined}
            onChange={() => setErrors((e) => ({ ...e, email: undefined }))}
          />
          {errors.email ? <FieldError id="email-error">{errors.email}</FieldError> : null}
        </div>

        <div className="space-y-2">
          <div className="flex items-baseline justify-between">
            <Label htmlFor="password">Password</Label>
            <Link
              href="#"
              className="text-[0.8125rem] text-brand-700 transition-colors hover:text-brand-800"
            >
              Forgot password?
            </Link>
          </div>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="current-password"
            placeholder="••••••••"
            invalid={Boolean(errors.password)}
            error={errors.password}
            onChange={() => setErrors((e) => ({ ...e, password: undefined }))}
          />
        </div>

        <Checkbox id="remember" name="remember" defaultChecked>
          Keep me signed in on this device
        </Checkbox>

        <button type="submit" disabled={submitting} className={buttonClasses("primary", "lg", "w-full")}>
          {submitting ? "Signing in…" : "Sign in"}
        </button>
      </form>

      {notice ? (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-danger-200 bg-danger-50 px-3.5 py-2.5 text-[0.8125rem] text-danger-700"
        >
          {notice}
        </p>
      ) : null}

      <div className="my-7">
        <Divider>or</Divider>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button type="button" className={buttonClasses("secondary", "md")}>
          Google
        </button>
        <button type="button" className={buttonClasses("secondary", "md")}>
          Microsoft
        </button>
      </div>

      <p className="mt-8 text-center text-[0.875rem] text-ink-soft">
        New to Meridian?{" "}
        <Link href="/signup" className="font-medium text-brand-700 transition-colors hover:text-brand-800">
          Create an account
        </Link>
      </p>
    </div>
  );
}