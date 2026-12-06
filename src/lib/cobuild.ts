// Co-Builder completeness (T6): respect the educator's level and length, turn an attached file
// into a knowledge document, spread test answers, and check a draft before calling it ready.
// Pure functions; the Co-Builder panel applies the results to the store.

import type { Agent, Competency, KnowledgeKind, Scenario, TestItem } from "./types";

const WORD_NUM: Record<string, number> = { one: 1, two: 2, three: 3, i: 1, ii: 2, iii: 3 };

/** "Level 2", "level two", "45 minutes", "45-min", "45 min" in the educator's prompt. */
export function parseLevelMinutes(text: string): { level?: 1 | 2 | 3; minutes?: number } {
  const out: { level?: 1 | 2 | 3; minutes?: number } = {};
  const lv = /\blevel\s*[:\-]?\s*(\d|one|two|three|iii|ii|i)\b/i.exec(text) ?? /\b(beginner|foundation|intermediate|advanced)\b/i.exec(text);
  if (lv) {
    const w = lv[1].toLowerCase();
    const n = /^\d$/.test(w)
      ? Number(w)
      : WORD_NUM[w] ?? (w === "beginner" || w === "foundation" ? 1 : w === "intermediate" ? 2 : w === "advanced" ? 3 : undefined);
    if (n && n >= 1 && n <= 3) out.level = n as 1 | 2 | 3;
  }
  const mm = /\b(\d{1,3})\s*[-–]?\s*(?:minutes?|mins?|min\.?)\b/i.exec(text);
  if (mm) {
    const n = Number(mm[1]);
    if (n >= 3 && n <= 180) out.minutes = n;
  }
  return out;
}

/** Best guess of a document's type from its file name and text. */
export function guessDocKind(name: string, text: string): KnowledgeKind {
  const t = `${name}\n${text.slice(0, 3000)}`.toLowerCase();
  if (/\bsop\b|standard operating|procedure|work instruction|\bwi-/.test(t)) return "SOP";
  if (/incident|near miss|accident|quality notification|complaint|8d/.test(t)) return "Incident report";
  if (/iso \d|standard|regulation|directive|en \d{3,}/.test(t)) return "Standard";
  if (/data pack|records|log sheet|measurement|readings|table|\.csv/.test(t)) return "Data / records";
  if (/case|background|company profile/.test(t)) return "Case file";
  if (/manual|user guide|instructions for use/.test(t)) return "Manual";
  return "Note";
}

/** Title for the new document: a document code like "SOP-FL-02" if the text has one, else the first heading or file name. */
export function docTitleFrom(name: string, text: string): string {
  const code = /\b([A-Z]{2,5}(?:-[A-Z0-9]{1,6}){1,3})\b/.exec(text.slice(0, 1500))?.[1];
  const heading = text
    .split(/\r?\n/)
    .map((l) => l.replace(/^#+\s*/, "").trim())
    .find((l) => l.length > 3 && l.length < 120);
  const base = name.replace(/\.[a-z0-9]+$/i, "").replace(/[_]+/g, " ").trim();
  if (code && heading && heading.includes(code)) return heading;
  if (code) return heading ? `${code} ${heading.replace(code, "").replace(/^[\s:–-]+/, "")}`.trim() : code;
  return heading || base || "Attached document";
}

/** Reorder each item's options so the correct answer isn't always in the same place. */
export function spreadCorrect(items: TestItem[]): TestItem[] {
  return items.map((it, i) => {
    const n = it.options.length;
    if (n < 2 || it.correct < 0 || it.correct >= n) return it;
    const target = (i * 3 + 1) % n; // 1, 0, 3, 2… for 4 options: varied, not random
    if (target === it.correct) return it;
    const options = [...it.options];
    [options[target], options[it.correct]] = [options[it.correct], options[target]];
    return { ...it, options, correct: target };
  });
}

/** Pick the competency whose name or description best matches the question (fallback: the scenario's first). */
export function matchCompetency(text: string, pool: Competency[], fallback?: string): string | undefined {
  const words = new Set(text.toLowerCase().match(/[a-z]{4,}/g) ?? []);
  let best: { id: string; n: number } | null = null;
  for (const c of pool) {
    const n = (`${c.name} ${c.description}`.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter((w) => words.has(w)).length;
    if (!best || n > best.n) best = { id: c.id, n };
  }
  return best && best.n > 0 ? best.id : fallback ?? pool[0]?.id;
}

const UNSAFE = /skip|bypass|override|ignore|without (?:the )?(?:lock|loto|permit|check|procedure|ppe)|disable (?:the )?(?:guard|interlock|sensor)|ship (?:it )?anyway|just this once/i;

/** Checks before the Co-Builder says "Ready" (T6.5). Returns plain-language problems; empty = ready. */
export function checkDraft(s: Scenario, agents: Agent[], docsText = ""): string[] {
  const out: string[] = [];
  const name = (id?: string) => agents.find((a) => a.id === id)?.name ?? id ?? "?";
  for (const n of s.nodes) {
    if (n.type === "question") {
      if (!n.data.rubric?.trim()) out.push(`Question "${n.data.title}" has no rubric.`);
      if (!n.data.competencyId) out.push(`Question "${n.data.title}" has no competency.`);
    }
    if (n.type === "decision")
      for (const o of n.data.options ?? []) {
        if (!o.safetyCritical && UNSAFE.test(o.label)) out.push(`Option "${o.label.slice(0, 50)}" sounds unsafe but isn't marked safety-critical.`);
        for (const c of s.cast)
          for (const r of c.rules)
            if (/never|must not|don't|do not/i.test(r) && UNSAFE.test(o.label) && !o.safetyCritical)
              out.push(`Option "${o.label.slice(0, 40)}" may contradict ${name(c.agentId)}'s rule "${r.slice(0, 60)}".`);
      }
  }
  const speaking = new Set(s.nodes.filter((n) => n.type === "agent" || n.type === "question").map((n) => n.data.agentId));
  for (const c of s.cast) if (!speaking.has(c.agentId)) out.push(`${name(c.agentId)} is in the cast but never speaks.`);
  if (!(s.testItems ?? []).length) out.push("There are no pre/post test questions.");
  if (!(s.competencies ?? []).length) out.push("No competencies are linked.");
  // Numbers in options that clash with the attached document (e.g. "bake 2 hours" when the SOP says 4).
  if (docsText) {
    const docNums = new Set(docsText.match(/\b\d+(?:[.,]\d+)?\s*(?:h|hours?|min|minutes?|°c|bar|kg|mm|%)\b/gi)?.map((x) => x.toLowerCase().replace(/\s+/g, "")) ?? []);
    for (const n of s.nodes)
      for (const o of n.data.options ?? [])
        if (!o.safetyCritical)
          for (const m of o.label.match(/\b\d+(?:[.,]\d+)?\s*(?:h|hours?|min|minutes?|°c|bar|kg|mm|%)\b/gi) ?? [])
            if (docNums.size && !docNums.has(m.toLowerCase().replace(/\s+/g, "")))
              out.push(`Option "${o.label.slice(0, 40)}" uses "${m}", which isn't in the attached document. Check it.`);
  }
  return [...new Set(out)];
}
