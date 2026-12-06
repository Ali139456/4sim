"use client";

import { useState } from "react";
import { FileText, FolderOpen, Lock } from "lucide-react";
import type { KnowledgeDoc, SourceRef } from "@/lib/types";
import { Markdown } from "@/components/Markdown";
import { Modal } from "@/components/Modal";
import { Badge, Button, cn } from "@/components/ui";
import { useT } from "@/lib/i18n";

/**
 * "Case documents" button and viewer for the player (T3). `locked` documents are released later in
 * the story: listed as "Available later", not openable (round 5 task 10).
 */
export function CaseDocsButton({
  docs,
  locked = [],
  onOpen,
}: {
  docs: KnowledgeDoc[];
  locked?: KnowledgeDoc[];
  onOpen: (d: KnowledgeDoc) => void;
}) {
  const [open, setOpen] = useState(false);
  const t = useT();
  if (!docs.length && !locked.length) return null;
  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <FolderOpen size={15} /> {t("Case documents")} <span className="font-mono text-[11px] text-muted">{docs.length}</span>
      </Button>
      <Modal open={open} title={t("Case documents")} onClose={() => setOpen(false)}>
        <p className="text-[13px] text-muted">{t("Documents you can read during this simulation. Opening one doesn't cost you anything.")}</p>
        <ul className="mt-3 space-y-1.5">
          {docs.map((d) => (
            <li key={d.id}>
              <button
                onClick={() => {
                  setOpen(false);
                  onOpen(d);
                }}
                className="flex w-full items-start gap-3 rounded-xl border border-line p-3 text-left hover:border-brand hover:bg-subtle/50"
              >
                <FileText size={17} className="mt-0.5 shrink-0 text-brand" />
                <span className="min-w-0">
                  <span className="block text-[14px] font-medium">{d.title}</span>
                  <span className="text-[12px] text-muted">{t(d.kind)}</span>
                </span>
              </button>
            </li>
          ))}
          {locked.map((d) => (
            <li key={d.id}>
              <div
                aria-disabled="true"
                className="flex w-full items-start gap-3 rounded-xl border border-dashed border-line p-3 text-left text-muted"
              >
                <Lock size={17} className="mt-0.5 shrink-0" />
                <span className="min-w-0">
                  <span className="block text-[14px] font-medium">{d.title}</span>
                  <span className="text-[12px]">
                    {t(d.kind)} · {t("Available later")}
                  </span>
                </span>
              </div>
            </li>
          ))}
        </ul>
      </Modal>
    </>
  );
}

export function DocViewer({ doc, onClose }: { doc: KnowledgeDoc | null; onClose: () => void }) {
  const t = useT();
  return (
    <Modal open={!!doc} title={doc?.title ?? ""} onClose={onClose} wide>
      {doc && (
        <>
          <Badge>{t(doc.kind)}</Badge>
          <Markdown text={doc.content} className="mt-3 text-[14px] leading-relaxed text-ink-2" />
        </>
      )}
    </Modal>
  );
}

/** Source chips under a character's line (T7). Learner-visible documents open; others show the title only. */
export function SourceChips({ sources, canOpen, onOpen }: { sources: SourceRef[]; canOpen: (docId: string) => boolean; onOpen: (docId: string) => void }) {
  const t = useT();
  if (!sources.length) return null;
  const unique = sources.filter((s, i) => sources.findIndex((x) => x.docId === s.docId) === i);
  return (
    <div className="mt-1.5 flex flex-wrap gap-1.5" aria-label={t("Sources")}>
      {unique.map((s) => {
        const open = canOpen(s.docId);
        return open ? (
          <button
            key={s.docId}
            onClick={() => onOpen(s.docId)}
            title={s.excerpt.slice(0, 200)}
            className="inline-flex max-w-[260px] items-center gap-1 rounded-full border border-line bg-surface px-2 py-0.5 text-[11px] text-brand hover:border-brand"
          >
            <FileText size={11} /> <span className="truncate">{s.title}</span>
          </button>
        ) : (
          <span key={s.docId} className={cn("inline-flex max-w-[260px] items-center gap-1 rounded-full bg-subtle px-2 py-0.5 text-[11px] text-muted")}>
            <FileText size={11} /> <span className="truncate">{s.title}</span>
          </span>
        );
      })}
    </div>
  );
}
