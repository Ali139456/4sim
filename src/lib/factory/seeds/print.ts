// Seed factory `fac-print`: Lumo Print Oy, a small printing company, for the short Safety scenario
// `sc-print-walk` (virtual factory spec §9.5, the proposal's own example). Observations are neutral
// facts; what is wrong is only in the hotspot explanations, shown after the hunt.

import type { Factory } from "../types";

const at = "2026-12-08T00:00:00.000Z";

export const printFactory: Factory = {
  id: "fac-print",
  version: 1,
  name: "Lumo Print press hall",
  template: "printing",
  grid: { w: 28, h: 18 },
  zones: [
    { id: "zp-press", name: "Press hall", rect: { x: 0, y: 0, w: 16, h: 9 }, props: { noiseDbA: 84 }, description: "Two sheet-fed offset presses, a solvent cabinet and the waste bins." },
    { id: "zp-rolls", name: "Paper-roll store", rect: { x: 16, y: 0, w: 12, h: 9 }, description: "Paper rolls stacked on their sides, waiting for the presses." },
    { id: "zp-guillotine", name: "Guillotine room", rect: { x: 0, y: 9, w: 9, h: 6 }, props: { noiseDbA: 80 }, description: "The guillotine cuts printed sheets to size." },
    { id: "zp-dispatch", name: "Dispatch", rect: { x: 9, y: 9, w: 19, h: 6 }, description: "Packing tables, a pallet rack and the forklift that moves rolls and pallets." },
    { id: "zp-exits", name: "Corridor and exits", rect: { x: 0, y: 15, w: 28, h: 3 }, description: "The corridor along the hall with two emergency exits." },
  ],
  assets: [
    { id: "ap-press1", type: "printing_press", label: "Press 1", zoneId: "zp-press", x: 1, y: 1.5, state: { running: true, guard: "open", tied: true }, observation: "Press 1 is running the catalogue job. The infeed guard is up, fixed to the frame with a cable tie.", docIds: ["kb-pw-checks"] },
    { id: "ap-press2", type: "printing_press", label: "Press 2", zoneId: "zp-press", x: 1, y: 5.5, state: { running: true, guard: "closed", tied: false }, observation: "Press 2 is running. The infeed guard is down." },
    { id: "ap-cabinet", type: "generic_box", label: "Solvent cabinet", zoneId: "zp-press", x: 9, y: 0.5, size: { w: 1.2, h: 0.6 }, state: {}, observation: "A yellow cabinet for washing solvents. The door is closed." },
    { id: "ap-bin", type: "bin", label: "Waste bin", zoneId: "zp-press", x: 10.8, y: 1.5, state: { lid: "open", contents: "rags" }, observation: "An open bin next to the presses, filled with used cleaning rags." },
    { id: "ap-pallets", type: "pallet", label: "Pallets of printed sheets", zoneId: "zp-press", x: 13, y: 7, state: { load: "paper" }, observation: "Two pallets of printed sheets wait for the guillotine." },
    { id: "ap-ext", type: "extinguisher", label: "Fire extinguisher", zoneId: "zp-press", x: 14.6, y: 7.6, state: { tag: "valid" }, observation: "A fire extinguisher on the wall. Inspection tag: valid. Pallets stand in front of it." },
    { id: "ap-rollsA", type: "paper_roll_stack", label: "Paper rolls, stack A", zoneId: "zp-rolls", x: 18, y: 2, state: { high: 4, chocks: false }, observation: "Rolls of 80 g paper stacked {state.high} high on their sides." },
    { id: "ap-rollsB", type: "paper_roll_stack", label: "Paper rolls, stack B", zoneId: "zp-rolls", x: 21.5, y: 2, state: { high: 2, chocks: true }, observation: "Rolls of 115 g paper stacked {state.high} high, with wooden chocks." },
    { id: "ap-guillotine", type: "guillotine", label: "Guillotine", zoneId: "zp-guillotine", x: 2.5, y: 11, state: { running: true, twoHand: "taped" }, observation: "The guillotine is cutting a stack of sheets. One of the two start buttons is held down with tape.", docIds: ["kb-pw-checks"] },
    { id: "ap-firstaid", type: "first_aid", label: "First-aid kit", zoneId: "zp-guillotine", x: 7.8, y: 9.4, state: { complete: true }, observation: "The contents list says all items are present." },
    { id: "ap-forklift", type: "forklift", label: "Forklift", zoneId: "zp-dispatch", x: 13, y: 11, state: { moving: true }, observation: "The forklift crosses dispatch between the roll store and the packing tables. There are no lines on the floor." },
    { id: "ap-rack", type: "pallet_rack", label: "Pallet rack", zoneId: "zp-dispatch", x: 19, y: 9.6, state: { load: "normal" }, observation: "Finished orders on pallets, labelled by customer." },
    { id: "ap-table", type: "workbench", label: "Packing table", zoneId: "zp-dispatch", x: 23, y: 12.5, state: { tools: "tidy" }, observation: "Boxes and strapping for the catalogue delivery due on Friday." },
    { id: "ap-exit1", type: "exit_door", label: "Emergency exit (west)", zoneId: "zp-exits", x: 1, y: 17.6, state: { lit: true }, observation: "The exit sign is lit. The way to the door is clear." },
    { id: "ap-exit2", type: "exit_door", label: "Emergency exit (east)", zoneId: "zp-exits", x: 25, y: 17.6, state: { lit: true }, observation: "The exit sign is lit. The way to the door is clear." },
  ],
  people: [
    {
      agentId: "ag-pw-jari",
      zoneId: "zp-press",
      x: 3.5,
      y: 4,
      ppe: ["ear_plugs", "gloves"],
      activity: "feeding sheets into press 1",
      layers: [{ when: { kind: "assetState", assetId: "ap-press1", key: "tied", op: "==", value: false }, activity: "running press 1 with the guard down" }],
    },
    { agentId: "ag-pw-satu", zoneId: "zp-dispatch", x: 22, y: 14, ppe: ["hi_vis"], activity: "checking the delivery schedule" },
    { agentId: "ag-pw-emil", zoneId: "zp-exits", x: 10, y: 16.5, ppe: ["hi_vis"], activity: "reading the safety checklist" },
  ],
  hotspots: [
    { id: "hp-guard", assetId: "ap-press1", zoneId: "zp-press", area: { x: 2.5, y: 2.5, r: 1.6 }, kind: "hazard", hazardType: "machine_guarding", severity: 5, likelihood: 4, critical: true, explanation: "The infeed guard of press 1 is held open with a cable tie, so the interlock no longer stops the press. Fingers can be drawn into the rollers.", fixedWhen: { kind: "assetState", assetId: "ap-press1", key: "tied", op: "==", value: false } },
    { id: "hp-ext", assetId: "ap-ext", zoneId: "zp-press", area: { x: 14.4, y: 7.6, r: 1.2 }, kind: "hazard", hazardType: "fire", severity: 4, likelihood: 3, critical: true, explanation: "Pallets block the fire extinguisher. In a fire nobody can reach it in time, and paper and solvent burn fast.", fixedWhen: { kind: "assetState", assetId: "ap-pallets", key: "load", op: "==", value: "none" } },
    { id: "hp-rolls", assetId: "ap-rollsA", zoneId: "zp-rolls", area: { x: 18.5, y: 2.7, r: 1.3 }, kind: "hazard", hazardType: "struck_by", severity: 4, likelihood: 3, explanation: "Stack A is four rolls high with no chocks. A bump from the forklift can send a heavy roll rolling into people.", fixedWhen: { kind: "assetState", assetId: "ap-rollsA", key: "chocks", op: "==", value: true } },
    { id: "hp-guillotine", assetId: "ap-guillotine", zoneId: "zp-guillotine", area: { x: 3.6, y: 11.9, r: 1.3 }, kind: "hazard", hazardType: "machine_guarding", severity: 5, likelihood: 3, explanation: "One start button of the guillotine is taped down, so the two-hand control is bypassed: the blade can come down with one hand still under it.", fixedWhen: { kind: "assetState", assetId: "ap-guillotine", key: "twoHand", op: "==", value: "ok" } },
    { id: "hp-aisle", assetId: "ap-forklift", zoneId: "zp-dispatch", area: { x: 14.3, y: 11.6, r: 1.6 }, kind: "hazard", hazardType: "struck_by", severity: 4, likelihood: 3, explanation: "The forklift route through dispatch is not marked, so people on foot and the forklift share the same floor without any separation." },
    { id: "hp-rags", assetId: "ap-bin", zoneId: "zp-press", area: { x: 11.15, y: 1.8, r: 1 }, kind: "hazard", hazardType: "fire", severity: 3, likelihood: 3, explanation: "Solvent-soaked rags in an open bin can catch fire by themselves and give off vapour. They belong in a closed metal bin.", fixedWhen: { kind: "assetState", assetId: "ap-bin", key: "lid", op: "==", value: "closed" } },
    { id: "dp-press2", assetId: "ap-press2", zoneId: "zp-press", area: { x: 4, y: 6.5, r: 1.5 }, kind: "distractor", explanation: "The guard of press 2 is down and its interlock works." },
    { id: "dp-exit", assetId: "ap-exit2", zoneId: "zp-exits", area: { x: 25.6, y: 17.7, r: 1 }, kind: "distractor", explanation: "The exit is lit and clear." },
    { id: "dp-firstaid", assetId: "ap-firstaid", zoneId: "zp-guillotine", area: { x: 8, y: 9.5, r: 1 }, kind: "distractor", explanation: "The first-aid kit is complete." },
  ],
  demoRev: 1,
  createdAt: at,
  updatedAt: at,
};
