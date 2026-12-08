// A short story that sends the learner on a factory walk in the sample machine room. Used by the unit
// and end-to-end tests as an import file (scenario bundle, format 3). Relative imports only, so the
// Playwright tests can load it too.

import type { Agent, Scenario } from "../types";
import { SAMPLE_CAST, sampleFactory } from "./sample";

export const SAMPLE_WALK_ID = "sc-sample-walk";

const AT = "2026-01-01T00:00:00.000Z";

function agent(c: (typeof SAMPLE_CAST)[number], background: string): Agent {
  return {
    id: c.id,
    name: c.name,
    title: c.title,
    color: c.color,
    background,
    traits: ["practical", "friendly"],
    speakingStyle: "Short, plain sentences.",
    rules: [],
    redLines: [],
    knowledgeIds: [],
    createdAt: AT,
    updatedAt: AT,
  };
}

export const SAMPLE_WALK_AGENTS: Agent[] = [
  agent(SAMPLE_CAST[0], "Runs the planer and the saw in the machine room."),
  agent(SAMPLE_CAST[1], "Keeps the machines and the compressor running."),
];

export const sampleWalkScenario: Scenario = {
  id: SAMPLE_WALK_ID,
  title: "Sample factory walk",
  summary: "Walk the sample machine room, then report back.",
  briefing: "You are new on the shift. Have a look around the machine room before the meeting.",
  category: "Safety",
  art: "line",
  minutes: 10,
  level: 1,
  status: "draft",
  kpis: { production: 60, quality: 60, safety: 60, morale: 60 },
  cast: SAMPLE_CAST.map((c) => ({ agentId: c.id, roleInScenario: c.title, goal: "Get the work done safely.", mood: 30, rules: [], hidden: "", knowledgeIds: [] })),
  nodes: [
    { id: "start", type: "start", position: { x: 0, y: 0 }, data: { title: "Start" } },
    { id: "m-intro", type: "message", position: { x: 300, y: 0 }, data: { title: "Morning", text: "The shift has started. The supervisor asks you to walk the machine room first." } },
    {
      id: "f-walk",
      type: "factory",
      position: { x: 600, y: 0 },
      data: { title: "Walk the machine room", text: "Look at the machines and talk to the people working there.", step: "walk", startZone: "z-corridor" },
    },
    { id: "m-after", type: "message", position: { x: 900, y: 0 }, data: { title: "Back at the office", text: "You are back at the office for the meeting." } },
    { id: "end", type: "end", position: { x: 1200, y: 0 }, data: { title: "End", text: "Thank you for the walk.", outcome: "success" } },
  ],
  edges: [
    { id: "e1", source: "start", target: "m-intro" },
    { id: "e2", source: "m-intro", target: "f-walk" },
    { id: "e3", source: "f-walk", target: "m-after" },
    { id: "e4", source: "m-after", target: "end" },
  ],
  factors: [],
  reflection: [],
  factory: { enabled: true, factoryId: sampleFactory.id, factoryVersion: sampleFactory.version },
  createdAt: AT,
  updatedAt: AT,
};

/** The import file: the scenario, its two characters and the pinned sample factory. */
export function sampleWalkBundle() {
  return {
    format: "4sim-scenario",
    formatVersion: 3,
    exportedAt: AT,
    scenario: sampleWalkScenario,
    agents: SAMPLE_WALK_AGENTS,
    knowledge: [],
    factories: [sampleFactory],
  };
}

export const SAMPLE_HUNT_ID = "sc-sample-hunt";

/** A short hazard hunt in the sample machine room (5 hazards, 1 distractor). */
export const sampleHuntScenario: Scenario = {
  ...sampleWalkScenario,
  id: SAMPLE_HUNT_ID,
  title: "Sample hazard hunt",
  summary: "Find the hazards in the sample machine room.",
  nodes: [
    sampleWalkScenario.nodes[0],
    { id: "m-intro", type: "message", position: { x: 300, y: 0 }, data: { title: "Morning", text: "The safety officer asks you to check the machine room for hazards." } },
    {
      id: "f-hunt",
      type: "factory",
      position: { x: 600, y: 0 },
      data: { title: "Find the hazards", text: "Mark every hazard you can find in the machine room.", step: "hunt", zones: ["z-machine"], startZone: "z-machine", passMark: 60 },
    },
    { id: "m-after", type: "message", position: { x: 900, y: 0 }, data: { title: "Report", text: "You hand your findings to the safety officer." } },
    { id: "end", type: "end", position: { x: 1200, y: 0 }, data: { title: "End", text: "Thank you.", outcome: "success" } },
  ],
  edges: [
    { id: "e1", source: "start", target: "m-intro" },
    { id: "e2", source: "m-intro", target: "f-hunt" },
    { id: "e3", source: "f-hunt", target: "m-after" },
    { id: "e4", source: "m-after", target: "end" },
  ],
};

export function sampleHuntBundle() {
  return { ...sampleWalkBundle(), scenario: sampleHuntScenario };
}
