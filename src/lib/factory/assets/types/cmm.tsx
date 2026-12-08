import { defineAsset } from "../define";

// Coordinate measuring machine: granite table and a moving bridge with a probe.
export default defineAsset({
  type: "cmm",
  name: "Measuring machine (CMM)",
  category: "Machines",
  size: { w: 2.2, h: 1.6 },
  height: 2.3,
  fields: [{ key: "booked", kind: "text" }],
  examples: [{ booked: "cell 3" }, { booked: "" }],
  draw(k, s) {
    const { W, D, pal } = k;
    k.box(0.1, 0.1, W - 0.2, D - 0.2, 0, 0.6, pal.machineDark);
    k.box(0, 0, W, D, 0.6, 0.25, "#475569");
    k.box(W * 0.4, 0.05, 0.12, 0.12, 0.85, 1.3, pal.steel);
    k.box(W * 0.4, D - 0.17, 0.12, 0.12, 0.85, 1.3, pal.steel);
    k.box(W * 0.4, 0.05, 0.12, D - 0.1, 2.15, 0.15, pal.steel);
    k.line([W * 0.46, D * 0.5, 2.15], [W * 0.46, D * 0.5, 1.2], pal.ink, 3);
    k.dot([W * 0.46, D * 0.5, 1.18], 2.6, pal.danger);
    // Booking sheet clipped to the front of the table: a red band when someone has reserved it.
    k.box(W * 0.12, D, 0.3, 0.02, 0.25, 0.4, pal.white);
    if (typeof s.booked === "string" && s.booked) k.poly([[W * 0.12, D + 0.02, 0.5], [W * 0.12 + 0.3, D + 0.02, 0.5], [W * 0.12 + 0.3, D + 0.02, 0.6], [W * 0.12, D + 0.02, 0.6]], pal.danger);
  },
  labels: (s) => [typeof s.booked === "string" && s.booked ? { text: "Booking sheet: reserved for {who} today", vars: { who: s.booked } } : { text: "Booking sheet: free" }],
});
