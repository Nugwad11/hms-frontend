"use client";

import { useState, type InputHTMLAttributes } from "react";
import { FieldError } from "./field";
import { Eye, EyeOff } from "./icons";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  invalid?: boolean;
  error?: string;
};

export function PasswordInput({ invalid, error, ...props }: Props) {
  const [visible, setVisible] = useState(false);
  const errorId = props.id ? `${props.id}-error` : undefined;

  return (
    <div>
      <div className="relative">
        <input
          {...props}
          type={visible ? "text" : "password"}
          aria-invalid={invalid || undefined}
          aria-describedby={error ? errorId : props["aria-describedby"]}
          className={`w-full rounded-lg border bg-canvas py-2.5 pl-3.5 pr-11 text-[0.9375rem] text-ink placeholder:text-ink-faint/80 transition-colors duration-150 focus:outline-none disabled:bg-canvas-alt disabled:text-ink-faint ${
            invalid
              ? "border-danger-500 focus:border-danger-600 focus:ring-4 focus:ring-danger-500/10"
              : "border-line-input hover:border-ink-faint focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10"
          }`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 grid w-11 place-items-center text-ink-faint transition-colors hover:text-ink"
        >
          {visible ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
        </button>
      </div>
      {error ? <FieldError id={errorId as string}>{error}</FieldError> : null}
    </div>
  );
}