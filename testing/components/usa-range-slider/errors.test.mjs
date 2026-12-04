import { describe } from "vitest";
import { test, expect } from "#components/usa-range-slider/browser.mjs";
import { expectFocus } from "#support/focus.mjs";
import {
  maximum,
  settledState,
  sliderId,
  sliderState,
  step,
  tabToSlider,
} from "#components/usa-range-slider/slider.mjs";

async function expectFocusedText(page, name) {
  expect(await page.locator(":focus").innerText()).toBe(name);
}

const recorded = (page) => page.evaluate(() => window.submissions);

/**
 * The consumer pledge form lets a person check and change a pledge before it
 * is recorded. Review shows the value set with the slider, Change pledge
 * returns to the slider with the value kept, and only Confirm pledge records
 * the corrected value.
 */
async function expectReviewBeforeConfirm(page) {
  const corrected = maximum - step;
  await tabToSlider(page);
  await page.keyboard.press("End");
  await page.keyboard.press("Tab");
  await expectFocusedText(page, "Review pledge");
  await page.keyboard.press("Enter");
  await expectFocus(page, "review-heading");
  expect(await page.locator("#pledge-summary").innerText()).toBe(
    `Pledge: ${maximum} of ${maximum}.`,
  );
  expect(await recorded(page)).toEqual([]);

  await page.keyboard.press("Tab");
  await expectFocusedText(page, "Change pledge");
  await page.keyboard.press("Enter");
  await expectFocus(page, sliderId);
  expect(await sliderState(page)).toEqual(settledState(maximum));
  expect(await page.locator("#pledge-receipt").innerText()).toBe("");

  await page.keyboard.press("ArrowLeft");
  expect(await sliderState(page)).toEqual(settledState(corrected));
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expectFocus(page, "review-heading");
  expect(await page.locator("#pledge-summary").innerText()).toBe(
    `Pledge: ${corrected} of ${maximum}.`,
  );
  expect(await recorded(page)).toEqual([]);

  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expectFocusedText(page, "Confirm pledge");
  await page.keyboard.press("Enter");
  expect(await recorded(page)).toEqual([String(corrected)]);
  expect(await page.locator("#pledge-receipt").innerText()).toBe(
    `Pledge confirmed. Pledge: ${corrected} of ${maximum}.`,
  );
}

describe("consumer review example", () => {
  test("[RS-E01] A pledge set with the slider is reviewed, changed and recorded only on request", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider("review");
    await expectReviewBeforeConfirm(page);
  });

  /**
   * Scenario: the pledge form also records the pledge when it is submitted
   * for review.
   * Expected: the review check rejects the pledge recorded before
   * confirmation.
   */
  test(
    "[RS-E01] A form that records the pledge before review fails the review check",
    { tags: ["control"] },
    async ({ page, openRangeSlider }) => {
      await openRangeSlider("review");
      await page
        .locator("#pledge-form")
        .evaluate((form) =>
          form.addEventListener("submit", () =>
            window.submissions.push(form.querySelector("input").value),
          ),
        );
      await expect(expectReviewBeforeConfirm(page)).rejects.toThrow(
        /to deeply equal \[\]/,
      );
    },
  );
});
