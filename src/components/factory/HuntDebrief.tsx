"use client";

// Hazard hunt debrief and trainer review (spec §5.2): the annotated plan (hits ✓, misses ○ with the
// explanation, false alarms ×) and the same data as a table. Rule-scored; the trainer can override the
// score with a reason, as for written answers.

import { useState } from "react";
import { Search } from "lucide-react";
import { Badge, Button, Card, Input, Textarea } from "@/components/ui";
import { useT } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { palette } from "@/lib/factory/assets/palette";
import type { HuntResult } from "@/lib/factory/hunt";
import type { Factory } from "@/lib/factory/types";
import { PlantView, type CastMember, type PlanMark } from "./PlantView";
import { HAZARD_LABEL } from "./PlayFactory";

export interface HuntOverride {
  score: number;
  reason: string;
  by?: string;
  at?: string;
}

type Row =
  | { kind: "hit" | "miss"; n: number; hotspotId: string; markN?: number; typeOk?: boolean; riskOk?: boolean }
  | { kind: "false"; n: number; markN: number; markId: string };

/** Rows of the debrief table: every hazard (found or missed), then the false alarms. */
export function huntRows(result: HuntResult): Row[] {
  const markN = (id: string) => result.marks.findIndex((m) => m.id === id) + 1;
  const rows: Row[] = [];
  let n = 0;
  for (const h of result.hits) rows.push({ kind: "hit", n: ++n, hotspotId: h.hotspotId, markN: markN(h.markId), typeOk: h.typeOk, riskOk: h.riskOk });
  for (const id of result.misses) rows.push({ kind: "miss", n: ++n, hotspotId: id });
  for (const id of result.falseAlarms) rows.push({ kind: "false", n: ++n, markN: markN(id), markId: id });
  return rows;
}

