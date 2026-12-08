import { defineAsset, runLabel, runStatus } from "../define";

// Stamping press: C-frame, ram, bed and a light curtain.
export default defineAsset({
  type: "press",
  name: "Stamping press",
  category: "Machines",
  size: { w: 2, h: 1.8 },
  height: 3.2,
  fields: [
    { key: "running", kind: "bool" },
    { key: "curtain", kind: "bool" },
  ],
  examples: [{ running: true, curtain: true }, { running: false, curtain: false }],
  draw(k, s) {
    const { W, D, pal } = k;
    k.box(0, 0, W, D * 0.4, 0, 3, pal.machine);
    k.box(0, D * 0.4, W, D * 0.6, 0, 0.9, pal.machine);
    k.box(0, D * 0.4, W, D * 0.45, 2.3, 0.7, pal.machine);
    k.box(W * 0.2, D * 0.45, W * 0.6, D * 0.35, 1.6, 0.7, pal.machineDark);
    if (s.curtain) {
      k.box(0.02, D - 0.1, 0.08, 0.08, 0.9, 1.4, pal.safety);
      k.box(W - 0.1, D - 0.1, 0.08, 0.08, 0.9, 1.4, pal.safety);
    }
    k.dot([W - 0.15, D, 0.6], 2.4, s.running ? pal.ok : pal.danger);
  },
  labels: (s) => [...runLabel(s), { text: s.curtain ? "Light curtain: fitted" : "Light curtain: none" }],
  status: runStatus,
});
