"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  Bot,
  Check,
  Cloud,
  CloudOff,
  Database,
  Globe,
  HardDrive,
  Medal,
  PenLine,
  RotateCcw,
  Settings2,
  Building2,
  Sparkles,
  Wand2,
  type LucideIcon,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { LANGS, useT } from "@/lib/i18n";
import { aiStatus, type AiStatus } from "@/lib/ai/client";
import { supabaseEnabled } from "@/lib/supabase/client";
import { useSyncStatus } from "@/lib/supabase/sync";
import { Button, PageHeader, cn } from "@/components/ui";
import { DEFAULT_GRADING, type GradingConfig } from "@/lib/types";
import { SiteProfileCard } from "@/components/admin/SiteProfileCard";
import { confirmDialog } from "@/components/Dialogs";

/** A settings section: coloured icon tile, title and description, then the content. */
function Section({
  id,
  icon: Icon,
  tone,
  title,
  text,
  children,
}: {
  id: string;
  icon: LucideIcon;
  tone: string;
  title: string;
  text?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className="scroll-mt-6 rounded-3xl border border-line bg-surface p-5 shadow-sm transition-shadow hover:shadow-md sm:p-7"
    >
      <div className="flex items-start gap-4 border-b border-line pb-5">
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
          style={{
            background: `color-mix(in srgb, ${tone} 14%, transparent)`,
            color: tone,
          }}
        >
          <Icon size={20} />
        </span>
        <div className="min-w-0">
          <h2 className="text-[17px] font-semibold tracking-tight text-ink">
            {title}
          </h2>
          {text && (
            <p className="mt-0.5 text-[13px] leading-relaxed text-muted">
              {text}
            </p>
          )}
        </div>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export default function SettingsPage() {
  const sync = useSyncStatus();
  const session = useStore((s) => s.session)!;
  const lang = useStore((s) => s.lang);
  const setLang = useStore((s) => s.setLang);
  const resetDemo = useStore((s) => s.resetDemo);
  const t = useT();
  const [ai, setAi] = useState<AiStatus | null>(null);
  useEffect(() => {
    aiStatus().then(setAi);
  }, []);

  const staff = session.role === "admin" || session.role === "educator";
  const synced = sync === "synced";
  const syncText =
    sync === "synced"
      ? "Connected to Supabase. Simulations, agents (with photos), documents and results are shared across devices."
      : sync === "checking"
        ? "Connecting to Supabase…"
        : sync === "error"
          ? "The last change could not be saved to Supabase yet. It will retry automatically."
          : supabaseEnabled
            ? "Data is saved in this browser only. For demo accounts, add SUPABASE_SECRET_KEY to the Vercel project so everyone shares the same data."
            : "Data is saved in this browser only. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to share data across users.";

  return (
    <div className="space-y-6">
      <PageHeader
        tone="slate"
        icon={<Settings2 />}
        eyebrow="Workspace"
        title={t("settings")}
        subtitle="Language, AI connection and demo data."
        stats={[
          {
            label: "Language",
            value: LANGS.find((l) => l.code === lang)?.native ?? lang,
            icon: <Globe />,
          },
          {
            label: "AI",
            value:
              ai === null ? "…" : ai.configured ? "Connected" : "Not connected",
            icon: <Sparkles />,
          },
          ...(staff
            ? [
                {
                  label: "Data",
                  value: synced ? "Shared" : "This browser",
                  icon: synced ? <Cloud /> : <HardDrive />,
                },
              ]
            : []),
        ]}
      >
        <nav aria-label="Settings sections" className="flex flex-wrap gap-1.5">
          {[
            { href: "#language", label: "Language", icon: Globe },
            ...(staff
              ? [{ href: "#grading", label: "Grading", icon: Medal }]
              : []),
            ...(session.role === "admin"
              ? [{ href: "#site", label: "Site profile", icon: Building2 }]
              : []),
            { href: "#ai", label: "AI", icon: Sparkles },
            ...(staff
              ? [{ href: "#data", label: "Data", icon: Database }]
              : []),
          ].map((x) => (
            <a
              key={x.href}
              href={x.href}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/80 px-3.5 text-[13px] font-medium text-ink-2 shadow-sm ring-1 ring-line backdrop-blur transition hover:-translate-y-0.5 hover:text-ink hover:ring-brand/40 dark:bg-zinc-900/60"
            >
              <x.icon size={14} aria-hidden /> {x.label}
            </a>
          ))}
        </nav>
      </PageHeader>

      <div className="min-w-0 space-y-6">
        <Section
          id="language"
          icon={Globe}
          tone="var(--brand)"
          title="Language"
          text="Interface language, AI character language and voice input/output."
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            {LANGS.map((l) => {
              const on = lang === l.code;
              return (
                <button
                  key={l.code}
                  onClick={() => setLang(l.code)}
                  aria-pressed={on}
                  className={cn(
                    "group relative flex flex-col items-start gap-3 rounded-2xl border p-4 text-left transition-all hover:-translate-y-0.5",
                    on
                      ? "border-brand bg-brand-soft/50 shadow-[0_0_0_3px_var(--brand-soft)]"
                      : "border-line hover:border-line-strong hover:bg-subtle/50",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-9 w-9 items-center justify-center rounded-xl font-mono text-[12px] font-semibold uppercase",
                      on
                        ? "bg-brand text-white"
                        : "bg-subtle text-ink-2 group-hover:bg-surface",
                    )}
                  >
                    {l.code}
                  </span>
                  <span>
                    <span className="block text-[14px] font-semibold">
                      {l.native}
                    </span>
                    <span className="block text-[12px] text-muted">
                      {l.label}
                    </span>
                  </span>
                  {on && (
                    <span className="absolute top-3 right-3 flex h-5 w-5 items-center justify-center rounded-full bg-brand text-white">
                      <Check size={12} strokeWidth={3} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </Section>

        {staff && <GradingCard />}

        {session.role === "admin" && <SiteProfileCard />}

        {session.role === "admin" ? (
          <Section
            id="ai"
            icon={Sparkles}
            tone="var(--ai)"
            title="AI"
            text="The model that voices characters, drafts simulations and suggests marks."
          >
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-subtle/50 p-4">
              {ai === null ? (
                <span className="text-[13.5px] text-muted">Checking…</span>
              ) : (
                <span
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-3 py-1 text-[13px] font-semibold",
                    ai.configured
                      ? "bg-ok-soft text-ok"
                      : "bg-warn-soft text-warn",
                  )}
                >
                  <span className="relative flex h-2 w-2">
                    {ai.configured && (
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ok opacity-60" />
                    )}
                    <span
                      className={cn(
                        "relative inline-flex h-2 w-2 rounded-full",
                        ai.configured ? "bg-ok" : "bg-warn",
                      )}
                    />
                  </span>
                  {ai.configured ? "Connected" : "Not connected"}
                </span>
              )}
              {ai?.configured && (
                <span className="rounded-lg border border-line bg-surface px-2.5 py-1 font-mono text-[12.5px] text-ink-2">
                  {ai.model}
                </span>
              )}
              {ai?.configured && ai.region && (
                <span
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-[12.5px] font-medium",
                    ai.eu ? "bg-ok-soft text-ok" : "bg-warn-soft text-warn",
                  )}
                  title="Where AI requests are processed (PRD G06)"
                >
                  {ai.eu
                    ? `EU endpoint · ${ai.region}`
                    : `Region: ${ai.region}`}
                </span>
              )}
            </div>
            {ai?.configured ? (
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {[
                  {
                    icon: Bot,
                    title: "Live characters",
                    text: "Characters answer in their own voice.",
                  },
                  {
                    icon: Wand2,
                    title: "Co-Builder",
                    text: "Drafts tailored simulations.",
                  },
                  {
                    icon: PenLine,
                    title: "Answer checks",
                    text: "Suggests marks your trainers confirm.",
                  },
                ].map((f) => (
                  <div
                    key={f.title}
                    className="rounded-2xl border border-line bg-subtle/40 p-4 transition duration-200 hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-md"
                  >
                    <span className="grid h-9 w-9 place-items-center rounded-xl bg-ai-soft text-ai">
                      <f.icon size={17} />
                    </span>
                    <div className="mt-2 text-[13.5px] font-semibold">
                      {f.title}
                    </div>
                    <div className="mt-0.5 text-[12.5px] text-muted">
                      {f.text}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              ai && (
                <p className="mt-3 text-[13px] text-muted">
                  Set GEMINI_API_KEY on the server (.env.local or Vercel project
                  settings) to voice characters live. Until then, scripted lines
                  and template drafts are used.
                </p>
              )
            )}
          </Section>
        ) : (
          <Section
            id="ai"
            icon={Sparkles}
            tone="var(--ai)"
            title="About the AI"
          >
            <p className="text-[13.5px] leading-relaxed text-ink-2">
              The characters in simulations are AI, not real people. Decisions
              are scored by fixed rules, written answers are checked by AI, and
              a trainer confirms every result.
            </p>
          </Section>
        )}

        {staff && (
          <Section
            id="data"
            icon={Database}
            tone="var(--ok)"
            title="Data"
            text="Where simulations, characters, documents and results are stored."
          >
            <div className="flex items-start gap-3 rounded-2xl border border-line bg-subtle/50 p-4">
              <span
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                  synced
                    ? "bg-ok-soft text-ok"
                    : sync === "error"
                      ? "bg-danger-soft text-danger"
                      : "bg-surface text-muted",
                )}
              >
                {synced ? (
                  <Cloud size={17} />
                ) : sync === "error" ? (
                  <CloudOff size={17} />
                ) : (
                  <HardDrive size={17} />
                )}
              </span>
              <div>
                <div className="text-[13.5px] font-semibold">
                  {synced
                    ? "Shared across devices"
                    : sync === "checking"
                      ? "Connecting…"
                      : sync === "error"
                        ? "Not saved yet"
                        : "This browser only"}
                </div>
                <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">
                  {syncText}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-danger/30 bg-danger-soft/40 p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle
                  size={18}
                  className="mt-0.5 shrink-0 text-danger"
                />
                <div>
                  <div className="text-[13.5px] font-semibold">
                    Reset demo data
                  </div>
                  <p className="mt-0.5 text-[12.5px] text-muted">
                    Deletes everything created since and restores the demo
                    content. This cannot be undone.
                  </p>
                </div>
              </div>
              <Button
                variant="danger"
                onClick={async () =>
                  (await confirmDialog({
                    title: "Reset everything to the demo content?",
                    message:
                      "All simulations, characters, documents and results created since will be deleted. This cannot be undone.",
                    tone: "danger",
                    confirmLabel: "Reset everything",
                  })) && resetDemo()
                }
              >
                <RotateCcw size={15} /> Reset demo data
              </Button>
            </div>
          </Section>
        )}
      </div>
    </div>
  );
}

/** One grading scale for the whole app: debrief, results, classes and the learner home (T4). */
function GradingCard() {
  const grading = useStore((s) => s.grading);
  const setGrading = useStore((s) => s.setGrading);
  const fields: { key: keyof GradingConfig; label: string; color: string }[] = [
    { key: "developing", label: "Developing from", color: "var(--warn)" },
    { key: "competent", label: "Competent from", color: "var(--brand)" },
    { key: "strong", label: "Strong from", color: "var(--ok)" },
    { key: "passMark", label: "Default pass mark", color: "var(--ink)" },
  ];
  const valid =
    grading.developing < grading.competent &&
    grading.competent < grading.strong;
  const bands = [
    {
      label: "Not yet competent",
      from: 0,
      to: grading.developing,
      color: "var(--danger)",
    },
    {
      label: "Developing",
      from: grading.developing,
      to: grading.competent,
      color: "var(--warn)",
    },
    {
      label: "Competent",
      from: grading.competent,
      to: grading.strong,
      color: "var(--brand)",
    },
    { label: "Strong", from: grading.strong, to: 100, color: "var(--ok)" },
  ];
  const isDefault = (
    Object.keys(DEFAULT_GRADING) as (keyof GradingConfig)[]
  ).every((k) => grading[k] === DEFAULT_GRADING[k]);
  return (
    <Section
      id="grading"
      icon={Medal}
      tone="var(--warn)"
      title="Grading"
      text="One scale for debriefs, results, classes and the learner home. A safety-critical breach is always Not yet competent. An assignment's own pass mark wins over the default."
    >
      {/* The scale, drawn to size, with the pass mark */}
      {valid && (
        <div className="relative pt-7 pb-1">
          <div
            className="absolute top-0 -translate-x-1/2 rounded-md bg-ink px-1.5 py-0.5 font-mono text-[11px] font-semibold text-surface"
            style={{ left: `${grading.passMark}%` }}
          >
            pass {grading.passMark}
          </div>
          <div className="flex h-3 overflow-hidden rounded-full">
            {bands.map((b) => (
              <div
                key={b.label}
                style={{
                  width: `${Math.max(0, b.to - b.from)}%`,
                  background: b.color,
                }}
                className="h-full first:rounded-l-full last:rounded-r-full"
              />
            ))}
          </div>
          <div
            className="absolute top-[22px] h-[22px] w-0.5 -translate-x-1/2 rounded-full bg-ink"
            style={{ left: `${grading.passMark}%` }}
          />
          <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-4">
            {bands.map((b) => (
              <div
                key={b.label}
                className="flex items-center gap-2 text-[12.5px]"
              >
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ background: b.color }}
                />
                <span className="truncate font-medium">{b.label}</span>
                <span className="ml-auto font-mono text-[11.5px] text-muted">
                  {b.from}–{b.to === 100 ? 100 : b.to - 1}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {fields.map((f) => (
          <label
            key={f.key}
            className="group rounded-2xl border border-line bg-subtle/40 p-3 transition-colors focus-within:border-brand focus-within:bg-surface"
          >
            <span className="flex items-center gap-1.5 text-[12px] font-medium text-muted">
              <span
                className="h-2 w-2 rounded-full"
                style={{ background: f.color }}
              />
              {f.label}
            </span>
            <input
              type="number"
              min={1}
              max={100}
              value={grading[f.key]}
              onChange={(e) =>
                setGrading({
                  [f.key]: Math.max(
                    1,
                    Math.min(100, Number(e.target.value) || 0),
                  ),
                })
              }
              className="mt-1 w-full bg-transparent font-mono text-[24px] font-semibold tracking-tight text-ink outline-none"
            />
          </label>
        ))}
      </div>
      {!valid && (
        <p
          role="alert"
          className="mt-3 flex items-center gap-1.5 text-[12.5px] text-danger"
        >
          <AlertTriangle size={14} /> Each band must start above the one before
          it.
        </p>
      )}
      <div className="mt-4 flex justify-end">
        <Button
          size="sm"
          variant="ghost"
          disabled={isDefault}
          onClick={() => setGrading(DEFAULT_GRADING)}
        >
          <RotateCcw size={14} /> Reset to 50 / 70 / 85, pass 70
        </Button>
      </div>
    </Section>
  );
}
