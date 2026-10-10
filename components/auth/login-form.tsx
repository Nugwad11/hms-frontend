"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Checkbox, Divider, FieldError, Input, Label } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Errors = { email?: string; password?: string };

export function LoginForm() {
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

    const found = validate(email, password);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      // TODO: replace with your auth endpoint (e.g. a server action or route handler).
      await new Promise((resolve) => setTimeout(resolve, 700));
      setNotice("Demo only — no auth backend wired up yet.");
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
          role="status"
          className="mt-4 rounded-lg border border-line bg-canvas-alt px-3.5 py-2.5 text-[0.8125rem] text-ink-soft"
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