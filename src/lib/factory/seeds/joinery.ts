// Seed factory `fac-joinery`: the Saarela Joinery machine room of the Health scenario
// `sc-health-joinery` (virtual factory spec §9.1). Facts follow the scenario and its documents
// (kb-hl-survey, kb-hl-noise, kb-hl-policy): planer 92 dB(A), moulder 90, panel saw 86, break room 79
// with the door open, knives 9 weeks since sharpening, vacuum lifter out of order for 3 weeks, dust
// filter 17 months old. Observations are neutral facts; verdicts live only in the hotspot explanations.

import type { Block, DecisionOption, Link, Scenario } from "../../types";
import type { Factory } from "../types";

const at = "2026-12-08T00:00:00.000Z";

export const joineryFactory: Factory = {
  id: "fac-joinery",
  version: 1,
  name: "Saarela Joinery machine room",
  template: "woodworking",
  grid: { w: 30, h: 20 },
  zones: [
    { id: "zj-planer", name: "Planer area", rect: { x: 0, y: 0, w: 10, h: 8 }, props: { noiseDbA: 92, floor: "dry" }, description: "Two planers, P1 and P2, with a stack of pine boards between them. Hard concrete walls." },
    { id: "zj-moulder", name: "Moulder", rect: { x: 10, y: 0, w: 8, h: 8 }, props: { noiseDbA: 90 }, description: "The moulder shapes mouldings and frame parts. The break room door is on the far wall." },
    { id: "zj-break", name: "Break room", rect: { x: 18, y: 0, w: 6, h: 8 }, props: { noiseDbA: 79 }, description: "A table, a coffee machine and a notice board. The door opens onto the moulder." },
    { id: "zj-office", name: "Office corner", rect: { x: 24, y: 0, w: 6, h: 8 }, description: "The production manager's desk with the order schedule." },
    { id: "zj-saw", name: "Panel saw", rect: { x: 0, y: 8, w: 10, h: 7 }, props: { noiseDbA: 86 }, description: "The panel saw, a pallet of birch panels and the vacuum lifter." },
    { id: "zj-sanding", name: "Sanding line", rect: { x: 10, y: 8, w: 10, h: 7 }, description: "The sanding line runs pine and birch parts. The extraction duct goes out through the wall." },
    { id: "zj-yard", name: "Extraction yard", rect: { x: 20, y: 8, w: 10, h: 7 }, description: "Outside the wall: the dust extraction unit and its control panel." },
    { id: "zj-corridor", name: "Corridor", rect: { x: 0, y: 15, w: 30, h: 5 }, description: "The corridor along the machine room, with the first-aid kit and the emergency exit." },
  ],
  assets: [
    { id: "aj-planer", type: "planer", label: "Planer P1", zoneId: "zj-planer", x: 2, y: 2, state: { running: true, guard: "closed", cutter: "straight", knivesWeeks: 9 }, observation: "Planer P1 is feeding pine. Sharpening log for the straight knives: last entry {state.knivesWeeks} weeks ago.", docIds: ["kb-hl-noise"] },
    { id: "aj-planer2", type: "planer", label: "Planer P2", zoneId: "zj-planer", x: 2, y: 5.5, state: { running: false, guard: "closed", cutter: "straight", knivesWeeks: 2 }, observation: "Planer P2 is stopped. Sharpening log: last entry {state.knivesWeeks} weeks ago." },
    { id: "aj-hooks", type: "generic_box", label: "Hearing protector rack", zoneId: "zj-planer", x: 8.5, y: 1, size: { w: 0.8, h: 0.4 }, state: {}, observation: "Ear muffs and foam plugs hang on hooks by the door. Most hooks are full." },
    { id: "aj-moulder", type: "moulder", label: "Moulder", zoneId: "zj-moulder", x: 12, y: 2.5, state: { running: true, hood: "closed" }, observation: "The moulder is running with its hood closed. A label on the frame: last noise measurement 90 dB(A)." },
    { id: "aj-breakdoor", type: "door", label: "Break room door", zoneId: "zj-break", x: 18, y: 3, rot: 90, state: { open: true }, observation: "The break room door stands open, held by a wooden wedge." },
    { id: "aj-table", type: "break_table", label: "Break table", zoneId: "zj-break", x: 20.5, y: 3, state: {}, observation: "A table with six chairs. The machines can be heard clearly from here." },
    { id: "aj-desk", type: "workbench", label: "Office desk", zoneId: "zj-office", x: 26, y: 3, state: { tools: "tidy" }, observation: "The hotel order schedule is pinned above the desk: delivery in five weeks.", docIds: ["kb-hl-case"] },
    { id: "aj-saw", type: "panel_saw", label: "Panel saw", zoneId: "zj-saw", x: 1, y: 9.5, state: { running: true, guard: "closed", panel: true }, observation: "The panel saw is cutting a birch panel. The blade guard is down on the panel." },
    { id: "aj-lifter", type: "vacuum_lifter", label: "Vacuum lifter", zoneId: "zj-saw", x: 6.5, y: 9, state: { working: false, tagWeeks: 3 }, observation: "The vacuum lifter stands in the corner. A tag on it says 'broken', dated {state.tagWeeks} weeks ago.", docIds: ["kb-hl-policy"] },
    { id: "aj-panels", type: "pallet", label: "Birch panels", zoneId: "zj-saw", x: 6, y: 12.5, state: { load: "boxes" }, observation: "A pallet of birch panels, up to 28 kg each, next to the saw." },
    { id: "aj-ext", type: "extinguisher", label: "Fire extinguisher", zoneId: "zj-saw", x: 9.2, y: 13.5, state: { tag: "valid" }, observation: "The extinguisher hangs on its bracket. Inspection tag: valid, checked last month." },
    { id: "aj-sander", type: "sanding_line", label: "Sanding line", zoneId: "zj-sanding", x: 12.5, y: 11, state: { running: true }, observation: "The sanding line is running birch parts. The extraction hoods are connected." },
    { id: "aj-beam", type: "beam", label: "Roof beam", zoneId: "zj-sanding", x: 12.5, y: 9, state: { dust: "thick" }, observation: "A roof beam above the sanding line. A layer of fine wood dust lies on top of it." },
    { id: "aj-dust", type: "dust_extractor", label: "Dust extraction unit", zoneId: "zj-yard", x: 24, y: 10, state: { running: true, dpKpa: 2.4, alarm: false, filterMonths: 17 }, observation: "The extraction unit is running. Filter pressure gauge: {state.dpKpa} kPa, in the red zone. Filter label: replaced {state.filterMonths} months ago.", docIds: ["kb-hl-noise"] },
    { id: "aj-cpanel", type: "control_panel", label: "Extraction control panel", zoneId: "zj-yard", x: 22, y: 9, state: { screen: "normal", key: false }, observation: "The control panel of the extraction unit shows 'normal'. A service sticker is signed by Kari." },
    { id: "aj-firstaid", type: "first_aid", label: "First-aid kit", zoneId: "zj-corridor", x: 14, y: 15.4, state: { complete: true }, observation: "The contents list says all items are present." },
    { id: "aj-exit", type: "exit_door", label: "Emergency exit", zoneId: "zj-corridor", x: 27, y: 19.6, state: { lit: true }, observation: "The exit sign is lit. The way to the door is clear." },
  ],
  people: [
    {
      agentId: "ag-raimo",
      zoneId: "zj-planer",
      x: 3.5,
      y: 3.6,
      ppe: ["none"],
      activity: "feeding the planer",
      // After the private talk (d2 option o1) he wears level-dependent muffs (spec §3.4).
      layers: [{ when: { kind: "flag", name: "raimo_talk", op: "==", value: 1 }, ppe: ["ear_muffs"] }],
    },
    {
      agentId: "ag-aleksi",
      zoneId: "zj-saw",
      x: 5.5,
      y: 12,
      ppe: ["gloves"],
      activity: "carrying a 28 kg panel alone",
      layers: [{ when: { kind: "assetState", assetId: "aj-lifter", key: "working", op: "==", value: true }, activity: "moving panels with the vacuum lifter" }],
    },
    { agentId: "ag-kari", zoneId: "zj-yard", x: 22.5, y: 10.2, ppe: ["gloves", "ear_plugs"], activity: "checking the control panel" },
    { agentId: "ag-tiina", zoneId: "zj-corridor", x: 6, y: 17, ppe: ["none"], activity: "visiting with a clipboard" },
    { agentId: "ag-marko", zoneId: "zj-office", x: 27, y: 5.5, ppe: ["none"], activity: "looking at the order schedule" },
  ],
  hotspots: [
    { id: "hj-noise-ppe", zoneId: "zj-planer", area: { x: 3.5, y: 3.5, r: 1.2 }, kind: "hazard", hazardType: "noise", severity: 4, likelihood: 5, critical: true, explanation: "Raimo feeds planer P1 at 92 dB(A) with no hearing protection. Above the 85 dB(A) upper action value protectors must be worn, and 3 of 9 machine-room workers already show early hearing changes.", fixedWhen: { kind: "flag", name: "raimo_talk", op: "==", value: 1 } },
    { id: "hj-knives", assetId: "aj-planer", zoneId: "zj-planer", area: { x: 5, y: 2.6, r: 1.2 }, kind: "hazard", hazardType: "noise", severity: 3, likelihood: 4, explanation: "The straight knives were last sharpened 9 weeks ago (recommended every 3–4 weeks). Blunt knives make the planer louder; sharpening and a helical cutter block reduce noise at the source.", fixedWhen: { kind: "or", items: [{ kind: "assetState", assetId: "aj-planer", key: "knivesWeeks", op: "<", value: 5 }, { kind: "assetState", assetId: "aj-planer", key: "cutter", op: "==", value: "helical" }] } },
    { id: "hj-lifter", assetId: "aj-lifter", zoneId: "zj-saw", area: { x: 7.6, y: 9.6, r: 1.3 }, kind: "hazard", hazardType: "manual_handling", severity: 4, likelihood: 5, critical: true, explanation: "The vacuum lifter has been out of order for 3 weeks (an 85 € seal, not ordered). Panels of up to 28 kg are lifted by one person, above the 20 kg limit in policy HS-02.", fixedWhen: { kind: "assetState", assetId: "aj-lifter", key: "working", op: "==", value: true } },
    { id: "hj-filter", assetId: "aj-dust", zoneId: "zj-yard", area: { x: 25, y: 11, r: 1.5 }, kind: "hazard", hazardType: "dust", severity: 5, likelihood: 4, critical: true, explanation: "The filter is 17 months old (interval 12), its pressure is in the red zone and the alarm is silent. Extraction airflow is far below design, and the oak order brings hardwood dust, a known cause of nasal cancer.", fixedWhen: { kind: "assetState", assetId: "aj-dust", key: "filterMonths", op: "<", value: 12 } },
    { id: "hj-beam", assetId: "aj-beam", zoneId: "zj-sanding", area: { x: 14.5, y: 9.2, r: 1.3 }, kind: "hazard", hazardType: "dust", severity: 3, likelihood: 4, explanation: "Dust deposits on the beams above the sanding line show that dust escapes extraction. Settled dust is breathed in when disturbed and can also feed a dust fire." },
    { id: "hj-door", assetId: "aj-breakdoor", zoneId: "zj-break", area: { x: 18.4, y: 3.5, r: 1.2 }, kind: "hazard", hazardType: "noise", severity: 2, likelihood: 4, explanation: "The break room door is wedged open next to the moulder, so the break room reaches 79 dB(A). Breaks should give the ears a rest." },
    { id: "dj-ext", assetId: "aj-ext", zoneId: "zj-saw", area: { x: 9.5, y: 13.7, r: 1 }, kind: "distractor", explanation: "The extinguisher is in place and its inspection tag is valid." },
    { id: "dj-saw", assetId: "aj-saw", zoneId: "zj-saw", area: { x: 2.75, y: 10.8, r: 1.3 }, kind: "distractor", explanation: "The panel saw guard is closed and adjusted to the panel." },
    { id: "dj-exit", assetId: "aj-exit", zoneId: "zj-corridor", area: { x: 27.6, y: 19.5, r: 1 }, kind: "distractor", explanation: "The exit sign is lit and the way out is clear." },
  ],
  demoRev: 1,
  createdAt: at,
  updatedAt: at,
};

