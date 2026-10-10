"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Checkbox, Divider, FieldError, Input, Label } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import { Building, Check, Mail, User } from "@/components/ui/icons";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Errors = Partial<Record<"fullName" | "workEmail" | "facility" | "password" | "terms", string>>;

const STRENGTH = [
  { label: "Too weak", width: "w-1/5", color: "bg-danger-500" },
  { label: "Weak", width: "w-2/5", color: "bg-danger-500" },
  { label: "Fair", width: "w-3/5", color: "bg-amber-400" },
  { label: "Good", width: "w-4/5", color: "bg-brand-400" },
  { label: "Strong", width: "w-full", color: "bg-success-500" },
];

function scorePassword(password: string) {
  if (!password) return 0;
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) score++;
  return Math.min(score, 4);
}

const inputIcon =
  "pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-ink-faint";

export function SignUpForm() {
  const [errors, setErrors] = useState<Errors>({});
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const strength = useMemo(() => STRENGTH[scorePassword(password)], [password]);

  function validate(values: Record<string, string>, terms: boolean): Errors {
    const next: Errors = {};
    if (!values.fullName?.trim()) next.fullName = "Enter your full name.";
    if (!values.workEmail?.trim()) next.workEmail = "Enter your work email.";
    else if (!EMAIL_RE.test(values.workEmail.trim()))
      next.workEmail = "That email address looks incomplete.";
    if (!values.facility?.trim()) next.facility = "Enter your hospital or clinic name.";
    if (!values.password) next.password = "Choose a password.";
    else if (values.password.length < 8) next.password = "Use at least 8 characters.";
    if (!terms) next.terms = "Please accept the terms to continue.";
    return next;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(null);

    const form = new FormData(event.currentTarget);
    const values = {
      fullName: String(form.get("fullName") ?? ""),
      workEmail: String(form.get("workEmail") ?? ""),
      facility: String(form.get("facility") ?? ""),
      password: String(form.get("password") ?? ""),
    };
    const terms = form.get("terms") === "on";

    const found = validate(values, terms);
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

  const clear = (key: keyof Errors) =>
    setErrors((e) => ({ ...e, [key]: undefined }));

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink">
          Create your account
        </h1>
        <p className="mt-2 text-[0.9375rem] leading-6 text-ink-soft">
          14-day trial. No credit card required.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="fullName">Full name</Label>
          <div className="relative">
            <User className={inputIcon} />
            <Input
              id="fullName"
              name="fullName"
              type="text"
              autoComplete="name"
              placeholder="Dr. Amara Okonkwo"
              className="pl-11"
              invalid={Boolean(errors.fullName)}
              aria-describedby={errors.fullName ? "fullName-error" : undefined}
              onChange={() => clear("fullName")}
            />
          </div>
          {errors.fullName ? (
            <FieldError id="fullName-error">{errors.fullName}</FieldError>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="workEmail">Work email</Label>
          <div className="relative">
            <Mail className={inputIcon} />
            <Input
              id="workEmail"
              name="workEmail"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="you@hospital.org"
              className="pl-11"
              invalid={Boolean(errors.workEmail)}
              aria-describedby={errors.workEmail ? "workEmail-error" : undefined}
              onChange={() => clear("workEmail")}
            />
          </div>
          {errors.workEmail ? (
            <FieldError id="workEmail-error">{errors.workEmail}</FieldError>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="facility">Hospital or clinic</Label>
          <div className="relative">
            <Building className={inputIcon} />
            <Input
              id="facility"
              name="facility"
              type="text"
              autoComplete="organization"
              placeholder="Northgate Health"
              className="pl-11"
              invalid={Boolean(errors.facility)}
              aria-describedby={errors.facility ? "facility-error" : undefined}
              onChange={() => clear("facility")}
            />
          </div>
          {errors.facility ? (
            <FieldError id="facility-error">{errors.facility}</FieldError>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={password}
            invalid={Boolean(errors.password)}
            error={errors.password}
            onChange={(e) => {
              setPassword(e.target.value);
              clear("password");
            }}
          />
          {password && !errors.password ? (
            <div className="flex items-center gap-3">
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-line">
                <div className={`h-full ${strength.width} ${strength.color}`} />
              </div>
              <span className="w-14 text-right text-[0.75rem] text-ink-faint">
                {strength.label}
              </span>
            </div>
          ) : null}
        </div>

        <div className="space-y-2 pt-1">
          <Checkbox
            id="terms"
            name="terms"
            invalid={Boolean(errors.terms)}
            aria-describedby={errors.terms ? "terms-error" : undefined}
            onChange={() => clear("terms")}
          >
            I agree to the{" "}
            <Link href="#" className="text-brand-700 underline underline-offset-2">
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link href="#" className="text-brand-700 underline underline-offset-2">
              Privacy Policy
            </Link>
            , including the{" "}
            <Link href="#" className="text-brand-700 underline underline-offset-2">
              HIPAA
            </Link>{" "}
            Business Associate Agreement.
          </Checkbox>
          {errors.terms ? <FieldError id="terms-error">{errors.terms}</FieldError> : null}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className={buttonClasses("primary", "lg", "w-full")}
        >
          {submitting ? "Creating account…" : "Create account"}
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

      <button type="button" className={buttonClasses("secondary", "md", "w-full")}>
        Continue with Google Workspace
      </button>

      <ul className="mt-7 space-y-2.5">
        {["Full patient record from day one", "Free data migration", "Cancel anytime"].map(
          (item) => (
            <li key={item} className="flex items-center gap-2.5 text-[0.8125rem] text-ink-soft">
              <span className="grid size-4 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700">
                <Check className="size-2.5" strokeWidth={2.6} />
              </span>
              {item}
            </li>
          ),
        )}
      </ul>

      <p className="mt-8 text-center text-[0.875rem] text-ink-soft">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-brand-700 transition-colors hover:text-brand-800">
          Sign in
        </Link>
      </p>
    </div>
  );
}