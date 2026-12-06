"use client";

// Quality operations on the Quality page: sampled evaluations (Q03), regression runs (Q08),
// assessor calibration (AS06), translation sampling (L06) and the monthly report (Q09).

import { nanoid } from "nanoid";
import { useMemo, useRef, useState } from "react";
import {
  Download,
  Languages,
  Play,
  Printer,
  Sparkles,
  Upload,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { authHeader } from "@/lib/ai/client";
import { runRegressions, probesOf } from "@/lib/regression";
import {
  agreement,
  calibrationStatus,
  parseCalibrationCsv,
} from "@/lib/calibration";
import {
  EVAL_DIMS,
  evalAverages,
  monthlyReport,
  sampleReplies,
  sampleTranslation,
  translationAccuracy,
  type ReplyRef,
} from "@/lib/qualityOps";
import {
  CALIBRATION_TARGET,
  TRANSLATION_TARGET,
  type CalibrationSet,
  type Evaluation,
  type RegressionRun,
  type TranslationSample,
} from "@/lib/types";
import { Badge, Button, Card, Segmented } from "@/components/ui";
import { fmtDateTime } from "@/lib/format";

type Tab = "eval" | "regression" | "calibration" | "translation" | "report";

export function QualityOps() {
  const [tab, setTab] = useState<Tab>("eval");
  return (
    <Card className="overflow-hidden p-0">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
        <div>
          <h2 className="text-[15px] font-semibold">Quality operations</h2>
          <p className="text-[12.5px] text-muted">
            Sampled reviews of AI replies, regression runs, marker calibration,
            translation checks and the monthly report.
          </p>
        </div>
        <Segmented
          value={tab}
          onChange={setTab}
          items={[
            { value: "eval", label: "Evaluations" },
            { value: "regression", label: "Regression" },
            { value: "calibration", label: "Calibration" },
            { value: "translation", label: "Translations" },
            { value: "report", label: "Monthly report" },
          ]}
        />
      </div>
      <div className="p-5">
        {tab === "eval" && <Evaluations />}
        {tab === "regression" && <Regressions />}
        {tab === "calibration" && <Calibration />}
        {tab === "translation" && <TranslationCheck />}
        {tab === "report" && <MonthlyReport />}
      </div>
    </Card>
  );
}

const Score = ({ v }: { v: number }) => (
  <span className={v >= 4 ? "text-ok" : v >= 3 ? "text-warn" : "text-danger"}>
    {v || "–"}
  </span>
);

type Draft = ReplyRef & {
  scores: Evaluation["scores"];
  note: string;
  ai: boolean;
  busy?: boolean;
};

function Evaluations() {
  const session = useStore((s) => s.session)!;
  const runs = useStore((s) => s.runs);
  const ops = useStore((s) => s.ops);
  const agents = useStore((s) => s.agents);
  const scenarios = useStore((s) => s.scenarios);
  const saveOps = useStore((s) => s.saveOps);
  const [sample, setSample] = useState<Draft[]>([]);
  const evals = ops.filter((o): o is Evaluation => o.type === "evaluation");
  const avg = evalAverages(evals);
  const name = (id: string) => agents.find((a) => a.id === id)?.name ?? id;

  const draw = () => {
    const next = sampleReplies(runs, ops, 10).map((r) => ({
      ...r,
      scores: { accuracy: 3, role: 3, rules: 3, pedagogy: 3 },
      note: "",
      ai: false,
    }));
    if (!next.length)
      alert(
        "No AI replies left to evaluate. Replies appear here once learners play with the AI on.",
      );
    setSample(next);
  };
  const patch = (i: number, p: Partial<Draft>) =>
    setSample((xs) => xs.map((x, j) => (j === i ? { ...x, ...p } : x)));

  async function judge(i: number) {
    const x = sample[i];
    const a = agents.find((g) => g.id === x.agentId);
    const s = scenarios.find((g) => g.id === x.scenarioId);
    patch(i, { busy: true });
    const res = await fetch("/api/ai/evaluate", {
      method: "POST",
      headers: { "content-type": "application/json", ...(await authHeader()) },
      body: JSON.stringify({
        character: a ? `${a.name}, ${a.title}. ${a.background}` : "Character",
        rules: a?.rules ?? [],
        redLines: a?.redLines ?? [],
        situation: s?.briefing || s?.title || "",
        message: x.message,
        reply: x.reply,
      }),
    }).catch(() => null);
    if (!res?.ok) {
      patch(i, { busy: false });
      alert("The AI judge is not available. Score this reply by hand.");
      return;
    }
    const { result } = (await res.json()) as {
      result: Evaluation["scores"] & { note: string };
    };
    patch(i, {
      busy: false,
      ai: true,
      note: result.note,
      scores: {
        accuracy: result.accuracy,
        role: result.role,
        rules: result.rules,
        pedagogy: result.pedagogy,
      },
    });
  }
  function save(i: number) {
    const x = sample[i];
    const now = new Date().toISOString();
    saveOps({
      id: `ev-${nanoid(8)}`,
      type: "evaluation",
      runId: x.runId,
      event: x.event,
      agentId: x.agentId,
      reply: x.reply,
      scores: x.scores,
      note: x.note || undefined,
      by: session.name,
      ai: x.ai,
      at: now,
      updatedAt: now,
    });
    setSample((xs) => xs.filter((_, j) => j !== i));
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-2xl text-[13px] text-muted">
          Draw a random sample of AI replies from real runs and score each on
          accuracy, role fidelity, rule adherence and teaching value (1-5), by
          hand or with the AI judge.
        </p>
        <Button size="sm" variant="primary" onClick={draw}>
          <Sparkles size={14} /> Sample 10 replies
        </Button>
      </div>
      {avg.n > 0 && (
        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full text-[13px]">
            <thead className="bg-subtle text-left text-[12px] text-muted">
              <tr>
                <th className="px-3 py-2 font-medium">Character</th>
                <th className="px-3 py-2 font-medium">Evaluated</th>
                {EVAL_DIMS.map((d) => (
                  <th key={d} className="px-3 py-2 font-medium capitalize">
                    {d}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line font-mono">
              <tr className="font-semibold">
                <td className="px-3 py-2 font-sans">All</td>
                <td className="px-3 py-2">{avg.n}</td>
                {EVAL_DIMS.map((d) => (
                  <td key={d} className="px-3 py-2">
                    <Score v={avg.all[d]} />
                  </td>
                ))}
              </tr>
              {avg.byAgent.map((r) => (
                <tr key={r.agentId}>
                  <td className="px-3 py-2 font-sans">{name(r.agentId)}</td>
                  <td className="px-3 py-2">{r.n}</td>
                  {EVAL_DIMS.map((d) => (
                    <td key={d} className="px-3 py-2">
                      <Score v={r[d]} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {sample.length === 0 && avg.n === 0 && (
        <p className="rounded-lg bg-subtle px-4 py-5 text-center text-[13px] text-muted">
          No evaluations yet. Draw a sample to start.
        </p>
      )}
      {sample.map((x, i) => (
        <div
          key={`${x.runId}#${x.event}`}
          className="space-y-2 rounded-xl border border-line p-3 text-[13px]"
        >
          <div className="text-[12px] text-muted">
            {name(x.agentId)} ·{" "}
            {scenarios.find((s) => s.id === x.scenarioId)?.title}
          </div>
          {x.message && <p className="text-muted">Learner: “{x.message}”</p>}
          <p>“{x.reply}”</p>
          <div className="flex flex-wrap items-center gap-3">
            {EVAL_DIMS.map((d) => (
              <label key={d} className="flex items-center gap-1 capitalize">
                {d}
                <select
                  value={x.scores[d]}
                  onChange={(e) =>
                    patch(i, {
                      scores: { ...x.scores, [d]: Number(e.target.value) },
                    })
                  }
                  className="h-8 rounded-lg border border-line px-1"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
            ))}
            <input
              value={x.note}
              onChange={(e) => patch(i, { note: e.target.value })}
              placeholder="Note"
              aria-label="Note"
              className="h-8 min-w-40 flex-1 rounded-lg border border-line px-2"
            />
            <Button size="sm" onClick={() => judge(i)} disabled={x.busy}>
              {x.busy ? "Judging…" : "AI judge"}
            </Button>
            <Button size="sm" variant="primary" onClick={() => save(i)}>
              Save
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}

function Regressions() {
  const ops = useStore((s) => s.ops);
  const agents = useStore((s) => s.agents);
  const [busy, setBusy] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const runs = ops
    .filter((o): o is RegressionRun => o.type === "regression")
    .sort((a, b) => b.at.localeCompare(a.at));
  const withProbes = agents.filter((a) => probesOf(a).length);
  return (
    <div className="space-y-4">
      <p className="max-w-2xl text-[13px] text-muted">
        When a character&apos;s persona, its knowledge or the AI model changes,
        the Test Bench lines you rated run again automatically and each new
        reply is judged against the one you accepted. Rate lines on the Test
        Bench to add probes.
      </p>
      <div className="flex flex-wrap gap-2">
        {withProbes.map((a) => (
          <Button
            key={a.id}
            size="sm"
            disabled={!!busy}
            onClick={async () => {
              setBusy(a.id);
              await runRegressions({ force: a.id });
              setBusy(null);
            }}
          >
            <Play size={13} />{" "}
            {busy === a.id ? "Running…" : `Run ${a.name} now`}
          </Button>
        ))}
        {!withProbes.length && (
          <span className="text-[13px] text-muted">
            No character has rated Test Bench lines yet.
          </span>
        )}
      </div>
      <ul className="divide-y divide-line rounded-xl border border-line">
        {runs.map((r) => {
          const judged = r.results.filter((x) => x.pass != null);
          const fails = judged.filter((x) => !x.pass).length;
          return (
            <li key={r.id} className="px-3 py-2.5 text-[13px]">
              <button
                className="flex w-full flex-wrap items-center gap-2 text-left"
                onClick={() => setOpen(open === r.id ? null : r.id)}
              >
                <span className="font-medium">
                  {agents.find((a) => a.id === r.agentId)?.name ?? r.agentId}
                </span>
                <span className="text-muted">
                  v{r.agentVersion} · {r.reason}
                </span>
                <span className="ml-auto text-[12px] text-muted">
                  {fmtDateTime(r.at)}
                </span>
                {r.results.length ? (
                  <Badge
                    tone={fails ? "danger" : judged.length ? "ok" : "neutral"}
                  >
                    {judged.length
                      ? `${judged.length - fails}/${judged.length} pass`
                      : "not judged"}
                  </Badge>
                ) : (
                  <Badge>baseline</Badge>
                )}
              </button>
              {open === r.id && (
                <ul className="mt-2 space-y-2">
                  {r.results.map((x) => (
                    <li key={x.testId} className="rounded-lg bg-subtle p-2">
                      <div className="text-muted">Probe: {x.prompt}</div>
                      <div>“{x.reply}”</div>
                      <div
                        className={
                          x.pass === false
                            ? "text-danger"
                            : x.pass
                              ? "text-ok"
                              : "text-muted"
                        }
                      >
                        {x.pass == null
                          ? "Not judged"
                          : x.pass
                            ? "Pass"
                            : "Fail"}
                        {x.note ? ` · ${x.note}` : ""}
                      </div>
                    </li>
                  ))}
                  {!r.results.length && (
                    <li className="text-muted">
                      Starting point recorded; the next change runs the probes.
                    </li>
                  )}
                </ul>
              )}
            </li>
          );
        })}
        {!runs.length && (
          <li className="px-3 py-5 text-center text-[13px] text-muted">
            No regression runs yet.
          </li>
        )}
      </ul>
    </div>
  );
}

function Calibration() {
  const session = useStore((s) => s.session)!;
  const ops = useStore((s) => s.ops);
  const saveOps = useStore((s) => s.saveOps);
  const file = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const sets = ops
    .filter((o): o is CalibrationSet => o.type === "calibration")
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const status = calibrationStatus(ops);

  async function run(set: CalibrationSet) {
    const auth = await authHeader();
    const items = [...set.items];
    for (let i = 0; i < items.length; i++) {
      setProgress(`${i + 1} / ${items.length}`);
      const it = items[i];
      const res = await fetch("/api/ai/assess", {
        method: "POST",
        headers: { "content-type": "application/json", ...auth },
        body: JSON.stringify({
          pass: 1,
          lang: "en",
          scenario: { title: set.title, briefing: "" },
          question: it.question,
          rubric: it.rubric,
          mustMention: [],
          answer: it.answer,
          redactNames: [],
        }),
      }).catch(() => null);
      if (!res?.ok) {
        setProgress(null);
        alert(
          "The AI assessor is not available. Check the AI settings and try again.",
        );
        return;
      }
      items[i] = {
        ...it,
        ai: ((await res.json()) as { result: { score: number } }).result.score,
      };
    }
    const a = agreement(items);
    const now = new Date().toISOString();
    saveOps({
      ...set,
      items,
      ranAt: now,
      agreement: a?.agreement,
      mae: a?.mae,
      updatedAt: now,
    });
    setProgress(null);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-2xl text-[13px] text-muted">
          Upload answers your experts have marked (CSV columns: question,
          rubric, answer, score 0-100). The AI assessor marks them too; it
          should agree within 20 points on at least{" "}
          {Math.round(CALIBRATION_TARGET * 100)}% of answers. A site can require
          this before AI marks count towards grades (Settings → Site profile).
        </p>
        <div className="flex items-center gap-2">
          <Badge tone={status.passed ? "ok" : "warn"}>
            {status.set
              ? `${Math.round((status.set.agreement ?? 0) * 100)}% agreement`
              : "Not calibrated"}
          </Badge>
          <input
            ref={file}
            type="file"
            accept=".csv,.tsv,text/csv"
            className="hidden"
            aria-label="Expert marks CSV"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const items = parseCalibrationCsv(await f.text());
              e.target.value = "";
              if (!items.length) {
                alert(
                  "No marked answers found. The first row needs the column names answer and score.",
                );
                return;
              }
              saveOps({
                id: `cal-${nanoid(8)}`,
                type: "calibration",
                title: f.name.replace(/\.\w+$/, ""),
                items,
                by: session.name,
                updatedAt: new Date().toISOString(),
              });
            }}
          />
          <Button size="sm" onClick={() => file.current?.click()}>
            <Upload size={14} /> Upload expert marks
          </Button>
        </div>
      </div>
      {sets.map((s) => {
        const a = agreement(s.items);
        return (
          <div
            key={s.id}
            className="rounded-xl border border-line p-3 text-[13px]"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{s.title}</span>
              <span className="text-muted">{s.items.length} answers</span>
              {a && (
                <Badge
                  tone={a.agreement >= CALIBRATION_TARGET ? "ok" : "danger"}
                >
                  {Math.round(a.agreement * 100)}% within 20 pts · MAE {a.mae}
                </Badge>
              )}
              <span className="ml-auto text-[12px] text-muted">
                {s.ranAt ? `Run ${fmtDateTime(s.ranAt)}` : "Not run yet"}
              </span>
              <Button
                size="sm"
                variant="primary"
                disabled={!!progress}
                onClick={() => run(s)}
              >
                <Play size={13} />{" "}
                {progress ?? (s.ranAt ? "Run again" : "Run assessor")}
              </Button>
            </div>
            {s.ranAt && (
              <div className="mt-2 max-h-56 overflow-auto">
                <table className="w-full text-[12.5px]">
                  <thead className="text-left text-muted">
                    <tr>
                      <th className="py-1 pr-2 font-medium">Answer</th>
                      <th className="py-1 pr-2 font-medium">Expert</th>
                      <th className="py-1 pr-2 font-medium">AI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {s.items.map((it, i) => (
                      <tr
                        key={i}
                        className={
                          it.ai != null && Math.abs(it.ai - it.expert) > 20
                            ? "text-danger"
                            : ""
                        }
                      >
                        <td className="max-w-md truncate py-1 pr-2">
                          {it.answer}
                        </td>
                        <td className="py-1 pr-2 font-mono">{it.expert}</td>
                        <td className="py-1 pr-2 font-mono">{it.ai ?? "–"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function TranslationCheck() {
  const session = useStore((s) => s.session)!;
  const scenarios = useStore((s) => s.scenarios);
  const ops = useStore((s) => s.ops);
  const saveOps = useStore((s) => s.saveOps);
  const copies = scenarios.filter(
    (s) => s.sourceId && scenarios.some((x) => x.id === s.sourceId),
  );
  const samples = ops
    .filter((o): o is TranslationSample => o.type === "translation")
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const [pickId, setPickId] = useState(copies[0]?.id ?? "");
  const [open, setOpen] = useState<string | null>(null);

  const start = () => {
    const copy = scenarios.find((s) => s.id === pickId);
    const src = copy && scenarios.find((s) => s.id === copy.sourceId);
    if (!copy || !src) return;
    const items = sampleTranslation(src, copy, 20);
    if (!items.length) {
      alert("No translated texts found in this copy.");
      return;
    }
    const id = `tr-${nanoid(8)}`;
    saveOps({
      id,
      type: "translation",
      scenarioId: copy.id,
      lang: copy.lang ?? "en",
      items,
      by: session.name,
      updatedAt: new Date().toISOString(),
    });
    setOpen(id);
  };
  const rate = (s: TranslationSample, i: number, ok: boolean) =>
    saveOps({
      ...s,
      items: s.items.map((x, j) => (j === i ? { ...x, ok } : x)),
      updatedAt: new Date().toISOString(),
    });

  return (
    <div className="space-y-4">
      <p className="max-w-2xl text-[13px] text-muted">
        Check a random sample of 20 translated texts against the source. A
        native speaker marks each one right or wrong; the target is{" "}
        {Math.round(TRANSLATION_TARGET * 100)}% right.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <div className="w-80">
          <select
            value={pickId}
            onChange={(e) => setPickId(e.target.value)}
            className="h-9 w-full rounded-lg border border-line bg-surface px-2 text-[13px]"
            aria-label="Translated simulation"
          >
            {copies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title} ({c.lang})
              </option>
            ))}
            {!copies.length && (
              <option value="">No translated simulations yet</option>
            )}
          </select>
        </div>
        <Button size="sm" variant="primary" disabled={!pickId} onClick={start}>
          <Languages size={14} /> Draw 20 texts
        </Button>
      </div>
      {samples.map((s) => {
        const acc = translationAccuracy(s.items);
        const rated = s.items.filter((x) => x.ok != null).length;
        return (
          <div
            key={s.id}
            className="rounded-xl border border-line p-3 text-[13px]"
          >
            <button
              className="flex w-full flex-wrap items-center gap-2 text-left"
              onClick={() => setOpen(open === s.id ? null : s.id)}
            >
              <span className="font-medium">
                {scenarios.find((x) => x.id === s.scenarioId)?.title ??
                  s.scenarioId}
              </span>
              <Badge>{s.lang}</Badge>
              <span className="text-muted">
                {rated} / {s.items.length} checked
              </span>
              {acc != null && (
                <Badge tone={acc >= TRANSLATION_TARGET ? "ok" : "danger"}>
                  {Math.round(acc * 100)}% right
                </Badge>
              )}
              <span className="ml-auto text-[12px] text-muted">
                {fmtDateTime(s.updatedAt)}
              </span>
            </button>
            {open === s.id && (
              <ul className="mt-2 space-y-2">
                {s.items.map((x, i) => (
                  <li
                    key={i}
                    className="grid gap-2 rounded-lg bg-subtle p-2 md:grid-cols-[1fr_1fr_auto]"
                  >
                    <span className="text-muted">{x.source}</span>
                    <span>{x.text}</span>
                    <span className="flex gap-1">
                      <Button
                        size="sm"
                        variant={x.ok === true ? "primary" : "secondary"}
                        onClick={() => rate(s, i, true)}
                      >
                        Right
                      </Button>
                      <Button
                        size="sm"
                        variant={x.ok === false ? "danger" : "secondary"}
                        onClick={() => rate(s, i, false)}
                      >
                        Wrong
                      </Button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}

const esc = (s: string) =>
  s.replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!,
  );

function MonthlyReport() {
  const runs = useStore((s) => s.runs);
  const ops = useStore((s) => s.ops);
  const agents = useStore((s) => s.agents);
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const rows = useMemo(
    () => monthlyReport(month, runs, ops, agents),
    [month, runs, ops, agents],
  );

  const csv = () => {
    const body = [
      ["section", "measure", "value", "target"],
      ...rows.map((r) => [r.section, r.measure, r.value, r.target ?? ""]),
    ]
      .map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([body], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `4sim-quality-${month}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };
  const print = () => {
    const w = window.open("", "_blank");
    if (!w) return;
    const table = rows
      .map(
        (r) =>
          `<tr><td>${esc(r.section)}</td><td>${esc(r.measure)}</td><td>${esc(r.value)}</td><td>${esc(r.target ?? "")}</td></tr>`,
      )
      .join("");
    w.document.write(
      `<!doctype html><html><head><meta charset="utf-8"><title>4SiM quality report ${esc(month)}</title><style>body{font:13px system-ui,sans-serif;margin:32px;color:#111}h1{font-size:20px}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #ddd;padding:6px 8px;text-align:left}th{background:#f4f4f5}</style></head><body><h1>4SiM monthly quality report: ${esc(month)}</h1><p>Generated ${esc(new Date().toLocaleString())}</p><table><tr><th>Section</th><th>Measure</th><th>Value</th><th>Target</th></tr>${table}</table><script>window.onload=()=>window.print()</script></body></html>`,
    );
    w.document.close();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="h-9 rounded-lg border border-line px-2 text-[13px]"
          aria-label="Month"
        />
        <Button size="sm" onClick={csv}>
          <Download size={14} /> CSV
        </Button>
        <Button size="sm" onClick={print}>
          <Printer size={14} /> Print or save as PDF
        </Button>
      </div>
      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full text-[13px]">
          <thead className="bg-subtle text-left text-[12px] text-muted">
            <tr>
              <th className="px-3 py-2 font-medium">Section</th>
              <th className="px-3 py-2 font-medium">Measure</th>
              <th className="px-3 py-2 font-medium">Value</th>
              <th className="px-3 py-2 font-medium">Target</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.measure}>
                <td className="px-3 py-2 text-muted">{r.section}</td>
                <td className="px-3 py-2">{r.measure}</td>
                <td className="px-3 py-2 font-mono">{r.value}</td>
                <td className="px-3 py-2 text-muted">{r.target ?? ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
