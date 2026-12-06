// Small Markdown renderer for scenario text (narration, scenes, briefing, decisions, end text,
// knowledge documents). It builds React elements directly and never injects HTML, so author
// or AI text can't run scripts. Supports paragraphs, line breaks, headings, **bold**, *italic*,
// `code`, bullet and numbered lists, and simple pipe tables. Plain text renders as paragraphs.

import { Fragment, type ReactNode } from "react";

type MdBlock =
  | { t: "p"; lines: string[] }
  | { t: "h"; level: number; text: string }
  | { t: "ul"; items: string[] }
  | { t: "ol"; items: string[] }
  | { t: "table"; head: string[]; rows: string[][] };

const isTableRow = (l: string) => /^\s*\|.*\|\s*$/.test(l);
const isDivider = (l: string) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l);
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
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) {
      i++;
      continue;
    }
    const h = /^(#{1,4})\s+(.*)$/.exec(l);
    if (h) {
      out.push({ t: "h", level: h[1].length, text: h[2] });
      i++;
      continue;
    }
    if (isTableRow(l) && i + 1 < lines.length && isDivider(lines[i + 1])) {
      const head = cells(l);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && isTableRow(lines[i])) rows.push(cells(lines[i++]));
      out.push({ t: "table", head, rows });
      continue;
    }
    if (/^\s*[-*•]\s+/.test(l)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*[-*•]\s+/, ""));
      out.push({ t: "ul", items });
      continue;
    }
    if (/^\s*\d+[.)]\s+/.test(l)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*\d+[.)]\s+/, ""));
      out.push({ t: "ol", items });
      continue;
    }
    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,4})\s+/.test(lines[i]) &&
      !/^\s*[-*•]\s+/.test(lines[i]) &&
      !/^\s*\d+[.)]\s+/.test(lines[i]) &&
      !(isTableRow(lines[i]) && i + 1 < lines.length && isDivider(lines[i + 1]))
    )
      para.push(lines[i++]);
    out.push({ t: "p", lines: para });
  }
  return out;
}

/** Inline formatting: **bold**, *italic* / _italic_, `code`. */
export function inline(text: string, key = ""): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\*[^*\s][^*]*\*|_[^_\s][^_]*_)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let n = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    const k = `${key}-${n++}`;
    if (tok.startsWith("**") || tok.startsWith("__")) out.push(<strong key={k}>{tok.slice(2, -2)}</strong>);
    else if (tok.startsWith("`")) out.push(<code key={k} className="rounded bg-subtle px-1 font-mono text-[0.92em]">{tok.slice(1, -1)}</code>);
    else out.push(<em key={k}>{tok.slice(1, -1)}</em>);
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Markdown({ text, className }: { text?: string; className?: string }) {
  if (!text) return null;
  const blocks = parseMarkdown(text);
  return (
    <div className={["md space-y-2", className].filter(Boolean).join(" ")}>
      {blocks.map((b, i) => {
        if (b.t === "h") {
          const cls = b.level <= 2 ? "text-[1.08em] font-semibold" : "font-semibold";
          return <div key={i} role="heading" aria-level={Math.min(6, b.level + 2)} className={cls}>{inline(b.text, `h${i}`)}</div>;
        }
        if (b.t === "ul")
          return (
            <ul key={i} className="list-disc space-y-0.5 pl-5">
              {b.items.map((it, j) => <li key={j}>{inline(it, `u${i}-${j}`)}</li>)}
            </ul>
          );
        if (b.t === "ol")
          return (
            <ol key={i} className="list-decimal space-y-0.5 pl-5">
              {b.items.map((it, j) => <li key={j}>{inline(it, `o${i}-${j}`)}</li>)}
            </ol>
          );
        if (b.t === "table")
          return (
            <div key={i} className="overflow-x-auto">
              <table className="min-w-full border-collapse text-[0.92em] not-italic">
                <thead>
                  <tr>
                    {b.head.map((c, j) => (
                      <th key={j} scope="col" className="border border-line bg-subtle px-2 py-1 text-left font-semibold">{inline(c, `th${i}-${j}`)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {b.rows.map((r, j) => (
                    <tr key={j}>
                      {r.map((c, k) => <td key={k} className="border border-line px-2 py-1 align-top">{inline(c, `td${i}-${j}-${k}`)}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        return (
          <p key={i}>
            {b.lines.map((l, j) => (
              <Fragment key={j}>
                {j > 0 && <br />}
                {inline(l, `p${i}-${j}`)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}

/** Rough word count, used for reading pace. */
export const wordCount = (s?: string) => (s ?? "").trim().split(/\s+/).filter(Boolean).length;
