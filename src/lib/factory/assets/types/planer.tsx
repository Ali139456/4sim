import { defineAsset, num, runLabel, runStatus } from "../define";

// Surface planer: long infeed and outfeed tables, a cutter block between them, a bridge guard.
export default defineAsset({
  type: "planer",
  name: "Planer",
  category: "Machines",
  size: { w: 4, h: 1.2 },
  height: 1.2,
  fields: [
    { key: "running", kind: "bool" },
    { key: "guard", kind: "enum", options: ["closed", "open"] },
    { key: "cutter", kind: "enum", options: ["straight", "helical"] },
    { key: "knivesWeeks", kind: "number" },
  ],
  examples: [
    { running: true, guard: "closed", cutter: "straight", knivesWeeks: 9 },
    { running: false, guard: "open", cutter: "straight", knivesWeeks: 9 },
    { running: true, guard: "closed", cutter: "helical", knivesWeeks: 1 },
  ],
  draw(k, s) {
    const { W, D, pal } = k;
    k.box(0.4, 0.15, W - 0.8, D - 0.3, 0, 0.75, pal.machineDark);
    k.box(0, 0, W * 0.46, D, 0.75, 0.12, pal.steel);
    k.box(W * 0.54, 0, W * 0.46, D, 0.75, 0.12, pal.steel);
    k.box(0, 0, W, 0.1, 0.87, 0.28, pal.machine);
    k.cyl("v", W * 0.5, 0.1, 0.7, 0.13, D - 0.15, s.cutter === "helical" ? pal.info : pal.rubber);
    if (s.cutter === "helical") for (let i = 1; i < 5; i++) k.dot([W * 0.5, (i * D) / 5, 0.97], 1.6, pal.white);
    if (s.guard === "open") k.box(W * 0.43, D - 0.06, 0.6, 0.06, 0.87, 0.5, pal.safety);
    else k.box(W * 0.42, 0.1, 0.6, D - 0.18, 0.98, 0.06, pal.safety);
    k.box(0.15, D, 0.35, 0.18, 0.45, 0.4, pal.machine);
    k.dot([0.32, D + 0.18, 0.75], 2.4, s.running ? pal.ok : pal.danger);
  },
  labels: (s) => [
    ...runLabel(s),
    { text: s.guard === "open" ? "Guard: lifted" : "Guard: over the cutter" },
    ...(s.cutter ? [{ text: s.cutter === "helical" ? "Cutter block: helical (spiral)" : "Cutter block: straight knives" }] : []),
    ...(s.knivesWeeks !== undefined ? [num(s.knivesWeeks) === 1 ? { text: "Sharpening log: last entry 1 week ago" } : { text: "Sharpening log: last entry {weeks} weeks ago", vars: { weeks: num(s.knivesWeeks) } }] : []),
  ],
  status: runStatus,
});
