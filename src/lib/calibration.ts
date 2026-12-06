// Reliability of the AI assessor: double marking (PRD E05) and calibration against expert marks (PRD AS06).

import type {
  AiMark,
  CalibrationItem,
  CalibrationSet,
  OpsRecord,
  SiteProfile,
} from "./types";
import { CALIBRATION_TARGET } from "./types";

/** Two marks of the same answer further apart than this go to the trainer (PRD E05). */
export const DISAGREE_POINTS = 20;

/** Merge the second, independent marking into the first: keep the mean, flag a large difference. */
export function doubleMarked(
  first: Omit<AiMark, "second" | "disagree">,
  second: number | undefined,
): AiMark {
  if (second == null) return first;
  const disagree = Math.abs(first.score - second) > DISAGREE_POINTS;
  return {
    ...first,
    second,
    disagree,
    ...(disagree ? { confidence: "low" as const } : {}),
  };
}

/** Answers whose two AI marks disagree, for the trainer's queue. */
export const disagreements = (ai: Record<string, AiMark> | undefined) =>
  Object.entries(ai ?? {}).filter(([, m]) => m.disagree);

/** Agreement with the experts: share of items within 20 points, and the mean absolute difference. */
export function agreement(
  items: CalibrationItem[],
): { agreement: number; mae: number; n: number } | null {
  const done = items.filter((i) => i.ai != null);
  if (!done.length) return null;
  const within = done.filter(
    (i) => Math.abs((i.ai ?? 0) - i.expert) <= DISAGREE_POINTS,
  ).length;
  const mae =
    done.reduce((t, i) => t + Math.abs((i.ai ?? 0) - i.expert), 0) /
    done.length;
  return {
    agreement: within / done.length,
    mae: Math.round(mae * 10) / 10,
    n: done.length,
  };
}

/** Parse expert-graded answers: CSV/TSV with columns question, rubric, answer, score (0-100). */
export function parseCalibrationCsv(text: string): CalibrationItem[] {
  const lines = text
    .replace(/^﻿/, "")
    .split(/\r?\n/)
    .filter((l) => l.trim());
  if (lines.length < 2) return [];
  const sep = lines[0].includes("\t")
    ? "\t"
    : lines[0].split(";").length > lines[0].split(",").length
      ? ";"
      : ",";
  // Quoted CSV with commas inside answers.
  const split = (l: string) => {
    const out: string[] = [];
    let cur = "";
    let q = false;
    for (let i = 0; i < l.length; i++) {
      const c = l[i];
      if (c === '"' && l[i + 1] === '"' && q) {
        cur += '"';
        i++;
      } else if (c === '"') q = !q;
      else if (c === sep && !q) {
        out.push(cur.trim());
        cur = "";
      } else cur += c;
    }
    out.push(cur.trim());
    return out;
  };
  const head = split(lines[0]).map((h) => h.toLowerCase());
  const col = (...names: string[]) =>
    head.findIndex((h) => names.some((n) => h.includes(n)));
  const qi = col("question", "prompt");
  const ri = col("rubric", "criteria");
  const ai = col("answer", "response");
  const si = col("score", "expert", "mark", "points");
  if (ai < 0 || si < 0) return [];
  return lines
    .slice(1)
    .map(split)
    .map((r) => ({
      question: qi >= 0 ? r[qi] : "",
      rubric: ri >= 0 ? r[ri] : "",
      answer: r[ai] ?? "",
      expert: Math.max(0, Math.min(100, Number(r[si]))),
    }))
    .filter((i) => i.answer && Number.isFinite(i.expert));
}

/** Latest calibration run, and whether it meets the target. */
export function calibrationStatus(ops: OpsRecord[]): {
  set?: CalibrationSet;
  passed: boolean;
} {
  const sets = ops
    .filter(
      (o): o is CalibrationSet =>
        o.type === "calibration" && o.agreement != null,
    )
    .sort((a, b) => (b.ranAt ?? "").localeCompare(a.ranAt ?? ""));
  const set = sets[0];
  return { set, passed: !!set && (set.agreement ?? 0) >= CALIBRATION_TARGET };
}

/** AI marks may count towards a grade unless the site requires a passed calibration and there is none (PRD AS06). */
export function summativeAllowed(ops: OpsRecord[]): boolean {
  const site = ops.find((o): o is SiteProfile => o.type === "site");
  return !site?.requireCalibration || calibrationStatus(ops).passed;
}
