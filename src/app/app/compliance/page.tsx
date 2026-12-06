"use client";

import { useEffect, useMemo, useState } from "react";
import { nanoid } from "nanoid";
import {
  AlarmClock,
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock,
  Mail,
  Play,
  Plus,
  Scale,
  Server,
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
  Badge,
  Button,
  Card,
  Input,
  PageHeader,
  Select,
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
        eyebrow="Admin"
        title="Privacy & compliance"
        subtitle="Records of processing, data protection impact assessments, the breach log, retention rules and the sub-processors this platform uses."
      />
      {(alerts.length > 0 || open.length > 0) && (
        <div className="grid gap-3 md:grid-cols-2">
          {alerts.length > 0 && (
            <button
              onClick={() => setTab("breaches")}
              className="flex items-center gap-3 rounded-2xl border border-warn/40 bg-warn-soft px-4 py-3 text-left"
            >
              <Bell size={18} className="shrink-0 text-warn" />
              <span className="text-[13.5px]">
                <b>{alerts.length}</b> possible breach
                {alerts.length === 1 ? "" : "es"} detected automatically. Review
                and decide.
              </span>
            </button>
          )}
          {open.length > 0 && (
            <button
              onClick={() => setTab("breaches")}
              className="flex items-center gap-3 rounded-2xl border border-danger/40 bg-danger-soft px-4 py-3 text-left"
            >
              <AlarmClock size={18} className="shrink-0 text-danger" />
              <span className="text-[13.5px]">
                <b>{open.length}</b> open breach{open.length === 1 ? "" : "es"}{" "}
                · next deadline{" "}
                {fmtLeft(Math.min(...open.map((b) => timeLeft(b))))}
              </span>
            </button>
          )}
        </div>
      )}
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: "breaches", label: "Breach log", count: breaches.length },
          { value: "ropa", label: "Records of processing", count: ropa.length },
          { value: "dpia", label: "DPIA register", count: dpia.length },
          { value: "retention", label: "Retention" },
          { value: "processors", label: "Sub-processors" },
        ]}
      />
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
      <Card className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="max-w-2xl">
            <div className="text-[15px] font-semibold">Breach procedure</div>
            <p className="mt-1 text-[13px] text-muted">
              The 72-hour clock starts when a breach is detected. The platform
              tells the data controller; the controller decides whether to
              notify the supervisory authority and the people affected.
            </p>
            <ol className="mt-3 list-decimal space-y-0.5 pl-5 text-[13px] text-ink-2">
              {BREACH_STEPS.map((s) => (
                <li key={s.id}>{s.label}</li>
              ))}
            </ol>
          </div>
          <div className="w-full max-w-xs">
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
              className="mt-3 w-full justify-center"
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
          <div className="flex items-center gap-2 border-b border-line px-5 py-3 text-[14px] font-semibold">
            <Bell size={16} className="text-warn" /> Detected automatically
          </div>
          <ul className="divide-y divide-line">
            {alerts.map((a) => (
              <li
                key={a.key}
                className="flex flex-wrap items-center gap-3 px-5 py-3"
              >
                <Badge tone={a.severity === "high" ? "danger" : "warn"}>
                  {a.severity}
                </Badge>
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
        <p className="py-8 text-center text-[13px] text-muted">
          No breaches recorded.
        </p>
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
    <Card className={cn("p-5", closed && "opacity-75")}>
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
            <Badge tone="neutral">
              {b.source === "automatic" ? "detected automatically" : "reported"}
            </Badge>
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
          <Badge tone="ok">
            <CheckCircle2 size={12} /> Closed {fmtDateTime(b.closedAt!)}
          </Badge>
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
      <div className="mt-4 space-y-1.5">
        {BREACH_STEPS.map((s) => (
          <div key={s.id} className="flex flex-wrap items-center gap-2">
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
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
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
        "rounded-full border px-2.5 py-1 text-[12px]",
        at
          ? "border-ok/40 bg-ok-soft text-ok"
          : "border-line text-muted hover:text-ink",
      )}
      title={at ? "Click to clear" : "Click when done"}
    >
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
        <Button variant="primary" onClick={() => save(blank())}>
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
        <p className="py-6 text-center text-[13px] text-muted">
          No records yet. Start from what the platform does, then adjust to your
          institution.
        </p>
      )}
      {rows.map((r) => (
        <Card key={r.id} className="p-5">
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
          <div className="mt-3 flex items-center justify-between text-[12px] text-muted">
            <span>Updated {fmtDateTime(r.updatedAt)}</span>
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
      <Button variant="primary" onClick={add}>
        <Plus size={15} /> Add a risk
      </Button>
      {rows.length === 0 && (
        <p className="py-6 text-center text-[13px] text-muted">
          No risks recorded yet.
        </p>
      )}
      {rows.map((r) => {
        const score = r.likelihood * r.impact;
        const set = (p: Partial<DpiaEntry>) =>
          save({ ...r, ...p, updatedAt: now() });
        return (
          <Card key={r.id} className="p-5">
            <div className="flex flex-wrap items-start gap-3">
              <label className="min-w-[240px] flex-1 text-[12px] font-medium text-muted">
                Risk to the people concerned
                <Textarea
                  value={r.risk}
                  onChange={(e) => set({ risk: e.target.value })}
                  rows={2}
                  className="mt-1"
                />
              </label>
              <Badge
                tone={score >= 6 ? "danger" : score >= 3 ? "warn" : "ok"}
                className="mt-5"
              >
                Risk {score}/9
              </Badge>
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
            <div className="mt-3 flex justify-end">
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
        <div>
          <div className="text-[15px] font-semibold">Retention rules</div>
          <p className="mt-1 max-w-2xl text-[13px] text-muted">
            Data older than these periods is deleted automatically once a day,
            when staff use the platform. 0 days means keep. Each sweep is
            written to the access log.
          </p>
        </div>
        <div className="text-right">
          <Button
            variant="primary"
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
        <p className="mt-3 rounded-lg bg-ok-soft px-3 py-2 text-[13px] text-ok">
          {result}
        </p>
      )}
      <div className="mt-4 divide-y divide-line rounded-xl border border-line">
        {RETENTION_FIELDS.map(([k, label, hint]) => (
          <div key={k} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <div className="min-w-[220px] flex-1">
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
            <span className="w-24 text-[12.5px] text-muted">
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

function Processors({ ai }: { ai: AiStatus | null }) {
  const gemini = !ai?.provider || ai.provider === "gemini";
  const rows = [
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
  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-center gap-3 p-4">
        <Server size={18} className="text-muted" />
        <span className="text-[13.5px]">
          AI provider: <b>{ai?.provider ?? "…"}</b>
          {ai?.region ? ` · region ${ai.region}` : ""}
        </span>
        {ai && (
          <Badge tone={ai.eu ? "ok" : "warn"}>
            {ai.eu ? "EU endpoint" : "Not an EU endpoint"}
          </Badge>
        )}
        {ai?.euOnly && <Badge tone="ok">EU-only mode on</Badge>}
        {ai && !ai.eu && (
          <span className="flex items-center gap-1.5 text-[12.5px] text-warn">
            <AlertTriangle size={13} /> Set AI_REGION, GOOGLE_CLOUD_PROJECT and
            GOOGLE_SERVICE_ACCOUNT_JSON to use Vertex AI in the EU, and
            AI_EU_ONLY=on to refuse anything else.
          </span>
        )}
      </Card>
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-[13px]">
          <thead className="border-b border-line bg-subtle/50 text-[12px] text-muted">
            <tr>
              {[
                "Sub-processor",
                "What for",
                "Personal data",
                "Where",
                "Terms",
              ].map((h) => (
                <th key={h} className="px-4 py-2.5 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.name}>
                <td className="px-4 py-3 font-medium">{r.name}</td>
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