// ------------------------------------------------------------ wiring into sc-health-joinery

const WALK: Block = {
  id: "fj-walk",
  type: "factory",
  position: { x: 1050, y: 110 },
  data: {
    title: "Walk the machine room",
    text: "Before the meeting with Tiina, walk through the machine room and see the places the survey talks about. Look closely at a few machines.",
    step: "walk",
    startZone: "zj-corridor",
    walkRule: "inspections",
    minInspections: 3,
  },
};

const HUNT: Block = {
  id: "fj-hunt",
  type: "factory",
  position: { x: 150, y: 550 },
  data: {
    title: "Hazard hunt in the machine room",
    text: "Before you summarise the risks, walk the machine room again and mark every health hazard you can see. Say what kind of hazard each one is.",
    step: "hunt",
    startZone: "zj-corridor",
    passMark: 60,
    timeLimitMin: { 3: 10 },
  },
};

/** `factory.set` and story variables added to existing decision options (spec §9.1). */
const OPTION_WIRING: Record<string, Partial<DecisionOption>> = {
  // d1 o1: sharpen the planer knives now and order the helical cutter block.
  "d1:o1": { factorySet: [{ assetId: "aj-planer", state: { knivesWeeks: 0 } }] },
  // d2 o1: private talk with Raimo; afterwards he wears level-dependent muffs.
  "d2:o1": { sets: [{ key: "raimo_talk", op: "set", value: 1 }] },
  // d3 o1: two-person lifts, seal ordered today, Kari repairs the lifter with priority.
  "d3:o1": { factorySet: [{ assetId: "aj-lifter", state: { working: true, tagWeeks: 0 } }] },
  // d4 o1: fix the cause, starting with the overdue filter; no bypassed alarm.
  "d4:o1": { factorySet: [{ assetId: "aj-dust", state: { filterMonths: 0, dpKpa: 0.9, alarm: false } }] },
  // d7 o1: the helical cutter block is bought.
  "d7:o1": { factorySet: [{ assetId: "aj-planer", state: { cutter: "helical" } }] },
};

