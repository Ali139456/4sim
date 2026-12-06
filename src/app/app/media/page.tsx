"use client";

import { Pager, useGridPageSize, usePaged } from "@/components/Pager";
import { useMemo, useState } from "react";
import { nanoid } from "nanoid";
import { AlertTriangle, Link2, Plus, Trash2, Upload } from "lucide-react";
import { useStore } from "@/lib/store";
import type { MediaItem } from "@/lib/types";
import {
  Badge,
  Button,
  Card,
  Input,
  PageHeader,
  Select,
  cn,
} from "@/components/ui";
import { Modal } from "@/components/Modal";
import { fileToCover } from "@/components/Cover";
import { KIND_ICON, searchMedia } from "@/components/MediaPicker";
import { parseVideo } from "@/components/Media";
import { fmtDate } from "@/lib/format";
import { confirmDialog } from "@/components/Dialogs";

const KINDS: { value: MediaItem["kind"]; label: string }[] = [
  { value: "image", label: "Pictures" },
  { value: "video", label: "Videos" },
  { value: "audio", label: "Audio" },
  { value: "document", label: "Documents" },
];
const CONSENT: Record<
  MediaItem["consent"],
  { label: string; tone: "ok" | "neutral" | "danger" }
> = {
  "on-file": { label: "Consent on file", tone: "ok" },
  "not-needed": { label: "No people / not needed", tone: "neutral" },
  missing: { label: "Consent missing", tone: "danger" },
};

/** Where an item is used: simulations whose blocks or cover point at its link. */
function useUsage() {
  const scenarios = useStore((s) => s.scenarios);
  return (url: string) =>
    scenarios
      .filter(
        (s) =>
          s.image === url ||
          s.nodes.some((n) => n.data.image === url || n.data.video === url),
      )
      .map((s) => s.title);
}

/**
 * The organisation's media library (PRD M10): pictures, videos, audio and documents with tags,
 * rights and consent, reusable in every simulation through the builder's "From library" button.
 */
