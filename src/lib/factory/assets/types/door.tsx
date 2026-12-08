import { defineAsset } from "../define";

// An ordinary door in a frame; it can be propped open with a wedge.
export default defineAsset({
  type: "door",
  name: "Door",
  category: "Building",
  size: { w: 1.0, h: 0.2 },
  height: 2.2,
  fields: [{ key: "open", kind: "bool" }],
  examples: [{ open: true }, { open: false }],
  draw(k, s) {
    const { W, pal } = k;
    k.box(0, 0, 0.08, 0.2, 0, 2.1, pal.machineDark);
    k.box(W - 0.08, 0, 0.08, 0.2, 0, 2.1, pal.machineDark);
    k.box(0, 0, W, 0.2, 2.05, 0.1, pal.machineDark);
    if (s.open) {
      k.box(0.1, 0.2, 0.05, W - 0.2, 0, 2.0, pal.wood);
      k.box(0.18, W - 0.15, 0.18, 0.1, 0, 0.06, pal.rubber);
    } else k.box(0.08, 0.06, W - 0.16, 0.08, 0, 2.0, pal.wood);
  },
  labels: (s) => [{ text: s.open ? "Door: held open with a wedge" : "Door: closed" }],
});
