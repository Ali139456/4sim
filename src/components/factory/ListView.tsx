"use client";

// List view of the factory (spec §10.1): zones, then their machines and people as buttons, in a fixed
// alphabetical order that never depends on hotspots. Everything the plan shows is here too.

import { MapPin } from "lucide-react";
import { cn } from "@/components/ui";
import { useT } from "@/lib/i18n";
import { assetRenderer } from "@/lib/factory/assets/registry";
import { listView } from "@/lib/factory/plant";
import type { Factory, PersonSlot, Zone } from "@/lib/factory/types";
import { STATUS_TEXT, type CastMember, type PlantTarget } from "./PlantView";

export function ListView({
  factory,
  people,
  cast,
  zoneId,
  onMove,
  onInspect,
  onMarkAsset,
}: {
  /** Hazard hunt: "Mark this" next to each machine in the current zone. */
  onMarkAsset?: (assetId: string) => void;
  factory: Factory;
  people: PersonSlot[];
  cast: CastMember[];
  zoneId: string;
  onMove: (zone: Zone) => void;
  onInspect: (t: PlantTarget) => void;
}) {
  const t = useT();
  const nameOf = (id: string) => cast.find((c) => c.id === id)?.name ?? id;
  const zones = listView(factory, people, nameOf);
  const item = "flex min-h-11 w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-[14px]";

  return (
    <div className="h-full space-y-4 overflow-y-auto rounded-xl border border-line bg-surface p-4" data-factory-list>
      {zones.map(({ zone, assets, people: ps }) => {
        const here = zone.id === zoneId;
        return (
          <section key={zone.id} aria-labelledby={`lz-${zone.id}`} className={cn("rounded-xl border p-3", here ? "border-brand bg-brand-soft/40" : "border-line")}>
            <div className="flex flex-wrap items-center gap-2">
              <h3 id={`lz-${zone.id}`} className="text-[15px] font-semibold text-ink">
                {zone.name}
              </h3>
              {here && (
                <span className="inline-flex items-center gap-1 rounded-full bg-brand px-2 py-0.5 text-[12.5px] font-medium text-white">
                  <MapPin size={13} aria-hidden /> {t("You are here")}
                </span>
              )}
              {zone.restricted && <span className="text-[13px] text-muted">· {t("Restricted area")}</span>}
              {!here && (
                <button type="button" onClick={() => onMove(zone)} className="ml-auto min-h-11 rounded-lg border border-line bg-surface px-3 text-[14px] font-medium text-ink hover:bg-subtle">
                  {t("Go here")}
                </button>
              )}
            </div>
            {here && <p className="mt-1 text-[14px] text-ink-2">{zone.description}</p>}
            {!here && (assets.length > 0 || ps.length > 0) && <p className="mt-1 text-[13px] text-muted">{t("Go to this zone to look closer.")}</p>}
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              {assets.map((a) => {
                const status = assetRenderer(a.type).status(a.state);
                return (
                  <li key={a.id} className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={!here}
                      onClick={() => onInspect({ kind: "asset", id: a.id })}
                      className={cn(item, "min-w-0 flex-1", here ? "border-line bg-surface hover:bg-subtle" : "border-transparent bg-subtle text-muted")}
                      data-list-asset={a.id}
                    >
                      <span className="font-medium text-ink">{a.label}</span>
                      {status && <span className="text-muted">· {t(STATUS_TEXT[status])}</span>}
                    </button>
                    {here && onMarkAsset && (
                      <button
                        type="button"
                        onClick={() => onMarkAsset(a.id)}
                        aria-label={t("Mark {name}", { name: a.label })}
                        data-list-mark={a.id}
                        className="min-h-11 shrink-0 rounded-lg border border-brand px-3 text-[14px] font-medium text-brand-strong hover:bg-brand-soft"
                      >
                        {t("Mark this")}
                      </button>
                    )}
                  </li>
                );
              })}
              {ps.map((p) => {
                const c = cast.find((x) => x.id === p.agentId);
                return (
                  <li key={p.agentId}>
                    <button
                      type="button"
                      disabled={!here}
                      onClick={() => onInspect({ kind: "person", agentId: p.agentId })}
                      className={cn(item, here ? "border-line bg-surface hover:bg-subtle" : "border-transparent bg-subtle text-muted")}
                      data-list-person={p.agentId}
                    >
                      <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: c?.color ?? "#64748B" }} aria-hidden />
                      <span className="font-medium text-ink">{c?.name ?? p.agentId}</span>
                      {p.activity && <span className="text-muted">· {p.activity}</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
