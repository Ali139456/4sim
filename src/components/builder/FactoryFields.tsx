"use client";

// Builder fields for the virtual factory in existing blocks (spec §5.6, §3.5): what a decision option
// or story event changes on the plant (`factory.set`), and where on the plant a story event happens.

import { X } from "lucide-react";
import { useStore } from "@/lib/store";
import { pinnedFactory } from "@/lib/factory/versions";
import type { Factory, FactorySet, StateValue } from "@/lib/factory/types";
import type { Scenario } from "@/lib/types";
import { IconButton, cn } from "../ui";

const SEL = "h-8 rounded-lg border border-line bg-surface px-1.5 text-[12px]";

/** The scenario's pinned factory, when the factory is on. */
export function useScenarioFactory(scenario: Scenario): Factory | undefined {
  const versions = useStore((s) => s.factoryVersions);
  return scenario.factory?.enabled ? pinnedFactory(scenario.factory, versions) : undefined;
}

/** "true" / "false" become booleans and numbers become numbers, as asset states store them. */
export function parseStateValue(v: string): StateValue {
  if (v === "true") return true;
  if (v === "false") return false;
  const n = Number(v);
  return v.trim() !== "" && Number.isFinite(n) ? n : v;
}

/** Rows of "asset · state key · new value". Each row changes one key. */
export function FactorySetEditor({
  factory,
  value = [],
  onChange,
}: {
  factory: Factory;
  value?: FactorySet[];
  onChange: (v: FactorySet[] | undefined) => void;
}) {
  const rows = value.flatMap((s) => Object.entries(s.state).map(([key, v]) => ({ assetId: s.assetId, key, v })));
  const emit = (next: typeof rows) => {
    const out: FactorySet[] = [];
    for (const r of next) {
      const at = out.find((x) => x.assetId === r.assetId);
      if (at) at.state[r.key] = r.v;
      else out.push({ assetId: r.assetId, state: { [r.key]: r.v } });
    }
    onChange(out.length ? out : undefined);
  };
  const assets = [...factory.assets].sort((a, b) => a.label.localeCompare(b.label));
  return (
    <div className="space-y-1.5" data-factory-set>
      {rows.map((r, i) => {
        const keys = Object.keys(factory.assets.find((a) => a.id === r.assetId)?.state ?? {});
        return (
          <div key={i} className="grid grid-cols-[1fr_1fr_1fr_28px] gap-1">
            <select
              className={SEL}
              value={r.assetId}
              aria-label="Machine or thing"
              onChange={(e) => {
                const k = Object.keys(factory.assets.find((a) => a.id === e.target.value)?.state ?? {})[0] ?? "";
                emit(rows.map((x, j) => (j === i ? { assetId: e.target.value, key: k, v: x.v } : x)));
              }}
            >
              {assets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>
            <input
              className={cn(SEL, "font-mono")}
              value={r.key}
              list={`keys-${r.assetId}`}
              aria-label="State"
              onChange={(e) => emit(rows.map((x, j) => (j === i ? { ...x, key: e.target.value } : x)))}
            />
            <datalist id={`keys-${r.assetId}`}>
              {keys.map((k) => (
                <option key={k} value={k} />
              ))}
            </datalist>
            <input
              className={cn(SEL, "font-mono")}
              value={String(r.v)}
              aria-label="New value"
              onChange={(e) => emit(rows.map((x, j) => (j === i ? { ...x, v: parseStateValue(e.target.value) } : x)))}
            />
            <IconButton label="Remove" className="h-8 w-7" onClick={() => emit(rows.filter((_, j) => j !== i))}>
              <X size={13} />
            </IconButton>
          </div>
        );
      })}
      <button
        type="button"
        disabled={!assets.length}
        className="text-[12px] text-brand hover:underline disabled:text-muted"
        onClick={() => {
          const a = assets[0];
          const k = Object.keys(a.state)[0] ?? "state";
          emit([...rows, { assetId: a.id, key: k, v: a.state[k] ?? "" }]);
        }}
      >
        + Change a machine in the factory
      </button>
    </div>
  );
}

/** Where a story event happens on the plant: a zone, or one asset. */
export function FactoryTargetFields({
  factory,
  value,
  onChange,
}: {
  factory: Factory;
  value?: { zoneId?: string; assetId?: string };
  onChange: (v: { zoneId?: string; assetId?: string } | undefined) => void;
}) {
  const v = value?.assetId ? `a:${value.assetId}` : value?.zoneId ? `z:${value.zoneId}` : "";
  return (
    <select
      className="h-9 w-full rounded-lg border border-line bg-surface px-2 text-[13px]"
      value={v}
      aria-label="Where on the plant"
      data-factory-target
      onChange={(e) => {
        const x = e.target.value;
        onChange(x.startsWith("a:") ? { assetId: x.slice(2) } : x.startsWith("z:") ? { zoneId: x.slice(2) } : undefined);
      }}
    >
      <option value="">Not on the plant</option>
      {factory.zones.map((z) => (
        <optgroup key={z.id} label={z.name}>
          <option value={`z:${z.id}`}>{z.name} (whole zone)</option>
          {factory.assets
            .filter((a) => a.zoneId === z.id)
            .sort((a, b) => a.label.localeCompare(b.label))
            .map((a) => (
              <option key={a.id} value={`a:${a.id}`}>
                {a.label}
              </option>
            ))}
        </optgroup>
      ))}
    </select>
  );
}
