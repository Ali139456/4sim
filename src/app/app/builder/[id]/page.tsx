"use client";

import Link from "next/link";
import {
  Suspense,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  applyNodeChanges,
  useReactFlow,
  type Connection,
  type EdgeChange,
  type NodeChange,
  type Edge,
} from "@xyflow/react";
import { nanoid } from "nanoid";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Play,
  Redo2,
  Search,
  Sparkles,
  Undo2,
  Wand2,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { useScenarioHistory } from "@/lib/history";
import { useT } from "@/lib/i18n";
import { autoLayout } from "@/lib/engine";
import { analyzeRoutesCached, scenarioIssues } from "@/lib/routeAnalysis";
import {
  isTranslation,
  nativeReview,
  needsNativeReview,
  reviewIssues,
} from "@/lib/translateScenario";
import { ACCURACY_TARGET, testAccuracy } from "@/lib/agentVersions";
import type { Block, BlockType, Scenario } from "@/lib/types";
import { Avatar, Badge, Button, Tabs, cn } from "@/components/ui";
import {
  BLOCK_META,
  nodeTypes,
  phasesOf,
  type BlockNode,
} from "@/components/builder/nodes";
import { Inspector } from "@/components/builder/Inspector";
import { CoBuilderPanel } from "@/components/builder/CoBuilderPanel";
import { CastTab, DetailsTab, ScoringTab } from "@/components/builder/Tabs";
import { ResearchTab } from "@/components/builder/ResearchTab";
import { OutlineTab } from "@/components/builder/OutlineTab";
import { LevelsTab } from "@/components/builder/LevelsTab";
import { useCoEditing } from "@/lib/presence";
import { confirmDialog } from "@/components/Dialogs";
import { searchBlocks } from "@/lib/blockSearch";

type Tab =
  "flow" | "outline" | "cast" | "scoring" | "levels" | "research" | "details";

export default function BuilderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return (
    <Suspense>
      <ReactFlowProvider>
        <Builder id={id} />
      </ReactFlowProvider>
    </Suspense>
  );
}

