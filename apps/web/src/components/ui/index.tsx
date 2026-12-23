/**
 * Shared UI primitives (owner M1). They match the Figma components of the same name.
 * Change them in their own small PR (team rule 9).
 */
import Link from "next/link";
import { forwardRef } from "react";
import { Icon, type IconName } from "./icon";

export { Icon, type IconName };

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

// ─── Button ──────────────────────────────────────────────────────────────────

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "lg" | "md";

const variants: Record<Variant, string> = {
  primary: "bg-primary text-on-primary hover:bg-primary-hover",
  secondary: "bg-surface text-text border border-field hover:bg-primary-tint",
  ghost: "text-primary hover:bg-primary-tint",
  danger: "bg-out-bg text-out hover:brightness-95",
};

export function buttonClass(variant: Variant = "primary", size: Size = "lg", full = false) {
  return cx(
    "inline-flex items-center justify-center gap-2 rounded-3xl font-semibold transition disabled:opacity-50 disabled:pointer-events-none",
    size === "lg" ? "h-12 px-6 text-base" : "h-11 px-5 text-sm",
    full && "w-full",
    variants[variant],
  );
}

export function Button({
  variant = "primary",
  size = "lg",
  full,
  loading,
  className,
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size; full?: boolean; loading?: boolean }) {
  return (
    <button className={cx(buttonClass(variant, size, full), className)} disabled={loading || rest.disabled} {...rest}>
      {loading && <Spinner />}
      {children}
    </button>
  );
}

export function ButtonLink({
  href,
  variant = "primary",
  size = "lg",
  full,
  className,
  children,
}: { href: string; variant?: Variant; size?: Size; full?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={cx(buttonClass(variant, size, full), className)}>
      {children}
    </Link>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cx("inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent", className)}
    />
  );
}

// ─── Form fields ─────────────────────────────────────────────────────────────

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(
  function Input({ className, invalid, ...rest }, ref) {
    return (
      <input
        ref={ref}
        aria-invalid={invalid || undefined}
        className={cx(
          "h-12 w-full rounded-xl border bg-surface px-4 text-base text-text placeholder:text-muted outline-none transition",
          invalid ? "border-out" : "border-field focus:border-primary",
          className,
        )}
        {...rest}
      />
    );
  },
);

export function Field({
  label,
  hint,
  error,
  htmlFor,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-semibold text-text-2">
        {label}
      </label>
      {children}
      {error ? (
        <p role="alert" className="text-xs text-out">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

// ─── Surfaces ────────────────────────────────────────────────────────────────

export function Card({ className, children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cx("rounded-2xl border border-transparent bg-surface p-4 sm:p-5", className)} {...rest}>
      {children}
    </div>
  );
}

export function IconTile({ name, size = 44, tone = "tint" }: { name: IconName; size?: number; tone?: "tint" | "primary" }) {
  return (
    <span
      className={cx(
        "inline-flex shrink-0 items-center justify-center rounded-xl",
        tone === "primary" ? "bg-primary text-on-primary" : "bg-primary-tint text-primary",
      )}
      style={{ width: size, height: size }}
    >
      <Icon name={name} size={Math.round(size / 2)} />
    </span>
  );
}

// ─── Status chip ─────────────────────────────────────────────────────────────

export type ChipTone = "in" | "low" | "out" | "unc" | "nc";
const chipTone: Record<ChipTone, string> = {
  in: "bg-in-bg text-in",
  low: "bg-low-bg text-low",
  out: "bg-out-bg text-out",
  unc: "bg-unc-bg text-unc",
  nc: "bg-nc-bg text-nc",
};

/** Colour is never the only signal: every chip has a dot and a word. */
export function StatusChip({ tone, wrap, children }: { tone: ChipTone; /** For a sentence instead of a word. */ wrap?: boolean; children: React.ReactNode }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] leading-5 font-semibold", !wrap && "whitespace-nowrap", chipTone[tone])}>
      <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-current" />
      {children}
    </span>
  );
}

// ─── Notice ──────────────────────────────────────────────────────────────────

const noticeTone = {
  info: { cls: "bg-primary-tint text-primary-strong", icon: "info" as const },
  medical: { cls: "bg-low-bg text-low", icon: "alert" as const },
  error: { cls: "bg-out-bg text-out", icon: "alert" as const },
  offline: { cls: "bg-sunken text-text-2", icon: "refresh" as const },
};

export function Notice({ type = "info", children }: { type?: keyof typeof noticeTone; children: React.ReactNode }) {
  const t = noticeTone[type];
  return (
    <div role={type === "error" ? "alert" : "status"} className={cx("flex items-start gap-2.5 rounded-xl px-3.5 py-3 text-sm font-medium", t.cls)}>
      <Icon name={t.icon} size={18} className="mt-0.5" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

// ─── Top bar ─────────────────────────────────────────────────────────────────

/** `backLabel` is needed only with `back`: it is the translated name of the back link. */
type TopBarProps = { title: string } & ({ back: string; backLabel: string } | { back?: undefined; backLabel?: undefined });

export function TopBar({ title, back, backLabel }: TopBarProps) {
  return (
    <header className="flex min-h-14 items-center gap-1 px-2 md:px-0">
      {back && (
        <Link href={back} aria-label={backLabel} className="inline-flex size-11 items-center justify-center rounded-full hover:bg-sunken md:-ms-3">
          <Icon name="chevron-left" size={24} />
        </Link>
      )}
      <h1 className={cx("type-title py-2", !back && "px-2 md:px-0")}>{title}</h1>
    </header>
  );
}