export default function MediaPage() {
  const media = useStore((s) => s.media);
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<MediaItem["kind"] | "">("");
  const [tag, setTag] = useState("");
  const [edit, setEdit] = useState<MediaItem | null>(null);
  const usedIn = useUsage();
  const tags = useMemo(
    () => [...new Set(media.flatMap((m) => m.tags))].sort(),
    [media],
  );
  const list = searchMedia(media, q, kind || undefined).filter(
    (m) => !tag || m.tags.includes(tag),
  );
  const grid = useGridPageSize(3);
  const paged = usePaged(list, grid.perPage, `${q}|${kind}|${tag}`);
  const missing = media.filter((m) => m.consent === "missing").length;
  const session = useStore((s) => s.session)!;

  const blank = (): MediaItem => ({
    id: `md-${nanoid(8)}`,
    title: "",
    kind: "image",
    url: "",
    tags: [],
    rights: "",
    consent: "not-needed",
    by: session.name,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Library"
        title="Media"
        subtitle="Pictures, videos, audio and documents for your simulations. Record who holds the rights and whether the people shown agreed."
        actions={
          <Button variant="primary" onClick={() => setEdit(blank())}>
            <Plus size={15} /> Add media
          </Button>
        }
      />
      {missing > 0 && (
        <p className="flex items-center gap-2 rounded-xl border border-danger/30 bg-danger-soft px-4 py-2.5 text-[13px] text-danger">
          <AlertTriangle size={15} /> {missing} item{missing === 1 ? "" : "s"}{" "}
          show{missing === 1 ? "s" : ""} people without recorded consent.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by title or tag…"
          aria-label="Search media"
          className="w-full sm:w-72"
        />
        <div className="w-40">
          <Select
            value={kind}
            onChange={(e) => setKind(e.target.value as MediaItem["kind"] | "")}
            aria-label="Kind"
          >
            <option value="">All kinds</option>
            {KINDS.map((k) => (
              <option key={k.value} value={k.value}>
                {k.label}
              </option>
            ))}
          </Select>
        </div>
        {tags.length > 0 && (
          <div className="w-44">
            <Select
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              aria-label="Tag"
            >
              <option value="">All tags</option>
              {tags.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </div>
        )}
      </div>
      {list.length === 0 ? (
        <Card className="py-14 text-center text-[13.5px] text-muted">
          {media.length
            ? "Nothing matches."
            : "No media yet. Add pictures and videos once, then use them in any simulation."}
        </Card>
      ) : (
        <div
          ref={grid.ref}
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5"
        >
          {paged.items.map((m) => {
            const Icon = KIND_ICON[m.kind];
            const uses = usedIn(m.url);
            return (
              <button
                key={m.id}
                onClick={() => setEdit(m)}
                className="group overflow-hidden rounded-2xl border border-line bg-surface text-left transition hover:border-brand hover:shadow-sm"
              >
                <div className="flex h-32 items-center justify-center bg-subtle">
                  {m.kind === "image" && m.url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={m.url}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Icon size={30} className="text-muted" />
                  )}
                </div>
                <div className="p-3">
                  <div className="truncate text-[13.5px] font-semibold">
                    {m.title || "Untitled"}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <Badge tone={CONSENT[m.consent].tone}>
                      {CONSENT[m.consent].label}
                    </Badge>
                    {m.tags.slice(0, 3).map((t) => (
                      <span
                        key={t}
                        className="rounded bg-subtle px-1.5 py-0.5 text-[11px] text-muted"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                  <div className="mt-1.5 truncate text-[11.5px] text-muted">
                    {uses.length
                      ? `Used in ${uses.length} simulation${uses.length === 1 ? "" : "s"}`
                      : `Added ${fmtDate(m.createdAt)}`}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
      <Pager {...paged} onPage={paged.setPage} />
      {edit && (
        <MediaEditor
          key={edit.id}
          item={edit}
          usedIn={usedIn(edit.url)}
          onClose={() => setEdit(null)}
        />
      )}
    </div>
  );
}

function MediaEditor({
  item,
  usedIn,
  onClose,
}: {
  item: MediaItem;
  usedIn: string[];
  onClose: () => void;
}) {
  const save = useStore((s) => s.saveMedia);
  const remove = useStore((s) => s.deleteMedia);
  const exists = useStore((s) => s.media.some((m) => m.id === item.id));
  const [m, setM] = useState(item);
  const [tags, setTags] = useState(item.tags.join(", "));
  const [error, setError] = useState("");
  const set = (p: Partial<MediaItem>) => setM((x) => ({ ...x, ...p }));
  const badVideo = m.kind === "video" && m.url && !parseVideo(m.url);
  const valid =
    m.title.trim() &&
    m.url.trim() &&
    !badVideo &&
    (m.url.startsWith("https://") || m.url.startsWith("data:"));

  async function upload(f?: File | null) {
    setError("");
    if (!f) return;
    if (!f.type.startsWith("image/"))
      return setError(
        "Upload works for pictures. For video, audio and documents, paste an https link.",
      );
    try {
      set({
        url: await fileToCover(f, 1600),
        kind: "image",
        title: m.title || f.name.replace(/\.[^.]+$/, ""),
      });
    } catch {
      setError("Could not read this image.");
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={exists ? "Edit media" : "Add media"}
      wide
      footer={
        <>
          {exists && (
            <Button
              variant="ghost"
              className="mr-auto text-danger"
              onClick={async () => {
                if (
                  await confirmDialog({
                    title: usedIn.length
                      ? "Delete it from the library?"
                      : "Delete this item?",
                    message: usedIn.length
                      ? `This is used in ${usedIn.join(", ")}. Those simulations keep their copy of the link.`
                      : undefined,
                    tone: "danger",
                    confirmLabel: "Delete",
                  })
                ) {
                  remove(m.id);
                  onClose();
                }
              }}
            >
              <Trash2 size={14} /> Delete
            </Button>
          )}
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            disabled={!valid}
            onClick={() => {
              save({
                ...m,
                title: m.title.trim(),
                tags: tags
                  .split(",")
                  .map((t) => t.trim().toLowerCase())
                  .filter(Boolean),
                updatedAt: new Date().toISOString(),
              });
              onClose();
            }}
          >
            Save
          </Button>
        </>
      }
    >
      <div className="grid gap-4 md:grid-cols-[220px_1fr]">
        <div>
          <div
            className={cn(
              "flex h-40 items-center justify-center overflow-hidden rounded-xl border border-dashed border-line-strong bg-subtle",
            )}
          >
            {m.kind === "image" && m.url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={m.url} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="text-[12px] text-muted">
                {m.url ? "Link set" : "No file yet"}
              </span>
            )}
          </div>
          <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-[12.5px] hover:bg-subtle">
            <Upload size={14} /> Upload a picture
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                upload(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
          {error && <p className="mt-1.5 text-[12px] text-danger">{error}</p>}
          {usedIn.length > 0 && (
            <p className="mt-2 text-[12px] text-muted">
              Used in: {usedIn.join(", ")}
            </p>
          )}
        </div>
        <div className="space-y-3">
          <label className="block text-[12px] font-medium text-muted">
            Title
            <Input
              value={m.title}
              onChange={(e) => set({ title: e.target.value })}
              className="mt-1"
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-[12px] font-medium text-muted">
              Kind
              <Select
                value={m.kind}
                onChange={(e) =>
                  set({ kind: e.target.value as MediaItem["kind"] })
                }
                className="mt-1"
              >
                {KINDS.map((k) => (
                  <option key={k.value} value={k.value}>
                    {k.label.replace(/s$/, "")}
                  </option>
                ))}
              </Select>
            </label>
            <label className="block text-[12px] font-medium text-muted">
              People shown: consent
              <Select
                value={m.consent}
                onChange={(e) =>
                  set({ consent: e.target.value as MediaItem["consent"] })
                }
                className="mt-1"
              >
                {Object.entries(CONSENT).map(([v, c]) => (
                  <option key={v} value={v}>
                    {c.label}
                  </option>
                ))}
              </Select>
            </label>
          </div>
          {!m.url.startsWith("data:") && (
            <label className="block text-[12px] font-medium text-muted">
              <span className="flex items-center gap-1">
                <Link2 size={12} /> Link (https)
              </span>
              <Input
                value={m.url}
                onChange={(e) => set({ url: e.target.value.trim() })}
                placeholder={
                  m.kind === "video"
                    ? "YouTube, Vimeo or an .mp4 link"
                    : "https://…"
                }
                className="mt-1"
              />
              {badVideo && (
                <span className="text-danger">
                  Use a YouTube or Vimeo link, or an https link to an .mp4 file.
                </span>
              )}
            </label>
          )}
          <label className="block text-[12px] font-medium text-muted">
            Rights and licence
            <Input
              value={m.rights}
              onChange={(e) => set({ rights: e.target.value })}
              placeholder="e.g. © Plant X, internal use; or CC BY 4.0, author"
              className="mt-1"
            />
          </label>
          <label className="block text-[12px] font-medium text-muted">
            Tags (comma-separated)
            <Input
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="lockout, line 3, hazard"
              className="mt-1"
            />
          </label>
        </div>
      </div>
    </Modal>
  );
}
