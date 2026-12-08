"use client";

import { useEffect, useState } from "react";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { nanoid } from "nanoid";
import type {
  AccessEntry,
  Agent,
  ComplianceRecord,
  Competency,
  Consent,
  Factor,
  GradingConfig,
  KnowledgeDoc,
  Lang,
  ManagedUser,
  MediaItem,
  OpsRecord,
  RetentionRules,
  Run,
  Scenario,
  SchoolClass,
  Session,
} from "./types";
import { DEFAULT_GRADING, DEFAULT_RETENTION } from "./types";
import { versioned } from "./agentVersions";
import { applyRetention } from "./retention";
import {
  applyContentFixes as baseFixes,
  seedAgents,
  seedCompetencies,
  seedFactors,
  seedKnowledge,
  seedScenarios,
} from "./seed";
import { migrateScenario } from "./migrations";
import { mergeDemoPacks } from "./demoPacks";
import { applyVersioning, type ImportPlan } from "./scenarioIo";
import { setGradingConfig } from "./engine";
import { setFormatLang } from "./format";
import type { Factory, FactoryVersions } from "./factory/types";
import { publishFactory as publishVersion, pruneVersions, scenariosUsing } from "./factory/versions";
import { mergeSeedFactories, seedFactoryState } from "./factory/seed";

