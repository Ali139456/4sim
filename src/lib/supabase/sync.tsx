"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useStore } from "../store";
import { supabase, supabaseEnabled } from "./client";

type Kind = "scenario" | "agent" | "knowledge" | "run";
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
      const { data, error } = await db.from("app_records").select("kind,id,data");
      return error ? null : (data as Row[]);
    },
    async save(upsert, remove) {
      if (upsert.length && (await db.from("app_records").upsert(upsert)).error) return false;
      for (const kind of ["scenario", "agent", "knowledge", "run"] as Kind[]) {
        const ids = remove.filter((r) => r.kind === kind).map((r) => r.id);
        if (ids.length && (await db.from("app_records").delete().eq("kind", kind).in("id", ids)).error) return false;
      }
      return true;
    },
  };
};

const viaServer: Transport = {
  async load() {
    const res = await fetch("/api/sync", { cache: "no-store" }).catch(() => null);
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
  ...s.knowledge.map((d) => ({ kind: "knowledge" as const, id: d.id, data: d })),
  ...s.runs.map((d) => ({ kind: "run" as const, id: d.id, data: d })),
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
        const of = (k: Kind) => rows.filter((r) => r.kind === k).map((r) => r.data);
        useStore.getState().hydrateFromRemote({
          scenarios: of("scenario") as StoreState["scenarios"],
          agents: of("agent") as StoreState["agents"],
          knowledge: of("knowledge") as StoreState["knowledge"],
          runs: of("run") as StoreState["runs"],
        });
      }
      saved = useStore.getState();
      ready.current = true;
      setStatus("synced");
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
      ];
      for (const [kind, oldList, newList] of pairs) {
        if (oldList === newList) continue;
        const oldMap = new Map(oldList.map((x) => [x.id, x]));
        const newIds = new Set(newList.map((x) => x.id));
        for (const x of newList) if (oldMap.get(x.id) !== x) upsert.push({ kind, id: x.id, data: x });
        for (const x of oldList) if (!newIds.has(x.id)) remove.push({ kind, id: x.id });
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
