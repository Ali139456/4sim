import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";
import { sampleWalkBundle } from "../src/lib/factory/sampleStory";

// Virtual factory F6: the factory in the player at 1366 × 768. A factory step opens the factory full
// width, the story folds to a slim rail with the last message and "Back to story", and the step's
// result is posted to the feed as a summary card (spec §3.1, §5.1).

test.use({ viewport: { width: 1366, height: 768 } });

type Ev = { kind: string; blockId?: string; zoneId?: string; to?: string; assetId?: string; zones?: string[]; inspected?: string[] };

test("a factory step: full width, story rail, summary card", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await signIn(page, "educator");

  // Import the sample walk (scenario + characters + pinned sample factory).
  await page.goto("/app/library");
  await page.getByLabel("Scenario file to import").setInputFiles({
    name: "sample-walk.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(sampleWalkBundle())),
  });
  await page.getByRole("button", { name: "Import as draft" }).click();
  await page.waitForURL(/\/app\/builder\/sc-[\w-]+$/);
  const id = page.url().split("/").pop()!;

  // The builder offers the factory step because the scenario has a factory.
  await expect(page.getByRole("button", { name: /Factory step/ })).toBeVisible();

  await page.goto(`/app/play/${id}`);
  const level = page.getByRole("radiogroup", { name: "Level" }).getByRole("radio").first();
  if (await level.isVisible().catch(() => false)) await level.click();
  await page.getByRole("button", { name: /Start simulation/ }).click();

  // The story reaches the factory step: the factory opens full width with the story rail.
  const bar = page.locator('[data-factory-step="walk"]');
  await expect(bar).toBeVisible();
  await expect(bar).toContainText("Walk the machine room");
  await expect(page.getByRole("tab", { name: "Factory" })).toHaveAttribute("aria-selected", "true");
  const rail = page.locator("[data-story-rail]");
  await expect(rail).toContainText("The shift has started");
  await expect(page.locator("[data-feed]")).toBeHidden();
  const zones = page.getByRole("navigation", { name: "Zones" });
  await expect(zones.getByRole("button", { name: "Corridor" })).toHaveAttribute("aria-current", "location");

  // Fits 1366 × 768: nothing scrolls sideways, the plan has room and "I'm done here" is on screen.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const done = page.getByRole("button", { name: "I'm done here" });
  const db = (await done.boundingBox())!;
  expect(db.x + db.width).toBeLessThanOrEqual(1366);
  expect(db.y + db.height).toBeLessThanOrEqual(768);
  const plan = (await page.locator('svg[role="application"]').boundingBox())!;
  expect(plan.width).toBeGreaterThanOrEqual(500);
  expect(plan.height).toBeGreaterThanOrEqual(250);
  // The "You are here" label is wholly inside the plan.
  const inside = async () => {
    const svgBox = (await page.locator('svg[role="application"]').boundingBox())!;
    const lb = (await page.locator('[data-zone-label][data-here] rect').first().boundingBox())!;
    return lb.y >= svgBox.y && lb.y + lb.height <= svgBox.y + svgBox.height && lb.x >= svgBox.x && lb.x + lb.width <= svgBox.x + svgBox.width;
  };
  expect(await inside()).toBe(true);

  // Walk to the machine room and look at the planer.
  await zones.getByRole("button", { name: "Machine room" }).click();
  await expect(zones.getByRole("button", { name: "Machine room" })).toHaveAttribute("aria-current", "location");
  await expect(page.locator("[data-step-progress]")).toContainText("2 zones visited");
  expect(await inside()).toBe(true);
  await page.locator('[data-asset-id="a-planer"]').focus();
  await page.keyboard.press("Enter");
  await expect(page.locator('[data-inspect="a-planer"]')).toBeVisible();
  await expect(page.locator("[data-step-progress]")).toContainText("1 thing looked at");
  await page.keyboard.press("Escape");

  // Talk to Anna where she works: the chat picks her, and her reply shows in the rail.
  await page.locator('[data-person-id="sample-anna"]').click();
  const msg = page.getByRole("textbox", { name: /^Message to / });
  await expect(msg).toBeFocused();
  await expect(msg).toHaveAccessibleName(/Anna Virtanen/);
  await msg.fill("What are you working on?");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(rail).toContainText("Anna Virtanen", { timeout: 30_000 });
  await page.screenshot({ path: "test-results/factory-player-1366.png" });

  // Back to story: the feed returns with a card that reopens the factory.
  await rail.getByRole("button", { name: "Back to story" }).click();
  await expect(page.locator("[data-feed]")).toBeVisible();
  await expect(page.locator("[data-factory-waiting]")).toBeVisible();
  await page.getByRole("button", { name: "Open the factory" }).click();
  await expect(bar).toBeVisible();
  await expect(zones.getByRole("button", { name: "Machine room" })).toHaveAttribute("aria-current", "location");

  // Done: back to the story, with the summary card in the feed.
  await done.click();
  const card = page.locator("[data-factory-summary]");
  await expect(card).toBeVisible();
  await expect(card).toContainText("Factory walk done");
  await expect(card).toContainText("2 zones visited");
  await expect(card).toContainText("Corridor, Machine room");
  await expect(card).toContainText("Planer P1");
  await expect(page.getByText("You are back at the office for the meeting.")).toBeVisible();

  // The run log has the factory events.
  const events = (await page.evaluate((sid) => {
    const st = JSON.parse(localStorage.getItem("4sim-store-v1")!).state;
    const runs = st.runs.filter((r: { scenarioId: string }) => r.scenarioId === sid);
    return runs[runs.length - 1].events;
  }, id)) as Ev[];
  const kinds = events.map((e) => e.kind).filter((k) => k.startsWith("factory_"));
  expect(kinds[0]).toBe("factory_enter");
  expect(kinds).toContain("factory_move");
  expect(kinds).toContain("factory_inspect");
  expect(kinds.at(-1)).toBe("factory_step_done");
  expect(events.find((e) => e.kind === "factory_enter")).toMatchObject({ blockId: "f-walk", zoneId: "z-corridor" });
  expect(events.find((e) => e.kind === "factory_inspect")).toMatchObject({ assetId: "a-planer", zoneId: "z-machine" });
  expect(errors).toEqual([]);
});
