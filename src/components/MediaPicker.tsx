"use client";

import { useState } from "react";
import { AlertTriangle, FileText, Film, Images, Music } from "lucide-react";
import { useStore } from "@/lib/store";
import type { MediaItem } from "@/lib/types";
import { Badge, Button, Input, cn } from "@/components/ui";
import { Modal } from "@/components/Modal";
import { confirmDialog } from "@/components/Dialogs";

export const KIND_ICON = {
  image: Images,
  video: Film,
  audio: Music,
  document: FileText,
} as const;

/** Media items matching a search: title and tags. */
export function searchMedia(
  items: MediaItem[],
  q: string,
  kind?: MediaItem["kind"],
): MediaItem[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  return items.filter(
    (m) =>
      (!kind || m.kind === kind) &&
      words.every((w) =>
        `${m.title} ${m.tags.join(" ")}`.toLowerCase().includes(w),
      ),
  );
}

/** Pick a picture or video from the organisation's media library (PRD M10). */
export function MediaPicker({
  kind,
  onPick,
  label = "From library",
}: {
  kind: MediaItem["kind"];
  onPick: (url: string) => void;
  label?: string;
}) {
  const media = useStore((s) => s.media);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const list = searchMedia(media, q, kind);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-[12.5px] hover:bg-subtle"
      >
        <Images size={14} /> {label}
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={kind === "video" ? "Choose a video" : "Choose a picture"}
        wide
      >
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by title or tag…"
          aria-label="Search the media library"
          autoFocus
        />
        {list.length === 0 ? (
          <p className="py-8 text-center text-[13px] text-muted">
            {media.some((m) => m.kind === kind)
              ? "Nothing matches."
              : "The media library has no items of this kind yet. Add them under Media."}
          </p>
        ) : (
          <div
            className={cn(
              "mt-3 grid max-h-[55vh] gap-2 overflow-y-auto",
              kind === "image" ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-1",
            )}
          >
            {list.map((m) => {
              const Icon = KIND_ICON[m.kind];
              return (
                <button
                  key={m.id}
                  onClick={async () => {
                    if (
                      m.consent === "missing" &&
                      !(await confirmDialog({
                        title: "Use it without consent?",
                        message:
                          "Consent of the people shown is missing for this item.",
                        tone: "warn",
                        confirmLabel: "Use anyway",
                      }))
                    )
                      return;
                    onPick(m.url);
                    setOpen(false);
                  }}
                  className="overflow-hidden rounded-xl border border-line text-left transition hover:border-brand"
                >
                  {m.kind === "image" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={m.url}
                      alt=""
                      className="h-24 w-full object-cover"
                    />
                  ) : null}
                  <div className="flex items-start gap-2 p-2">
                    {m.kind !== "image" && (
                      <Icon size={15} className="mt-0.5 shrink-0 text-muted" />
                    )}
                    <div className="min-w-0">
                      <div className="truncate text-[12.5px] font-medium">
                        {m.title}
                      </div>
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {m.consent === "missing" && (
                          <Badge tone="danger">
                            <AlertTriangle size={10} /> consent missing
                          </Badge>
                        )}
                        {m.tags.slice(0, 3).map((t) => (
                          <span
                            key={t}
                            className="rounded bg-subtle px-1 text-[10.5px] text-muted"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
        <div className="mt-3 flex justify-end">
          <Button onClick={() => setOpen(false)}>Cancel</Button>
        </div>
      </Modal>
    </>
  );
}
