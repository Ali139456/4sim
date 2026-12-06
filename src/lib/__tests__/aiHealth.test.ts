import { afterEach, describe, expect, it } from "vitest";
import {
  aiBanner,
  getAiHealth,
  noteAiCall,
  noted,
  resetAiHealth,
  setAiConfigured,
} from "../ai/health";

describe("offline banner (round 5, task 17)", () => {
  afterEach(resetAiHealth);

  it("shows nothing while the status is unknown", () => {
    expect(aiBanner({ configured: null })).toBe("unknown");
  });

  it("a working provider: no offline banner", () => {
    expect(aiBanner({ configured: true })).toBe("live");
    // Even if the status check failed or said no, a successful reply wins.
    expect(aiBanner(noted({ configured: null }, true, 5))).toBe("live");
    expect(aiBanner(noted({ configured: false }, true, 5))).toBe("live");
  });

  it("no key, or calls that fail: the banner shows", () => {
    expect(aiBanner({ configured: false })).toBe("offline");
    expect(aiBanner(noted({ configured: true }, false, 5))).toBe("offline");
  });

  it("hides as soon as a call succeeds again", () => {
    let h = noted({ configured: true }, false, 5);
    h = noted(h, true, 6);
    expect(aiBanner(h)).toBe("live");
    h = noted(h, false, 7);
    expect(aiBanner(h)).toBe("offline");
  });

  it("the shared store follows the calls", () => {
    setAiConfigured(true);
    expect(aiBanner(getAiHealth())).toBe("live");
    noteAiCall(false);
    expect(aiBanner(getAiHealth())).toBe("offline");
  });
});
