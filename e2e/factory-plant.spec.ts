import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { signIn } from "./helpers";

// Virtual factory F3: the plant view works with a mouse and with the keyboard only (spec §3.2, §10.1).

test.use({ viewport: { width: 1366, height: 768 } });

const plan = (page: Page) => page.locator('svg[role="application"]');
const transform = (page: Page) => plan(page).locator("> g").nth(0).getAttribute("transform");

async function open(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  await signIn(page, "educator");
  await page.goto("/app/factories/preview");
  await expect(plan(page)).toBeVisible();
  return errors;
}

test("plant view with a mouse: move, inspect, pan and zoom", async ({ page }) => {
  const errors = await open(page);
  await expect(page.getByRole("button", { name: "Machine room", exact: true })).toHaveAttribute("aria-current", "location");
  await page.screenshot({ path: "test-results/factory-plant-1366.png" });

  // Inspect a machine in the current zone.
  await page.locator('[data-asset-id="a-planer"]').click();
  await expect(page.locator("[data-picked]")).toHaveText("Planer P1");
  await page.keyboard.press("Escape");

  // A machine in another zone cannot be inspected: clicking it walks there.
  await page.locator('[data-asset-id="a-comp"]').click({ force: true });
  await expect(page.locator("[data-walk-log] li").first()).toContainText("Compressor room");
  await expect(page.locator("[data-picked]")).toHaveText("Planer P1");
  await expect(page.getByRole("button", { name: "Compressor room", exact: true })).toHaveAttribute("aria-current", "location");

  // The zone bar moves too, with a walking time.
  await page.getByRole("button", { name: "Corridor", exact: true }).click();
  await expect(page.locator("[data-walk-log] li").first()).toHaveText(/Walked to Corridor \(\d+(\.\d)? s\)/);

  // Drag pans, the wheel and the buttons zoom, Fit resets.
  const box = (await plan(page).boundingBox())!;
  let before = await transform(page);
  await page.mouse.move(box.x + 200, box.y + 300);
  await page.mouse.down();
  await page.mouse.move(box.x + 320, box.y + 360, { steps: 6 });
  await page.mouse.up();
  expect(await transform(page)).not.toBe(before);
  await expect(page.locator("[data-picked]")).toHaveText("Planer P1");

  before = await transform(page);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, -400);
  await expect.poll(() => transform(page)).not.toBe(before);
  before = await transform(page);
  await page.getByRole("button", { name: "Zoom out" }).click();
  expect(await transform(page)).not.toBe(before);
  await page.getByRole("button", { name: "Fit to screen" }).click();
  await page.screenshot({ path: "test-results/factory-plant-fit.png" });

  // Status labels appear on hover.
  await page.getByRole("button", { name: "Machine room", exact: true }).click();
  await page.locator('[data-asset-id="a-saw"]').hover();
  await expect(page.locator("[data-hover-label]")).toContainText("Panel saw S1 · Stopped");

  expect(errors).toEqual([]);
});

test("plant view with the keyboard only, and the list view", async ({ page }) => {
  const errors = await open(page);
  // Tab to the plan.
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");
    if (await page.evaluate(() => document.activeElement?.getAttribute("role") === "application")) break;
  }
  await expect(plan(page)).toBeFocused();
  let before = await transform(page);
  await page.keyboard.press("ArrowRight");
  expect(await transform(page)).not.toBe(before);
  before = await transform(page);
  await page.keyboard.press("+");
  expect(await transform(page)).not.toBe(before);
  await page.keyboard.press("0");

  // Tab reaches the machines and people of the current zone; Enter inspects.
  await page.keyboard.press("Tab");
  const focused = await page.evaluate(() => document.activeElement?.getAttribute("aria-label"));
  expect(focused).toBeTruthy();
  // The label shows on focus too.
  await expect(page.locator("[data-hover-label]")).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-picked]")).not.toHaveText("—");
  await page.keyboard.press("Escape");

  // Move with the zone bar from the keyboard.
  await page.getByRole("button", { name: "Break room", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Break room", exact: true })).toHaveAttribute("aria-current", "location");

  // The list view has everything as buttons; items outside the current zone are disabled.
  await page.getByRole("button", { name: "List", exact: true }).focus();
  await page.keyboard.press("Enter");
  const list = page.locator("[data-factory-list]");
  await expect(list).toBeVisible();
  await expect(list.locator("[data-list-asset]")).toHaveCount(13);
  await expect(list.locator('[data-list-asset="a-table"]')).toBeEnabled();
  await expect(list.locator('[data-list-asset="a-planer"]')).toBeDisabled();
  await list.locator('[data-list-asset="a-table"]').focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-picked]")).toHaveText("Break table");
  await page.keyboard.press("Escape");
  await list.getByRole("button", { name: "Go here" }).first().focus();
  await page.keyboard.press("Enter");
  await expect(list.locator('[data-list-asset="a-planer"]')).toBeEnabled();
  await page.screenshot({ path: "test-results/factory-list-1366.png" });

  // Nothing about hazards in the page (anti-spoiler).
  const html = await page.content();
  expect(html).not.toMatch(/hazard|distractor|h-sample-noise|SAMPLE-EXPLANATION-TEXT/i);
  await page.getByRole("button", { name: "Plan", exact: true }).click();
  expect(await page.content()).not.toMatch(/hazard|distractor|h-sample-noise|SAMPLE-EXPLANATION-TEXT/i);

  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  expect(errors).toEqual([]);
});

test("the preview is for authors only", async ({ page }) => {
  await signIn(page, "learner");
  await page.goto("/app/factories/preview");
  await expect(plan(page)).toHaveCount(0);
});
