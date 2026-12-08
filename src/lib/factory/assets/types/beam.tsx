import { defineAsset } from "../define";

// Roof beam above a work area; dust can settle on it.
export default defineAsset({
  type: "beam",
  name: "Roof beam",
  category: "Building",
  size: { w: 4, h: 0.3 },
  height: 4.2,
  fields: [{ key: "dust", kind: "enum", options: ["none", "light", "thick"] }],
  examples: [{ dust: "thick" }, { dust: "none" }],
  draw(k, s) {
    const { W, D, pal } = k;
    k.box(0, 0, 0.15, D, 0, 3.8, pal.machineDark);
    k.box(W - 0.15, 0, 0.15, D, 0, 3.8, pal.machineDark);
    k.box(0, 0, W, D, 3.8, 0.3, pal.machineDark);
    if (s.dust === "thick" || s.dust === "light")
      k.poly([[0.05, 0.02, 4.1], [W - 0.05, 0.02, 4.1], [W - 0.05, D - 0.02, 4.1], [0.05, D - 0.02, 4.1]], "#E7D7BE", { opacity: s.dust === "thick" ? 1 : 0.55 });
  },
  labels: (s) => [{ text: s.dust === "thick" ? "Top of the beam: a thick grey-brown layer" : s.dust === "light" ? "Top of the beam: a thin layer" : "Top of the beam: clean" }],
});
