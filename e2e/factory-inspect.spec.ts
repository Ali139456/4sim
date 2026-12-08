import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { signIn } from "./helpers";

// Virtual factory F4: the inspect panel and the anti-spoiler rules (spec §3.3, §10.3).

test.use({ viewport: { width: 1366, height: 768 } });

const FORBIDDEN = /hazard|distractor|hotspot|severity|likelihood|explanation|SAMPLE-EXPLANATION-TEXT|h-sample-noise|machine_guarding|manual_handling|slip_trip|struck_by|waste_lean/i;
const panel = (page: Page) => page.locator("[data-inspect]");

async function open(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  await signIn(page, "educator");
  await page.goto("/app/factories/preview");
  await expect(page.locator('svg[role="application"]')).toBeVisible();
  return errors;
}

/** The page's DOM and accessibility tree must not reveal anything about hotspots. */
async function noSpoilers(page: Page, where: string) {
  expect(await page.content(), `${where}: DOM`).not.toMatch(FORBIDDEN);
  expect(await page.locator("body").ariaSnapshot(), `${where}: accessibility tree`).not.toMatch(FORBIDDEN);
}

test("inspect a machine: drawing, observation, state, documents and people nearby", async ({ page }) => {
  const errors = await open(page);
  await page.locator('[data-asset-id="a-planer"]').click();
  const p = panel(page);
  await expect(p).toBeVisible();
  await expect(p.getByRole("heading", { name: "Planer P1" })).toBeFocused();
  await expect(p.locator("svg[role=img]")).toHaveAttribute("aria-label", "Planer P1");
  await expect(p.locator("[data-observation]")).toHaveText("The planer is running. The sharpening log's last entry is 9 weeks old.");
  await expect(p.getByText("Sharpening log: last entry 9 weeks ago")).toBeVisible();
  // One learner-visible document; the other linked document is not for learners.
  await expect(p.getByRole("button", { name: /Machine-room noise measurement/ })).toBeVisible();
  await expect(p.getByText(/Spare-part specification/)).toHaveCount(0);
  await page.screenshot({ path: "test-results/factory-inspect-1366.png" });

  // Open the document.
  await p.getByRole("button", { name: /Machine-room noise measurement/ }).click();
  await expect(page.getByRole("dialog")).toContainText("Machine-room noise measurement");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // Ask the person in this zone.
  await p.getByRole("button", { name: /Anna Virtanen/ }).click();
  await expect(page.locator("[data-picked]")).toHaveText("Talk to Anna Virtanen");

  // Clicking a person on the plan asks them too.
  await page.locator('[data-person-id="sample-anna"]').click();
  await expect(page.locator("[data-picked]")).toHaveText("Talk to Anna Virtanen");

  // Moving to another zone closes the panel.
  await page.getByRole("button", { name: "Break room", exact: true }).click();
  await expect(p).toHaveCount(0);
  await page.locator('[data-asset-id="a-table"]').click();
  await expect(p.getByText("Nobody is working here right now.")).toBeVisible();
  expect(errors).toEqual([]);
});

test("inspect with the keyboard: Enter opens, Escape closes and returns focus", async ({ page }) => {
  await open(page);
  const planer = page.locator('[data-asset-id="a-planer"]');
  await planer.focus();
  await page.keyboard.press("Enter");
  await expect(panel(page).getByRole("heading", { name: "Planer P1" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
  await expect(planer).toBeFocused();

  // From the list view too.
  await page.getByRole("button", { name: "List", exact: true }).click();
  const saw = page.locator('[data-list-asset="a-saw"]');
  await saw.focus();
  await page.keyboard.press("Enter");
  await expect(panel(page).getByRole("heading", { name: "Panel saw S1" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(saw).toBeFocused();
});

test("anti-spoiler: no hotspot data in the DOM or accessibility tree, with any panel open", async ({ page }) => {
  await open(page);
  await noSpoilers(page, "plan");
  const zones = ["Machine room", "Corridor", "Compressor room", "Break room"];
  for (const z of zones) {
    await page.getByRole("button", { name: z, exact: true }).click();
    const ids = await page.locator('[data-asset-id][role="button"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-asset-id")!));
    for (const id of ids) {
      await page.locator(`[data-asset-id="${id}"]`).focus();
      await page.keyboard.press("Enter");
      await expect(panel(page)).toHaveAttribute("data-inspect", id);
      await noSpoilers(page, `${z} / ${id}`);
    }
  }
  // Every machine responds the same way: same cursor and the same hover ring.
  const looks = await page.locator("[data-asset-id]").evaluateAll((els) => [...new Set(els.map((e) => `${e.getAttribute("class")}|${getComputedStyle(e).cursor}`))]);
  expect(looks).toEqual(["fi|pointer"]);
  await page.getByRole("button", { name: "List", exact: true }).click();
  await noSpoilers(page, "list");

  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
});
