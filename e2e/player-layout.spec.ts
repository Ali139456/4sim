import { expect, test, type Page } from "@playwright/test";
import { answerAll, doFactoryStep, signIn } from "./helpers";

// Round 6 task 0: the simulation room is readable. One scroll area (the story feed), the
// decision inline at the end of the feed, a thin chat bar, 16 px text with A+ to 18 / 20 px.

const SIZES = [
  { name: "1366x768", width: 1366, height: 768, scale: 1 },
  { name: "1600x900", width: 1600, height: 900, scale: 1 },
  // 1920 × 1080 with Windows 125% scaling is a 1536 × 864 CSS viewport.
  { name: "1920x1080-125pct", width: 1536, height: 864, scale: 1.25 },
  { name: "1920x1080", width: 1920, height: 1080, scale: 1 },
];
const ID = "sc-health-joinery";

/** Elements on screen that scroll on their own (more content than room, overflow auto/scroll). */
const scrollAreas = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("body *")]
      .filter((el) => {
        const st = getComputedStyle(el);
        if (!/(auto|scroll)/.test(st.overflowY)) return false;
        if (el.scrollHeight <= el.clientHeight + 1) return false;
        const r = el.getBoundingClientRect();
        return (
          r.width > 0 &&
          r.height > 0 &&
          r.right > 0 &&
          r.left < innerWidth &&
          st.visibility !== "hidden"
        );
      })
      .map((el) => (el.hasAttribute("data-feed") ? "feed" : el.className)),
  );

async function checkLayout(page: Page) {
  const vh = page.viewportSize()!.height;
  const feed = page.locator("[data-feed]");
  const box = (await feed.boundingBox())!;
  expect(box.height / vh).toBeGreaterThanOrEqual(0.65);
  const areas = await scrollAreas(page);
  expect(areas.filter((a) => a !== "feed")).toEqual([]);
  // The chat bar is one thin row.
  const bar = page.getByRole("textbox", { name: /^Message to / });
  if (await bar.isVisible().catch(() => false)) {
    const row = (await bar
      .locator("xpath=ancestor::div[contains(@class,'border-t')][1]")
      .boundingBox())!;
    expect(row.height).toBeLessThanOrEqual(72);
  }
}

/** Learner: start the Health simulation at Level 1 and wait until something needs an answer. */
async function startRun(page: Page) {
  await signIn(page, "learner");
  await page.goto(`/app/play/${ID}`);
  await page
    .getByRole("radiogroup", { name: "Level" })
    .getByRole("radio")
    .first()
    .click();
  await page.getByRole("button", { name: /Start simulation/ }).click();
}

async function until(page: Page, what: "decision" | "question") {
  const target =
    what === "decision"
      ? page.locator("button.group").first()
      : page.locator("#answer-box");
  for (let i = 0; i < 300; i++) {
    if (await target.isVisible().catch(() => false)) return;
    const startSim = page.getByRole("button", { name: "Start the simulation" });
    const cont = page.getByRole("button", { name: /^Continue/ });
    const options = page.locator("button.group");
    // Health has a factory walk and a hazard hunt (virtual factory F10).
    if (await page.locator("[data-factory-step]").isVisible().catch(() => false)) {
      await doFactoryStep(page);
    } else if (await startSim.isVisible().catch(() => false)) {
      await answerAll(page);
      await startSim.click();
    } else if (
      what === "question" &&
      (await options
        .first()
        .isVisible()
        .catch(() => false))
    ) {
      await options.first().click({ timeout: 5000 }).catch(() => {});
    } else if (
      (await cont.isVisible().catch(() => false)) &&
      (await cont.isEnabled().catch(() => false))
    ) {
      await cont.click({ timeout: 5000 }).catch(() => {});
    } else await page.waitForTimeout(250);
  }
  await expect(target).toBeVisible();
}

