import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { signIn } from "./helpers";

// Virtual factory F2: the gallery shows every asset drawing in every state, people with each PPE
// layer and the safety signs, in light and dark, without errors.

const TYPES = [
  "alarm_beacon", "barrier", "beam", "bin", "break_table", "cmm", "cnc", "compressor", "control_panel",
  "conveyor", "door", "dust_extractor", "exit_door", "extinguisher", "eyewash", "first_aid", "forklift",
  "generic_box", "guard", "guillotine", "moulder", "oven", "pallet", "pallet_rack", "panel_saw",
  "paper_roll_stack", "planer", "plating_tank", "press", "printing_press", "sanding_line", "sensor", "sign",
  "tool_trolley", "vacuum_lifter", "valve_station", "workbench",
];

test("factory asset gallery: every asset in every state, light and dark", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  await signIn(page, "educator");
  // Tall enough that the whole gallery is on one screenshot.
  await page.setViewportSize({ width: 1400, height: 7000 });
  await page.goto("/app/factories/gallery");
  await expect(page.getByRole("heading", { name: "Factory asset gallery" })).toBeVisible();
  for (const type of TYPES) await expect(page.locator(`[data-asset="${type}"]`).first()).toBeVisible();
  await expect(page.locator('[data-asset="unknown"]')).toBeVisible();
  // Every figure has a drawing with real shapes.
  const empty = await page.locator("figure[data-asset] svg").evaluateAll((svgs) => svgs.filter((s) => s.querySelectorAll("polygon,circle,line,path").length < 2).length);
  expect(empty).toBe(0);
  await page.screenshot({ path: "test-results/factory-gallery-light.png", fullPage: true });
  await page.getByRole("button", { name: "Dark", exact: true }).click();
  await page.screenshot({ path: "test-results/factory-gallery-dark.png", fullPage: true });
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id)).toEqual([]);
  expect(errors).toEqual([]);
});

test("the gallery is for authors only", async ({ page }) => {
  await signIn(page, "learner");
  await page.goto("/app/factories/gallery");
  await expect(page.getByRole("heading", { name: "Factory asset gallery" })).toHaveCount(0);
});
