"use client";

// Side panels of the factory editor (spec §7.2): the asset palette, the list of everything on the
// floor (the keyboard way to select), the inspector for the selection and the Ready checks.

import { useState, type ReactNode } from "react";
import { AlertTriangle, Boxes, CheckCircle2, Crosshair, Factory as FactoryIcon, LayoutGrid, Package, Plus, ShieldCheck, Trash2, User, XCircle, type LucideIcon } from "lucide-react";
import { Button, cn, Input, Select, Textarea } from "@/components/ui";
import { useT } from "@/lib/i18n";
import { registeredAssets } from "@/lib/factory/assets/registry";
import { PPE_NAMES } from "@/lib/factory/assets/person";
import type { AssetCategory } from "@/lib/factory/assets/define";
import { HAZARD_LABEL } from "@/components/factory/PlayFactory";
import {
  GENERIC_WORKER, patchAsset, patchHotspot, patchPerson, patchZone, resizeGrid, type Selection,
} from "@/lib/factory/editor";
import type { ReadyCheck } from "@/lib/factory/ready";
import { HAZARD_TYPES, PPE_ITEMS, type Condition, type Factory, type Hotspot, type Level, type Ppe, type Scale5, type StateValue } from "@/lib/factory/types";
import type { KnowledgeDoc } from "@/lib/types";

type Change = (next: Factory, key?: string) => void;
const lbl = "block text-[13px] font-medium text-ink-2";
const box = "mt-1";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className={lbl}>
      {label}
      <div className={box}>{children}</div>
    </label>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-11 items-center gap-2 text-[14px] text-ink">
      <input type="checkbox" className="h-5 w-5" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

const parseValue = (s: string): StateValue => (s === "true" ? true : s === "false" ? false : s.trim() !== "" && !isNaN(Number(s)) ? Number(s) : s);
const numOr = (s: string) => (s.trim() === "" ? undefined : Number(s));

// ---------------------------------------------------------------------------------------------

/** Asset palette with search and categories. Clicking adds the asset to the current zone. */
/** Small tinted icon tile shown before a panel heading. */
function HeadIcon({ icon: Icon, tone }: { icon: LucideIcon; tone: string }) {
  return (
    <span className={cn("inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg", tone)} aria-hidden>
      <Icon size={14} />
    </span>
  );
}

export function AssetPalette({ onAdd, disabled }: { onAdd: (type: string) => void; disabled?: boolean }) {
  const t = useT();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<AssetCategory | "">("");
  const all = registeredAssets();
  const cats = [...new Set(all.map((a) => a.spec.category))];
  const shown = all.filter(
    (a) => (!cat || a.spec.category === cat) && (!q.trim() || `${t(a.spec.name)} ${a.spec.name} ${a.spec.type}`.toLowerCase().includes(q.trim().toLowerCase())),
  );
  return (
    <section aria-labelledby="palette-h" className="space-y-2" data-asset-palette>
      <h2 id="palette-h" className="flex items-center gap-2 text-[14px] font-semibold text-ink">
        <HeadIcon icon={Boxes} tone="bg-sky-500/12 text-sky-600 dark:text-sky-400" />
          {t("Add an asset")}
      </h2>
      <div className="grid grid-cols-2 gap-2">
        <Input aria-label={t("Search assets")} placeholder={t("Search…")} value={q} onChange={(e) => setQ(e.target.value)} className="h-11" />
        <Select aria-label={t("Asset category")} value={cat} onChange={(e) => setCat(e.target.value as AssetCategory | "")} className="h-11">
          <option value="">{t("All categories")}</option>
          {cats.map((c) => (
            <option key={c} value={c}>
              {t(c)}
            </option>
          ))}
        </Select>
      </div>
      {disabled && <p className="text-[13px] text-muted">{t("Draw a zone first: every asset belongs to a zone.")}</p>}
      <ul className="grid max-h-56 grid-cols-2 gap-1.5 overflow-y-auto pr-1">
        {shown.map((a) => (
          <li key={a.spec.type}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onAdd(a.spec.type)}
              data-palette={a.spec.type}
              className="flex min-h-11 w-full items-center gap-2 rounded-lg border border-line px-2 text-left text-[13px] hover:bg-subtle disabled:opacity-50"
            >
              <span className="h-8 w-8 shrink-0" aria-hidden>
                {a.inspectRender(a.spec.examples[0] ?? {}, { className: "h-8 w-8" })}
              </span>
              <span className="min-w-0 truncate">{t(a.spec.name)}</span>
            </button>
          </li>
        ))}
        {!shown.length && <li className="col-span-2 text-[13px] text-muted">{t("No assets match.")}</li>}
      </ul>
    </section>
  );
}

