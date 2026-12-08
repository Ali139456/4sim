import { expect, test, type Page } from "@playwright/test";
import { answerAll, doFactoryStep, signIn } from "./helpers";

// The four permanent demo simulations (Health, Safety, Quality, Lean).
const DEMOS = [
  {
    id: "sc-health-joinery",
    title:
      "Noise, dust and aching backs: occupational health at Saarela Joinery",
  },
  {
    id: "sc-nh3-leak",
    title: "Ammonia leak on the night shift at Revontuli Dairy",
  },
  {
    id: "sc-8d-brackets",
    title: "8D: Cracked brake-line brackets at Varjo Trucks",
  },
  {
    id: "sc-lean-smed",
    title: "Kaizen week: cutting changeover time at Polar Pumps",
  },
];

function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

test("a new browser sees the four demo simulations, with a Health filter", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await signIn(page, "learner");
  for (const d of DEMOS)
    await expect(page.getByText(d.title).first()).toBeVisible();

  await page.goto("/app/library");
  // Six per page: the seventh and eighth published simulations (Lean, the print walk) are on page 2.
  const main0 = page.getByRole("main");
  await expect(main0.getByText("Showing 1–6 of 8")).toBeVisible();
  for (const d of DEMOS.slice(0, 3))
    await expect(main0.getByText(d.title)).toBeVisible();
  await expect(main0.getByText(DEMOS[3].title)).toBeHidden();
  await page.getByRole("button", { name: "Page 2" }).click();
  await expect(main0.getByText(DEMOS[3].title)).toBeVisible();
  await expect(main0.getByText("Showing 7–8 of 8")).toBeVisible();
  await page.getByRole("button", { name: "Health", exact: true }).click();
  // A filter goes back to page 1.
  await expect(page.getByRole("button", { name: "Page 2" })).toBeHidden();
  const main = page.getByRole("main");
  await expect(main.getByText(DEMOS[0].title)).toBeVisible();
  await expect(main.getByText(DEMOS[1].title)).toBeHidden();
  expect(errors).toEqual([]);
});

test("a browser that visited before gets the new versions and keeps its own work", async ({
  page,
}) => {
  await signIn(page, "educator");
  // Turn this browser's saved data into an older (v7) copy: one demo missing, an old test copy
  // of the ammonia scenario, and a simulation of the user's own.
  await page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem("4sim-store-v1")!);
    const st = raw.state;
    st.scenarios = st.scenarios.filter(
      (s: { id: string }) => s.id !== "sc-health-joinery",
    );
    st.agents = st.agents.filter((a: { id: string }) => a.id !== "ag-tiina");
    const nh3 = st.scenarios.find(
      (s: { id: string }) => s.id === "sc-nh3-leak",
    );
    nh3.title = "Old ammonia test copy";
    delete nh3.demoRev;
    const own = {
      ...st.scenarios[0],
      id: "sc-my-own",
      title: "My own simulation",
    };
    st.scenarios.push(own);
    raw.version = 7;
    localStorage.setItem("4sim-store-v1", JSON.stringify(raw));
  });
  await page.reload();
  await page.goto("/app/library");
  const search = page
    .getByRole("main")
    .getByRole("textbox", { name: "Search…" });
  for (const d of DEMOS) {
    await search.fill(d.title.slice(0, 20));
    await expect(page.getByText(d.title).first()).toBeVisible();
  }
  await search.fill("Old ammonia");
  await expect(page.getByText("Old ammonia test copy")).toBeHidden();
  await search.fill("My own");
  await expect(page.getByText("My own simulation")).toBeVisible();
  const agents = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("4sim-store-v1")!).state.agents.map(
      (a: { id: string }) => a.id,
    ),
  );
  expect(agents).toContain("ag-tiina");
});

