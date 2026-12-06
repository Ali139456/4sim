"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { nanoid } from "nanoid";
import { CalendarClock, Plus, School, Trash2, UserPlus, X } from "lucide-react";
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
  Input,
  PageHeader,
  Textarea,
  cn,
} from "@/components/ui";
import { confirmDialog } from "@/components/Dialogs";

/** Classes and assignments (PRD E07-E09). */
export default function ClassesPage() {
  const t = useT();
  const session = useStore((s) => s.session)!;
  const classes = useStore((s) => s.classes);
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

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Teaching")}
        title={t("Classes")}
        subtitle={t(
          "Group learners, assign simulations with a due date, and follow who has finished.",
        )}
        actions={
          <Button variant="primary" onClick={add}>
            <Plus size={15} /> {t("New class")}
          </Button>
        }
      />
      {classes.length === 0 ? (
        <Empty
          icon={<School size={28} />}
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
        <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
          <nav aria-label={t("Classes")} className="space-y-1">
            {classes.map((c) => (
              <button
                key={c.id}
                onClick={() => setSel(c.id)}
                className={cn(
                  "w-full rounded-xl px-3.5 py-2.5 text-left transition-colors",
                  c.id === current?.id
                    ? "bg-brand-soft text-brand-strong"
                    : "hover:bg-subtle",
                )}
              >
                <div className="truncate text-[14px] font-medium">{c.name}</div>
                <div className="text-[12px] text-muted">
                  {t.n(
                    c.members.length,
                    "{n} learner · {m} assigned",
                    "{n} learners · {m} assigned",
                    { m: c.assignments.length },
                  )}
                </div>
              </button>
            ))}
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
      <Card className="space-y-4 p-5">
        <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
          <Field label={t("Class name")}>
            <Input
              value={cls.name}
              onChange={(e) => set({ name: e.target.value })}
            />
          </Field>
          <div className="flex items-end">
            <Button
              variant="ghost"
              className="text-danger hover:bg-danger-soft"
              onClick={async () => {
                if (
                  !(await confirmDialog({
                    title: t('Delete the class "{name}"?', { name: cls.name }),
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
      </Card>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-[15px] font-semibold">
            {t("Learners ({n})", { n: cls.members.length })}
          </h2>
          <p className="mt-0.5 text-[12.5px] text-muted">
            {t(
              "The email must match the learner's sign-in so the class shows up for them.",
            )}
          </p>
          <ul className="mt-3 divide-y divide-line">
            {cls.members.map((m) => (
              <li
                key={m.name}
                className="flex items-center justify-between gap-3 py-2"
              >
                <div className="min-w-0">
                  <div className="truncate text-[13.5px] font-medium">
                    {m.name}
                  </div>
                  <div className="truncate text-[12px] text-muted">
                    {m.email || t("No email")}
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
            <div className="mt-3 flex flex-wrap gap-1.5">
              {known.slice(0, 8).map((p) => (
                <button
                  key={p.name}
                  onClick={() => addMember(p.name, p.email)}
                  className="rounded-full border border-line px-2.5 py-1 text-[12.5px] hover:bg-subtle"
                >
                  + {p.name}
                </button>
              ))}
            </div>
          )}
          <form
            className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]"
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
              className="h-9"
            />
            <Input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("Email")}
              type="email"
              aria-label={t("Learner email")}
              className="h-9"
            />
            <Button type="submit" disabled={!name.trim()}>
              <UserPlus size={15} /> {t("Add")}
            </Button>
          </form>
        </Card>

        <Card className="p-5">
          <h2 className="text-[15px] font-semibold">
            {t("Assigned simulations ({n})", { n: cls.assignments.length })}
          </h2>
          <ul className="mt-3 divide-y divide-line">
            {cls.assignments.map((a) => (
              <li
                key={a.id}
                className="flex items-center justify-between gap-3 py-2"
              >
                <div className="min-w-0">
                  <div className="truncate text-[13.5px] font-medium">
                    {title(a.scenarioId)}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 text-[12px] text-muted">
                    <CalendarClock size={12} /> {dueLabel(a.due, lang)}
                    {a.passScore !== undefined && (
                      <span>· {t("pass mark {n}", { n: a.passScore })}</span>
                    )}
                    {(a.retentionDays ?? 21) > 0 && (
                      <span>
                        ·{" "}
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
                    className="h-8 w-[140px] text-[12.5px]"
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
          <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_140px_90px_auto]">
            <select
              value={scenarioId}
              onChange={(e) => setScenarioId(e.target.value)}
              aria-label={t("Simulation to assign")}
              className="h-9 rounded-lg border border-line bg-surface px-2 text-[13px]"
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
              className="h-9 text-[13px]"
            />
            <Input
              type="number"
              min={0}
              max={100}
              value={pass}
              onChange={(e) => setPass(e.target.value)}
              placeholder={t("Pass")}
              aria-label={t("Pass mark (optional)")}
              className="h-9 text-[13px]"
            />
            <Input
              type="number"
              min={0}
              max={365}
              value={retention}
              onChange={(e) => setRetention(e.target.value)}
              title={t("Retention test after N days (0 = off)")}
              aria-label={t("Retention test after this many days (0 = off)")}
              className="h-9 text-[13px]"
            />
            <Button onClick={assign} disabled={!scenarioId}>
              {t("Assign")}
            </Button>
          </div>
          <p className="mt-1.5 text-[12px] text-muted">
            {t(
              "Only published simulations can be assigned. Pass mark is optional; without it, finishing counts.",
            )}
          </p>
        </Card>
      </div>

      <Card className="overflow-hidden p-0">
        <div className="border-b border-line px-5 py-3.5">
          <h2 className="text-[15px] font-semibold">{t("Progress")}</h2>
          <p className="text-[12.5px] text-muted">
            {t(
              "Runs started after the simulation was assigned. Click a score to open the result.",
            )}
          </p>
        </div>
        {cls.members.length === 0 || cls.assignments.length === 0 ? (
          <div className="px-5 py-8 text-center text-[13px] text-muted">
            {t("Add learners and assign a simulation to see progress.")}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-[13px]">
              <thead className="text-[11px] uppercase tracking-[0.06em] text-muted">
                <tr className="border-b border-line">
                  <th className="px-5 py-2.5 font-semibold">{t("Learner")}</th>
                  {cls.assignments.map((a) => (
                    <th key={a.id} className="px-3 py-2.5 font-semibold">
                      <div className="max-w-[180px] truncate normal-case tracking-normal text-ink-2">
                        {title(a.scenarioId)}
                      </div>
                      <div className="font-normal normal-case tracking-normal">
                        {dueLabel(a.due, lang)}
                      </div>
                    </th>
                  ))}
                  <th className="px-5 py-2.5 font-semibold">{t("Done")}</th>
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
                  return (
                    <tr key={m.name}>
                      <td className="px-5 py-2.5 font-medium">{m.name}</td>
                      {st.map((x, i) => (
                        <td key={cls.assignments[i].id} className="px-3 py-2.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge tone={STATE_TONE[x.state]}>
                              {t(STATE_LABEL[x.state])}
                            </Badge>
                            {x.best && (
                              <Link
                                href={`/app/results/${x.best.id}`}
                                className="font-mono text-[12.5px] text-brand hover:underline"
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
                      <td className="px-5 py-2.5 font-mono">
                        {finished}/{cls.assignments.length}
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
    <Card className="space-y-5 p-5">
      <div>
        <h3 className="text-[14px] font-semibold">
          {t("How the class is doing")}
        </h3>
        <p className="text-[12.5px] text-muted">
          {t.n(
            classRuns.length,
            "From {n} finished run on the assigned simulations.",
            "From {n} finished runs on the assigned simulations.",
          )}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {
            label: t("Average knowledge gain"),
            value:
              avg.gain == null ? "–" : `${avg.gain > 0 ? "+" : ""}${avg.gain}%`,
            hint: avg.gainN
              ? t.n(avg.gainN, "{n} run", "{n} runs")
              : t("no pre/post yet"),
          },
          {
            label: t("Average SUS"),
            value: avg.sus ?? "–",
            hint: t("usability, 0-100"),
          },
          {
            label: t("Average NASA-TLX"),
            value: avg.tlx ?? "–",
            hint: t("workload, 0-100"),
          },
          {
            label: t("Open reviews"),
            value: open.length,
            hint: open.length ? t("waiting for a trainer") : t("all reviewed"),
          },
        ].map((x) => (
          <div
            key={x.label}
            className="rounded-xl border border-line bg-subtle/60 p-3"
          >
            <div className="font-mono text-[20px] font-semibold">{x.value}</div>
            <div className="text-[12px] font-medium text-ink-2">{x.label}</div>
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
          <ul className="mt-2 divide-y divide-line rounded-xl border border-line">
            {open.map((r) => (
              <li
                key={r.id}
                className="flex items-center justify-between gap-3 px-3 py-2 text-[13px]"
              >
                <span className="min-w-0 truncate">
                  {r.learner} · {scs.find((x) => x.id === r.scenarioId)?.title}
                </span>
                <Link
                  href={`/app/results/${r.id}`}
                  className="shrink-0 text-brand hover:underline"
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
