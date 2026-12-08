import { defineAsset } from "../define";

// Fixed mesh guard panel in a yellow frame.
export default defineAsset({
  type: "guard",
  name: "Guard panel",
  category: "Safety equipment",
  size: { w: 1.2, h: 0.1 },
  height: 1.5,
  fields: [{ key: "closed", kind: "bool" }],
  examples: [{ closed: true }, { closed: false }],
  draw(k, s) {
    const { W, pal } = k;
    k.box(0, 0, 0.06, 0.06, 0, 1.4, pal.safety);
    if (s.closed === false) k.box(0.05, 0.05, 0.05, W - 0.1, 0.1, 1.2, pal.safety);
    else {
      k.box(0.05, 0.02, W - 0.1, 0.03, 0.1, 1.2, pal.steel);
      for (let i = 1; i < 6; i++) k.line([0.05 + (i * (W - 0.1)) / 6, 0.05, 0.1], [0.05 + (i * (W - 0.1)) / 6, 0.05, 1.3], pal.machineDark, 0.8);
      k.box(W - 0.06, 0, 0.06, 0.06, 0, 1.4, pal.safety);
    }
  },
  labels: (s) => [{ text: s.closed === false ? "Guard panel: swung open" : "Guard panel: closed and latched" }],
});
