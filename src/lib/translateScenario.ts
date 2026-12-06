// "Translate scenario" (T14): collect every learner-facing text of a scenario, and build a
// language copy from the translated texts. Pure; the AI call is in /api/ai/translate.

import type { Lang, Scenario } from "./types";
import type { Issue } from "./engine";
import { makeT, type T } from "./i18n-core";

export interface TextItem {
  id: string;
  text: string;
}

/** Learner-facing texts with stable ids. Ids, KPIs, links and settings are never translated. */
export function collectTexts(s: Scenario): TextItem[] {
  const out: TextItem[] = [];
  const add = (id: string, text?: string) => {
    if (text && text.trim()) out.push({ id, text });
  };
  add("title", s.title);
  add("summary", s.summary);
  add("briefing", s.briefing);
  for (const n of s.nodes) {
    const d = n.data;
    add(`n:${n.id}:title`, d.title);
    add(`n:${n.id}:text`, d.text);
    add(`n:${n.id}:intent`, d.intent);
    add(`n:${n.id}:rubric`, d.rubric);
    (d.mustMention ?? []).forEach((m, i) => add(`n:${n.id}:mm:${i}`, m));
    for (const o of d.options ?? []) {
      add(`n:${n.id}:o:${o.id}`, o.label);
      add(`n:${n.id}:of:${o.id}`, o.feedback);
    }
  }
  for (const c of s.cast) {
    add(`c:${c.agentId}:role`, c.roleInScenario);
    add(`c:${c.agentId}:goal`, c.goal);
  }
  for (const it of s.testItems ?? []) {
    add(`t:${it.id}:q`, it.question);
    it.options.forEach((o, i) => add(`t:${it.id}:o:${i}`, o));
    add(`t:${it.id}:x`, it.explanation);
  }
  (s.reflection ?? []).forEach((r, i) => add(`r:${i}`, r));
  return out;
}

/** A draft copy in `lang` with the translated texts; anything missing keeps the original text. */
export function applyTranslations(s: Scenario, tr: Record<string, string>, lang: Lang): Omit<Scenario, "id"> {
  const g = (id: string, fallback?: string) => (tr[id]?.trim() ? tr[id] : fallback);
  const { id: _id, live: _live, ...rest } = structuredClone(s);
  void _id;
  void _live;
  return {
    ...rest,
    title: g("title", s.title)!,
    summary: g("summary", s.summary) ?? "",
    briefing: g("briefing", s.briefing) ?? "",
    nodes: s.nodes.map((n) => {
      const d = n.data;
      return {
        ...n,
        data: {
          ...d,
          title: g(`n:${n.id}:title`, d.title),
          text: g(`n:${n.id}:text`, d.text),
          intent: g(`n:${n.id}:intent`, d.intent),
          rubric: g(`n:${n.id}:rubric`, d.rubric),
          mustMention: d.mustMention?.map((m, i) => g(`n:${n.id}:mm:${i}`, m)!),
          options: d.options?.map((o) => ({ ...o, label: g(`n:${n.id}:o:${o.id}`, o.label)!, feedback: g(`n:${n.id}:of:${o.id}`, o.feedback) })),
        },
      };
    }),
    cast: s.cast.map((c) => ({ ...c, roleInScenario: g(`c:${c.agentId}:role`, c.roleInScenario)!, goal: g(`c:${c.agentId}:goal`, c.goal)! })),
    testItems: s.testItems?.map((it) => ({
      ...it,
      question: g(`t:${it.id}:q`, it.question)!,
      options: it.options.map((o, i) => g(`t:${it.id}:o:${i}`, o)!),
      explanation: g(`t:${it.id}:x`, it.explanation),
    })),
    reflection: s.reflection?.map((r, i) => g(`r:${i}`, r)!),
    lang,
    sourceId: s.sourceId ?? s.id,
    status: "draft",
    // A machine translation waits for a native speaker before it can be published (round 5 task 13).
    translationReview: { status: "needed" },
    version: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

/** Which copy of a scenario family a learner sees: their language if published, else the original. */
export function pickForLanguage(published: Scenario[], lang: Lang): Scenario[] {
  const families = new Map<string, Scenario[]>();
  for (const s of published) {
    const root = s.sourceId ?? s.id;
    families.set(root, [...(families.get(root) ?? []), s]);
  }
  return [...families.values()].map(
    (fam) => fam.find((s) => (s.lang ?? "en") === lang) ?? fam.find((s) => !s.sourceId) ?? fam[0],
  );
}

// ------------------------------------------------------ native review (round 5 task 13)
/** A language copy made from another scenario. */
export const isTranslation = (s: Pick<Scenario, "lang" | "sourceId">) => !!(s.lang && s.sourceId);

/**
 * Does this copy still need a native speaker's check? New translations are marked "needed"; older
 * translated drafts without the mark count as needing it too. Published copies made before the mark
 * existed don't.
 */
export function needsNativeReview(s: Pick<Scenario, "lang" | "sourceId" | "status" | "translationReview">): boolean {
  if (s.translationReview) return s.translationReview.status === "needed";
  return isTranslation(s) && s.status === "draft";
}

/** Builder check: an unreviewed translation can't be published. */
export function reviewIssues(s: Scenario, t: T = makeT("en")): Issue[] {
  return needsNativeReview(s)
    ? [{ level: "error", text: t('Translated copy: tick "Reviewed by a native speaker" before you publish it.') }]
    : [];
}

/** The mark set by the "Reviewed by a native speaker" tick box. */
export const nativeReview = (reviewed: boolean, by: string, at = new Date().toISOString()): NonNullable<Scenario["translationReview"]> =>
  reviewed ? { status: "reviewed", by, at } : { status: "needed" };
