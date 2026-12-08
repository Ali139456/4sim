import { defineAsset } from "../define";

// Break-room table with two benches.
export default defineAsset({
  type: "break_table",
  name: "Break table",
  category: "Furniture",
  size: { w: 1.8, h: 1.6 },
  height: 0.9,
  examples: [{}],
  draw(k) {
    const { W, D, pal } = k;
    k.box(0.1, 0, W - 0.2, 0.35, 0, 0.45, pal.machineDark);
    for (const [u, v] of [[0.15, 0.5], [W - 0.25, 0.5], [0.15, D - 0.6], [W - 0.25, D - 0.6]]) k.box(u, v, 0.08, 0.08, 0, 0.72, pal.machineDark);
    k.box(0, 0.45, W, D - 0.9, 0.72, 0.05, pal.wood);
    k.box(0.1, D - 0.35, W - 0.2, 0.35, 0, 0.45, pal.machineDark);
  },
});
