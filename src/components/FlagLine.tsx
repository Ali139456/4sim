"use client";

import { useT } from "@/lib/i18n";

import { useState } from "react";
import { Flag } from "lucide-react";
import type { FlagReason, RunFlag } from "@/lib/types";
import { cn } from "@/components/ui";

export const FLAG_REASON: Record<FlagReason, string> = {
  wrong: "Wrong or made-up information",
  character: "Out of character",
  unsafe: "Unsafe advice",
  inappropriate: "Rude or inappropriate",
  other: "Something else",
};

/** Small "report this line" control under an AI character's message. */
export function FlagLine({
  flag,
  onFlag,
}: {
  flag?: RunFlag;
  onFlag: (reason: FlagReason, note?: string) => void;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<FlagReason | null>(null);
  const [note, setNote] = useState("");

  if (flag)
    return (
      <div className="mt-1 inline-flex items-center gap-1.5 text-[11.5px] text-warn">
        <Flag size={12} />{" "}
        {t("Reported: {reason}", {
          reason: t(FLAG_REASON[flag.reason]).toLowerCase(),
        })}
        {flag.resolved && (
          <span className="text-ok">· {t("checked by trainer")}</span>
        )}
      </div>
    );

  if (!open)
    return (
      <button
        onClick={() => setOpen(true)}
        className="mt-1 inline-flex items-center gap-1 text-[11.5px] text-muted opacity-70 hover:text-warn hover:opacity-100"
        aria-label={t("Report a problem with this line")}
      >
        <Flag size={12} /> {t("Report")}
      </button>
    );

  return (
    <div className="mt-2 max-w-md space-y-2 rounded-xl border border-line bg-surface p-3">
      <div className="text-[12.5px] font-medium">
        {t("What is wrong with this line?")}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {(Object.keys(FLAG_REASON) as FlagReason[]).map((r) => (
          <button
            key={r}
            onClick={() => setReason(r)}
            aria-pressed={reason === r}
            className={cn(
              "rounded-full border px-2.5 py-1 text-[12px]",
              reason === r
                ? "border-warn bg-warn-soft text-warn"
                : "border-line hover:bg-subtle",
            )}
          >
            {t(FLAG_REASON[r])}
          </button>
        ))}
      </div>
      <input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder={t("Optional: what should it have said?")}
        aria-label={t("Note for the trainer")}
        className="h-8 w-full rounded-lg border border-line bg-surface px-2.5 text-[12.5px] focus:border-brand focus:outline-none"
      />
      <div className="flex gap-2">
        <button
          disabled={!reason}
          onClick={() => reason && onFlag(reason, note.trim() || undefined)}
          className="rounded-lg bg-warn px-3 py-1.5 text-[12px] font-medium text-white disabled:opacity-40"
        >
          {t("Send to trainer")}
        </button>
        <button
          onClick={() => setOpen(false)}
          className="text-[12px] text-muted hover:text-ink"
        >
          {t("Cancel")}
        </button>
      </div>
    </div>
  );
}
