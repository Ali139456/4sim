"use client";

import { History, RotateCcw } from "lucide-react";
import type { Agent, Scenario } from "@/lib/types";
import { ACCURACY_TARGET, testAccuracy } from "@/lib/agentVersions";
import { Badge, Button } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { confirmDialog } from "@/components/Dialogs";

/** "Accuracy 90% · target 85%" for one version of a character (PRD A32). */
export function AccuracyBadge({
  agent,
  version,
}: {
  agent: Agent;
  version?: number;
}) {
  const { rate, rated } = testAccuracy(agent, version);
  if (rate == null) return <Badge tone="warn">Not tested yet</Badge>;
  const pct = Math.round(rate * 100);
  return (
    <Badge tone={rate >= ACCURACY_TARGET ? "ok" : "danger"}>
      {pct}% passed ({rated}) · target {Math.round(ACCURACY_TARGET * 100)}%
    </Badge>
  );
}

/**
 * Version history of a character (PRD A16): every saved change to the persona raises the version;
 * a published simulation keeps the version it was tested with.
 */
export function AgentVersions({
  agent,
  scenarios,
  onRestore,
}: {
  agent: Agent;
  scenarios: Scenario[];
  onRestore: (version: number) => void;
}) {
  const current = agent.version ?? 1;
  const pinned = scenarios
    .filter(
      (s) =>
        s.status === "published" && s.cast.some((c) => c.agentId === agent.id),
    )
    .map((s) => ({ s, v: (s.live ?? s).agentVersions?.[agent.id] }));
  const rows = [
    {
      version: current,
      at: agent.updatedAt,
      by: undefined as string | undefined,
      isCurrent: true,
    },
    ...(agent.history ?? []).map((h) => ({ ...h, isCurrent: false })),
  ];
  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-line p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[14px] font-semibold">Version {current}</span>
          <AccuracyBadge agent={agent} version={current} />
        </div>
        <p className="mt-1 text-[12.5px] text-muted">
          Test Bench checks count for the version they were made on. A
          simulation should only be published with characters at{" "}
          {Math.round(ACCURACY_TARGET * 100)}% or more.
        </p>
        {pinned.length > 0 && (
          <ul className="mt-3 space-y-1 text-[12.5px]">
            {pinned.map(({ s, v }) => (
              <li key={s.id} className="flex items-center gap-2">
                <span className="truncate text-ink-2">{s.title}</span>
                <span className="text-muted">plays</span>
                <Badge tone={v && v !== current ? "warn" : "neutral"}>
                  v{v ?? "current"}
                </Badge>
                {v && v !== current && (
                  <span className="text-[11.5px] text-muted">
                    until it is published again
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      <ol className="space-y-2">
        {rows.map((h) => (
          <li
            key={h.version}
            className="flex items-center gap-3 rounded-xl border border-line px-3.5 py-2.5"
          >
            <History size={15} className="shrink-0 text-muted" />
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-medium">
                Version {h.version}{" "}
                {h.isCurrent && (
                  <span className="text-[11.5px] font-normal text-ok">
                    · current
                  </span>
                )}
              </div>
              <div className="text-[12px] text-muted">
                {fmtDate(h.at)}
                {h.by ? ` · ${h.by}` : ""}
              </div>
            </div>
            <AccuracyBadge agent={agent} version={h.version} />
            {!h.isCurrent && (
              <Button
                size="sm"
                variant="ghost"
                onClick={async () =>
                  (await confirmDialog({
                    title: `Restore version ${h.version}?`,
                    message: `It becomes version ${current + 1}. The current version stays in the history.`,
                    tone: "info",
                    icon: "edit",
                    confirmLabel: "Restore",
                  })) && onRestore(h.version)
                }
              >
                <RotateCcw size={13} /> Restore
              </Button>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
