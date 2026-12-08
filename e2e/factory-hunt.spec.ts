import { expect, test, type Page } from "@playwright/test";
import { signIn } from "./helpers";
import { sampleHuntBundle } from "../src/lib/factory/sampleStory";

// Virtual factory F7: the hazard hunt (spec §5.2, e2e tests 2 and 3). The learner marks hazards on the
// plan or in the list; matching and scoring happen only when they say they are done, and the debrief
// shows every hazard on an annotated plan. During the hunt the page must not give the answers away.

test.use({ viewport: { width: 1366, height: 768 } });

async function startHunt(page: Page) {
  await signIn(page, "educator");
  await page.goto("/app/library");
  await page.getByLabel("Scenario file to import").setInputFiles({
    name: "sample-hunt.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(sampleHuntBundle())),
  });
  await page.getByRole("button", { name: "Import as draft" }).click();
  await page.waitForURL(/\/app\/builder\/sc-[\w-]+$/);
  const id = page.url().split("/").pop()!;
  await page.goto(`/app/play/${id}`);
  const level = page.getByRole("radiogroup", { name: "Level" }).getByRole("radio").first();
  if (await level.isVisible().catch(() => false)) await level.click();
  await page.getByRole("button", { name: /Start simulation/ }).click();
  await expect(page.locator('[data-factory-step="hunt"]')).toBeVisible();
  return id;
}

/** No hotspot kind, hazard type, id or explanation is anywhere in the page during the hunt. */
async function expectNoSpoilers(page: Page) {
  const html = await page.content();
  for (const s of ["SAMPLE-EXPLANATION-TEXT", "h-saw-guard", "h-sample-noise", "h-dust-filter", "h-pallet", "h-sander", "d-extinguisher", "hotspot", "data-hazard"]) {
    expect(html, `the page leaks "${s}" during the hunt`).not.toContain(s);
  }
}

async function lastRunId(page: Page, scenarioId: string) {
  return page.evaluate((sid) => {
    const st = JSON.parse(localStorage.getItem("4sim-store-v1")!).state;
    const runs = st.runs.filter((r: { scenarioId: string }) => r.scenarioId === sid);
    return runs[runs.length - 1].id as string;
  }, scenarioId);
}

