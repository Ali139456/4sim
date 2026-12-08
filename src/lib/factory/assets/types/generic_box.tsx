import { defineAsset } from "../define";

// Fallback for any asset type without its own drawing: a labelled box. Unknown types never crash.
export default defineAsset({
  type: "generic_box",
  name: "Other object",
  category: "Utilities",
  size: { w: 1, h: 1 },
  height: 1.2,
  examples: [{}],
  draw(k, _s, label) {
    const { W, D, pal } = k;
    k.box(0, 0, W, D, 0, 1.0, pal.machine);
    if (label)
      k.raw((P) => {
        const [x, y] = P(W / 2, D / 2, 1.0);
        return (
          <text x={x} y={y + 3} fontSize={8} fontWeight={600} textAnchor="middle" fill={pal.ink}>
            {label.length > 14 ? `${label.slice(0, 13)}…` : label}
          </text>
        );
      });
  },
});
