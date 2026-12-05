"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Scenario } from "./types";

/**
 * Undo / redo for the scenario being edited. Rapid edits (typing, dragging)
 * within 800 ms count as one step, and an AI draft is one step.
 */
export function useScenarioHistory(scenario: Scenario | undefined, apply: (s: Scenario) => void) {
  const h = useRef<{ past: Scenario[]; future: Scenario[]; last?: Scenario; applying: boolean; timer?: ReturnType<typeof setTimeout> }>({
    past: [],
    future: [],
    applying: false,
  });
  const [, rerender] = useState(0);

  useEffect(() => {
    const st = h.current;
    if (!scenario) return;
    if (!st.last || st.last.id !== scenario.id) {
      Object.assign(st, { past: [], future: [], last: scenario });
      return;
    }
    if (st.applying) {
      st.applying = false;
      st.last = scenario;
      return;
    }
    if (scenario === st.last) return;
    if (!st.timer) {
      st.past.push(st.last);
      if (st.past.length > 60) st.past.shift();
      st.future = [];
      rerender((n) => n + 1);
    }
    clearTimeout(st.timer);
    st.timer = setTimeout(() => (st.timer = undefined), 800);
    st.last = scenario;
  }, [scenario]);

  const step = useCallback(
    (from: "past" | "future") => {
      const st = h.current;
      const target = st[from].pop();
      if (!target || !st.last) return;
      (from === "past" ? st.future : st.past).push(st.last);
      clearTimeout(st.timer);
      st.timer = undefined;
      st.applying = true;
      apply(target);
      rerender((n) => n + 1);
    },
    [apply],
  );
  const undo = useCallback(() => step("past"), [step]);
  const redo = useCallback(() => step("future"), [step]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "z" && e.key.toLowerCase() !== "y") return;
      e.preventDefault();
      if (e.key.toLowerCase() === "y" || e.shiftKey) redo();
      else undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  return { undo, redo, canUndo: h.current.past.length > 0, canRedo: h.current.future.length > 0 };
}
