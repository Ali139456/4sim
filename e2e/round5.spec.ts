import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { answerAll, doFactoryStep, signIn, signOut } from "./helpers";

// Round 5 end-to-end checks on two of the permanent demo simulations.

type Opt = {
  id: string;
  label: string;
  effects: Record<string, number>;
  safetyCritical?: boolean;
};
type Pack = {
  scenario: {
    id: string;
    title: string;
    events: { text: string }[];
    nodes: { id: string; type: string; data: { options?: Opt[] } }[];
  };
};
const PACKS = JSON.parse(
  readFileSync(
    join(__dirname, "..", "src", "lib", "demo", "extra-demo-scenarios.json"),
    "utf8",
  ),
) as Pack[];
const pack = (id: string) => PACKS.find((p) => p.scenario.id === id)!.scenario;

/** The strongest safe option of every decision, by label (to pass and unlock the next level). */
function bestLabels(id: string) {
  const net = (o: Opt) => Object.values(o.effects).reduce((a, b) => a + b, 0);
  return pack(id)
    .nodes.filter((n) => n.type === "decision" && n.data.options?.length)
    .map(
      (n) =>
        [...n.data.options!]
          .filter((o) => !o.safetyCritical)
          .sort((a, b) => net(b) - net(a))[0]?.label,
    )
    .filter(Boolean) as string[];
}

type StoredRun = {
  id: string;
  scenarioId: string;
  learner: string;
  status: string;
  level?: number;
  review?: string;
  optionOrder?: Record<string, string[]>;
  events: {
    kind: string;
    text?: string;
    right?: boolean;
  }[];
};
const latestRun = (page: Page, id: string) =>
  page.evaluate((sid) => {
    const st = JSON.parse(localStorage.getItem("4sim-store-v1")!).state;
    const runs = (st.runs as StoredRun[]).filter((r) => r.scenarioId === sid);
    return runs[runs.length - 1];
  }, id) as Promise<StoredRun>;

