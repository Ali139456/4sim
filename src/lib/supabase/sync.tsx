"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useStore } from "../store";
import { supabase, supabaseEnabled } from "./client";
import { serverSyncEnabled } from "./syncConfig";

type Kind =
  | "scenario"
  | "agent"
  | "knowledge"
  | "run"
  | "consent"
  | "access"
  | "class"
  | "factor"
  | "competency"
  | "media"
  | "compliance"
  | "ops";
const CORE: Kind[] = ["scenario", "agent", "knowledge", "run"];
// Added by migrations 0004 and 0005. Until they run, saving these fails quietly and they stay in this browser.
const EXTRA: Kind[] = [
  "consent",
  "access",
  "class",
  "factor",
  "competency",
  "media",
  "compliance",
  "ops",
];
type Row = { kind: Kind; id: string; data: unknown };
type StoreState = ReturnType<typeof useStore.getState>;

/** Where the data lives right now, for the label in the sidebar and settings. */
export type SyncStatus = "checking" | "synced" | "local" | "error";
let status: SyncStatus = supabaseEnabled ? "checking" : "local";
const listeners = new Set<() => void>();
function setStatus(s: SyncStatus) {
  if (s === status) return;
  status = s;
  listeners.forEach((l) => l());
}
export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => status,
    () => status,
  );
}

/** Two ways to reach the shared table: directly (Supabase accounts) or through /api/sync (demo accounts). */
interface Transport {
  load(): Promise<Row[] | null>;
  save(upsert: Row[], remove: { kind: Kind; id: string }[]): Promise<boolean>;
}

const direct = (): Transport => {
  const db = supabase()!;
  return {
    async load() {
      const { data, error } = await db
        .from("app_records")
        .select("kind,id,data");
      return error ? null : (data as Row[]);
    },
    async save(upsert, remove) {
      const core = upsert.filter((r) => CORE.includes(r.kind));
      const extra = upsert.filter((r) => EXTRA.includes(r.kind));
      if (core.length && (await db.from("app_records").upsert(core)).error)
        return false;
      if (extra.length) {
        const { error } = await db.from("app_records").upsert(extra);
        if (error)
          console.warn(
            "[sync] consent/access records not saved (run migration 0004):",
            error.message,
          );
      }
      for (const kind of [...CORE, ...EXTRA]) {
        const ids = remove.filter((r) => r.kind === kind).map((r) => r.id);
        if (!ids.length) continue;
        const { error } = await db
          .from("app_records")
          .delete()
          .eq("kind", kind)
          .in("id", ids);
        if (error && CORE.includes(kind)) return false;
      }
      return true;
    },
  };
};

const viaServer: Transport = {
  async load() {
    const res = await fetch("/api/sync", { cache: "no-store" }).catch(
      () => null,
    );
    if (!res?.ok) return null;
    return ((await res.json()) as { rows: Row[] }).rows;
  },
  async save(upsert, remove) {
    const res = await fetch("/api/sync", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ upsert, remove }),
    }).catch(() => null);
    return Boolean(res?.ok);
  },
};

const rowsOf = (s: StoreState): Row[] => [
  ...s.scenarios.map((d) => ({ kind: "scenario" as const, id: d.id, data: d })),
  ...s.agents.map((d) => ({ kind: "agent" as const, id: d.id, data: d })),
  ...s.knowledge.map((d) => ({
    kind: "knowledge" as const,
    id: d.id,
    data: d,
  })),
  ...s.runs.map((d) => ({ kind: "run" as const, id: d.id, data: d })),
  ...s.consents.map((d) => ({ kind: "consent" as const, id: d.id, data: d })),
  ...s.access.map((d) => ({ kind: "access" as const, id: d.id, data: d })),
  ...s.classes.map((d) => ({ kind: "class" as const, id: d.id, data: d })),
  ...s.factors.map((d) => ({ kind: "factor" as const, id: d.id, data: d })),
  ...s.competencies.map((d) => ({
    kind: "competency" as const,
    id: d.id,
    data: d,
  })),
  ...s.media.map((d) => ({ kind: "media" as const, id: d.id, data: d })),
  ...s.compliance.map((d) => ({
    kind: "compliance" as const,
    id: d.id,
    data: d,
  })),
  ...s.ops.map((d) => ({ kind: "ops" as const, id: d.id, data: d })),
];

/**
 * Keeps the local store and Supabase in step.
 * - On sign-in: loads every record from `app_records` (seeds the table on first use).
 * - On change: saves changed records and deletes removed ones (debounced, never drops an edit).
 * Supabase accounts talk to the database directly; demo accounts go through /api/sync.
 * Without Supabase the data stays in this browser.
 */
