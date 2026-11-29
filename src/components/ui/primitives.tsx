"use client";

import {
  forwardRef,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import clsx from "clsx";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "subtle";
type Size = "sm" | "md" | "lg";

const btnVariant: Record<Variant, string> = {
  primary:
    "bg-citadel-cyan/15 text-citadel-ice border-citadel-cyan/35 hover:bg-citadel-cyan/25 hover:border-citadel-cyan/55",
  secondary:
    "bg-citadel-steel/80 text-citadel-frost border-citadel-edge/80 hover:border-citadel-blue/40 hover:bg-citadel-steel",
  ghost:
    "bg-transparent text-citadel-mist border-transparent hover:text-citadel-frost hover:bg-white/[0.04]",
  danger:
    "bg-citadel-alert/10 text-citadel-alert border-citadel-alert/35 hover:bg-citadel-alert/20",
  subtle:
    "bg-white/[0.03] text-citadel-mist border-citadel-edge/50 hover:text-citadel-frost hover:border-citadel-edge",
};

const btnSize: Record<Size, string> = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-11 px-5 text-sm gap-2",
};

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  block?: boolean;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    { className, variant = "secondary", size = "md", block, type = "button", ...props },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type={type}
        className={clsx(
          "inline-flex items-center justify-center rounded-[10px] border font-medium",
          "transition-colors duration-200 disabled:pointer-events-none disabled:opacity-40",
          "font-body tracking-wide",
          btnVariant[variant],
          btnSize[size],
          block && "w-full",
          className,
        )}
        {...props}
      />
    );
  },
);

export type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  active?: boolean;
  badge?: number | boolean;
};

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  function IconButton({ className, label, active, badge, children, type = "button", ...props }, ref) {
    const showBadge = typeof badge === "number" ? badge > 0 : !!badge;
    return (
      <button
        ref={ref}
        type={type}
        aria-label={label}
        title={label}
        className={clsx(
          "relative inline-flex h-10 w-10 items-center justify-center rounded-[10px]",
          "border border-transparent text-citadel-mist transition-colors duration-200",
          "hover:border-citadel-edge hover:bg-white/[0.04] hover:text-citadel-frost",
          active && "border-citadel-cyan/30 bg-citadel-cyan/10 text-citadel-cyan",
          className,
        )}
        {...props}
      >
        {children}
        {showBadge && (
          <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-[4px] bg-citadel-cyan px-1 text-[10px] font-semibold text-citadel-void">
            {typeof badge === "number" ? (badge > 99 ? "99+" : badge) : null}
          </span>
        )}
      </button>
    );
  },
);

