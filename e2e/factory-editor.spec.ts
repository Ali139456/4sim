import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

// Virtual factory F9: the factory editor at 1366 × 768 (spec §7.1, §7.2). An educator starts from the
// printing-hall template, makes the floor bigger, draws a zone, places assets and a hazard, sees the
// Ready checks go from a problem to green, uses undo/redo, previews in isometric and publishes
// version 1, which then shows in the factories list.

test.use({ viewport: { width: 1366, height: 768 } });

test("build a factory from the printing template and publish version 1", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await signIn(page, "educator");

  // The Factories page is in the staff menu.
  await page.getByRole("link", { name: "Factories" }).first().click();
  await page.waitForURL(/\/app\/factories$/);
  await page.getByRole("button", { name: "New factory" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("radio", { name: /Printing hall/ }).check();
  await dialog.getByLabel("Name").fill("Print shop (test)");
  await dialog.getByRole("button", { name: "Create" }).click();
  await page.waitForURL(/\/app\/factories\/fac-[\w-]+$/);
  const id = page.url().split("/").pop()!;
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Print shop (test)");
  await expect(page.locator("[data-publish-state]")).toContainText("Draft, not published yet");
  // The template is ready to publish as it is.
  await expect(page.locator("[data-ready-summary]")).toHaveText("Ready to publish");

  // Make the floor 4 m wider, then draw a zone there by dragging on the grid.
  await page.getByLabel("Width (m)").fill("28");
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Zoom out" }).click();
  await page.getByRole("button", { name: "Draw zone" }).click();
  const grid = page.locator("svg[data-editor-grid]");
  await grid.scrollIntoViewIfNeeded();
  const box = (await grid.boundingBox())!;
  const cell = box.width / 28;
  await page.mouse.move(box.x + 24.2 * cell, box.y + 0.3 * cell);
  await page.mouse.down();
  await page.mouse.move(box.x + 26 * cell, box.y + 3 * cell, { steps: 4 });
  await page.mouse.move(box.x + 27.8 * cell, box.y + 5.8 * cell, { steps: 4 });
  await page.mouse.up();
  await expect(page.locator('[data-inspector="zone"]')).toBeVisible();
  await expect(page.locator("[data-editor-zone]")).toHaveCount(6);
  const inspector = page.locator('[data-inspector="zone"]');
  await expect(inspector.getByLabel("Width (m)")).toHaveValue("4");
  await expect(inspector.getByLabel("Depth (m)")).toHaveValue("6");
  await inspector.getByLabel("Name").fill("Loading bay");
  await expect(page.locator("[data-editor-zone]").last()).toContainText("Loading bay");

  // Place assets from the palette (they go into the selected zone).
  await page.getByLabel("Search assets").fill("pallet");
  await page.locator('[data-palette="pallet"]').click();
  await expect(page.locator('[data-inspector="asset"]')).toBeVisible();
  await expect(page.locator('[data-inspector="asset"]')).toContainText("In Loading bay");
  await expect(page.locator('[data-inspector="asset"]').getByLabel("Label")).toHaveValue("Pallet 2");
  // Keyboard: move it half a metre down and turn it.
  await page.locator('[data-inspector="asset"]').getByRole("heading").click();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("r");
  await expect(page.locator("[data-rotate]")).toContainText("90°");
  await page.getByLabel("Search assets").fill("extinguisher");
  await page.locator('[data-palette="extinguisher"]').click();
  await expect(page.locator('[data-inspector="asset"]').getByLabel("Label")).toHaveValue("Fire extinguisher 2");

  // A hazard on the pallet: without an explanation the Ready checks show a problem.
  await page.getByRole("navigation", { name: "Things on the floor" }).getByRole("button", { name: /^Pallet 2/ }).click();
  await page.getByRole("button", { name: "Add a hotspot on this asset" }).click();
  const hs = page.locator('[data-inspector="hotspot"]');
  await expect(hs).toBeVisible();
  await expect(page.locator("[data-ready-summary]")).toHaveText("1 problem to fix before publishing");
  await expect(page.locator('[data-check="explanations"]')).toHaveAttribute("data-check-state", "error");
  await page.getByRole("button", { name: "Publish version" }).click();
  await expect(page.locator("[data-editor-msg]")).toHaveText("Fix the problems in the Ready checks first.");
  await hs.getByLabel("Kind of hazard").selectOption({ label: "Manual handling" });
  await hs.getByLabel("Severity (1–5)").selectOption("3");
  await hs.getByLabel("Likelihood (1–5)").selectOption("4");
  await hs.getByLabel("Explanation (shown after the hunt)").fill("Heavy paper boxes are lifted from a floor pallet with no lifting aid.");
  await expect(page.locator("[data-ready-summary]")).toHaveText("Ready to publish");
  await expect(page.locator("[data-ready]")).toHaveAttribute("data-ready-ok", "true");

  // Undo takes the typed explanation back in one step; redo restores it.
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(page.locator("[data-ready-summary]")).toHaveText("1 problem to fix before publishing");
  await page.getByRole("button", { name: "Redo", exact: true }).click();
  await expect(page.locator("[data-ready-summary]")).toHaveText("Ready to publish");

  // The isometric preview shows the new zone.
  await page.getByRole("button", { name: "Preview" }).click();
  await expect(page.getByRole("navigation", { name: "Zones" }).getByRole("button", { name: "Loading bay" })).toBeVisible();
  await page.screenshot({ path: "test-results/factory-editor-preview.png" });
  await page.getByRole("button", { name: "Grid" }).click();
  await page.screenshot({ path: "test-results/factory-editor-1366.png" });

  // Publish version 1.
  await page.getByRole("button", { name: "Publish version" }).click();
  await expect(page.locator("[data-editor-msg]")).toHaveText("Version 1 published.");
  await expect(page.locator("[data-publish-state]")).toContainText("Version 1 published");
  const stored = await page.evaluate((fid) => {
    const st = JSON.parse(localStorage.getItem("4sim-store-v1")!).state;
    const v1 = st.factoryVersions[fid]?.[1];
    return v1 && { zones: v1.zones.length, assets: v1.assets.length, hazards: v1.hotspots.length, w: v1.grid.w };
  }, id);
  expect(stored).toEqual({ zones: 6, assets: 13, hazards: 1, w: 28 });

  // The list shows the published version.
  await page.getByRole("link", { name: "Factories", exact: true }).first().click();
  const row = page.locator(`[data-factory-row="${id}"]`);
  await expect(row).toContainText("Print shop (test)");
  await expect(row).toContainText("Version 1");
  await expect(row).toContainText("6 zones");
  await expect(row).toContainText("1 hazard");
  expect(errors).toEqual([]);
});
