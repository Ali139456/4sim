import { expect, test } from "@playwright/test";
import { OVERRIDE_REASON, importAndPublish, playThrough, signIn, signOut, stubAssessor } from "./helpers";

test("educator: review → accept all AI marks → override one with a reason → approve → learner sees the feedback", async ({ page }) => {
  await signIn(page, "educator");
  await importAndPublish(page);
  await signOut(page);

  await signIn(page, "learner");
  const runId = await playThrough(page);
  await signOut(page);

  // Educator opens the result; AI marks the written answers (stubbed).
  await stubAssessor(page);
  await signIn(page, "educator");
  await page.goto(`/app/results/${runId}`);
  await expect(page.getByText("Waiting for your review")).toBeVisible();
  const retry = page.getByRole("button", { name: /AI check of written answers is off/ });
  if (await retry.isVisible({ timeout: 3000 }).catch(() => false)) await retry.click();

  const acceptAll = page.getByRole("button", { name: /Accept all AI marks \(\d+\)/ });
  await expect(acceptAll).toBeVisible();
  await acceptAll.click();
  await expect(page.getByText("AI mark accepted").first()).toBeVisible();
  const accepted = await page.getByText("AI mark accepted").count();
  expect(accepted).toBeGreaterThanOrEqual(3);

  // Override the first answer: a reason is required before the mark is saved.
  await page.getByRole("button", { name: "Not met", exact: true }).first().click();
  const reason = page.locator("#override-reason");
  await expect(reason).toBeVisible();
  const save = page.getByRole("button", { name: "Save mark" });
  await reason.fill("short");
  await expect(save).toBeDisabled();
  await reason.fill(OVERRIDE_REASON);
  await save.click();
  await expect(page.getByText(`Reason for differing from the AI: “${OVERRIDE_REASON}”`)).toBeVisible();
  expect(await page.getByText("AI mark accepted").count()).toBe(accepted - 1);

  await page.locator("#trainer-note").fill("Good containment. Next time verify the fix with data before closing.");
  await page.getByRole("button", { name: "Approve and release to learner" }).click();
  await expect(page.getByText("Approved by trainer")).toBeVisible();
  await signOut(page);

  // The learner sees the approved result, the trainer's feedback and the overridden mark.
  await signIn(page, "learner");
  await page.goto(`/app/results/${runId}`);
  await expect(page.getByText("Approved by trainer")).toBeVisible();
  await expect(page.getByText("Feedback from your trainer")).toBeVisible();
  await expect(page.getByText("Good containment. Next time verify the fix with data before closing.")).toBeVisible();
  await expect(page.getByText("Trainer:").first()).toBeVisible();
  await expect(page.getByText("Not met").first()).toBeVisible();
});
