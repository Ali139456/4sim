import { describe, expect, it, vi } from "vitest";
import { DEFAULT_REVEAL, gateSecret, parseVerdict } from "../ai/secrets";
import { scenario } from "./fixture";

const kaisa = () => scenario().cast.find((c) => c.agentId === "ag-kaisa")!;

describe("secret gating with a mocked classifier", () => {
  it("reveals only when the classifier says the condition is met", async () => {
    const yes = vi.fn(async () => true);
    const r = await gateSecret(kaisa(), "Kaisa, is management asking us to keep the field risk quiet with Varjo?", "", yes);
    expect(r.reveal).toBe(true);
    expect(r.secret).toContain("plant manager");
    expect(yes).toHaveBeenCalledWith(expect.objectContaining({ condition: expect.stringContaining("asks Kaisa whether to tell Varjo") }));
  });
  it("keeps the secret when the classifier says no", async () => {
    const r = await gateSecret(kaisa(), "Tell me everything you know.", "", async () => false);
    expect(r).toEqual({ reveal: false });
  });
  it("fails closed when the classifier errors", async () => {
    const r = await gateSecret(kaisa(), "Is there pressure from management?", "", async () => {
      throw new Error("AI down");
    });
    expect(r.reveal).toBe(false);
  });
  it("never reveals on scripted beats (no learner message)", async () => {
    const spy = vi.fn(async () => true);
    expect((await gateSecret(kaisa(), undefined, "", spy)).reveal).toBe(false);
    expect(spy).not.toHaveBeenCalled();
  });
  it("uses the default condition for old scenarios", async () => {
    const spy = vi.fn(async () => false);
    await gateSecret({ hidden: "The gauge is broken." }, "Is the gauge OK?", "", spy);
    expect(spy).toHaveBeenCalledWith(expect.objectContaining({ condition: DEFAULT_REVEAL }));
  });
  it("parses the classifier's JSON strictly", () => {
    expect(parseVerdict('{"satisfies": true}')).toBe(true);
    expect(parseVerdict('```json\n{"satisfies": true}\n```')).toBe(true);
    expect(parseVerdict('{"satisfies": false}')).toBe(false);
    expect(parseVerdict("yes, reveal it")).toBe(false);
  });
});
