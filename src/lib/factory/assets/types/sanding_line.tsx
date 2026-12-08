import { defineAsset, runLabel, runStatus } from "../define";

// Wide-belt sanding line: a conveyor bed, a tall sanding head and an extraction duct.
export default defineAsset({
  type: "sanding_line",
  name: "Sanding line",
  category: "Machines",
  size: { w: 5, h: 1.6 },
  height: 2.6,
  fields: [{ key: "running", kind: "bool" }],
  examples: [{ running: true }, { running: false }],
  draw(k, s) {
    const { W, D, pal } = k;
    k.box(0, 0.2, W, D - 0.4, 0, 0.8, pal.machine);
    k.box(0, 0.2, W, D - 0.4, 0.8, 0.04, pal.rubber);
    k.box(W * 0.35, 0, W * 0.3, D, 0.84, 0.75, pal.machineDark);
    k.cyl("z", W * 0.5, D * 0.5, 1.59, 0.17, 1.0, pal.steel);
    k.dot([W * 0.62, D, 1.3], 2.4, s.running ? pal.ok : pal.danger);
  },
  labels: runLabel,
  status: runStatus,
});
