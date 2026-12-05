"use client";

import { useEffect, useState } from "react";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { nanoid } from "nanoid";
import type { AccessEntry, Agent, Competency, Consent, Factor, KnowledgeDoc, Lang, Run, Scenario, SchoolClass, Session } from "./types";
import { applyContentFixes, seedAgents, seedCompetencies, seedFactors, seedKnowledge, seedScenarios } from "./seed";

const now = () => new Date().toISOString();

interface State {
  session: Session | null;
  lang: Lang;
  scenarios: Scenario[];
  agents: Agent[];
  knowledge: KnowledgeDoc[];
  runs: Run[];
  consents: Consent[];
  access: AccessEntry[];
  classes: SchoolClass[];
  factors: Factor[];
  competencies: Competency[];

  signIn: (s: Session) => void;
  signOut: () => void;
  setLang: (l: Lang) => void;

  createScenario: (partial?: Partial<Scenario>) => Scenario;
  updateScenario: (id: string, patch: Partial<Scenario> | ((s: Scenario) => Scenario)) => void;
  deleteScenario: (id: string) => void;
  duplicateScenario: (id: string) => Scenario | null;

  createAgent: (partial?: Partial<Agent>) => Agent;
  updateAgent: (id: string, patch: Partial<Agent>) => void;
  deleteAgent: (id: string) => void;

  addDoc: (doc: Omit<KnowledgeDoc, "id" | "createdAt">) => KnowledgeDoc;
  updateDoc: (id: string, patch: Partial<KnowledgeDoc>) => void;
  deleteDoc: (id: string) => void;

  saveRun: (run: Run) => void;
  updateRun: (id: string, patch: Partial<Run>) => void;
  deleteRuns: (ids: string[]) => void;

  setConsent: (c: Omit<Consent, "id" | "at" | "updatedAt">) => void;
  /** Record that someone handled a learner's data. Repeated views within 10 minutes count once. */
  logAccess: (e: Omit<AccessEntry, "id" | "at">) => void;

  createClass: (c: Pick<SchoolClass, "name" | "owner"> & Partial<SchoolClass>) => SchoolClass;
  updateClass: (id: string, patch: Partial<SchoolClass> | ((c: SchoolClass) => SchoolClass)) => void;
  deleteClass: (id: string) => void;

  saveFactor: (f: Factor) => void;
  deleteFactor: (id: string) => void;
  saveCompetency: (c: Competency) => void;
  deleteCompetency: (id: string) => void;

