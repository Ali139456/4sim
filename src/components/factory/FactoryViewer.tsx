"use client";

// The factory as the learner sees it (F3): the plan or the list, the zone bar to move between zones
// and the current zone's description. Moving teleports and reports a simulated walking time (§3.2).

import { useState } from "react";
import { MapPin } from "lucide-react";
import { cn, Segmented } from "@/components/ui";
import { useT } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { palette } from "@/lib/factory/assets/palette";
import { walkSeconds } from "@/lib/factory/plant";
import type { Factory, PersonSlot, Zone } from "@/lib/factory/types";
import { PlantView, type CastMember, type PlantTarget } from "./PlantView";
import { ListView } from "./ListView";

export type { CastMember, PlantTarget };

export function FactoryViewer({
  factory,
  people = factory.people,
  cast,
  zoneId,
  onMove,
  onInspect,
  theme: themeProp,
  className,
}: {
  factory: Factory;
  /** Visible people; defaults to every slot. */
  people?: PersonSlot[];
  cast: CastMember[];
  zoneId: string;
  /** Called with the new zone and the simulated walking time in seconds. */
  onMove: (zone: Zone, seconds: number) => void;
  onInspect: (t: PlantTarget) => void;
  theme?: "light" | "dark";
  className?: string;
}) {
  const t = useT();
  const { theme } = useTheme();
  const pal = palette(themeProp ?? theme);
  const [mode, setMode] = useState<"plan" | "list">("plan");
  const zone = factory.zones.find((z) => z.id === zoneId);
  const move = (to: Zone) => {
    if (to.id !== zoneId) onMove(to, walkSeconds(zone, to));
  };

  return (
    <div className={cn("flex h-full min-h-0 flex-col gap-3", className)} data-factory={factory.id}>
      <div className="flex flex-wrap items-center gap-2">
        <Segmented
          value={mode}
          onChange={setMode}
          items={[
            { value: "plan", label: t("Plan") },
            { value: "list", label: t("List") },
          ]}
        />
        <nav aria-label={t("Zones")} className="flex flex-wrap gap-1.5">
          {factory.zones.map((z) => {
            const here = z.id === zoneId;
            return (
              <button
                key={z.id}
                type="button"
                aria-current={here ? "location" : undefined}
                onClick={() => move(z)}
                className={cn(
                  "inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3 text-[14px] font-medium",
                  here ? "border-brand bg-brand text-white" : "border-line bg-surface text-ink hover:bg-subtle",
                )}
              >
                {here && <MapPin size={14} aria-hidden />}
                {z.name}
              </button>
            );
          })}
        </nav>
      </div>
      {zone && (
        <p className="text-[14px] text-ink-2" aria-live="polite" data-zone-description>
          <span className="font-semibold text-ink">{zone.name}</span>
          {zone.restricted && <span className="text-muted"> · {t("Restricted area")}</span>}
          {" — "}
          {zone.description}
        </p>
      )}
      <div className="min-h-0 flex-1">
        {mode === "plan" ? (
          <PlantView factory={factory} people={people} cast={cast} zoneId={zoneId} pal={pal} onMove={move} onInspect={onInspect} />
        ) : (
          <ListView factory={factory} people={people} cast={cast} zoneId={zoneId} onMove={move} onInspect={onInspect} />
        )}
      </div>
    </div>
  );
}