test("hazard hunt with the mouse: 4 hits, 1 false alarm, the expected score and an annotated debrief", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const id = await startHunt(page);
  const panel = page.locator("[data-hunt-panel]");
  await expect(panel).toContainText("Your marks (0 of 8)");
  await expectNoSpoilers(page);

  // Mark things through the inspect panel ("Mark this"), choosing a kind for some.
  const markAsset = async (assetId: string, kind?: string) => {
    await page.locator(`[data-asset-id="${assetId}"]`).click();
    await page.locator("[data-mark-this]").click();
    const editor = page.locator("[data-mark-editor]");
    await expect(editor).toBeVisible();
    if (kind) await editor.getByLabel("What kind of hazard?").selectOption({ label: kind });
  };
  await markAsset("a-planer", "Noise");
  await markAsset("a-saw", "Machine guarding");
  await markAsset("a-dust", "Other");
  await markAsset("a-pallet");
  await expect(panel).toContainText("Your marks (4 of 8)");

  // A false alarm: switch to Mark and click the workbench on the plan.
  await page.getByRole("button", { name: "Mark", exact: true }).click();
  await expect(page.locator("svg[data-marking]")).toBeVisible();
  const bench = (await page.locator('[data-asset-id="a-bench"]').boundingBox())!;
  await page.mouse.click(bench.x + bench.width / 2, bench.y + bench.height / 2);
  await expect(panel).toContainText("Your marks (5 of 8)");
  await expect(page.locator("g[data-marks] [data-mark]")).toHaveCount(5);
  await page.screenshot({ path: "test-results/factory-hunt-1366.png" });
  await expectNoSpoilers(page);

  // Done: scored now. 100 × (0.7 · 0.8 + 0.3 · 0.8) = 80, + 5 for each of 2 right kinds = 90.
  await page.getByRole("button", { name: "I'm done here" }).click();
  const card = page.locator("[data-hunt-result]");
  await expect(card).toBeVisible();
  await expect(card).toContainText("Score 90/100");
  await expect(card).toContainText("4 of 5 hazards found");
  await expect(card).toContainText("1 false alarm");
  await expect(card).toContainText("Passed.");
  await expect(page.getByText("You hand your findings to the safety officer.")).toBeVisible();

  // The debrief: the annotated plan and the table, with the explanations.
  const runId = await lastRunId(page, id);
  await page.goto(`/app/results/${runId}`);
  const debrief = page.locator("[data-hunt-debrief]");
  await expect(debrief).toBeVisible();
  await expect(debrief.locator("[data-hunt-score]")).toContainText("Score 90/100");
  const table = debrief.locator("[data-hunt-table]");
  await expect(table.locator('[data-row="hit"]')).toHaveCount(4);
  await expect(table.locator('[data-row="miss"]')).toHaveCount(1);
  await expect(table.locator('[data-row="false"]')).toHaveCount(1);
  await expect(table).toContainText("SAMPLE-EXPLANATION-TEXT");
  const plan = debrief.locator("[data-hunt-plan]");
  await expect(plan.locator('[data-mark][data-tone="hit"]')).toHaveCount(4);
  await expect(plan.locator('[data-mark][data-tone="miss"]')).toHaveCount(1);
  await expect(plan.locator('[data-mark][data-tone="false"]')).toHaveCount(1);
  await debrief.scrollIntoViewIfNeeded();
  await page.screenshot({ path: "test-results/factory-hunt-debrief.png", fullPage: true });

  // The trainer changes the score, with a reason.
  await debrief.getByRole("button", { name: "Change this score" }).click();
  await debrief.getByLabel("Score (0–100)").fill("95");
  await debrief.getByLabel("Reason (required)").fill("The mark by the sander was close enough.");
  await debrief.getByRole("button", { name: "Save score" }).click();
  await expect(debrief.locator("[data-hunt-score]")).toContainText("Score 95/100");
  await expect(debrief).toContainText("Set by the trainer");
  await expect(debrief).toContainText("The mark by the sander was close enough.");
  expect(errors).toEqual([]);
});

test("hazard hunt with the keyboard only, in the list view", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await startHunt(page);

  // Switch to the list with the keyboard.
  const list = page.getByRole("button", { name: "List", exact: true });
  await list.focus();
  await page.keyboard.press("Enter");
  const planerMark = page.locator('[data-list-mark="a-planer"]');
  await expect(planerMark).toBeVisible();
  await expect(planerMark).toHaveAccessibleName("Mark Planer P1");
  await expectNoSpoilers(page);

  // Mark the planer and say it is noise; mark the saw without a kind.
  await planerMark.focus();
  await page.keyboard.press("Enter");
  const kind = page.locator("[data-mark-editor]").getByLabel("What kind of hazard?");
  await kind.focus();
  await page.keyboard.press("ArrowDown");
  await expect(kind).toHaveValue("noise");
  await page.locator('[data-list-mark="a-saw"]').focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-hunt-panel]")).toContainText("Your marks (2 of 8)");
  await expect(page.locator("[data-mark-item]").first()).toContainText("Noise");
  await expectNoSpoilers(page);

  // Done with the keyboard: 2 of 5 found, no false alarms. 28 + 30 + 5 for the right kind = 63.
  await page.getByRole("button", { name: "I'm done here" }).focus();
  await page.keyboard.press("Enter");
  const card = page.locator("[data-hunt-result]");
  await expect(card).toContainText("Score 63/100");
  await expect(card).toContainText("2 of 5 hazards found");
  await expect(card).toContainText("0 false alarms");
  await expect(card).toContainText("Passed.");
  expect(errors).toEqual([]);
});
