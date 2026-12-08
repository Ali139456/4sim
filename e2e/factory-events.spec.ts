import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";
import { sampleWalkBundle } from "../src/lib/factory/sampleStory";

// Virtual factory F8: a story event that happens on the plant (spec §3.5). The asset gets a pulsing
// outline and an alarm beacon, a text alarm shows above the plan (also in the list view), the
// event's `factory.set` changes the asset, and the run log records it.

test.use({ viewport: { width: 1366, height: 768 } });

test("an event on the plant: alarm on the asset, factory.set and the run log", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await signIn(page, "educator");
  const bundle = sampleWalkBundle();
  bundle.scenario = {
    ...bundle.scenario,
    events: [
      {
        id: "ev-filter",
        title: "Filter alarm",
        text: "The dust extractor's filter alarm goes off.",
        trigger: { kind: "minutes", value: 0 },
        factoryTarget: { assetId: "a-dust" },
        factorySet: [{ assetId: "a-dust", state: { alarm: true } }],
      },
    ],
  };
  await page.goto("/app/library");
  await page.getByLabel("Scenario file to import").setInputFiles({
    name: "walk-events.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(bundle)),
  });
  await page.getByRole("button", { name: "Import as draft" }).click();
  await page.waitForURL(/\/app\/builder\/sc-[\w-]+$/);
  const id = page.url().split("/").pop()!;

  await page.goto(`/app/play/${id}`);
  const level = page.getByRole("radiogroup", { name: "Level" }).getByRole("radio").first();
  if (await level.isVisible().catch(() => false)) await level.click();
  await page.getByRole("button", { name: /Start simulation/ }).click();
  await expect(page.locator('[data-factory-step="walk"]')).toBeVisible();

  const alerts = page.locator("[data-factory-alerts]");
  await expect(alerts).toContainText("Alarm: Filter alarm (Dust extraction unit)");
  await expect(page.locator('[data-alert="ev-filter"]')).toHaveAttribute("aria-label", "Alarm: Filter alarm (Dust extraction unit)");
  await expect(page.locator('[data-alert-outline="ev-filter"]')).toHaveCount(1);
  await page.screenshot({ path: "test-results/factory-event-alarm.png" });

  // Reduced motion: the outline stays, without the pulse.
  await page.emulateMedia({ reducedMotion: "reduce" });
  const anim = await page.locator('[data-alert-outline="ev-filter"]').evaluate((el) => getComputedStyle(el).animationName);
  expect(anim).toBe("none");

  // The list view says it too.
  await page.getByRole("button", { name: "List", exact: true }).click();
  await expect(alerts).toBeVisible();

  const events = (await page.evaluate((sid) => {
    const st = JSON.parse(localStorage.getItem("4sim-store-v1")!).state;
    const runs = st.runs.filter((r: { scenarioId: string }) => r.scenarioId === sid);
    return runs[runs.length - 1].events;
  }, id)) as { kind: string; source?: string; ref?: string }[];
  expect(events.find((e) => e.kind === "factory_set")).toMatchObject({ source: "event", ref: "ev-filter" });
  expect(errors).toEqual([]);
});
