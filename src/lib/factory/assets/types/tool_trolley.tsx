import { defineAsset } from "../define";

// Tool trolley with drawers; may be organised for one changeover (SMED).
export default defineAsset({
  type: "tool_trolley",
  name: "Tool trolley",
  category: "Furniture",
  size: { w: 0.9, h: 0.5 },
  height: 1.1,
  fields: [{ key: "kit", kind: "bool" }],
  examples: [{ kit: false }, { kit: true }],
  draw(k, s) {
    const { W, D, pal } = k;
    k.box(0, 0, W, D, 0.12, 0.85, pal.danger);
    for (let i = 1; i < 4; i++) k.line([0.05, D, 0.12 + i * 0.21], [W - 0.05, D, 0.12 + i * 0.21], pal.ink, 1.2);
    for (const [u, v] of [[0.08, 0.08], [W - 0.08, 0.08], [0.08, D - 0.08], [W - 0.08, D - 0.08]]) k.dot([u, v, 0.05], 2.2, pal.rubber);
    if (s.kit) k.box(0.1, 0.08, W - 0.2, D - 0.16, 0.97, 0.06, pal.safety);
  },
  labels: (s) => [{ text: s.kit ? "Top tray: labelled set for one changeover" : "Drawers: mixed tools" }],
});
