import { defineAsset, runLabel, runStatus } from "../define";

// Roller conveyor on legs.
export default defineAsset({
  type: "conveyor",
  name: "Conveyor",
  category: "Storage and handling",
  size: { w: 4, h: 0.8 },
  height: 1,
  fields: [{ key: "running", kind: "bool" }],
  examples: [{ running: true }, { running: false }],
  draw(k, s) {
    const { W, D, pal } = k;
    for (let u = 0.1; u < W; u += 1.2) {
      k.box(u, 0.05, 0.07, 0.07, 0, 0.75, pal.machineDark);
      k.box(u, D - 0.12, 0.07, 0.07, 0, 0.75, pal.machineDark);
    }
    k.box(0, 0, W, 0.06, 0.75, 0.12, pal.machine);
    k.box(0, D - 0.06, W, 0.06, 0.75, 0.12, pal.machine);
    for (let u = 0.15; u < W; u += 0.3) k.cyl("v", u, 0.06, 0.78, 0.04, D - 0.12, pal.steel);
    k.dot([W - 0.2, D, 0.7], 2.4, s.running ? pal.ok : pal.danger);
  },
  labels: runLabel,
  status: runStatus,
});
