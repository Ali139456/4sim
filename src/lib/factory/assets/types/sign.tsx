import { defineAsset } from "../define";
import { isSignKind, SignPlate, SIGN_KINDS, SIGN_NAMES } from "../signs";

// A safety sign on a short post or wall bracket. state.kind picks the pictogram.

export default defineAsset({
  type: "sign",
  name: "Safety sign",
  category: "Safety equipment",
  size: { w: 0.4, h: 0.1 },
  height: 2.0,
  fields: [
    { key: "kind", kind: "enum", options: [...SIGN_KINDS] },
    { key: "lit", kind: "bool" },
  ],
  examples: SIGN_KINDS.map((kind) => ({ kind })),
  draw(k, s) {
    const { pal } = k;
    k.box(0.17, 0.02, 0.06, 0.06, 0, 1.55, pal.machineDark);
    const kind = isSignKind(s.kind) ? s.kind : "warning";
    k.raw((P) => {
      const [x, y] = P(0.2, 0.05, 1.75);
      return <SignPlate kind={kind} x={x} y={y} size={20} dim={s.lit === false} />;
    });
  },
  labels: (s) => [{ text: "Sign: {name}", vars: { name: isSignKind(s.kind) ? SIGN_NAMES[s.kind] : SIGN_NAMES.warning } }],
});
