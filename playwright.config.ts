import { defineConfig } from "@playwright/test";

// E2E_PROD=1 runs against a production build (no on-demand compiling, so no chunk timeouts).
const prod = !!process.env.E2E_PROD;
// E2E_BASE_URL=https://… runs the tests against a deployed site instead of a local server.
const remote = process.env.E2E_BASE_URL;

// End-to-end tests (spec "Tests"): run against a local dev server in scripted mode
// (AI keys blanked, so no AI calls and no costs), with the sc-8d-brackets fixture.
export default defineConfig({
  testDir: "e2e",
  timeout: 180_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: remote || "http://localhost:3100",
    channel: "chrome",
    trace: "retain-on-failure",
    viewport: { width: 1400, height: 900 },
  },
  webServer: remote
    ? undefined
    : {
        command: prod
          ? "npx next build && npx next start -p 3100"
          : "npx next dev -p 3100",
        url: "http://localhost:3100",
        reuseExistingServer: false,
        timeout: prod ? 600_000 : 180_000,
        env: {
          GEMINI_API_KEY: "",
          GOOGLE_API_KEY: "",
          ANTHROPIC_API_KEY: "",
          ANTHROPIC_AUTH_TOKEN: "",
          NEXT_PUBLIC_SUPABASE_URL: "",
          NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
        },
      },
});
