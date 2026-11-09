import { Check, ShieldCheck } from "@/components/ui/icons";

const points = [
  {
    title: "One shared record",
    body: "Notes, results and orders from every department, in one thread.",
  },
  {
    title: "Access on shift",
    body: "Open the same chart from the ward, the bedside tablet or home.",
  },
  {
    title: "Secure by default",
    body: "Encryption in transit and at rest, with full audit trails.",
  },
];

export function AuthAside() {
  return (
    <aside className="relative hidden overflow-hidden border-l border-line bg-canvas-alt lg:block">
      {/* hairline grid + soft brand glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(12,20,22,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(12,20,22,0.045) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[380px] bg-[radial-gradient(60%_100%_at_50%_0%,rgba(45,134,135,0.13),transparent_70%)]"
      />

      <div className="relative flex h-full flex-col justify-between p-12 xl:p-14">
        <div>
          <p className="text-[0.6875rem] font-medium tracking-[0.12em] text-brand-600 uppercase">
            Arida EMR
          </p>
          <h2 className="mt-6 max-w-sm text-pretty text-[1.75rem] leading-[1.25] font-semibold tracking-[-0.02em] text-ink xl:text-3xl">
            Less charting. More caring.
          </h2>
          <p className="mt-4 max-w-sm text-[0.9375rem] leading-7 text-ink-soft">
            Join 12,000+ clinicians and 400+ facilities running their hospitals on one calm
            system.
          </p>
        </div>

        <ul className="mt-12 space-y-6">
          {points.map((point) => (
            <li key={point.title} className="flex gap-3.5">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700">
                <Check className="size-3.5" />
              </span>
              <div>
                <p className="text-[0.9375rem] font-medium text-ink">{point.title}</p>
                <p className="mt-1 text-[0.875rem] leading-6 text-ink-soft">{point.body}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-12 flex items-center gap-2.5 border-t border-line pt-8 text-[0.8125rem] text-ink-faint">
          <ShieldCheck className="size-4 text-brand-600" />
          HIPAA-ready · SOC 2 Type II · 99.98% uptime
        </div>
      </div>
    </aside>
  );
}