export function Panel({
  children,
  className,
  padded = true,
}: {
  children: ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return (
    <section
      className={clsx(
        "hud-line hud-edge rounded-[12px] backdrop-blur-md",
        padded && "p-4",
        className,
      )}
    >
      {children}
    </section>
  );
}

export function SectionHeader({
  title,
  subtitle,
  action,
  className,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={clsx("mb-3 flex items-end justify-between gap-3", className)}>
      <div className="min-w-0">
        <h2 className="font-display text-[15px] font-semibold tracking-[0.08em] text-citadel-frost uppercase">
          {title}
        </h2>
        {subtitle && <p className="mt-0.5 text-xs text-citadel-mist">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

type FieldProps = {
  label?: string;
  hint?: string;
  error?: string;
  className?: string;
  children?: ReactNode;
} & (
  | ({ as?: "input" } & InputHTMLAttributes<HTMLInputElement>)
  | ({ as: "textarea" } & TextareaHTMLAttributes<HTMLTextAreaElement>)
);

export function Field({
  label,
  hint,
  error,
  className,
  as = "input",
  children,
  ...props
}: FieldProps) {
  const controlClass = clsx(
    "w-full rounded-[10px] border bg-citadel-abyss/70 px-3 py-2.5 text-sm text-citadel-frost",
    "placeholder:text-citadel-mist/50 outline-none transition-colors",
    "border-citadel-edge/70 focus:border-citadel-cyan/50 focus:ring-1 focus:ring-citadel-cyan/25",
    error && "border-citadel-alert/50 focus:border-citadel-alert/60 focus:ring-citadel-alert/20",
  );

  return (
    <label className={clsx("block space-y-1.5", className)}>
      {label && (
        <span className="block text-[11px] font-medium uppercase tracking-[0.14em] text-citadel-mist">
          {label}
        </span>
      )}
      {children ??
        (as === "textarea" ? (
          <textarea
            className={clsx(controlClass, "min-h-[96px] resize-y")}
            {...(props as TextareaHTMLAttributes<HTMLTextAreaElement>)}
          />
        ) : (
          <input
            className={controlClass}
            {...(props as InputHTMLAttributes<HTMLInputElement>)}
          />
        ))}
      {error ? (
        <span className="block text-xs text-citadel-alert">{error}</span>
      ) : hint ? (
        <span className="block text-xs text-citadel-mist/80">{hint}</span>
      ) : null}
    </label>
  );
}

export function Badge({
  children,
  tone = "cyan",
  className,
}: {
  children: ReactNode;
  tone?: "cyan" | "blue" | "warn" | "alert" | "ok" | "mute" | "amber" | "rose" | "slate";
  className?: string;
}) {
  const tones = {
    cyan: "border-citadel-cyan/30 bg-citadel-cyan/10 text-citadel-cyan",
    blue: "border-citadel-blue/30 bg-citadel-blue/10 text-citadel-blue",
    warn: "border-citadel-warn/30 bg-citadel-warn/10 text-citadel-warn",
    amber: "border-citadel-warn/30 bg-citadel-warn/10 text-citadel-warn",
    alert: "border-citadel-alert/30 bg-citadel-alert/10 text-citadel-alert",
    rose: "border-citadel-alert/30 bg-citadel-alert/10 text-citadel-alert",
    ok: "border-citadel-ok/30 bg-citadel-ok/10 text-citadel-ok",
    mute: "border-citadel-edge bg-citadel-steel/60 text-citadel-mist",
    slate: "border-citadel-edge bg-citadel-steel/60 text-citadel-mist",
  };
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-[6px] border px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em]",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Empty({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={clsx(
        "flex flex-col items-center justify-center px-6 py-12 text-center",
        className,
      )}
    >
      <div className="mb-3 h-px w-10 bg-gradient-to-r from-transparent via-citadel-cyan/50 to-transparent" />
      <p className="font-display text-sm font-medium tracking-[0.1em] text-citadel-frost uppercase">
        {title}
      </p>
      {description && <p className="mt-2 max-w-xs text-sm text-citadel-mist">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Compact empty line used inside panels (children-as-message). */
export function EmptyState({
  children,
  className,
}: {
  children?: ReactNode;
  className?: string;
}) {
  return (
    <p className={clsx("py-2 text-sm text-citadel-mist", className)}>
      {children ?? "—"}
    </p>
  );
}

export function PanelTitle({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <h3
      className={clsx(
        "mb-2 font-display text-[11px] font-semibold uppercase tracking-[0.16em] text-citadel-mist",
        className,
      )}
    >
      {children}
    </h3>
  );
}

export function ProgressBar({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      className={clsx(
        "h-1.5 overflow-hidden rounded-[3px] bg-citadel-steel/80",
        className,
      )}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-[3px] bg-gradient-to-r from-citadel-cyan to-citadel-blue transition-[width] duration-500"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

const controlClass =
  "w-full rounded-[10px] border border-citadel-edge/70 bg-citadel-abyss/70 px-3 py-2.5 text-sm text-citadel-frost placeholder:text-citadel-mist/50 outline-none transition-colors focus:border-citadel-cyan/50 focus:ring-1 focus:ring-citadel-cyan/25";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return <input ref={ref} className={clsx(controlClass, className)} {...props} />;
  },
);

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      className={clsx(controlClass, "min-h-[96px] resize-y", className)}
      {...props}
    />
  );
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className, children, ...props }, ref) {
    return (
      <select ref={ref} className={clsx(controlClass, className)} {...props}>
        {children}
      </select>
    );
  },
);

export function Toggle({
  checked,
  onChange,
  label,
  className,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={label}
      onClick={() => onChange(!checked)}
      className={clsx(
        "flex w-full items-center justify-between gap-3 text-left text-sm text-citadel-frost transition-colors",
        className,
      )}
    >
      {label && <span className="min-w-0 flex-1 leading-snug">{label}</span>}
      <span
        className={clsx(
          "relative h-5 w-9 shrink-0 rounded-[6px] border transition-colors",
          checked
            ? "border-citadel-cyan/50 bg-citadel-cyan/25"
            : "border-citadel-edge bg-citadel-steel/60",
        )}
      >
        <span
          className={clsx(
            "absolute top-0.5 h-3.5 w-3.5 rounded-[4px] bg-citadel-frost transition-transform",
            checked ? "translate-x-4 bg-citadel-cyan" : "translate-x-0.5",
          )}
        />
      </span>
    </button>
  );
}
