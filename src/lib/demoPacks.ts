// The permanent demo simulations: the four delivered packs (Health, Safety, Quality, Lean), each with
// its five AI characters and its case documents (demo/extra-demo-scenarios.json, exactly as delivered;
// IDs are kept as they are), plus the short factory walk at a printing company (demo/print-walk.json,
// virtual factory §9.5). The Health scenario gets its factory steps from the fac-joinery seed (§9.1).
import type { Agent, KnowledgeDoc, Scenario } from "./types";
import packs from "./demo/extra-demo-scenarios.json";
import printPack from "./demo/print-walk.json";
import { wireJoinery } from "./factory/seeds/joinery";

export interface DemoPack {
  scenario: Scenario;
  agents: Agent[];
  knowledge: KnowledgeDoc[];
}

/**
 * Marks the shipped copy. A stored copy of a demo ID without this mark is an older test copy
 * and is replaced; a copy that has it (even after edits) belongs to the team and is kept.
 * Raise it to push a new version of the demo content (2: round 6, fairer pass marks and safety wiring;
 * 3: virtual factory steps in Health, and the printing company walk).
 */
export const DEMO_REV = 3;

export const DEMO_PACKS: DemoPack[] = [...(packs as unknown as DemoPack[]), printPack as unknown as DemoPack].map(
  (p) => ({
    // Shipped as a fresh published v1.
    scenario: {
      ...(p.scenario.id === "sc-health-joinery" ? wireJoinery(p.scenario) : p.scenario),
      status: "published",
      version: 1,
      demoRev: DEMO_REV,
    },
    agents: p.agents,
    knowledge: p.knowledge,
  }),
);

export const DEMO_SCENARIO_IDS = DEMO_PACKS.map((p) => p.scenario.id);

interface Content {
  scenarios: Scenario[];
  agents: Agent[];
  knowledge: KnowledgeDoc[];
}

/**
 * Bring stored content up to date with the demo packs without touching anything else:
 * a pack whose scenario is missing or is an older copy (no current demo mark) is written in
 * full (scenario, characters, documents); characters and documents of the other packs are
 * only added when missing. Returns the input unchanged when nothing needed doing.
 */
export function mergeDemoPacks<T extends Content>(s: T): T {
  let scenarios = s.scenarios;
  let agents = s.agents;
  let knowledge = s.knowledge;
  const put = <X extends { id: string }>(
    list: X[],
    x: X,
    replace: boolean,
  ): X[] => {
    const i = list.findIndex((y) => y.id === x.id);
    if (i < 0) return [...list, x];
    if (!replace) return list;
    const next = list.slice();
    next[i] = x;
    return next;
  };
  for (const p of DEMO_PACKS) {
    const have = scenarios.find((x) => x.id === p.scenario.id);
    const replace = !have || (have.demoRev ?? 0) < DEMO_REV;
    scenarios = put(scenarios, p.scenario, replace);
    for (const a of p.agents) agents = put(agents, a, replace);
    for (const k of p.knowledge) knowledge = put(knowledge, k, replace);
  }
  if (
    scenarios === s.scenarios &&
    agents === s.agents &&
    knowledge === s.knowledge
  )
    return s;
  return { ...s, scenarios, agents, knowledge };
}
