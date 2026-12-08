import { defineAsset } from "../define";

// Counterbalance forklift: body, mast, forks, overhead guard.
export default defineAsset({
  type: "forklift",
  name: "Forklift",
  category: "Storage and handling",
  size: { w: 2.6, h: 1.2 },
  height: 2.4,
  fields: [{ key: "moving", kind: "bool" }],
  examples: [{ moving: false }, { moving: true }],
  draw(k, s) {
    const { W, D, pal } = k;
    k.box(0.05, 0.25, 0.65, 0.12, 0.08, 0.05, pal.steel);
    k.box(0.05, D - 0.37, 0.65, 0.12, 0.08, 0.05, pal.steel);
    k.box(0.6, 0.1, 0.12, D - 0.2, 0.1, 2.2, pal.machineDark);
    k.cyl("v", 1.0, -0.02, 0, 0.22, 0.2, pal.rubber);
    k.cyl("v", W - 0.45, -0.02, 0, 0.22, 0.2, pal.rubber);
    k.box(0.75, 0, W - 0.75, D, 0.25, 0.75, pal.orange);
    k.box(W - 0.5, 0.05, 0.5, D - 0.1, 1.0, 0.25, pal.machineDark);
    for (const [u, v] of [[0.9, 0.05], [0.9, D - 0.1], [W - 0.6, 0.05], [W - 0.6, D - 0.1]]) k.box(u, v, 0.05, 0.05, 1.0, 1.15, pal.rubber);
    k.box(0.9, 0.05, W - 1.45, D - 0.1, 2.15, 0.06, pal.machineDark);
    k.cyl("z", W - 0.8, D / 2, 2.2, 0.06, 0.12, s.moving ? pal.orange : pal.rubber);
    k.cyl("v", 1.0, D - 0.18, 0, 0.22, 0.2, pal.rubber);
    k.cyl("v", W - 0.45, D - 0.18, 0, 0.22, 0.2, pal.rubber);
  },
  labels: (s) => [{ text: s.moving ? "Forklift: driving, beacon flashing" : "Forklift: parked" }],
});
