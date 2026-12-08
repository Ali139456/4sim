"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { nanoid } from "nanoid";
import {
  BarChart3,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  GraduationCap,
  Lightbulb,
  Plus,
  School,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { DEMO_ACCOUNTS, isTestRun } from "@/lib/roles";
import {
  STATE_LABEL,
  STATE_TONE,
  assignmentStatus,
  dueLabel,
} from "@/lib/classes";
import type { SchoolClass } from "@/lib/types";
import { DecisionShares } from "@/components/DecisionShares";
import { commonMistakes, decisionShares, runAverages } from "@/lib/analytics";
import { approvePatch, canBulkApprove, needsReview } from "@/lib/review";
import { logRuns } from "@/lib/audit";
import { useT } from "@/lib/i18n";
import {
  Badge,
  Button,
  Card,
  Empty,
  Field,
  IconButton,
  IconTile,
  Input,
  PageHeader,
  Textarea,
  cn,
} from "@/components/ui";
import { confirmDialog } from "@/components/Dialogs";

const initials = (name: string) =>
  name
    .replace(/[^\p{L} ]/gu, "")
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || "?";

const DOT: Record<(typeof STATE_TONE)[keyof typeof STATE_TONE], string> = {
  ok: "bg-emerald-500",
  warn: "bg-amber-500",
  danger: "bg-rose-500",
  brand: "bg-indigo-500",
  neutral: "bg-slate-400",
};

/** Round initials badge; decorative, the name is always written next to it. */
function Initials({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 text-[12px] font-semibold text-white shadow-sm ring-2 ring-surface",
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}

/** Card section title: tinted icon tile, heading and a short hint. */
function SectionTitle({
  icon,
  tone,
  title,
  text,
  level = 2,
  right,
}: {
  icon: ReactNode;
  tone: string;
  title: string;
  text?: string;
  level?: 2 | 3;
  right?: ReactNode;
}) {
  const H = level === 2 ? "h2" : "h3";
  return (
    <div className="flex flex-wrap items-start gap-3">
      <IconTile tone={tone} size={36}>
        {icon}
      </IconTile>
      <div className="min-w-0 flex-1">
        <H className="text-[15px] font-semibold tracking-tight text-ink">
          {title}
        </H>
        {text && <p className="mt-0.5 text-[12.5px] text-muted">{text}</p>}
      </div>
      {right}
    </div>
  );
}

/** Classes and assignments (PRD E07-E09). */
export default function ClassesPage() {
  const t = useT();
  const session = useStore((s) => s.session)!;
  const classes = useStore((s) => s.classes);
  const runs = useStore((s) => s.runs);
  const createClass = useStore((s) => s.createClass);
  const [sel, setSel] = useState<string | null>(null);
  const current = classes.find((c) => c.id === sel) ?? classes[0];

  function add() {
    const c = createClass({
      name: t("New class {n}", { n: classes.length + 1 }),
      owner: session.name,
    });
    setSel(c.id);
  }

  const totals = useMemo(() => {
    const learners = new Set<string>();
    let assignments = 0;
    let slots = 0;
    let passed = 0;
    for (const c of classes) {
      for (const m of c.members) learners.add(m.name);
      assignments += c.assignments.length;
      for (const a of c.assignments)
        for (const m of c.members) {
          slots++;
          if (assignmentStatus(a, m.name, runs).state === "passed") passed++;
        }
    }
    return { learners: learners.size, assignments, slots, passed };
  }, [classes, runs]);

  return (
    <div className="space-y-6">
      <PageHeader
        tone="emerald"
        icon={<School />}
        eyebrow={t("Teaching")}
        title={t("Classes")}
        subtitle={t(
          "Group learners, assign simulations with a due date, and follow who has finished.",
        )}
        actions={
          <Button
            variant="primary"
            className="h-11 shadow-md shadow-brand/25"
            onClick={add}
          >
            <Plus size={15} /> {t("New class")}
          </Button>
        }
        stats={[
          { label: t("Classes"), value: classes.length, icon: <School /> },
          {
            label: t("Learners"),
            value: totals.learners,
            icon: <Users />,
          },
          {
            label: t("Assignments"),
            value: totals.assignments,
            icon: <ClipboardList />,
          },
          {
            label: t("Passed"),
            value: totals.slots ? `${totals.passed}/${totals.slots}` : "–",
            icon: <CheckCircle2 />,
          },
        ]}
      />
      {classes.length === 0 ? (
        <Empty
          icon={
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
              <School size={26} />
            </span>
          }
          title={t("No classes yet")}
          text={t(
            "Create a class, add learners and assign simulations with a due date.",
          )}
          action={
            <Button variant="primary" onClick={add}>
              {t("Create a class")}
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
          <nav
            aria-label={t("Classes")}
            className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0"
          >
            {classes.map((c) => {
              const on = c.id === current?.id;
              return (
                <button
                  key={c.id}
                  onClick={() => setSel(c.id)}
                  aria-current={on ? "true" : undefined}
                  className={cn(
                    "flex w-[230px] shrink-0 items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition duration-200 lg:w-full",
                    on
                      ? "border-emerald-500/40 bg-emerald-50 shadow-sm ring-2 ring-emerald-500/15 dark:bg-emerald-950/40"
                      : "border-line bg-surface hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-md",
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "grid h-10 w-10 shrink-0 place-items-center rounded-xl text-[13px] font-semibold",
                      on
                        ? "bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-sm"
                        : "bg-subtle text-ink-2",
                    )}
                  >
                    {initials(c.name)}
                  </span>
                  <span className="min-w-0">
                    <span
                      className={cn(
                        "block truncate text-[14px] font-medium",
                        on ? "text-ink" : "text-ink-2",
                      )}
                    >
                      {c.name}
                    </span>
                    <span className="block truncate text-[12px] text-muted">
                      {t.n(
                        c.members.length,
                        "{n} learner · {m} assigned",
                        "{n} learners · {m} assigned",
                        { m: c.assignments.length },
                      )}
                    </span>
                  </span>
                </button>
              );
            })}
          </nav>
          {current && (
            <ClassDetail
              key={current.id}
              cls={current}
              onDeleted={() => setSel(null)}
            />
          )}
        </div>
      )}
    </div>
  );
}

function ClassDetail({
  cls,
  onDeleted,
}: {
  cls: SchoolClass;
  onDeleted: () => void;
}) {
  const t = useT();
  const updateClass = useStore((s) => s.updateClass);
  const deleteClass = useStore((s) => s.deleteClass);
  const scenarios = useStore((s) => s.scenarios);
  const runs = useStore((s) => s.runs);
  const lang = useStore((s) => s.lang);
  const set = (patch: Partial<SchoolClass>) => updateClass(cls.id, patch);

  // People to pick from: demo learners and anyone seen in results.
  const known = useMemo(() => {
    const list = DEMO_ACCOUNTS.filter((d) => d.role === "learner").map((d) => ({
      name: d.name,
      email: d.email,
    }));
    for (const n of new Set(
      runs.filter((r) => !isTestRun(r)).map((r) => r.learner),
    ))
      if (!list.some((x) => x.name === n)) list.push({ name: n, email: "" });
    return list.filter((p) => !cls.members.some((m) => m.name === p.name));
  }, [runs, cls.members]);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  function addMember(n = name, e = email) {
    const nm = n.trim();
    if (!nm || cls.members.some((m) => m.name === nm)) return;
    set({
      members: [...cls.members, { name: nm, email: e.trim().toLowerCase() }],
    });
    setName("");
    setEmail("");
  }

  const published = scenarios.filter((s) => s.status === "published");
  const [scenarioId, setScenarioId] = useState("");
  const [due, setDue] = useState("");
  const [pass, setPass] = useState("");
  const [retention, setRetention] = useState("21");
  function assign() {
    if (!scenarioId) return;
    set({
      assignments: [
        ...cls.assignments,
        {
          id: `as-${nanoid(8)}`,
          scenarioId,
          due: due || undefined,
          passScore: pass
            ? Math.max(0, Math.min(100, Number(pass)))
            : undefined,
          retentionDays: Math.max(0, Math.min(365, Number(retention) || 0)),
          assignedAt: new Date().toISOString(),
        },
      ],
    });
    setScenarioId("");
    setDue("");
    setPass("");
  }

  const title = (id: string) =>
    scenarios.find((s) => s.id === id)?.title ?? t("Removed simulation");

  return (
    <div className="min-w-0 space-y-5">
      <Card className="overflow-hidden rounded-3xl p-0">
        <div className="space-y-4 p-5 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
            <Field label={t("Class name")}>
              <Input
                value={cls.name}
                onChange={(e) => set({ name: e.target.value })}
                className="h-11 text-[15px] font-medium"
              />
            </Field>
            <div className="flex items-end">
              <Button
                variant="ghost"
                className="h-11 rounded-xl text-danger hover:bg-danger-soft"
                onClick={async () => {
                  if (
                    !(await confirmDialog({
                      title: t('Delete the class "{name}"?', {
                        name: cls.name,
                      }),
                      message: t("Learners' results are kept."),
                      tone: "danger",
                      confirmLabel: t("Delete class"),
                    }))
                  )
                    return;
                  deleteClass(cls.id);
                  onDeleted();
                }}
              >
                <Trash2 size={15} /> {t("Delete class")}
              </Button>
            </div>
          </div>
          <Field
            label={t("Description")}
            hint={t("Optional. Learners see it with their assignments.")}
          >
            <Textarea
              rows={2}
              value={cls.description ?? ""}
              onChange={(e) => set({ description: e.target.value })}
            />
          </Field>
        </div>
      </Card>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card className="flex flex-col overflow-hidden rounded-3xl p-0">
          <div className="p-5 pb-3">
            <SectionTitle
              icon={<GraduationCap size={18} />}
              tone="emerald"
              title={t("Learners ({n})", { n: cls.members.length })}
              text={t(
                "The email must match the learner's sign-in so the class shows up for them.",
              )}
            />
          </div>
          <ul className="flex-1 space-y-1 px-3">
            {cls.members.map((m) => (
              <li
                key={m.name}
                className="flex items-center justify-between gap-3 rounded-2xl px-2 py-2 transition-colors hover:bg-subtle/70"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Initials name={m.name} />
                  <div className="min-w-0">
                    <div className="truncate text-[13.5px] font-medium text-ink">
                      {m.name}
                    </div>
                    <div className="truncate text-[12px] text-muted">
                      {m.email || t("No email")}
                    </div>
                  </div>
                </div>
                <IconButton
                  label={t("Remove {name}", { name: m.name })}
                  onClick={() =>
                    set({
                      members: cls.members.filter((x) => x.name !== m.name),
                    })
                  }
                >
                  <X size={15} />
                </IconButton>
              </li>
            ))}
          </ul>
          {known.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5 px-5">
              {known.slice(0, 8).map((p) => (
                <button
                  key={p.name}
                  onClick={() => addMember(p.name, p.email)}
                  className="rounded-full border border-dashed border-line-strong bg-surface px-3 py-1 text-[12.5px] text-ink-2 transition hover:border-emerald-500/50 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300"
                >
                  + {p.name}
                </button>
              ))}
            </div>
          )}
          <form
            className="mt-4 grid gap-2 border-t border-line bg-subtle/40 px-5 py-4 sm:grid-cols-[1fr_1fr_auto]"
            onSubmit={(e) => {
              e.preventDefault();
              addMember();
            }}
          >
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("Name")}
              aria-label={t("Learner name")}
              className="h-10 rounded-xl bg-surface"
            />
            <Input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("Email")}
              type="email"
              aria-label={t("Learner email")}
              className="h-10 rounded-xl bg-surface"
            />
            <Button
              type="submit"
              className="h-10 rounded-xl"
              disabled={!name.trim()}
            >
              <UserPlus size={15} /> {t("Add")}
            </Button>
          </form>
        </Card>

        <Card className="flex flex-col overflow-hidden rounded-3xl p-0">
          <div className="p-5 pb-3">
            <SectionTitle
              icon={<ClipboardCheck size={18} />}
              tone="blue"
              title={t("Assigned simulations ({n})", {
                n: cls.assignments.length,
              })}
            />
          </div>
          <ul className="flex-1 space-y-2 px-4">
            {cls.assignments.map((a) => (
              <li
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-3.5 py-2.5 transition hover:border-brand/40 hover:shadow-sm"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13.5px] font-medium text-ink">
                    {title(a.scenarioId)}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[12px] text-muted">
                    <span className="inline-flex items-center gap-1 rounded-full bg-subtle px-2 py-0.5">
                      <CalendarClock size={12} /> {dueLabel(a.due, lang)}
                    </span>
                    {a.passScore !== undefined && (
                      <span className="rounded-full bg-subtle px-2 py-0.5">
                        {t("pass mark {n}", { n: a.passScore })}
                      </span>
                    )}
                    {(a.retentionDays ?? 21) > 0 && (
                      <span className="rounded-full bg-subtle px-2 py-0.5">
                        {t.n(
                          a.retentionDays ?? 21,
                          "retention test after {n} day",
                          "retention test after {n} days",
                        )}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Input
                    type="date"
                    value={a.due ?? ""}
                    onChange={(e) =>
                      set({
                        assignments: cls.assignments.map((x) =>
                          x.id === a.id
                            ? { ...x, due: e.target.value || undefined }
                            : x,
                        ),
                      })
                    }
                    aria-label={t("Due date for {title}", {
                      title: title(a.scenarioId),
                    })}
                    className="h-9 w-[140px] rounded-xl text-[12.5px]"
                  />
                  <IconButton
                    label={t("Remove assignment")}
                    onClick={() =>
                      set({
                        assignments: cls.assignments.filter(
                          (x) => x.id !== a.id,
                        ),
                      })
                    }
                  >
                    <Trash2 size={14} />
                  </IconButton>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-4 border-t border-line bg-subtle/40 px-5 py-4">
            <div className="grid gap-2 sm:grid-cols-[1fr_140px_90px_auto]">
              <select
                value={scenarioId}
                onChange={(e) => setScenarioId(e.target.value)}
                aria-label={t("Simulation to assign")}
                className="h-10 rounded-xl border border-line bg-surface px-2 text-[13px]"
              >
                <option value="">{t("Choose a simulation…")}</option>
                {published.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
              <Input
                type="date"
                value={due}
                onChange={(e) => setDue(e.target.value)}
                aria-label={t("Due date")}
                className="h-10 rounded-xl bg-surface text-[13px]"
              />
              <Input
                type="number"
                min={0}
                max={100}
                value={pass}
                onChange={(e) => setPass(e.target.value)}
                placeholder={t("Pass")}
                aria-label={t("Pass mark (optional)")}
                className="h-10 rounded-xl bg-surface text-[13px]"
              />
              <Input
                type="number"
                min={0}
                max={365}
                value={retention}
                onChange={(e) => setRetention(e.target.value)}
                title={t("Retention test after N days (0 = off)")}
                aria-label={t("Retention test after this many days (0 = off)")}
                className="h-10 rounded-xl bg-surface text-[13px]"
              />
              <Button
                variant="primary"
                className="h-10 rounded-xl"
                onClick={assign}
                disabled={!scenarioId}
              >
                {t("Assign")}
              </Button>
            </div>
            <p className="mt-2 text-[12px] text-muted">
              {t(
                "Only published simulations can be assigned. Pass mark is optional; without it, finishing counts.",
              )}
            </p>
          </div>
        </Card>
      </div>

      <Card className="overflow-hidden rounded-3xl p-0">
        <div className="border-b border-line px-5 py-4">
          <SectionTitle
            icon={<BarChart3 size={18} />}
            tone="teal"
            title={t("Progress")}
            text={t(
              "Runs started after the simulation was assigned. Click a score to open the result.",
            )}
          />
        </div>
        {cls.members.length === 0 || cls.assignments.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-5 py-10 text-center text-[13px] text-muted">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-subtle text-muted">
              <BarChart3 size={18} />
            </span>
            {t("Add learners and assign a simulation to see progress.")}
          </div>
        ) : (
          <div className="max-h-[560px] overflow-auto">
            <table className="w-full min-w-[560px] text-left text-[13px]">
              <thead className="sticky top-0 z-10 bg-subtle/95 text-[11px] uppercase tracking-[0.06em] text-muted backdrop-blur">
                <tr className="border-b border-line">
                  <th className="px-5 py-3 font-semibold">{t("Learner")}</th>
                  {cls.assignments.map((a) => (
                    <th key={a.id} className="px-3 py-3 font-semibold">
                      <div className="max-w-[180px] truncate normal-case tracking-normal text-ink-2">
                        {title(a.scenarioId)}
                      </div>
                      <div className="font-normal normal-case tracking-normal">
                        {dueLabel(a.due, lang)}
                      </div>
                    </th>
                  ))}
                  <th className="px-5 py-3 font-semibold">{t("Done")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {cls.members.map((m) => {
                  const st = cls.assignments.map((a) =>
                    assignmentStatus(a, m.name, runs),
                  );
                  const finished = st.filter(
                    (x) => x.state === "passed",
                  ).length;
                  const pct = cls.assignments.length
                    ? (finished / cls.assignments.length) * 100
                    : 0;
                  return (
                    <tr
                      key={m.name}
                      className="transition-colors hover:bg-subtle/50"
                    >
                      <td className="px-5 py-3 font-medium">
                        <span className="flex items-center gap-2.5">
                          <Initials
                            name={m.name}
                            className="h-8 w-8 text-[11px]"
                          />
                          <span className="truncate">{m.name}</span>
                        </span>
                      </td>
                      {st.map((x, i) => (
                        <td key={cls.assignments[i].id} className="px-3 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge tone={STATE_TONE[x.state]}>
                              <span
                                aria-hidden
                                className={cn(
                                  "h-1.5 w-1.5 rounded-full",
                                  DOT[STATE_TONE[x.state]],
                                )}
                              />
                              {t(STATE_LABEL[x.state])}
                            </Badge>
                            {x.best && (
                              <Link
                                href={`/app/results/${x.best.id}`}
                                className="rounded-md px-1 font-mono text-[12.5px] font-semibold text-brand hover:bg-brand-soft hover:underline"
                              >
                                {x.best.score}
                              </Link>
                            )}
                            {x.finishedLate && (
                              <span className="text-[11.5px] text-warn">
                                {t("late")}
                              </span>
                            )}
                          </div>
                        </td>
                      ))}
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-mono tabular-nums">
                            {finished}/{cls.assignments.length}
                          </span>
                          <span
                            aria-hidden
                            className="hidden h-1.5 w-14 overflow-hidden rounded-full bg-subtle sm:block"
                          >
                            <span
                              className="block h-full rounded-full bg-emerald-500"
                              style={{ width: `${pct}%` }}
                            />
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <ClassInsights cls={cls} />
    </div>
  );
}

/** Class analytics and teaching tools (T8, T16): common mistakes, learning gain, questionnaires, open reviews. */
function ClassInsights({ cls }: { cls: SchoolClass }) {
  const scenarios = useStore((s) => s.scenarios);
  const runs = useStore((s) => s.runs);
  const t = useT();
  const updateRun = useStore((s) => s.updateRun);
  const session = useStore((s) => s.session)!;
  const names = new Set(cls.members.map((m) => m.name));
  const assigned = new Set(cls.assignments.map((a) => a.scenarioId));
  const classRuns = runs.filter(
    (r) =>
      names.has(r.learner) &&
      assigned.has(r.scenarioId) &&
      r.status === "completed" &&
      !isTestRun(r),
  );
  const scs = scenarios.filter((s) => assigned.has(s.id));
  const mistakes = commonMistakes(decisionShares(classRuns, scs));
  const avg = runAverages(classRuns);
  const open = classRuns.filter(needsReview);
  const bulk = open.filter((r) => {
    const s = scs.find((x) => x.id === r.scenarioId);
    return s && canBulkApprove(s, r);
  });
  if (!classRuns.length) return null;
  return (
    <Card className="space-y-6 rounded-3xl p-5 sm:p-6">
      <SectionTitle
        level={3}
        icon={<Lightbulb size={18} />}
        tone="amber"
        title={t("How the class is doing")}
        text={t.n(
          classRuns.length,
          "From {n} finished run on the assigned simulations.",
          "From {n} finished runs on the assigned simulations.",
        )}
      />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {
            label: t("Average knowledge gain"),
            value:
              avg.gain == null ? "–" : `${avg.gain > 0 ? "+" : ""}${avg.gain}%`,
            hint: avg.gainN
              ? t.n(avg.gainN, "{n} run", "{n} runs")
              : t("no pre/post yet"),
            dot: "bg-emerald-500",
          },
          {
            label: t("Average SUS"),
            value: avg.sus ?? "–",
            hint: t("usability, 0-100"),
            dot: "bg-sky-500",
          },
          {
            label: t("Average NASA-TLX"),
            value: avg.tlx ?? "–",
            hint: t("workload, 0-100"),
            dot: "bg-violet-500",
          },
          {
            label: t("Open reviews"),
            value: open.length,
            hint: open.length ? t("waiting for a trainer") : t("all reviewed"),
            dot: open.length ? "bg-amber-500" : "bg-emerald-500",
          },
        ].map((x) => (
          <div key={x.label} className="rounded-2xl bg-subtle px-3.5 py-3">
            <div className="flex items-center gap-1.5 text-[12px] font-medium text-ink-2">
              <span aria-hidden className={cn("h-2 w-2 rounded-full", x.dot)} />
              {x.label}
            </div>
            <div className="mt-1 text-[22px] font-semibold tabular-nums text-ink">
              {x.value}
            </div>
            <div className="text-[11px] text-muted">{x.hint}</div>
          </div>
        ))}
      </div>
      <div>
        <h4 className="text-[13px] font-semibold">{t("Common mistakes")}</h4>
        <p className="text-[12px] text-muted">
          {t(
            "Decisions where class members chose the safety-critical option, worst first.",
          )}
        </p>
        <div className="mt-2">
          <DecisionShares
            shares={mistakes}
            empty="No safety-critical choices in this class so far."
          />
        </div>
      </div>
      {open.length > 0 && (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-[13px] font-semibold">{t("Open reviews")}</h4>
            {bulk.length > 0 && (
              <Button
                size="sm"
                variant="primary"
                onClick={async () => {
                  if (
                    !(await confirmDialog({
                      title: t.n(
                        bulk.length,
                        "Approve {n} result?",
                        "Approve {n} results?",
                      ),
                      message: t(
                        "The AI's marks are accepted for answers you haven't marked, and learners see the results straight away.",
                      ),
                      tone: "ok",
                      confirmLabel: t("Approve"),
                    }))
                  )
                    return;
                  for (const r of bulk)
                    updateRun(
                      r.id,
                      approvePatch(
                        scs.find((x) => x.id === r.scenarioId)!,
                        r,
                        session.name,
                        "bulk approved",
                      ),
                    );
                  logRuns(
                    bulk,
                    "approved",
                    `Bulk approved in class ${cls.name}`,
                  );
                }}
              >
                {t.n(
                  bulk.length,
                  "Approve {n} result with AI marks accepted",
                  "Approve {n} results with AI marks accepted",
                )}
              </Button>
            )}
          </div>
          <ul className="mt-2 divide-y divide-line overflow-hidden rounded-2xl border border-line">
            {open.map((r) => (
              <li
                key={r.id}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-[13px] transition-colors hover:bg-subtle/50"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Initials
                    name={r.learner}
                    className="h-7 w-7 text-[10.5px]"
                  />
                  <span className="min-w-0 truncate">
                    {r.learner} ·{" "}
                    {scs.find((x) => x.id === r.scenarioId)?.title}
                  </span>
                </span>
                <Link
                  href={`/app/results/${r.id}`}
                  className="shrink-0 rounded-full bg-brand-soft px-3 py-1 text-[12.5px] font-medium text-brand hover:underline"
                >
                  {t("Review")}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
