"use client";

import { useMemo, useState } from "react";
import { nanoid } from "nanoid";
import { ClipboardPaste, Plus, Search, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import type { Competency, Factor } from "@/lib/types";
import {
  Badge,
  Button,
  Card,
  IconButton,
  Input,
  PageHeader,
  Segmented,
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

/** Factor library and competency framework (PRD F01-F08). */
export default function FrameworksPage() {
  const session = useStore((s) => s.session)!;
  const [tab, setTab] = useState<"factors" | "coverage" | "competencies">(
    "factors",
  );
  const canEdit = session.role === "educator" || session.role === "admin";
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Frameworks"
        title="Factors and competencies"
        subtitle="The human and organisational factors simulations address, and the competencies open answers are judged against."
        actions={
          <Segmented
            value={tab}
            onChange={setTab}
            items={[
              { value: "factors", label: "Factor library" },
              { value: "coverage", label: "Coverage" },
              { value: "competencies", label: "Competencies" },
            ]}
          />
        }
      />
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
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-xs">
          <Search
            size={15}
            className="absolute top-1/2 left-3 -translate-y-1/2 text-muted"
          />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search factors…"
            className="h-9 pl-9"
            aria-label="Search factors"
          />
        </div>
        <select
          value={group}
          onChange={(e) => setGroup(e.target.value as typeof group)}
          className="h-9 rounded-lg border border-line bg-surface px-2 text-[13px]"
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
          <div className="ml-auto flex gap-2">
            <Button
              variant="ghost"
              onClick={() => setPaste(paste === null ? "" : null)}
            >
              <ClipboardPaste size={15} /> Paste list
            </Button>
            <Button variant="primary" onClick={add}>
              <Plus size={15} /> Add factor
            </Button>
          </div>
        )}
      </div>

      {paste !== null && (
        <Card className="space-y-3 p-5">
          <div className="text-[14px] font-medium">
            Paste factors from a spreadsheet
          </div>
          <p className="text-[12.5px] text-muted">
            One per line: code, name, description. Existing codes are updated.
            The first letter sets the group (I, S or T).
          </p>
          <Textarea
            rows={6}
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
            placeholder={
              "S-20\tShift handover\tHow information passes between shifts"
            }
            className="font-mono text-[12.5px]"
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

      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-[13px]">
            <thead className="text-[11px] uppercase tracking-[0.06em] text-muted">
              <tr className="border-b border-line">
                <th className="w-[90px] px-5 py-2.5 font-semibold">Code</th>
                <th className="w-[220px] px-3 py-2.5 font-semibold">Name</th>
                <th className="px-3 py-2.5 font-semibold">Description</th>
                <th className="w-[90px] px-3 py-2.5 font-semibold">Used in</th>
                {canEdit && <th className="w-[44px]" />}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {list.map((f) => (
                <tr key={f.id} className="align-top">
                  <td className="px-5 py-2">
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
                    <div className="mt-0.5 text-[10.5px] text-muted">
                      {f.group.split(" ")[0]}
                    </div>
                  </td>
                  <td className="px-3 py-2">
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
                  <td className="px-3 py-2 text-muted">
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
                  <td className="px-3 py-2 font-mono text-[12.5px]">
                    {usedIn(f) || "–"}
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
          <div className="px-5 py-8 text-center text-[13px] text-muted">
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
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <p className="max-w-2xl text-[13px] text-muted">
          Each competency has level descriptors. Link an open question to a
          competency in the builder: the AI assessor uses these descriptors, and
          results show a competency profile.
        </p>
        {canEdit && (
          <Button variant="primary" onClick={add}>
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
          <Card key={c.id} className="overflow-hidden p-0">
            <button
              onClick={() => setOpen(isOpen ? null : c.id)}
              className="flex w-full items-center gap-3 px-5 py-3.5 text-left hover:bg-subtle/50"
            >
              <span className="font-mono text-[12px] text-muted">{c.code}</span>
              <span className="flex-1 text-[14.5px] font-semibold">
                {c.name}
              </span>
              <Badge tone="neutral">{c.levels.length} levels</Badge>
              <span className="text-[12px] text-muted">
                {used.length
                  ? `${used.length} simulation${used.length === 1 ? "" : "s"}`
                  : "Not used yet"}
              </span>
            </button>
            {isOpen && (
              <div className="space-y-4 border-t border-line px-5 py-4">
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
                        className="grid gap-2 sm:grid-cols-[180px_1fr_32px]"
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
                      className="mt-2 text-[12.5px] text-brand hover:underline"
                    >
                      + Add level
                    </button>
                  )}
                </div>
                <div>
                  <div className="text-[12px] font-medium text-muted">
                    Related factors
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
                              "rounded-full border px-2.5 py-0.5 text-[12px]",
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
                  <div className="flex justify-end">
                    <Button
                      variant="ghost"
                      className="text-danger hover:bg-danger-soft"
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
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        {groups.map((g) => (
          <Card key={g.group} className="p-4">
            <div className="text-[12px] text-muted">{g.group}</div>
            <div className="mt-1 text-2xl font-semibold">
              {g.covered}/{g.total}
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-subtle">
              <div
                className="h-full rounded-full bg-ok"
                style={{
                  width: `${g.total ? (g.covered / g.total) * 100 : 0}%`,
                }}
              />
            </div>
          </Card>
        ))}
      </div>
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
          <div className="text-[13px]">
            <b>{rows.length - gaps}</b> of {rows.length} factors are trained by
            at least one published simulation ·{" "}
            <span className={gaps ? "font-medium text-danger" : "text-ok"}>
              {plural(gaps, "gap")}
            </span>
          </div>
          <label className="flex items-center gap-2 text-[13px]">
            <input
              type="checkbox"
              checked={gapsOnly}
              onChange={(e) => setGapsOnly(e.target.checked)}
            />{" "}
            Gaps only
          </label>
        </div>
        <table className="w-full text-[13px]">
          <thead className="bg-subtle text-left text-[12px] text-muted">
            <tr>
              <th className="px-4 py-2 font-medium">Factor</th>
              <th className="px-4 py-2 font-medium">Group</th>
              <th className="px-4 py-2 font-medium">Published simulations</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr
                key={r.factor.id}
                className={cn(
                  "border-t border-line",
                  !r.scenarios.length && "bg-danger-soft/40",
                )}
              >
                <td className="px-4 py-2">
                  <Badge tone={r.scenarios.length ? "ok" : "danger"}>
                    {r.factor.code}
                  </Badge>{" "}
                  {r.factor.name}
                </td>
                <td className="px-4 py-2 text-muted">{r.factor.group}</td>
                <td className="px-4 py-2">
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
      </Card>
    </div>
  );
}
