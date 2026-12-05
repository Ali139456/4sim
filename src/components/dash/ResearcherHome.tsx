"use client";

import Link from "next/link";
import { Download, FlaskConical, Gauge, ShieldAlert, Target, Users } from "lucide-react";
import { useStore } from "@/lib/store";
import { KPI_KEYS } from "@/lib/types";
import { downloadRunsCsv, isTestRun, pseudonyms, withResearchConsent } from "@/lib/roles";
import { logRuns } from "@/lib/audit";
import { ExportMenu } from "@/components/ExportMenu";
import { Badge, Button, Card, KPI_COLOR, Progress } from "@/components/ui";
import { CATEGORY_DOT } from "@/components/AppShell";
import { BarChart, StatCard, mean, pct, today } from "./charts";

const KPI_LABEL = { production: "Production", quality: "Quality", safety: "Safety", morale: "Morale" } as const;

export function ResearcherHome() {
  const scenarios = useStore((s) => s.scenarios);
  const runs = useStore((s) => s.runs);
  const consents = useStore((s) => s.consents);

  // Only learners who allowed research use (PRD G11).
  const data = withResearchConsent(runs.filter((r) => r.status === "completed" && !isTestRun(r)), consents).sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  const who = pseudonyms(data);
  const participants = new Set(data.map((r) => r.learner)).size;
  const scores = data.map((r) => r.score ?? 0);
  const avg = mean(scores);
  const sd = scores.length > 1 ? Math.sqrt(scores.reduce((a, v) => a + (v - avg) ** 2, 0) / (scores.length - 1)) : 0;
  const passed = scores.filter((v) => v >= 70).length;
  const gated = data.filter((r) => r.safetyGate).length;

  const bins = [
    { label: "0–39", lo: 0, hi: 40, color: "var(--danger)" },
    { label: "40–59", lo: 40, hi: 60, color: "var(--warn)" },
    { label: "60–69", lo: 60, hi: 70, color: "var(--kpi-morale)" },
    { label: "70–84", lo: 70, hi: 85, color: "var(--brand)" },
    { label: "85–100", lo: 85, hi: 101, color: "var(--ok)" },
  ].map((b) => ({ label: b.label, color: b.color, value: scores.filter((v) => v >= b.lo && v < b.hi).length }));

  const perScenario = scenarios
    .map((s) => {
      const rs = data.filter((r) => r.scenarioId === s.id);
      const sc = rs.map((r) => r.score ?? 0);
      return { s, n: rs.length, mean: Math.round(mean(sc)), pass: pct(sc.filter((v) => v >= 70).length, sc.length), gate: pct(rs.filter((r) => r.safetyGate).length, rs.length) };
    })
    .filter((x) => x.n > 0 || x.s.status === "published")
    .sort((a, b) => b.n - a.n);

  // How each decision option was chosen, across all runs.
  const choices = new Map<string, { label: string; scenario: string; n: number; safety: boolean }>();
  for (const r of data) {
    const s = scenarios.find((x) => x.id === r.scenarioId);
    for (const e of r.events) {
      if (e.kind !== "decision") continue;
      const opt = s?.nodes.find((b) => b.id === e.blockId)?.data.options?.find((o) => o.id === e.optionId);
      const key = `${r.scenarioId}:${e.optionId}`;
      const cur = choices.get(key) ?? { label: e.label, scenario: s?.title ?? "Deleted", n: 0, safety: !!opt?.safetyCritical };
      cur.n += 1;
      choices.set(key, cur);
    }
  }
  const topChoices = [...choices.values()].sort((a, b) => b.n - a.n).slice(0, 6);
  const totalChoices = [...choices.values()].reduce((a, c) => a + c.n, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="font-mono text-[12px] text-muted">{today()} · anonymised dataset</p>
          <h1 className="mt-1 text-[22px] font-semibold tracking-tight sm:text-[28px]">Research analytics</h1>
          <p className="mt-1 max-w-2xl text-[14px] text-muted">
            <span className="font-medium text-ok">{data.length} completed {data.length === 1 ? "run" : "runs"}</span> from {participants} participant{participants === 1 ? "" : "s"}. Names are replaced
            with codes (P-001 …) and educators&apos; test runs are left out.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/app/results">
            <Button>Open dataset</Button>
          </Link>
          <Button variant="primary" disabled={!data.length} onClick={() => (logRuns(data, "exported", "Research CSV export"), downloadRunsCsv(data, scenarios, who))}>
            <Download size={15} /> Export CSV
          </Button>
          <ExportMenu runs={data} scenarios={scenarios} opts={{ who, research: true }} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Participants" value={participants} icon={<Users size={14} />} delta={`${data.length} ${data.length === 1 ? "run" : "runs"}`} meta="pseudonymised" bar={participants ? 100 : 0} color="var(--ai)" />
        <StatCard label="Mean score" value={scores.length ? avg.toFixed(1) : "–"} icon={<Gauge size={14} />} delta={`SD ${sd.toFixed(1)}`} meta="0–100 scale" spark={scores} color="var(--brand)" tone="brand" />
        <StatCard label="Pass rate" value={`${pct(passed, scores.length)}%`} icon={<Target size={14} />} delta={`${passed}/${scores.length}`} meta="score ≥ 70" bar={pct(passed, scores.length)} />
        <StatCard
          label="Safety-gate rate"
          value={`${pct(gated, data.length)}%`}
          icon={<ShieldAlert size={14} />}
          delta={`${gated} ${gated === 1 ? "run" : "runs"}`}
          meta="unsafe choice made"
          tone={gated ? "danger" : "ok"}
          color="var(--danger)"
          bar={pct(gated, data.length)}
        />
      </div>

      {/* Research questionnaires (PRD R10-R14) */}
      {(() => {
        const both = data.filter((r) => r.surveys?.pre && r.surveys?.post);
        const gain = mean(both.map((r) => r.surveys!.post!.score - r.surveys!.pre!.score));
        const sus = data.flatMap((r) => (r.surveys?.sus ? [r.surveys.sus.score] : []));
        const tlx = data.flatMap((r) => (r.surveys?.tlx ? [r.surveys.tlx.raw] : []));
        const mot = data.flatMap((r) => (r.surveys?.motivation ? [r.surveys.motivation.mean] : []));
        const f = (v: number, n: number) => (n ? v.toFixed(1) : "–");
        return (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Knowledge gain" value={both.length ? `${gain > 0 ? "+" : ""}${gain.toFixed(1)}` : "–"} icon={<Target size={14} />} delta={`${both.length} pre/post pairs`} meta="post − pre, % correct" tone={gain >= 0 ? "ok" : "danger"} color="var(--ok)" />
            <StatCard label="Usability (SUS)" value={f(mean(sus), sus.length)} icon={<Gauge size={14} />} delta={`${sus.length} answers`} meta="0–100, 68 = average" bar={mean(sus)} color="var(--brand)" />
            <StatCard label="Workload (NASA-TLX)" value={f(mean(tlx), tlx.length)} icon={<Gauge size={14} />} delta={`${tlx.length} answers`} meta="raw TLX, 0–100" bar={mean(tlx)} color="var(--warn)" />
            <StatCard label="Motivation" value={f(mean(mot), mot.length)} icon={<Users size={14} />} delta={`${mot.length} answers`} meta="1–7 scale" bar={(mean(mot) / 7) * 100} color="var(--ai)" />
          </div>
        );
      })()}

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <Card className="p-5">
          <h3 className="text-[14px] font-semibold">Score distribution</h3>
          <p className="text-[12.5px] text-muted">Number of runs in each score band</p>
          <div className="mt-4">
            {data.length ? (
              <BarChart bars={bins} />
            ) : (
              <div className="flex h-[200px] items-center justify-center rounded-lg border border-dashed border-line text-[13px] text-muted">No runs yet.</div>
            )}
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="text-[14px] font-semibold">KPIs at the end of a run</h3>
          <p className="text-[12.5px] text-muted">Mean final value, and change from the scenario start</p>
          <div className="mt-4 space-y-4">
            {KPI_KEYS.map((k) => {
              const end = mean(data.map((r) => r.kpis[k]));
              const start = mean(data.map((r) => scenarios.find((s) => s.id === r.scenarioId)?.kpis[k] ?? r.kpis[k]));
              const d = Math.round(end - start);
              return (
                <div key={k}>
                  <div className="flex items-center justify-between text-[13px]">
                    <span>{KPI_LABEL[k]}</span>
                    <span className="flex items-center gap-2 font-mono text-[12px]">
                      {data.length > 0 && <span className={d > 0 ? "text-ok" : d < 0 ? "text-danger" : "text-muted"}>{d > 0 ? `+${d}` : d}</span>}
                      <span className="text-ink">{data.length ? Math.round(end) : "–"}</span>
                    </span>
                  </div>
                  <Progress value={data.length ? end : 0} color={KPI_COLOR[k]} className="mt-1.5" />
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <Card className="overflow-x-auto">
          <div className="px-5 pt-5">
            <h3 className="text-[14px] font-semibold">By simulation</h3>
            <p className="text-[12.5px] text-muted">Compare difficulty and safety across scenarios</p>
          </div>
          <table className="mt-3 w-full min-w-[560px] text-[13px]">
            <thead className="border-y border-line bg-subtle text-left text-[12px] text-muted">
              <tr>
                <th className="px-5 py-2 font-medium">Simulation</th>
                <th className="px-3 py-2 text-right font-medium">Runs</th>
                <th className="px-3 py-2 text-right font-medium">Mean</th>
                <th className="px-3 py-2 text-right font-medium">Pass</th>
                <th className="px-5 py-2 text-right font-medium">Safety gate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {perScenario.map(({ s, n, mean: m, pass, gate }) => (
                <tr key={s.id}>
                  <td className="px-5 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: CATEGORY_DOT[s.category] }} />
                      <span className="truncate font-medium">{s.title}</span>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono">{n}</td>
                  <td className="px-3 py-2.5 text-right font-mono">{n ? m : "–"}</td>
                  <td className="px-3 py-2.5 text-right font-mono">{n ? `${pass}%` : "–"}</td>
                  <td className="px-5 py-2.5 text-right">
                    {n ? <Badge tone={gate ? "danger" : "ok"}>{gate}%</Badge> : <span className="font-mono text-muted">–</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-[14px] font-semibold">Most common decisions</h3>
              <p className="text-[12.5px] text-muted">Share of all {totalChoices} choices made</p>
            </div>
            <FlaskConical size={16} className="text-ai" />
          </div>
          <div className="mt-4 space-y-3">
            {topChoices.map((c) => (
              <div key={`${c.scenario}${c.label}`}>
                <div className="flex items-start justify-between gap-3 text-[13px]">
                  <span className="min-w-0">
                    <span className="line-clamp-1 font-medium">{c.label}</span>
                    <span className="block truncate text-[11.5px] text-muted">{c.scenario}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    {c.safety && <Badge tone="danger">unsafe</Badge>}
                    <span className="font-mono text-[12px]">{pct(c.n, totalChoices)}%</span>
                  </span>
                </div>
                <Progress value={pct(c.n, totalChoices)} color={c.safety ? "var(--danger)" : "var(--ai)"} className="mt-1.5" />
              </div>
            ))}
            {topChoices.length === 0 && <p className="rounded-lg bg-subtle px-4 py-6 text-center text-[13px] text-muted">Decisions appear once learners play.</p>}
          </div>
        </Card>
      </div>
    </div>
  );
}
