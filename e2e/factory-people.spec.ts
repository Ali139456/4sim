import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

// Virtual factory F5: people in place react to the story (PPE and activity layers, factory.set), and
// talking to someone gives the character the learner's location (spec §3.4).

test.use({ viewport: { width: 1366, height: 768 } });

test("people react to the story; talking gives the character the location", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await signIn(page, "educator");
  await page.goto("/app/factories/preview");
  const anna = page.locator('[data-person-id="sample-anna"]');
  await expect(anna).toHaveAttribute("aria-label", "Anna Virtanen, Machine operator, feeding the planer");
  const before = await anna.innerHTML();

  // Talk to Anna: the location context the character gets.
  await anna.click();
  const context = page.locator("[data-location-context]");
  await expect(context).toContainText("Location: Machine room (88 dB(A)), the learner is standing next to you.");
  await expect(context).toContainText("Planer P1 running");
  await expect(context).toContainText("You are wearing: safety glasses.");

  // After the talk about hearing protection, she wears ear muffs.
  await page.getByLabel("After the talk about hearing protection").check();
  await expect.poll(() => anna.innerHTML()).not.toBe(before);
  await anna.click();
  await expect(context).toContainText("You are wearing: safety glasses, ear muffs.");

  // factory.set stops the planer: its status light changes and her activity follows.
  await page.getByLabel("Planer P1 stopped for maintenance").check();
  await expect(page.locator('[data-asset-id="a-planer"]')).toHaveAttribute("aria-label", "Planer P1, Stopped");
  await expect(anna).toHaveAttribute("aria-label", "Anna Virtanen, Machine operator, sharpening the planer knives");
  await anna.click();
  await expect(context).toContainText("Planer P1 stopped");
  await expect(context).toContainText("ear muffs");
  expect((await context.textContent())!.length).toBeLessThanOrEqual(600);
  await page.screenshot({ path: "test-results/factory-people-1366.png" });
  expect(errors).toEqual([]);
});