for (const size of SIZES) {
  test.describe(`player at ${size.name}`, () => {
    test.use({
      viewport: { width: size.width, height: size.height },
      deviceScaleFactor: size.scale,
    });
    test("reply, decision with feedback, written answer", async ({
      page,
    }, info) => {
      test.setTimeout(240_000);
      await startRun(page);
      await until(page, "decision");
      await page.waitForTimeout(800);

      // Focus mode: no app navigation beside the run.
      await expect(
        page.getByRole("link", { name: "Library" }).first(),
      ).not.toBeInViewport();
      // 16 px feed text, dark ink, about 72 characters wide.
      const feed = page.locator("[data-feed]");
      expect(await feed.evaluate((el) => getComputedStyle(el).fontSize)).toBe(
        "16px",
      );
      const width = await feed
        .locator(":scope > div")
        .first()
        .evaluate((el) => {
          const st = getComputedStyle(el);
          return (
            el.clientWidth -
            parseFloat(st.paddingLeft) -
            parseFloat(st.paddingRight)
          );
        });
      expect(width).toBeLessThanOrEqual(681);
      // A character reply is in the feed with name and role; options sit at the end of the feed.
      await expect(feed.locator(".border-l-4").last()).toBeVisible();
      await expect(page.locator("button.group").last()).toBeInViewport();
      await expect(
        page.getByRole("button", { name: "Type my own answer" }),
      ).toBeVisible();
      await expect(page.locator("#free-text")).toBeHidden();
      await checkLayout(page);
      await page.screenshot({
        path: info.outputPath(`reply-${size.name}.png`),
      });

      // A+ makes the feed 18 then 20 px; A− goes back.
      await page.getByRole("button", { name: "Larger text" }).click();
      expect(await feed.evaluate((el) => getComputedStyle(el).fontSize)).toBe(
        "18px",
      );
      await page.getByRole("button", { name: "Larger text" }).click();
      expect(await feed.evaluate((el) => getComputedStyle(el).fontSize)).toBe(
        "20px",
      );
      await checkLayout(page);
      await page.getByRole("button", { name: "Smaller text" }).click();
      await page.getByRole("button", { name: "Smaller text" }).click();

      // Decide: "You decided" with its KPI chips, then the feedback, all in the one feed.
      await page.locator("button.group").first().click();
      const fb = page.getByText("Feedback on your decision").last();
      await expect(fb).toBeVisible({ timeout: 20_000 });
      await page.waitForTimeout(800);
      // The feed follows to the newest message (the feedback, or the lines after it).
      await expect
        .poll(() =>
          page
            .locator("[data-feed]")
            .evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight),
        )
        .toBeLessThan(80);
      // The feed followed on its own, so there is no "New message" prompt.
      await expect(page.getByRole("button", { name: /New message/ })).toBeHidden();
      await checkLayout(page);
      await page.screenshot({
        path: info.outputPath(`decision-feedback-${size.name}.png`),
      });

      // Scrolled up: new messages don't jump; a "New message" button appears instead.
      await page.locator("[data-feed]").hover();
      await page.mouse.wheel(0, -2000);
      await page.waitForTimeout(400);
      const cont = page.getByRole("button", { name: /^Continue/ });
      if (await cont.isVisible().catch(() => false)) await cont.click();
      const jump = page.getByRole("button", { name: /New message/ });
      if (await jump.isVisible({ timeout: 8000 }).catch(() => false)) {
        await jump.click();
        await expect(jump).toBeHidden();
      }

      // A written answer, inline at the end of the feed.
      await until(page, "question");
      await page.waitForTimeout(800);
      await page
        .locator("#answer-box")
        .fill("I stop the job, check the extraction and talk to the team.");
      await expect(page.locator("#answer-box")).toBeInViewport();
      await checkLayout(page);
      await page.screenshot({
        path: info.outputPath(`written-answer-${size.name}.png`),
      });
    });
  });
}

test.describe("player on a tablet", () => {
  test.use({ viewport: { width: 768, height: 1024 } });
  test("the side panel becomes a KPI strip at the top", async ({
    page,
  }, info) => {
    test.setTimeout(180_000);
    await startRun(page);
    await until(page, "decision");
    await expect(page.getByText("Plant status")).toBeHidden();
    // Health has a factory, so the Story/Factory tabs sit between the strip and the feed.
    const strip = page.locator("[data-feed]").locator('xpath=preceding-sibling::div[not(@role="tablist")][1]');
    await expect(strip.getByText("Safety")).toBeVisible();
    await checkLayout(page);
    await page.screenshot({ path: info.outputPath("tablet-768.png") });
  });
});
