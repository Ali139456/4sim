"use client";

// The factory as the learner sees it: the plan or the list, the zone bar to move between zones, the
// current zone's description and the inspect panel. Moving teleports and reports a simulated walking
// time (§3.2). Clicking a machine opens the inspect panel (§3.3); clicking a person asks them (§3.4).

import { useRef, useState, type ReactNode } from "react";
import { MapPin, Siren } from "lucide-react";
import { cn, Segmented } from "@/components/ui";
import { useT } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { palette } from "@/lib/factory/assets/palette";
import { walkSeconds } from "@/lib/factory/plant";
import { assetDocs, learnerAccess, peopleHere, type DocAccess } from "@/lib/factory/inspect";
import type { Factory, PersonSlot, Zone } from "@/lib/factory/types";
import type { KnowledgeDoc } from "@/lib/types";
import { PlantView, type CastMember, type PlanAlert, type PlanMark, type PlantTarget } from "./PlantView";
import { ListView } from "./ListView";
import { InspectPanel } from "./InspectPanel";

export type { CastMember, PlanMark, PlantTarget };

/** Hazard hunt controls (spec §5.2). */
export interface HuntControls {
  marks: PlanMark[];
  /** A floor point in the current zone (tiles). */
  onPlace: (x: number, y: number) => void;
  onMarkAsset: (assetId: string) => void;
  onPickMark: (id: string) => void;
}

export function FactoryViewer({
  factory,
  people = factory.people,
  cast,
  zoneId,
  onMove,
  onInspect,
  onAsk,
  knowledge = [],
  docAccess = learnerAccess,
  onOpenDoc,
  theme: themeProp,
  allowedZones,
  hunt,
  side,
  alerts = [],
  className,
}: {
  /** Story events happening on the plant (§3.5). */
  alerts?: PlanAlert[];
  /** Zones the learner may enter in this step (empty or missing = all). */
  allowedZones?: string[];
  hunt?: HuntControls;
  /** Shown beside the plan when no machine is being looked at (the hunt's marks). */
  side?: ReactNode;
  factory: Factory;
  /** Visible people; defaults to every slot. */
  people?: PersonSlot[];
  cast: CastMember[];
  zoneId: string;
  /** Called with the new zone and the simulated walking time in seconds. */
  onMove: (zone: Zone, seconds: number) => void;
  /** Called when the learner looks at an asset (for the run log) or a person without `onAsk`. */
  onInspect?: (t: PlantTarget) => void;
  /** Talk to a person (opens the chat). */
  onAsk?: (agentId: string) => void;
  knowledge?: KnowledgeDoc[];
  /** Which linked documents the learner sees and can open (play: "Available from"). */
  docAccess?: (d: KnowledgeDoc) => DocAccess;
  onOpenDoc?: (d: KnowledgeDoc) => void;
  theme?: "light" | "dark";
  className?: string;
}) {
  const t = useT();
  const { theme } = useTheme();
  const pal = palette(themeProp ?? theme);
  const [mode, setMode] = useState<"plan" | "list">("plan");
  const [tool, setTool] = useState<"look" | "mark">("look");
  const allowed = (id: string) => !allowedZones?.length || allowedZones.includes(id);
  const [inspected, setInspected] = useState<string | null>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const zone = factory.zones.find((z) => z.id === zoneId);
  const asset = factory.assets.find((a) => a.id === inspected && a.zoneId === zoneId);

  const move = (to: Zone) => {
    if (to.id === zoneId || !allowed(to.id)) return;
    setInspected(null);
    onMove(to, walkSeconds(zone, to));
  };
  function pick(target: PlantTarget) {
    if (target.kind === "person") {
      if (onAsk) onAsk(target.agentId);
      else onInspect?.(target);
      return;
    }
    returnFocus.current = document.activeElement as HTMLElement | null;
    setInspected(target.id);
    onInspect?.(target);
  }
  function close() {
    setInspected(null);
    const el = returnFocus.current;
    // Give focus back to the machine (or list button) the panel was opened from, straight away, so a
    // later timer can never take focus from wherever the learner moves next.
    if (el && el.isConnected && !el.closest("[data-inspect]")) el.focus();
    else document.querySelector<HTMLElement>('svg[role="application"]')?.focus();
  }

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
        {hunt && mode === "plan" && (
          <Segmented
            value={tool}
            onChange={setTool}
            items={[
              { value: "look", label: t("Look") },
              { value: "mark", label: t("Mark") },
            ]}
          />
        )}
        <nav aria-label={t("Zones")} className="flex flex-wrap gap-1.5">
          {factory.zones.map((z) => {
            const here = z.id === zoneId;
            const off = !allowed(z.id);
            return (
              <button
                key={z.id}
                type="button"
                aria-current={here ? "location" : undefined}
                disabled={off}
                title={off ? t("Not part of this step") : undefined}
                onClick={() => move(z)}
                className={cn(
                  "inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3 text-[14px] font-medium",
                  here ? "border-brand bg-brand text-white" : "border-line bg-surface text-ink hover:bg-subtle",
                  off && "cursor-not-allowed opacity-45 hover:bg-surface",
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
      {alerts.length > 0 && (
        <ul role="status" data-factory-alerts className="flex flex-wrap gap-2">
          {alerts.map((al) => (
            <li key={al.id} className="flex items-center gap-1.5 rounded-lg border border-danger/40 bg-danger-soft px-2.5 py-1 text-[14px] font-medium text-danger">
              <Siren size={15} aria-hidden /> {al.label}
            </li>
          ))}
        </ul>
      )}
      <div className="relative flex min-h-0 flex-1 gap-3">
        <div className="min-w-0 flex-1">
          {mode === "plan" ? (
            <PlantView
              factory={factory}
              people={people}
              cast={cast}
              zoneId={zoneId}
              pal={pal}
              onMove={move}
              onInspect={pick}
              marks={hunt?.marks}
              onPlace={hunt && tool === "mark" ? hunt.onPlace : undefined}
              onPickMark={hunt?.onPickMark}
              alerts={alerts}
            />
          ) : (
            <ListView
              factory={factory}
              people={people}
              cast={cast}
              zoneId={zoneId}
              onMove={move}
              onInspect={pick}
              onMarkAsset={hunt ? (id) => hunt.onMarkAsset(id) : undefined}
            />
          )}
        </div>
        {asset && (
          <div className="absolute inset-y-0 right-0 z-10 w-[min(360px,100%)] xl:static xl:w-[340px] xl:shrink-0">
            <InspectPanel
              asset={asset}
              zone={zone}
              pal={pal}
              docs={assetDocs(asset, knowledge, docAccess)}
              people={peopleHere(factory, zoneId, people)}
              cast={cast}
              onOpenDoc={(d) => onOpenDoc?.(d)}
              onAsk={onAsk}
              onMark={
                hunt
                  ? () => {
                      const id = asset.id;
                      setInspected(null);
                      hunt.onMarkAsset(id);
                    }
                  : undefined
              }
              onClose={close}
            />
          </div>
        )}
        {!asset && side && (
          <div className="absolute inset-y-0 right-0 z-10 w-[min(340px,100%)] xl:static xl:w-[320px] xl:shrink-0">{side}</div>
        )}
      </div>
    </div>
  );
}
