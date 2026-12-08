"use client";

import clsx from "clsx";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import type { Agent, KpiKey } from "@/lib/types";

export const cn = clsx;

type Variant = "primary" | "secondary" | "ghost" | "danger" | "ai";
const variants: Record<Variant, string> = {
  primary: "btn-primary text-white",
  secondary:
    "btn-secondary bg-surface text-ink border border-line shadow-sm hover:bg-subtle",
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
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: "sm" | "md" | "lg";
}) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-all disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap",
        size === "sm" && "h-8 px-3 text-[13px]",
        size === "md" && "h-9 px-3.5 text-[13.5px]",
        size === "lg" && "h-11 px-5 text-[14.5px]",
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

export function Card({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "card-shadow rounded-2xl border border-line bg-surface",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: "neutral" | "brand" | "ai" | "warn" | "danger" | "ok" | "overlay";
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
    // On top of a picture: readable whatever the picture or theme.
    overlay: "bg-black/55 text-white backdrop-blur",
  };
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-medium",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Input({
  className,
  ...rest
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none",
        className,
      )}
      {...rest}
    />
  );
}

export function Select({
  className,
  children,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "h-10 w-full rounded-lg border border-line bg-surface px-2.5 text-sm text-ink focus:border-brand focus:outline-none",
        className,
      )}
      {...rest}
    >
      {children}
    </select>
  );
}

export function Textarea({
  className,
  ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-sm leading-relaxed text-ink placeholder:text-muted focus:border-brand focus:outline-none",
        className,
      )}
      {...rest}
    />
  );
}

/** Password field with a button to show or hide what was typed. */
export function PasswordInput({
  className,
  ...rest
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [shown, setShown] = useState(false);
  return (
    <span className="relative block">
      <input
        type={shown ? "text" : "password"}
        className={cn(
          "h-10 w-full rounded-lg border border-line bg-surface pr-11 pl-3 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none",
          className,
        )}
        {...rest}
      />
      <button
        type="button"
        onClick={() => setShown((v) => !v)}
        aria-label={shown ? "Hide password" : "Show password"}
        aria-pressed={shown}
        title={shown ? "Hide password" : "Show password"}
        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-lg text-muted transition hover:text-ink focus-visible:text-ink"
      >
        {shown ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </span>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-[13px] font-medium text-ink-2">{label}</span>
      {children}
      {hint && <span className="block text-[12px] text-muted">{hint}</span>}
    </label>
  );
}

/** Hand-picked looks for the seed characters; any other agent gets one generated from its id. */
const AVATAR_LOOK: Record<string, string> = {
  "ag-jari": "hair=shortCombover&facialHair=shadow&facialHairProbability=100",
  "ag-mika": "hair=cap&facialHairProbability=0",
  "ag-leena": "hair=bobCut&facialHairProbability=0",
  "ag-anna": "hair=straightBun&facialHairProbability=0",
  "ag-pekka": "hair=balding&facialHair=walrus&facialHairProbability=100",
  "ag-sofia": "hair=long&facialHairProbability=0",
  "ag-nikola":
    "hair=buzzcut&facialHair=beardMustache&facialHairProbability=100",
};

type AvatarAgent = Pick<Agent, "name" | "color"> & {
  id?: string;
  title?: string;
  photo?: string;
};

/** Uploaded photo first, otherwise an illustrated avatar (DiceBear "Personas", CC BY 4.0 / free to use). */
export function avatarSrc(agent: AvatarAgent) {
  if (agent.photo) return agent.photo;
  const seed = encodeURIComponent(agent.id ?? agent.name);
  const bg = (agent.color || "#94a3b8").replace("#", "");
  const look = (agent.id && AVATAR_LOOK[agent.id]) || "";
  return `https://api.dicebear.com/9.x/personas/svg?seed=${seed}&backgroundColor=${bg}&eyes=open&mouth=smile,lips${look ? `&${look}` : ""}`;
}

export function Avatar({
  agent,
  size = 36,
  ring,
}: {
  agent?: AvatarAgent;
  size?: number;
  ring?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const label = agent
    ? agent.title
      ? `${agent.name} · ${agent.title}`
      : agent.name
    : undefined;
  if (agent && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatarSrc(agent)}
        alt=""
        title={label}
        width={size}
        height={size}
        loading="lazy"
        onError={() => setFailed(true)}
        className={cn(
          "inline-block shrink-0 rounded-full object-cover",
          ring && "ring-2 ring-surface",
        )}
        style={{ width: size, height: size, background: agent.color }}
      />
    );
  }
  const initials = (agent?.name ?? "?")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");
  return (
    <span
      title={label}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white",
        ring && "ring-2 ring-surface",
      )}
      style={{
        width: size,
        height: size,
        background: agent?.color ?? "#94a3b8",
        fontSize: size * 0.38,
      }}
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

export function KpiMeter({
  label,
  value,
  kpi,
  delta,
}: {
  label: string;
  value: number;
  kpi: KpiKey;
  delta?: number;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between">
        <span className="text-[13px] text-ink-2">{label}</span>
        <span className="flex items-baseline gap-1.5">
          {delta ? (
            <span
              className={cn(
                "text-[12px] font-semibold",
                delta > 0 ? "text-ok" : "text-danger",
              )}
            >
              {delta > 0 ? `+${delta}` : delta}
            </span>
          ) : null}
          <span
            className={cn(
              "font-mono text-[15px] font-semibold tabular-nums",
              value < 40 && "text-danger",
            )}
          >
            {value}
          </span>
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-subtle">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${value}%`,
            background:
              value < 40
                ? "var(--danger, #dc2626)"
                : value < 55
                  ? "var(--warn, #d97706)"
                  : KPI_COLOR[kpi],
          }}
        />
      </div>
    </div>
  );
}