function Builder({ id }: { id: string }) {
  const scenario = useStore((s) => s.scenarios.find((x) => x.id === id));
  const session = useStore((s) => s.session)!;
  const updateScenario = useStore((s) => s.updateScenario);
  const discardDraft = useStore((s) => s.discardDraft);
  const t = useT();
  const router = useRouter();
  const params = useSearchParams();
  const [tab, setTab] = useState<Tab>("flow");
  const [selected, setSelected] = useState<string | null>(null);
  const [coOpen, setCoOpen] = useState(
    params.get("cobuild") === "1" || (scenario?.nodes.length ?? 0) <= 1,
  );
  const [showIssues, setShowIssues] = useState(false);
  const coEditors = useCoEditing(id, session?.name ?? "Educator", selected);

  // Scenario rules plus the route walk: unreachable endings, near-impossible success (round 5 task 8).
  const issues = useMemo(
    () =>
      scenario
        ? [
            // An unreviewed translation can't be published (round 5 task 13).
            ...reviewIssues(scenario, t),
            ...scenarioIssues(scenario, analyzeRoutesCached(scenario), t),
          ]
        : [],
    [scenario, t],
  );
  const history = useScenarioHistory(
    scenario,
    useCallback(
      (s: Scenario) => updateScenario(s.id, () => s),
      [updateScenario],
    ),
  );
  const errors = issues.filter((i) => i.level === "error");
  const allAgents = useStore((s) => s.agents);

  /**
   * Publish: pin each character to the version it was tested with (PRD A16), and warn when a
   * character is below the Test Bench target or untested (PRD A32).
   */
  async function publish() {
    if (!scenario) return;
    if (errors.length) return setShowIssues(true);
    const cast = scenario.cast
      .map((c) => allAgents.find((a) => a.id === c.agentId))
      .filter((a): a is NonNullable<typeof a> => !!a);
    const weak = cast
      .map((a) => ({ a, acc: testAccuracy(a, a.version ?? 1) }))
      .filter((x) => x.acc.rate == null || x.acc.rate < ACCURACY_TARGET)
      .map(
        (x) =>
          `• ${x.a.name} (v${x.a.version ?? 1}): ${x.acc.rate == null ? "not tested yet" : `${Math.round(x.acc.rate * 100)}% passed`}`,
      );
    const target = Math.round(ACCURACY_TARGET * 100);
    if (
      weak.length &&
      !(await confirmDialog({
        title: "Publish anyway?",
        message: `These characters are below the ${target}% Test Bench target:\n${weak.join("\n")}`,
        tone: "warn",
        confirmLabel: "Publish anyway",
      }))
    )
      return;
    updateScenario(scenario.id, {
      status: "published",
      agentVersions: Object.fromEntries(
        cast.map((a) => [a.id, a.version ?? 1]),
      ),
    });
  }

  if (session.role !== "educator" && session.role !== "admin") {
    return (
      <div className="p-10 text-muted">
        Only educators can edit simulations.
      </div>
    );
  }
  if (!scenario) {
    return (
      <div className="p-10">
        <p className="text-muted">This simulation was not found.</p>
        <Link href="/app/library" className="text-brand">
          Back to the library
        </Link>
      </div>
    );
  }

  const block = scenario.nodes.find((n) => n.id === selected);

  return (
    <div className="flex h-full flex-col">
      <div className="flex min-h-14 shrink-0 flex-wrap items-center gap-2 border-b border-line bg-surface px-3 py-2 sm:gap-3 sm:px-4">
        <Link
          href="/app/library"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-2 hover:bg-subtle"
          aria-label="Back"
        >
          <ArrowLeft size={18} />
        </Link>
        <input
          value={scenario.title}
          onChange={(e) =>
            updateScenario(scenario.id, { title: e.target.value })
          }
          className="min-w-0 max-w-[320px] flex-1 basis-32 rounded-lg bg-transparent px-2 py-1 text-[15px] font-semibold hover:bg-subtle focus:bg-subtle focus:outline-none"
        />
        <Badge
          tone={
            scenario.status === "published" && !scenario.live ? "ok" : "warn"
          }
        >
          {scenario.live
            ? `v${scenario.version ?? 2} draft`
            : scenario.status === "published"
              ? `${t("published")} · v${scenario.version ?? 1}`
              : t("draft")}
        </Badge>
        {scenario.live && (
          <span
            className="hidden text-[12px] text-muted lg:inline"
            title="Learners keep playing the published version until you publish the changes. Runs record the version they played."
          >
            Learners still play v{scenario.live.version ?? 1}
          </span>
        )}
        <div className="flex items-center">
          <button
            onClick={history.undo}
            disabled={!history.canUndo}
            aria-label="Undo"
            title="Undo (Ctrl+Z)"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-2 hover:bg-subtle disabled:opacity-35"
          >
            <Undo2 size={17} />
          </button>
          <button
            onClick={history.redo}
            disabled={!history.canRedo}
            aria-label="Redo"
            title="Redo (Ctrl+Shift+Z)"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-2 hover:bg-subtle disabled:opacity-35"
          >
            <Redo2 size={17} />
          </button>
        </div>

        <div className="order-last w-full overflow-x-auto md:order-none md:mx-auto md:w-auto">
          <Tabs<Tab>
            value={tab}
            onChange={setTab}
            items={[
              { value: "flow", label: t("flow"), count: scenario.nodes.length },
              { value: "outline", label: "Outline" },
              { value: "cast", label: t("cast"), count: scenario.cast.length },
              { value: "scoring", label: t("scoring") },
              {
                value: "levels",
                label: "Levels",
                count: scenario.levels?.length || undefined,
              },
              {
                value: "research",
                label: "Research",
                count: scenario.testItems?.length || undefined,
              },
              { value: "details", label: t("details") },
            ]}
          />
        </div>

        {coEditors.length > 0 && (
          <div
            className="flex items-center gap-1.5"
            aria-label={`Also editing: ${coEditors.map((e) => e.name).join(", ")}`}
          >
            <div className="flex -space-x-2">
              {coEditors.slice(0, 4).map((e) => (
                <span
                  key={e.key}
                  title={`${e.name} is editing${e.block ? ` · on “${scenario.nodes.find((n) => n.id === e.block)?.data.title ?? "a block"}”` : ""}`}
                  className="relative rounded-full ring-2 ring-surface"
                >
                  <Avatar
                    agent={{ name: e.name, color: colorOf(e.name) }}
                    size={28}
                  />
                  <span className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full bg-ok ring-2 ring-surface" />
                </span>
              ))}
            </div>
            <span className="hidden text-[12px] text-muted xl:inline">
              {coEditors.length === 1
                ? `${coEditors[0].name} is editing`
                : `${coEditors.length} others editing`}
            </span>
          </div>
        )}
        <div className="relative">
          <button
            onClick={() => setShowIssues(!showIssues)}
            className={cn(
              "flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium",
              errors.length
                ? "bg-danger-soft text-danger"
                : issues.length
                  ? "bg-warn-soft text-warn"
                  : "bg-ok-soft text-ok",
            )}
          >
            {errors.length ? (
              <AlertCircle size={15} />
            ) : issues.length ? (
              <AlertTriangle size={15} />
            ) : (
              <CheckCircle2 size={15} />
            )}
            {issues.length ? `${issues.length} to check` : "Ready"}
          </button>
          {showIssues && issues.length > 0 && (
            <div className="animate-rise absolute top-11 right-0 z-30 w-[min(360px,calc(100vw-1.5rem))] rounded-2xl border border-line bg-surface p-2 shadow-xl">
              {issues.map((i, k) => (
                <button
                  key={k}
                  onClick={() => {
                    if (i.blockId) {
                      setTab("flow");
                      setSelected(i.blockId);
                    }
                    setShowIssues(false);
                  }}
                  className="flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] hover:bg-subtle"
                >
                  {i.level === "error" ? (
                    <AlertCircle
                      size={14}
                      className="mt-0.5 shrink-0 text-danger"
                    />
                  ) : (
                    <AlertTriangle
                      size={14}
                      className="mt-0.5 shrink-0 text-warn"
                    />
                  )}
                  {i.text}
                </button>
              ))}
            </div>
          )}
        </div>
        <Button
          onClick={() => router.push(`/app/play/${scenario.id}?test=1`)}
          disabled={scenario.nodes.length < 2}
        >
          <Play size={15} /> Test
        </Button>
        {isTranslation(scenario) &&
          (scenario.status === "draft" || scenario.live) && (
            <label
              className={cn(
                "flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-[12.5px] font-medium",
                needsNativeReview(scenario)
                  ? "bg-warn-soft text-warn"
                  : "bg-ok-soft text-ok",
              )}
              title={
                scenario.translationReview?.by
                  ? `${scenario.translationReview.by} · ${scenario.translationReview.at?.slice(0, 10) ?? ""}`
                  : t(
                      "Publishing a translation needs a native speaker's check.",
                    )
              }
            >
              <input
                type="checkbox"
                checked={!needsNativeReview(scenario)}
                onChange={(e) =>
                  updateScenario(scenario.id, {
                    translationReview: nativeReview(
                      e.target.checked,
                      session.name,
                    ),
                  })
                }
              />
              {t("Reviewed by a native speaker")}
            </label>
          )}
        {scenario.live ? (
          <>
            <Button
              onClick={async () =>
                (await confirmDialog({
                  title: "Discard your changes?",
                  message: `The draft is thrown away and the simulation goes back to the published v${scenario.live?.version ?? 1}.`,
                  tone: "danger",
                  confirmLabel: "Discard changes",
                })) && discardDraft(scenario.id)
              }
            >
              Discard changes
            </Button>
            <Button
              variant="primary"
              onClick={publish}
              title={errors.length ? "Fix the errors first" : undefined}
            >
              Publish v{scenario.version ?? 2}
            </Button>
          </>
        ) : scenario.status === "published" ? (
          <Button
            onClick={() => updateScenario(scenario.id, { status: "draft" })}
          >
            Unpublish
          </Button>
        ) : (
          <Button
            variant="primary"
            onClick={publish}
            title={errors.length ? "Fix the errors first" : undefined}
          >
            {t("publish")}
          </Button>
        )}
      </div>

      <div className="relative flex min-h-0 flex-1">
        {tab === "flow" && (
          <>
            {coOpen && (
              <CoBuilderPanel
                scenario={scenario}
                onClose={() => setCoOpen(false)}
              />
            )}
            <Canvas
              scenario={scenario}
              selected={selected}
              onSelect={setSelected}
              issueIds={
                new Set(
                  issues.map((i) => i.blockId).filter(Boolean) as string[],
                )
              }
              coOpen={coOpen}
              openCo={() => setCoOpen(true)}
            />
            {block && (
              <Inspector
                key={block.id}
                scenario={scenario}
                block={block}
                onClose={() => setSelected(null)}
              />
            )}
          </>
        )}
        {tab !== "flow" && (
          <div className="flex-1 overflow-y-auto bg-bg">
            {tab === "outline" && (
              <OutlineTab
                scenario={scenario}
                onOpen={(b) => {
                  setTab("flow");
                  setSelected(b);
                }}
              />
            )}
            {tab === "levels" && <LevelsTab scenario={scenario} />}
            {tab === "cast" && <CastTab scenario={scenario} />}
            {tab === "scoring" && <ScoringTab scenario={scenario} />}
            {tab === "research" && <ResearchTab scenario={scenario} />}
            {tab === "details" && <DetailsTab scenario={scenario} />}
          </div>
        )}
      </div>
    </div>
  );
}

