"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { nanoid } from "nanoid";
import {
  AlarmClock,
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock,
  FileText,
  Mail,
  Play,
  Plus,
  Scale,
  Server,
  ShieldAlert,
  Timer,
  Trash2,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { aiStatus, type AiStatus } from "@/lib/ai/client";
import {
  BREACH_STEPS,
  breachAlerts,
  defaultRopa,
  fmtLeft,
  timeLeft,
  type BreachAlert,
} from "@/lib/compliance";
import {
  DEFAULT_RETENTION,
  type BreachEntry,
  type DpiaEntry,
  type ProcessingRecord,
  type RetentionRules,
} from "@/lib/types";
import {
  Button,
  Card,
  IconTile,
  Input,
  PageHeader,
  Progress,
  Select,
  TILE,
  Tabs,
  Textarea,
  cn,
} from "@/components/ui";
import { fmtDateTime } from "@/lib/format";
import { confirmDialog } from "@/components/Dialogs";

type Tab = "breaches" | "ropa" | "dpia" | "retention" | "processors";

const now = () => new Date().toISOString();

export default function CompliancePage() {
  const records = useStore((s) => s.compliance);
  const runs = useStore((s) => s.runs);
  const access = useStore((s) => s.access);
  const [tab, setTab] = useState<Tab>("breaches");
  const [ai, setAi] = useState<AiStatus | null>(null);
  useEffect(() => {
    aiStatus().then(setAi);
  }, []);

  const breaches = records.filter((r): r is BreachEntry => r.type === "breach");
  const ropa = records.filter((r): r is ProcessingRecord => r.type === "ropa");
  const dpia = records.filter((r): r is DpiaEntry => r.type === "dpia");
  const alerts = useMemo(
    () => breachAlerts(runs, access, records),
    [runs, access, records],
  );
  const open = breaches.filter((b) => !b.closedAt);

  return (
    <div className="space-y-6">
      <PageHeader
        tone="slate"
        icon={<Scale />}
        eyebrow="Admin"
        title="Privacy & compliance"
        subtitle="Records of processing, data protection impact assessments, the breach log, retention rules and the sub-processors this platform uses."
        stats={[
          {
            label: "Processing records",
            value: ropa.length,
            icon: <FileText />,
          },
          {
            label: "Open breaches",
            value: (
              <span className={open.length ? "text-danger" : undefined}>
                {open.length}
              </span>
            ),
            icon: <AlarmClock />,
          },
          { label: "DPIA risks", value: dpia.length, icon: <ShieldAlert /> },
          {
            label: "Sub-processors",
            value: processorRows(ai).length,
            icon: <Server />,
          },
        ]}
      >
        <div className="max-w-full overflow-x-auto [&_[role=tablist]]:rounded-2xl [&_[role=tablist]]:bg-white/70 [&_[role=tablist]]:p-1 [&_[role=tablist]]:shadow-sm [&_[role=tablist]]:backdrop-blur dark:[&_[role=tablist]]:bg-zinc-900/60 [&_[role=tab]]:h-8 [&_[role=tab]]:rounded-xl [&_[role=tab][aria-selected=true]]:bg-brand [&_[role=tab][aria-selected=true]]:text-white [&_[role=tab][aria-selected=true]]:ring-0 [&_[role=tab][aria-selected=true]_span]:text-white/80">
          <Tabs
            value={tab}
            onChange={setTab}
            items={[
              {
                value: "breaches",
                label: "Breach log",
                count: breaches.length,
              },
              {
                value: "ropa",
                label: "Records of processing",
                count: ropa.length,
              },
              { value: "dpia", label: "DPIA register", count: dpia.length },
              { value: "retention", label: "Retention" },
              { value: "processors", label: "Sub-processors" },
            ]}
          />
        </div>
      </PageHeader>
      {(alerts.length > 0 || open.length > 0) && (
        <div className="grid gap-3 md:grid-cols-2">
          {alerts.length > 0 && (
            <button
              onClick={() => setTab("breaches")}
              className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white px-4 py-3.5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-xl dark:border-amber-900 dark:from-amber-950/40 dark:to-zinc-900"
            >
              <IconTile tone="amber" size={38}>
                <Bell size={18} />
              </IconTile>
              <span className="text-[13.5px] text-ink">
                <b>{alerts.length}</b> possible breach
                {alerts.length === 1 ? "" : "es"} detected automatically. Review
                and decide.
              </span>
            </button>
          )}
          {open.length > 0 && (
            <button
              onClick={() => setTab("breaches")}
              className="flex items-center gap-3 rounded-2xl border border-rose-200 bg-gradient-to-br from-rose-50 to-white px-4 py-3.5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-xl dark:border-rose-900 dark:from-rose-950/40 dark:to-zinc-900"
            >
              <IconTile tone="rose" size={38}>
                <AlarmClock size={18} />
              </IconTile>
              <span className="text-[13.5px] text-ink">
                <b>{open.length}</b> open breach{open.length === 1 ? "" : "es"}{" "}
                · next deadline{" "}
                {fmtLeft(Math.min(...open.map((b) => timeLeft(b))))}
              </span>
            </button>
          )}
        </div>
      )}
      {tab === "breaches" && <Breaches breaches={breaches} alerts={alerts} />}
      {tab === "ropa" && <Ropa rows={ropa} ai={ai} />}
      {tab === "dpia" && <Dpia rows={dpia} />}
      {tab === "retention" && <Retention />}
      {tab === "processors" && <Processors ai={ai} />}
    </div>
  );
}

// ------------------------------------------------------------------ breaches (PRD G10)

function Breaches({
  breaches,
  alerts,
}: {
  breaches: BreachEntry[];
  alerts: BreachAlert[];
}) {
  const save = useStore((s) => s.saveCompliance);
  const controller = useStore((s) => s.controllerContact);
  const setController = useStore((s) => s.setControllerContact);
  const [, tick] = useState(0);
  useEffect(() => {
    const iv = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(iv);
  }, []);

  function create(a?: BreachAlert) {
    const at = now();
    save({
      id: `br-${nanoid(8)}`,
      type: "breach",
      title: a?.title ?? "New incident",
      detectedAt: a?.at ?? at,
      source: a ? "automatic" : "reported",
      description: a?.detail ?? "",
      data: "",
      people: "",
      severity: a?.severity ?? "high",
      steps: a ? { alertKey: a.key } : {},
      updatedAt: at,
    });
  }
  const sorted = [...breaches].sort(
    (a, b) =>
      Number(!!a.closedAt) - Number(!!b.closedAt) ||
      b.detectedAt.localeCompare(a.detectedAt),
  );

  return (
    <div className="space-y-5">
      <Card className="overflow-hidden p-0">
        <div className="flex flex-wrap items-start justify-between gap-5 p-5">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3">
              <IconTile tone="rose" size={36}>
                <ShieldAlert size={17} />
              </IconTile>
              <div className="text-[15px] font-semibold text-ink">
                Breach procedure
              </div>
            </div>
            <p className="mt-2 text-[13px] text-muted">
              The 72-hour clock starts when a breach is detected. The platform
              tells the data controller; the controller decides whether to
              notify the supervisory authority and the people affected.
            </p>
            <ol className="mt-3 space-y-1.5 text-[13px] text-ink-2">
              {BREACH_STEPS.map((s, i) => (
                <li key={s.id} className="flex items-start gap-2.5">
                  <span
                    aria-hidden
                    className="mt-px inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-subtle text-[11px] font-semibold text-ink-2 ring-1 ring-line"
                  >
                    {i + 1}
                  </span>
                  {s.label}
                </li>
              ))}
            </ol>
          </div>
          <div className="w-full rounded-2xl bg-subtle px-4 py-3.5 sm:max-w-xs">
            <label
              htmlFor="controller"
              className="text-[12px] font-medium text-muted"
            >
              Data controller contact (email)
            </label>
            <Input
              id="controller"
              value={controller}
              onChange={(e) => setController(e.target.value)}
              placeholder="dpo@institution.example"
              className="mt-1"
            />
            <Button
              className="mt-3 w-full justify-center shadow-md shadow-brand/25"
              variant="primary"
              onClick={() => create()}
            >
              <Plus size={15} /> Report a breach
            </Button>
          </div>
        </div>
      </Card>

      {alerts.length > 0 && (
        <Card className="overflow-hidden p-0">
          <div className="flex items-center gap-3 border-b border-line bg-subtle/40 px-5 py-3 text-[14px] font-semibold text-ink">
            <IconTile tone="amber" size={32}>
              <Bell size={16} />
            </IconTile>
            Detected automatically
          </div>
          <ul className="divide-y divide-line">
            {alerts.map((a) => (
              <li
                key={a.key}
                className="flex flex-wrap items-center gap-3 px-5 py-3 transition-colors hover:bg-subtle/40"
              >
                <Pill tone={a.severity === "high" ? "rose" : "amber"}>
                  {a.severity}
                </Pill>
                <div className="min-w-0 flex-1">
                  <div className="text-[13.5px] font-medium">{a.title}</div>
                  <div className="text-[12.5px] text-muted">
                    {fmtDateTime(a.at)} · {a.detail}
                  </div>
                </div>
                <Button size="sm" onClick={() => create(a)}>
                  Open breach record
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {sorted.length === 0 ? (
        <EmptyNote icon={<CheckCircle2 size={20} />} tone="emerald">
          No breaches recorded.
        </EmptyNote>
      ) : (
        sorted.map((b) => (
          <BreachCard key={b.id} b={b} controller={controller} />
        ))
      )}
    </div>
  );
}

function BreachCard({ b, controller }: { b: BreachEntry; controller: string }) {
  const save = useStore((s) => s.saveCompliance);
  const remove = useStore((s) => s.deleteCompliance);
  const set = (patch: Partial<BreachEntry>) =>
    save({ ...b, ...patch, updatedAt: now() });
  const left = timeLeft(b);
  const closed = !!b.closedAt;
  const subject = `Personal data breach: ${b.title}`;
  const body = [
    `A possible personal-data breach was detected on the 4SiM platform.`,
    ``,
    `Detected: ${fmtDateTime(b.detectedAt)} (72-hour deadline: ${fmtDateTime(new Date(Date.parse(b.detectedAt) + 72 * 3_600_000).toISOString())})`,
    `What happened: ${b.description || "-"}`,
    `Data concerned: ${b.data || "-"}`,
    `People affected: ${b.people || "-"}`,
    `Severity: ${b.severity}`,
    ``,
    `Steps taken so far:`,
    ...BREACH_STEPS.filter((s) => b.steps[s.id]).map(
      (s) => `- ${s.label}: ${b.steps[s.id]}`,
    ),
  ].join("\n");
  const mailto = `mailto:${encodeURIComponent(controller)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return (
    <Card
      className={cn(
        "relative overflow-hidden p-5 transition hover:border-brand/40 hover:shadow-xl hover:shadow-brand/5",
        closed && "opacity-75",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-0 left-0 w-1",
          closed ? "bg-emerald-500" : left < 0 ? "bg-rose-600" : "bg-amber-500",
        )}
      />
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <Input
            value={b.title}
            onChange={(e) => set({ title: e.target.value })}
            aria-label="Title"
            className="h-9 text-[15px] font-semibold"
          />
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12.5px] text-muted">
            <span>Detected {fmtDateTime(b.detectedAt)}</span>
            <Pill tone="slate">
              {b.source === "automatic" ? "detected automatically" : "reported"}
            </Pill>
            <span className="w-32">
              <Select
                value={b.severity}
                onChange={(e) =>
                  set({ severity: e.target.value as BreachEntry["severity"] })
                }
                aria-label="Severity"
                className="h-7 text-[12px]"
              >
                <option value="high">High risk</option>
                <option value="low">Low risk</option>
              </Select>
            </span>
          </div>
        </div>
        {closed ? (
          <Pill tone="emerald">
            <CheckCircle2 size={12} /> Closed {fmtDateTime(b.closedAt!)}
          </Pill>
        ) : (
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px] font-semibold",
              left < 0
                ? "bg-danger text-white"
                : left < 24 * 3_600_000
                  ? "bg-danger-soft text-danger"
                  : "bg-warn-soft text-warn",
            )}
          >
            <Clock size={13} /> {fmtLeft(left)}
          </span>
        )}
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <label className="text-[12px] font-medium text-muted md:col-span-3">
          What happened
          <Textarea
            value={b.description}
            onChange={(e) => set({ description: e.target.value })}
            rows={2}
            className="mt-1"
          />
        </label>
        <label className="text-[12px] font-medium text-muted">
          Data concerned
          <Input
            value={b.data}
            onChange={(e) => set({ data: e.target.value })}
            placeholder="e.g. chat messages, names"
            className="mt-1"
          />
        </label>
        <label className="text-[12px] font-medium text-muted">
          People affected
          <Input
            value={b.people}
            onChange={(e) => set({ people: e.target.value })}
            placeholder="e.g. 12 learners of class B"
            className="mt-1"
          />
        </label>
      </div>
      <div className="mt-4 space-y-1 rounded-2xl bg-subtle/60 p-3">
        {BREACH_STEPS.map((s) => (
          <div
            key={s.id}
            className="flex flex-wrap items-center gap-2 rounded-xl px-2 py-1 transition-colors hover:bg-surface"
          >
            <input
              type="checkbox"
              id={`${b.id}-${s.id}`}
              checked={b.steps[s.id] != null}
              onChange={(e) =>
                set({
                  steps: {
                    ...b.steps,
                    [s.id]: e.target.checked
                      ? `done ${fmtDateTime(now())}`
                      : undefined,
                  },
                })
              }
            />
            <label
              htmlFor={`${b.id}-${s.id}`}
              className="min-w-[260px] flex-1 text-[13px]"
            >
              {s.label}
            </label>
            {b.steps[s.id] != null && (
              <Input
                value={b.steps[s.id] ?? ""}
                onChange={(e) =>
                  set({ steps: { ...b.steps, [s.id]: e.target.value } })
                }
                aria-label={`Note: ${s.label}`}
                className="h-8 w-full max-w-sm text-[12.5px]"
              />
            )}
          </div>
        ))}
      </div>
      <div className="-mx-5 mt-4 -mb-5 flex flex-wrap items-center gap-2 border-t border-line bg-subtle/40 px-5 py-3">
        <a
          href={controller ? mailto : undefined}
          aria-disabled={!controller}
          title={controller ? undefined : "Add the controller's email first"}
        >
          <Button
            size="sm"
            disabled={!controller}
            onClick={() =>
              set({
                controllerNotifiedAt: b.controllerNotifiedAt ?? now(),
                steps: {
                  ...b.steps,
                  controller: b.steps.controller ?? `email to ${controller}`,
                },
              })
            }
          >
            <Mail size={14} /> Notify the controller
          </Button>
        </a>
        <Stamp
          label="Controller notified"
          at={b.controllerNotifiedAt}
          onSet={(v) => set({ controllerNotifiedAt: v })}
        />
        <Stamp
          label="Authority notified"
          at={b.authorityNotifiedAt}
          onSet={(v) => set({ authorityNotifiedAt: v })}
        />
        <Stamp
          label="People notified"
          at={b.subjectsNotifiedAt}
          onSet={(v) => set({ subjectsNotifiedAt: v })}
        />
        <span className="ml-auto flex gap-2">
          <Button
            size="sm"
            variant={closed ? "secondary" : "primary"}
            onClick={() => set({ closedAt: closed ? undefined : now() })}
          >
            {closed ? "Reopen" : "Close"}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="text-danger"
            onClick={async () =>
              (await confirmDialog({
                title: "Delete this breach record?",
                message: "The breach log should normally be kept as evidence.",
                tone: "danger",
                confirmLabel: "Delete",
              })) && remove(b.id)
            }
          >
            <Trash2 size={14} />
          </Button>
        </span>
      </div>
    </Card>
  );
}

function Stamp({
  label,
  at,
  onSet,
}: {
  label: string;
  at?: string;
  onSet: (v: string | undefined) => void;
}) {
  return (
    <button
      onClick={() => onSet(at ? undefined : now())}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium transition",
        at
          ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
          : "border-line bg-surface text-muted hover:border-brand/40 hover:text-ink",
      )}
      title={at ? "Click to clear" : "Click when done"}
    >
      <span
        aria-hidden
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          at ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-600",
        )}
      />
      {at ? `${label} ${fmtDateTime(at)}` : `${label}?`}
    </button>
  );
}

// ------------------------------------------------------------------ RoPA (PRD G09)

const ROPA_FIELDS: [keyof ProcessingRecord, string][] = [
  ["purpose", "Purpose"],
  ["data", "Personal data"],
  ["subjects", "Data subjects"],
  ["lawfulBasis", "Lawful basis"],
  ["recipients", "Recipients / processors"],
  ["retention", "Retention"],
  ["safeguards", "Safeguards"],
];

function Ropa({ rows, ai }: { rows: ProcessingRecord[]; ai: AiStatus | null }) {
  const save = useStore((s) => s.saveCompliance);
  const remove = useStore((s) => s.deleteCompliance);
  const blank = (): ProcessingRecord => ({
    id: `ropa-${nanoid(6)}`,
    type: "ropa",
    purpose: "",
    data: "",
    subjects: "",
    lawfulBasis: "",
    recipients: "",
    retention: "",
    safeguards: "",
    updatedAt: now(),
  });
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button
          variant="primary"
          className="shadow-md shadow-brand/25"
          onClick={() => save(blank())}
        >
          <Plus size={15} /> Add a processing activity
        </Button>
        {rows.length === 0 && (
          <Button
            onClick={() =>
              defaultRopa(now(), {
                provider: ai?.provider,
                region: ai?.region,
              }).forEach(save)
            }
          >
            <Scale size={15} /> Fill in what this platform does
          </Button>
        )}
      </div>
      {rows.length === 0 && (
        <EmptyNote icon={<FileText size={20} />} tone="slate">
          No records yet. Start from what the platform does, then adjust to your
          institution.
        </EmptyNote>
      )}
      {rows.map((r) => (
        <Card
          key={r.id}
          className="overflow-hidden p-5 transition hover:border-brand/40 hover:shadow-xl hover:shadow-brand/5"
        >
          <div className="mb-4 flex items-center gap-3">
            <IconTile tone="slate" size={34}>
              <FileText size={16} />
            </IconTile>
            <span className="truncate text-[14.5px] font-semibold text-ink">
              {r.purpose || "Processing activity"}
            </span>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {ROPA_FIELDS.map(([k, label]) => (
              <label
                key={k}
                className={cn(
                  "text-[12px] font-medium text-muted",
                  k === "purpose" && "md:col-span-2",
                )}
              >
                {label}
                <Input
                  value={String(r[k] ?? "")}
                  onChange={(e) =>
                    save({ ...r, [k]: e.target.value, updatedAt: now() })
                  }
                  className="mt-1"
                />
              </label>
            ))}
          </div>
          <div className="-mx-5 mt-4 -mb-5 flex items-center justify-between border-t border-line bg-subtle/40 px-5 py-2.5 text-[12px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Clock size={12} /> Updated {fmtDateTime(r.updatedAt)}
            </span>
            <Button
              size="sm"
              variant="ghost"
              className="text-danger"
              onClick={async () =>
                (await confirmDialog({
                  title: "Delete this record?",
                  message: "It is removed from the register.",
                  tone: "danger",
                  confirmLabel: "Delete",
                })) && remove(r.id)
              }
            >
              <Trash2 size={14} /> Delete
            </Button>
          </div>
        </Card>
      ))}
    </div>
  );
}

// ------------------------------------------------------------------ DPIA register (PRD G09)

const LEVEL = ["", "Low", "Medium", "High"];

function Dpia({ rows }: { rows: DpiaEntry[] }) {
  const save = useStore((s) => s.saveCompliance);
  const remove = useStore((s) => s.deleteCompliance);
  const add = () =>
    save({
      id: `dpia-${nanoid(6)}`,
      type: "dpia",
      risk: "",
      likelihood: 2,
      impact: 2,
      mitigation: "",
      owner: "",
      status: "open",
      updatedAt: now(),
    });
  return (
    <div className="space-y-4">
      <Button
        variant="primary"
        className="shadow-md shadow-brand/25"
        onClick={add}
      >
        <Plus size={15} /> Add a risk
      </Button>
      {rows.length === 0 && (
        <EmptyNote icon={<ShieldAlert size={20} />} tone="slate">
          No risks recorded yet.
        </EmptyNote>
      )}
      {rows.map((r) => {
        const score = r.likelihood * r.impact;
        const set = (p: Partial<DpiaEntry>) =>
          save({ ...r, ...p, updatedAt: now() });
        return (
          <Card
            key={r.id}
            className="overflow-hidden p-5 transition hover:border-brand/40 hover:shadow-xl hover:shadow-brand/5"
          >
            <div className="flex flex-wrap items-start gap-3">
              <label className="min-w-0 flex-1 basis-[220px] text-[12px] font-medium text-muted">
                Risk to the people concerned
                <Textarea
                  value={r.risk}
                  onChange={(e) => set({ risk: e.target.value })}
                  rows={2}
                  className="mt-1"
                />
              </label>
              <div className="mt-5 flex w-28 flex-col items-end gap-1.5">
                <Pill
                  tone={score >= 6 ? "rose" : score >= 3 ? "amber" : "emerald"}
                >
                  Risk {score}/9
                </Pill>
                <Progress
                  value={(score / 9) * 100}
                  color={
                    score >= 6
                      ? "var(--danger, #dc2626)"
                      : score >= 3
                        ? "var(--warn, #d97706)"
                        : "var(--ok)"
                  }
                  className="w-full"
                />
              </div>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-4">
              <label className="text-[12px] font-medium text-muted">
                Likelihood
                <Select
                  value={r.likelihood}
                  onChange={(e) =>
                    set({ likelihood: Number(e.target.value) as 1 | 2 | 3 })
                  }
                  className="mt-1"
                >
                  {[1, 2, 3].map((n) => (
                    <option key={n} value={n}>
                      {LEVEL[n]}
                    </option>
                  ))}
                </Select>
              </label>
              <label className="text-[12px] font-medium text-muted">
                Impact
                <Select
                  value={r.impact}
                  onChange={(e) =>
                    set({ impact: Number(e.target.value) as 1 | 2 | 3 })
                  }
                  className="mt-1"
                >
                  {[1, 2, 3].map((n) => (
                    <option key={n} value={n}>
                      {LEVEL[n]}
                    </option>
                  ))}
                </Select>
              </label>
              <label className="text-[12px] font-medium text-muted">
                Owner
                <Input
                  value={r.owner}
                  onChange={(e) => set({ owner: e.target.value })}
                  className="mt-1"
                />
              </label>
              <label className="text-[12px] font-medium text-muted">
                Status
                <Select
                  value={r.status}
                  onChange={(e) =>
                    set({ status: e.target.value as DpiaEntry["status"] })
                  }
                  className="mt-1"
                >
                  <option value="open">Open</option>
                  <option value="mitigated">Mitigated</option>
                  <option value="accepted">Accepted</option>
                </Select>
              </label>
              <label className="text-[12px] font-medium text-muted sm:col-span-3">
                Measures
                <Input
                  value={r.mitigation}
                  onChange={(e) => set({ mitigation: e.target.value })}
                  className="mt-1"
                />
              </label>
              <label className="text-[12px] font-medium text-muted">
                Review by
                <Input
                  type="date"
                  value={r.reviewBy ?? ""}
                  onChange={(e) =>
                    set({ reviewBy: e.target.value || undefined })
                  }
                  className="mt-1"
                />
              </label>
            </div>
            <div className="-mx-5 mt-4 -mb-5 flex justify-end border-t border-line bg-subtle/40 px-5 py-2.5">
              <Button
                size="sm"
                variant="ghost"
                className="text-danger"
                onClick={async () =>
                  (await confirmDialog({
                    title: "Delete this risk?",
                    message: "It is removed from the DPIA register.",
                    tone: "danger",
                    confirmLabel: "Delete",
                  })) && remove(r.id)
                }
              >
                <Trash2 size={14} /> Delete
              </Button>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

// ------------------------------------------------------------------ retention (PRD G07)

const RETENTION_FIELDS: [keyof RetentionRules, string, string][] = [
  [
    "runs",
    "Results (non-research)",
    "Completed runs of learners who did not agree to research use",
  ],
  [
    "researchRuns",
    "Results (research)",
    "Completed runs of learners who agreed to research use",
  ],
  [
    "chat",
    "Chat messages",
    "Free chat with the characters; written answers are kept with the result",
  ],
  [
    "traces",
    "AI traces",
    "What went into each AI reply (model, rules, documents, checks)",
  ],
  ["access", "Access log", "Who viewed, marked, exported or deleted results"],
  [
    "abandoned",
    "Unfinished runs",
    "Runs left half-way, counted from the last activity",
  ],
];

function Retention() {
  const rules = useStore((s) => s.retention);
  const setRules = useStore((s) => s.setRetention);
  const ranAt = useStore((s) => s.retentionRanAt);
  const runNow = useStore((s) => s.runRetention);
  const session = useStore((s) => s.session)!;
  const [result, setResult] = useState<string | null>(null);
  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <IconTile tone="teal" size={36}>
            <Timer size={17} />
          </IconTile>
          <div className="min-w-0">
            <div className="text-[15px] font-semibold text-ink">
              Retention rules
            </div>
            <p className="mt-1 max-w-2xl text-[13px] text-muted">
              Data older than these periods is deleted automatically once a day,
              when staff use the platform. 0 days means keep. Each sweep is
              written to the access log.
            </p>
          </div>
        </div>
        <div className="text-right">
          <Button
            variant="primary"
            className="shadow-md shadow-brand/25"
            onClick={() => {
              const r = runNow(session.name);
              setResult(
                `${r.runs} results, ${r.chats} chat messages, ${r.traces} AI traces and ${r.access} log entries removed.`,
              );
            }}
          >
            <Play size={15} /> Run now
          </Button>
          <div className="mt-1 text-[12px] text-muted">
            {ranAt ? `Last run ${fmtDateTime(ranAt)}` : "Not run yet"}
          </div>
        </div>
      </div>
      {result && (
        <p className="mt-3 rounded-xl bg-ok-soft px-3.5 py-2.5 text-[13px] text-ok">
          {result}
        </p>
      )}
      <div className="mt-4 divide-y divide-line overflow-hidden rounded-2xl border border-line">
        {RETENTION_FIELDS.map(([k, label, hint]) => (
          <div
            key={k}
            className="flex flex-wrap items-center gap-3 px-4 py-3 transition-colors hover:bg-subtle/40"
          >
            <div className="min-w-0 flex-1 basis-[200px]">
              <div className="text-[13.5px] font-medium">{label}</div>
              <div className="text-[12px] text-muted">{hint}</div>
            </div>
            <div className="w-28">
              <Input
                type="number"
                min={0}
                value={rules[k]}
                onChange={(e) =>
                  setRules({
                    [k]: Math.max(0, Math.round(Number(e.target.value) || 0)),
                  })
                }
                aria-label={`${label}: days`}
                className="h-9 text-right"
              />
            </div>
            <span
              className={cn(
                "w-28 text-[12.5px]",
                rules[k]
                  ? "text-muted"
                  : "font-medium text-emerald-600 dark:text-emerald-400",
              )}
            >
              {rules[k] ? `days (~${(rules[k] / 365).toFixed(1)} y)` : "keep"}
            </span>
            {rules[k] !== DEFAULT_RETENTION[k] && (
              <button
                onClick={() => setRules({ [k]: DEFAULT_RETENTION[k] })}
                className="text-[12px] text-brand hover:underline"
              >
                Default {DEFAULT_RETENTION[k]}
              </button>
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}

// ------------------------------------------------------------------ sub-processors (PRD G06)

function processorRows(ai: AiStatus | null) {
  const gemini = !ai?.provider || ai.provider === "gemini";
  return [
    {
      name: "Vercel Inc.",
      role: "Hosting of the web app and API",
      data: "All data in transit; no storage of learner data",
      where: "EU edge region where configured; US company (EU SCCs, DPF)",
      terms: "Vercel DPA",
    },
    {
      name: "Supabase Inc.",
      role: "Database and sign-in",
      data: "Accounts, simulations, results, logs",
      where: "Project region (choose an EU region)",
      terms: "Supabase DPA",
    },
    gemini
      ? {
          name: ai?.eu ? "Google Cloud (Vertex AI)" : "Google (Gemini API)",
          role: "AI characters, Co-Builder, assessment",
          data: "Redacted learner messages and answers, scenario content",
          where: ai?.region
            ? `${ai.region}${ai.eu ? " (EU)" : ""}`
            : "Not configured",
          terms: ai?.eu
            ? "Vertex AI: no training on data, zero data retention when caching is off"
            : "Paid Gemini API: no training on data; abuse logs kept up to 55 days",
        }
      : null,
    ai?.provider === "anthropic"
      ? {
          name: "Anthropic PBC",
          role: "AI characters, Co-Builder, assessment",
          data: "Redacted learner messages and answers, scenario content",
          where: "US",
          terms:
            "Commercial terms: no training; zero data retention by agreement",
        }
      : null,
  ].filter(Boolean) as {
    name: string;
    role: string;
    data: string;
    where: string;
    terms: string;
  }[];
}

function Processors({ ai }: { ai: AiStatus | null }) {
  const rows = processorRows(ai);
  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-center gap-3 p-4">
        <IconTile tone={ai?.eu ? "emerald" : "slate"} size={36}>
          <Server size={17} />
        </IconTile>
        <span className="text-[13.5px] text-ink">
          AI provider: <b>{ai?.provider ?? "…"}</b>
          {ai?.region ? ` · region ${ai.region}` : ""}
        </span>
        {ai && (
          <Pill tone={ai.eu ? "emerald" : "amber"}>
            {ai.eu ? "EU endpoint" : "Not an EU endpoint"}
          </Pill>
        )}
        {ai?.euOnly && <Pill tone="emerald">EU-only mode on</Pill>}
        {ai && !ai.eu && (
          <span className="flex basis-full items-start gap-1.5 rounded-xl bg-warn-soft px-3 py-2 text-[12.5px] text-warn">
            <AlertTriangle size={13} className="mt-0.5 shrink-0" /> Set
            AI_REGION, GOOGLE_CLOUD_PROJECT and GOOGLE_SERVICE_ACCOUNT_JSON to
            use Vertex AI in the EU, and AI_EU_ONLY=on to refuse anything else.
          </span>
        )}
      </Card>
      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-[640px] text-left text-[13px]">
          <thead className="border-b border-line bg-subtle/60 text-[11px] tracking-[0.06em] text-muted uppercase">
            <tr>
              {[
                "Sub-processor",
                "What for",
                "Personal data",
                "Where",
                "Terms",
              ].map((h) => (
                <th key={h} className="px-4 py-2.5 font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr
                key={r.name}
                className="align-top transition-colors hover:bg-brand/[0.035]"
              >
                <td className="px-4 py-3 font-medium text-ink">
                  <span className="flex items-center gap-2">
                    <span
                      aria-hidden
                      className={cn(
                        "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
                        TILE.slate,
                      )}
                    >
                      <Server size={13} />
                    </span>
                    {r.name}
                  </span>
                </td>
                <td className="px-4 py-3 text-ink-2">{r.role}</td>
                <td className="px-4 py-3 text-ink-2">{r.data}</td>
                <td className="px-4 py-3 text-ink-2">{r.where}</td>
                <td className="px-4 py-3 text-ink-2">{r.terms}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

// ------------------------------------------------------------------ small UI pieces

type PillTone = "emerald" | "amber" | "rose" | "slate";

const PILL: Record<PillTone, { box: string; dot: string }> = {
  emerald: {
    box: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-800",
    dot: "bg-emerald-500",
  },
  amber: {
    box: "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-800",
    dot: "bg-amber-500",
  },
  rose: {
    box: "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:ring-rose-800",
    dot: "bg-rose-500",
  },
  slate: { box: "bg-subtle text-ink-2 ring-line", dot: "bg-slate-400" },
};

/** Status pill with a coloured dot. */
function Pill({ tone, children }: { tone: PillTone; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-medium ring-1",
        PILL[tone].box,
      )}
    >
      <span
        aria-hidden
        className={cn("h-1.5 w-1.5 rounded-full", PILL[tone].dot)}
      />
      {children}
    </span>
  );
}

function EmptyNote({
  icon,
  tone,
  children,
}: {
  icon: ReactNode;
  tone: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2.5 rounded-2xl border border-dashed border-line-strong px-6 py-10 text-center text-[13px] text-muted">
      <span
        className={cn(
          "inline-flex h-11 w-11 items-center justify-center rounded-2xl",
          TILE[tone] ?? TILE.slate,
        )}
      >
        {icon}
      </span>
      <p className="max-w-md">{children}</p>
    </div>
  );
}