// ---------------------------------------------------------------------------------------------

/** Everything on the floor as buttons, grouped by zone (keyboard selection, spec §10.1). */
export function ItemList({
  factory: f,
  selection,
  onSelect,
  nameOf,
}: {
  factory: Factory;
  selection?: Selection;
  onSelect: (s: Selection) => void;
  nameOf: (agentId: string) => string;
}) {
  const t = useT();
  const is = (s: Selection) => JSON.stringify(s) === JSON.stringify(selection);
  const item = (s: Selection, text: string, sub?: string) => (
    <li key={JSON.stringify(s)}>
      <button
        type="button"
        aria-pressed={is(s)}
        onClick={() => onSelect(s)}
        data-item={JSON.stringify(s)}
        className={cn("flex min-h-11 w-full items-center gap-2 rounded-lg border px-2.5 text-left text-[13.5px]", is(s) ? "border-brand bg-brand-soft" : "border-transparent hover:bg-subtle")}
      >
        <span className="min-w-0 flex-1 truncate">{text}</span>
        {sub && <span className="shrink-0 text-[12px] text-muted">{sub}</span>}
      </button>
    </li>
  );
  if (!f.zones.length) return <p className="text-[13px] text-muted">{t("Nothing on the floor yet.")}</p>;
  return (
    <nav aria-label={t("Things on the floor")} className="space-y-3" data-item-list>
      {f.zones.map((z) => (
        <div key={z.id}>
          <ul className="space-y-0.5">
            {item({ kind: "zone", id: z.id }, z.name, t("Zone"))}
            <ul className="ml-3 space-y-0.5 border-l border-line pl-2">
              {f.assets.filter((a) => a.zoneId === z.id).map((a) => item({ kind: "asset", id: a.id }, a.label, t("Asset")))}
              {f.people.map((p, i) => (p.zoneId === z.id ? item({ kind: "person", index: i }, nameOf(p.agentId), t("Person")) : null))}
              {f.hotspots
                .filter((h) => h.zoneId === z.id)
                .map((h) => item({ kind: "hotspot", id: h.id }, `${h.id}${h.hazardType ? ` · ${t(HAZARD_LABEL[h.hazardType])}` : ""}`, t(h.kind === "hazard" ? "Hazard" : h.kind === "distractor" ? "Distractor" : "Info point")))}
            </ul>
          </ul>
        </div>
      ))}
    </nav>
  );
}

// ---------------------------------------------------------------------------------------------

