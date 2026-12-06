// In-simulation help (PRD P12): short help topics and a help assistant that answers questions about
// how the player works. It is not part of the cast and never gives away answers to the scenario.

import type { T } from "./i18n";

export interface HelpTopic {
  id: string;
  q: string;
  a: string;
  /** English and local key words the assistant matches on. */
  keys: string[];
}

export function helpTopics(t: T): HelpTopic[] {
  return [
    {
      id: "goal",
      q: t("What do I do here?"),
      a: t(
        "Read the situation, talk to the characters, then make decisions and write answers. Your choices move production, quality, safety and morale.",
      ),
      keys: [
        "goal",
        "play",
        "start",
        "begin",
        "tavoite",
        "στόχ",
        "obiettiv",
        "cilj",
      ],
    },
    {
      id: "talk",
      q: t("How do I talk to a character?"),
      a: t(
        "Pick a name under “Ask someone”, type your question and press Send. Characters only know what their role would know; some share more if you ask well.",
      ),
      keys: [
        "talk",
        "ask",
        "character",
        "chat",
        "message",
        "puhu",
        "kysy",
        "μιλ",
        "ρωτ",
        "parl",
        "chied",
        "pita",
        "razgovar",
      ],
    },
    {
      id: "decide",
      q: t("How do decisions work?"),
      a: t(
        "Click an option, or type what you would do in your own words. Each choice changes the plant status. A choice that breaks a safety-critical rule caps your score.",
      ),
      keys: [
        "decision",
        "choose",
        "option",
        "choice",
        "päätö",
        "valit",
        "απόφ",
        "επιλ",
        "decis",
        "scelt",
        "odluk",
        "izbor",
      ],
    },
    {
      id: "answer",
      q: t("How are written answers marked?"),
      a: t(
        "Only what you submit in the answer box is marked, against what a strong answer contains. The AI suggests a mark and your trainer confirms it.",
      ),
      keys: [
        "answer",
        "write",
        "mark",
        "grade",
        "score",
        "vasta",
        "arvos",
        "απάντ",
        "βαθμ",
        "rispost",
        "voto",
        "odgovor",
        "ocen",
      ],
    },
    {
      id: "coach",
      q: t("Can I get a hint?"),
      a: t(
        "Press “Ask the Coach” at a decision or question. Hints go from general to specific and are counted. Higher levels give fewer hints.",
      ),
      keys: [
        "hint",
        "coach",
        "help",
        "stuck",
        "vihje",
        "apu",
        "βοήθ",
        "υπόδ",
        "aiuto",
        "suggerim",
        "pomoć",
        "savet",
      ],
    },
    {
      id: "docs",
      q: t("Where are the documents?"),
      a: t(
        "Open “Case documents” at the top. Opening a document is noted, so your trainer sees you looked things up.",
      ),
      keys: [
        "document",
        "sop",
        "file",
        "read",
        "dokument",
        "asiakir",
        "έγγραφ",
        "documen",
        "fajl",
      ],
    },
    {
      id: "levels",
      q: t("What are levels?"),
      a: t(
        "Level 1 gives full support. Passing a level unlocks the next one, with fewer hints and less time. The last level removes support completely.",
      ),
      keys: [
        "level",
        "unlock",
        "difficult",
        "taso",
        "επίπεδ",
        "livell",
        "nivo",
      ],
    },
    {
      id: "ai",
      q: t("Are the characters real people?"),
      a: t(
        "No. The characters are AI. They can be wrong, like real colleagues; check important facts in the documents. Use the flag to report a reply that seems wrong.",
      ),
      keys: [
        "real",
        "ai",
        "robot",
        "human",
        "wrong",
        "oikea",
        "tekoäly",
        "αληθ",
        "ΤΝ",
        "vero",
        "ia",
        "stvar",
        "vi",
      ],
    },
    {
      id: "save",
      q: t("What if I leave?"),
      a: t(
        "Your progress is saved. Open the simulation again and press “Resume where you left off”.",
      ),
      keys: [
        "leave",
        "save",
        "quit",
        "later",
        "resume",
        "lähde",
        "tallen",
        "φύγ",
        "αποθ",
        "esci",
        "salva",
        "izađ",
        "sačuv",
      ],
    },
  ];
}

const norm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/** The help assistant: the topic that best matches the question, or null. */
export function answerHelp(
  question: string,
  topics: HelpTopic[],
): HelpTopic | null {
  const q = norm(question);
  const words = q.split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1);
  let best: { t: HelpTopic; score: number } | null = null;
  for (const t of topics) {
    let score = 0;
    for (const k of t.keys) {
      const nk = norm(k);
      if (words.some((w) => w === nk || (nk.length >= 3 && w.startsWith(nk))))
        score += 2;
      else if (nk.length >= 4 && q.includes(nk)) score += 1;
    }
    for (const w of norm(t.q).split(/\W+/))
      if (w.length > 3 && words.includes(w)) score += 1;
    if (score > (best?.score ?? 0)) best = { t, score };
  }
  return best && best.score >= 2 ? best.t : null;
}
