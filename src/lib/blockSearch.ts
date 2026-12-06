import type { Block, Scenario } from "./types";

/** Look up a speaker's name from an agent id (agents live in the store, not the scenario). */
export type NameOf = (agentId: string) => string | undefined;

/** One block found by the builder's search box, with the text that matched. */
export interface BlockHit {
  block: Block;
  /** Where the words were found: the block's title (or phase / id), or its text. */
  where: "title" | "text";
  /** For a text hit: a short piece of the text around the match. */
  snippet?: string;
}

const SNIPPET = 60;

/** The texts of a block a search looks at, besides its title. */
export function blockTexts(b: Block, nameOf?: NameOf): string[] {
  const d = b.data;
  const speaker = d.agentId ? nameOf?.(d.agentId) : undefined;
  return [
    d.text,
    d.intent,
    speaker,
    ...(d.options ?? []).flatMap((o) => [o.label, o.feedback]),
    d.rubric,
    ...(d.mustMention ?? []),
    ...(d.hints ?? []),
    d.audioCaption,
  ].filter((x): x is string => typeof x === "string" && x.trim() !== "");
}

/** About SNIPPET characters of `flat` around the match at `at`, with "…" where cut. */
function snippetOf(flat: string, at: number): string {
  if (flat.length <= SNIPPET) return flat;
  const start = Math.max(0, Math.min(at - 20, flat.length - SNIPPET));
  const end = start + SNIPPET;
  return `${start > 0 ? "…" : ""}${flat.slice(start, end).trim()}${end < flat.length ? "…" : ""}`;
}

/**
 * Find blocks whose title, phase, id or text (narration, lines, intent, speaker,
 * options and their feedback, rubric, hints, captions) contains the query,
 * ignoring case. Title hits come first, then text hits, each in canvas order
 * (round 5 task 14).
 */
export function searchBlocks(
  s: Scenario,
  query: string,
  { limit = 8, nameOf }: { limit?: number; nameOf?: NameOf } = {},
): BlockHit[] {
  const q = query.trim().replace(/\s+/g, " ").toLowerCase();
  if (!q) return [];
  const titles: BlockHit[] = [];
  const texts: BlockHit[] = [];
  for (const b of s.nodes) {
    const head = `${b.data.title ?? ""} ${b.data.phase ?? ""} ${b.id}`;
    if (head.toLowerCase().includes(q)) {
      titles.push({ block: b, where: "title" });
      continue;
    }
    for (const text of blockTexts(b, nameOf)) {
      const flat = text.replace(/\s+/g, " ").trim();
      const at = flat.toLowerCase().indexOf(q);
      if (at >= 0) {
        texts.push({ block: b, where: "text", snippet: snippetOf(flat, at) });
        break;
      }
    }
  }
  return [...titles, ...texts].slice(0, limit);
}
