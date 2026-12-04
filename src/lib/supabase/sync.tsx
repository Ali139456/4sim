"use client";

import { useEffect, useRef } from "react";
import { useStore } from "../store";
import { supabase, supabaseEnabled } from "./client";

type Kind = "scenario" | "agent" | "knowledge" | "run";

/**
 * Keeps the local store and Supabase in step.
 * - On sign-in: loads every record from `app_records` (seeds the table on first use).
 * - On change: upserts changed records and deletes removed ones (debounced).
 * Without Supabase env vars this component does nothing and data stays in the browser.
 */
export function SupabaseSync() {
  const session = useStore((s) => s.session);
  const ready = useRef(false);

  useEffect(() => {
    if (!supabaseEnabled || !session) return;
    const db = supabase()!;
    let cancelled = false;

    (async () => {
      const { data, error } = await db.from("app_records").select("kind,id,data");
      if (cancelled || error) return;
      if (!data || data.length === 0) {
        await pushAll();
      } else {
        const of = (k: Kind) => data.filter((r) => r.kind === k).map((r) => r.data);
        useStore.getState().hydrateFromRemote({
          scenarios: of("scenario"),
          agents: of("agent"),
          knowledge: of("knowledge"),
          runs: of("run"),
        });
      }
      ready.current = true;
    })();

    let timer: ReturnType<typeof setTimeout> | null = null;
    let prev = useStore.getState();
    const unsub = useStore.subscribe((state) => {
      if (!ready.current) return;
      const before = prev;
      prev = state;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => diffAndPush(before, state), 600);
    });

    async function pushAll() {
      const s = useStore.getState();
      const rows = [
        ...s.scenarios.map((d) => ({ kind: "scenario", id: d.id, data: d })),
        ...s.agents.map((d) => ({ kind: "agent", id: d.id, data: d })),
        ...s.knowledge.map((d) => ({ kind: "knowledge", id: d.id, data: d })),
        ...s.runs.map((d) => ({ kind: "run", id: d.id, data: d })),
      ];
      if (rows.length) await db.from("app_records").upsert(rows);
    }

    async function diffAndPush(a: ReturnType<typeof useStore.getState>, b: ReturnType<typeof useStore.getState>) {
      const pairs: [Kind, { id: string }[], { id: string }[]][] = [
        ["scenario", a.scenarios, b.scenarios],
        ["agent", a.agents, b.agents],
        ["knowledge", a.knowledge, b.knowledge],
        ["run", a.runs, b.runs],
      ];
      for (const [kind, oldList, newList] of pairs) {
        if (oldList === newList) continue;
        const oldMap = new Map(oldList.map((x) => [x.id, x]));
        const changed = newList.filter((x) => oldMap.get(x.id) !== x);
        const removed = oldList.filter((x) => !newList.some((y) => y.id === x.id)).map((x) => x.id);
        if (changed.length) await db.from("app_records").upsert(changed.map((d) => ({ kind, id: d.id, data: d })));
        if (removed.length) await db.from("app_records").delete().eq("kind", kind).in("id", removed);
      }
    }

    return () => {
      cancelled = true;
      ready.current = false;
      unsub();
      if (timer) clearTimeout(timer);
    };
  }, [session]);

  return null;
}
