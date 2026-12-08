import { defineAsset, runLabel, runStatus } from "../define";

// Screw compressor with its air receiver tank.
export default defineAsset({
  type: "compressor",
  name: "Compressor",
  category: "Utilities",
  size: { w: 2.4, h: 1.4 },
  height: 1.7,
  fields: [{ key: "running", kind: "bool" }],
  examples: [{ running: true }, { running: false }],
  draw(k, s) {
    const { W, D, pal } = k;
    k.box(0, 0, W * 0.55, D, 0, 1.5, pal.info);
    k.poly([[0.15, D, 0.4], [W * 0.4, D, 0.4], [W * 0.4, D, 1.1], [0.15, D, 1.1]], pal.machineDark);
    k.cyl("u", W * 0.62, D * 0.5, 0.05, 0.35, W * 0.38, pal.machine);
    k.dot([W * 0.5, D, 1.3], 2.4, s.running ? pal.ok : pal.danger);
  },
  labels: runLabel,
  status: runStatus,
});
