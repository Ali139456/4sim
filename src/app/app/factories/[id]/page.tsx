"use client";

// Factory editor (virtual factory F9, spec §7.2): a top-down grid to draw zones and place assets,
// people and hotspots, an isometric preview, undo/redo, collision warnings and the Ready checks.
// Edits go to the factory's working copy (a draft); "Publish version" freezes a copy scenarios can pin.

import Link from "next/link";
import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, ArrowLeft, Boxes, CheckCircle2, Crosshair, Eye, Grid3x3, LayoutGrid, ListTree, Minus, MousePointer2, Plus, Redo2, Ruler, Square, Undo2, Upload, UserPlus, Wrench } from "lucide-react";
import { FactoryThumb } from "@/components/factory/FactoryThumb";
import { Badge, Button, cn } from "@/components/ui";
import { useT } from "@/lib/i18n";
import { useHydrated, useStore } from "@/lib/store";
import { FactoryViewer } from "@/components/factory/FactoryViewer";
import { GridCanvas, type EditorTool } from "@/components/factory/editor/GridCanvas";
import { AssetPalette, Inspector, ItemList, ReadyPanel } from "@/components/factory/editor/EditorPanels";
import {
  GENERIC_WORKER, addAsset, addHotspot, addPerson, addZone, collisions, commit, freeZoneSpot, history, isGenericWorker,
  moveTo, nudge, redo, removeSelected, rotateAsset, undo, type History, type Selection,
} from "@/lib/factory/editor";
import { assetRenderer } from "@/lib/factory/assets/registry";
import { assetFootprint, zoneCentre } from "@/lib/factory/plant";
import { isReady, readyChecks } from "@/lib/factory/ready";
import { hasUnpublishedChanges, latestVersion } from "@/lib/factory/versions";
import type { Factory, Zone } from "@/lib/factory/types";

export default function FactoryEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const t = useT();
  const hydrated = useHydrated();
  const factory = useStore((s) => s.factories.find((f) => f.id === id));
  if (!hydrated) return <p className="p-6 text-muted">{t("Loading…")}</p>;
  if (!factory)
    return (
      <div className="p-6">
        <p className="text-ink">{t("This factory doesn't exist.")}</p>
        <Link href="/app/factories" className="mt-2 inline-block text-brand underline">
          {t("Back to factories")}
        </Link>
      </div>
    );
  return <Editor key={id} initial={factory} />;
}

const isTyping = (el: EventTarget | null) => {
  const n = el as HTMLElement | null;
  return !!n && (n.tagName === "INPUT" || n.tagName === "TEXTAREA" || n.tagName === "SELECT" || n.isContentEditable);
};