export function Empty({
  icon,
  title,
  text,
  action,
}: {
  icon?: ReactNode;
  title: string;
  text?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-line-strong px-6 py-14 text-center">
      {icon && <div className="text-muted">{icon}</div>}
      <div className="font-medium">{title}</div>
      {text && <p className="max-w-sm text-sm text-muted">{text}</p>}
      {action}
    </div>
  );
}

export type BandTone =
  "teal" | "violet" | "blue" | "amber" | "emerald" | "slate" | "rose";

const HERO: Record<BandTone, { bg: string; dot: string; pill: string }> = {
  blue: {
    bg: "from-indigo-50 via-white to-sky-50 dark:from-indigo-950/50 dark:via-zinc-900 dark:to-sky-950/30",
    dot: "rgb(99_102_241/0.18)",
    pill: "text-indigo-600 ring-indigo-500/20 dark:text-indigo-300",
  },
  violet: {
    bg: "from-violet-50 via-white to-fuchsia-50 dark:from-violet-950/50 dark:via-zinc-900 dark:to-fuchsia-950/25",
    dot: "rgb(139_92_246/0.18)",
    pill: "text-violet-600 ring-violet-500/20 dark:text-violet-300",
  },
  teal: {
    bg: "from-teal-50 via-white to-emerald-50 dark:from-teal-950/45 dark:via-zinc-900 dark:to-emerald-950/25",
    dot: "rgb(20_184_166/0.2)",
    pill: "text-teal-700 ring-teal-500/20 dark:text-teal-300",
  },
  amber: {
    bg: "from-amber-50 via-white to-orange-50 dark:from-amber-950/40 dark:via-zinc-900 dark:to-orange-950/20",
    dot: "rgb(245_158_11/0.2)",
    pill: "text-amber-700 ring-amber-500/25 dark:text-amber-300",
  },
  emerald: {
    bg: "from-emerald-50 via-white to-lime-50 dark:from-emerald-950/45 dark:via-zinc-900 dark:to-lime-950/20",
    dot: "rgb(16_185_129/0.2)",
    pill: "text-emerald-700 ring-emerald-500/20 dark:text-emerald-300",
  },
  rose: {
    bg: "from-rose-50 via-white to-pink-50 dark:from-rose-950/40 dark:via-zinc-900 dark:to-pink-950/20",
    dot: "rgb(244_63_94/0.18)",
    pill: "text-rose-600 ring-rose-500/20 dark:text-rose-300",
  },
  slate: {
    bg: "from-slate-100 via-white to-zinc-50 dark:from-slate-900 dark:via-zinc-900 dark:to-zinc-900",
    dot: "rgb(100_116_139/0.2)",
    pill: "text-slate-700 ring-slate-500/20 dark:text-slate-300",
  },
};

export interface HeroStat {
  label: string;
  value: ReactNode;
  /** Optional small icon shown before the label. */
  icon?: ReactNode;
}

/**
 * Page title block: a soft tinted hero with a pill eyebrow, a large title, the subtitle, the page
 * actions on the right and optional stat tiles underneath.
 */