  /** Replace everything with data loaded from Supabase. */
  hydrateFromRemote: (data: Partial<Pick<State, "scenarios" | "agents" | "knowledge" | "runs" | "consents" | "access" | "classes" | "factors" | "competencies">>) => void;
  resetDemo: () => void;
}

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      session: null,
      lang: "en",
      scenarios: applyContentFixes(seedScenarios),
      agents: seedAgents,
      knowledge: seedKnowledge,
      runs: [],
      consents: [],
      classes: [],
      factors: seedFactors,
      competencies: seedCompetencies,
      access: [],

      signIn: (session) => set({ session }),
      signOut: () => set({ session: null }),
      setLang: (lang) => set({ lang }),

      createScenario: (partial) => {
        const s: Scenario = {
          id: `sc-${nanoid(8)}`,
          title: "Untitled simulation",
          summary: "",
          briefing: "",
          category: "Safety",
          art: "line",
          minutes: 15,
          level: 1,
          status: "draft",
          kpis: { production: 70, quality: 70, safety: 70, morale: 70 },
          cast: [],
          nodes: [{ id: "s", type: "start", position: { x: 0, y: 120 }, data: { title: "Start" } }],
          edges: [],
          factors: [],
          createdAt: now(),
          updatedAt: now(),
          ...partial,
        };
        set({ scenarios: [s, ...get().scenarios] });
        return s;
      },
      updateScenario: (id, patch) =>
        set({
          scenarios: get().scenarios.map((s) => {
            if (s.id !== id) return s;
            const next = typeof patch === "function" ? patch(s) : { ...s, ...patch };
            return { ...next, updatedAt: now() };
          }),
        }),
      deleteScenario: (id) => set({ scenarios: get().scenarios.filter((s) => s.id !== id) }),
      duplicateScenario: (id) => {
        const src = get().scenarios.find((s) => s.id === id);
        if (!src) return null;
        const copy: Scenario = {
          ...structuredClone(src),
          id: `sc-${nanoid(8)}`,
          title: `${src.title} (copy)`,
          status: "draft",
          createdAt: now(),
          updatedAt: now(),
        };
        set({ scenarios: [copy, ...get().scenarios] });
        return copy;
      },

      createAgent: (partial) => {
        const a: Agent = {
          id: `ag-${nanoid(8)}`,
          name: "New character",
          title: "Role",
          color: "#475569",
          background: "",
          traits: [],
          speakingStyle: "",
          rules: [],
          redLines: [],
          knowledgeIds: [],
          createdAt: now(),
          updatedAt: now(),
          ...partial,
        };
        set({ agents: [...get().agents, a] });
        return a;
      },
      updateAgent: (id, patch) =>
        set({ agents: get().agents.map((a) => (a.id === id ? { ...a, ...patch, updatedAt: now() } : a)) }),
      deleteAgent: (id) =>
        set({
          agents: get().agents.filter((a) => a.id !== id),
          scenarios: get().scenarios.map((s) => ({ ...s, cast: s.cast.filter((c) => c.agentId !== id) })),
        }),

      addDoc: (doc) => {
        const d: KnowledgeDoc = { ...doc, id: `kb-${nanoid(8)}`, createdAt: now() };
        set({ knowledge: [d, ...get().knowledge] });
        return d;
      },
      updateDoc: (id, patch) => set({ knowledge: get().knowledge.map((d) => (d.id === id ? { ...d, ...patch } : d)) }),
      deleteDoc: (id) =>
        set({
          knowledge: get().knowledge.filter((d) => d.id !== id),
          agents: get().agents.map((a) => ({ ...a, knowledgeIds: a.knowledgeIds.filter((k) => k !== id) })),
        }),

      saveRun: (run) => {
        const exists = get().runs.some((r) => r.id === run.id);
        set({ runs: exists ? get().runs.map((r) => (r.id === run.id ? run : r)) : [run, ...get().runs] });
      },
      updateRun: (id, patch) => set({ runs: get().runs.map((r) => (r.id === id ? { ...r, ...patch } : r)) }),
      deleteRuns: (ids) => set({ runs: get().runs.filter((r) => !ids.includes(r.id)) }),

      setConsent: (c) => {
        const id = `cs-${c.email.toLowerCase()}`;
        const old = get().consents.find((x) => x.id === id);
        const next: Consent = { ...c, id, at: old?.at ?? now(), updatedAt: now() };
        set({ consents: old ? get().consents.map((x) => (x.id === id ? next : x)) : [...get().consents, next] });
      },
      logAccess: (e) => {
        const recent = get().access.find(
          (x) => x.by === e.by && x.runId === e.runId && x.action === e.action && x.learner === e.learner && Date.now() - Date.parse(x.at) < 600_000,
        );
        if (recent) return;
        set({ access: [{ ...e, id: `ax-${nanoid(10)}`, at: now() }, ...get().access].slice(0, 5000) });
      },

      createClass: (c) => {
        const cls: SchoolClass = { members: [], assignments: [], ...c, id: `cl-${nanoid(8)}`, createdAt: now(), updatedAt: now() };
        set({ classes: [cls, ...get().classes] });
        return cls;
      },
      updateClass: (id, patch) =>
        set({
          classes: get().classes.map((c) => (c.id === id ? { ...(typeof patch === "function" ? patch(c) : { ...c, ...patch }), updatedAt: now() } : c)),
        }),
      deleteClass: (id) => set({ classes: get().classes.filter((c) => c.id !== id) }),

      saveFactor: (f) => set({ factors: get().factors.some((x) => x.id === f.id) ? get().factors.map((x) => (x.id === f.id ? f : x)) : [...get().factors, f] }),
      deleteFactor: (id) => set({ factors: get().factors.filter((x) => x.id !== id) }),
      saveCompetency: (c) =>
        set({ competencies: get().competencies.some((x) => x.id === c.id) ? get().competencies.map((x) => (x.id === c.id ? c : x)) : [...get().competencies, c] }),
      deleteCompetency: (id) => set({ competencies: get().competencies.filter((x) => x.id !== id) }),

      hydrateFromRemote: (data) => set((s) => ({ ...s, ...data, ...(data.scenarios ? { scenarios: applyContentFixes(data.scenarios) } : {}) })),
      resetDemo: () =>
        set({ scenarios: applyContentFixes(seedScenarios), agents: seedAgents, knowledge: seedKnowledge, factors: seedFactors, competencies: seedCompetencies, runs: [] }),
    }),
    {
      name: "4sim-store-v1",
      storage: createJSONStorage(() => localStorage),
      version: 4,
      migrate: (persisted) => {
        const s = { ...(persisted as Partial<State>) };
        if (s.scenarios) s.scenarios = applyContentFixes(s.scenarios);
        if (!s.factors?.length) s.factors = seedFactors;
        if (!s.competencies?.length) s.competencies = seedCompetencies;
        return s as State;
      },
    },
  ),
);

/** Wait for the persisted store to load before rendering data-dependent UI. */
export function useHydrated() {
  const [h, setH] = useState(false);
  useEffect(() => {
    const unsub = useStore.persist.onFinishHydration(() => setH(true));
    if (useStore.persist.hasHydrated()) setH(true);
    return unsub;
  }, []);
  return h;
}
