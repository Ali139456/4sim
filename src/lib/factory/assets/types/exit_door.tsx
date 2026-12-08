import { defineAsset } from "../define";
import { SignPlate } from "../signs";

// Emergency exit door with a push bar and a lit exit sign above it.

export default defineAsset({
  type: "exit_door",
  name: "Emergency exit",
  category: "Building",
  size: { w: 1.2, h: 0.3 },
  height: 2.6,
  fields: [{ key: "lit", kind: "bool" }],
  examples: [{ lit: true }, { lit: false }],
  draw(k, s) {
    const { W, pal } = k;
    k.box(0, 0, 0.1, 0.25, 0, 2.2, pal.machineDark);
    k.box(W - 0.1, 0, 0.1, 0.25, 0, 2.2, pal.machineDark);
    k.box(0.1, 0.05, W - 0.2, 0.15, 0, 2.05, pal.steel);
    k.line([0.2, 0.2, 1.0], [W - 0.2, 0.2, 1.0], pal.ok, 3);
    k.raw((P) => {
      const [x, y] = P(W / 2, 0.2, 2.45);
      return <SignPlate kind="exit" x={x} y={y} size={18} dim={s.lit === false} />;
    });
  },
  labels: (s) => [{ text: s.lit === false ? "Exit sign: not lit" : "Exit sign: lit" }],
});
