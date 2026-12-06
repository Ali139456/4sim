// Small Markdown renderer for scenario text (narration, scenes, briefing, decisions, end text,
// knowledge documents). It builds React elements directly and never injects HTML, so author
// or AI text can't run scripts. Supports paragraphs, line breaks, headings, **bold**, *italic*,
// `code`, bullet and numbered lists, and simple pipe tables. Plain text renders as paragraphs.

import { Fragment, type ReactNode } from "react";
import { inlineLines, parseMarkdown, tokenizeInline } from "@/lib/markdown";

export { parseMarkdown, stripMarkdown } from "@/lib/markdown";

/** Inline formatting: **bold**, *italic* / _italic_, `code`. */
export function inline(text: string, key = ""): ReactNode[] {
  return tokenizeInline(text).map((x, n) => {
    const k = `${key}-${n}`;
    if (x.t === "b") return <strong key={k}>{x.s}</strong>;
    if (x.t === "i") return <em key={k}>{x.s}</em>;
    if (x.t === "code")
      return (
        <code
          key={k}
          className="rounded bg-subtle px-1 font-mono text-[0.92em]"
        >
          {x.s}
        </code>
      );
    return x.s;
  });
}

/**
 * Markdown for one-line spots (a question beside an avatar, a decision label, a transcript line):
 * keeps bold, italics and code, drops heading marks, list markers and table syntax, and keeps line
 * breaks. Renders as a <span>, so it can sit inside a sentence.
 */
export function MdInline({
  text,
  className,
}: {
  text?: string;
  className?: string;
}) {
  if (!text) return null;
  const lines = inlineLines(text);
  return (
    <span className={className}>
      {lines.map((l, j) => (
        <Fragment key={j}>
          {j > 0 && <br />}
          {inline(l, `l${j}`)}
        </Fragment>
      ))}
    </span>
  );
}

export function Markdown({
  text,
  className,
}: {
  text?: string;
  className?: string;
}) {
  if (!text) return null;
  const blocks = parseMarkdown(text);
  return (
    <div className={["md space-y-2", className].filter(Boolean).join(" ")}>
      {blocks.map((b, i) => {
        if (b.t === "h") {
          const cls =
            b.level <= 2 ? "text-[1.08em] font-semibold" : "font-semibold";
          return (
            <div
              key={i}
              role="heading"
              aria-level={Math.min(6, b.level + 2)}
              className={cls}
            >
              {inline(b.text, `h${i}`)}
            </div>
          );
        }
        if (b.t === "ul")
          return (
            <ul key={i} className="list-disc space-y-0.5 pl-5">
              {b.items.map((it, j) => (
                <li key={j}>{inline(it, `u${i}-${j}`)}</li>
              ))}
            </ul>
          );
        if (b.t === "ol")
          return (
            <ol key={i} className="list-decimal space-y-0.5 pl-5">
              {b.items.map((it, j) => (
                <li key={j}>{inline(it, `o${i}-${j}`)}</li>
              ))}
            </ol>
          );
        if (b.t === "table")
          return (
            <div key={i} className="overflow-x-auto">
              <table className="min-w-full border-collapse text-[0.92em] not-italic">
                <thead>
                  <tr>
                    {b.head.map((c, j) => (
                      <th
                        key={j}
                        scope="col"
                        className="border border-line bg-subtle px-2 py-1 text-left font-semibold"
                      >
                        {inline(c, `th${i}-${j}`)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {b.rows.map((r, j) => (
                    <tr key={j}>
                      {r.map((c, k) => (
                        <td
                          key={k}
                          className="border border-line px-2 py-1 align-top"
                        >
                          {inline(c, `td${i}-${j}-${k}`)}
                        </td>
                      ))}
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
export const wordCount = (s?: string) =>
  (s ?? "").trim().split(/\s+/).filter(Boolean).length;
