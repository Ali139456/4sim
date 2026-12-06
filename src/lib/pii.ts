// Personal-data redaction before any text goes to an AI model (PRD G05, 9.3).
// Plain patterns, no AI: emails, phone numbers, ID and account numbers, addresses on the web,
// and names the caller knows (the learner's own name, colleagues in a class).

export interface Redaction {
  text: string;
  /** How many items were replaced. */
  count: number;
  kinds: string[];
}

const PATTERNS: { kind: string; re: RegExp; token: string }[] = [
  { kind: "email", re: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, token: "[email]" },
  // IBAN (2 letters, 2 digits, 10-30 alphanumerics, spaces allowed)
  { kind: "iban", re: /\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]{4}){2,7}(?:[ ]?[A-Z0-9]{1,4})?\b/g, token: "[account]" },
  // Payment card numbers (13-19 digits, optionally grouped)
  { kind: "card", re: /\b(?:\d[ -]?){13,19}\b/g, token: "[number]" },
  // Finnish personal identity code, Greek AMKA (11 digits), Italian codice fiscale, Serbian JMBG (13 digits)
  { kind: "id", re: /\b\d{6}[-+A]\d{3}[0-9A-Y]\b/gi, token: "[id]" },
  { kind: "id", re: /\b[A-Z]{6}\d{2}[A-Z]\d{2}[A-Z]\d{3}[A-Z]\b/gi, token: "[id]" },
  { kind: "id", re: /\b\d{11,13}\b/g, token: "[id]" },
  // Phone numbers: +country or a leading 0, then 6+ more digits with spaces, dots, dashes or brackets
  { kind: "phone", re: /(?:\+\d{1,3}[\s.-]?|\b0)(?:\(?\d{1,4}\)?[\s.-]?){2,5}\d{2,4}\b/g, token: "[phone]" },
  { kind: "ip", re: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g, token: "[ip]" },
  { kind: "url", re: /\bhttps?:\/\/\S+/gi, token: "[link]" },
];

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Replace personal data in `text`. `names` are people's names to hide (each part of 3+ letters). */
export function redact(text: string, names: string[] = []): Redaction {
  let out = text ?? "";
  let count = 0;
  const kinds = new Set<string>();
  for (const p of PATTERNS) {
    out = out.replace(p.re, (m) => {
      // Short numbers in a phone-like pattern are usually values ("2 bar", "10 30"): skip them.
      if (p.kind === "phone" && m.replace(/\D/g, "").length < 8) return m;
      count++;
      kinds.add(p.kind);
      return p.token;
    });
  }
  const parts = [...new Set(names.flatMap((n) => (n ?? "").split(/\s+/)).filter((n) => n.length >= 3 && !/^\(?test\)?$/i.test(n)))];
  if (parts.length) {
    const re = new RegExp(`(?<![\\p{L}])(?:${parts.map(escape).join("|")})(?![\\p{L}])`, "giu");
    out = out.replace(re, () => {
      count++;
      kinds.add("name");
      return "[name]";
    });
  }
  return { text: out, count, kinds: [...kinds] };
}

/** Does this look like personal data? Used for the warning under the input box. */
export function looksPersonal(text: string, names: string[] = []): string[] {
  return redact(text, names).kinds;
}