export function Inspector({
  factory: f,
  selection,
  onChange,
  agents,
  knowledge,
  onRemove,
  onRotate,
}: {
  factory: Factory;
  selection?: Selection;
  onChange: Change;
  agents: { id: string; name: string }[];
  knowledge: KnowledgeDoc[];
  onRemove: () => void;
  onRotate: () => void;
}) {
  const t = useT();
  const remove = (
    <Button onClick={onRemove} className="h-11 w-full" data-remove>
      <Trash2 size={15} /> {t("Remove")}
    </Button>
  );

  if (!selection) {
    return (
      <section aria-labelledby="insp-h" className="space-y-3" data-inspector="factory">
        <h2 id="insp-h" className="flex items-center gap-2 text-[14px] font-semibold text-ink">
          <HeadIcon icon={FactoryIcon} tone="bg-indigo-500/12 text-indigo-600 dark:text-indigo-400" />
          {t("Factory")}
        </h2>
        <Row label={t("Name")}>
          <Input className="h-11" value={f.name} onChange={(e) => onChange({ ...f, name: e.target.value }, "name")} />
        </Row>
        <div className="grid grid-cols-2 gap-2">
          <Row label={t("Width (m)")}>
            <Input className="h-11" type="number" min={4} max={60} value={f.grid.w} onChange={(e) => onChange(resizeGrid(f, Number(e.target.value) || 4, f.grid.h), "grid-w")} />
          </Row>
          <Row label={t("Depth (m)")}>
            <Input className="h-11" type="number" min={4} max={40} value={f.grid.h} onChange={(e) => onChange(resizeGrid(f, f.grid.w, Number(e.target.value) || 4), "grid-h")} />
          </Row>
        </div>
        <p className="text-[13px] text-muted">{t("Select something on the grid or in the list to edit it.")}</p>
      </section>
    );
  }

  if (selection.kind === "zone") {
    const z = f.zones.find((x) => x.id === selection.id);
    if (!z) return null;
    const set = (p: Parameters<typeof patchZone>[2], key: string) => onChange(patchZone(f, z.id, p), `${key}-${z.id}`);
    const props = z.props ?? {};
    return (
      <section aria-labelledby="insp-h" className="space-y-3" data-inspector="zone">
        <h2 id="insp-h" className="flex items-center gap-2 text-[14px] font-semibold text-ink">
          <HeadIcon icon={LayoutGrid} tone="bg-indigo-500/12 text-indigo-600 dark:text-indigo-400" />
          {t("Zone")} <code className="text-[12px] text-muted">{z.id}</code>
        </h2>
        <Row label={t("Name")}>
          <Input className="h-11" value={z.name} onChange={(e) => set({ name: e.target.value }, "name")} />
        </Row>
        <Row label={t("What you see when you enter (neutral)")}>
          <Textarea rows={3} value={z.description} onChange={(e) => set({ description: e.target.value }, "desc")} />
        </Row>
        <div className="grid grid-cols-2 gap-2">
          <Row label={t("Width (m)")}>
            <Input className="h-11" type="number" min={1} value={z.rect.w} onChange={(e) => set({ rect: { ...z.rect, w: Math.max(1, Math.min(f.grid.w - z.rect.x, Number(e.target.value) || 1)) } }, "w")} />
          </Row>
          <Row label={t("Depth (m)")}>
            <Input className="h-11" type="number" min={1} value={z.rect.h} onChange={(e) => set({ rect: { ...z.rect, h: Math.max(1, Math.min(f.grid.h - z.rect.y, Number(e.target.value) || 1)) } }, "h")} />
          </Row>
          <Row label={t("Noise dB(A)")}>
            <Input className="h-11" type="number" value={props.noiseDbA ?? ""} onChange={(e) => set({ props: { ...props, noiseDbA: numOr(e.target.value) } }, "noise")} />
          </Row>
          <Row label={t("Light (lux)")}>
            <Input className="h-11" type="number" value={props.lux ?? ""} onChange={(e) => set({ props: { ...props, lux: numOr(e.target.value) } }, "lux")} />
          </Row>
          <Row label={t("Temperature °C")}>
            <Input className="h-11" type="number" value={props.tempC ?? ""} onChange={(e) => set({ props: { ...props, tempC: numOr(e.target.value) } }, "temp")} />
          </Row>
          <Row label={t("Floor")}>
            <Select className="h-11" value={props.floor ?? ""} onChange={(e) => set({ props: { ...props, floor: (e.target.value || undefined) as "dry" | "wet" | "oily" | undefined } }, "floor")}>
              <option value="">–</option>
              <option value="dry">{t("Dry")}</option>
              <option value="wet">{t("Wet")}</option>
              <option value="oily">{t("Oily")}</option>
            </Select>
          </Row>
        </div>
        <Check label={t("Restricted (entering is logged)")} checked={!!z.restricted} onChange={(v) => set({ restricted: v || undefined }, "restricted")} />
        {remove}
        <p className="text-[12.5px] text-muted">{t("Removing a zone also removes what is inside it. Undo brings it back.")}</p>
      </section>
    );
  }

  if (selection.kind === "asset") {
    const a = f.assets.find((x) => x.id === selection.id);
    if (!a) return null;
    return <AssetInspector key={a.id} factory={f} id={a.id} onChange={onChange} knowledge={knowledge} remove={remove} onRotate={onRotate} />;
  }

  if (selection.kind === "person") {
    const p = f.people[selection.index];
    if (!p) return null;
    const set = (q: Parameters<typeof patchPerson>[2], key: string) => onChange(patchPerson(f, selection.index, q), `${key}-p${selection.index}`);
    const known = agents.some((x) => x.id === p.agentId) || p.agentId === GENERIC_WORKER;
    return (
      <section aria-labelledby="insp-h" className="space-y-3" data-inspector="person">
        <h2 id="insp-h" className="flex items-center gap-2 text-[14px] font-semibold text-ink">
          <HeadIcon icon={User} tone="bg-teal-500/12 text-teal-600 dark:text-teal-400" />
          {t("Person")}
        </h2>
        <Row label={t("Who")}>
          <Select className="h-11" value={p.agentId} onChange={(e) => set({ agentId: e.target.value }, "who")}>
            <option value={GENERIC_WORKER}>{t("Generic worker")}</option>
            {!known && <option value={p.agentId}>{p.agentId}</option>}
            {agents.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </Select>
        </Row>
        <Row label={t("What they are doing")}>
          <Input className="h-11" value={p.activity ?? ""} placeholder={t("e.g. feeding the planer")} onChange={(e) => set({ activity: e.target.value || undefined }, "activity")} />
        </Row>
        <fieldset>
          <legend className={lbl}>{t("Protective equipment")}</legend>
          <div className="grid grid-cols-2">
            {PPE_ITEMS.map((k) => (
              <Check
                key={k}
                label={t(PPE_NAMES[k])}
                checked={p.ppe.includes(k)}
                onChange={(v) => {
                  let ppe: Ppe[] = v ? [...p.ppe.filter((x) => x !== "none" || k === "none"), k] : p.ppe.filter((x) => x !== k);
                  if (k === "none" && v) ppe = ["none"];
                  set({ ppe: ppe.length ? ppe : ["none"] }, `ppe-${k}`);
                }}
              />
            ))}
          </div>
        </fieldset>
        {remove}
      </section>
    );
  }

  const h = f.hotspots.find((x) => x.id === selection.id);
  if (!h) return null;
  return <HotspotInspector key={h.id} factory={f} hotspot={h} onChange={onChange} remove={remove} />;
}

function AssetInspector({
  factory: f,
  id,
  onChange,
  knowledge,
  remove,
  onRotate,
}: {
  factory: Factory;
  id: string;
  onChange: Change;
  knowledge: KnowledgeDoc[];
  remove: ReactNode;
  onRotate: () => void;
}) {
  const t = useT();
  const a = f.assets.find((x) => x.id === id)!;
  const spec = registeredAssets().find((r) => r.spec.type === a.type)?.spec;
  const set = (p: Parameters<typeof patchAsset>[2], key: string) => onChange(patchAsset(f, a.id, p), `${key}-${a.id}`);
  const setState = (k: string, v: StateValue | undefined, key = `state-${k}`) => {
    const state = { ...a.state };
    if (v === undefined) delete state[k];
    else state[k] = v;
    set({ state }, key);
  };
  const fields = spec?.fields ?? [];
  const extra = Object.keys(a.state).filter((k) => !fields.some((x) => x.key === k));
  const [newKey, setNewKey] = useState("");
  const [newVal, setNewVal] = useState("");
  const zone = f.zones.find((z) => z.id === a.zoneId);
  return (
    <section aria-labelledby="insp-h" className="space-y-3" data-inspector="asset">
      <h2 id="insp-h" className="flex items-center gap-2 text-[14px] font-semibold text-ink">
        <HeadIcon icon={Package} tone="bg-sky-500/12 text-sky-600 dark:text-sky-400" />
          {t(spec?.name ?? "Asset")} <code className="text-[12px] text-muted">{a.id}</code>
      </h2>
      <p className="text-[13px] text-muted">{t("In {zone}", { zone: zone?.name ?? a.zoneId })}</p>
      <Row label={t("Label")}>
        <Input className="h-11" value={a.label} onChange={(e) => set({ label: e.target.value }, "label")} />
      </Row>
      <div className="grid grid-cols-2 gap-2">
        <Button onClick={onRotate} className="h-11" data-rotate>
          {t("Turn 90°")} ({a.rot ?? 0}°)
        </Button>
        <span />
        <Row label={t("Length (m)")}>
          <Input className="h-11" type="number" min={0.5} step={0.5} value={a.size?.w ?? spec?.size.w ?? 1} onChange={(e) => set({ size: { w: Math.max(0.5, Number(e.target.value) || 1), h: a.size?.h ?? spec?.size.h ?? 1 } }, "size-w")} />
        </Row>
        <Row label={t("Width (m)")}>
          <Input className="h-11" type="number" min={0.5} step={0.5} value={a.size?.h ?? spec?.size.h ?? 1} onChange={(e) => set({ size: { w: a.size?.w ?? spec?.size.w ?? 1, h: Math.max(0.5, Number(e.target.value) || 1) } }, "size-h")} />
        </Row>
      </div>
      <fieldset className="space-y-2">
        <legend className={lbl}>{t("State")}</legend>
        {fields.map((fd) => {
          const v = a.state[fd.key];
          if (fd.kind === "bool") return <Check key={fd.key} label={fd.key} checked={v === true} onChange={(x) => setState(fd.key, x)} />;
          if (fd.kind === "enum")
            return (
              <Row key={fd.key} label={fd.key}>
                <Select className="h-11" value={String(v ?? "")} onChange={(e) => setState(fd.key, e.target.value || undefined)}>
                  <option value="">–</option>
                  {fd.options?.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </Select>
              </Row>
            );
          return (
            <Row key={fd.key} label={fd.key}>
              <Input
                className="h-11"
                type={fd.kind === "number" ? "number" : "text"}
                value={v === undefined ? "" : String(v)}
                onChange={(e) => setState(fd.key, fd.kind === "number" ? numOr(e.target.value) : e.target.value || undefined)}
              />
            </Row>
          );
        })}
        {extra.map((k) => (
          <div key={k} className="flex items-end gap-2">
            <Row label={k}>
              <Input className="h-11" value={String(a.state[k])} onChange={(e) => setState(k, parseValue(e.target.value))} />
            </Row>
            <Button className="h-11" aria-label={t("Remove {name}", { name: k })} onClick={() => setState(k, undefined, `rm-${k}`)}>
              <Trash2 size={15} />
            </Button>
          </div>
        ))}
        <div className="flex items-end gap-2">
          <Row label={t("New state name")}>
            <Input className="h-11" value={newKey} onChange={(e) => setNewKey(e.target.value.replace(/\s+/g, "_"))} />
          </Row>
          <Row label={t("Value")}>
            <Input className="h-11" value={newVal} onChange={(e) => setNewVal(e.target.value)} />
          </Row>
          <Button
            className="h-11"
            aria-label={t("Add state value")}
            disabled={!newKey.trim()}
            onClick={() => {
              setState(newKey.trim(), parseValue(newVal), `add-${newKey}`);
              setNewKey("");
              setNewVal("");
            }}
          >
            <Plus size={15} />
          </Button>
        </div>
      </fieldset>
      <Row label={t("Observation (neutral facts; use {state.name} for values)")}>
        <Textarea rows={3} value={a.observation} onChange={(e) => set({ observation: e.target.value }, "obs")} />
      </Row>
      {knowledge.length > 0 && (
        <fieldset>
          <legend className={lbl}>{t("Linked documents")}</legend>
          <div className="max-h-40 overflow-y-auto">
            {knowledge.map((d) => (
              <Check
                key={d.id}
                label={d.title}
                checked={!!a.docIds?.includes(d.id)}
                onChange={(v) => {
                  const ids = v ? [...(a.docIds ?? []), d.id] : (a.docIds ?? []).filter((x) => x !== d.id);
                  set({ docIds: ids.length ? ids : undefined }, `doc-${d.id}`);
                }}
              />
            ))}
          </div>
        </fieldset>
      )}
      {remove}
    </section>
  );
}

function HotspotInspector({ factory: f, hotspot: h, onChange, remove }: { factory: Factory; hotspot: Hotspot; onChange: Change; remove: ReactNode }) {
  const t = useT();
  const set = (p: Partial<Hotspot>, key: string) => onChange(patchHotspot(f, h.id, p), `${key}-${h.id}`);
  const scale = (v: string) => (v ? (Number(v) as Scale5) : undefined);
  const fix = h.fixedWhen?.kind === "assetState" ? h.fixedWhen : undefined;
  const setFix = (p: Partial<Extract<Condition, { kind: "assetState" }>> | null) =>
    set({ fixedWhen: p === null ? undefined : ({ kind: "assetState", assetId: f.assets[0]?.id ?? "", key: "", op: "==", value: "", ...fix, ...p } as Condition) }, "fix");
  const levels = h.levels ?? [1, 2, 3];
  return (
    <section aria-labelledby="insp-h" className="space-y-3" data-inspector="hotspot">
      <h2 id="insp-h" className="flex items-center gap-2 text-[14px] font-semibold text-ink">
        <HeadIcon icon={Crosshair} tone="bg-orange-500/12 text-orange-600 dark:text-orange-400" />
          {t("Hotspot")} <code className="text-[12px] text-muted">{h.id}</code>
      </h2>
      <p className="text-[12.5px] text-muted">{t("Learners never see hotspots during a hunt. They appear in the debrief.")}</p>
      <div className="grid grid-cols-2 gap-2">
        <Row label={t("Kind")}>
          <Select className="h-11" value={h.kind} onChange={(e) => set({ kind: e.target.value as Hotspot["kind"] }, "kind")}>
            <option value="hazard">{t("Hazard")}</option>
            <option value="distractor">{t("Distractor")}</option>
            <option value="info">{t("Info point")}</option>
          </Select>
        </Row>
        <Row label={t("On asset")}>
          <Select className="h-11" value={h.assetId ?? ""} onChange={(e) => set({ assetId: e.target.value || undefined }, "asset")}>
            <option value="">–</option>
            {f.assets
              .filter((a) => a.zoneId === h.zoneId)
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
          </Select>
        </Row>
      </div>
      {h.kind === "hazard" && (
        <>
          <Row label={t("Kind of hazard")}>
            <Select className="h-11" value={h.hazardType ?? ""} onChange={(e) => set({ hazardType: (e.target.value || undefined) as Hotspot["hazardType"] }, "type")}>
              <option value="">{t("Choose…")}</option>
              {HAZARD_TYPES.map((k) => (
                <option key={k} value={k}>
                  {t(HAZARD_LABEL[k])}
                </option>
              ))}
            </Select>
          </Row>
          <div className="grid grid-cols-2 gap-2">
            <Row label={t("Severity (1–5)")}>
              <Select className="h-11" value={h.severity ?? ""} onChange={(e) => set({ severity: scale(e.target.value) }, "sev")}>
                <option value="">–</option>
                {[1, 2, 3, 4, 5].map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </Select>
            </Row>
            <Row label={t("Likelihood (1–5)")}>
              <Select className="h-11" value={h.likelihood ?? ""} onChange={(e) => set({ likelihood: scale(e.target.value) }, "lik")}>
                <option value="">–</option>
                {[1, 2, 3, 4, 5].map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </Select>
            </Row>
          </div>
          <Check label={t("Critical (missing it shows in the debrief and indicators)")} checked={!!h.critical} onChange={(v) => set({ critical: v || undefined }, "crit")} />
          <Check label={t("Missing it caps the score at 45")} checked={!!h.capsScore} onChange={(v) => set({ capsScore: v || undefined }, "caps")} />
        </>
      )}
      <Row label={t("Match radius (m)")}>
        <Input className="h-11" type="number" min={0.3} max={5} step={0.1} value={h.area.r} onChange={(e) => set({ area: { ...h.area, r: Math.max(0.3, Math.min(5, Number(e.target.value) || 1.2)) } }, "r")} />
      </Row>
      <Row label={t("Explanation (shown after the hunt)")}>
        <Textarea rows={3} value={h.explanation} onChange={(e) => set({ explanation: e.target.value }, "expl")} />
      </Row>
      <fieldset>
        <legend className={lbl}>{t("Present at levels")}</legend>
        <div className="flex gap-3">
          {([1, 2, 3] as Level[]).map((l) => (
            <Check
              key={l}
              label={t("Level {n}", { n: l })}
              checked={levels.includes(l)}
              onChange={(v) => {
                const next = (v ? [...levels, l] : levels.filter((x) => x !== l)).sort() as Level[];
                set({ levels: next.length === 3 || !next.length ? undefined : next }, `lv-${l}`);
              }}
            />
          ))}
        </div>
      </fieldset>
      <fieldset className="space-y-2">
        <legend className={lbl}>{t("Fixed when (the hazard is gone)")}</legend>
        {!fix ? (
          <Button className="h-11" onClick={() => setFix({})} disabled={!f.assets.length}>
            <Plus size={15} /> {t("Add a condition")}
          </Button>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Row label={t("Asset")}>
              <Select className="h-11" value={fix.assetId} onChange={(e) => setFix({ assetId: e.target.value })}>
                {f.assets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </Select>
            </Row>
            <Row label={t("State name")}>
              <Input className="h-11" value={fix.key} onChange={(e) => setFix({ key: e.target.value })} />
            </Row>
            <Row label={t("Is")}>
              <Select className="h-11" value={fix.op} onChange={(e) => setFix({ op: e.target.value as "==" | "!=" | "<" | ">" })}>
                <option value="==">=</option>
                <option value="!=">≠</option>
                <option value="<">&lt;</option>
                <option value=">">&gt;</option>
              </Select>
            </Row>
            <Row label={t("Value")}>
              <Input className="h-11" value={String(fix.value)} onChange={(e) => setFix({ value: parseValue(e.target.value) })} />
            </Row>
            <Button className="col-span-2 h-11" onClick={() => setFix(null)}>
              {t("Remove the condition")}
            </Button>
          </div>
        )}
      </fieldset>
      {remove}
    </section>
  );
}

// ---------------------------------------------------------------------------------------------

export function ReadyPanel({ checks, onPick }: { checks: ReadyCheck[]; onPick: (s: Selection) => void }) {
  const t = useT();
  const errors = checks.filter((c) => c.level === "error" && c.problems.length).length;
  const warnings = checks.filter((c) => c.level === "warning" && c.problems.length).length;
  return (
    <section aria-labelledby="ready-h" className="space-y-2" data-ready data-ready-ok={errors === 0 || undefined}>
      <h2 id="ready-h" className="flex items-center gap-2 text-[14px] font-semibold text-ink">
        <HeadIcon icon={ShieldCheck} tone="bg-emerald-500/12 text-emerald-600 dark:text-emerald-400" />
          {t("Ready checks")}
      </h2>
      <p role="status" className={cn("text-[13px]", errors ? "text-danger" : "text-ok")} data-ready-summary>
        {errors
          ? t.n(errors, "{n} problem to fix before publishing", "{n} problems to fix before publishing")
          : warnings
            ? t.n(warnings, "Ready to publish, with {n} warning", "Ready to publish, with {n} warnings")
            : t("Ready to publish")}
      </p>
      <ul className="space-y-1.5">
        {checks.map((c) => {
          const ok = !c.problems.length;
          const Icon = ok ? CheckCircle2 : c.level === "error" ? XCircle : AlertTriangle;
          return (
            <li key={c.key} data-check={c.key} data-check-state={ok ? "ok" : c.level}>
              <div className="flex items-start gap-2 text-[13.5px]">
                <Icon size={16} className={cn("mt-0.5 shrink-0", ok ? "text-ok" : c.level === "error" ? "text-danger" : "text-warn")} aria-hidden />
                <span className="min-w-0">
                  <span className="sr-only">{ok ? t("Passed:") : c.level === "error" ? t("Problem:") : t("Warning:")} </span>
                  {t(c.label)}
                </span>
              </div>
              {!ok && (
                <ul className="mt-1 ml-6 space-y-1">
                  {c.problems.slice(0, 6).map((p, i) => (
                    <li key={i} className="text-[13px] text-ink-2">
                      {p.target ? (
                        <button type="button" className="min-h-8 text-left underline decoration-dotted underline-offset-2 hover:text-ink" onClick={() => onPick(p.target!)}>
                          {t(p.text, p.vars)}
                        </button>
                      ) : (
                        t(p.text, p.vars)
                      )}
                    </li>
                  ))}
                  {c.problems.length > 6 && <li className="text-[12.5px] text-muted">{t("…and {n} more", { n: c.problems.length - 6 })}</li>}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
