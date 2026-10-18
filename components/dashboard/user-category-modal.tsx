"use client";

import {
  type FormEvent,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api-problem";
import { buttonClasses } from "@/components/ui/button";
import {
  createUserCategory,
  deleteUserCategory,
  updateUserCategory,
  type UserCategoryRecord,
} from "@/lib/user-categories";

const inputClass =
  "w-full rounded-lg border border-line-input bg-canvas px-3 py-2 text-[0.875rem] text-ink placeholder:text-ink-faint/80 transition-colors focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10 hover:border-ink-faint disabled:bg-canvas-alt disabled:text-ink-faint";

function Field({
  label,
  htmlFor,
  hint,
  required,
  error,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={htmlFor} className="text-xs font-medium text-ink">
          {label}
          {required && <span className="ml-1 text-danger-600">*</span>}
        </label>
        {hint && <span className="text-[0.6875rem] text-ink-faint">{hint}</span>}
      </div>
      {children}
      {error && <p className="text-xs text-danger-600">{error}</p>}
    </div>
  );
}

function slugifyKey(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/^[^a-z]+/, "");
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return `${error.message}${error.requestId ? ` (request ${error.requestId})` : ""}`;
  }
  return error instanceof Error ? error.message : "The request failed. Please try again.";
}

function CategoryForm({
  category,
  onClose,
  onSaved,
}: {
  category?: UserCategoryRecord | null;
  onClose: () => void;
  onSaved?: (category: UserCategoryRecord) => void;
}) {
  const router = useRouter();
  const isEditing = Boolean(category);

  const [name, setName] = useState(category?.name ?? "");
  const [key, setKey] = useState(category?.key ?? "");
  const [description, setDescription] = useState(category?.description ?? "");
  const [active, setActive] = useState(category?.active ?? true);
  const [sortOrder, setSortOrder] = useState<number>(category?.sortOrder ?? 0);

  const [hasManuallyEditedKey, setHasManuallyEditedKey] = useState(Boolean(category?.key));
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const nameId = useId();
  const keyId = useId();
  const descId = useId();
  const orderId = useId();

  const handleNameChange = (val: string) => {
    setName(val);
    if (!isEditing && !hasManuallyEditedKey) {
      setKey(slugifyKey(val));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError("Category name is required.");
      return;
    }

    const trimmedKey = key.trim().toLowerCase();
    if (trimmedKey && !/^[a-z][a-z0-9_]*$/.test(trimmedKey)) {
      setFormError("Key must start with a lowercase letter and contain only letters, digits, or underscores.");
      return;
    }

    setSubmitting(true);
    try {
      if (isEditing && category) {
        const updated = await updateUserCategory(category.id, {
          name: trimmedName,
          key: trimmedKey || undefined,
          description: description.trim() || null,
          active,
          sortOrder,
        });
        onSaved?.(updated);
      } else {
        const created = await createUserCategory({
          name: trimmedName,
          key: trimmedKey || undefined,
          description: description.trim() || null,
          active,
          sortOrder,
        });
        onSaved?.(created);
      }
      router.refresh();
      onClose();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex max-h-[85dvh] flex-col overflow-hidden">
      {/* Header */}
      <div className="flex shrink-0 items-start justify-between border-b border-line px-6 py-5">
        <div>
          <h2 id="category-modal-title" className="text-[1.0625rem] font-semibold text-ink">
            {isEditing ? "Edit user category" : "Add user category"}
          </h2>
          <p className="mt-0.5 text-[0.8125rem] text-ink-soft">
            {isEditing
              ? `Update settings for ${category?.name}.`
              : "Create a staff practice group or employment classification."}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="ml-4 mt-0.5 rounded-full p-1.5 text-ink-faint transition-colors hover:bg-canvas-alt hover:text-ink"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" className="size-5">
            <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L10 11.06l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
          </svg>
        </button>
      </div>

      {/* Body */}
      <div className="space-y-4 overflow-y-auto px-6 py-5 text-left">
        {formError && (
          <div
            role="alert"
            className="rounded-lg border border-danger-200 bg-danger-50 p-3 text-xs text-danger-700"
          >
            {formError}
          </div>
        )}

        <Field label="Category name" htmlFor={nameId} required hint="e.g. Resident Doctor, Specialist, Nurse">
          <input
            id={nameId}
            type="text"
            required
            maxLength={120}
            value={name}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder="e.g. Senior Medical Officer"
            className={inputClass}
            autoFocus
          />
        </Field>

        <Field
          label="Key / Identifier"
          htmlFor={keyId}
          hint="Lowercase code used in reporting and references (e.g. doctor, nurse)"
        >
          <input
            id={keyId}
            type="text"
            maxLength={48}
            value={key}
            onChange={(e) => {
              setHasManuallyEditedKey(true);
              setKey(e.target.value.toLowerCase());
            }}
            placeholder="e.g. senior_medical_officer"
            className={`${inputClass} font-mono text-xs`}
          />
        </Field>

        <Field label="Description" htmlFor={descId} hint="Optional details about duties or scope">
          <textarea
            id={descId}
            rows={3}
            maxLength={500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe who belongs in this user category..."
            className={`${inputClass} resize-none`}
          />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Sort order" htmlFor={orderId} hint="Priority in dropdowns and lists">
            <input
              id={orderId}
              type="number"
              min={0}
              max={100000}
              value={sortOrder}
              onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
              className={inputClass}
            />
          </Field>

          <div className="flex items-center pt-6">
            <label className="flex cursor-pointer select-none items-center gap-2.5 text-xs font-medium text-ink">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="size-4 rounded border-line-input text-brand-600 focus:ring-brand-500/20"
              />
              <span>Active category</span>
            </label>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="flex shrink-0 items-center justify-end gap-2 border-t border-line bg-canvas-alt/40 px-6 py-4">
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          className={buttonClasses("secondary", "sm")}
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting || !name.trim()}
          className={buttonClasses("primary", "sm")}
        >
          {submitting
            ? isEditing
              ? "Saving..."
              : "Creating..."
            : isEditing
              ? "Save changes"
              : "Create category"}
        </button>
      </div>
    </form>
  );
}

export function UserCategoryModal({
  open,
  category,
  onClose,
  onSaved,
}: {
  open: boolean;
  category?: UserCategoryRecord | null;
  onClose: () => void;
  onSaved?: (category: UserCategoryRecord) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open) {
      if (!el.open) el.showModal();
    } else {
      if (el.open) el.close();
    }
  }, [open]);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    const handler = () => onClose();
    el.addEventListener("cancel", handler);
    return () => el.removeEventListener("cancel", handler);
  }, [onClose]);

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent<HTMLDialogElement>) => {
      if (e.target === dialogRef.current) onClose();
    },
    [onClose],
  );

  return (
    <dialog
      ref={dialogRef}
      onClick={handleBackdropClick}
      aria-labelledby="category-modal-title"
      className="m-auto max-h-[90dvh] w-full max-w-lg overflow-hidden rounded-2xl bg-canvas shadow-xl backdrop:bg-ink/40 backdrop:backdrop-blur-[2px] open:flex open:flex-col"
    >
      {open && (
        <CategoryForm
          key={category?.id ?? "new"}
          category={category}
          onClose={onClose}
          onSaved={onSaved}
        />
      )}
    </dialog>
  );
}