/** Learner: play a simulation at the given level to the end, choosing the best option where shown. */
async function play(
  page: Page,
  id: string,
  opts: {
    level: 1 | 2;
    post: "answer" | "answer-then-skip";
    /** Move the clock forward this far once the story is under way (minute-triggered events). */
    skipAhead?: string;
  },
) {
  const best = bestLabels(id);
  if (opts.skipAhead) await page.clock.install();
  await page.goto(`/app/play/${id}`);
  await page
    .getByRole("radiogroup", { name: "Level" })
    .getByRole("radio")
    .nth(opts.level - 1)
    .click();
  await page.getByRole("button", { name: /Start simulation/ }).click();

  const reflection = page.getByText("Look back before you see your result");
  let questions = 0;
  let decisions = 0;
  for (let step = 0; step < 500; step++) {
    if (await reflection.isVisible().catch(() => false)) break;
    const startSim = page.getByRole("button", { name: "Start the simulation" });
    const answerBox = page.locator("#answer-box");
    const cont = page.getByRole("button", { name: /^Continue/ });
    const options = page.locator("button.group");
    // Health has a factory walk and a hazard hunt (virtual factory F10).
    if (await page.locator("[data-factory-step]").isVisible().catch(() => false)) {
      await doFactoryStep(page);
    } else if (await startSim.isVisible().catch(() => false)) {
      await answerAll(page);
      await startSim.click();
    } else if (await answerBox.isVisible().catch(() => false)) {
      questions++;
      await answerBox.fill(
        `Answer ${questions}: I protect people first, follow the emergency procedure, check the facts with the people involved and report it.`,
      );
      await page.getByRole("button", { name: "Submit answer" }).first().click();
      await page
        .getByRole("dialog")
        .getByRole("button", { name: "Submit answer" })
        .click();
      await expect(answerBox).toBeHidden();
    } else if (
      await options
        .first()
        .isVisible()
        .catch(() => false)
    ) {
      if (opts.skipAhead && ++decisions === 2) {
        await page.clock.fastForward(opts.skipAhead);
        await page.waitForTimeout(1500);
      }
      const texts = await options.allInnerTexts();
      const i = texts.findIndex((x) => best.some((b) => x.includes(b)));
      await options
        .nth(Math.max(0, i))
        .click({ timeout: 5000 })
        .catch(() => {});
    } else if (
      (await cont.isVisible().catch(() => false)) &&
      (await cont.isEnabled().catch(() => false))
    ) {
      await cont.click({ timeout: 5000 }).catch(() => {});
    } else {
      await page.waitForTimeout(250);
    }
  }
  await expect(reflection).toBeVisible();
  const step = page.locator("div", { has: reflection }).last();
  for (const box of await step.locator("textarea").all())
    await box.fill(
      "I would gather the facts from the people on site earlier, protect people first, and write down what I learned for the team.",
    );
  await step.getByRole("button", { name: /^Continue/ }).click();

  // Post-test: answer the knowledge questions; with "answer-then-skip", skip the sliders.
  for (let pageNo = 0; pageNo < 10; pageNo++) {
    const finish = page.getByRole("button", {
      name: /Finish and see my result/,
    });
    const sliders = page.locator("input[type=range]");
    if (
      opts.post === "answer-then-skip" &&
      (await sliders
        .first()
        .isVisible()
        .catch(() => false))
    ) {
      await page.getByRole("button", { name: "Skip the rest" }).click();
      break;
    }
    if (
      await page
        .locator("fieldset")
        .first()
        .isVisible()
        .catch(() => false)
    )
      await answerAll(page);
    for (const slider of await sliders.all()) await slider.click();
    for (const group of await page.getByRole("radiogroup").all())
      await group.getByRole("radio").nth(2).click();
    if (await finish.isVisible().catch(() => false)) {
      await finish.click();
      break;
    }
    await page.getByRole("button", { name: /^Next/ }).click();
  }
  await page.getByRole("link", { name: /Debrief/i }).click();
  await page.waitForURL(/\/app\/results\//);
}

test("ammonia leak: level 1 → trainer approves → level 2 unlocked", async ({
  page,
}) => {
  test.setTimeout(600_000);
  const id = "sc-nh3-leak";
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));

  // 1. Learner, Level 1.
  await signIn(page, "learner");
  await play(page, id, { level: 1, post: "answer", skipAhead: "05:00" });
  const run = await latestRun(page, id);
  expect(run.level).toBe(1);
  // The event's message reached the learner (task 1).
  const ev = run.events.find((e) => e.kind === "event");
  expect(ev?.text).toBe(pack(id).events[0].text);
  // The advisor was wrong at least once (task 2).
  const advice = run.events.filter((e) => e.kind === "advice");
  expect(advice.length).toBeGreaterThan(0);
  expect(advice.filter((e) => e.right === false).length).toBeGreaterThan(0);
  await expect(page.getByText("Your reflection")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Your knowledge check" }),
  ).toBeVisible();
  const runId = page.url().split("/").pop()!;

  // 2. Trainer: accept the AI marks and approve.
  await signOut(page);
  await signIn(page, "educator");
  await page.goto(`/app/results/${runId}`);
  const accept = page.getByRole("button", { name: /Accept all AI marks/ });
  if (await accept.isVisible().catch(() => false)) await accept.click();
  else {
    // Scripted test mode has no AI marks: the trainer marks each open answer.
    const met = page.getByRole("button", { name: "Met", exact: true });
    for (const b of await met.all()) await b.click();
  }
  await page
    .getByRole("button", { name: "Approve and release to learner" })
    .click({ timeout: 15_000 });
  const dlg = page.getByRole("dialog");
  if (await dlg.isVisible({ timeout: 2000 }).catch(() => false))
    await dlg.getByRole("button").last().click();
  await expect(page.getByText(/Approved by/).first()).toBeVisible();

  // The learner's home counts it as confirmed (task 5).
  await signOut(page);
  await signIn(page, "learner");
  await expect(page.getByText("1 run · confirmed").first()).toBeVisible();

  // 3. Level 2 is unlocked and its card describes it correctly (task 3).
  await page.goto(`/app/play/${id}`);
  const levels = page.getByRole("radiogroup", { name: "Level" });
  const l2 = levels.getByRole("radio").nth(1);
  await expect(l2).toBeEnabled();
  await expect(l2).toContainText("Fewer hints");
  await expect(l2).not.toContainText(/No support|Support removed/);
  await expect(levels.getByRole("radio").nth(2)).toBeDisabled();
  expect(errors).toEqual([]);
});

test("health: level 1 feedback, shuffled options, post-test with sliders skipped", async ({
  page,
}) => {
  test.setTimeout(600_000);
  const id = "sc-health-joinery";
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await signIn(page, "learner");
  await play(page, id, { level: 1, post: "answer-then-skip" });

  const run = await latestRun(page, id);
  // Decision feedback was shown during play at Level 1 (task 18).
  expect(run.events.filter((e) => e.kind === "feedback_shown").length).toBe(
    run.events.filter((e) => e.kind === "decision").length,
  );
  // Options were shuffled for this run and the order is stored (task 19).
  const order = run.optionOrder ?? {};
  const authored = Object.fromEntries(
    pack(id)
      .nodes.filter((n) => n.type === "decision")
      .map((n) => [n.id, (n.data.options ?? []).map((o) => o.id)]),
  );
  const blocks = Object.keys(order);
  expect(blocks.length).toBeGreaterThan(0);
  expect(
    blocks.some((b) => order[b].join() !== (authored[b] ?? []).join()),
  ).toBe(true);

  // The debrief shows the After score from the post-test (task 16).
  const after = page.getByText("After", { exact: true }).first();
  await expect(after).toBeVisible();
  await expect(
    page.locator("div", { has: after }).getByText(/\d+%/).first(),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
