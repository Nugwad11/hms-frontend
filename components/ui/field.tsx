import type { InputHTMLAttributes, ReactNode } from "react";

/**
 * Server-safe form primitives. No client state lives here — interactive
 * concerns (password reveal, validation) stay in client components.
 */

const control =
  "w-full rounded-lg border bg-canvas px-3.5 py-2.5 text-[0.9375rem] text-ink placeholder:text-ink-faint/80 transition-colors duration-150 focus:outline-none disabled:bg-canvas-alt disabled:text-ink-faint";

function borderFor(invalid?: boolean) {
  return invalid
    ? "border-danger-500 focus:border-danger-600 focus:ring-4 focus:ring-danger-500/10"
    : "border-line-input hover:border-ink-faint focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10";
}

export function Label({
  htmlFor,
  children,
  className,
}: {
  htmlFor: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className={`block text-[0.8125rem] font-medium text-ink ${className ?? ""}`}
    >
      {children}
    </label>
  );
}

export function Input({
  invalid,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return (
    <input
      aria-invalid={invalid || undefined}
      className={`${control} ${borderFor(invalid)} ${className ?? ""}`}
      {...props}
    />
  );
}

export function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} role="alert" className="text-[0.8125rem] text-danger-600">
      {children}
    </p>
  );
}

export function Checkbox({
  id,
  children,
  className,
  invalid,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  children: ReactNode;
  invalid?: boolean;
}) {
  return (
    <div className={`flex items-start gap-2.5 ${className ?? ""}`}>
      <input
        id={id}
        type="checkbox"
        aria-invalid={invalid || undefined}
        className={`mt-0.5 size-4 shrink-0 cursor-pointer rounded border accent-brand-600 ${
          invalid ? "border-danger-500" : "border-line-input"
        }`}
        {...props}
      />
      <label htmlFor={id} className="cursor-pointer text-[0.8125rem] leading-5 text-ink-soft">
        {children}
      </label>
    </div>
  );
}

export function Divider({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span className="h-px flex-1 bg-line" />
      <span className="text-[0.75rem] uppercase tracking-[0.08em] text-ink-faint">
        {children}
      </span>
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}