import { defineAsset } from "../define";

// Pallet rack: orange beams, blue uprights, two loaded levels.
export default defineAsset({
  type: "pallet_rack",
  name: "Pallet rack",
  category: "Storage and handling",
  size: { w: 2.8, h: 1.1 },
  height: 3.2,
  fields: [{ key: "load", kind: "enum", options: ["normal", "overloaded", "empty"] }],
  examples: [{ load: "normal" }, { load: "overloaded" }, { load: "empty" }],
  draw(k, s) {
    const { W, D, pal } = k;
    for (const u of [0, W - 0.08]) for (const v of [0, D - 0.08]) k.box(u, v, 0.08, 0.08, 0, 3.0, pal.info);
    for (const z of [0.1, 1.5]) {
      k.box(0, 0, W, 0.08, z, 0.1, pal.orange);
      k.box(0, D - 0.08, W, 0.08, z, 0.1, pal.orange);
      if (s.load === "empty") continue;
      const h = s.load === "overloaded" && z > 1 ? 1.4 : 0.9;
      k.box(0.15, 0.1, W * 0.4, D - 0.2, z + 0.1, h, pal.wood);
      k.box(W * 0.52, 0.1, W * 0.4, D - 0.2, z + 0.1, s.load === "overloaded" ? 1.2 : 0.8, pal.wood);
    }
  },
  labels: (s) => [{ text: s.load === "empty" ? "Rack: empty" : s.load === "overloaded" ? "Top level: loads reach above the rack" : "Rack: loaded within the frame" }],
});
