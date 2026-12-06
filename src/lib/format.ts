// Wording and locale helpers (T13).

import type { Lang } from "./types";

/** "1 learner", "2 learners". Pass the plural when it isn't just +s. */
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Date locale per UI language. English uses UK style (dd/mm/yyyy) for EU users; Finnish dd.mm.yyyy. */
const LOCALE: Record<Lang, string> = { en: "en-GB", fi: "fi-FI", el: "el-GR", it: "it-IT", sr: "sr-Latn-RS" };

export function fmtDate(iso: string | undefined, lang: Lang = "en"): string {
  if (!iso) return "";
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(LOCALE[lang] ?? "en-GB", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function fmtDateTime(iso: string | undefined, lang: Lang = "en"): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${fmtDate(iso, lang)} ${d.toLocaleTimeString(LOCALE[lang] ?? "en-GB", { hour: "2-digit", minute: "2-digit" })}`;
}
