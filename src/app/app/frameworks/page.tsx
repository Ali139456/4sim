"use client";

import { useMemo, useState } from "react";
import { nanoid } from "nanoid";
import {
  BookOpenCheck,
  ClipboardPaste,
  Layers,
  Link2,
  Plus,
  Radar,
  Search,
  ShieldAlert,
  Target,
  Trash2,
} from "lucide-react";
import { useStore } from "@/lib/store";
import type { Competency, Factor } from "@/lib/types";
import {
  Badge,
  Button,
  Card,
  IconButton,
  IconTile,
  Input,
  PageHeader,
  Textarea,
  cn,
} from "@/components/ui";
import { plural } from "@/lib/format";
import Link from "next/link";
import { coverageByGroup, factorCoverage } from "@/lib/coverage";
import { alertDialog, confirmDialog } from "@/components/Dialogs";

const GROUPS: Factor["group"][] = [
  "Individual",
  "Social & organisational",
  "Technology & process",
];
const groupOf = (code: string): Factor["group"] =>
  code.startsWith("I")
    ? "Individual"
    : code.startsWith("T")
      ? "Technology & process"
      : "Social & organisational";

/** Colour per factor group: a dot and a soft pill. */
const GROUP_TONE: Record<Factor["group"], { dot: string; pill: string }> = {
  Individual: {
    dot: "bg-violet-500",
    pill: "bg-violet-500/10 text-violet-700 dark:text-violet-300",
  },
  "Social & organisational": {
    dot: "bg-sky-500",
    pill: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
  },
  "Technology & process": {
    dot: "bg-amber-500",
    pill: "bg-amber-500/12 text-amber-700 dark:text-amber-300",
  },
};
const toneOf = (g: string) =>
  GROUP_TONE[g as Factor["group"]] ?? GROUP_TONE.Individual;

const TABS = [
  { value: "factors", label: "Factor library", icon: Layers },
  { value: "coverage", label: "Coverage", icon: Radar },
  { value: "competencies", label: "Competencies", icon: Target },
] as const;

/** Factor library and competency framework (PRD F01-F08). */
export default function FrameworksPage() {
  const session = useStore((s) => s.session)!;
  const factors = useStore((s) => s.factors);
  const competencies = useStore((s) => s.competencies);
  const scenarios = useStore((s) => s.scenarios);
  const [tab, setTab] = useState<"factors" | "coverage" | "competencies">(
    "factors",
  );
  const canEdit = session.role === "educator" || session.role === "admin";
  const covered = useMemo(
    () =>
      factorCoverage(factors, scenarios).filter((r) => r.scenarios.length)
        .length,
    [factors, scenarios],
  );
  return (
    <div className="space-y-6">
      <PageHeader
        tone="violet"
        icon={<BookOpenCheck />}
        eyebrow="Frameworks"
        title="Factors and competencies"
        subtitle="The human and organisational factors simulations address, and the competencies open answers are judged against."
        stats={[
          { label: "Factors", value: factors.length, icon: <Layers /> },
          {
            label: "Competencies",
            value: competencies.length,
            icon: <Target />,
          },
          {
            label: "Covered factors",
            value: `${covered}/${factors.length}`,
            icon: <Radar />,
          },
          {
            label: "Gaps",
            value: factors.length - covered,
            icon: <ShieldAlert />,
          },
        ]}
      >
        <div className="flex flex-wrap gap-1.5 rounded-2xl bg-white/70 p-1 shadow-sm ring-1 ring-line backdrop-blur sm:inline-flex dark:bg-zinc-900/60">
          {TABS.map((x) => {
            const on = tab === x.value;
            return (
              <button
                key={x.value}
                onClick={() => setTab(x.value)}
                aria-pressed={on}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-[13px] font-medium transition",
                  on
                    ? "bg-violet-600 text-white shadow-sm shadow-violet-600/30"
                    : "text-ink-2 hover:bg-subtle hover:text-ink",
                )}
              >
                <x.icon size={14} aria-hidden />
                {x.label}
              </button>
            );
          })}
        </div>
      </PageHeader>
      {tab === "factors" ? (
        <FactorLibrary canEdit={canEdit} />
      ) : tab === "coverage" ? (
        <Coverage />
      ) : (
        <CompetencyFramework canEdit={canEdit} />
      )}
    </div>
  );
}