export function SupabaseSync() {
  const session = useStore((s) => s.session);
  const ready = useRef(false);

  useEffect(() => {
    if (!supabaseEnabled || !session) return;
    let cancelled = false;
    let transport: Transport | null = null;
    // The state Supabase last confirmed. Diffing against it (not the previous event) means no edit is lost.
    let saved: StoreState = useStore.getState();
    let timer: ReturnType<typeof setTimeout> | null = null;
    let saving = false;

    (async () => {
      setStatus("checking");
      const { data } = await supabase()!.auth.getSession();
      // Demo accounts go through /api/sync; skip it silently when the server has no sync keys.
      if (!data.session && !serverSyncEnabled) {
        setStatus("local");
        return;
      }
      transport = data.session ? direct() : viaServer;
      const rows = await transport.load();
      if (cancelled) return;
      if (!rows) {
        transport = null;
        setStatus("local");
        return;
      }
      if (rows.length === 0) {
        await transport.save(rowsOf(useStore.getState()), []);
      } else {
        const of = (k: Kind) =>
          rows.filter((r) => r.kind === k).map((r) => r.data);
        useStore.getState().hydrateFromRemote({
          scenarios: of("scenario") as StoreState["scenarios"],
          agents: of("agent") as StoreState["agents"],
          knowledge: of("knowledge") as StoreState["knowledge"],
          runs: of("run") as StoreState["runs"],
          // Keep local consent/access records if the database has none yet (migration 0004 not run).
          consents: rows.some((r) => r.kind === "consent")
            ? (of("consent") as StoreState["consents"])
            : useStore.getState().consents,
          access: rows.some((r) => r.kind === "access")
            ? (of("access") as StoreState["access"])
            : useStore.getState().access,
          classes: rows.some((r) => r.kind === "class")
            ? (of("class") as StoreState["classes"])
            : useStore.getState().classes,
          factors: rows.some((r) => r.kind === "factor")
            ? (of("factor") as StoreState["factors"])
            : useStore.getState().factors,
          competencies: rows.some((r) => r.kind === "competency")
            ? (of("competency") as StoreState["competencies"])
            : useStore.getState().competencies,
          // Added by migration 0006; until it runs they stay in this browser.
          media: rows.some((r) => r.kind === "media")
            ? (of("media") as StoreState["media"])
            : useStore.getState().media,
          compliance: rows.some((r) => r.kind === "compliance")
            ? (of("compliance") as StoreState["compliance"])
            : useStore.getState().compliance,
          // Added by migration 0007.
          ops: rows.some((r) => r.kind === "ops")
            ? (of("ops") as StoreState["ops"])
            : useStore.getState().ops,
        });
      }
      saved = useStore.getState();
      // Shared libraries the database doesn't have yet (older data): upload the starter sets.
      if (rows.length && !rows.some((r) => r.kind === "factor"))
        saved = { ...saved, factors: [] };
      if (rows.length && !rows.some((r) => r.kind === "competency"))
        saved = { ...saved, competencies: [] };
      ready.current = true;
      setStatus("synced");
      if (saved !== useStore.getState()) schedule();
    })();

    async function flush() {
      if (!transport || saving) return;
      const next = useStore.getState();
      const upsert: Row[] = [];
      const remove: { kind: Kind; id: string }[] = [];
      const pairs: [Kind, { id: string }[], { id: string }[]][] = [
        ["scenario", saved.scenarios, next.scenarios],
        ["agent", saved.agents, next.agents],
        ["knowledge", saved.knowledge, next.knowledge],
        ["run", saved.runs, next.runs],
        ["consent", saved.consents, next.consents],
        ["access", saved.access, next.access],
        ["class", saved.classes, next.classes],
        ["factor", saved.factors, next.factors],
        ["competency", saved.competencies, next.competencies],
        ["media", saved.media, next.media],
        ["compliance", saved.compliance, next.compliance],
        ["ops", saved.ops, next.ops],
      ];
      for (const [kind, oldList, newList] of pairs) {
        if (oldList === newList) continue;
        const oldMap = new Map(oldList.map((x) => [x.id, x]));
        const newIds = new Set(newList.map((x) => x.id));
        for (const x of newList)
          if (oldMap.get(x.id) !== x) upsert.push({ kind, id: x.id, data: x });
        for (const x of oldList)
          if (!newIds.has(x.id)) remove.push({ kind, id: x.id });
      }
      if (!upsert.length && !remove.length) return;
      saving = true;
      const ok = await transport.save(upsert, remove);
      saving = false;
      if (ok) {
        saved = next;
        setStatus("synced");
        // Anything edited while saving goes out next.
        if (useStore.getState() !== next) schedule();
      } else {
        setStatus("error");
        schedule(5000);
      }
    }
    function schedule(ms = 600) {
      if (timer) clearTimeout(timer);
      timer = setTimeout(flush, ms);
    }

    const unsub = useStore.subscribe(() => {
      if (ready.current) schedule();
    });

    return () => {
      cancelled = true;
      ready.current = false;
      unsub();
      if (timer) clearTimeout(timer);
    };
  }, [session]);

  return null;
}
