import Link from "next/link";

/**
 * Minimal button styling helpers.
 * Use `buttonClasses()` with a `<button>` or a `<Link>` so both stay identical.
 */

type Variant = "primary" | "secondary" | "ghost" | "inverse";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-medium transition-colors duration-150 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-60";

const variants: Record<Variant, string> = {
  primary:
    "bg-ink text-canvas hover:bg-brand-800 active:bg-brand-900 shadow-[0_1px_2px_rgba(12,20,22,0.08)]",
  secondary:
    "border border-line-input bg-canvas text-ink hover:border-ink-faint hover:bg-canvas-alt",
  ghost: "text-ink-soft hover:text-ink hover:bg-canvas-alt",
  inverse:
    "bg-canvas text-ink hover:bg-brand-50 shadow-[0_1px_2px_rgba(12,20,22,0.12)]",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-sm",
  md: "h-11 px-5 text-[0.9375rem]",
  lg: "h-12 px-6 text-base",
};

export function buttonClasses(
  variant: Variant = "primary",
  size: Size = "md",
  className?: string,
) {
  return [base, variants[variant], sizes[size], className]
    .filter(Boolean)
    .join(" ");
}

export function Logo({
  className,
  markOnly = false,
}: {
  className?: string;
  markOnly?: boolean;
}) {
  return (
    <Link
      href="/"
      aria-label="Arida EMR home"
      className={`group inline-flex items-center gap-2.5 ${className ?? ""}`}
    >
      <span className="relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-[0.6rem] bg-ink text-canvas transition-colors group-hover:bg-brand-700">
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="size-[18px]"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.4}
          strokeLinecap="round"
        >
          <path d="M12 5.5v13M5.5 12h13" />
        </svg>
      </span>
      {!markOnly && (
        <span className="text-[0.9375rem] font-semibold tracking-[-0.01em] text-ink">
          Arida EMR
        </span>
      )}
    </Link>
  );
}