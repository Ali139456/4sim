import { defineAsset } from "../define";

// Emergency shower with eye wash bowl and pull handle.
export default defineAsset({
  type: "eyewash",
  name: "Emergency shower",
  category: "Safety equipment",
  size: { w: 0.9, h: 0.9 },
  height: 2.5,
  fields: [{ key: "tested", kind: "bool" }],
  examples: [{ tested: true }, { tested: false }],
  draw(k, s) {
    const { W, D, pal } = k;
    k.box(W / 2 - 0.25, D / 2 - 0.25, 0.5, 0.5, 0, 0.03, pal.ok);
    k.cyl("z", W / 2, D / 2, 0, 0.05, 2.3, pal.ok);
    k.cyl("u", W / 2, D / 2 - 0.04, 2.2, 0.04, 0.35, pal.ok);
    k.cyl("z", W / 2 + 0.35, D / 2, 2.05, 0.16, 0.12, pal.ok);
    k.cyl("z", W / 2, D / 2 + 0.18, 1.0, 0.15, 0.08, pal.ok);
    k.line([W / 2 + 0.2, D / 2, 2.2], [W / 2 + 0.2, D / 2, 1.6], pal.ok, 2);
    k.dot([W / 2 + 0.2, D / 2, 1.58], 3, pal.safety);
    // Test card hanging on the pipe.
    k.dot([W / 2, D / 2 + 0.06, 1.45], 3, s.tested === false ? pal.white : pal.ok);
  },
  labels: (s) => [{ text: s.tested === false ? "Test card: no entry this year" : "Test card: flushed last week" }],
});
