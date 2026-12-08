// A small sample factory for the plant-view preview page and tests (F3). Not a seed: the real seed
// factories arrive in F10. Neutral texts only; the one hotspot exists so tests can check that hazard
// data never reaches the rendered page.

import type { Factory, FactorySet } from "./types";

export const SAMPLE_CAST = [
  { id: "sample-anna", name: "Anna Virtanen", title: "Machine operator", color: "#0F766E" },
  { id: "sample-mikko", name: "Mikko Laine", title: "Maintenance technician", color: "#7C3AED" },
];

export const sampleFactory: Factory = {
  id: "fac-sample",
  version: 1,
  name: "Sample machine room",
  template: "woodworking",
  grid: { w: 16, h: 11 },
  zones: [
    { id: "z-machine", name: "Machine room", rect: { x: 0, y: 0, w: 10, h: 11 }, props: { noiseDbA: 88 }, description: "A machine room with a planer, a panel saw and a sanding line." },
    { id: "z-corridor", name: "Corridor", rect: { x: 10, y: 0, w: 2, h: 11 }, description: "A corridor with a first-aid kit and the exit." },
    { id: "z-compressor", name: "Compressor room", rect: { x: 12, y: 0, w: 4, h: 5 }, restricted: true, props: { noiseDbA: 84 }, description: "A small room with the air compressor." },
    { id: "z-break", name: "Break room", rect: { x: 12, y: 5, w: 4, h: 6 }, description: "A table, chairs and a coffee machine." },
  ],
  assets: [
    { id: "a-planer", type: "planer", label: "Planer P1", zoneId: "z-machine", x: 1, y: 1.5, state: { running: true, guard: "closed", cutter: "straight", knivesWeeks: 9 }, observation: "The planer is running. The sharpening log's last entry is {state.knivesWeeks} weeks old.", docIds: ["kb-hl-noise", "kb-nh3-spec"] },
    { id: "a-saw", type: "panel_saw", label: "Panel saw S1", zoneId: "z-machine", x: 1, y: 5.5, state: { running: false, guard: "raised", panel: false }, observation: "The saw is stopped. The blade guard is raised above the table." },
    { id: "a-dust", type: "dust_extractor", label: "Dust extraction unit", zoneId: "z-machine", x: 7.5, y: 0.5, state: { running: true, dpKpa: 2.4, alarm: false, filterMonths: 17 }, observation: "The filter pressure gauge reads {state.dpKpa} kPa.", docIds: ["kb-hl-noise"] },
    { id: "a-sander", type: "sanding_line", label: "Sanding line", zoneId: "z-machine", x: 4, y: 8.5, state: { running: true }, observation: "The sanding line is running." },
    { id: "a-bench", type: "workbench", label: "Workbench", zoneId: "z-machine", x: 6.5, y: 4.5, state: { tools: "scattered" }, observation: "Hand tools lie on the bench." },
    { id: "a-pallet", type: "pallet", label: "Pallet of panels", zoneId: "z-machine", x: 6.5, y: 6.5, state: { load: "boxes" }, observation: "A pallet with boxes of panels." },
    { id: "a-ext1", type: "extinguisher", label: "Fire extinguisher", zoneId: "z-machine", x: 9.2, y: 3, state: { tag: "valid" }, observation: "The inspection tag is dated last month." },
    { id: "a-sign1", type: "sign", label: "Hearing protection sign", zoneId: "z-machine", x: 9.3, y: 8, state: { kind: "ear_protection" }, observation: "A blue sign: wear hearing protection." },
    { id: "a-firstaid", type: "first_aid", label: "First aid kit", zoneId: "z-corridor", x: 11.6, y: 2, rot: 90, state: { complete: true }, observation: "The contents list says all items are present." },
    { id: "a-exit", type: "exit_door", label: "Emergency exit", zoneId: "z-corridor", x: 10.4, y: 10.6, state: { lit: true }, observation: "The exit sign is lit." },
    { id: "a-door", type: "door", label: "Compressor room door", zoneId: "z-compressor", x: 12, y: 3, rot: 90, state: { open: true }, observation: "The door stands open." },
    { id: "a-comp", type: "compressor", label: "Air compressor", zoneId: "z-compressor", x: 13, y: 1, state: { running: true }, observation: "The compressor is running." },
    { id: "a-table", type: "break_table", label: "Break table", zoneId: "z-break", x: 13, y: 7, state: {}, observation: "A table with four chairs." },
  ],
  people: [
    {
      agentId: "sample-anna",
      zoneId: "z-machine",
      x: 3,
      y: 3.3,
      ppe: ["glasses"],
      activity: "feeding the planer",
      layers: [
        { when: { kind: "flag", name: "hearing_talk", op: "==", value: 1 }, ppe: ["glasses", "ear_muffs"] },
        { when: { kind: "assetState", assetId: "a-planer", key: "running", op: "==", value: false }, activity: "sharpening the planer knives" },
      ],
    },
    { agentId: "sample-mikko", zoneId: "z-compressor", x: 14.5, y: 3.5, ppe: ["ear_muffs", "gloves"], activity: "checking the compressor" },
  ],
  hotspots: [
    { id: "h-sample-noise", assetId: "a-planer", zoneId: "z-machine", area: { x: 3, y: 2, r: 1.2 }, kind: "hazard", hazardType: "noise", severity: 3, likelihood: 4, explanation: "SAMPLE-EXPLANATION-TEXT: the operator wears no hearing protection next to a running planer." },
    { id: "h-saw-guard", assetId: "a-saw", zoneId: "z-machine", area: { x: 2.75, y: 6.8, r: 1.5 }, kind: "hazard", hazardType: "machine_guarding", severity: 4, likelihood: 3, critical: true, explanation: "The blade guard of the panel saw is left raised, so the blade is exposed at the next start." },
    { id: "h-dust-filter", assetId: "a-dust", zoneId: "z-machine", area: { x: 8.5, y: 1.5, r: 1.2 }, kind: "hazard", hazardType: "dust", severity: 3, likelihood: 3, explanation: "The filter pressure is high and the filter is 17 months old: extraction is weak and dust stays in the air." },
    { id: "h-pallet", assetId: "a-pallet", zoneId: "z-machine", area: { x: 7.1, y: 6.9, r: 1 }, kind: "hazard", hazardType: "manual_handling", severity: 2, likelihood: 3, explanation: "Heavy panel boxes are lifted from a pallet on the floor, with no lifting aid." },
    { id: "h-sander", assetId: "a-sander", zoneId: "z-machine", area: { x: 6.5, y: 9.3, r: 1.5 }, kind: "hazard", hazardType: "dust", severity: 2, likelihood: 2, explanation: "The sanding line has no local extraction hood." },
    { id: "d-extinguisher", assetId: "a-ext1", zoneId: "z-machine", area: { x: 9.5, y: 3.2, r: 1 }, kind: "distractor", explanation: "The extinguisher is in place and was inspected last month." },
  ],
  createdAt: "2026-12-08T00:00:00.000Z",
  updatedAt: "2026-12-08T00:00:00.000Z",
};

/** Story changes an author can try in the preview: a story variable or a `factory.set`. */
export const SAMPLE_STORY: { id: string; label: string; vars?: Record<string, number>; set?: FactorySet[] }[] = [
  { id: "talk", label: "After the talk about hearing protection", vars: { hearing_talk: 1 } },
  { id: "stop", label: "Planer P1 stopped for maintenance", set: [{ assetId: "a-planer", state: { running: false } }] },
];
