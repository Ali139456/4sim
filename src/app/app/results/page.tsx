"use client";

import Link from "next/link";
import { useState } from "react";
import { BarChart3, CheckCircle2, Download, Gauge, ShieldAlert } from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { scoreRun } from "@/lib/engine";
import { KPI_KEYS } from "@/lib/types";
import { Badge, Button, Card, Empty, IconTile, PageHeader, cn } from "@/components/ui";

export default function ResultsPage() {
  const session = useStore((s) => s.session)!;
  const runs = useStore((s) => s.runs);
  const scenarios = useStore((s) => s.scenarios);
  const t = useT();
  const [filter, setFilter] = useState<"all" | "pending" | "approved">("all");
  const learner = session.role === "learner";
  const researcher = session.role === "researcher";

  const list = runs
    .filter((r) => r.status === "completed")
    .filter((r) => !learner || r.learner === session.name)
    .filter((r) => filter === "all" || r.review === filter);

  // Researchers see pseudonymised learners.
  const ids = new Map<string, string>();
  const who = (name: string) => {
    if (!researcher) return name;
    if (!ids.has(name)) ids.set(name, `P-${String(ids.size + 1).padStart(3, "0")}`);
    return ids.get(name)!;
  };

  function exportCsv() {
    const header = ["run_id", "participant", "scenario", "started", "finished", "outcome", "score", "safety_gate", "review", ...KPI_KEYS.map((k) => `end_${k}`), "decisions"];
    const rows = list.map((r) => {
      const s = scenarios.find((x) => x.id === r.scenarioId);
      const decisions = r.events.filter((e) => e.kind === "decision").map((e) => (e.kind === "decision" ? e.label : "")).join(" | ");
      return [r.id, who(r.learner), s?.title ?? r.scenarioId, r.startedAt, r.finishedAt ?? "", r.outcome ?? "", r.score ?? "", r.safetyGate ? 1 : 0, r.review, ...KPI_KEYS.map((k) => r.kpis[k]), decisions];
    });
    const csv = [header, ...rows].map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `4sim-results-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const avg = list.length ? Math.round(list.reduce((a, r) => a + (r.score ?? 0), 0) / list.length) : 0;
  const gated = list.filter((r) => r.safetyGate).length;

  return (
    <div className="space-y-6">
      <PageHeader
        tone="blue"
        eyebrow="Rule-based scoring"
        icon={<BarChart3 size={24} />}
        title={learner ? t("myTraining") : t("results")}
        subtitle={researcher ? "Learners are pseudonymised. Export for analysis." : "Scores are rule-based and provisional until a trainer approves them."}
        actions={
          !learner && (
            <Button onClick={exportCsv} disabled={!list.length}>
              <Download size={16} /> Export CSV
            </Button>
          )
        }
      />

      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Completed runs", value: list.length, tone: "blue", icon: CheckCircle2 },
          { label: "Average score", value: list.length ? avg : "–", tone: "teal", icon: Gauge },
          { label: "Safety gate triggered", value: gated, tone: "rose", icon: ShieldAlert },
        ].map((s) => (
          <Card key={s.label} className="flex items-center gap-4 p-5">
            <IconTile tone={s.tone} size={46}>
              <s.icon size={22} />
            </IconTile>
            <div>
              <div className="text-[13px] text-muted">{s.label}</div>
              <div className="font-mono text-[28px] font-semibold leading-tight">{s.value}</div>
            </div>
          </Card>
        ))}
      </div>

      {!learner && (
        <div className="flex gap-1.5">
          {(["all", "pending", "approved"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn("h-8 rounded-full border px-3 text-[13px] capitalize", filter === f ? "border-transparent bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-md shadow-blue-600/20" : "border-line bg-surface text-ink-2")}
            >
              {f === "pending" ? "Awaiting review" : f}
            </button>
          ))}
        </div>
      )}

      {list.length === 0 ? (
        <Empty icon={<BarChart3 size={28} />} title="No results yet" text="Completed simulations appear here." />
      ) : (
        <Card className="overflow-hidden">
          <table className="w-full text-[13.5px]">
            <thead className="bg-subtle text-left text-[12px] text-muted">
              <tr>
                <th className="px-5 py-2.5 font-medium">Simulation</th>
                <th className="px-3 py-2.5 font-medium">{researcher ? "Participant" : "Learner"}</th>
                <th className="px-3 py-2.5 font-medium">Date</th>
                <th className="px-3 py-2.5 font-medium">Outcome</th>
                <th className="px-3 py-2.5 text-right font-medium">Score</th>
                <th className="px-5 py-2.5 font-medium">Review</th>
              </tr>
            </thead>
            <tbody>
              {list.map((r) => {
                const s = scenarios.find((x) => x.id === r.scenarioId);
                const v = s ? scoreRun(s, r).verdict : null;
                return (
                  <tr key={r.id} className="border-t border-line hover:bg-subtle/50">
                    <td className="px-5 py-3">
                      <Link href={`/app/results/${r.id}`} className="font-medium hover:text-brand">
                        {s?.title ?? "Deleted simulation"}
                      </Link>
                    </td>
                    <td className="px-3 py-3 text-ink-2">{who(r.learner)}</td>
                    <td className="px-3 py-3 text-muted">{new Date(r.startedAt).toLocaleString()}</td>
                    <td className="px-3 py-3">
                      <Badge tone={r.outcome === "success" ? "ok" : r.outcome === "fail" ? "danger" : "warn"}>{r.outcome}</Badge>
                    </td>
                    <td className="px-3 py-3 text-right">
                      <span className="font-mono font-semibold">{r.score}</span>
                      <span className="block text-[11px] text-muted">{v}</span>
                    </td>
                    <td className="px-5 py-3">{r.review === "approved" ? <Badge tone="ok">Approved</Badge> : <Badge tone="warn">Provisional</Badge>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
