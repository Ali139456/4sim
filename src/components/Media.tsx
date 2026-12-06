"use client";

import { useState } from "react";
import { Crosshair } from "lucide-react";
import type { DecisionOption } from "@/lib/types";
import { cn } from "@/components/ui";
import { useT } from "@/lib/i18n";

/** Turn a YouTube, Vimeo or direct video link into something we can embed. */
export function parseVideo(url?: string): { kind: "iframe" | "file"; src: string } | null {
  if (!url) return null;
  const u = url.trim();
  const yt = u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/);
  if (yt) return { kind: "iframe", src: `https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0` };
  const vm = u.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vm) return { kind: "iframe", src: `https://player.vimeo.com/video/${vm[1]}?dnt=1` };
  if (/^https:\/\/\S+\.(mp4|webm|ogg)(\?\S*)?$/i.test(u)) return { kind: "file", src: u };
  return null;
}

export function VideoEmbed({ url, className }: { url?: string; className?: string }) {
  const t = useT();
  const v = parseVideo(url);
  if (!v) return null;
  return (
    <div className={cn("aspect-video w-full overflow-hidden rounded-xl bg-black", className)}>
      {v.kind === "iframe" ? (
        <iframe
          src={v.src}
          title={t("Video")}
          className="h-full w-full"
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          sandbox="allow-scripts allow-same-origin allow-presentation"
        />
      ) : (
        <video src={v.src} controls preload="metadata" className="h-full w-full" />
      )}
    </div>
  );
}

/** A decision is a picture choice when it has a picture and every option has a spot on it. */
export const isHotspot = (image: string | undefined, options: DecisionOption[] | undefined) =>
  !!image && !!options?.length && options.every((o) => o.x !== undefined && o.y !== undefined);

/** Learner clicks on the picture; the nearest spot within reach is the choice (PRD M05). */
export function HotspotPicker({ image, options, onChoose, disabled }: { image: string; options: DecisionOption[]; onChoose: (o: DecisionOption) => void; disabled?: boolean }) {
  const t = useT();
  const [miss, setMiss] = useState<{ x: number; y: number } | null>(null);
  const [list, setList] = useState(false);

  function click(e: React.MouseEvent<HTMLDivElement>) {
    if (disabled) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * 100;
    const y = ((e.clientY - box.top) / box.height) * 100;
    // Distance in percent of the picture; each spot reaches its radius (default 9).
    const hit = options
      .map((o) => ({ o, d: Math.hypot((o.x ?? 0) - x, ((o.y ?? 0) - y) * (box.height / box.width)) }))
      .filter(({ o, d }) => d <= (o.r ?? 9))
      .sort((a, b) => a.d - b.d)[0];
    if (hit) onChoose(hit.o);
    else setMiss({ x, y });
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5 text-[12.5px] text-muted">
        <Crosshair size={13} /> Click on the picture.
      </div>
      <div onClick={click} className={cn("relative cursor-crosshair overflow-hidden rounded-xl border border-line", disabled && "pointer-events-none opacity-60")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt="Click the place you would act on" className="block w-full select-none" draggable={false} />
        {miss && (
          <span className="pointer-events-none absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 animate-ping rounded-full border-2 border-warn" style={{ left: `${miss.x}%`, top: `${miss.y}%` }} />
        )}
      </div>
      {miss && <div className="text-[12.5px] text-warn">{t("Nothing to act on there. Look again.")}</div>}
      <button onClick={() => setList((v) => !v)} className="text-[12px] text-muted underline hover:text-ink">
        {list ? "Hide the list" : "Can't use the picture? Choose from a list"}
      </button>
      {list && (
        <div className="grid gap-1.5">
          {options.map((o) => (
            <button key={o.id} disabled={disabled} onClick={() => onChoose(o)} className="rounded-lg border border-line px-3 py-2 text-left text-[13.5px] hover:bg-subtle">
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Builder: click the picture to put the chosen option's spot there. */
export function HotspotEditor({ image, options, onPlace }: { image: string; options: DecisionOption[]; onPlace: (id: string, x: number, y: number) => void }) {
  const [placing, setPlacing] = useState(options[0]?.id ?? "");
  const current = options.find((o) => o.id === placing) ?? options[0];
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1">
        {options.map((o, i) => (
          <button
            key={o.id}
            onClick={() => setPlacing(o.id)}
            className={cn(
              "rounded-md border px-2 py-0.5 font-mono text-[12px]",
              current?.id === o.id ? "border-brand bg-brand text-white" : o.x === undefined ? "border-dashed border-line-strong text-muted" : "border-line",
            )}
            title={o.label}
          >
            {String.fromCharCode(65 + i)}
          </button>
        ))}
      </div>
      <div
        className="relative cursor-crosshair overflow-hidden rounded-lg border border-line"
        onClick={(e) => {
          if (!current) return;
          const box = e.currentTarget.getBoundingClientRect();
          onPlace(current.id, Math.round(((e.clientX - box.left) / box.width) * 1000) / 10, Math.round(((e.clientY - box.top) / box.height) * 1000) / 10);
          const next = options.find((o) => o.x === undefined && o.id !== current.id);
          if (next) setPlacing(next.id);
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt="" className="block w-full select-none" draggable={false} />
        {options.map((o, i) =>
          o.x === undefined || o.y === undefined ? null : (
            <span
              key={o.id}
              className={cn(
                "pointer-events-none absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white font-mono text-[11px] font-bold text-white shadow",
                o.safetyCritical ? "bg-danger" : "bg-brand",
              )}
              style={{ left: `${o.x}%`, top: `${o.y}%` }}
            >
              {String.fromCharCode(65 + i)}
            </span>
          ),
        )}
      </div>
      <p className="text-[11.5px] text-muted">
        Pick a letter, then click where that option is on the picture. Learners don&apos;t see the markers; a click near a spot chooses it.
      </p>
    </div>
  );
}