const applyContentFixes = (xs: Scenario[]) =>
  baseFixes(xs).map(migrateScenario);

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
  /** Grade bands and default pass mark (Settings). */
  grading: GradingConfig;
  /** People managed by an admin (T17). Demo/local store; a database can replace it later. */
  users: ManagedUser[];
  /** Organisation media library (PRD M10). */
  media: MediaItem[];
  /** Records of processing, DPIA register, breach log (PRD G09, G10). */
  compliance: ComplianceRecord[];
  /** Retention periods per data type (PRD G07) and when they last ran. */
  retention: RetentionRules;
  retentionRanAt?: string;
  /** Who the controller is, for breach notifications (PRD G10). */
  controllerContact: string;
  /** Site profile, calibration sets, AI evaluations, regression runs, translation samples. */
  ops: OpsRecord[];
  saveOps: (r: OpsRecord) => void;
  deleteOps: (id: string) => void;

  saveMedia: (m: MediaItem) => void;
  deleteMedia: (id: string) => void;
  saveCompliance: (r: ComplianceRecord) => void;
  deleteCompliance: (id: string) => void;
  setRetention: (r: Partial<RetentionRules>) => void;
  setControllerContact: (v: string) => void;
  /** Delete what is past its retention period. Returns what was removed. */
  runRetention: (by: string) => {
    runs: number;
    chats: number;
    traces: number;
    access: number;
  };

  setGrading: (g: Partial<GradingConfig>) => void;
  saveUser: (u: ManagedUser) => void;

  signIn: (s: Session) => void;
  signOut: () => void;
  setLang: (l: Lang) => void;

  createScenario: (partial?: Partial<Scenario>) => Scenario;
  updateScenario: (
    id: string,
    patch: Partial<Scenario> | ((s: Scenario) => Scenario),
  ) => void;
  deleteScenario: (id: string) => void;
  duplicateScenario: (id: string) => Scenario | null;
  /** Throw away the edits to a published scenario and go back to the published version. */
  discardDraft: (id: string) => void;

  /** Virtual factories: working copies (virtual factory §2.4). */
  factories: Factory[];
  /** Frozen published copies: factoryVersions[id][version]. */
  factoryVersions: FactoryVersions;
  createFactory: (partial?: Partial<Factory>) => Factory;
  updateFactory: (id: string, patch: Partial<Factory> | ((f: Factory) => Factory)) => void;
  /** False (nothing deleted) while a published scenario uses the factory. */
  deleteFactory: (id: string) => boolean;
  duplicateFactory: (id: string) => Factory | null;
  /** Freeze the working copy as a new version; returns the version number. */
  publishFactory: (id: string) => number;
  /** Add an imported scenario with its agents, documents and competencies. */
  importScenario: (p: ImportPlan) => Scenario;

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

  createClass: (
    c: Pick<SchoolClass, "name" | "owner"> & Partial<SchoolClass>,
  ) => SchoolClass;
  updateClass: (
    id: string,
    patch: Partial<SchoolClass> | ((c: SchoolClass) => SchoolClass),
  ) => void;
  deleteClass: (id: string) => void;

  saveFactor: (f: Factor) => void;
  deleteFactor: (id: string) => void;
  saveCompetency: (c: Competency) => void;
  deleteCompetency: (id: string) => void;

  /** Replace everything with data loaded from Supabase. */
  hydrateFromRemote: (
    data: Partial<
      Pick<
        State,
        | "scenarios"
        | "agents"
        | "knowledge"
        | "runs"
        | "consents"
        | "access"
        | "classes"
        | "factors"
        | "competencies"
        | "media"
        | "compliance"
        | "ops"
      >
    >,
  ) => void;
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
      ...seedFactoryState(),
      runs: [],
      consents: [],
      classes: [],
      factors: seedFactors,
      competencies: seedCompetencies,
      access: [],
      grading: DEFAULT_GRADING,
      users: [],
      media: [],
      compliance: [],
      retention: DEFAULT_RETENTION,
      controllerContact: "",
      ops: [],
      saveOps: (r) =>
        set({
          ops: get().ops.some((x) => x.id === r.id)
            ? get().ops.map((x) => (x.id === r.id ? r : x))
            : [r, ...get().ops],
        }),
      deleteOps: (id) => set({ ops: get().ops.filter((x) => x.id !== id) }),

      saveMedia: (m) =>
        set({
          media: get().media.some((x) => x.id === m.id)
            ? get().media.map((x) => (x.id === m.id ? m : x))
            : [m, ...get().media],
        }),
      deleteMedia: (id) =>
        set({ media: get().media.filter((x) => x.id !== id) }),
      saveCompliance: (r) =>
        set({
          compliance: get().compliance.some((x) => x.id === r.id)
            ? get().compliance.map((x) => (x.id === r.id ? r : x))
            : [r, ...get().compliance],
        }),
      deleteCompliance: (id) =>
        set({ compliance: get().compliance.filter((x) => x.id !== id) }),
      setRetention: (r) => set({ retention: { ...get().retention, ...r } }),
      setControllerContact: (controllerContact) => set({ controllerContact }),
      runRetention: (by) => {
        const st = get();
        const out = applyRetention(
          { runs: st.runs, access: st.access, consents: st.consents },
          st.retention,
        );
        const removed = {
          runs: st.runs.length - out.runs.length,
          chats: out.chats,
          traces: out.traces,
          access: st.access.length - out.access.length,
        };
        const log: AccessEntry[] =
          removed.runs || removed.chats || removed.traces || removed.access
            ? [
                {
                  id: `ax-${nanoid(10)}`,
                  learner: "",
                  by,
                  role: st.session?.role ?? "admin",
                  action: "retention",
                  detail: `${removed.runs} results, ${removed.chats} chat lines, ${removed.traces} AI traces, ${removed.access} log entries past their retention period`,
                  at: now(),
                },
              ]
            : [];
        set({
          runs: out.runs,
          access: [...log, ...out.access],
          retentionRanAt: now(),
        });
        return removed;
      },

      setGrading: (g) => {
        const grading = { ...get().grading, ...g };
        setGradingConfig(grading);
        set({ grading });
      },
      saveUser: (u) =>
        set({
          users: get().users.some((x) => x.id === u.id)
            ? get().users.map((x) => (x.id === u.id ? u : x))
            : [...get().users, u],
        }),

      signIn: (session) => set({ session }),
      signOut: () => set({ session: null }),
      setLang: (lang) => {
        setFormatLang(lang);
        set({ lang });
      },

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
          nodes: [
            {
              id: "s",
              type: "start",
              position: { x: 0, y: 120 },
              data: { title: "Start" },
            },
          ],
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
            const next =
              typeof patch === "function" ? patch(s) : { ...s, ...patch };
            return {
              ...applyVersioning(
                s,
                next,
                typeof patch === "function" ? null : Object.keys(patch),
              ),
              updatedAt: now(),
            };
          }),
        }),
      deleteScenario: (id) =>
        set({ scenarios: get().scenarios.filter((s) => s.id !== id) }),
      duplicateScenario: (id) => {
        const src = get().scenarios.find((s) => s.id === id);
        if (!src) return null;
        const copy: Scenario = {
          ...structuredClone(src),
          id: `sc-${nanoid(8)}`,
          title: `${src.title} (copy)`,
          status: "draft",
          live: undefined,
          version: 1,
          createdAt: now(),
          updatedAt: now(),
        };
        set({ scenarios: [copy, ...get().scenarios] });
        return copy;
      },

      discardDraft: (id) =>
        set({
          scenarios: get().scenarios.map((s) =>
            s.id === id && s.live
              ? {
                  ...s.live,
                  id: s.id,
                  status: "published",
                  live: undefined,
                  updatedAt: now(),
                }
              : s,
          ),
        }),
      createFactory: (partial) => {
        const f: Factory = {
          id: `fac-${nanoid(8)}`,
          version: 0,
          name: "New factory",
          grid: { w: 30, h: 20 },
          zones: [],
          assets: [],
          people: [],
          hotspots: [],
          ...partial,
          createdAt: now(),
          updatedAt: now(),
        };
        set({ factories: [f, ...get().factories] });
        return f;
      },
      updateFactory: (id, patch) =>
        set({
          factories: get().factories.map((f) =>
            f.id === id ? { ...(typeof patch === "function" ? patch(f) : { ...f, ...patch }), id, updatedAt: now() } : f,
          ),
        }),
      deleteFactory: (id) => {
        if (scenariosUsing(id, get().scenarios).length) return false;
        const { [id]: _gone, ...factoryVersions } = get().factoryVersions;
        void _gone;
        set({ factories: get().factories.filter((f) => f.id !== id), factoryVersions });
        return true;
      },
      duplicateFactory: (id) => {
        const src = get().factories.find((f) => f.id === id);
        if (!src) return null;
        const copy: Factory = {
          ...structuredClone(src),
          id: `fac-${nanoid(8)}`,
          name: `${src.name} (copy)`,
          version: 0,
          demoRev: undefined,
          createdAt: now(),
          updatedAt: now(),
        };
        set({ factories: [copy, ...get().factories] });
        return copy;
      },
      publishFactory: (id) => {
        const f = get().factories.find((x) => x.id === id);
        if (!f) return 0;
        const r = publishVersion(f, get().factoryVersions);
        set({
          factories: get().factories.map((x) => (x.id === id ? r.factory : x)),
          factoryVersions: pruneVersions(r.versions, get().scenarios, get().runs),
        });
        return r.factory.version;
      },

      importScenario: (p) => {
        const fv = { ...get().factoryVersions };
        for (const f of p.factories ?? []) fv[f.id] = { ...(fv[f.id] ?? {}), [f.version]: f };
        const fresh = (p.factories ?? []).filter((f) => !get().factories.some((x) => x.id === f.id));
        set({
          factories: [...fresh, ...get().factories],
          factoryVersions: fv,
          scenarios: [p.scenario, ...get().scenarios],
          agents: [...get().agents, ...p.agents],
          knowledge: [...get().knowledge, ...p.knowledge],
          competencies: [...get().competencies, ...p.competencies],
          media: [...(p.media ?? []), ...get().media],
        });
        return p.scenario;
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
      // Persona changes raise the agent's version and keep the old card (PRD A16).
      updateAgent: (id, patch) =>
        set({
          agents: get().agents.map((a) =>
            a.id === id ? versioned(a, patch, get().session?.name) : a,
          ),
        }),
      deleteAgent: (id) =>
        set({
          agents: get().agents.filter((a) => a.id !== id),
          scenarios: get().scenarios.map((s) => ({
            ...s,
            cast: s.cast.filter((c) => c.agentId !== id),
          })),
        }),

      addDoc: (doc) => {
        const d: KnowledgeDoc = {
          ...doc,
          id: `kb-${nanoid(8)}`,
          createdAt: now(),
        };
        set({ knowledge: [d, ...get().knowledge] });
        return d;
      },
      updateDoc: (id, patch) =>
        set({
          knowledge: get().knowledge.map((d) =>
            d.id === id ? { ...d, ...patch } : d,
          ),
        }),
      deleteDoc: (id) =>
        set({
          knowledge: get().knowledge.filter((d) => d.id !== id),
          agents: get().agents.map((a) => ({
            ...a,
            knowledgeIds: a.knowledgeIds.filter((k) => k !== id),
          })),
        }),

      saveRun: (run) => {
        const exists = get().runs.some((r) => r.id === run.id);
        set({
          runs: exists
            ? get().runs.map((r) => (r.id === run.id ? run : r))
            : [run, ...get().runs],
        });
      },
      updateRun: (id, patch) =>
        set({
          runs: get().runs.map((r) => (r.id === id ? { ...r, ...patch } : r)),
        }),
      deleteRuns: (ids) =>
        set({ runs: get().runs.filter((r) => !ids.includes(r.id)) }),

      setConsent: (c) => {
        const id = `cs-${c.email.toLowerCase()}`;
        const old = get().consents.find((x) => x.id === id);
        const next: Consent = {
          ...c,
          id,
          at: old?.at ?? now(),
          updatedAt: now(),
        };
        set({
          consents: old
            ? get().consents.map((x) => (x.id === id ? next : x))
            : [...get().consents, next],
        });
      },
      logAccess: (e) => {
        const recent = get().access.find(
          (x) =>
            x.by === e.by &&
            x.runId === e.runId &&
            x.action === e.action &&
            x.learner === e.learner &&
            Date.now() - Date.parse(x.at) < 600_000,
        );
        if (recent) return;
        set({
          access: [
            { ...e, id: `ax-${nanoid(10)}`, at: now() },
            ...get().access,
          ].slice(0, 5000),
        });
      },

      createClass: (c) => {
        const cls: SchoolClass = {
          members: [],
          assignments: [],
          ...c,
          id: `cl-${nanoid(8)}`,
          createdAt: now(),
          updatedAt: now(),
        };
        set({ classes: [cls, ...get().classes] });
        return cls;
      },
      updateClass: (id, patch) =>
        set({
          classes: get().classes.map((c) =>
            c.id === id
              ? {
                  ...(typeof patch === "function"
                    ? patch(c)
                    : { ...c, ...patch }),
                  updatedAt: now(),
                }
              : c,
          ),
        }),
      deleteClass: (id) =>
        set({ classes: get().classes.filter((c) => c.id !== id) }),

      saveFactor: (f) =>
        set({
          factors: get().factors.some((x) => x.id === f.id)
            ? get().factors.map((x) => (x.id === f.id ? f : x))
            : [...get().factors, f],
        }),
      deleteFactor: (id) =>
        set({ factors: get().factors.filter((x) => x.id !== id) }),
      saveCompetency: (c) =>
        set({
          competencies: get().competencies.some((x) => x.id === c.id)
            ? get().competencies.map((x) => (x.id === c.id ? c : x))
            : [...get().competencies, c],
        }),
      deleteCompetency: (id) =>
        set({ competencies: get().competencies.filter((x) => x.id !== id) }),

      hydrateFromRemote: (data) =>
        set((s) => {
          const next = {
            ...s,
            ...data,
            ...(data.scenarios
              ? { scenarios: applyContentFixes(data.scenarios) }
              : {}),
          };
          // The shared library always has the demo simulations; the sync then uploads any it added.
          return mergeDemoPacks(next);
        }),
      resetDemo: () =>
        set({
          scenarios: applyContentFixes(seedScenarios),
          agents: seedAgents,
          knowledge: seedKnowledge,
          factors: seedFactors,
          competencies: seedCompetencies,
          ...seedFactoryState(),
          runs: [],
        }),
    }),
    {
      name: "4sim-store-v1",
      storage: createJSONStorage(() => localStorage),
      version: 11,
      onRehydrateStorage: () => (state) => {
        setGradingConfig(state?.grading);
        if (state?.lang) setFormatLang(state.lang);
      },
      migrate: (persisted, from) => {
        let s = { ...(persisted as Partial<State>) };
        if (!s.grading) s.grading = DEFAULT_GRADING;
        if (!s.users) s.users = [];
        if (!s.media) s.media = [];
        if (!s.compliance) s.compliance = [];
        if (!s.ops) s.ops = [];
        if (!s.retention) s.retention = DEFAULT_RETENTION;
        if (s.controllerContact == null) s.controllerContact = "";
        if (s.scenarios) s.scenarios = applyContentFixes(s.scenarios);
        if (!s.factors?.length) s.factors = seedFactors;
        if (!s.competencies?.length) s.competencies = seedCompetencies;
        if (from < 8 && s.scenarios && s.agents && s.knowledge) {
          // v8: built-in content this browser has never seen is added (nothing the user made is
          // touched), and older copies of the four demo simulations are replaced.
          const add = <X extends { id: string }>(list: X[], seed: X[]) => [
            ...list,
            ...seed.filter((x) => !list.some((y) => y.id === x.id)),
          ];
          s = mergeDemoPacks({
            ...s,
            scenarios: add(s.scenarios, applyContentFixes(seedScenarios)),
            agents: add(s.agents, seedAgents),
            knowledge: add(s.knowledge, seedKnowledge),
          });
        }
        if (from < 9 && s.scenarios && s.agents && s.knowledge) {
          // v9: the four demo simulations were rebuilt (fairer pass marks, safety wiring); stored
          // copies of them, with their characters and documents, are replaced by the shipped ones.
          s = mergeDemoPacks(s as State);
        }
        if (from < 10 || !Array.isArray(s.factories) || !s.factoryVersions) {
          // v10: virtual factories. Empty collections plus the shipped seed factories.
          Object.assign(s, mergeSeedFactories({
            factories: Array.isArray(s.factories) ? s.factories : [],
            factoryVersions: s.factoryVersions ?? {},
          }));
        }
        if (from < 11 && s.scenarios && s.agents && s.knowledge) {
          // v11: the seed factories fac-joinery and fac-print, the factory steps in the Health
          // simulation and the new printing-company walk (virtual factory F10).
          Object.assign(s, mergeSeedFactories({ factories: s.factories ?? [], factoryVersions: s.factoryVersions ?? {} }));
          s = mergeDemoPacks(s as State);
        }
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