/** The Health scenario with its factory: link, a walk after m1, a hunt before q1, option effects. */
export function wireJoinery(s: Scenario): Scenario {
  if (s.nodes.some((n) => n.id === WALK.id)) return s;
  const nodes = s.nodes.map((n) => {
    if (n.type !== "decision" || !n.data.options) return n;
    const options = n.data.options.map((o) => {
      const add = OPTION_WIRING[`${n.id}:${o.id}`];
      return add ? { ...o, ...add } : o;
    });
    return { ...n, data: { ...n.data, options } };
  });
  const edges: Link[] = [];
  for (const e of s.edges) {
    if (e.source === "m1" && e.target === "a1") {
      edges.push({ id: "e-m1-o-fj-walk", source: "m1", target: WALK.id }, { id: "e-fj-walk-o-a1", source: WALK.id, target: "a1" });
    } else if (e.source === "d4" && e.target === "q1") {
      edges.push({ ...e, id: `${e.id}-hunt`, target: HUNT.id });
    } else edges.push(e);
  }
  edges.push({ id: "e-fj-hunt-o-q1", source: HUNT.id, target: "q1" });
  return {
    ...s,
    factory: { enabled: true, factoryId: joineryFactory.id, factoryVersion: 1 },
    variables: [...(s.variables ?? []), { key: "raimo_talk", label: "Talked privately with Raimo", initial: 0 }],
    nodes: [...nodes, WALK, HUNT],
    edges,
  };
}