function Editor({ initial }: { initial: Factory }) {
  const t = useT();
  const updateFactory = useStore((s) => s.updateFactory);
  const publishFactory = useStore((s) => s.publishFactory);
  const versions = useStore((s) => s.factoryVersions);
  const stored = useStore((s) => s.factories.find((f) => f.id === initial.id));
  const agentsAll = useStore((s) => s.agents);
  const scenarios = useStore((s) => s.scenarios);
  const knowledge = useStore((s) => s.knowledge);

  const [h, setH] = useState<History<Factory>>(() => history(initial));
  const f = h.present;
  const [tool, setTool] = useState<EditorTool>("select");
  const [selection, setSelection] = useState<Selection | undefined>();
  const [view, setView] = useState<"grid" | "preview">("grid");
  // Pixels per metre: fits the floor to the column's width until the author zooms (null = fit).
  const [zoom, setZoom] = useState<number | null>(null);
  const gridBox = useRef<HTMLDivElement>(null);
  const [boxW, setBoxW] = useState(0);
  useEffect(() => {
    const el = gridBox.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBoxW(el.clientWidth));
    ro.observe(el);
    setBoxW(el.clientWidth);
    return () => ro.disconnect();
  }, [view]);
  const fitCell = boxW ? Math.max(8, Math.min(48, Math.floor((boxW - 4) / f.grid.w))) : 28;
  const cell = zoom ?? fitCell;
  const setCell = (fn: (c: number) => number) => setZoom(fn(cell));
  const [msg, setMsg] = useState<string>("");
  const [previewZone, setPreviewZone] = useState(initial.zones[0]?.id ?? "");
  const [newPerson, setNewPerson] = useState(GENERIC_WORKER);

  // Save every change to the store's working copy (the draft).
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    // The version number belongs to the store (publishing raises it); the editor never changes it.
    updateFactory(f.id, (cur) => ({ ...f, version: cur.version }));
  }, [f, updateFactory]);

  const change = useCallback((next: Factory, key?: string) => setH((x) => commit(x, next, key)), []);

  const agents = useMemo(() => agentsAll.map((a) => ({ id: a.id, name: a.name, title: a.title, color: a.color })), [agentsAll]);
  const nameOf = useCallback(
    (agentId: string) => agents.find((a) => a.id === agentId)?.name ?? (isGenericWorker(agentId) ? t("Worker") : agentId),
    [agents, t],
  );
  const using = useMemo(() => scenarios.filter((s) => s.factory?.factoryId === f.id), [scenarios, f.id]);
  const castIds = useMemo(() => new Set(using.flatMap((s) => s.cast.map((c) => c.agentId))), [using]);
  const checks = useMemo(
    () => readyChecks(f, { agentIds: agents.map((a) => a.id), castIds: castIds.size ? castIds : undefined }),
    [f, agents, castIds],
  );
  const ready = isReady(checks);
  const warnIds = useMemo(() => new Set(collisions(f).flatMap((c) => [c.a])), [f]);
  const unpublished = stored ? hasUnpublishedChanges(stored, versions) : true;
  const latest = latestVersion(versions, f.id);

  /** The zone new things go into: the selection's zone, else the first zone. */
  const hereZone = (): Zone | undefined => {
    const s = selection;
    const zid =
      s?.kind === "zone" ? s.id
      : s?.kind === "asset" ? f.assets.find((a) => a.id === s.id)?.zoneId
      : s?.kind === "person" ? f.people[s.index]?.zoneId
      : s?.kind === "hotspot" ? f.hotspots.find((x) => x.id === s.id)?.zoneId
      : undefined;
    return f.zones.find((z) => z.id === zid) ?? f.zones[0];
  };

  function placeAsset(type: string) {
    const z = hereZone();
    if (!z) return setMsg(t("Draw a zone first: every asset belongs to a zone."));
    const size = assetRenderer(type).spec.size;
    const [cx, cy] = zoneCentre(z);
    const r = addAsset(f, type, cx - size.w / 2, cy - size.h / 2);
    if ("error" in r) return setMsg(t(r.error));
    change(r.factory);
    setSelection({ kind: "asset", id: r.id });
    setMsg(t("Added. Drag it on the grid or move it with the arrow keys."));
  }
  function placeZone(rect?: Zone["rect"]) {
    const spot = rect ?? { ...freeZoneSpot(f, 6, 4), w: Math.min(6, f.grid.w), h: Math.min(4, f.grid.h) };
    const r = addZone(f, spot, t("Zone {n}", { n: f.zones.length + 1 }));
    change(r.factory);
    setSelection({ kind: "zone", id: r.id });
    setTool("select");
    setMsg(t("Zone added. Give it a name in the panel on the right."));
  }
  function placePerson() {
    const z = hereZone();
    if (!z) return setMsg(t("Draw a zone first: every person stands in a zone."));
    const [cx, cy] = zoneCentre(z);
    const r = addPerson(f, newPerson, cx, cy);
    if ("error" in r) return setMsg(t(r.error));
    change(r.factory);
    setSelection({ kind: "person", index: r.index });
  }
  function placeHotspot() {
    const s = selection;
    const asset = s?.kind === "asset" ? f.assets.find((a) => a.id === s.id) : undefined;
    let x: number;
    let y: number;
    if (asset) {
      const fp = assetFootprint(asset);
      [x, y] = [asset.x + fp.w / 2, asset.y + fp.h / 2];
    } else {
      const z = hereZone();
      if (!z) return setMsg(t("Draw a zone first: every hotspot is in a zone."));
      [x, y] = zoneCentre(z);
    }
    const r = addHotspot(f, x, y);
    if ("error" in r) return setMsg(t(r.error));
    change(r.factory);
    setSelection({ kind: "hotspot", id: r.id });
  }
  const remove = () => {
    if (!selection) return;
    change(removeSelected(f, selection));
    setSelection(undefined);
  };
  const rotate = () => selection?.kind === "asset" && change(rotateAsset(f, selection.id));
  const doUndo = () => {
    setH(undo);
    setSelection(undefined);
  };
  const doRedo = () => {
    setH(redo);
    setSelection(undefined);
  };

  function publish() {
    if (!ready) return setMsg(t("Fix the problems in the Ready checks first."));
    const v = publishFactory(f.id);
    setMsg(v === latest ? t("Nothing changed since version {n}.", { n: v }) : t("Version {n} published.", { n: v }));
  }

  // Keyboard: undo/redo, arrows move the selection, R turns, Delete removes, Esc deselects.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (isTyping(e.target)) return;
      if (mod && e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        doUndo();
      } else if (mod && (e.key.toLowerCase() === "y" || (e.key.toLowerCase() === "z" && e.shiftKey))) {
        e.preventDefault();
        doRedo();
      } else if (!mod && selection && view === "grid" && e.key.startsWith("Arrow")) {
        e.preventDefault();
        const step = selection.kind === "zone" || e.shiftKey ? 1 : 0.5;
        const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key] ?? [0, 0];
        change(nudge(f, selection, d[0], d[1]), `nudge-${JSON.stringify(selection)}`);
      } else if (!mod && selection && (e.key === "Delete" || e.key === "Backspace")) {
        e.preventDefault();
        remove();
      } else if (!mod && selection?.kind === "asset" && e.key.toLowerCase() === "r") {
        rotate();
      } else if (e.key === "Escape") setSelection(undefined);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const toolBtn = (value: EditorTool, label: string, Icon: typeof Square) => (
    <button
      type="button"
      aria-pressed={tool === value}
      onClick={() => setTool(value)}
      data-tool-button={value}
      className={cn(
        "flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg px-2 text-[13px] font-medium transition",
        tool === value ? "bg-surface text-brand shadow-sm ring-1 ring-brand/30" : "text-ink-2 hover:text-ink",
      )}
    >
      <Icon size={15} aria-hidden /> {label}
    </button>
  );
  const hazards = f.hotspots.filter((x) => x.kind === "hazard").length;
  const problems = checks.filter((c) => c.level === "error").reduce((n, c) => n + c.problems.length, 0);
  const panel = "flex w-full shrink-0 flex-col gap-5 overflow-y-auto rounded-2xl border border-line bg-surface p-4 shadow-sm";
  const heading = (Icon: typeof Square, tone: string) => (
    <span className={cn("inline-flex h-7 w-7 items-center justify-center rounded-lg", tone)} aria-hidden>
      <Icon size={14} />
    </span>
  );

  return (
    <div className="flex flex-col gap-3 px-4 py-4 lg:h-[calc(100dvh-64px)]" data-factory-editor={f.id}>
      <header className="relative overflow-hidden rounded-2xl border border-line bg-gradient-to-r from-indigo-50 via-white to-sky-50 px-3 py-2.5 shadow-sm dark:from-indigo-950/50 dark:via-zinc-900 dark:to-sky-950/30">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-50 [background-image:radial-gradient(circle_at_1px_1px,rgb(99_102_241/0.18)_1px,transparent_0)] [background-size:20px_20px] [mask-image:linear-gradient(to_left,black,transparent_60%)]"
        />
        <div className="relative flex flex-wrap items-center gap-x-3 gap-y-2">
          <Link
            href="/app/factories"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-white/70 px-3 text-[13.5px] text-ink-2 ring-1 ring-line hover:text-ink dark:bg-zinc-900/60"
          >
            <ArrowLeft size={16} /> {t("Factories")}
          </Link>
          <div aria-hidden className="hidden h-12 w-16 shrink-0 overflow-hidden rounded-xl bg-white/70 ring-1 ring-line sm:block dark:bg-zinc-900/60">
            <FactoryThumb factory={f} className="h-full w-full p-0.5" />
          </div>
          <div className="min-w-0">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <h1 className="min-w-0 truncate text-[19px] font-semibold tracking-tight text-ink">{f.name}</h1>
              <span data-publish-state>
                {unpublished ? (
                  <Badge tone="warn">{latest ? t("Draft changes since version {n}", { n: latest }) : t("Draft, not published yet")}</Badge>
                ) : (
                  <Badge tone="ok">{t("Version {n} published", { n: latest })}</Badge>
                )}
              </span>
            </div>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12.5px] text-muted" data-editor-stats>
              <span className="inline-flex items-center gap-1"><Ruler size={12} aria-hidden /> {t("{w} × {h} m", { w: f.grid.w, h: f.grid.h })}</span>
              <span className="inline-flex items-center gap-1"><LayoutGrid size={12} aria-hidden className="text-indigo-500" /> {t.n(f.zones.length, "{n} zone", "{n} zones")}</span>
              <span className="inline-flex items-center gap-1"><Boxes size={12} aria-hidden className="text-sky-500" /> {t.n(f.assets.length, "{n} asset", "{n} assets")}</span>
              <span className="inline-flex items-center gap-1"><AlertTriangle size={12} aria-hidden className="text-amber-500" /> {t.n(hazards, "{n} hazard", "{n} hazards")}</span>
              <span className={cn("inline-flex items-center gap-1 font-medium", ready ? "text-emerald-600 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400")}>
                {ready ? <CheckCircle2 size={12} aria-hidden /> : <AlertTriangle size={12} aria-hidden />}
                {ready ? t("Ready") : t.n(problems, "{n} problem", "{n} problems")}
              </span>
            </p>
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl bg-white/70 p-0.5 ring-1 ring-line dark:bg-zinc-900/60">
              <button type="button" className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-ink-2 hover:bg-subtle disabled:opacity-40" onClick={doUndo} disabled={!h.past.length} aria-label={t("Undo")} title={t("Undo (Ctrl+Z)")}>
                <Undo2 size={16} />
              </button>
              <button type="button" className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-ink-2 hover:bg-subtle disabled:opacity-40" onClick={doRedo} disabled={!h.future.length} aria-label={t("Redo")} title={t("Redo (Ctrl+Y)")}>
                <Redo2 size={16} />
              </button>
            </div>
            <div role="group" aria-label={t("View")} className="inline-flex rounded-xl bg-white/70 p-0.5 ring-1 ring-line dark:bg-zinc-900/60">
              {(
                [
                  ["grid", t("Grid"), Grid3x3],
                  ["preview", t("Preview"), Eye],
                ] as const
              ).map(([v, label, Icon]) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={view === v}
                  onClick={() => setView(v)}
                  className={cn(
                    "inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium transition",
                    view === v ? "bg-brand text-white shadow-sm shadow-brand/30" : "text-muted hover:text-ink",
                  )}
                >
                  <Icon size={15} aria-hidden /> {label}
                </button>
              ))}
            </div>
            <Button variant="primary" className="h-11 rounded-xl shadow-md shadow-brand/25" onClick={publish} data-publish>
              <Upload size={16} /> {t("Publish version")}
            </Button>
          </div>
        </div>
      </header>
      {msg && (
        <p role="status" className="rounded-xl border border-brand/20 bg-brand-soft/60 px-3.5 py-2 text-[13.5px] text-ink" data-editor-msg>
          {msg}
        </p>
      )}

      <div className="flex min-h-0 flex-1 flex-col gap-3 lg:flex-row">
        <aside className={cn(panel, "lg:w-[280px]")}>
          <section aria-labelledby="tools-h" className="space-y-2">
            <h2 id="tools-h" className="flex items-center gap-2 text-[14px] font-semibold text-ink">
              {heading(Wrench, "bg-indigo-500/12 text-indigo-600 dark:text-indigo-400")}
              {t("Tools")}
            </h2>
            <div className="flex gap-1 rounded-xl bg-subtle p-1">
              {toolBtn("select", t("Select"), MousePointer2)}
              {toolBtn("zone", t("Draw zone"), Square)}
            </div>
            <Button className="h-11 w-full rounded-xl" onClick={() => placeZone()} data-add-zone>
              <Plus size={15} /> {t("Add a zone")}
            </Button>
            <div className="flex gap-1.5">
              <select
                aria-label={t("Person to add")}
                value={newPerson}
                onChange={(e) => setNewPerson(e.target.value)}
                className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface px-2.5 text-[13px]"
              >
                <option value={GENERIC_WORKER}>{t("Generic worker")}</option>
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
              <Button className="h-11 rounded-xl" onClick={placePerson} disabled={!f.zones.length} aria-label={t("Add person")} title={t("Add person")} data-add-person>
                <UserPlus size={16} />
              </Button>
            </div>
            <Button className="h-11 w-full rounded-xl" onClick={placeHotspot} disabled={!f.zones.length} data-add-hotspot>
              <Crosshair size={15} /> {selection?.kind === "asset" ? t("Add a hotspot on this asset") : t("Add a hotspot")}
            </Button>
          </section>
          <AssetPalette onAdd={placeAsset} disabled={!f.zones.length} />
          <section aria-labelledby="items-h" className="space-y-2">
            <h2 id="items-h" className="flex items-center gap-2 text-[14px] font-semibold text-ink">
              {heading(ListTree, "bg-teal-500/12 text-teal-600 dark:text-teal-400")}
              {t("On the floor")}
            </h2>
            <ItemList factory={f} selection={selection} onSelect={setSelection} nameOf={nameOf} />
          </section>
        </aside>

        <main className="relative flex min-h-[360px] min-w-0 flex-1 flex-col gap-3 overflow-hidden rounded-2xl border border-line bg-gradient-to-br from-slate-50 via-white to-indigo-50/40 p-3 shadow-sm dark:from-zinc-900 dark:via-zinc-900 dark:to-indigo-950/30">
          {view === "grid" ? (
            <>
              <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
                <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full bg-white/80 px-3 py-1.5 ring-1 ring-line dark:bg-zinc-900/70">
                  {tool === "zone" ? <Square size={13} aria-hidden className="shrink-0 text-brand" /> : <MousePointer2 size={13} aria-hidden className="shrink-0 text-brand" />}
                  {tool === "zone"
                    ? t("Drag on the grid to draw a zone.")
                    : t("Click to select, drag to move (half-metre steps). Arrow keys move, R turns, Delete removes.")}
                </span>
                <span className="ml-auto inline-flex items-center gap-0.5 rounded-xl bg-white/80 p-0.5 ring-1 ring-line dark:bg-zinc-900/70 [&_button]:border-0 [&_button]:bg-transparent [&_button]:shadow-none">
                  <Button className="h-10 w-10 px-0" aria-label={t("Zoom out")} onClick={() => setCell((c) => Math.max(8, c - 4))}>
                    <Minus size={16} />
                  </Button>
                  <Button className="h-10 w-10 px-0" aria-label={t("Zoom in")} onClick={() => setCell((c) => Math.min(48, c + 4))}>
                    <Plus size={16} />
                  </Button>
                  <Button className={cn("h-10 px-3", zoom === null && "!bg-brand-soft text-brand")} aria-pressed={zoom === null} onClick={() => setZoom(null)}>
                    {t("Fit")}
                  </Button>
                </span>
              </div>
              <div ref={gridBox} className="min-h-0 flex-1 overflow-auto">
                <GridCanvas
                  factory={f}
                  cell={cell}
                  tool={tool}
                  selection={selection}
                  warnIds={warnIds}
                  nameOf={nameOf}
                  onSelect={setSelection}
                  onMove={(s, x, y, drag) => change(moveTo(f, s, x, y), drag)}
                  onZoneDrawn={(rect) => placeZone(rect)}
                />
              </div>
            </>
          ) : f.zones.length ? (
            <FactoryViewer
              factory={f}
              cast={agents}
              zoneId={f.zones.some((z) => z.id === previewZone) ? previewZone : f.zones[0].id}
              onMove={(z) => setPreviewZone(z.id)}
              knowledge={knowledge}
              docAccess={() => "open"}
              className="min-h-0 flex-1"
            />
          ) : (
            <p className="m-auto text-[14px] text-muted">{t("Draw a zone to see the preview.")}</p>
          )}
        </main>

        <aside className={cn(panel, "lg:w-[340px]")}>
          <Inspector factory={f} selection={selection} onChange={change} agents={agents} knowledge={knowledge} onRemove={remove} onRotate={rotate} />
          <ReadyPanel checks={checks} onPick={(s) => { setView("grid"); setSelection(s); }} />
        </aside>
      </div>
    </div>
  );
}
