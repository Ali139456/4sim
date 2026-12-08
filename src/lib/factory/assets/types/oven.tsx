import { defineAsset, runLabel, runStatus } from "../define";

// Industrial bake oven with a door and a chart recorder for the temperature.
export default defineAsset({
  type: "oven",
  name: "Bake oven",
  category: "Machines",
  size: { w: 2.6, h: 2 },
  height: 2.5,
  fields: [
    { key: "running", kind: "bool" },
    { key: "chart", kind: "enum", options: ["continuous", "gap"] },
  ],
  examples: [{ running: true, chart: "gap" }, { running: true, chart: "continuous" }],
  draw(k, s) {
    const { W, D, pal } = k;
    k.box(0, 0, W, D, 0, 2.3, pal.machine);
    k.poly([[0.2, D, 0.2], [W * 0.65, D, 0.2], [W * 0.65, D, 1.9], [0.2, D, 1.9]], pal.machineDark, { stroke: pal.stroke });
    k.box(W * 0.72, D, 0.5, 0.1, 1.2, 0.5, pal.white);
    k.raw((P) => {
      const a = P(W * 0.72 + 0.05, D + 0.1, 1.45);
      const b = P(W * 0.72 + 0.45, D + 0.1, 1.45);
      const mx = (a[0] + b[0]) / 2;
      const my = (a[1] + b[1]) / 2;
      return s.chart === "gap" ? (
        <g stroke={pal.danger} strokeWidth={1.4}>
          <line x1={a[0]} y1={a[1]} x2={mx - 4} y2={my - 2} />
          <line x1={mx + 5} y1={my + 2.5} x2={b[0]} y2={b[1]} />
        </g>
      ) : (
        <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={pal.danger} strokeWidth={1.4} />
      );
    });
    k.dot([W * 0.9, D, 2.0], 2.4, s.running ? pal.ok : pal.danger);
  },
  labels: (s) => [
    ...runLabel(s),
    ...(s.chart ? [{ text: s.chart === "gap" ? "Chart recorder: the line stops for several hours, then starts again" : "Chart recorder: one continuous line" }] : []),
  ],
  status: runStatus,
});
