import { describe, expect, it } from "vitest";
import { serverSyncConfigured } from "../supabase/syncConfig";

describe("server sync configuration (round 6 task 6)", () => {
  const url = "https://x.supabase.co";
  it("is off without the secret key, so the browser never calls /api/sync", () => {
    expect(serverSyncConfigured({})).toBe(false);
    expect(serverSyncConfigured({ NEXT_PUBLIC_SUPABASE_URL: url })).toBe(false);
  });
  it("is on with URL and secret (or service-role) key", () => {
    expect(serverSyncConfigured({ NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SECRET_KEY: "s" })).toBe(true);
    expect(serverSyncConfigured({ NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: "s" })).toBe(true);
  });
  it("is off when demo mode is off", () => {
    expect(
      serverSyncConfigured({ NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SECRET_KEY: "s", DEMO_MODE: "off" }),
    ).toBe(false);
  });
});