export function PageHeader({
  title,
  subtitle,
  actions,
  eyebrow,
  icon,
  tone = "blue",
  stats,
  children,
}: {
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
  icon?: ReactNode;
  tone?: BandTone;
  eyebrow?: string;
  stats?: HeroStat[];
  /** Extra content under the stats (filters, tabs) that belongs to the hero. */
  children?: ReactNode;
}) {
  const h = HERO[tone] ?? HERO.blue;
  return (
    <section
      data-page-hero
      className={cn(
        "relative overflow-hidden rounded-3xl border border-line bg-gradient-to-br p-5 sm:p-7",
        h.bg,
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-60 [background-size:22px_22px] [mask-image:linear-gradient(to_left,black,transparent_70%)]"
        style={{ backgroundImage: `radial-gradient(circle at 1px 1px, ${h.dot.replace(/_/g, " ")} 1px, transparent 0)` }}
      />
      <div className="relative flex flex-wrap items-end justify-between gap-5">
        <div className="min-w-0 max-w-2xl">
          {(eyebrow || icon) && (
            <p
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 text-[12.5px] font-medium shadow-sm ring-1 backdrop-blur dark:bg-zinc-900/70 [&_svg]:size-[14px]",
                h.pill,
              )}
            >
              {icon}
              {eyebrow}
            </p>
          )}
          <h1 className="mt-3 text-[26px] font-semibold tracking-tight text-ink sm:text-[30px]">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1.5 text-[14.5px] leading-relaxed text-ink-2">{subtitle}</p>
          )}
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2 [&_button]:shadow-sm">{actions}</div>
        )}
      </div>
      {stats && stats.length > 0 && (
        <dl
          className="relative mt-5 grid gap-3"
          style={{ gridTemplateColumns: `repeat(auto-fit, minmax(140px, 1fr))`, maxWidth: stats.length * 200 }}
        >
          {stats.map((x) => (
            <div
              key={x.label}
              className="rounded-2xl bg-white/80 px-4 py-3 shadow-sm ring-1 ring-line backdrop-blur dark:bg-zinc-900/60"
            >
              <dt className="flex items-center gap-1.5 text-[12.5px] text-muted [&_svg]:size-[13px]">
                {x.icon}
                {x.label}
              </dt>
              <dd className="mt-0.5 text-[22px] font-semibold tabular-nums text-ink">{x.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {children && <div className="relative mt-5">{children}</div>}
    </section>
  );
}

/** Soft tinted icon tile that works in light and dark themes. */
export const TILE: Record<string, string> = {
  teal: "bg-teal-500/12 text-teal-600 dark:text-teal-400",
  violet: "bg-violet-500/12 text-violet-600 dark:text-violet-400",
  blue: "bg-indigo-500/12 text-indigo-600 dark:text-indigo-400",
  amber: "bg-amber-500/14 text-amber-600 dark:text-amber-400",
  rose: "bg-rose-500/12 text-rose-600 dark:text-rose-400",
  emerald: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
  slate: "bg-zinc-500/12 text-zinc-600 dark:text-zinc-300",
};

export function IconTile({
  tone,
  size = 40,
  children,
}: {
  tone: keyof typeof TILE | string;
  size?: number;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-lg",
        TILE[tone] ?? TILE.blue,
      )}
      style={{ width: size, height: size }}
    >
      {children}
    </span>
  );
}

/** Mono delta pill, e.g. ↗ 8.2% */
export function Delta({
  children,
  tone = "ok",
}: {
  children: ReactNode;
  tone?: "ok" | "danger" | "brand" | "neutral";
}) {
  const t = {
    ok: "bg-ok-soft text-ok",
    danger: "bg-danger-soft text-danger",
    brand: "bg-brand-soft text-brand",
    neutral: "bg-subtle text-muted",
  }[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-mono text-[11.5px] font-medium",
        t,
      )}
    >
      {children}
    </span>
  );
}

export function Progress({
  value,
  color = "var(--brand)",
  className,
}: {
  value: number;
  color?: string;
  className?: string;
}) {
  return (
    <div
      className={cn("h-1.5 overflow-hidden rounded-full bg-subtle", className)}
    >
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{
          width: `${Math.max(0, Math.min(100, value))}%`,
          background: color,
        }}
      />
    </div>
  );
}

/** Tiny area sparkline. */
export function Sparkline({
  data,
  color = "var(--ok)",
  width = 84,
  height = 30,
}: {
  data: number[];
  color?: string;
  width?: number;
  height?: number;
}) {
  if (data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const pts = data.map((v, i) => [
    (i / (data.length - 1)) * width,
    height - 2 - ((v - min) / span) * (height - 4),
  ]);
  const line = pts
    .map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`)
    .join(" ");
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="shrink-0 overflow-visible"
    >
      <path
        d={`${line} L${width},${height} L0,${height} Z`}
        fill={color}
        fillOpacity={0.12}
      />
      <path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth="1.6"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Segmented control (All / On track / …). */
export function Segmented<T extends string>({
  value,
  onChange,
  items,
}: {
  value: T;
  onChange: (v: T) => void;
  items: { value: T; label: string }[];
}) {
  return (
    <div className="inline-flex rounded-lg border border-line bg-subtle p-0.5">
      {items.map((it) => (
        <button
          key={it.value}
          onClick={() => onChange(it.value)}
          className={cn(
            "h-7 rounded-md px-2.5 text-[12.5px] font-medium transition-colors",
            value === it.value
              ? "bg-surface text-ink shadow-sm ring-1 ring-line"
              : "text-muted hover:text-ink",
          )}
        >
          {it.label}
        </button>
      ))}
    </div>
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
    <div
      role="tablist"
      className="inline-flex max-w-full overflow-x-auto rounded-lg border border-line bg-subtle p-0.5"
    >
      {items.map((it) => (
        <button
          key={it.value}
          role="tab"
          aria-selected={value === it.value}
          onClick={() => onChange(it.value)}
          className={cn(
            "h-7 shrink-0 whitespace-nowrap rounded-md px-3 text-[13px] font-medium transition-colors",
            value === it.value
              ? "bg-surface text-ink shadow-sm ring-1 ring-line"
              : "text-muted hover:text-ink",
          )}
        >
          {it.label}
          {it.count !== undefined && (
            <span className="ml-1.5 text-muted">{it.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}