test("educator: all four open as published and ready, Health survives a Details save", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await signIn(page, "educator");
  for (const d of DEMOS) {
    await page.goto(`/app/builder/${d.id}`);
    await expect(page.getByText(/Published · v1/)).toBeVisible();
    await expect(
      page.getByText("Ready", { exact: true }).first(),
    ).toBeVisible();
  }
  await page.goto("/app/agents");
  // Twelve characters per page: find each by searching.
  const find = page.getByRole("main").getByRole("textbox").first();
  for (const n of ["Tiina", "Sari", "Kaisa", "Petteri"]) {
    await find.fill(n);
    await expect(
      page.getByRole("main").getByText(new RegExp(n)).first(),
    ).toBeVisible();
  }

  await page.goto(`/app/builder/${DEMOS[0].id}`);
  await page
    .getByRole("tab", { name: "Details" })
    .or(page.getByRole("button", { name: "Details", exact: true }))
    .first()
    .click();
  const cat = page.getByLabel("Category");
  await expect(cat).toHaveValue("Health");
  await page.getByLabel("Title").fill(`${DEMOS[0].title} `);
  await page.getByLabel("Title").fill(DEMOS[0].title);
  await page.reload();
  const cat2 = await page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("4sim-store-v1")!).state.scenarios.find(
        (s: { id: string }) => s.id === "sc-health-joinery",
      ).category,
  );
  expect(cat2).toBe("Health");
  expect(errors).toEqual([]);
});

for (const d of DEMOS)
  test(`learner plays ${d.id} to the debrief`, async ({ page }) => {
    test.setTimeout(300_000);
    const errors = trackErrors(page);
    await signIn(page, "learner");
    await page.goto(`/app/play/${d.id}`);
    await page.getByRole("button", { name: /Start simulation/ }).click();

    const reflection = page.getByText("Look back before you see your result");
    let questions = 0;
    let docsOpened = false;
    for (let step = 0; step < 500; step++) {
      if (await reflection.isVisible().catch(() => false)) break;
      const startSim = page.getByRole("button", {
        name: "Start the simulation",
      });
      const answerBox = page.locator("#answer-box");
      const cont = page.getByRole("button", { name: /^Continue/ });
      const option = page.locator("button.group").first();
      // Health has a factory walk and a hazard hunt (virtual factory F10).
      if (await page.locator("[data-factory-step]").isVisible().catch(() => false)) {
        await doFactoryStep(page);
      } else if (await startSim.isVisible().catch(() => false)) {
        await answerAll(page);
        await startSim.click();
      } else if (await answerBox.isVisible().catch(() => false)) {
        questions++;
        if (!docsOpened) {
          // Case documents open from the player.
          const docBtn = page
            .getByRole("button", { name: /Documents|Case documents|Case file/ })
            .first();
          if (await docBtn.isVisible().catch(() => false)) {
            await docBtn.click();
            await page.keyboard.press("Escape");
            docsOpened = true;
          }
        }
        await answerBox.fill(
          `Answer ${questions}: I check the facts with the people involved, protect people first, and follow the agreed procedure.`,
        );
        await page
          .getByRole("button", { name: "Submit answer" })
          .first()
          .click();
        await page
          .getByRole("dialog")
          .getByRole("button", { name: "Submit answer" })
          .click();
        await expect(answerBox).toBeHidden();
      } else if (await option.isVisible().catch(() => false)) {
        await option.click({ timeout: 5000 }).catch(() => {});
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
    const next = step.getByRole("button", { name: /^Continue/ });
    // Fill every prompt; if the step re-renders and loses the text, the test fails loudly here.
    for (const box of await step.locator("textarea").all())
      await box.fill(
        "I would gather the facts from the people on site earlier, protect people first, and write down what I learned for the team.",
      );
    await expect(next, "reflection answers kept").toBeEnabled();
    await next.click();

    for (let pageNo = 0; pageNo < 10; pageNo++) {
      if (
        await page
          .locator("fieldset")
          .first()
          .isVisible()
          .catch(() => false)
      )
        await answerAll(page);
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
    await expect(
      page.getByRole("heading", { name: "Your knowledge check" }),
    ).toBeVisible();
    await expect(page.getByText("Your reflection")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Behaviour" }),
    ).toBeVisible();
    expect(errors).toEqual([]);
  });
