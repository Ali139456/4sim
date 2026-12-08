import { expect, test, type Page } from "@playwright/test";
import { answerAll, doFactoryStep, signIn } from "./helpers";

// Virtual factory F10: the two seed factories play end to end (spec §9.1, §9.5). The printing-company
// walk goes through its walk, hunt, guard decision, the falling-roll event and the end; the Health
// simulation goes through its walk and hunt. Plus a picture of each seed factory at 100% zoom.

test.use({ viewport: { width: 1366, height: 768 } });

type Ev = { kind: string; eventId?: string; blockId?: string; result?: { score: number; hits: unknown[] } };

const lastRun = (page: Page, id: string) =>
  page.evaluate((sid) => {
    const st = JSON.parse(localStorage.getItem("4sim-store-v1")!).state;
    const runs = st.runs.filter((r: { scenarioId: string }) => r.scenarioId === sid);
    return runs[runs.length - 1].events;
  }, id) as Promise<Ev[]>;

async function start(page: Page, id: string) {
  await page.goto(`/app/play/${id}`);
  const level = page.getByRole("radiogroup", { name: "Level" }).getByRole("radio").first();
  if (await level.isVisible().catch(() => false)) await level.click();
  await page.getByRole("button", { name: /Start simulation/ }).click();
}

/** Move the story on until `stop` is visible: Continue, the pre-test, and the given decision choices. */
async function until(page: Page, stop: () => Promise<boolean>, choose: string[] = []) {
  for (let i = 0; i < 300; i++) {
    if (await stop()) return;
    const startSim = page.getByRole("button", { name: "Start the simulation" });
    const cont = page.getByRole("button", { name: /^Continue/ });
    const options = page.locator("button.group");
    if (await startSim.isVisible().catch(() => false)) {
      await answerAll(page);
      await startSim.click();
    } else if (await options.first().isVisible().catch(() => false)) {
      const texts = await options.allInnerTexts();
      const n = texts.findIndex((x) => choose.some((c) => x.includes(c)));
      await options.nth(Math.max(0, n)).click({ timeout: 5000 }).catch(() => {});
    } else if ((await cont.isVisible().catch(() => false)) && (await cont.isEnabled().catch(() => false))) {
      await cont.click({ timeout: 5000 }).catch(() => {});
    } else await page.waitForTimeout(250);
  }
  expect(await stop()).toBe(true);
}

const factoryStep = (page: Page, step: string) => () => page.locator(`[data-factory-step="${step}"]`).isVisible().catch(() => false);

test("printing company walk: walk, hunt, guard, the falling roll, end", async ({ page }) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await signIn(page, "learner");
  await start(page, "sc-print-walk");

  // Walk: three things looked at, then done.
  await until(page, factoryStep(page, "walk"));
  await expect(page.locator('[data-factory-step="walk"]')).toContainText("Walk the floor");
  expect(await doFactoryStep(page)).toBe("walk");

  // Hunt in the list view: the tied guard, the blocked extinguisher, the open rag bin and stack A.
  await until(page, factoryStep(page, "hunt"));
  await doFactoryStep(page, async (p) => {
    await p.getByRole("button", { name: "List", exact: true }).click();
    const zones = p.getByRole("navigation", { name: "Zones" });
    await zones.getByRole("button", { name: "Press hall" }).click();
    for (const id of ["ap-press1", "ap-ext", "ap-bin"]) await p.locator(`[data-list-mark="${id}"]`).click();
    await zones.getByRole("button", { name: "Paper-roll store" }).click();
    await p.locator('[data-list-mark="ap-rollsA"]').click();
    await expect(p.locator("[data-hunt-panel]")).toContainText("Your marks (4 of 9)");
  });
  // 4 of 6 found, no false alarms: 100 × (0.7 · 4/6 + 0.3) = 77.
  const card = page.locator("[data-hunt-result]");
  await expect(card).toContainText("4 of 6 hazards found");
  await expect(card).toContainText("Score 77/100");

  // The guard decision, then start the run unchecked: the roll falls.
  await until(page, () => page.getByText(/rolls off and crashes to the floor/).first().isVisible().catch(() => false), [
    "Stop press 1, remove the cable tie",
    "Start the run now",
  ]);

  // Fixes by the hierarchy, the written answer, and on to the end.
  const reflection = page.getByText("Look back before you see your result");
  for (let i = 0; i < 300 && !(await reflection.isVisible().catch(() => false)); i++) {
    const answerBox = page.locator("#answer-box");
    if (await answerBox.isVisible().catch(() => false)) {
      await answerBox.fill("Press guard: interlock repaired and the tie removed (engineering). Roll store: chocks and a three-high limit (engineering). Extinguisher: pallets moved and the area marked (administrative).");
      await page.getByRole("button", { name: "Submit answer" }).first().click();
      await page.getByRole("dialog").getByRole("button", { name: "Submit answer" }).click();
      await expect(answerBox).toBeHidden();
    } else await until(page, async () => (await answerBox.isVisible().catch(() => false)) || (await reflection.isVisible().catch(() => false)), ["Physical fixes first"]);
  }
  await expect(reflection).toBeVisible();

  const events = await lastRun(page, "sc-print-walk");
  expect(events.filter((e) => e.kind === "factory_step_done").map((e) => e.blockId)).toEqual(["f-walk"]);
  expect(events.find((e) => e.kind === "factory_hunt_done")?.result?.score).toBe(77);
  expect(events.some((e) => e.kind === "event" && e.eventId === "ev-pw-roll")).toBe(true);
  expect(errors).toEqual([]);
});

test("Health: the machine-room walk and hazard hunt", async ({ page }) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await signIn(page, "learner");
  await start(page, "sc-health-joinery");

  await until(page, factoryStep(page, "walk"));
  await expect(page.locator('[data-factory-step="walk"]')).toContainText("Walk the machine room");
  expect(await doFactoryStep(page)).toBe("walk");

  // The first four decisions (the safe choices) fix the knives, the lifter and the filter.
  await until(page, factoryStep(page, "hunt"), ["Start a noise-reduction programme", "Ask him for a private talk", "Stop single-person lifting", "Find out from Kari"]);
  await doFactoryStep(page, async (p) => {
    await p.getByRole("button", { name: "List", exact: true }).click();
    const zones = p.getByRole("navigation", { name: "Zones" });
    await zones.getByRole("button", { name: "Sanding line" }).click();
    await p.locator('[data-list-mark="aj-beam"]').click();
    await zones.getByRole("button", { name: "Break room" }).click();
    await p.locator('[data-list-mark="aj-breakdoor"]').click();
  });
  // With the safe choices only the beam dust and the open break room door are left: both found.
  const card = page.locator("[data-hunt-result]");
  await expect(card).toContainText("2 of 2 hazards found");
  await expect(card).toContainText("Score 100/100");
  await expect(page.locator("#answer-box")).toBeVisible({ timeout: 30_000 });
  expect(errors).toEqual([]);
});

test("each seed factory at 100% zoom", async ({ page }) => {
  await signIn(page, "educator");
  await page.goto("/app/factories/preview");
  const plan = page.locator('svg[role="application"]');
  await expect(plan).toBeVisible();
  for (const [id, name] of [
    ["fac-joinery", "factory-seed-joinery"],
    ["fac-print", "factory-seed-print"],
  ]) {
    await page.getByLabel("Factory", { exact: true }).selectOption(id);
    await expect(plan).toBeVisible();
    await page.screenshot({ path: `test-results/${name}.png` });
  }
});
