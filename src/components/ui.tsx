"use client";

import clsx from "clsx";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";
import type { Agent, KpiKey } from "@/lib/types";

export const cn = clsx;

type Variant = "primary" | "secondary" | "ghost" | "danger" | "ai";
const variants: Record<Variant, string> = {
  primary: "btn-primary text-white",
  secondary: "btn-secondary bg-surface text-ink border border-line hover:border-line-strong hover:bg-subtle",
  ghost: "text-ink-2 hover:bg-subtle",
  danger: "bg-danger text-white hover:opacity-90",
  ai: "btn-ai text-white",
};

export function Button({
  variant = "secondary",
  size = "md",
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md" | "lg" }) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap",
        size === "sm" && "h-8 px-3 text-[13px]",
        size === "md" && "h-10 px-4 text-sm",
        size === "lg" && "h-12 px-5 text-[15px]",
        variants[variant],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export function IconButton({
  label,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-2 hover:bg-subtle transition-colors disabled:opacity-40",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("card-shadow rounded-2xl border border-line/70 bg-surface", className)}>{children}</div>;
}

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: "neutral" | "brand" | "ai" | "warn" | "danger" | "ok";
  className?: string;
  children: ReactNode;
}) {
  const tones = {
    neutral: "bg-subtle text-ink-2",
    brand: "bg-brand-soft text-brand-strong",
    ai: "bg-ai-soft text-ai",
    warn: "bg-warn-soft text-warn",
    danger: "bg-danger-soft text-danger",
    ok: "bg-ok-soft text-ok",
  };
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-medium", tones[tone], className)}>
      {children}
    </span>
  );
}

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-10 w-full rounded-xl border border-line-strong/70 bg-surface px-3 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none",
        className,
      )}
      {...rest}
    />
  );
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "w-full rounded-xl border border-line-strong/70 bg-surface px-3 py-2.5 text-sm leading-relaxed text-ink placeholder:text-muted focus:border-brand focus:outline-none",
        className,
      )}
      {...rest}
    />
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-[13px] font-medium text-ink-2">{label}</span>
      {children}
      {hint && <span className="block text-[12px] text-muted">{hint}</span>}
    </label>
  );
}

export function Avatar({ agent, size = 36, ring }: { agent?: Pick<Agent, "name" | "color">; size?: number; ring?: boolean }) {
  const initials = (agent?.name ?? "?")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");
  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white", ring && "ring-2 ring-surface")}
      style={{ width: size, height: size, background: agent?.color ?? "#94a3b8", fontSize: size * 0.38 }}
      aria-hidden
    >
      {initials}
    </span>
  );
}

export const KPI_COLOR: Record<KpiKey, string> = {
  production: "var(--kpi-production)",
  quality: "var(--kpi-quality)",
  safety: "var(--kpi-safety)",
  morale: "var(--kpi-morale)",
};

export function KpiMeter({ label, value, kpi, delta }: { label: string; value: number; kpi: KpiKey; delta?: number }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between">
        <span className="text-[13px] text-ink-2">{label}</span>
        <span className="flex items-baseline gap-1.5">
          {delta ? (
            <span className={cn("text-[12px] font-semibold", delta > 0 ? "text-ok" : "text-danger")}>
              {delta > 0 ? `+${delta}` : delta}
            </span>
          ) : null}
          <span className="font-mono text-[15px] font-semibold tabular-nums">{value}</span>
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-subtle">
        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${value}%`, background: KPI_COLOR[kpi] }} />
      </div>
    </div>
  );
}

export function Empty({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-line-strong px-6 py-14 text-center">
      {icon && <div className="text-muted">{icon}</div>}
      <div className="font-medium">{title}</div>
      {text && <p className="max-w-sm text-sm text-muted">{text}</p>}
      {action}
    </div>
  );
}

export type BandTone = "teal" | "violet" | "blue" | "amber" | "emerald" | "slate";

export function PageHeader({
  title,
  subtitle,
  actions,
  icon,
  tone = "teal",
  eyebrow,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  icon?: ReactNode;
  tone?: BandTone;
  eyebrow?: string;
}) {
  return (
    <div className={cn("hero-band animate-rise rounded-3xl px-7 py-7 shadow-lg shadow-black/5", `band-${tone}`)}>
      <div className="flex flex-wrap items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          {icon && (
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/30 backdrop-blur">
              {icon}
            </span>
          )}
          <div>
            {eyebrow && <p className="text-[12px] font-medium uppercase tracking-wider text-white/70">{eyebrow}</p>}
            <h1 className="text-[28px] font-semibold tracking-tight">{title}</h1>
            {subtitle && <p className="mt-1 max-w-2xl text-sm text-white/80">{subtitle}</p>}
          </div>
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

/** Small coloured icon tile. */
export const TILE: Record<string, string> = {
  teal: "bg-gradient-to-br from-teal-400 to-cyan-600 text-white shadow-cyan-600/30",
  violet: "bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white shadow-fuchsia-600/30",
  blue: "bg-gradient-to-br from-sky-400 to-blue-600 text-white shadow-blue-600/30",
  amber: "bg-gradient-to-br from-amber-400 to-orange-600 text-white shadow-orange-600/30",
  rose: "bg-gradient-to-br from-rose-400 to-pink-600 text-white shadow-pink-600/30",
  emerald: "bg-gradient-to-br from-emerald-400 to-green-600 text-white shadow-green-600/30",
};

export function IconTile({ tone, size = 40, children }: { tone: keyof typeof TILE | string; size?: number; children: ReactNode }) {
  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center rounded-xl shadow-lg", TILE[tone] ?? TILE.teal)}
      style={{ width: size, height: size }}
    >
      {children}
    </span>
  );
}

export function Typing() {
  return (
    <span className="typing inline-flex gap-1" aria-label="Thinking">
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
    </span>
  );
}

export function Tabs<T extends string>({
  value,
  onChange,
  items,
}: {
  value: T;
  onChange: (v: T) => void;
  items: { value: T; label: string; count?: number }[];
}) {
  return (
    <div role="tablist" className="inline-flex rounded-xl bg-subtle p-1">
      {items.map((it) => (
        <button
          key={it.value}
          role="tab"
          aria-selected={value === it.value}
          onClick={() => onChange(it.value)}
          className={cn(
            "h-8 rounded-lg px-3 text-[13px] font-medium transition-colors",
            value === it.value ? "bg-surface text-brand-strong shadow-sm ring-1 ring-brand/20" : "text-muted hover:text-ink",
          )}
        >
          {it.label}
          {it.count !== undefined && <span className="ml-1.5 text-muted">{it.count}</span>}
        </button>
      ))}
    </div>
  );
}
