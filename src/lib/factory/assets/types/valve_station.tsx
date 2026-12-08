import { defineAsset } from "../define";

// Pipework with hand valves; a leaking valve shows vapour.
export default defineAsset({
  type: "valve_station",
  name: "Valve station",
  category: "Utilities",
  size: { w: 2, h: 0.8 },
  height: 2,
  fields: [
    { key: "leak", kind: "bool" },
    { key: "seal", kind: "text" },
  ],
  examples: [{ leak: true, seal: "non-spec" }, { leak: false, seal: "RF-SPEC-7" }],
  draw(k, s) {
    const { W, D, pal } = k;
    k.box(0.05, 0.05, 0.1, 0.1, 0, 1.6, pal.machineDark);
    k.box(W - 0.15, 0.05, 0.1, 0.1, 0, 1.6, pal.machineDark);
    k.cyl("u", 0, D * 0.4, 0.75, 0.1, W, pal.safety);
    k.cyl("u", 0, D * 0.4, 1.25, 0.1, W, pal.info);
    for (const u of [W * 0.3, W * 0.7]) {
      k.box(u - 0.08, D * 0.4 - 0.12, 0.16, 0.24, 0.72, 0.26, pal.machineDark);
      k.cyl("z", u, D * 0.4, 1.0, 0.13, 0.03, pal.danger);
    }
    if (s.leak)
      k.raw((P) => {
        const [x, y] = P(W * 0.7, D * 0.4, 1.05);
        return (
          <g opacity={0.8}>
            {[0, 1, 2, 3].map((i) => (
              <circle key={i} cx={x + 6 + i * 6} cy={y - 6 - i * 7} r={4 + i * 2} fill="#F1F5F9" stroke="#94A3B8" strokeWidth={0.8} />
            ))}
          </g>
        );
      });
  },
  labels: (s) => [
    { text: s.leak ? "White vapour and a hissing sound at the second valve" : "No sound or vapour at the valves" },
    ...(typeof s.seal === "string" && s.seal ? [{ text: "Part tag on the seal: {part}", vars: { part: s.seal } }] : []),
  ],
  status: (s) => (s.leak ? "alarm" : undefined),
});
