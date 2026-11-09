"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { buttonClasses } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import { Building, Check, Mail, User } from "@/components/ui/icons";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const PRESET_THEMES = [
  { name: "Clinical Teal", primary: "#206b6d", accent: "#0c1416" },
  { name: "Ocean Medical", primary: "#1d638a", accent: "#0b1f2e" },
  { name: "Emerald Health", primary: "#1e6b47", accent: "#0c2117" },
  { name: "Royal Indigo", primary: "#4338ca", accent: "#111827" },
  { name: "Ruby Cross", primary: "#9f1239", accent: "#1c0b11" },
  { name: "Slate Modern", primary: "#334155", accent: "#0f172a" },
];

export function OnboardForm() {
  const router = useRouter();

  // Loading & status
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [alreadyConfigured, setAlreadyConfigured] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  // Form Fields
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: Hospital details
  const [hospitalName, setHospitalName] = useState("");
  const [hospitalSlug, setHospitalSlug] = useState("");
  const [country, setCountry] = useState("Nigeria");
  const [currency, setCurrency] = useState("NGN");
  const [timezone, setTimezone] = useState("Africa/Lagos");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");

  // Step 2: Branding & Theme
  const [primaryColor, setPrimaryColor] = useState("#206b6d");
  const [accentColor, setAccentColor] = useState("#0c1416");
  const [logoUrl, setLogoUrl] = useState("");

  // Step 3: Admin credentials
  const [adminFirstName, setAdminFirstName] = useState("");
  const [adminLastName, setAdminLastName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Auto-generate slug as hospital name changes
  useEffect(() => {
    if (hospitalName && !hospitalSlug) {
      const generated = hospitalName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
      setHospitalSlug(generated);
    }
  }, [hospitalName, hospitalSlug]);

  // Check if system already onboarded
  useEffect(() => {
    async function checkStatus() {
      try {
        const res = await fetch("/api/v1/onboard/status");
        if (res.ok) {
          const json = await res.json();
          if (json.data?.isConfigured) {
            setAlreadyConfigured(true);
          }
        }
      } catch {
        // Ignore network errors on check
      } finally {
        setCheckingStatus(false);
      }
    }
    checkStatus();
  }, []);

  function validateStep(s: 1 | 2 | 3): boolean {
    const nextErrors: Record<string, string> = {};

    if (s === 1) {
      if (!hospitalName.trim()) nextErrors.hospitalName = "Enter hospital / facility name.";
      if (email.trim() && !EMAIL_RE.test(email.trim())) {
        nextErrors.email = "Please enter a valid email address.";
      }
    }

    if (s === 2) {
      if (!/^#(?:[0-9a-fA-F]{3}){1,2}$/.test(primaryColor)) {
        nextErrors.primaryColor = "Enter a valid hex color code (e.g. #206b6d).";
      }
      if (!/^#(?:[0-9a-fA-F]{3}){1,2}$/.test(accentColor)) {
        nextErrors.accentColor = "Enter a valid hex color code.";
      }
    }

    if (s === 3) {
      if (!adminFirstName.trim()) nextErrors.adminFirstName = "Enter administrator first name.";
      if (!adminLastName.trim()) nextErrors.adminLastName = "Enter administrator last name.";
      if (!adminEmail.trim()) nextErrors.adminEmail = "Enter administrator work email.";
      else if (!EMAIL_RE.test(adminEmail.trim())) nextErrors.adminEmail = "Invalid email format.";
      if (!adminPassword) nextErrors.adminPassword = "Create a password for the admin account.";
      else if (adminPassword.length < 8) nextErrors.adminPassword = "Password must be at least 8 characters.";
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function handleNext(e: FormEvent) {
    e.preventDefault();
    if (!validateStep(step)) return;
    if (step < 3) {
      setStep((step + 1) as 2 | 3);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorNotice(null);
    if (!validateStep(3)) return;

    setSubmitting(true);
    try {
      const payload = {
        hospitalName: hospitalName.trim(),
        hospitalSlug: hospitalSlug.trim() || undefined,
        country: country.trim() || "Nigeria",
        timezone: timezone.trim() || "Africa/Lagos",
        currency: currency.trim() || "NGN",
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        address: address.trim() || undefined,
        primaryColor,
        accentColor,
        logoUrl: logoUrl.trim() || undefined,
        adminFirstName: adminFirstName.trim(),
        adminLastName: adminLastName.trim(),
        adminEmail: adminEmail.trim().toLowerCase(),
        adminPassword,
      };

      const res = await fetch("/api/v1/onboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const errorDetail = data.detail || data.error?.message || data.title || "Failed to initialize hospital workspace.";
        throw new Error(errorDetail);
      }

      // Success! Session cookies are set; redirect straight to dashboard
      router.replace("/dashboard");
      router.refresh();
    } catch (err: unknown) {
      setErrorNotice(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  if (checkingStatus) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="size-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        <p className="mt-4 text-sm text-ink-soft">Checking system configuration...</p>
      </div>
    );
  }

  if (alreadyConfigured) {
    return (
      <div className="space-y-6 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-success-50 text-success-600">
          <Check className="size-6" />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink">System Already Configured</h1>
          <p className="mt-2 text-sm text-ink-soft">
            This hospital instance has already completed onboarding. Please sign in with your credentials.
          </p>
        </div>
        <Link href="/login" className={buttonClasses("primary", "md", "w-full justify-center")}>
          Go to Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-block rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-brand-700">
          Step {step} of 3
        </span>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">
          {step === 1 && "Hospital Setup"}
          {step === 2 && "Theme & Branding"}
          {step === 3 && "Super Administrator"}
        </h1>
        <p className="mt-1 text-sm text-ink-soft">
          {step === 1 && "Configure the basic details and location of your medical facility."}
          {step === 2 && "Personalize your hospital dashboard with custom color themes and logo."}
          {step === 3 && "Create the primary administrator account to manage your workspace."}
        </p>
      </div>

      {/* Progress pill indicator */}
      <div className="grid grid-cols-3 gap-2">
        <div className={`h-1.5 rounded-full ${step >= 1 ? "bg-brand-500" : "bg-line"}`} />
        <div className={`h-1.5 rounded-full ${step >= 2 ? "bg-brand-500" : "bg-line"}`} />
        <div className={`h-1.5 rounded-full ${step >= 3 ? "bg-brand-500" : "bg-line"}`} />
      </div>

      {errorNotice && (
        <div className="rounded-lg border border-danger-200 bg-danger-50 p-3.5 text-sm text-danger-700">
          {errorNotice}
        </div>
      )}

      {/* STEP 1: HOSPITAL DETAILS */}
      {step === 1 && (
        <form onSubmit={handleNext} className="space-y-4">
          <div>
            <Label htmlFor="hospitalName">Hospital / Clinic Name *</Label>
            <div className="relative mt-1">
              <Building className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint" />
              <Input
                id="hospitalName"
                value={hospitalName}
                onChange={(e) => setHospitalName(e.target.value)}
                placeholder="e.g. St. Jude Specialist Hospital"
                className="pl-9"
                required
              />
            </div>
            {fieldErrors.hospitalName && (
              <FieldError id="hospitalName-error">{fieldErrors.hospitalName}</FieldError>
            )}
          </div>

          <div>
            <Label htmlFor="hospitalSlug">Workspace URL Identifier (Slug)</Label>
            <Input
              id="hospitalSlug"
              value={hospitalSlug}
              onChange={(e) => setHospitalSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
              placeholder="e.g. st-jude-hospital"
              className="mt-1 font-mono text-sm"
            />
            <p className="mt-1 text-xs text-ink-faint">Used for tenant identification and URL routing.</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="country">Country</Label>
              <Input
                id="country"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="currency">Currency Code</Label>
              <Input
                id="currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                placeholder="NGN, USD, EUR..."
                className="mt-1 uppercase"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="phone">Official Phone</Label>
              <Input
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+234 800 000 0000"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="email">Official Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="contact@hospital.com"
                className="mt-1"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="address">Physical Address</Label>
            <Input
              id="address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g. 14 Medical Avenue, Victoria Island"
              className="mt-1"
            />
          </div>

          <button
            type="submit"
            className={buttonClasses("primary", "md", "w-full justify-center mt-2")}
          >
            Continue to Branding & Themes →
          </button>
        </form>
      )}

      {/* STEP 2: THEME & BRANDING */}
      {step === 2 && (
        <form onSubmit={handleNext} className="space-y-5">
          <div>
            <Label htmlFor="theme-presets">Preset Color Themes</Label>
            <div id="theme-presets" className="mt-2 grid grid-cols-2 gap-2">
              {PRESET_THEMES.map((theme) => {
                const isSelected = primaryColor === theme.primary && accentColor === theme.accent;
                return (
                  <button
                    key={theme.name}
                    type="button"
                    onClick={() => {
                      setPrimaryColor(theme.primary);
                      setAccentColor(theme.accent);
                    }}
                    className={`flex items-center gap-2 rounded-lg border p-2.5 text-left text-xs font-medium transition-all ${
                      isSelected
                        ? "border-brand-500 bg-brand-50 text-ink ring-1 ring-brand-500"
                        : "border-line bg-canvas hover:border-line-strong text-ink-soft"
                    }`}
                  >
                    <span
                      className="size-4 shrink-0 rounded-full border border-black/10"
                      style={{ backgroundColor: theme.primary }}
                    />
                    <span className="truncate">{theme.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <div>
              <Label htmlFor="primaryColor">Primary Brand Color</Label>
              <div className="mt-1 flex items-center gap-2">
                <input
                  type="color"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  className="size-9 shrink-0 cursor-pointer rounded border border-line bg-transparent p-0.5"
                />
                <Input
                  id="primaryColor"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  className="font-mono text-xs uppercase"
                />
              </div>
              {fieldErrors.primaryColor && (
                <FieldError id="primaryColor-error">{fieldErrors.primaryColor}</FieldError>
              )}
            </div>

            <div>
              <Label htmlFor="accentColor">Accent / Ink Color</Label>
              <div className="mt-1 flex items-center gap-2">
                <input
                  type="color"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="size-9 shrink-0 cursor-pointer rounded border border-line bg-transparent p-0.5"
                />
                <Input
                  id="accentColor"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="font-mono text-xs uppercase"
                />
              </div>
              {fieldErrors.accentColor && (
                <FieldError id="accentColor-error">{fieldErrors.accentColor}</FieldError>
              )}
            </div>
          </div>

          <div>
            <Label htmlFor="logoUrl">Hospital Logo URL (optional)</Label>
            <Input
              id="logoUrl"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="https://example.com/logo.png"
              className="mt-1 text-sm"
            />
          </div>

          {/* Live Preview Box */}
          <div className="rounded-xl border border-line bg-canvas-alt p-4">
            <span className="text-xs font-semibold text-ink-faint">Live Theme Preview</span>
            <div className="mt-2.5 flex items-center justify-between rounded-lg bg-canvas p-3 shadow-sm border border-line">
              <div className="flex items-center gap-2.5">
                <div
                  className="size-8 rounded-lg flex items-center justify-center text-white font-bold text-xs"
                  style={{ backgroundColor: primaryColor }}
                >
                  {hospitalName.slice(0, 1).toUpperCase() || "H"}
                </div>
                <div>
                  <div className="font-semibold text-sm leading-none" style={{ color: accentColor }}>
                    {hospitalName || "Hospital Name"}
                  </div>
                  <div className="text-[11px] text-ink-faint mt-0.5">Healthcare Portal</div>
                </div>
              </div>
              <button
                type="button"
                className="px-2.5 py-1 text-xs rounded text-white font-medium shadow-xs"
                style={{ backgroundColor: primaryColor }}
              >
                Action
              </button>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className={buttonClasses("ghost", "md", "w-1/3 justify-center")}
            >
              ← Back
            </button>
            <button
              type="submit"
              className={buttonClasses("primary", "md", "flex-1 justify-center")}
            >
              Continue to Admin Setup →
            </button>
          </div>
        </form>
      )}

      {/* STEP 3: SUPER ADMINISTRATOR */}
      {step === 3 && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="adminFirstName">First Name *</Label>
              <div className="relative mt-1">
                <User className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint" />
                <Input
                  id="adminFirstName"
                  value={adminFirstName}
                  onChange={(e) => setAdminFirstName(e.target.value)}
                  placeholder="e.g. John"
                  className="pl-9"
                  required
                />
              </div>
              {fieldErrors.adminFirstName && (
                <FieldError id="adminFirstName-error">{fieldErrors.adminFirstName}</FieldError>
              )}
            </div>

            <div>
              <Label htmlFor="adminLastName">Last Name *</Label>
              <Input
                id="adminLastName"
                value={adminLastName}
                onChange={(e) => setAdminLastName(e.target.value)}
                placeholder="e.g. Doe"
                className="mt-1"
                required
              />
              {fieldErrors.adminLastName && (
                <FieldError id="adminLastName-error">{fieldErrors.adminLastName}</FieldError>
              )}
            </div>
          </div>

          <div>
            <Label htmlFor="adminEmail">Administrator Email *</Label>
            <div className="relative mt-1">
              <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint" />
              <Input
                id="adminEmail"
                type="email"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="admin@hospital.com"
                className="pl-9"
                required
              />
            </div>
            {fieldErrors.adminEmail && (
              <FieldError id="adminEmail-error">{fieldErrors.adminEmail}</FieldError>
            )}
          </div>

          <div>
            <Label htmlFor="adminPassword">Master Password *</Label>
            <PasswordInput
              id="adminPassword"
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="mt-1"
              required
            />
            {fieldErrors.adminPassword && (
              <FieldError id="adminPassword-error">{fieldErrors.adminPassword}</FieldError>
            )}
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setStep(2)}
              className={buttonClasses("ghost", "md", "w-1/3 justify-center")}
            >
              ← Back
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={buttonClasses("primary", "md", "flex-1 justify-center")}
            >
              {submitting ? "Configuring Hospital..." : "Complete Setup & Launch →"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
