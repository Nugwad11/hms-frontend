import Link from "next/link";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { buttonClasses } from "@/components/ui/button";
import {
  Activity,
  ArrowRight,
  Calendar,
  Chart,
  Check,
  FileText,
  Flask,
  Receipt,
  ShieldCheck,
  Sparkle,
  Users,
} from "@/components/ui/icons";

const GRID =
  "linear-gradient(to right, rgba(12,20,22,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(12,20,22,0.045) 1px, transparent 1px)";

const features = [
  {
    icon: FileText,
    title: "Patient records",
    body: "One longitudinal chart per patient — history, notes, allergies, vitals and documents in a single thread.",
  },
  {
    icon: Calendar,
    title: "Scheduling & triage",
    body: "Smart rosters, waitlists and triage queues that keep every department and bed in sync.",
  },
  {
    icon: Users,
    title: "Clinical collaboration",
    body: "Handover notes, mentions and secure messaging between doctors, nurses and allied health staff.",
  },
  {
    icon: Flask,
    title: "Labs & imaging",
    body: "Order, track and sign off results from connected labs and radiology without leaving the chart.",
  },
  {
    icon: Receipt,
    title: "Billing & claims",
    body: "Insurance eligibility, coding, claims and reconciliation tied directly to the encounter that created them.",
  },
  {
    icon: Chart,
    title: "Analytics & reporting",
    body: "Live dashboards for occupancy, length of stay, revenue cycle and clinical outcomes.",
  },
];

const metrics = [
  { value: "40%", label: "less time on admin" },
  { value: "12k+", label: "clinicians onboard" },
  { value: "99.98%", label: "uptime, last 12 months" },
  { value: "3.2x", label: "faster discharge processing" },
];

const steps = [
  {
    title: "Connect your hospital",
    body: "Bring your departments, clinicians and existing systems online in days, not quarters.",
  },
  {
    title: "Go live department by department",
    body: "Start with one ward or outpatient clinic. Our team migrates data and trains staff alongside you.",
  },
  {
    title: "Run the whole hospital",
    body: "As adoption spreads, Meridian becomes the single source of truth across every site.",
  },
];

const plans = [
  {
    name: "Clinic",
    price: "$79",
    cadence: "/ month",
    blurb: "For single-site practices and outpatient clinics.",
    features: ["Up to 15 staff", "Records & scheduling", "Labs & imaging", "Email support"],
    cta: "Start free",
    highlighted: false,
  },
  {
    name: "Hospital",
    price: "$299",
    cadence: "/ month",
    blurb: "For hospitals running wards, theatre and billing.",
    features: [
      "Unlimited staff",
      "Admissions & bed management",
      "Billing & claims",
      "Analytics dashboards",
      "Priority support",
    ],
    cta: "Start free",
    highlighted: true,
  },
  {
    name: "Enterprise",
    price: "Custom",
    cadence: "",
    blurb: "For health systems across multiple sites.",
    features: [
      "Multi-site & SSO",
      "Custom integrations",
      "On-prem or private cloud",
      "Dedicated success manager",
      "Uptime SLA",
    ],
    cta: "Talk to sales",
    highlighted: false,
  },
];

