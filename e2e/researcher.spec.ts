import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { OVERRIDE_REASON, importAndPublish, playThrough, reviewAndApprove, signIn, signOut, stubAssessor } from "./helpers";

/** Click an item in "More formats" and return the downloaded file's text. */
async function download(page: Page, item: string) {
  await page.getByRole("button", { name: "More formats" }).click();
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("menuitem", { name: new RegExp(item) }).click()]);
  return readFileSync((await file.path())!, "utf-8");
}

test("researcher: export contains reflection, marks, reasons and per-block decision shares", async ({ page }) => {
  await signIn(page, "educator");
  await importAndPublish(page);
  await signOut(page);

  // signIn allows research use on the consent notice, so the run is in the research set.
  await signIn(page, "learner");
  const runId = await playThrough(page);
  await signOut(page);

  await stubAssessor(page);
  await signIn(page, "educator");
  await reviewAndApprove(page, runId);
  await signOut(page);

  await signIn(page, "researcher");
  await page.goto("/app/results");
  await expect(page.getByText("Learners are pseudonymised. Exports use research IDs. Export for analysis.")).toBeVisible();

  // JSON with codebook: reflection, written answers with AI and trainer marks and the reason, decision shares.
  const json = JSON.parse(await download(page, "JSON with codebook"));
  expect(json.pseudonymised).toBe(true);
  expect(json.runs).toHaveLength(1);
  const run = json.runs[0];
  expect(JSON.stringify(run)).not.toContain("Elias");
  expect(run.reflection.length).toBeGreaterThan(0);
  expect(run.reflection[0].text).toContain("proved the cause with data");
  expect(run.answers.length).toBeGreaterThanOrEqual(3);
  expect(run.answers.every((a: { ai_mark: string }) => a.ai_mark === "met")).toBe(true);
  const overridden = run.answers.filter((a: { trainer_reason: string }) => a.trainer_reason);
  expect(overridden).toHaveLength(1);
  expect(overridden[0]).toMatchObject({ trainer_mark: "not", trainer_reason: OVERRIDE_REASON, accepted_ai: 0 });
  expect(json.codebook.decision_shares).toBeTruthy();
  const shares = json.decision_shares as { block: string; option: string; n_runs: number; count: number; pct: number }[];
  const blocks = new Set(shares.map((r) => r.block));
  expect(blocks.size).toBeGreaterThan(1);
  // One run, so each decision block has exactly one option chosen at 100 %.
  for (const b of blocks) {
    const rows = shares.filter((r) => r.block === b);
    expect(rows.reduce((n, r) => n + r.count, 0)).toBe(1);
    expect(rows.find((r) => r.count === 1)?.pct).toBe(100);
  }

  // The same data as CSV files.
  const answers = await download(page, "Answers and marks");
  expect(answers.split("\n")[0]).toContain("trainer_reason");
  expect(answers).toContain(OVERRIDE_REASON);
  const decisionCsv = await download(page, "Decision shares");
  expect(decisionCsv.split("\n").length).toBeGreaterThan(2);
});