export function HuntDebrief({
  factory,
  title,
  result,
  cast,
  staff,
  locked,
  override,
  onOverride,
}: {
  factory: Factory;
  title?: string;
  result: HuntResult;
  cast: CastMember[];
  staff: boolean;
  locked: boolean;
  override?: HuntOverride;
  onOverride: (o: HuntOverride | undefined) => void;
}) {
  const t = useT();
  const { theme } = useTheme();
  const pal = palette(theme);
  const rows = huntRows(result);
  const spot = (id: string) => factory.hotspots.find((h) => h.id === id);
  const firstZone =
    spot(result.hits[0]?.hotspotId ?? result.misses[0] ?? "")?.zoneId ?? result.marks[0]?.zoneId ?? factory.zones[0]?.id ?? "";
  const [zone, setZone] = useState(firstZone);
  const [editing, setEditing] = useState(false);
  const [score, setScore] = useState(String(override?.score ?? result.score));
  const [reason, setReason] = useState(override?.reason ?? "");
  const what = (id: string) => {
    const h = spot(id);
    return factory.assets.find((a) => a.id === h?.assetId)?.label ?? factory.zones.find((z) => z.id === h?.zoneId)?.name ?? id;
  };

  const marks: PlanMark[] = rows.flatMap((r): PlanMark[] => {
    if (r.kind === "miss") {
      const h = spot(r.hotspotId);
      return h ? [{ id: `row-${r.n}`, x: h.area.x, y: h.area.y, n: r.n, tone: "miss", label: t("{n}. Missed: {what}", { n: r.n, what: what(r.hotspotId) }) }] : [];
    }
    const id = r.kind === "false" ? r.markId : result.hits.find((h) => h.hotspotId === r.hotspotId)!.markId;
    const m = result.marks.find((x) => x.id === id);
    if (!m) return [];
    return [
      {
        id: `row-${r.n}`,
        x: m.x,
        y: m.y,
        n: r.n,
        tone: r.kind === "hit" ? "hit" : "false",
        label: r.kind === "hit" ? t("{n}. Found: {what}", { n: r.n, what: what(r.hotspotId) }) : t("{n}. False alarm", { n: r.n }),
      },
    ];
  });

  const shown = override?.score ?? result.score;
  return (
    <div data-hunt-debrief>
    <Card className="p-7">
      <h2 className="flex items-center gap-2 font-semibold">
        <Search size={17} className="text-amber-600" /> {t("Hazard hunt")}
        {title && <span className="font-normal text-muted">· {title}</span>}
      </h2>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-[14px] text-ink-2" data-hunt-score>
        <span className="text-[18px] font-semibold text-ink">{t("Score {score}/100", { score: shown })}</span>
        {override && <Badge tone="brand">{t("Set by the trainer")}</Badge>}
        <span>
          {t("{hits} of {n} hazards found", { hits: result.hits.length, n: result.hazards })} ·{" "}
          {t.n(result.falseAlarms.length, "{n} false alarm", "{n} false alarms")}
        </span>
        <Badge tone={shown >= result.passMark ? "ok" : "warn"}>{shown >= result.passMark ? t("Passed") : t("Not passed yet")}</Badge>
        {result.criticalMissed.length > 0 && (
          <Badge tone="danger">{t.n(result.criticalMissed.length, "{n} critical hazard missed", "{n} critical hazards missed")}</Badge>
        )}
      </div>
      {override?.reason && (
        <p className="mt-1 text-[13px] text-muted">
          {t("Reason:")} {override.reason}
        </p>
      )}

      <nav aria-label={t("Zones")} className="mt-4 flex flex-wrap gap-1.5">
        {factory.zones.map((z) => (
          <button
            key={z.id}
            type="button"
            aria-current={z.id === zone ? "location" : undefined}
            onClick={() => setZone(z.id)}
            className={`min-h-11 rounded-lg border px-3 text-[14px] font-medium ${z.id === zone ? "border-brand bg-brand text-white" : "border-line bg-surface text-ink hover:bg-subtle"}`}
          >
            {z.name}
          </button>
        ))}
      </nav>
      <div className="mt-3 h-[360px]" data-hunt-plan>
        <PlantView
          factory={factory}
          people={factory.people}
          cast={cast}
          zoneId={zone}
          pal={pal}
          onMove={(z) => setZone(z.id)}
          onInspect={() => {}}
          marks={marks}
          hereLabel={t("Shown")}
        />
      </div>
      <p className="mt-2 text-[13px] text-muted">{t("✓ found · ○ missed · × false alarm. Numbers match the table.")}</p>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-[14px]" data-hunt-table>
          <thead className="text-[12.5px] text-muted">
            <tr>
              <th className="py-1.5 pr-3 font-medium">#</th>
              <th className="py-1.5 pr-3 font-medium">{t("Where")}</th>
              <th className="py-1.5 pr-3 font-medium">{t("Result")}</th>
              <th className="py-1.5 pr-3 font-medium">{t("Kind")}</th>
              <th className="py-1.5 font-medium">{t("Why it matters")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              if (r.kind === "false") {
                const m = result.marks.find((x) => x.id === r.markId);
                return (
                  <tr key={r.n} className="border-t border-line align-top" data-row="false">
                    <td className="py-2 pr-3 font-semibold">{r.n}</td>
                    <td className="py-2 pr-3">{t("Your mark {n}", { n: r.markN })}</td>
                    <td className="py-2 pr-3 text-danger">× {t("False alarm")}</td>
                    <td className="py-2 pr-3">{m?.hazardType ? t(HAZARD_LABEL[m.hazardType]) : "–"}</td>
                    <td className="py-2 text-ink-2">{t("No hazard counted here.")}</td>
                  </tr>
                );
              }
              const h = spot(r.hotspotId);
              return (
                <tr key={r.n} className="border-t border-line align-top" data-row={r.kind}>
                  <td className="py-2 pr-3 font-semibold">{r.n}</td>
                  <td className="py-2 pr-3">{what(r.hotspotId)}</td>
                  <td className={`py-2 pr-3 ${r.kind === "hit" ? "text-ok" : "text-warn"}`}>
                    {r.kind === "hit" ? `✓ ${t("Found (mark {n})", { n: r.markN ?? 0 })}` : `○ ${t("Missed")}`}
                    {h?.critical && (
                      <>
                        {" "}
                        <Badge tone="danger">{t("Critical")}</Badge>
                      </>
                    )}
                  </td>
                  <td className="py-2 pr-3">
                    {h?.hazardType ? t(HAZARD_LABEL[h.hazardType]) : "–"}
                    {r.kind === "hit" && <span className="text-muted"> · {r.typeOk ? t("your kind was right") : t("your kind differed")}</span>}
                  </td>
                  <td className="py-2 text-ink-2">{h?.explanation}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {staff && !locked && (
        <div className="mt-4 border-t border-line pt-4">
          {!editing ? (
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => setEditing(true)}>{t("Change this score")}</Button>
              {override && <Button onClick={() => onOverride(undefined)}>{t("Use the rule-based score")}</Button>}
            </div>
          ) : (
            <div className="grid max-w-xl gap-2">
              <label className="text-[13px] font-medium text-ink-2">
                {t("Score (0–100)")}
                <Input type="number" min={0} max={100} value={score} onChange={(e) => setScore(e.target.value)} className="mt-1" />
              </label>
              <label className="text-[13px] font-medium text-ink-2">
                {t("Reason (required)")}
                <Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1" />
              </label>
              <div className="flex gap-2">
                <Button onClick={() => setEditing(false)}>{t("Cancel")}</Button>
                <Button
                  variant="primary"
                  disabled={!reason.trim() || score === "" || Number.isNaN(Number(score))}
                  onClick={() => {
                    onOverride({ score: Math.min(100, Math.max(0, Math.round(Number(score)))), reason: reason.trim() });
                    setEditing(false);
                  }}
                >
                  {t("Save score")}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
    </div>
  );
}
