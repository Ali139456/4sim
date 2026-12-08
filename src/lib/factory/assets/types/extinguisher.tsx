import { defineAsset } from "../define";

// Fire extinguisher: red cylinder on a wall bracket, with an inspection tag.
export default defineAsset({
  type: "extinguisher",
  name: "Fire extinguisher",
  category: "Safety equipment",
  size: { w: 0.6, h: 0.4 },
  height: 1.3,
  fields: [{ key: "tag", kind: "enum", options: ["valid", "expired", "missing"] }],
  examples: [{ tag: "valid" }, { tag: "expired" }],
  draw(k, s) {
    const { pal } = k;
    k.box(0.2, 0, 0.2, 0.05, 0.3, 1.0, pal.machineDark);
    k.cyl("z", 0.3, 0.2, 0.35, 0.14, 0.62, pal.danger);
    k.box(0.25, 0.15, 0.1, 0.1, 0.97, 0.1, pal.ink);
    k.line([0.35, 0.2, 1.02], [0.5, 0.3, 0.9], pal.ink, 2);
    if (s.tag !== "missing") k.dot([0.42, 0.34, 0.75], 2.6, s.tag === "expired" ? pal.safety : pal.ok);
  },
  labels: (s) => [{ text: s.tag === "missing" ? "Inspection tag: none" : s.tag === "expired" ? "Inspection tag: date has passed" : "Inspection tag: dated last month" }],
});
