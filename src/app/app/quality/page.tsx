"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Flag, Gauge, MessagesSquare, Repeat } from "lucide-react";
import { useStore } from "@/lib/store";
import type { Run, RunFlag } from "@/lib/types";
import { FLAG_REASON } from "@/components/FlagLine";
import { Avatar, Badge, Button, Card, PageHeader, Segmented, cn } from "@/components/ui";

const words = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;
const fmt = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

/** AI quality monitor: reported lines, fallbacks, length, repeats and Test Bench results (PRD A13-A16). */
export default function QualityPage() {
  const session = useStore((s) => s.session)!;
  const runs = useStore((s) => s.runs);
  const agents = useStore((s) => s.agents);
  const scenarios = useStore((s) => s.scenarios);
  const updateRun = useStore((s) => s.updateRun);
  const [show, setShow] = useState<"open" | "all">("open");

  const stats = useMemo(() => {
    const per = new Map<string, { lines: number; ai: number; fallbacks: number; words: number; repeats: number; flags: number; open: number }>();
    const get = (id: string) => per.get(id) ?? (per.set(id, { lines: 0, ai: 0, fallbacks: 0, words: 0, repeats: 0, flags: 0, open: 0 }), per.get(id)!);
    for (const r of runs) {
      const aiOn = r.events.some((e) => e.kind === "agent" && e.ai);
      const last = new Map<string, string>();
      for (const e of r.events) {
        if (e.kind !== "agent") continue;
        const s = get(e.agentId);
        s.lines++;
        if (e.ai) {
          s.ai++;
          s.words += words(e.text);
        } else if (aiOn) s.fallbacks++;
        if (last.get(e.agentId) === e.text.trim()) s.repeats++;
        last.set(e.agentId, e.text.trim());
      }
      for (const f of r.flags ?? []) {
        const s = get(f.agentId);
        s.flags++;
        if (!f.resolved) s.open++;
      }
    }
    return per;
  }, [runs]);

  const flags = useMemo(
    () =>
      runs
        .flatMap((r) => (r.flags ?? []).map((f) => ({ r, f })))
        .filter(({ f }) => show === "all" || !f.resolved)
        .sort((a, b) => b.f.at.localeCompare(a.f.at)),
    [runs, show],
  );

  const totals = [...stats.values()].reduce((a, s) => ({ ai: a.ai + s.ai, fallbacks: a.fallbacks + s.fallbacks, words: a.words + s.words, repeats: a.repeats + s.repeats, open: a.open + s.open }), { ai: 0, fallbacks: 0, words: 0, repeats: 0, open: 0 });
  const testsBad = agents.reduce((a, g) => a + (g.tests ?? []).filter((t) => t.verdict === "bad").length, 0);

  function resolve(r: Run, f: RunFlag) {
    const note = prompt("Optional note (what you changed, or why it is fine):") ?? undefined;
    if (note === undefined) return;
    updateRun(r.id, { flags: (r.flags ?? []).map((x) => (x === f ? { ...x, resolved: { by: session.name, at: new Date().toISOString(), note: note.trim() || undefined } } : x)) });
  }

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="AI quality" title="Quality monitor" subtitle="Lines learners reported, AI failures that fell back to the script, and how each character does on the Test Bench." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Open reports", value: totals.open, icon: Flag, tone: totals.open ? "text-warn" : "text-ok" },
          { label: "Fallback rate", value: totals.ai + totals.fallbacks ? `${Math.round((totals.fallbacks / (totals.ai + totals.fallbacks)) * 100)}%` : "–", icon: AlertTriangle, tone: "text-muted" },
          { label: "Avg AI reply", value: totals.ai ? `${Math.round(totals.words / totals.ai)} words` : "–", icon: MessagesSquare, tone: "text-muted" },
          { label: "Test Bench fails", value: testsBad, icon: Gauge, tone: testsBad ? "text-danger" : "text-ok" },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-line bg-surface px-4 py-3.5">
            <s.icon size={15} className={s.tone} />
            <div className="mt-2 font-mono text-[22px] leading-none font-semibold">{s.value}</div>
            <div className="mt-1.5 text-[12px] text-muted">{s.label}</div>
          </div>
        ))}
      </div>

      <Card className="overflow-hidden p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <div>
            <h2 className="text-[15px] font-semibold">Reported lines</h2>
            <p className="text-[12.5px] text-muted">Learners can report any AI line during a simulation. Check it, fix the character or knowledge if needed, then mark it checked.</p>
          </div>
          <Segmented value={show} onChange={setShow} items={[{ value: "open", label: "Open" }, { value: "all", label: "All" }]} />
        </div>
        {flags.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-5 py-10 text-center text-[13px] text-muted">
            <CheckCircle2 size={22} className="text-ok" /> {show === "open" ? "No open reports." : "No reports yet."}
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {flags.map(({ r, f }) => {
              const a = agents.find((x) => x.id === f.agentId);
              const e = r.events[f.event];
              const before = [...r.events.slice(0, f.event)].reverse().find((x) => x.kind === "learner");
              return (
                <li key={`${r.id}-${f.event}-${f.at}`} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start">
                  <Avatar agent={a} size={34} />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
                      <span className="font-semibold">{a?.name ?? "Removed character"}</span>
                      <Badge tone={f.reason === "unsafe" ? "danger" : "warn"}>{FLAG_REASON[f.reason]}</Badge>
                      {f.resolved && <Badge tone="ok">Checked by {f.resolved.by}</Badge>}
                      <span className="text-muted">
                        {scenarios.find((s) => s.id === r.scenarioId)?.title ?? r.scenarioId} · {f.by} · {fmt(f.at)}
                      </span>
                    </div>
                    {before && before.kind === "learner" && <div className="text-[12.5px] text-muted">Learner: “{before.text}”</div>}
                    <div className="rounded-xl border border-line bg-subtle/40 px-3.5 py-2 text-[13.5px]">{e && "text" in e ? e.text : "(line not found)"}</div>
                    {f.note && <div className="text-[12.5px]">Learner&apos;s note: {f.note}</div>}
                    {f.resolved?.note && <div className="text-[12.5px] text-ok">Trainer: {f.resolved.note}</div>}
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Link href={`/app/results/${r.id}`}>
                      <Button size="sm" variant="ghost">
                        Open run
                      </Button>
                    </Link>
                    {!f.resolved && (
                      <Button size="sm" onClick={() => resolve(r, f)}>
                        Mark checked
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card className="overflow-hidden p-0">
        <div className="border-b border-line px-5 py-3.5">
          <h2 className="text-[15px] font-semibold">By character</h2>
          <p className="text-[12.5px] text-muted">Fallback: the AI was on but this line came from the script because the AI failed. Repeat: the same line twice in a row.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-[13px]">
            <thead className="text-[11px] uppercase tracking-[0.06em] text-muted">
              <tr className="border-b border-line">
                <th className="px-5 py-2.5 font-semibold">Character</th>
                <th className="px-3 py-2.5 font-semibold">AI lines</th>
                <th className="px-3 py-2.5 font-semibold">Fallbacks</th>
                <th className="px-3 py-2.5 font-semibold">Avg words</th>
                <th className="px-3 py-2.5 font-semibold">
                  <Repeat size={11} className="inline" /> Repeats
                </th>
                <th className="px-3 py-2.5 font-semibold">Reports</th>
                <th className="px-5 py-2.5 font-semibold">Test Bench</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {agents.map((a) => {
                const s = stats.get(a.id) ?? { lines: 0, ai: 0, fallbacks: 0, words: 0, repeats: 0, flags: 0, open: 0 };
                const ok = (a.tests ?? []).filter((t) => t.verdict === "ok").length;
                const bad = (a.tests ?? []).filter((t) => t.verdict === "bad").length;
                const avg = s.ai ? Math.round(s.words / s.ai) : 0;
                return (
                  <tr key={a.id}>
                    <td className="px-5 py-2.5">
                      <Link href={`/app/agents?id=${a.id}`} className="flex items-center gap-2.5 hover:underline">
                        <Avatar agent={a} size={26} />
                        <span className="font-medium">{a.name}</span>
                      </Link>
                    </td>
                    <td className="px-3 py-2.5 font-mono">{s.ai}</td>
                    <td className={cn("px-3 py-2.5 font-mono", s.fallbacks && "text-warn")}>{s.fallbacks}</td>
                    <td className={cn("px-3 py-2.5 font-mono", avg > 70 && "text-warn")}>{s.ai ? avg : "–"}</td>
                    <td className={cn("px-3 py-2.5 font-mono", s.repeats && "text-warn")}>{s.repeats}</td>
                    <td className="px-3 py-2.5">
                      {s.flags ? (
                        <Badge tone={s.open ? "warn" : "ok"}>
                          {s.open} open / {s.flags}
                        </Badge>
                      ) : (
                        <span className="text-muted">0</span>
                      )}
                    </td>
                    <td className="px-5 py-2.5">
                      {ok + bad ? (
                        <span className="font-mono">
                          <span className="text-ok">{ok} OK</span> · <span className={bad ? "text-danger" : "text-muted"}>{bad} not OK</span>
                        </span>
                      ) : (
                        <span className="text-muted">Not tested</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
