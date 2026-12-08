"use client";

import { CheckCircle2, CircleHelp, XCircle } from "lucide-react";
import type { AiTrace, Run, Scenario } from "@/lib/types";
import { describeIndicator, evaluateIndicators } from "@/lib/engine";
import { hintCount } from "@/lib/hints";
import { Badge, Card, cn } from "@/components/ui";
import { useT } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { runFactory } from "@/lib/factory/versions";

/** "Why did X say this?" (PRD Q01): what went into one AI reply. Staff only. */
export function TraceView({ name, trace }: { name: string; trace: AiTrace }) {
  const t = useT();
  const cost =
    trace.costCents != null
      ? `${trace.costCents.toFixed(3)} ¢`
      : t("not priced");
  return (
    <details className="group mt-1 ml-4 rounded-lg border border-line bg-subtle/40 text-[12px]">
      <summary className="flex cursor-pointer list-none items-center gap-1.5 px-2.5 py-1.5 text-muted hover:text-ink">
        <CircleHelp size={13} /> {t("Why did {name} say this?", { name })}
        <Badge
          tone={
            trace.safety === "pass"
              ? "ok"
              : trace.safety === "trimmed"
                ? "warn"
                : "danger"
          }
          className="ml-auto"
        >
          {trace.safety === "pass"
            ? t("safety pass")
            : trace.safety === "trimmed"
              ? t("safety trimmed")
              : t("safety blocked")}
        </Badge>
      </summary>
      <div className="grid gap-x-6 gap-y-2 border-t border-line px-3 py-2.5 sm:grid-cols-2">
        <Row k={t("Model")} v={`${trace.model} · ${trace.region}`} />
        <Row k={t("Prompt version")} v={trace.promptVersion} />
        <Row
          k={t("Persona version")}
          v={trace.agentVersion != null ? `v${trace.agentVersion}` : "–"}
        />
        <Row
          k={t("Stress when replying")}
          v={trace.moodBefore != null ? `${trace.moodBefore}/100` : "–"}
        />
        <Row
          k={t("Latency")}
          v={`${(trace.ms / 1000).toFixed(1)} s${trace.streamed ? ` (${t("streamed")})` : ""}`}
        />
        <Row
          k={t("Tokens · cost")}
          v={`${t("{n} in", { n: trace.tokensIn ?? "?" })} / ${t("{n} out", { n: trace.tokensOut ?? "?" })} · ${cost}`}
        />
        <Row k={t("Personal data removed")} v={String(trace.redacted ?? 0)} />
        <Row
          k={t("Hidden knowledge shared")}
          v={trace.revealed ? t("yes") : t("no")}
        />
        {trace.rules?.length ? (
          <div className="sm:col-span-2">
            <div className="font-medium text-ink-2">{t("Rules in force")}</div>
            <ul className="mt-0.5 list-disc pl-4 text-muted">
              {trace.rules.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>
        ) : null}
        {trace.chunks?.length ? (
          <div className="sm:col-span-2">
            <div className="font-medium text-ink-2">{t("Knowledge used")}</div>
            <ul className="mt-0.5 space-y-0.5 text-muted">
              {trace.chunks.map((c, i) => (
                <li key={i}>
                  <span className="text-ink-2">{c.title}</span> ·{" "}
                  {c.excerpt.slice(0, 160)}
                  {c.excerpt.length > 160 ? "…" : ""}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {trace.checks?.length ? (
          <div className="sm:col-span-2">
            <div className="font-medium text-ink-2">{t("Checks")}</div>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {trace.checks.map((c) => (
                <span
                  key={c.name}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5",
                    c.ok ? "bg-ok-soft text-ok" : "bg-danger-soft text-danger",
                  )}
                  title={c.detail}
                >
                  {c.ok ? <CheckCircle2 size={11} /> : <XCircle size={11} />}{" "}
                  {c.name}
                </span>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </details>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-muted">{k}</span>
      <span className="text-right font-mono text-ink-2">{v}</span>
    </div>
  );
}

/** Behaviour indicators (PRD AS04), hints used (PRD P09) and story events, for the debrief. */
export function BehaviourCard({
  run,
  scenario,
  agentName,
  docTitle,
}: {
  run: Run;
  scenario: Scenario;
  agentName: (id?: string) => string;
  docTitle: (id: string) => string;
}) {
  const t = useT();
  const factoryVersions = useStore((s) => s.factoryVersions);
  const results = evaluateIndicators(scenario, run);
  // Names of factory zones, assets and hazards for the factory indicators.
  const plant = runFactory(run, scenario, factoryVersions);
  const place = (id: string) =>
    plant?.zones.find((z) => z.id === id)?.name ??
    plant?.assets.find((a) => a.id === id)?.label ??
    (() => {
      const h = plant?.hotspots.find((x) => x.id === id);
      return h ? (plant?.assets.find((a) => a.id === h.assetId)?.label ?? h.id) : id;
    })();
  const hints = hintCount(run);
  const events = run.events.filter((e) => e.kind === "event");
  const intents = run.events.filter((e) => e.kind === "intent");
  const ownWords = intents.filter(
    (e) => e.kind === "intent" && e.confirmed,
  ).length;
  if (!results.length && !hints && !events.length && !intents.length)
    return null;
  return (
    <Card className="p-7">
      <h2 className="font-semibold">{t("Behaviour")}</h2>
      {results.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {results.map(({ indicator, met }) => (
            <li
              key={indicator.id}
              className="flex items-start gap-2 text-[14px]"
            >
              {met ? (
                <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-ok" />
              ) : (
                <XCircle size={16} className="mt-0.5 shrink-0 text-danger" />
              )}
              <span>
                {indicator.label ||
                  describeIndicator(indicator, scenario, agentName, docTitle, place)}
                {indicator.label && (
                  <span className="block text-[12px] text-muted">
                    {describeIndicator(
                      indicator,
                      scenario,
                      agentName,
                      docTitle,
                      place,
                    )}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 flex flex-wrap gap-2 text-[12.5px]">
        <Badge tone={hints ? "warn" : "neutral"}>
          {t.n(hints, "{n} hint used", "{n} hints used")}
        </Badge>
        {intents.length > 0 && (
          <Badge tone="neutral">
            {t.n(
              ownWords,
              "{n} decision in own words",
              "{n} decisions in own words",
            )}
          </Badge>
        )}
        {events.length > 0 && (
          <Badge tone="neutral">
            {t.n(events.length, "{n} event happened", "{n} events happened")}
          </Badge>
        )}
      </div>
    </Card>
  );
}
