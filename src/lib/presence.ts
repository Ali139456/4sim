"use client";

// Co-editing in the builder (PRD B12): who else has this simulation open, and their edits applied
// live. Uses a Supabase Realtime channel when Supabase is set up, and a BroadcastChannel (other
// tabs in this browser) otherwise. Last edit wins per save; the undo history stays per person.

import { useEffect, useRef, useState } from "react";
import { useStore } from "./store";
import { supabase, supabaseEnabled } from "./supabase/client";
import type { Scenario } from "./types";

export interface Editor {
  key: string;
  name: string;
  /** Block the person has selected, if any. */
  block?: string | null;
  at: number;
}

type Msg =
  | { type: "hello" | "here" | "bye"; editor: Editor }
  | { type: "edit"; from: string; scenario: Scenario };

export function useCoEditing(
  scenarioId: string,
  me: string,
  selected: string | null,
): Editor[] {
  const [others, setOthers] = useState<Editor[]>([]);
  const key = useRef(`${me}-${Math.random().toString(36).slice(2, 8)}`);
  const applying = useRef(false);
  const selectedRef = useRef(selected);
  const sendRef = useRef<(m: Msg) => void>(() => {});
  selectedRef.current = selected;

  useEffect(() => {
    const self = (): Editor => ({
      key: key.current,
      name: me,
      block: selectedRef.current,
      at: Date.now(),
    });
    const seen = (e: Editor) =>
      setOthers((xs) =>
        e.key === key.current
          ? xs
          : [...xs.filter((x) => x.key !== e.key), { ...e, at: Date.now() }],
      );
    const receive = (m: Msg) => {
      if (m.type === "edit") {
        if (m.from === key.current) return;
        const local = useStore
          .getState()
          .scenarios.find((s) => s.id === scenarioId);
        if (local && m.scenario.updatedAt <= local.updatedAt) return;
        applying.current = true;
        useStore.setState({
          scenarios: useStore
            .getState()
            .scenarios.map((s) => (s.id === scenarioId ? m.scenario : s)),
        });
        applying.current = false;
        return;
      }
      if (m.type === "bye")
        return setOthers((xs) => xs.filter((x) => x.key !== m.editor.key));
      seen(m.editor);
      if (m.type === "hello") send({ type: "here", editor: self() });
    };

    let send: (m: Msg) => void;
    let close: () => void;
    const db = supabaseEnabled ? supabase() : null;
    if (db) {
      const ch = db.channel(`builder:${scenarioId}`, {
        config: { broadcast: { self: false } },
      });
      ch.on("broadcast", { event: "msg" }, ({ payload }) =>
        receive(payload as Msg),
      );
      ch.subscribe(
        (status) =>
          status === "SUBSCRIBED" && send({ type: "hello", editor: self() }),
      );
      send = (m) =>
        void ch.send({ type: "broadcast", event: "msg", payload: m });
      close = () => {
        send({ type: "bye", editor: self() });
        void db.removeChannel(ch);
      };
    } else if (typeof BroadcastChannel !== "undefined") {
      const bc = new BroadcastChannel(`4sim-builder:${scenarioId}`);
      bc.onmessage = (e) => receive(e.data as Msg);
      send = (m) => bc.postMessage(m);
      send({ type: "hello", editor: self() });
      close = () => {
        send({ type: "bye", editor: self() });
        bc.close();
      };
    } else return;
    sendRef.current = send;

    // Heartbeat and our own edits.
    const beat = setInterval(() => {
      send({ type: "here", editor: self() });
      setOthers((xs) => xs.filter((x) => Date.now() - x.at < 25_000));
    }, 8_000);
    let timer: ReturnType<typeof setTimeout> | null = null;
    let last = useStore.getState().scenarios.find((s) => s.id === scenarioId);
    const unsub = useStore.subscribe((st) => {
      const cur = st.scenarios.find((s) => s.id === scenarioId);
      if (!cur || cur === last) return;
      last = cur;
      if (applying.current) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(
        () => send({ type: "edit", from: key.current, scenario: cur }),
        300,
      );
    });
    return () => {
      clearInterval(beat);
      if (timer) clearTimeout(timer);
      unsub();
      close();
    };
  }, [scenarioId, me]);

  // Tell the others which block we are on.
  useEffect(() => {
    sendRef.current({
      type: "here",
      editor: { key: key.current, name: me, block: selected, at: Date.now() },
    });
  }, [selected, me]);

  return others;
}
