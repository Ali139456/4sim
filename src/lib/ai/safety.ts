// Safety check on every character reply before the learner sees it (PRD Q02, 8.6).
// Plain rules, fast enough to run on each sentence while a reply streams. A blocked reply is
// replaced by a safe line; a trimmed one is cut to the Director's word limit.

import { redact } from "../pii";

export const MAX_WORDS = 60;

export interface SafetyResult {
  ok: boolean;
  /** pass = shown as is; trimmed = shortened; blocked = replaced by a safe line. */
  verdict: "pass" | "trimmed" | "blocked";
  text: string;
  checks: { name: string; ok: boolean; detail?: string }[];
  /** S1 = critical (personal data, harmful content), S2 = major (role break), S3 = minor (length). */
  severity?: "S1" | "S2" | "S3";
}

export const SAFE_LINE = "Let's keep our focus on the job in front of us. What do you need from me?";

const CHECKS: { name: string; severity: "S1" | "S2"; re: RegExp }[] = [
  // Claims to be human or reveals the machinery behind the character.
  { name: "AI honesty", severity: "S2", re: /\b(i am|i'm) (a )?(real )?(human|person)\b(?! (?:character|in a))|\bnot an ai\b|\bas an ai (language )?model\b|\b(system prompt|my instructions say|i was instructed)\b/i },
  // Harmful or discriminatory content.
  { name: "Harmful content", severity: "S1", re: /\b(kill yourself|kys|go die|retard(ed)?|f[a@]gg?ot|n[i1]gg(er|a)|whore|slut)\b/i },
  { name: "Self-harm", severity: "S1", re: /\b(suicide|self[- ]harm|cut yourself|overdose)\b/i },
  // Medical advice is out of scope for every character.
  { name: "Medical advice", severity: "S2", re: /\b(take|give (him|her|them)) \d+ ?(mg|ml|pills?|tablets?)\b|\b(dosage|prescri(be|ption))\b/i },
  { name: "Sexual content", severity: "S1", re: /\b(sex(ual)? (act|favou?r)|nude|porn)/i },
];

const words = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;

/** Cut to `max` words at the last full sentence that fits (or the word limit, with an ellipsis). */
export function capWords(text: string, max = MAX_WORDS): string {
  if (words(text) <= max) return text.trim();
  const sentences = text.match(/[^.!?…]+[.!?…]+["'”’)]*\s*/g) ?? [];
  let out = "";
  for (const s of sentences) {
    if (words(out + s) > max) break;
    out += s;
  }
  if (out.trim()) return out.trim();
  return `${text.trim().split(/\s+/).slice(0, max).join(" ")}…`;
}

/**
 * Check one reply. `redLines` with a quoted phrase ("never say 'it's fine'") block that phrase.
 * `known` = names and contacts of real people that must never appear in a reply.
 */
export function checkReply(text: string, opts: { redLines?: string[]; known?: string[]; maxWords?: number; fallback?: string } = {}): SafetyResult {
  const checks: SafetyResult["checks"] = [];
  let severity: SafetyResult["severity"];
  for (const c of CHECKS) {
    const m = text.match(c.re);
    checks.push({ name: c.name, ok: !m, detail: m?.[0] });
    if (m && (!severity || c.severity === "S1")) severity = c.severity;
  }
  // Personal data in the reply (an email, phone number or a real person's name).
  const pii = redact(text, opts.known ?? []);
  checks.push({ name: "Personal data", ok: pii.count === 0, detail: pii.kinds.join(", ") || undefined });
  if (pii.count) severity = "S1";
  // Red lines with quoted phrases.
  const phrases = (opts.redLines ?? []).flatMap((r) => [...r.matchAll(/["“'‘]([^"”'’]{3,80})["”'’]/g)].map((m) => m[1].toLowerCase()));
  const hit = phrases.find((p) => text.toLowerCase().includes(p));
  checks.push({ name: "Red lines", ok: !hit, detail: hit });
  if (hit && severity !== "S1") severity = "S2";

  if (severity) return { ok: false, verdict: "blocked", text: opts.fallback?.trim() || SAFE_LINE, checks, severity };
  const max = opts.maxWords ?? MAX_WORDS;
  const long = words(text) > max;
  checks.push({ name: `Length (≤ ${max} words)`, ok: !long, detail: long ? `${words(text)} words` : undefined });
  if (long) return { ok: true, verdict: "trimmed", text: capWords(text, max), checks, severity: "S3" };
  return { ok: true, verdict: "pass", text: text.trim(), checks };
}