const faqs = [
  {
    q: "Is Meridian HIPAA compliant?",
    a: "Yes. Meridian is built to HIPAA and SOC 2 Type II standards, with encryption in transit and at rest, granular role-based access, full audit trails and signed BAAs available on every plan.",
  },
  {
    q: "How long does implementation take?",
    a: "Most clinics are live within two weeks. Hospitals typically run a phased rollout starting with a single department, going fully live in six to ten weeks depending on integrations.",
  },
  {
    q: "Can we migrate existing records?",
    a: "Yes. Our team imports patients, appointments, clinical history and billing data from your current system in standard formats — no data entry required on your side.",
  },
  {
    q: "Does Meridian work offline?",
    a: "Clinicians on ward rounds can keep working through network drops. Records sync automatically once connectivity returns, so nothing is lost at the bedside.",
  },
  {
    q: "What does it cost to add more clinicians?",
    a: "Nothing. Plans are priced per site, not per seat, so your nursing and medical teams can be added without additional cost.",
  },
];

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <SiteNav />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-70"
            style={{ backgroundImage: GRID, backgroundSize: "56px 56px" }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(60%_100%_at_50%_0%,rgba(45,134,135,0.10),transparent_70%)]"
          />

          <div className="relative mx-auto w-full max-w-6xl px-6 pt-20 pb-16 sm:pt-28 sm:pb-24">
            <div className="mx-auto max-w-3xl text-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-line bg-canvas/80 px-3 py-1 text-[0.8125rem] text-ink-soft backdrop-blur">
                <ShieldCheck className="size-4 text-brand-600" />
                HIPAA-ready · SOC 2 Type II
              </span>

              <h1 className="mt-7 text-balance text-[2.5rem] leading-[1.08] font-semibold tracking-[-0.03em] text-ink sm:text-6xl">
                Run your hospital on one calm system.
              </h1>

              <p className="mx-auto mt-6 max-w-xl text-pretty text-lg leading-8 text-ink-soft">
                Arida EMR brings patients, clinicians, scheduling, labs, billing and reporting
                into a single secure workspace — so care teams spend less time on admin and
                more time on care.
              </p>

              <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link href="/onboard" className={buttonClasses("primary", "lg")}>
                  Get started free
                  <ArrowRight className="size-[18px]" />
                </Link>
                <Link href="/login" className={buttonClasses("secondary", "lg")}>
                  Log in
                </Link>
              </div>

              <p className="mt-5 text-[0.8125rem] text-ink-faint">
                14-day trial · No credit card · Cancel anytime
              </p>
            </div>
          </div>
        </section>

        {/* Trust strip */}
        <section className="border-y border-line bg-canvas-alt">
          <div className="mx-auto w-full max-w-6xl px-6 py-10">
            <p className="text-center text-[0.8125rem] text-ink-faint">
              Trusted by care teams at 400+ facilities
            </p>
            <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
              {[
                "Northgate Health",
                "St. Aurelia Medical",
                "Lumen Clinics",
                "Vantage Surgical",
                "Cedar Hospitals",
              ].map((name) => (
                <li
                  key={name}
                  className="text-[0.9375rem] font-medium tracking-[-0.01em] text-ink-faint"
                >
                  {name}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-20">
          <div className="mx-auto w-full max-w-6xl px-6 py-20 sm:py-28">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 text-[0.8125rem] font-medium tracking-[0.06em] text-brand-600 uppercase">
                <Sparkle className="size-4" />
                Modules
              </span>
              <h2 className="mt-4 text-balance text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-[2.5rem] sm:leading-[1.15]">
                Everything a hospital needs, nothing it doesn&apos;t.
              </h2>
              <p className="mt-5 text-pretty leading-7 text-ink-soft">
                Six modules that share one patient record. No duplicate data entry, no
                disconnected systems, no swivel-chair charting.
              </p>
            </div>

            <div className="mt-14 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => (
                <div key={feature.title} className="group bg-canvas p-7 transition-colors hover:bg-canvas-alt">
                  <feature.icon className="size-[22px] text-brand-600" />
                  <h3 className="mt-5 text-[1.0625rem] font-semibold tracking-[-0.01em] text-ink">
                    {feature.title}
                  </h3>
                  <p className="mt-2.5 text-[0.9375rem] leading-6 text-ink-soft">
                    {feature.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Metrics */}
        <section id="security" className="scroll-mt-20 border-y border-line bg-canvas-alt">
          <div className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-px overflow-hidden px-6 py-14 sm:grid-cols-4">
            {metrics.map((metric) => (
              <div key={metric.label} className="px-2 text-center">
                <p className="text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-4xl">
                  {metric.value}
                </p>
                <p className="mt-2 text-[0.8125rem] leading-5 text-ink-soft">{metric.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="scroll-mt-20">
          <div className="mx-auto w-full max-w-6xl px-6 py-20 sm:py-28">
            <div className="max-w-2xl">
              <span className="text-[0.8125rem] font-medium tracking-[0.06em] text-brand-600 uppercase">
                Rollout
              </span>
              <h2 className="mt-4 text-balance text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-[2.5rem] sm:leading-[1.15]">
                Live in weeks, not quarters.
              </h2>
            </div>

            <ol className="mt-14 grid gap-10 md:grid-cols-3">
              {steps.map((step, index) => (
                <li key={step.title} className="relative">
                  <div className="flex items-center gap-3">
                    <span className="grid size-7 place-items-center rounded-full border border-line-strong bg-canvas font-mono text-[0.75rem] text-ink-soft">
                      {index + 1}
                    </span>
                    <span aria-hidden="true" className="h-px flex-1 bg-line" />
                  </div>
                  <h3 className="mt-6 text-[1.0625rem] font-semibold tracking-[-0.01em] text-ink">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 text-[0.9375rem] leading-6 text-ink-soft">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Testimonial */}
        <section className="border-y border-line">
          <div className="mx-auto w-full max-w-4xl px-6 py-20 sm:py-24">
            <figure className="text-center">
              <Activity className="mx-auto size-6 text-brand-600" />
              <blockquote className="mt-6 text-pretty text-2xl leading-9 font-medium tracking-[-0.02em] text-ink sm:text-3xl sm:leading-[1.35]">
                “Meridian gave us back an hour a day per ward. Nurses chart at the bedside
                instead of chasing paperwork, and discharge is finally a decision instead of
                a process.”
              </blockquote>
              <figcaption className="mt-8">
                <p className="text-[0.9375rem] font-medium text-ink">Dr. Amara Okonkwo</p>
                <p className="mt-1 text-[0.8125rem] text-ink-faint">
                  Chief Medical Information Officer, Northgate Health
                </p>
              </figcaption>
            </figure>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="scroll-mt-20">
          <div className="mx-auto w-full max-w-6xl px-6 py-20 sm:py-28">
            <div className="mx-auto max-w-2xl text-center">
              <span className="text-[0.8125rem] font-medium tracking-[0.06em] text-brand-600 uppercase">
                Pricing
              </span>
              <h2 className="mt-4 text-balance text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-[2.5rem] sm:leading-[1.15]">
                Priced per site, not per seat.
              </h2>
              <p className="mt-5 text-pretty leading-7 text-ink-soft">
                Add doctors, nurses and allied health staff as you grow. Every plan includes
                the full patient record.
              </p>
            </div>

            <div className="mt-14 grid gap-6 lg:grid-cols-3">
              {plans.map((plan) => (
                <div
                  key={plan.name}
                  className={`flex flex-col rounded-2xl border p-7 ${
                    plan.highlighted
                      ? "border-ink bg-canvas shadow-[0_1px_3px_rgba(12,20,22,0.06)]"
                      : "border-line bg-canvas"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-[0.9375rem] font-semibold text-ink">{plan.name}</h3>
                    {plan.highlighted && (
                      <span className="rounded-full bg-brand-50 px-2.5 py-1 text-[0.6875rem] font-medium tracking-[0.04em] text-brand-700 uppercase">
                        Most popular
                      </span>
                    )}
                  </div>

                  <p className="mt-6 flex items-baseline gap-1.5">
                    <span className="text-4xl font-semibold tracking-[-0.03em] text-ink">
                      {plan.price}
                    </span>
                    {plan.cadence && (
                      <span className="text-[0.875rem] text-ink-faint">{plan.cadence}</span>
                    )}
                  </p>
                  <p className="mt-3 text-[0.875rem] leading-6 text-ink-soft">{plan.blurb}</p>

                  <ul className="mt-7 space-y-3 border-t border-line pt-7">
                    {plan.features.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <Check className="mt-0.5 size-[18px] shrink-0 text-brand-600" />
                        <span className="text-[0.875rem] leading-5 text-ink-soft">{item}</span>
                      </li>
                    ))}
                  </ul>

                  <Link
                    href={plan.name === "Enterprise" ? "/signup" : "/signup"}
                    className={`${buttonClasses(
                      plan.highlighted ? "primary" : "secondary",
                      "md",
                      "mt-8 w-full",
                    )}`}
                  >
                    {plan.cta}
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 border-t border-line bg-canvas-alt">
          <div className="mx-auto w-full max-w-3xl px-6 py-20 sm:py-28">
            <h2 className="text-center text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-[2.5rem] sm:leading-[1.15]">
              Frequently asked
            </h2>

            <div className="mt-12 divide-y divide-line border-y border-line">
              {faqs.map((faq) => (
                <details key={faq.q} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-[0.9375rem] font-medium text-ink marker:hidden">
                    {faq.q}
                    <span className="relative grid size-5 shrink-0 place-items-center text-ink-faint transition-colors group-open:text-ink">
                      <span className="absolute h-px w-3.5 bg-current" />
                      <span className="absolute h-3.5 w-px bg-current transition-transform duration-200 group-open:rotate-90 group-open:opacity-0" />
                    </span>
                  </summary>
                  <p className="mt-3 pr-10 text-[0.9375rem] leading-7 text-ink-soft">{faq.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="bg-ink">
          <div className="relative mx-auto w-full max-w-6xl overflow-hidden px-6 py-20 sm:py-24">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(45%_120%_at_50%_0%,rgba(75,162,163,0.28),transparent_70%)]"
            />
            <div className="relative mx-auto max-w-2xl text-center">
              <h2 className="text-balance text-3xl font-semibold tracking-[-0.02em] text-canvas sm:text-[2.5rem] sm:leading-[1.15]">
                Give your care teams one place to work.
              </h2>
              <p className="mx-auto mt-5 max-w-lg text-pretty leading-7 text-canvas/70">
                Start a 14-day trial and bring your first department live in days. Our team
                handles migration and training.
              </p>
              <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link href="/onboard" className={buttonClasses("inverse", "lg")}>
                  Get started free
                  <ArrowRight className="size-[18px]" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-canvas/20 px-6 text-base font-medium text-canvas transition-colors hover:bg-canvas/10"
                >
                  Log in
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}