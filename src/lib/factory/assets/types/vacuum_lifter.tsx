import { defineAsset, num } from "../define";

// Vacuum lifter on a jib crane: post, boom, hose and suction pad. A red tag hangs on it when it is
// out of order.
export default defineAsset({
  type: "vacuum_lifter",
  name: "Vacuum lifter",
  category: "Storage and handling",
  size: { w: 2.2, h: 1.2 },
  height: 3,
  fields: [
    { key: "working", kind: "bool" },
    { key: "tagWeeks", kind: "number" },
  ],
  examples: [{ working: false, tagWeeks: 3 }, { working: true }],
  draw(k, s) {
    const { W, pal } = k;
    k.box(0.1, 0.1, 0.22, 0.22, 0, 2.8, pal.safety);
    k.box(0.1, 0.14, W - 0.1, 0.14, 2.6, 0.16, pal.safety);
    k.line([W - 0.25, 0.21, 2.6], [W - 0.25, 0.21, 1.15], pal.rubber, 3);
    k.box(W - 0.6, 0, 0.7, 0.42, 1.0, 0.12, pal.rubber);
    if (s.working === false)
      k.raw((P) => {
        const [x, y] = P(0.32, 0.32, 1.6);
        return (
          <g>
            <line x1={x - 6} y1={y - 20} x2={x + 2} y2={y - 6} stroke={pal.ink} strokeWidth={1} />
            <rect x={x - 4} y={y - 7} width={30} height={16} rx={2} fill={pal.danger} stroke={pal.stroke} strokeWidth={1} />
            <text x={x + 11} y={y} fontSize={5} fontWeight={700} fill={pal.white} textAnchor="middle">OUT OF</text>
            <text x={x + 11} y={y + 6} fontSize={5} fontWeight={700} fill={pal.white} textAnchor="middle">ORDER</text>
          </g>
        );
      });
  },
  labels: (s) => [
    s.working === false
      ? s.tagWeeks !== undefined
        ? num(s.tagWeeks) === 1
          ? { text: "Tag: out of order, dated 1 week ago" }
          : { text: "Tag: out of order, dated {weeks} weeks ago", vars: { weeks: num(s.tagWeeks) } }
        : { text: "Tag: out of order" }
      : { text: "No tag; the pad holds when tested" },
  ],
});
