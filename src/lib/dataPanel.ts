// Data panel (PRD M08): a chart made from an uploaded CSV; story events can add points during play.

import type { DataPanel, Run, Scenario } from "./types";

/** Parse a CSV or TSV: first row = names, first column = labels, other columns = numbers. */
export function parseDataCsv(text: string, title = "Data"): DataPanel | null {
  const lines = text
    .replace(/^﻿/, "")
    .split(/\r?\n/)
    .filter((l) => l.trim());
  if (lines.length < 2) return null;
  const sep = lines[0].includes("\t")
    ? "\t"
    : lines[0].split(";").length > lines[0].split(",").length
      ? ";"
      : ",";
  const cells = (l: string) =>
    l.split(sep).map((c) => c.trim().replace(/^"|"$/g, ""));
  const head = cells(lines[0]);
  const rows = lines.slice(1).map(cells);
  const num = (c: string) =>
    Number(c.replace(/\s/g, "").replace(/,(\d+)$/, ".$1"));
  const cols = head.slice(1).map((name, i) => ({
    name: name || `Series ${i + 1}`,
    values: rows.map((r) => num(r[i + 1] ?? "")),
  }));
  const series = cols
    .filter((c) => c.values.some((v) => Number.isFinite(v)))
    .map((c) => ({
      ...c,
      values: c.values.map((v) => (Number.isFinite(v) ? v : 0)),
    }));
  if (!series.length) return null;
  return {
    title,
    chart: "line",
    labels: rows.map((r, i) => r[0] || String(i + 1)),
    series: series.slice(0, 4),
  };
}

/** The panel as the learner sees it now: the uploaded data plus the points events added so far. */
export function panelNow(
  s: Pick<Scenario, "dataPanel" | "events">,
  run: Pick<Run, "events">,
): DataPanel | null {
  const p = s.dataPanel;
  if (!p) return null;
  const added = run.events.flatMap((e) => {
    if (e.kind !== "event") return [];
    const ev = s.events?.find((x) => x.id === e.eventId);
    return ev?.data ? [ev.data] : [];
  });
  if (!added.length) return p;
  return {
    ...p,
    labels: [...p.labels, ...added.map((a) => a.label)],
    series: p.series.map((se, i) => ({
      ...se,
      values: [...se.values, ...added.map((a) => a.values[i] ?? 0)],
    })),
  };
}
