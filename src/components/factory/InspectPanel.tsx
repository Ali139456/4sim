"use client";

// Inspect panel (spec §3.3): a large drawing of the asset in its state, the neutral observation, the
// visible state values, linked documents (respecting "Available from") and "Ask someone here".
// The same panel opens for every asset, hazard or not, and shows nothing from hotspots.

import { useEffect, useRef, type KeyboardEvent } from "react";
import { FileText, Lock, MapPinPlus, MessageCircle, X } from "lucide-react";
import { useT } from "@/lib/i18n";
import { assetRenderer } from "@/lib/factory/assets/registry";
import type { Palette } from "@/lib/factory/assets/palette";
import { observationText, visibleState, type DocLink } from "@/lib/factory/inspect";
import type { Asset, PersonSlot, Zone } from "@/lib/factory/types";
import type { KnowledgeDoc } from "@/lib/types";
import type { CastMember } from "./PlantView";
import { STATUS_TEXT } from "./PlantView";

export function InspectPanel({
  asset,
  zone,
  pal,
  docs,
  people,
  cast,
  onOpenDoc,
  onAsk,
  onMark,
  onClose,
}: {
  /** Hazard hunt: mark this asset. */
  onMark?: () => void;
  asset: Asset;
  zone?: Zone;
  pal: Palette;
  docs: DocLink[];
  /** People in the same zone. */
  people: PersonSlot[];
  cast: CastMember[];
  onOpenDoc: (d: KnowledgeDoc) => void;
  onAsk?: (agentId: string) => void;
  onClose: () => void;
}) {
  const t = useT();
  const heading = useRef<HTMLHeadingElement>(null);
  const r = assetRenderer(asset.type);
  const status = r.status(asset.state);
  const facts = visibleState(asset);

  // Move focus into the panel when it opens or shows another asset.
  useEffect(() => heading.current?.focus(), [asset.id]);

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "Escape") {
      e.stopPropagation();
      onClose();
    }
  }

  return (
    <aside
      aria-labelledby="inspect-title"
      onKeyDown={onKeyDown}
      className="flex h-full flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-lg"
      data-inspect={asset.id}
    >
      <div className="flex items-start gap-2 border-b border-line p-3">
        <div className="min-w-0 flex-1">
          <h2 id="inspect-title" ref={heading} tabIndex={-1} className="text-[16px] font-semibold text-ink outline-none">
            {asset.label}
          </h2>
          <p className="text-[13px] text-muted">
            {zone?.name}
            {status && <> · {t(STATUS_TEXT[status])}</>}
          </p>
        </div>
        <button type="button" onClick={onClose} aria-label={t("Close")} title={t("Close")} className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-muted hover:bg-subtle hover:text-ink">
          <X size={18} />
        </button>
      </div>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3">
        <div className="rounded-lg" style={{ background: pal.floor }}>
          {r.inspectRender(asset.state, { pal, label: asset.label, size: asset.size, title: asset.label, className: "mx-auto h-48 w-full" })}
        </div>
        <p className="text-[14px] leading-relaxed text-ink" data-observation>
          {observationText(asset)}
        </p>
        {facts.length > 0 && (
          <section aria-labelledby="inspect-see">
            <h3 id="inspect-see" className="text-[13px] font-semibold text-muted">
              {t("What you can see")}
            </h3>
            <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[14px] text-ink-2">
              {facts.map((f) => (
                <li key={f.text}>{t(f.text, f.vars)}</li>
              ))}
            </ul>
          </section>
        )}
        {docs.length > 0 && (
          <section aria-labelledby="inspect-docs">
            <h3 id="inspect-docs" className="text-[13px] font-semibold text-muted">
              {t("Documents")}
            </h3>
            <ul className="mt-1 space-y-1.5">
              {docs.map(({ doc, open }) => (
                <li key={doc.id}>
                  {open ? (
                    <button type="button" onClick={() => onOpenDoc(doc)} className="flex min-h-11 w-full items-center gap-2 rounded-lg border border-line px-3 py-2 text-left text-[14px] text-ink hover:border-brand hover:bg-subtle">
                      <FileText size={16} className="shrink-0 text-brand" aria-hidden />
                      <span className="min-w-0 flex-1">{doc.title}</span>
                    </button>
                  ) : (
                    <div className="flex min-h-11 items-center gap-2 rounded-lg border border-dashed border-line px-3 py-2 text-[14px] text-muted" data-doc-later>
                      <Lock size={16} className="shrink-0" aria-hidden />
                      <span className="min-w-0 flex-1">{doc.title}</span>
                      <span className="text-[12.5px]">{t("Available later")}</span>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
        {onMark && (
          <button
            type="button"
            onClick={onMark}
            data-mark-this
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand px-3 text-[14px] font-medium text-white hover:bg-brand-strong"
          >
            <MapPinPlus size={16} aria-hidden /> {t("Mark this")}
          </button>
        )}
        <section aria-labelledby="inspect-ask">
          <h3 id="inspect-ask" className="text-[13px] font-semibold text-muted">
            {t("Ask someone here")}
          </h3>
          {people.length ? (
            <ul className="mt-1 space-y-1.5">
              {people.map((p) => {
                const c = cast.find((x) => x.id === p.agentId);
                return (
                  <li key={p.agentId}>
                    <button
                      type="button"
                      disabled={!onAsk}
                      onClick={() => onAsk?.(p.agentId)}
                      className="flex min-h-11 w-full items-center gap-2 rounded-lg border border-line px-3 py-2 text-left text-[14px] text-ink hover:bg-subtle disabled:opacity-60"
                    >
                      <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: c?.color ?? "#64748B" }} aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="font-medium">{c?.name ?? p.agentId}</span>
                        {c?.title && <span className="text-muted"> · {c.title}</span>}
                      </span>
                      <MessageCircle size={16} className="shrink-0 text-muted" aria-hidden />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-1 text-[14px] text-muted">{t("Nobody is working here right now.")}</p>
          )}
        </section>
      </div>
    </aside>
  );
}
