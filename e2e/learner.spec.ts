import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { assignToLearner, importAndPublish, playThrough, signIn, signOut } from "./helpers";

/** Serious and critical axe findings on the current page (T12). */
async function axeSerious(page: Page, label: string) {
  // Let entrance animations finish so colours are measured at full opacity.
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"), null, { timeout: 5000 }).catch(() => {});
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  for (const v of bad)
    console.log(`[axe ${label}] ${v.id}: ${v.help}\n  ${v.nodes.slice(0, 6).map((n) => `${n.target.join(" ")} :: ${n.html.slice(0, 160)} :: ${(n.failureSummary ?? "").split("\n")[1] ?? ""}`).join("\n  ")}`);
  return bad.map((v) => `${label}: ${v.id}`);
}

test("learner: consent → assigned 8D → pre-test → play with chat at q3 → answers → post-test → reflection → questionnaires → debrief", async ({ page }) => {
  const axe: string[] = [];

  await signIn(page, "educator");
  await importAndPublish(page);
  await assignToLearner(page);
  await signOut(page);

  // signIn ticks the app's consent notice for this throwaway test account.
  await signIn(page, "learner");
  await expect(page.getByText("8D: Cracked brake-line brackets at Varjo Trucks").first()).toBeVisible();
  await expect(page.getByText("Assigned to you")).toBeVisible();

  await playThrough(page, async (label) => {
    axe.push(...(await axeSerious(page, label)));
  });

  // The debrief shows the knowledge check before and after, and the gain.
  const card = page.locator("div", { has: page.getByRole("heading", { name: "Your knowledge check" }) }).last();
  await expect(card).toBeVisible();
  // Pre-test: first option shown; post-test: all correct, so the gain is positive.
  await expect(card).toContainText(/\d+%Before100%After\+\d+%Change/);

  expect(axe, "serious accessibility findings").toEqual([]);
});
