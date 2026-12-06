import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

// Admin: site profile (AM04), quality operations (Q03, Q08, AS06, L06, Q09) and the SCORM 1.2 package (W05).
test("admin: site profile → quality operations → calibration upload → monthly report → SCORM package", async ({ page }) => {
  await signIn(page, "admin");

  await page.goto("/app/settings");
  await expect(page.getByRole("heading", { name: "Site profile" })).toBeVisible();
  await page.getByLabel("Site name").fill("Test plant");
  await page.getByText("AI marks count towards grades only after a passed calibration").click();
  await page.getByRole("button", { name: "Save site profile" }).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();

  await page.goto("/app/quality");
  await expect(page.getByRole("heading", { name: "Quality operations" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sample 10 replies" })).toBeVisible();

  await page.getByRole("button", { name: "Regression", exact: true }).click();
  await expect(page.getByText(/Test Bench lines you rated run again/)).toBeVisible();

  await page.getByRole("button", { name: "Calibration", exact: true }).click();
  await expect(page.getByText("Not calibrated")).toBeVisible();
  await page.getByLabel("Expert marks CSV").setInputFiles({
    name: "expert-marks.csv",
    mimeType: "text/csv",
    buffer: Buffer.from('question,rubric,answer,score\nWhat first?,Stop and contain,"Stop the line, quarantine the parts",85\nWhat first?,Stop and contain,Keep running,15\n'),
  });
  await expect(page.getByText("expert-marks")).toBeVisible();
  await expect(page.getByText("2 answers")).toBeVisible();

  await page.getByRole("button", { name: "Translations", exact: true }).click();
  await expect(page.getByRole("button", { name: "Draw 20 texts" })).toBeVisible();

  await page.getByRole("button", { name: "Monthly report", exact: true }).click();
  await expect(page.getByRole("cell", { name: "Runs started" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "AI marker agreement with experts" })).toBeVisible();

  await page.goto("/app/library");
  const scorm = page.getByRole("button", { name: "SCORM 1.2 package for an LMS" }).first();
  await expect(scorm).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent("download"), scorm.click()]);
  expect(download.suggestedFilename()).toMatch(/-scorm12\.zip$/);
});
