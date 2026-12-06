"use client";

import { useEffect, useRef, useState } from "react";
import {
  BarChart3,
  ChevronDown,
  FileJson,
  ListOrdered,
  MessageSquareText,
  Share2,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import type { Run, Scenario } from "@/lib/types";
import { logRuns } from "@/lib/audit";
import {
  downloadAnswersCsv,
  downloadDecisionSharesCsv,
  downloadResearchJson,
  downloadRunLogCsv,
  downloadXapi,
  type ExportOpts,
} from "@/lib/researchExport";
import { Button } from "@/components/ui";

/** Extra export formats: event log, JSON with codebook, xAPI (PRD R05-R09). */
export function ExportMenu({
  runs,
  scenarios,
  opts: base,
}: {
  runs: Run[];
  scenarios: Scenario[];
  opts: ExportOpts;
}) {
  const t = useT();
  const competencies = useStore((s) => s.competencies);
  const opts = { ...base, competencies: base.competencies ?? competencies };
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) =>
      ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  // `id` is the English name kept in the access log; `label` and `text` are shown.
  const items = [
    {
      id: "Event log (CSV)",
      label: t("Event log (CSV)"),
      text: t("Every message and decision with timing"),
      icon: ListOrdered,
      run: () => downloadRunLogCsv(runs, scenarios, opts),
    },
    {
      id: "Answers and marks (CSV)",
      label: t("Answers and marks (CSV)"),
      text: t("Written answers with AI and trainer marks and reasons"),
      icon: MessageSquareText,
      run: () => downloadAnswersCsv(runs, scenarios, opts),
    },
    {
      id: "Decision shares (CSV)",
      label: t("Decision shares (CSV)"),
      text: t("Per decision: % of runs choosing each option"),
      icon: BarChart3,
      run: () => downloadDecisionSharesCsv(runs, scenarios),
    },
    {
      id: "JSON with codebook",
      label: t("JSON with codebook"),
      text: t("All runs, events and questionnaires, with variable definitions"),
      icon: FileJson,
      run: () => downloadResearchJson(runs, scenarios, opts),
    },
    {
      id: "xAPI statements",
      label: t("xAPI statements"),
      text: t("For a learning record store (xAPI 1.0.3)"),
      icon: Share2,
      run: () => downloadXapi(runs, scenarios, opts),
    },
  ];

  return (
    <div ref={ref} className="relative">
      <Button
        variant="ghost"
        disabled={!runs.length}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        {t("More formats")} <ChevronDown size={14} />
      </Button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 z-30 mt-1.5 w-72 rounded-xl border border-line bg-surface p-1.5 shadow-lg"
        >
          {items.map((it) => (
            <button
              key={it.id}
              role="menuitem"
              className="flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-subtle"
              onClick={() => {
                logRuns(runs, "exported", it.id);
                it.run();
                setOpen(false);
              }}
            >
              <it.icon size={16} className="mt-0.5 shrink-0 text-muted" />
              <span>
                <span className="block text-[13.5px] font-medium">
                  {it.label}
                </span>
                <span className="block text-[12px] text-muted">{it.text}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