/** A stable colour per person for the presence avatars. */
function colorOf(name: string) {
  const palette = [
    "#2563eb",
    "#0f766e",
    "#b45309",
    "#7c3aed",
    "#be123c",
    "#0891b2",
  ];
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return palette[h % palette.length];
}

const PALETTE: BlockType[] = [
  "scene",
  "message",
  "agent",
  "decision",
  "question",
  "condition",
  "end",
];
const DRAG_TYPE = "application/x-4sim-block";

/** Right of `after`, moved down until it doesn't sit on another block. */
function placeAfter(after: Block, nodes: Block[]): { x: number; y: number } {
  const x = after.position.x + 300;
  let y = after.position.y;
  const taken = (yy: number) =>
    nodes.some(
      (n) =>
        Math.abs(n.position.x - x) < 250 && Math.abs(n.position.y - yy) < 150,
    );
  for (let i = 0; i < 40 && taken(y); i++) y += 170;
  return { x, y };
}

/** A block with one plain exit (not a decision, check or end) that isn't linked yet. */
function freeExit(b: Block, s: Scenario) {
  if (b.type === "decision" || b.type === "condition" || b.type === "end")
    return false;
  return !s.edges.some((e) => e.source === b.id);
}

function Canvas({
  scenario,
  selected,
  onSelect,
  issueIds,
  coOpen,
  openCo,
}: {
  scenario: Scenario;
  selected: string | null;
  onSelect: (id: string | null) => void;
  issueIds: Set<string>;
  coOpen: boolean;
  openCo: () => void;
}) {
  const updateScenario = useStore((s) => s.updateScenario);
  const rf = useReactFlow();
  const prevCount = useRef(scenario.nodes.length);
  const [query, setQuery] = useState("");
  const [hiddenPhases, setHiddenPhases] = useState<Set<string>>(new Set());
  const phases = useMemo(() => phasesOf(scenario), [scenario]);
  const t = useT();
  const agents = useStore((s) => s.agents);
  // Round 5 task 14: search titles and the blocks' text.
  const matches = useMemo(
    () =>
      searchBlocks(scenario, query, {
        nameOf: (id) => agents.find((a) => a.id === id)?.name,
      }),
    [query, scenario, agents],
  );
  const jumpTo = (b: Block) => {
    if (b.data.phase && hiddenPhases.has(b.data.phase.trim()))
      setHiddenPhases(
        (h) => new Set([...h].filter((x) => x !== b.data.phase!.trim())),
      );
    rf.setCenter(b.position.x + 125, b.position.y + 70, {
      zoom: 1,
      duration: 400,
    });
    onSelect(b.id);
    setQuery("");
  };

  // Re-frame the canvas when the Co-Builder replaces the graph.
  useEffect(() => {
    const jump = Math.abs(scenario.nodes.length - prevCount.current) > 2;
    prevCount.current = scenario.nodes.length;
    if (!jump) return;
    const tm = setTimeout(
      () =>
        rf.fitView({ padding: 0.15, minZoom: 0.6, maxZoom: 1, duration: 400 }),
      80,
    );
    return () => clearTimeout(tm);
  }, [scenario.nodes.length, rf]);

  const nodes: BlockNode[] = useMemo(
    () =>
      scenario.nodes.map((b) => ({
        id: b.id,
        type: "block" as const,
        position: b.position,
        data: { block: b, issue: issueIds.has(b.id), scenario },
        selected: b.id === selected,
        deletable: b.type !== "start",
        hidden: !!b.data.phase && hiddenPhases.has(b.data.phase.trim()),
      })),
    [scenario, selected, issueIds, hiddenPhases],
  );

  const edges: Edge[] = useMemo(
    () =>
      scenario.edges.map((e) => {
        const src = scenario.nodes.find((n) => n.id === e.source);
        let label = e.label;
        let stroke: string | undefined;
        if (src?.type === "decision") {
          const o = src.data.options?.find((x) => x.id === e.sourceHandle);
          label =
            label ??
            (o
              ? o.label.length > 22
                ? `${o.label.slice(0, 22)}…`
                : o.label
              : undefined);
          if (o?.safetyCritical) stroke = "#dc2626";
        }
        if (src?.type === "condition") {
          label = e.sourceHandle === "yes" ? "yes" : "no";
          stroke = e.sourceHandle === "yes" ? "#059669" : "#dc2626";
        }
        return {
          id: e.id,
          source: e.source,
          target: e.target,
          sourceHandle: e.sourceHandle ?? undefined,
          label,
          type: "smoothstep",
          style: stroke ? { stroke } : undefined,
          labelBgPadding: [6, 3] as [number, number],
          labelBgBorderRadius: 6,
        };
      }),
    [scenario.edges, scenario.nodes],
  );

  const onNodesChange = useCallback(
    (changes: NodeChange<BlockNode>[]) => {
      const removed = new Set(
        changes.filter((c) => c.type === "remove").map((c) => c.id),
      );
      const moved = changes.filter((c) => c.type === "position" && c.position);
      for (const c of changes)
        if (c.type === "select" && c.selected) onSelect(c.id);
      if (!removed.size && !moved.length) return;
      updateScenario(scenario.id, (s) => {
        const next = applyNodeChanges(
          changes.filter((c) => c.type === "position" || c.type === "remove"),
          s.nodes.map((b) => ({ id: b.id, position: b.position, data: {} })),
        );
        const pos = new Map(next.map((n) => [n.id, n.position]));
        return {
          ...s,
          nodes: s.nodes
            .filter((b) => !removed.has(b.id))
            .map((b) => ({ ...b, position: pos.get(b.id) ?? b.position })),
          edges: s.edges.filter(
            (e) => !removed.has(e.source) && !removed.has(e.target),
          ),
        };
      });
      if (selected && removed.has(selected)) onSelect(null);
    },
    [scenario.id, updateScenario, onSelect, selected],
  );

  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) => {
      const removed = new Set(
        changes.filter((c) => c.type === "remove").map((c) => c.id),
      );
      if (removed.size)
        updateScenario(scenario.id, (s) => ({
          ...s,
          edges: s.edges.filter((e) => !removed.has(e.id)),
        }));
    },
    [scenario.id, updateScenario],
  );

  const onConnect = useCallback(
    (c: Connection) =>
      updateScenario(scenario.id, (s) => ({
        ...s,
        // One link per source handle: replace an existing one.
        edges: [
          ...s.edges.filter(
            (e) =>
              !(
                e.source === c.source &&
                (e.sourceHandle ?? null) === (c.sourceHandle ?? null)
              ),
          ),
          {
            id: `e-${nanoid(6)}`,
            source: c.source,
            target: c.target,
            sourceHandle: c.sourceHandle ?? null,
          },
        ],
      })),
    [scenario.id, updateScenario],
  );

  /**
   * Add a block where it was dropped, or straight after the selected block (linked to it when that
   * block has a free exit), never somewhere off-screen (PRD B31).
   */
  function addBlock(type: BlockType, drop?: { x: number; y: number }) {
    const id = `${type[0]}-${nanoid(5)}`;
    const data: Block["data"] = { title: BLOCK_META[type].label };
    if (type === "decision")
      data.options = [
        { id: `o-${nanoid(5)}`, label: "Option A", effects: {} },
        { id: `o-${nanoid(5)}`, label: "Option B", effects: {} },
      ];
    if (type === "condition")
      Object.assign(data, { kpi: "safety", op: "<", value: 50 });
    if (type === "end") data.outcome = "success";
    if (type === "factory") data.step = "walk";
    if (type === "agent" || type === "question")
      data.agentId = scenario.cast[0]?.agentId;
    const after = drop
      ? undefined
      : scenario.nodes.find((n) => n.id === selected);
    const position = drop
      ? { x: drop.x - 125, y: drop.y - 40 }
      : after
        ? placeAfter(after, scenario.nodes)
        : (() => {
            const c = rf.screenToFlowPosition({
              x: window.innerWidth / 2,
              y: window.innerHeight / 2,
            });
            return { x: c.x - 125, y: c.y - 60 };
          })();
    // Link from the selected block when it has one plain exit that is still free.
    const link =
      after && freeExit(after, scenario)
        ? {
            id: `e-${nanoid(6)}`,
            source: after.id,
            target: id,
            sourceHandle: null,
          }
        : null;
    updateScenario(scenario.id, (s) => ({
      ...s,
      nodes: [...s.nodes, { id, type, position, data }],
      edges: link ? [...s.edges, link] : s.edges,
    }));
    onSelect(id);
    if (!drop)
      setTimeout(
        () =>
          rf.setCenter(position.x + 125, position.y + 60, {
            zoom: rf.getZoom(),
            duration: 300,
          }),
        30,
      );
  }

  const onDragOver = useCallback((e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes(DRAG_TYPE)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  }, []);
  const onDrop = (e: React.DragEvent) => {
    const type = e.dataTransfer.getData(DRAG_TYPE) as BlockType;
    if (!type || !PALETTE.includes(type)) return;
    e.preventDefault();
    addBlock(type, rf.screenToFlowPosition({ x: e.clientX, y: e.clientY }));
  };

  return (
    <div className="dot-grid relative min-w-0 flex-1">
      <ReactFlow<BlockNode, Edge>
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onPaneClick={() => onSelect(null)}
        onDragOver={onDragOver}
        onDrop={onDrop}
        fitView
        fitViewOptions={{ padding: 0.15, minZoom: 0.6, maxZoom: 1 }}
        minZoom={0.2}
        deleteKeyCode={["Delete", "Backspace"]}
        proOptions={{ hideAttribution: true }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={22}
          size={1.2}
          color="#c9ced6"
        />
        <Controls position="bottom-right" showInteractive={false} />
        <MiniMap
          position="bottom-left"
          pannable
          zoomable
          ariaLabel={t("Mini-map of the scenario")}
          nodeColor={(n) => {
            const b = (n.data as BlockNode["data"]).block;
            return (
              phases.find((p) => p.name === b?.data.phase?.trim())?.color ??
              BLOCK_META[b?.type ?? "message"]?.color ??
              "#94a3b8"
            );
          }}
          nodeStrokeWidth={2}
          className="!rounded-xl !border !border-line"
        />
      </ReactFlow>

      <div className="absolute top-20 left-4 z-10 w-64 space-y-2">
        <div className="relative">
          <Search
            size={14}
            className="absolute top-1/2 left-3 -translate-y-1/2 text-muted"
            aria-hidden
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && matches[0]) jumpTo(matches[0].block);
              if (e.key === "Escape") setQuery("");
            }}
            placeholder={t("Find a block ({n})…", {
              n: scenario.nodes.length,
            })}
            aria-label={t("Find a block by its title or text")}
            className="h-9 w-full rounded-xl border border-line bg-surface/95 pr-3 pl-8 text-[13px] shadow-sm backdrop-blur focus:border-brand focus:outline-none"
          />
          {query.trim() && (
            <ul
              className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-line bg-surface shadow-lg"
              role="listbox"
              aria-label={t("Matching blocks")}
            >
              {matches.length === 0 && (
                <li className="px-3 py-2 text-[12.5px] text-muted">
                  {t("No block matches.")}
                </li>
              )}
              {matches.map(({ block: b, snippet }) => (
                <li key={b.id}>
                  <button
                    onClick={() => jumpTo(b)}
                    className="flex w-full items-start gap-2 px-3 py-2 text-left text-[12.5px] hover:bg-subtle"
                    role="option"
                    aria-selected={false}
                  >
                    <span
                      className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                      style={{ background: BLOCK_META[b.type].color }}
                      aria-hidden
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">
                        {b.data.title || BLOCK_META[b.type].label}
                      </span>
                      {snippet && (
                        <span className="block truncate text-[11.5px] text-muted">
                          {snippet}
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 text-[11px] text-muted">
                      {BLOCK_META[b.type].label}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        {phases.length > 0 && (
          <div className="rounded-xl border border-line bg-surface/95 p-2 shadow-sm backdrop-blur">
            <div className="px-1 pb-1 text-[11px] font-medium tracking-wide text-muted uppercase">
              Phases
            </div>
            <ul className="space-y-0.5">
              {phases.map((p) => {
                const off = hiddenPhases.has(p.name);
                return (
                  <li key={p.name} className="flex items-center gap-1">
                    <button
                      onClick={() =>
                        !off &&
                        rf.fitView({
                          nodes: p.ids.map((id) => ({ id })),
                          padding: 0.2,
                          duration: 400,
                          maxZoom: 1,
                        })
                      }
                      className={cn(
                        "flex min-w-0 flex-1 items-center gap-2 rounded-lg px-1.5 py-1 text-left text-[12.5px] hover:bg-subtle",
                        off && "text-muted line-through",
                      )}
                      title="Zoom to this phase"
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ background: p.color }}
                        aria-hidden
                      />
                      <span className="min-w-0 flex-1 truncate">{p.name}</span>
                      <span className="text-[11px] text-muted">
                        {p.ids.length}
                      </span>
                    </button>
                    <button
                      onClick={() =>
                        setHiddenPhases((h) =>
                          off
                            ? new Set([...h].filter((x) => x !== p.name))
                            : new Set([...h, p.name]),
                        )
                      }
                      aria-label={
                        off
                          ? `Show phase ${p.name}`
                          : `Collapse phase ${p.name}`
                      }
                      aria-pressed={off}
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-muted hover:bg-subtle"
                    >
                      {off ? <EyeOff size={13} /> : <Eye size={13} />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      <div className="absolute top-4 left-1/2 z-10 flex max-w-[calc(100%-2rem)] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-2xl border border-line bg-surface/95 p-1.5 shadow-lg backdrop-blur">
        {!coOpen && (
          <button
            onClick={openCo}
            className="flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl bg-ai px-3 text-[13px] font-medium text-white"
          >
            <Sparkles size={15} /> Co-Builder
          </button>
        )}
        {[...PALETTE, ...(scenario.factory?.enabled ? (["factory"] as BlockType[]) : [])].map((type) => {
          const m = BLOCK_META[type];
          return (
            <button
              key={type}
              onClick={() => addBlock(type)}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData(DRAG_TYPE, type);
                e.dataTransfer.effectAllowed = "move";
              }}
              title={`${m.hint} Click to add after the selected block, or drag onto the canvas.`}
              className="flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 text-[13px] text-ink-2 hover:bg-subtle"
            >
              <span
                className="flex h-5 w-5 items-center justify-center rounded-md text-white"
                style={{ background: m.color }}
              >
                <m.icon size={12} />
              </span>
              {m.label}
            </button>
          );
        })}
        <span className="mx-1 h-6 w-px bg-line" />
        <button
          onClick={() => {
            updateScenario(scenario.id, (s) => ({
              ...s,
              nodes: autoLayout(s.nodes, s.edges),
            }));
            setTimeout(() => rf.fitView({ padding: 0.2, duration: 400 }), 50);
          }}
          title="Tidy: lay out the steps in rows, with branches stacked vertically"
          className="flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 text-[13px] text-ink-2 hover:bg-subtle"
        >
          <Wand2 size={15} /> Tidy
        </button>
      </div>
    </div>
  );
}
