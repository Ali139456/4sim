import { expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const FIXTURE = join(
  __dirname,
  "..",
  "4SiM_scenario_8D_cracked_brackets.json",
);
/** The fixture's ID is also a built-in demo simulation, so the imported copy gets a new ID. */
let importedId = "";
export const scenarioId = () => importedId;

type Role = "educator" | "learner" | "researcher" | "admin";

/** Sign in with a demo account (local dev server, scripted mode) and get past the consent notice. */
export async function signIn(page: Page, role: Role) {
  await page.goto("/");
  const signOut = page.getByRole("button", { name: "Sign out" });
  if (await signOut.isVisible().catch(() => false)) await confirmSignOut(page);
  await page.getByText(`${role}@4sim.demo`).click();
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL(/\/app/);
  await acceptConsent(page);
}

/** The app's own first-run notice for the demo account in this throwaway test browser. */
export async function acceptConsent(page: Page, research = true) {
  const notice = page.getByText(
    "I have read this notice and agree to use 4SiM as described.",
  );
  // A deployed site loads the account from the cloud first, so the notice can take longer.
  const wait = process.env.E2E_BASE_URL ? 20_000 : 5000;
  if (
    !(await notice
      .waitFor({ timeout: wait })
      .then(() => true)
      .catch(() => false))
  )
    return;
  await notice.click();
  if (research)
    await page.getByText(/My results may be used, under a code/).click();
  await page.getByRole("button", { name: "Agree and continue" }).click();
  await expect(notice).toBeHidden();
}

export async function signOut(page: Page) {
  await confirmSignOut(page);
  await page.waitForURL((u) => !u.pathname.startsWith("/app"));
}

/** Click Sign out and confirm it in the app's own dialog. */
async function confirmSignOut(page: Page) {
  await page.getByRole("button", { name: "Sign out" }).first().click();
  const dialog = page.getByRole("dialog", { name: "Sign out?" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Sign out" }).click();
}

/** Educator: import the 8D fixture through the library and publish it. */
export async function importAndPublish(page: Page) {
  await page.goto("/app/library");
  await page.getByLabel("Scenario file to import").setInputFiles(FIXTURE);
  await expect(page.getByRole("dialog")).toContainText("48 blocks");
  await page.getByRole("button", { name: "Import as draft" }).click();
  await page.waitForURL(/\/app\/builder\/sc-[\w-]+$/);
  importedId = page.url().split("/").pop()!;
  expect(importedId).not.toBe("sc-8d-brackets");
  // The fixture's characters have no Test Bench results yet, so publishing asks to go ahead anyway (PRD A32).
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  const confirm = page.getByRole("dialog", { name: "Publish anyway?" });
  await expect(confirm).toContainText("Test Bench target");
  await confirm.getByRole("button", { name: "Publish anyway" }).click();
  await expect(page.getByText(/Published · v1/)).toBeVisible();
}

type TestItem = { question: string; options: string[]; correct: number };
const TEST_ITEMS: TestItem[] = JSON.parse(readFileSync(FIXTURE, "utf-8"))
  .scenario.testItems;

/** Answer every question in a multiple-choice check: the first option shown, or the right one. */
export async function answerAll(page: Page, right = false) {
  for (const fs of await page.locator("fieldset").all()) {
    if (!right) {
      await fs.locator("input[type=radio]").first().check();
      continue;
    }
    const legend = (await fs.locator("legend").innerText())
      .replace(/^\d+\.\s*/, "")
      .trim();
    const item = TEST_ITEMS.find((i) => i.question === legend);
    if (!item) throw new Error(`Unknown test question: ${legend}`);
    await fs
      .locator("label", { hasText: item.options[item.correct] })
      .locator("input[type=radio]")
      .check();
  }
}

type Checkpoint = (
  label: "pre-test" | "player" | "questionnaire" | "debrief",
) => Promise<void>;

/**
 * Learner: play the 8D fixture from the pre-test to the debrief (scripted mode).
 * Chats with a character before answering the third written question.
 * `check` runs at each screen worth inspecting (used for the accessibility scan).
 */
export async function playThrough(
  page: Page,
  check: Checkpoint = async () => {},
) {
  await page.goto(`/app/play/${scenarioId()}`);
  await page.getByRole("button", { name: /Start simulation/ }).click();

  await expect(page.getByText("Before you start: a short check")).toBeVisible();
  await check("pre-test");
  await answerAll(page);
  await page.getByRole("button", { name: "Start the simulation" }).click();

  let questions = 0;
  let decisions = 0;
  let chatted = false;
  const reflection = page.getByText("Look back before you see your result");
  for (let step = 0; step < 400; step++) {
    if (await reflection.isVisible().catch(() => false)) break;
    const answerBox = page.locator("#answer-box");
    const cont = page.getByRole("button", { name: /^Continue/ });
    const option = page.locator("button.group").first();
    if (await answerBox.isVisible().catch(() => false)) {
      questions++;
      if (questions === 1) await check("player");
      if (questions === 3) {
        const msg = page.getByRole("textbox", { name: /^Message to / });
        await msg.fill("What did the lab find on the cracked brackets?");
        await page.getByRole("button", { name: "Send message" }).click();
        await expect(
          page
            .getByText("What did the lab find on the cracked brackets?")
            .first(),
        ).toBeVisible();
        await expect(msg).toBeEnabled();
        chatted = true;
      }
      await answerBox.fill(
        `Answer ${questions}: contain suspect stock, check bake-out after plating, prove the root cause with lab data and verify the fix.`,
      );
      await page.getByRole("button", { name: "Submit answer" }).first().click();
      await page
        .getByRole("dialog")
        .getByRole("button", { name: "Submit answer" })
        .click();
      await expect(answerBox).toBeHidden();
    } else if (await option.isVisible().catch(() => false)) {
      decisions++;
      await option.click();
    } else if (
      (await cont.isVisible().catch(() => false)) &&
      (await cont.isEnabled().catch(() => false))
    ) {
      // The reflection step can appear between checks; its Continue stays disabled until filled.
      await cont.click({ timeout: 5000 }).catch(() => {});
    } else {
      await page.waitForTimeout(250);
    }
  }
  expect(chatted, "chatted during q3").toBe(true);
  expect(questions).toBeGreaterThanOrEqual(3);
  expect(decisions).toBeGreaterThan(0);

  await expect(reflection).toBeVisible();
  for (const box of await page.locator("textarea").all())
    await box.fill(
      "I contained first, then proved the cause with data before fixing it.",
    );
  await page.getByRole("button", { name: /^Continue/ }).click();

  await expect(page.getByText("The same check again")).toBeVisible();
  await check("questionnaire");
  for (let pageNo = 0; pageNo < 8; pageNo++) {
    if (
      await page
        .locator("fieldset")
        .first()
        .isVisible()
        .catch(() => false)
    )
      await answerAll(page, true);
    for (const slider of await page.locator("input[type=range]").all())
      await slider.click();
    for (const group of await page.getByRole("radiogroup").all())
      await group.getByRole("radio").nth(2).click();
    const finish = page.getByRole("button", {
      name: /Finish and see my result/,
    });
    if (await finish.isVisible().catch(() => false)) {
      await finish.click();
      break;
    }
    await page.getByRole("button", { name: /^Next/ }).click();
  }

  await page.getByRole("link", { name: /Debrief/i }).click();
  await page.waitForURL(/\/app\/results\//);
  await check("debrief");
  return page.url().split("/").pop()!;
}

/** Educator: create a class with the demo learner and assign the 8D scenario to it. */
export async function assignToLearner(page: Page) {
  await page.goto("/app/classes");
  await page.getByRole("button", { name: "Create a class" }).click();
  await page.getByRole("button", { name: /\+ Elias Nieminen/ }).click();
  await page.getByLabel("Simulation to assign").selectOption(scenarioId());
  await page.getByRole("button", { name: "Assign", exact: true }).click();
  await expect(page.getByText(/Assigned simulations \(1\)/)).toBeVisible();
}

/**
 * The AI assessor is stubbed at the network edge so the review flow can be tested
 * without an AI key or costs: /api/ai/status says "configured" and /api/ai/assess
 * returns a fixed "Met" mark. Everything else in the app runs for real.
 */
export async function stubAssessor(page: Page) {
  await page.route("**/api/ai/status", (r) =>
    r.fulfill({ json: { configured: true, model: "test-assessor" } }),
  );
  await page.route("**/api/ai/assess", (r) =>
    r.fulfill({
      json: {
        result: {
          rating: "met",
          score: 80,
          evidence: "Mentions containment and lab proof.",
          rationale: "Covers the rubric's main points.",
          confidence: "high",
        },
      },
    }),
  );
}

export const OVERRIDE_REASON =
  "The answer names no verification of the bake-out fix.";

/** Educator: let the (stubbed) AI mark the answers, accept them, override the first with a reason, approve. */
export async function reviewAndApprove(page: Page, runId: string) {
  await page.goto(`/app/results/${runId}`);
  const retry = page.getByRole("button", {
    name: /AI check of written answers is off/,
  });
  if (await retry.isVisible({ timeout: 3000 }).catch(() => false))
    await retry.click();
  await page
    .getByRole("button", { name: /Accept all AI marks \(\d+\)/ })
    .click();
  await page
    .getByRole("button", { name: "Not met", exact: true })
    .first()
    .click();
  await page.locator("#override-reason").fill(OVERRIDE_REASON);
  await page.getByRole("button", { name: "Save mark" }).click();
  await page
    .getByRole("button", { name: "Approve and release to learner" })
    .click();
  await expect(page.getByText("Approved by trainer")).toBeVisible();
}

/**
 * Learner: finish the factory step that is open (virtual factory F6/F7) with the list view. On a walk,
 * look at things zone by zone until "I'm done here" unlocks; on a hunt, `onHunt` may place marks first.
 * Returns the step ("walk", "hunt", …).
 */
export async function doFactoryStep(page: Page, onHunt?: (page: Page) => Promise<void>) {
  const bar = page.locator("[data-factory-step]");
  await expect(bar).toBeVisible();
  const step = (await bar.getAttribute("data-factory-step")) ?? "";
  const done = page.getByRole("button", { name: "I'm done here" });
  if (step === "hunt" && onHunt) await onHunt(page);
  if (step === "walk") {
    await page.getByRole("button", { name: "List", exact: true }).click();
    const seen = new Set<string>();
    for (let zone = 0; zone < 8 && !(await done.isEnabled()); zone++) {
      for (const b of await page.locator("[data-list-asset]:enabled").all()) {
        const id = (await b.getAttribute("data-list-asset")) ?? "";
        if (seen.has(id)) continue;
        seen.add(id);
        await b.click();
        await page.keyboard.press("Escape");
        if (await done.isEnabled()) break;
      }
      if (await done.isEnabled()) break;
      await page.getByRole("button", { name: "Go here" }).first().click();
    }
  }
  await expect(done).toBeEnabled();
  await done.click();
  const control = page.locator("#hunt-control");
  if (await control.isVisible({ timeout: 1000 }).catch(() => false)) {
    await control.fill("Stop the machine and fix the guard before anyone uses it again.");
    await page.getByRole("button", { name: "Submit answer" }).click();
  }
  // The story may go straight on to the next factory step (a walk, then a hunt).
  await expect(page.locator(`[data-factory-step="${step}"]`)).toBeHidden();
  return step;
}
