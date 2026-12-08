import { defineAsset, runLabel, runStatus } from "../define";

// Plating tank with liquid and an anode bar.
export default defineAsset({
  type: "plating_tank",
  name: "Plating tank",
  category: "Machines",
  size: { w: 2.6, h: 1.2 },
  height: 1.4,
  fields: [{ key: "running", kind: "bool" }],
  examples: [{ running: true }, { running: false }],
  draw(k, s) {
    const { W, D, pal } = k;
    k.box(0, 0, W, D, 0, 1.1, pal.machineDark);
    k.poly([[0.1, 0.1, 1.05], [W - 0.1, 0.1, 1.05], [W - 0.1, D - 0.1, 1.05], [0.1, D - 0.1, 1.05]], "#5EAAA8");
    k.cyl("u", 0.05, D * 0.5, 1.15, 0.04, W - 0.1, "#B45309");
    k.dot([W - 0.15, D, 0.9], 2.4, s.running ? pal.ok : pal.danger);
  },
  labels: runLabel,
  status: runStatus,
});
