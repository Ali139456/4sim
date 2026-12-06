// Wording and locale helpers (T13).

import type { Lang } from "./types";

/** "1 learner", "2 learners". Pass the plural when it isn't just +s. */
export const plural = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;

/** Date locale per UI language. English uses UK style (dd/mm/yyyy) for EU users; Finnish dd.mm.yyyy. */
const LOCALE: Record<Lang, string> = {
  en: "en-GB",
  fi: "fi-FI",
  el: "el-GR",
  it: "it-IT",
  sr: "sr-Latn-RS",
  pt: "pt-PT",
};

/** The UI language, kept in sync by the store, so every date and number follows it. */
let current: Lang = "en";
export const setFormatLang = (l: Lang) => {
  current = l;
};
export const localeOf = (l: Lang = current) => LOCALE[l] ?? "en-GB";

/** 12 345 / 12,345 by locale. */
export const fmtNumber = (n: number, lang: Lang = current) =>
  n.toLocaleString(localeOf(lang));

/** "Sunday 6 December" in the UI language. */
export const fmtToday = (lang: Lang = current) =>
  new Date().toLocaleDateString(localeOf(lang), {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

/** Short date and time for lists ("6 Dec, 14:05"). */
export const fmtShort = (iso: string, lang: Lang = current) =>
  new Date(iso).toLocaleString(localeOf(lang), {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

export function fmtDate(iso: string | undefined, lang: Lang = current): string {
  if (!iso) return "";
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(LOCALE[lang] ?? "en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function fmtDateTime(
  iso: string | undefined,
  lang: Lang = current,
): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${fmtDate(iso, lang)} ${d.toLocaleTimeString(LOCALE[lang] ?? "en-GB", { hour: "2-digit", minute: "2-digit" })}`;
}