function FactorLibrary({ canEdit }: { canEdit: boolean }) {
  const factors = useStore((s) => s.factors);
  const scenarios = useStore((s) => s.scenarios);
  const saveFactor = useStore((s) => s.saveFactor);
  const deleteFactor = useStore((s) => s.deleteFactor);
  const [q, setQ] = useState("");
  const [group, setGroup] = useState<Factor["group"] | "all">("all");
  const [paste, setPaste] = useState<string | null>(null);

  const usedIn = (f: Factor) =>
    scenarios.filter((s) => s.factors.some((x) => x.split(" ")[0] === f.code))
      .length;
  const list = useMemo(
    () =>
      [...factors]
        .sort((a, b) =>
          a.code.localeCompare(b.code, undefined, { numeric: true }),
        )
        .filter(
          (f) =>
            (group === "all" || f.group === group) &&
            `${f.code} ${f.name} ${f.description}`
              .toLowerCase()
              .includes(q.toLowerCase()),
        ),
    [factors, q, group],
  );

  function add() {
    const n = factors.filter((f) => f.code.startsWith("I-")).length + 1;
    saveFactor({
      id: `f-${nanoid(6)}`,
      code: `I-${String(n + 10).padStart(2, "0")}`,
      name: "New factor",
      group: "Individual",
      description: "",
    });
  }

  /** One factor per line: code, name, description (comma, tab or semicolon separated). */
  function importLines() {
    let added = 0;
    for (const line of (paste ?? "").split(/\r?\n/)) {
      const [code, name, ...rest] = line
        .split(/\t|;|,(?=(?:[^"]*"[^"]*")*[^"]*$)/)
        .map((x) => x.trim().replace(/^"|"$/g, ""));
      if (!code || !name || !/^[A-Z]{1,3}-?\d+/i.test(code)) continue;
      const existing = factors.find(
        (f) => f.code.toLowerCase() === code.toLowerCase(),
      );
      saveFactor({
        id: existing?.id ?? `f-${nanoid(6)}`,
        code: code.toUpperCase(),
        name,
        group: groupOf(code.toUpperCase()),
        description: rest.join(", ") || existing?.description || "",
      });
      added++;
    }
    void alertDialog(
      added
        ? { title: `Imported ${added} factors.`, tone: "ok" }
        : {
            title: "Nothing imported",
            message: "No lines in the form: code, name, description.",
            tone: "warn",
          },
    );
    if (added) setPaste(null);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:max-w-xs">
          <Search
            size={15}
            className="absolute top-1/2 left-3.5 -translate-y-1/2 text-muted"
          />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search factors…"
            className="h-10 rounded-xl pl-10"
            aria-label="Search factors"
          />
        </div>
        <select
          value={group}
          onChange={(e) => setGroup(e.target.value as typeof group)}
          className="h-10 rounded-xl border border-line bg-surface px-3 text-[13px]"
          aria-label="Group"
        >
          <option value="all">All groups ({factors.length})</option>
          {GROUPS.map((g) => (
            <option key={g} value={g}>
              {g} ({factors.filter((f) => f.group === g).length})
            </option>
          ))}
        </select>
        {canEdit && (
          <div className="flex gap-2 sm:ml-auto">
            <Button
              variant="ghost"
              className="h-10 rounded-xl"
              onClick={() => setPaste(paste === null ? "" : null)}
            >
              <ClipboardPaste size={15} /> Paste list
            </Button>
            <Button
              variant="primary"
              className="h-10 rounded-xl shadow-md shadow-brand/25"
              onClick={add}
            >
              <Plus size={15} /> Add factor
            </Button>
          </div>
        )}
      </div>

      {paste !== null && (
        <Card className="space-y-4 rounded-3xl border-violet-500/30 p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <IconTile tone="violet" size={36}>
              <ClipboardPaste size={17} />
            </IconTile>
            <div>
              <div className="text-[14.5px] font-semibold">
                Paste factors from a spreadsheet
              </div>
              <p className="text-[12.5px] text-muted">
                One per line: code, name, description. Existing codes are
                updated. The first letter sets the group (I, S or T).
              </p>
            </div>
          </div>
          <Textarea
            rows={6}
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
            placeholder={
              "S-20\tShift handover\tHow information passes between shifts"
            }
            className="rounded-xl font-mono text-[12.5px]"
          />
          <div className="flex gap-2">
            <Button
              variant="primary"
              onClick={importLines}
              disabled={!paste.trim()}
            >
              Import
            </Button>
            <Button variant="ghost" onClick={() => setPaste(null)}>
              Cancel
            </Button>
          </div>
        </Card>
      )}

      <Card className="overflow-hidden rounded-3xl p-0">
        <div className="max-h-[70vh] overflow-auto">
          <table className="w-full min-w-[720px] text-left text-[13px]">
            <thead className="sticky top-0 z-10 bg-subtle/95 text-[11px] uppercase tracking-[0.06em] text-muted backdrop-blur">
              <tr className="border-b border-line">
                <th className="w-[110px] px-5 py-3 font-semibold">Code</th>
                <th className="w-[220px] px-3 py-3 font-semibold">Name</th>
                <th className="px-3 py-3 font-semibold">Description</th>
                <th className="w-[90px] px-3 py-3 font-semibold">Used in</th>
                {canEdit && <th className="w-[44px]" />}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {list.map((f) => (
                <tr
                  key={f.id}
                  className="align-top transition-colors hover:bg-subtle/50"
                >
                  <td className="px-5 py-2.5">
                    {canEdit ? (
                      <input
                        value={f.code}
                        onChange={(e) =>
                          saveFactor({
                            ...f,
                            code: e.target.value.toUpperCase(),
                            group: groupOf(e.target.value.toUpperCase()),
                          })
                        }
                        className="w-full rounded border border-transparent bg-transparent font-mono text-[12.5px] hover:border-line focus:border-brand focus:outline-none"
                        aria-label="Code"
                      />
                    ) : (
                      <span className="font-mono text-[12.5px]">{f.code}</span>
                    )}
                    <span
                      className={cn(
                        "mt-1 inline-flex items-center gap-1 rounded-full px-1.5 py-px text-[10.5px] font-medium",
                        toneOf(f.group).pill,
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "h-1.5 w-1.5 rounded-full",
                          toneOf(f.group).dot,
                        )}
                      />
                      {f.group.split(" ")[0]}
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    {canEdit ? (
                      <input
                        value={f.name}
                        onChange={(e) =>
                          saveFactor({ ...f, name: e.target.value })
                        }
                        className="w-full rounded border border-transparent bg-transparent font-medium hover:border-line focus:border-brand focus:outline-none"
                        aria-label="Name"
                      />
                    ) : (
                      <span className="font-medium">{f.name}</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-muted">
                    {canEdit ? (
                      <textarea
                        value={f.description}
                        rows={1}
                        onChange={(e) =>
                          saveFactor({ ...f, description: e.target.value })
                        }
                        className="-my-1 w-[calc(100%+0.75rem)] resize-none rounded-md border border-transparent bg-transparent px-1.5 py-1 -mx-1.5 text-[12.5px] [field-sizing:content] hover:border-line focus:border-brand focus:outline-none"
                        aria-label="Description"
                      />
                    ) : (
                      f.description
                    )}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[12.5px]">
                    {usedIn(f) ? (
                      <span className="inline-flex min-w-7 justify-center rounded-full bg-brand-soft px-2 py-0.5 font-semibold text-brand">
                        {usedIn(f)}
                      </span>
                    ) : (
                      <span className="text-muted">–</span>
                    )}
                  </td>
                  {canEdit && (
                    <td className="py-1.5 pr-3">
                      <IconButton
                        label={`Delete ${f.code}`}
                        onClick={async () =>
                          (!usedIn(f) ||
                            (await confirmDialog({
                              title: `Delete ${f.code} from the library?`,
                              message: `It is used in ${usedIn(f)} simulations.`,
                              tone: "danger",
                              confirmLabel: "Delete",
                            }))) &&
                          deleteFactor(f.id)
                        }
                      >
                        <Trash2 size={14} />
                      </IconButton>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {list.length === 0 && (
          <div className="flex flex-col items-center gap-3 px-5 py-12 text-center text-[13px] text-muted">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-subtle">
              <Search size={18} />
            </span>
            No factors match.
          </div>
        )}
      </Card>
    </div>
  );
}

function CompetencyFramework({ canEdit }: { canEdit: boolean }) {
  const competencies = useStore((s) => s.competencies);
  const factors = useStore((s) => s.factors);
  const scenarios = useStore((s) => s.scenarios);
  const saveCompetency = useStore((s) => s.saveCompetency);
  const deleteCompetency = useStore((s) => s.deleteCompetency);
  const [open, setOpen] = useState<string | null>(competencies[0]?.id ?? null);

  function add() {
    const c: Competency = {
      id: `cp-${nanoid(6)}`,
      code: `C-${competencies.length + 1}`,
      name: "New competency",
      description: "",
      levels: [
        { label: "Not yet competent", descriptor: "" },
        { label: "Competent", descriptor: "" },
        { label: "Strong", descriptor: "" },
      ],
      factorCodes: [],
    };
    saveCompetency(c);
    setOpen(c.id);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-[13px] text-muted">
          Each competency has level descriptors. Link an open question to a
          competency in the builder: the AI assessor uses these descriptors, and
          results show a competency profile.
        </p>
        {canEdit && (
          <Button
            variant="primary"
            className="h-10 rounded-xl shadow-md shadow-brand/25"
            onClick={add}
          >
            <Plus size={15} /> Add competency
          </Button>
        )}
      </div>
      {competencies.map((c) => {
        const set = (patch: Partial<Competency>) =>
          saveCompetency({ ...c, ...patch });
        const used = scenarios.filter(
          (s) =>
            s.competencies?.includes(c.id) ||
            s.nodes.some((n) => n.data.competencyId === c.id),
        );
        const isOpen = open === c.id;
        return (
          <Card
            key={c.id}
            className={cn(
              "overflow-hidden rounded-3xl p-0 transition duration-200",
              isOpen
                ? "border-violet-500/35 shadow-lg shadow-violet-500/5"
                : "hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-xl hover:shadow-brand/5",
            )}
          >
            <button
              onClick={() => setOpen(isOpen ? null : c.id)}
              aria-expanded={isOpen}
              className="flex w-full flex-wrap items-center gap-3 px-5 py-4 text-left hover:bg-subtle/40"
            >
              <span
                aria-hidden
                className={cn(
                  "grid h-10 w-10 shrink-0 place-items-center rounded-xl",
                  isOpen
                    ? "bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white shadow-sm"
                    : "bg-violet-500/12 text-violet-600 dark:text-violet-400",
                )}
              >
                <Target size={18} />
              </span>
              <span className="rounded-md bg-subtle px-1.5 py-0.5 font-mono text-[12px] text-muted">
                {c.code}
              </span>
              <span className="min-w-0 flex-1 text-[15px] font-semibold tracking-tight">
                {c.name}
              </span>
              <Badge tone="neutral">{c.levels.length} levels</Badge>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-medium",
                  used.length
                    ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "bg-subtle text-muted",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    used.length ? "bg-emerald-500" : "bg-slate-400",
                  )}
                />
                {used.length
                  ? `${used.length} simulation${used.length === 1 ? "" : "s"}`
                  : "Not used yet"}
              </span>
            </button>
            {isOpen && (
              <div className="space-y-5 border-t border-line px-5 py-5">
                <div className="grid gap-3 sm:grid-cols-[120px_1fr]">
                  <label className="block">
                    <span className="text-[12px] font-medium text-muted">
                      Code
                    </span>
                    <Input
                      value={c.code}
                      disabled={!canEdit}
                      onChange={(e) => set({ code: e.target.value })}
                      className="mt-1 h-9 font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[12px] font-medium text-muted">
                      Name
                    </span>
                    <Input
                      value={c.name}
                      disabled={!canEdit}
                      onChange={(e) => set({ name: e.target.value })}
                      className="mt-1 h-9"
                    />
                  </label>
                </div>
                <label className="block">
                  <span className="text-[12px] font-medium text-muted">
                    What it means
                  </span>
                  <Textarea
                    rows={2}
                    value={c.description}
                    disabled={!canEdit}
                    onChange={(e) => set({ description: e.target.value })}
                    className="mt-1"
                  />
                </label>
                <div>
                  <div className="text-[12px] font-medium text-muted">
                    Levels, lowest first (the rubric)
                  </div>
                  <div className="mt-2 space-y-2">
                    {c.levels.map((l, i) => (
                      <div
                        key={i}
                        className="grid gap-2 rounded-2xl bg-subtle/60 p-2 sm:grid-cols-[180px_1fr_32px]"
                      >
                        <Input
                          value={l.label}
                          disabled={!canEdit}
                          onChange={(e) =>
                            set({
                              levels: c.levels.map((x, j) =>
                                j === i ? { ...x, label: e.target.value } : x,
                              ),
                            })
                          }
                          className="h-9 font-medium"
                          aria-label={`Level ${i + 1} name`}
                        />
                        <Textarea
                          rows={2}
                          value={l.descriptor}
                          disabled={!canEdit}
                          placeholder="What an answer at this level looks like"
                          onChange={(e) =>
                            set({
                              levels: c.levels.map((x, j) =>
                                j === i
                                  ? { ...x, descriptor: e.target.value }
                                  : x,
                              ),
                            })
                          }
                          className="text-[13px]"
                          aria-label={`Level ${i + 1} descriptor`}
                        />
                        {canEdit && c.levels.length > 2 ? (
                          <IconButton
                            label="Remove level"
                            onClick={() =>
                              set({
                                levels: c.levels.filter((_, j) => j !== i),
                              })
                            }
                          >
                            <Trash2 size={14} />
                          </IconButton>
                        ) : (
                          <span />
                        )}
                      </div>
                    ))}
                  </div>
                  {canEdit && c.levels.length < 5 && (
                    <button
                      onClick={() =>
                        set({
                          levels: [
                            ...c.levels,
                            {
                              label: `Level ${c.levels.length + 1}`,
                              descriptor: "",
                            },
                          ],
                        })
                      }
                      className="mt-2 rounded-full border border-dashed border-line-strong px-3 py-1 text-[12.5px] text-brand transition hover:border-brand/50 hover:bg-brand-soft/40"
                    >
                      + Add level
                    </button>
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-[12px] font-medium text-muted">
                    <Link2 size={13} aria-hidden /> Related factors
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {factors
                      .filter((f) => canEdit || c.factorCodes?.includes(f.code))
                      .map((f) => {
                        const on = c.factorCodes?.includes(f.code);
                        return (
                          <button
                            key={f.id}
                            disabled={!canEdit}
                            onClick={() =>
                              set({
                                factorCodes: on
                                  ? c.factorCodes!.filter((x) => x !== f.code)
                                  : [...(c.factorCodes ?? []), f.code],
                              })
                            }
                            className={cn(
                              "rounded-full border px-2.5 py-1 text-[12px] transition",
                              on
                                ? "border-brand bg-brand-soft text-brand-strong"
                                : "border-line text-muted hover:bg-subtle",
                            )}
                            title={f.description}
                          >
                            {f.code} {f.name}
                          </button>
                        );
                      })}
                  </div>
                </div>
                {canEdit && (
                  <div className="-mx-5 -mb-5 flex justify-end border-t border-line bg-subtle/40 px-5 py-3">
                    <Button
                      variant="ghost"
                      className="rounded-xl text-danger hover:bg-danger-soft"
                      onClick={async () =>
                        (!used.length ||
                          (await confirmDialog({
                            title: `Delete ${c.name}?`,
                            message: `It is used in ${plural(used.length, "simulation")}.`,
                            tone: "danger",
                            confirmLabel: "Delete",
                          }))) &&
                        deleteCompetency(c.id)
                      }
                    >
                      <Trash2 size={15} /> Delete competency
                    </Button>
                  </div>
                )}
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}

/** Which factors the published simulations train, gaps first (PRD F04). */
function Coverage() {
  const factors = useStore((s) => s.factors);
  const scenarios = useStore((s) => s.scenarios);
  const rows = useMemo(
    () => factorCoverage(factors, scenarios),
    [factors, scenarios],
  );
  const groups = coverageByGroup(rows);
  const [gapsOnly, setGapsOnly] = useState(false);
  const shown = (
    gapsOnly ? rows.filter((r) => !r.scenarios.length) : rows
  ).sort(
    (a, b) =>
      a.scenarios.length - b.scenarios.length ||
      a.factor.code.localeCompare(b.factor.code),
  );
  const gaps = rows.filter((r) => !r.scenarios.length).length;
  return (
    <div className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-3">
        {groups.map((g) => (
          <Card
            key={g.group}
            className="rounded-3xl p-5 transition duration-200 hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-xl hover:shadow-brand/5"
          >
            <div className="flex items-center gap-2 text-[12.5px] font-medium text-ink-2">
              <span
                aria-hidden
                className={cn("h-2 w-2 rounded-full", toneOf(g.group).dot)}
              />
              {g.group}
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-[28px] font-semibold tabular-nums tracking-tight">
                {g.covered}/{g.total}
              </span>
              <span className="text-[12px] text-muted" aria-hidden>
                {g.total ? Math.round((g.covered / g.total) * 100) : 0}%
              </span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-subtle">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600"
                style={{
                  width: `${g.total ? (g.covered / g.total) * 100 : 0}%`,
                }}
              />
            </div>
          </Card>
        ))}
      </div>
      <Card className="overflow-hidden rounded-3xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div className="text-[13px]">
            <b>{rows.length - gaps}</b> of {rows.length} factors are trained by
            at least one published simulation ·{" "}
            <span className={gaps ? "font-medium text-danger" : "text-ok"}>
              {plural(gaps, "gap")}
            </span>
          </div>
          <label className="flex cursor-pointer items-center gap-2 rounded-full border border-line bg-subtle/60 px-3 py-1.5 text-[13px] has-[:checked]:border-rose-500/40 has-[:checked]:bg-rose-500/10">
            <input
              type="checkbox"
              checked={gapsOnly}
              onChange={(e) => setGapsOnly(e.target.checked)}
            />{" "}
            Gaps only
          </label>
        </div>
        <div className="max-h-[70vh] overflow-auto">
          <table className="w-full min-w-[560px] text-[13px]">
            <thead className="sticky top-0 z-10 bg-subtle/95 text-left text-[11px] uppercase tracking-[0.06em] text-muted backdrop-blur">
              <tr>
                <th className="px-5 py-3 font-semibold">Factor</th>
                <th className="px-4 py-3 font-semibold">Group</th>
                <th className="px-4 py-3 font-semibold">
                  Published simulations
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr
                  key={r.factor.id}
                  className={cn(
                    "border-t border-line transition-colors hover:bg-subtle/50",
                    !r.scenarios.length && "bg-danger-soft/40",
                  )}
                >
                  <td className="px-5 py-2.5">
                    <Badge tone={r.scenarios.length ? "ok" : "danger"}>
                      {r.factor.code}
                    </Badge>{" "}
                    {r.factor.name}
                  </td>
                  <td className="px-4 py-2.5 text-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        aria-hidden
                        className={cn(
                          "h-1.5 w-1.5 shrink-0 rounded-full",
                          toneOf(r.factor.group).dot,
                        )}
                      />
                      {r.factor.group}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    {r.scenarios.length ? (
                      r.scenarios.map((x, i) => (
                        <span key={x.id}>
                          {i > 0 && ", "}
                          <Link
                            href={`/app/builder/${x.id}`}
                            className="text-brand hover:underline"
                          >
                            {x.title}
                          </Link>
                        </span>
                      ))
                    ) : (
                      <span className="font-medium text-danger">
                        Gap: no simulation trains this yet
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
