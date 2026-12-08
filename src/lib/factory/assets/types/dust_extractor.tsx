import { defineAsset, num, runLabel, runStatus } from "../define";

// Dust extraction unit: a filter housing on legs with a collection hopper, a roof duct, a
// differential-pressure gauge and an alarm lamp.
export default defineAsset({
  type: "dust_extractor",
  name: "Dust extraction unit",
  category: "Utilities",
  size: { w: 2, h: 2 },
  height: 3.1,
  fields: [
    { key: "running", kind: "bool" },
    { key: "dpKpa", kind: "number" },
    { key: "alarm", kind: "bool" },
    { key: "filterMonths", kind: "number" },
  ],
  examples: [
    { running: true, dpKpa: 2.4, alarm: false, filterMonths: 17 },
    { running: true, dpKpa: 0.8, alarm: false, filterMonths: 0 },
    { running: true, dpKpa: 2.6, alarm: true, filterMonths: 17 },
  ],
  draw(k, s) {
    const { W, D, pal } = k;
    for (const [u, v] of [[0.1, 0.1], [W - 0.2, 0.1], [0.1, D - 0.2], [W - 0.2, D - 0.2]]) k.box(u, v, 0.1, 0.1, 0, 0.6, pal.machineDark);
    k.box(W * 0.3, D * 0.3, W * 0.4, D * 0.4, 0.15, 0.45, pal.machineDark);
    k.box(0, 0, W, D, 0.6, 1.9, pal.machine);
    k.cyl("z", W * 0.5, D * 0.5, 2.5, 0.25, 0.6, pal.steel);
    k.gauge([W * 0.3, D, 1.7], 9, num(s.dpKpa, 1) / 3);
    k.dot([W * 0.72, D, 2.2], 4, s.alarm === true ? pal.danger : pal.rubber);
  },
  labels: (s) => [
    ...runLabel(s),
    ...(s.dpKpa !== undefined
      ? [{ text: "Filter pressure gauge: {kpa} kPa, {zone} zone", vars: { kpa: num(s.dpKpa).toFixed(1), zone: num(s.dpKpa) >= 2 ? "red" : num(s.dpKpa) >= 1.5 ? "yellow" : "green" } }]
      : []),
    { text: s.alarm === true ? "Alarm lamp: on" : "Alarm lamp: off" },
    ...(s.filterMonths !== undefined ? [{ text: "Filter label: changed {months} months ago", vars: { months: num(s.filterMonths) } }] : []),
  ],
  status: runStatus,
});
