// Pure Markdown parsing for scenario text, shared by the <Markdown> renderer in
// src/components/Markdown.tsx and by plain-text uses (titles, short labels). Nothing here builds
// HTML: the renderer turns these blocks and tokens into React elements, so author or AI text can't
// run scripts. Supports paragraphs, headings, **bold**, *italic*, `code`, bullet and numbered lists,
// and simple pipe tables.

export type MdBlock =
  | { t: "p"; lines: string[] }
  | { t: "h"; level: number; text: string }
  | { t: "ul"; items: string[] }
  | { t: "ol"; items: string[] }
  | { t: "table"; head: string[]; rows: string[][] };

export type MdToken = { t: "text" | "b" | "i" | "code"; s: string };

const HEADING = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/;
const BULLET = /^\s*[-*•]\s+/;
const NUMBERED = /^\s*\d+[.)]\s+/;
const isTableRow = (l: string) => /^\s*\|.*\|\s*$/.test(l);
const isDivider = (l: string) =>
  /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l);
const cells = (l: string) =>
  l
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());

export function parseMarkdown(src: string): MdBlock[] {
  const lines = (src ?? "").replace(/\r\n?/g, "\n").split("\n");
  const out: MdBlock[] = [];
  let i = 0;
  const startsTable = (k: number) =>
    isTableRow(lines[k]) && k + 1 < lines.length && isDivider(lines[k + 1]);
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) {
      i++;
      continue;
    }
    const h = HEADING.exec(l);
    if (h) {
      out.push({ t: "h", level: h[1].length, text: h[2] });
      i++;
      continue;
    }
    if (startsTable(i)) {
      const head = cells(l);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && isTableRow(lines[i]))
        rows.push(cells(lines[i++]));
      out.push({ t: "table", head, rows });
      continue;
    }
    if (BULLET.test(l)) {
      const items: string[] = [];
      while (i < lines.length && BULLET.test(lines[i]))
        items.push(lines[i++].replace(BULLET, ""));
      out.push({ t: "ul", items });
      continue;
    }
    if (NUMBERED.test(l)) {
      const items: string[] = [];
      while (i < lines.length && NUMBERED.test(lines[i]))
        items.push(lines[i++].replace(NUMBERED, ""));
      out.push({ t: "ol", items });
      continue;
    }
    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !HEADING.test(lines[i]) &&
      !BULLET.test(lines[i]) &&
      !NUMBERED.test(lines[i]) &&
      !startsTable(i)
    )
      para.push(lines[i++]);
    // A stray divider row (a table without a header) is not shown as text.
    const kept = para.filter((p) => !(isDivider(p) && p.includes("-")));
    if (kept.length) out.push({ t: "p", lines: kept });
  }
  return out;
}

/** Inline formatting: **bold** / __bold__, *italic* / _italic_, `code`. */
export function tokenizeInline(text: string): MdToken[] {
  const out: MdToken[] = [];
  const re = /(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\*[^*\s][^*]*\*|_[^_\s][^_]*_)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  const src = text ?? "";
  while ((m = re.exec(src))) {
    if (m.index > last) out.push({ t: "text", s: src.slice(last, m.index) });
    const tok = m[0];
    if (tok.startsWith("**") || tok.startsWith("__"))
      out.push({ t: "b", s: tok.slice(2, -2) });
    else if (tok.startsWith("`")) out.push({ t: "code", s: tok.slice(1, -1) });
    else out.push({ t: "i", s: tok.slice(1, -1) });
    last = m.index + tok.length;
  }
  if (last < src.length) out.push({ t: "text", s: src.slice(last) });
  return out;
}

/**
 * Markdown flattened to short lines for one-line spots (a question next to an avatar, a decision
 * label): heading marks and list markers go, table rows become "a · b", divider rows are dropped.
 * Inline formatting stays, for tokenizeInline.
 */
export function inlineLines(src: string): string[] {
  const out: string[] = [];
  for (const b of parseMarkdown(src)) {
    if (b.t === "h") out.push(b.text);
    else if (b.t === "p") out.push(...b.lines.map((l) => l.trim()));
    else if (b.t === "ul") out.push(...b.items.map((x) => `• ${x}`));
    else if (b.t === "ol") out.push(...b.items.map((x, i) => `${i + 1}. ${x}`));
    else out.push(...[b.head, ...b.rows].map((r) => r.join(" · ")));
  }
  return out;
}

/** Plain text without any Markdown marks (for title attributes, exports and short labels). */
export function stripMarkdown(src?: string): string {
  if (!src) return "";
  return inlineLines(src)
    .map((l) =>
      tokenizeInline(l)
        .map((x) => x.s)
        .join(""),
    )
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}