export function AddCategoryButton({
  className,
  label = "Add category",
  onSaved,
}: {
  className?: string;
  label?: string;
  onSaved?: (category: UserCategoryRecord) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={className ?? buttonClasses("primary", "sm")}
      >
        {label}
      </button>
      {open && (
        <UserCategoryModal
          open={open}
          onClose={() => setOpen(false)}
          onSaved={onSaved}
        />
      )}
    </>
  );
}

export function EditCategoryButton({
  category,
  className,
  label = "Edit",
  onSaved,
}: {
  category: UserCategoryRecord;
  className?: string;
  label?: string;
  onSaved?: (category: UserCategoryRecord) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          className ??
          "rounded px-2 py-1 text-xs font-medium text-ink-soft transition-colors hover:bg-canvas-alt hover:text-ink"
        }
      >
        {label}
      </button>
      {open && (
        <UserCategoryModal
          open={open}
          category={category}
          onClose={() => setOpen(false)}
          onSaved={onSaved}
        />
      )}
    </>
  );
}

export function DeleteCategoryButton({
  category,
  className,
}: {
  category: UserCategoryRecord;
  className?: string;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async () => {
    setBusy(true);
    setError(null);
    try {
      await deleteUserCategory(category.id);
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
      setConfirming(false);
    }
  };

  if (category.staffCount > 0) {
    return (
      <span
        title="Reassign staff before deleting"
        className="cursor-not-allowed px-2 py-1 text-xs text-ink-faint/60"
      >
        Delete
      </span>
    );
  }

  if (confirming) {
    return (
      <span className="inline-flex items-center gap-1">
        <button
          type="button"
          disabled={busy}
          onClick={handleDelete}
          className="rounded bg-danger-600 px-2 py-0.5 text-xs font-medium text-white hover:bg-danger-700"
        >
          {busy ? "..." : "Confirm"}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => setConfirming(false)}
          className="rounded px-1.5 py-0.5 text-xs text-ink-soft hover:bg-canvas-alt"
        >
          Cancel
        </button>
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className={
          className ??
          "rounded px-2 py-1 text-xs font-medium text-danger-600 transition-colors hover:bg-danger-50 hover:text-danger-800"
        }
      >
        Delete
      </button>
      {error && <span className="text-[0.6875rem] text-danger-600">{error}</span>}
    </>
  );
}

