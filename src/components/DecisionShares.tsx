"use client";

import type { BlockShare } from "@/lib/analytics";
import { useT } from "@/lib/i18n";
import { Badge, cn } from "@/components/ui";
import { MdInline } from "@/components/Markdown";
import { stripMarkdown } from "@/lib/markdown";

/** Per-decision table: n runs, % per option, how many chose the safety-critical option (T8). `empty` is English, translated here. */
export function DecisionShares({
  shares,
  empty,
  showScenario = true,
}: {
  shares: BlockShare[];
  empty?: string;
  showScenario?: boolean;
}) {
  const t = useT();
  if (!shares.length)
    return (
      <p className="rounded-lg bg-subtle px-4 py-6 text-center text-[13px] text-muted">
        {empty != null ? t(empty) : t("Decisions appear once learners play.")}
      </p>
    );
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[13px]">
        <thead>
          <tr className="border-b border-line text-left text-[11.5px] uppercase tracking-wide text-muted">
            <th scope="col" className="py-2 pr-3 font-medium">
              {t("Decision")}
            </th>
            <th scope="col" className="px-2 py-2 text-right font-medium">
              {t("Runs")}
            </th>
            <th scope="col" className="px-2 py-2 font-medium">
              {t("Options chosen")}
            </th>
            <th scope="col" className="py-2 pl-2 text-right font-medium">
              {t("Unsafe choice")}
            </th>
          </tr>
        </thead>
        <tbody>
          {shares.map((b) => (
            <tr
              key={`${b.scenarioId}-${b.blockId}`}
              className="border-b border-line/70 align-top"
            >
              <td className="py-2.5 pr-3">
                <div className="font-medium">
                  <MdInline text={b.title} />
                </div>
                {showScenario && (
                  <div className="text-[11.5px] text-muted">{b.scenario}</div>
                )}
              </td>
              <td className="px-2 py-2.5 text-right font-mono">{b.n}</td>
              <td className="px-2 py-2.5">
                <ul className="space-y-1">
                  {b.options.map((o, i) => (
                    <li key={o.id} className="flex items-center gap-2">
                      <span className="w-4 shrink-0 font-mono text-[11.5px] text-muted">
                        {String.fromCharCode(65 + i)}
                      </span>
                      <span
                        className="relative h-1.5 w-20 shrink-0 overflow-hidden rounded-full bg-subtle"
                        aria-hidden
                      >
                        <span
                          className={cn(
                            "absolute inset-y-0 left-0 rounded-full",
                            o.safetyCritical ? "bg-danger" : "bg-ai",
                          )}
                          style={{ width: `${o.pct}%` }}
                        />
                      </span>
                      <span className="w-10 shrink-0 text-right font-mono text-[12px]">
                        {o.pct}%
                      </span>
                      <span
                        className="min-w-0 truncate text-[12.5px]"
                        title={stripMarkdown(o.label)}
                      >
                        {stripMarkdown(o.label)}
                      </span>
                      {o.safetyCritical && (
                        <Badge tone="danger">{t("safety-critical")}</Badge>
                      )}
                    </li>
                  ))}
                </ul>
              </td>
              <td className="py-2.5 pl-2 text-right">
                {b.options.some((o) => o.safetyCritical) ? (
                  <span
                    className={cn(
                      "font-mono",
                      b.unsafe ? "text-danger" : "text-muted",
                    )}
                  >
                    {t.n(b.unsafe, "{n} run", "{n} runs")}
                  </span>
                ) : (
                  <span className="text-muted">–</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
